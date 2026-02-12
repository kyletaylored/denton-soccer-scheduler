import { useState, useEffect, useRef } from 'react';
import { DndContext, DragOverlay, PointerSensor, KeyboardSensor, useSensor, useSensors, pointerWithin, rectIntersection } from '@dnd-kit/core';
import { Container, Stack, Paper, Group, Title, Button, Box, LoadingOverlay, PasswordInput, Alert } from '@mantine/core';
import { useAuth } from '../hooks/useAuth.js';
import { useScheduleState } from '../hooks/useScheduleState.js';
import { useAutoSave } from '../hooks/useAutoSave.js';
import { useWeekNavigation } from '../hooks/useWeekNavigation.js';
import { fetchSchedule, fetchFields, fetchRequests } from '../services/api.js';
import { validateDrop } from '../utils/validationHelpers.js';
import { RequestSidebar } from '../components/RequestSidebar.jsx';
import { SaveStatusBar } from '../components/SaveStatusBar.jsx';
import { ConflictPanel } from '../components/ConflictPanel.jsx';
import { CalendarGrid } from '../components/Calendar/CalendarGrid.jsx';
import { CalendarHeader } from '../components/Calendar/CalendarHeader.jsx';
import { EventDetailsModal } from '../components/EventDetailsModal.jsx';
import { DragPreview } from '../components/DragPreview.jsx';
import '../styles/colors.css';
import '../App.css';

