import { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth.js';
import { fetchSchedule, fetchFields, fetchRequests, saveSchedule } from './services/api.js';
import './App.css';

function App() {
  // Authentication state
  const { isAuthenticated, isLoading, error, login, logout } = useAuth();

  // Password input state
  const [password, setPassword] = useState('');

  // Data fetching state
  const [scheduleData, setScheduleData] = useState([]);
  const [fieldsData, setFieldsData] = useState([]);
  const [requestsData, setRequestsData] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState(null);

  // Save operation state
  const [saveMessage, setSaveMessage] = useState(null);
  const [saveLoading, setSaveLoading] = useState(false);

  // Fetch data when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      setDataLoading(true);
      setDataError(null);

      // Fetch all data sources in parallel
      Promise.all([
        fetchSchedule(),
        fetchFields(),
        fetchRequests()
      ])
        .then(([schedule, fields, requests]) => {
          // Handle potential error objects
          if (schedule.error) {
            throw new Error(`Schedule: ${schedule.error}`);
          }
          if (fields.error) {
            throw new Error(`Fields: ${fields.error}`);
          }
          if (requests.error) {
            throw new Error(`Requests: ${requests.error}`);
          }

          setScheduleData(schedule);
          setFieldsData(fields);
          setRequestsData(requests);
        })
        .catch((err) => {
          setDataError(err.message);
          console.error('Data fetch error:', err);
        })
        .finally(() => {
          setDataLoading(false);
        });
    }
  }, [isAuthenticated]);

  // Handle login form submission
  const handleLogin = (e) => {
    e.preventDefault();
    login(password);
  };

  // Handle test save operation
  const handleTestSave = async () => {
    setSaveLoading(true);
    setSaveMessage(null);

    try {
      const result = await saveSchedule([]);
      if (result.success) {
        setSaveMessage('Save test successful!');
      } else {
        setSaveMessage(`Save failed: ${result.message || 'Unknown error'}`);
      }
    } catch (err) {
      setSaveMessage(`Save error: ${err.message}`);
    } finally {
      setSaveLoading(false);
    }
  };

  // Render login form when not authenticated
  if (!isAuthenticated) {
    return (
      <div className="container">
        <h1>Denton Soccer Scheduler</h1>
        <h2>Admin Login</h2>

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label htmlFor="password">Password:</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              autoFocus
            />
          </div>

          {error && <p className="error">{error}</p>}

          <button type="submit" disabled={isLoading}>
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    );
  }

  // Render authenticated view
  return (
    <div className="container">
      <div className="header">
        <h1>Denton Soccer Scheduler</h1>
        <button onClick={logout}>Logout</button>
      </div>

      <h2>Dashboard</h2>

      {dataLoading && <p className="loading">Loading data...</p>}

      {dataError && <p className="error">Error loading data: {dataError}</p>}

      {!dataLoading && !dataError && (
        <div className="data-display">
          <div className="data-item">
            <h3>Schedule</h3>
            <p>{scheduleData.length} assignments</p>
          </div>

          <div className="data-item">
            <h3>Fields</h3>
            <p>{fieldsData.length} available</p>
          </div>

          <div className="data-item">
            <h3>Requests</h3>
            <p>{requestsData.length} pending</p>
          </div>
        </div>
      )}

      <div className="actions">
        <button
          onClick={handleTestSave}
          disabled={saveLoading || !isAuthenticated}
        >
          {saveLoading ? 'Saving...' : 'Test Save'}
        </button>

        {saveMessage && (
          <p className={saveMessage.includes('successful') ? 'success' : 'error'}>
            {saveMessage}
          </p>
        )}
      </div>
    </div>
  );
}

export default App;
