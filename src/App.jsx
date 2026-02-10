import { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth.js';
import { useScheduleState } from './hooks/useScheduleState.js';
import { useAutoSave } from './hooks/useAutoSave.js';
import { useWeekNavigation } from './hooks/useWeekNavigation.js';
import { fetchSchedule, fetchFields, fetchRequests } from './services/api.js';
import { RequestSidebar } from './components/RequestSidebar.jsx';
import { SaveStatusBar } from './components/SaveStatusBar.jsx';
import { CalendarGrid } from './components/Calendar/CalendarGrid.jsx';
import { CalendarHeader } from './components/Calendar/CalendarHeader.jsx';
import { EventDetailsModal } from './components/EventDetailsModal.jsx';
import './styles/colors.css';
import './App.css';

function App() {
  // Authentication state
  const { isAuthenticated, isLoading, error, login, logout } = useAuth();

  // Password input state
  const [password, setPassword] = useState('');

  // Schedule state management
  const { state, actions, canUndo, canRedo } = useScheduleState();

  // Auto-save functionality
  const { performSave } = useAutoSave(state, actions, {
    delay: 5000,
    enabled: isAuthenticated,
  });

  // Week navigation for calendar
  const {
    currentWeekStart,
    weekDays,
    weekLabel,
    isCurrentWeek,
    goToPreviousWeek,
    goToNextWeek,
    goToToday,
  } = useWeekNavigation();

  // Event click handler and modal state
  const [selectedEvent, setSelectedEvent] = useState(null);
  const handleEventClick = (event) => {
    setSelectedEvent(event);
  };

  // Modal action handlers
  const handleEventUpdate = (eventId, updates) => {
    actions.updateEvent(eventId, updates);
  };

  const handleEventDelete = (eventId) => {
    actions.deleteEvent(eventId);
  };

  const handleCloseModal = () => {
    setSelectedEvent(null);
  };

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Ctrl+Z or Cmd+Z for undo
      if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
        if (canUndo) {
          event.preventDefault();
          actions.undo();
        }
      }
      // Ctrl+Y or Cmd+Shift+Z for redo
      if ((event.ctrlKey || event.metaKey) && (event.key === 'y' || (event.shiftKey && event.key === 'z'))) {
        if (canRedo) {
          event.preventDefault();
          actions.redo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, actions]);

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
        <>
          <SaveStatusBar
            isDirty={state.isDirty}
            isSaving={state.isSaving}
            saveError={state.saveError}
            lastSavedAt={state.lastSavedAt}
            onRetry={performSave}
            onManualSave={performSave}
          />

          <div className="undo-redo-toolbar">
            <button
              className="btn-secondary undo-btn"
              onClick={actions.undo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
            >
              Undo
            </button>
            <button
              className="btn-secondary redo-btn"
              onClick={actions.redo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
            >
              Redo
            </button>
          </div>

          <div className="app-layout">
          <RequestSidebar
            requests={unassignedRequests}
            totalCount={state.requests.length}
          />

          <div className="main-content">
            <CalendarHeader
              weekLabel={weekLabel}
              isCurrentWeek={isCurrentWeek}
              onPrevWeek={goToPreviousWeek}
              onNextWeek={goToNextWeek}
              onToday={goToToday}
            />
            <CalendarGrid
              fields={state.fields}
              assignments={state.assignments}
              weekDays={weekDays}
              onEventClick={handleEventClick}
            />
          </div>
        </div>
        </>
      )}

      {selectedEvent && (
        <EventDetailsModal
          event={selectedEvent}
          fields={state.fields}
          onUpdate={handleEventUpdate}
          onDelete={handleEventDelete}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}

export default App;