function AdminRoute() {
  // Authentication state
  const { isAuthenticated, isLoading, error, login, logout } = useAuth();

  // Password input state
  const [password, setPassword] = useState('');

  // Schedule state management
  const { state, actions, canUndo, canRedo } = useScheduleState();

  // Auto-save functionality
  const { performSave, hasConflicts } = useAutoSave(state, actions, {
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

  // Selected day state for calendar
  const [selectedDay, setSelectedDay] = useState(null);

  // Initialize selectedDay when weekDays change
  useEffect(() => {
    if (weekDays.length > 0) {
      const today = new Date();
      const todayInWeek = weekDays.find(d => d.toDateString() === today.toDateString());
      setSelectedDay(todayInWeek || weekDays[0]);
    }
  }, [weekDays]);

  // Active drag item state for DragOverlay
  const [activeDragItem, setActiveDragItem] = useState(null);

  // Configure drag-and-drop sensors
  const pointerSensor = useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  });
  const keyboardSensor = useSensor(KeyboardSensor);
  const sensors = useSensors(pointerSensor, keyboardSensor);

  // Custom collision detection for grid precision
  function customCollisionDetection(args) {
    const pointerCollisions = pointerWithin(args);
    if (pointerCollisions.length > 0) return pointerCollisions;
    return rectIntersection(args);
  }

  // Handle drag start events
  const handleDragStart = (event) => {
    setActiveDragItem(event.active.data.current);
  };

  // Handle drag over events for real-time validation
  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over || over.data.current.type !== 'calendar-slot') return;

    const draggedItem = active.data.current;
    const dropTarget = over.data.current;

    // Get division and duration from dragged item
    const division = draggedItem.type === 'unassigned-request'
      ? draggedItem.request.division
      : draggedItem.event.division;
    const duration = draggedItem.type === 'unassigned-request'
      ? (draggedItem.request.duration || 60)
      : (draggedItem.event.duration || 60);

    // Calculate end time
    const [h, m] = dropTarget.time.split(':').map(Number);
    const endMin = h * 60 + m + duration;
    const endTime = `${Math.floor(endMin / 60)}:${(endMin % 60).toString().padStart(2, '0')}`;

    // Build hypothetical assignment
    const hypothetical = {
      fieldId: dropTarget.fieldId,
      date: dropTarget.day,
      startTime: dropTarget.time,
      endTime,
      division,
    };

    // Exclude self when rescheduling (assignmentId is set for assigned-event type)
    const excludeId = draggedItem.assignmentId || null;

    // Validate
    const result = validateDrop(hypothetical, state.assignments, state.fields, excludeId);

    // Store in droppable data.current (synchronous, avoids race conditions)
    dropTarget.isValid = result.isValid;
    dropTarget.conflictReason = result.reason;
  };

  // Handle drag end events
  const handleDragEnd = (event) => {
    setActiveDragItem(null); // Clear preview first
    const { active, over } = event;
    if (!over) return; // Dropped outside any droppable

    const draggedItem = active.data.current;
    const dropTarget = over.data.current;

    // Check if drop is valid (set by onDragOver)
    if (dropTarget.type === 'calendar-slot' && dropTarget.isValid === false) {
      return; // Prevent invalid drop silently (visual feedback already shown during drag)
    }

    if (draggedItem.type === 'unassigned-request' && dropTarget.type === 'calendar-slot') {
      // Sidebar -> Calendar: assign request
      const request = draggedItem.request;
      const duration = request.duration || 60; // default 60 min
      const startTime = dropTarget.time;
      // Calculate end time from duration
      const [startH, startM] = startTime.split(':').map(Number);
      const endMinutes = startH * 60 + startM + duration;
      const endH = Math.floor(endMinutes / 60);
      const endM = endMinutes % 60;
      const endTime = `${endH}:${endM.toString().padStart(2, '0')}`;

      actions.assignRequest(
        request,
        dropTarget.fieldId,
        dropTarget.fieldName,
        dropTarget.day,
        startTime,
        endTime,
        duration
      );
    } else if (draggedItem.type === 'assigned-event' && dropTarget.type === 'calendar-slot') {
      // Calendar -> Calendar: reschedule
      actions.updateEvent(draggedItem.assignmentId, {
        fieldId: dropTarget.fieldId,
        fieldName: dropTarget.fieldName,
        date: dropTarget.day,
        startTime: dropTarget.time,
        // Recalculate endTime based on existing duration
        endTime: (() => {
          const duration = draggedItem.event.duration || 60;
          const [h, m] = dropTarget.time.split(':').map(Number);
          const endMin = h * 60 + m + duration;
          return `${Math.floor(endMin / 60)}:${(endMin % 60).toString().padStart(2, '0')}`;
        })(),
      });
    } else if (draggedItem.type === 'assigned-event' && dropTarget.type === 'sidebar-unassign') {
      // Calendar -> Sidebar: unassign
      actions.unassignRequest(draggedItem.assignmentId);
    }
  };

  // Handle drag cancel events
  const handleDragCancel = () => {
    setActiveDragItem(null);
  };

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
  // Track if we've already loaded data to prevent repeated fetches
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    // Only fetch once per authentication session
    if (isAuthenticated && !hasLoadedRef && !state.assignments.length) {
      hasLoadedRef.current = true;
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
  }, [isAuthenticated]); // Only depend on isAuthenticated, not actions

  // Handle login form submission
  const handleLogin = (e) => {
    e.preventDefault();
    login(password);
  };

  // Render login form when not authenticated
  if (!isAuthenticated) {
    return (
      <Container size="xs" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
        <Paper shadow="md" p="xl" radius="md" withBorder style={{ width: '100%' }}>
          <Stack>
            <Title order={2} ta="center">Denton Soccer Scheduler</Title>
            <Title order={3} ta="center" c="dimmed">Admin Login</Title>

            <form onSubmit={handleLogin}>
              <Stack>
                <PasswordInput
                  label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  autoFocus
                  size="md"
                />

                {error && <Alert color="red">{error}</Alert>}

                <Button type="submit" fullWidth size="md" loading={isLoading}>
                  Login
                </Button>
              </Stack>
            </form>
          </Stack>
        </Paper>
      </Container>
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
    <Container size="xl" px="md">
      <Stack gap="md">
        {/* Header */}
        <Paper shadow="xs" p="md" withBorder>
          <Group justify="space-between">
            <Title order={1}>Denton Soccer Scheduler</Title>
            <Button onClick={logout} variant="subtle">Logout</Button>
          </Group>
        </Paper>

        {/* Loading overlay - covers entire content area */}
        <Box pos="relative" style={{ minHeight: 400 }}>
          <LoadingOverlay
            visible={state.isLoading}
            zIndex={1000}
            overlayProps={{ radius: 'sm', blur: 2 }}
            loaderProps={{ color: 'blue', type: 'bars' }}
          />

          {/* Main content */}
          {!state.isLoading && !state.loadError && (
            <Stack gap="md">
              <SaveStatusBar
                isDirty={state.isDirty}
                isSaving={state.isSaving}
                saveError={state.saveError}
                lastSavedAt={state.lastSavedAt}
                hasConflicts={hasConflicts}
                onRetry={performSave}
                onManualSave={performSave}
              />

              <ConflictPanel conflicts={state.conflicts} />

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

              <DndContext
                sensors={sensors}
                collisionDetection={customCollisionDetection}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
                onDragCancel={handleDragCancel}
              >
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
                      weekDays={weekDays}
                      currentDay={selectedDay}
                      onDaySelect={setSelectedDay}
                    />
                    <CalendarGrid
                      fields={state.fields}
                      assignments={state.assignments}
                      weekDays={weekDays}
                      currentDay={selectedDay}
                      onEventClick={handleEventClick}
                    />
                  </div>
                </div>
                <DragOverlay dropAnimation={null}>
                  {activeDragItem ? <DragPreview activeItem={activeDragItem} /> : null}
                </DragOverlay>
              </DndContext>
            </Stack>
          )}

          {state.loadError && (
            <Alert color="red" title="Error loading data">
              {state.loadError}
            </Alert>
          )}
        </Box>
      </Stack>

      {selectedEvent && (
        <EventDetailsModal
          event={selectedEvent}
          fields={state.fields}
          onUpdate={handleEventUpdate}
          onDelete={handleEventDelete}
          onClose={handleCloseModal}
        />
      )}
    </Container>
  );
}

export default AdminRoute;
