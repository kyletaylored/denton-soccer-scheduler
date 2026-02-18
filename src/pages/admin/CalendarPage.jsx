import { useState, useEffect } from 'react';
import { Stack, Box, Group } from '@mantine/core';
import { DndContext, DragOverlay, PointerSensor, KeyboardSensor, useSensor, useSensors, pointerWithin, rectIntersection } from '@dnd-kit/core';
import { useWeekNavigation } from '../../hooks/useWeekNavigation.js';
import { validateDrop } from '../../utils/validationHelpers.js';
import { RequestSidebar } from '../../components/RequestSidebar.jsx';
import { SaveStatusBar } from '../../components/SaveStatusBar.jsx';
import { ConflictPanel } from '../../components/ConflictPanel.jsx';
import { CalendarGrid } from '../../components/Calendar/CalendarGrid.jsx';
import { CalendarHeader } from '../../components/Calendar/CalendarHeader.jsx';
import { DragPreview } from '../../components/DragPreview.jsx';

/**
 * CalendarPage component
 * Main scheduling interface with drag-drop, calendar grid, and request sidebar
 */
export function CalendarPage({ state, actions, hasConflicts, performSave, canUndo, canRedo }) {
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

    // Build hypothetical assignment object
    const hypothetical = {
      fieldId: dropTarget.fieldId,
      date: dropTarget.date,
      startTime: dropTarget.time,
      endTime: endTime,
      division: division
    };

    // Validate drop using synchronous mutation pattern
    const validationResult = validateDrop(
      hypothetical,
      state.assignments,
      state.fields,
      draggedItem.type === 'event' ? draggedItem.event.id : null
    );

    // Mutate data.current directly (synchronous, no React re-render delay)
    over.data.current.isValid = validationResult.isValid;
    over.data.current.validationReason = validationResult.reason;
  };

  // Handle drag end events
  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveDragItem(null);

    if (!over) return;

    const draggedItem = active.data.current;
    const dropTarget = over.data.current;

    // Route based on drop target type
    if (dropTarget.type === 'calendar-slot') {
      // Drop on calendar: assign or move event
      if (draggedItem.type === 'unassigned-request') {
        actions.assignRequest(draggedItem.request, dropTarget);
      } else if (draggedItem.type === 'event') {
        actions.moveEvent(draggedItem.event.id, dropTarget);
      }
    } else if (dropTarget.type === 'unassign-zone') {
      // Drop on sidebar unassign zone: unassign event
      if (draggedItem.type === 'event') {
        actions.unassignEvent(draggedItem.event.id);
      }
    }
  };

  // Filter requests to show only unassigned ones in sidebar
  const assignedRequestIds = new Set(
    state.assignments
      .map(a => a.requestId)
      .filter(Boolean)
  );

  const unassignedRequests = state.requests.filter(
    r => !assignedRequestIds.has(r.id || r.teamName)
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={customCollisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <Group data-component="CalendarPage-Root" align="flex-start" gap="md" style={{ flexWrap: 'nowrap', width: '100%' }}>
        {/* Request Sidebar - Fixed width, prevents scroll during drag */}
        <Box data-component="CalendarPage-SidebarContainer" style={{ flexShrink: 0, width: '320px', touchAction: 'none' }}>
          <RequestSidebar requests={unassignedRequests} totalCount={state.requests.length} />
        </Box>

        {/* Calendar area - Flex takes remaining space, allows horizontal scroll */}
        <Stack data-component="CalendarPage-CalendarArea" gap="md" style={{ flex: '1 1 0', minWidth: 0, maxWidth: '100%' }}>
            {/* Combined Save Status and Undo/Redo Toolbar - Fixed width */}
            <SaveStatusBar
              isDirty={state.isDirty}
              isSaving={state.isSaving}
              saveError={state.saveError}
              lastSavedAt={state.lastSavedAt}
              hasConflicts={hasConflicts}
              onRetry={performSave}
              onManualSave={performSave}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={actions.undo}
              onRedo={actions.redo}
            />

            <ConflictPanel conflicts={state.conflicts} />

            <CalendarHeader
              weekLabel={weekLabel}
              isCurrentWeek={isCurrentWeek}
              onPreviousWeek={goToPreviousWeek}
              onNextWeek={goToNextWeek}
              onToday={goToToday}
              weekDays={weekDays}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
            />

            {/* Calendar grid with horizontal scroll */}
            <Box data-component="CalendarPage-GridScrollContainer" style={{ overflowX: 'auto', overflowY: 'visible', minWidth: 0 }}>
              <CalendarGrid
                fields={state.fields}
                assignments={state.assignments}
                currentDay={selectedDay}
                onEditEvent={(id) => console.log('Edit event:', id)}
              />
            </Box>
          </Stack>
        </Group>

      {/* Drag overlay for ghost preview */}
      <DragOverlay dropAnimation={null}>
        {activeDragItem && <DragPreview item={activeDragItem} />}
      </DragOverlay>
    </DndContext>
  );
}
