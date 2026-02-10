import { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth.js';
import { useScheduleState } from './hooks/useScheduleState.js';
import { fetchSchedule, fetchFields, fetchRequests, saveSchedule } from './services/api.js';
import { RequestSidebar } from './components/RequestSidebar.jsx';
import './App.css';

function App() {
  // Authentication state
  const { isAuthenticated, isLoading, error, login, logout } = useAuth();

  // Password input state
  const [password, setPassword] = useState('');

  // Schedule state management
  const { state, actions } = useScheduleState();

  // Fetch data when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      actions.startLoading();

      Promise.all([
        fetchSchedule(),
        fetchFields(),
        fetchRequests()
      ])
        .then(([schedule, fields, requests]) => {
          if (schedule.error) throw new Error(`Schedule: ${schedule.error}`);
          if (fields.error) throw new Error(`Fields: ${fields.error}`);
          if (requests.error) throw new Error(`Requests: ${requests.error}`);

          actions.loadData(schedule, fields, requests);
        })
        .catch((err) => {
          actions.loadError(err.message);
          console.error('Data fetch error:', err);
        });
    }
  }, [isAuthenticated, actions]);

  // Handle login form submission
  const handleLogin = (e) => {
    e.preventDefault();
    login(password);
  };

  // Handle test save operation
  const handleTestSave = async () => {
    actions.startSave();

    try {
      const result = await saveSchedule(state.assignments);
      if (result.success) {
        actions.saveSuccess();
      } else {
        actions.saveFailure(result.message || 'Unknown error');
      }
    } catch (err) {
      actions.saveFailure(err.message);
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

  // Filter requests to show only unassigned ones in sidebar
  // An "assigned" request has a matching requestId in the assignments array
  const assignedRequestIds = new Set(
    state.assignments
      .map(a => a.requestId)
      .filter(Boolean)
  );

  const unassignedRequests = state.requests.filter(
    r => !assignedRequestIds.has(r.id || r.teamName)
  );

  // Render authenticated view
  return (
    <div className="container">
      <div className="header">
        <h1>Denton Soccer Scheduler</h1>
        <button onClick={logout}>Logout</button>
      </div>

      <h2>Dashboard</h2>

      {state.isLoading && (
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading schedule data...</p>
        </div>
      )}

      {state.loadError && <p className="error">Error loading data: {state.loadError}</p>}

      {!state.isLoading && !state.loadError && (
        <div className="app-layout">
          <RequestSidebar
            requests={unassignedRequests}
            totalCount={state.requests.length}
          />

          <div className="main-content">
            <div className="data-display">
              <div className="data-item">
                <h3>Schedule</h3>
                <p>{state.assignments.length} assignments</p>
              </div>

              <div className="data-item">
                <h3>Fields</h3>
                <p>{state.fields.length} available</p>
              </div>

              <div className="data-item">
                <h3>Requests</h3>
                <p>{state.requests.length} pending</p>
              </div>
            </div>

            <div className="actions">
              <button
                onClick={handleTestSave}
                disabled={state.isSaving || !isAuthenticated}
              >
                {state.isSaving ? 'Saving...' : 'Test Save'}
              </button>

              {state.saveError && (
                <p className="error">
                  {state.saveError}
                </p>
              )}

              {state.lastSavedAt && !state.saveError && (
                <p className="success">
                  Last saved at {new Date(state.lastSavedAt).toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
