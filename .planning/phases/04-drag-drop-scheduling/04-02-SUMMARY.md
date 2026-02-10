---
phase: 04-drag-drop-scheduling
plan: 02
subsystem: drag-drop-interactions
tags: [dnd-kit, drag-drop, calendar-scheduling, day-selection]
requires: [useHistoryReducer, scheduleReducer, CalendarGrid, RequestSidebar]
provides: [drag-drop-scheduling, day-navigation, visual-scheduling]
affects: [App.jsx, CalendarGrid, CalendarHeader, RequestSidebar, EventCard, RequestCard]
tech-stack:
  added: ["TimeSlotCell-component", "day-tabs", "unassign-drop-zone"]
  patterns: ["DndContext-wrapper", "droppable-cells", "draggable-cards", "sensor-configuration", "collision-detection"]
key-files:
  created:
    - src/components/Calendar/TimeSlotCell.jsx
  modified:
    - src/App.jsx
    - src/components/RequestCard.jsx
    - src/components/RequestSidebar.jsx
    - src/components/Calendar/EventCard.jsx
    - src/components/Calendar/CalendarGrid.jsx
    - src/components/Calendar/CalendarHeader.jsx
    - src/styles/calendar.css
    - src/App.css
decisions:
  - summary: "Add day selector tabs instead of showing entire week on single grid"
    rationale: "Each drop target needs a unique day+time+field combination. Single-day view with day tabs provides precise scheduling control and simplifies drop target identification."
    alternatives: ["show all 7 days as nested columns", "add day sub-headers within grid", "use date picker"]
    chosen: "day-tabs"
  - summary: "Use 8px distance activation constraint for PointerSensor"
    rationale: "Prevents accidental drags when user intends to click for event details modal. 8px threshold distinguishes clicks from drag intentions."
    alternatives: ["no constraint (immediate drag)", "time delay activation", "explicit drag handle"]
    chosen: "8px-distance"
  - summary: "Use pointerWithin + rectIntersection collision detection"
    rationale: "Pointer-based detection provides precise drop targeting. Fallback to rect intersection handles edge cases where pointer is outside droppable bounds."
    alternatives: ["rectIntersection only", "closestCenter", "closestCorners"]
    chosen: "pointerWithin-fallback"
metrics:
  duration_minutes: 3.3
  tasks_completed: 2
  files_created: 1
  files_modified: 8
  commits: 2
  completed_at: "2026-02-10T23:57:33Z"
---

# Phase 04 Plan 02: Drag-and-Drop Scheduling Summary

**One-liner:** Full drag-and-drop scheduling with three interaction patterns (sidebar-to-calendar assign, calendar-to-calendar reschedule, calendar-to-sidebar unassign), day tab navigation, and optimistic UI updates.

## What Was Built

Implemented complete drag-and-drop scheduling functionality with @dnd-kit/core:

1. **Droppable Calendar Cells** (`TimeSlotCell.jsx`):
   - New component replacing inline time-slot divs
   - useDroppable hook with field/time/day data payload
   - Visual drag-over state (blue highlight)
   - Precise drop targeting for scheduling

2. **Draggable Request Cards** (`RequestCard.jsx`):
   - useDraggable hook with 'unassigned-request' type
   - Transform-based drag feedback with opacity
   - Grab cursor indicator
   - Request data payload for assignment

3. **Draggable Event Cards** (`EventCard.jsx`):
   - useDraggable hook with 'assigned-event' type
   - Drag transform merged with grid positioning
   - High z-index during drag (appears above grid)
   - Event data payload for rescheduling/unassigning

4. **DndContext Wrapper** (`App.jsx`):
   - Wraps sidebar and calendar layout
   - PointerSensor with 8px distance activation constraint
   - KeyboardSensor for accessibility
   - Custom collision detection (pointerWithin + rectIntersection fallback)
   - handleDragEnd routing logic for three patterns:
     - **Unassigned request → calendar slot**: Creates assignment with calculated end time
     - **Event → different calendar slot**: Updates field/date/time
     - **Event → sidebar unassign zone**: Removes assignment

5. **Day Selection UI** (`CalendarHeader.jsx`):
   - Day tabs showing Mon-Sun with short date labels
   - Active day highlighted in blue
   - Click to switch between days of the week
   - Calendar grid filters to selected day only

6. **Unassign Drop Zone** (`RequestSidebar.jsx`):
   - Droppable zone at bottom of sidebar
   - Orange highlight on drag-over
   - Accepts assigned events to unassign them
   - Visual cue: "Drop here to unassign"

7. **CSS Enhancements**:
   - Day tab styles with active state
   - Unassign zone with drag-over state
   - Time slot drag-over highlight
   - Smooth transitions for visual feedback

## Deviations from Plan

None. Plan executed exactly as written. All components, interactions, and visual feedback implemented according to specification.

## Technical Implementation

### Drag-and-Drop Architecture

The implementation uses @dnd-kit/core's context-based architecture:

```
DndContext (App.jsx)
├── Sensors: PointerSensor (8px), KeyboardSensor
├── Collision Detection: pointerWithin → rectIntersection
└── onDragEnd Handler
    ├── Route 1: unassigned-request + calendar-slot → assignRequest()
    ├── Route 2: assigned-event + calendar-slot → updateEvent()
    └── Route 3: assigned-event + sidebar-unassign → unassignRequest()

Draggable Components:
├── RequestCard (type: 'unassigned-request', data: { request })
└── EventCard (type: 'assigned-event', data: { event, assignmentId })

Droppable Components:
├── TimeSlotCell (type: 'calendar-slot', data: { fieldId, fieldName, day, time })
└── RequestSidebar unassign zone (type: 'sidebar-unassign')
```

### Day Selection Logic

**Problem:** Calendar grid shows fields as columns and time as rows, but each drop target needs a unique day+time+field combination.

**Solution:** Single-day view with day tabs.

- CalendarGrid accepts `currentDay` prop (Date object)
- Filters assignments to only selected day: `eventDate === currentDayStr`
- Passes `currentDayStr` to each TimeSlotCell for drop targeting
- CalendarHeader displays 7 day tabs (Mon-Sun)
- App.jsx manages `selectedDay` state, initializes to today if in current week

This approach provides:
- Precise drop targets (each cell = specific day/time/field)
- Clean UI without nested columns
- Easy day navigation via tabs
- Consistent with weekly practice scheduling workflow

### Sensor Configuration

**Activation Constraint:**
```javascript
const pointerSensor = useSensor(PointerSensor, {
  activationConstraint: { distance: 8 },
});
```

**Rationale:** EventCards need both drag and click handlers (click opens details modal). Without distance constraint, short drags would trigger both interactions. 8px threshold distinguishes intentional drags from clicks.

**Alternative considered:** Separate drag handle (e.g., icon on card). Rejected because entire card as drag surface provides better UX - larger target, more intuitive.

### Collision Detection

**Strategy:**
```javascript
function customCollisionDetection(args) {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) return pointerCollisions;
  return rectIntersection(args);
}
```

**Primary:** `pointerWithin` - Drop target determined by pointer position. Provides precise targeting for small calendar cells.

**Fallback:** `rectIntersection` - Handles edge cases where pointer is outside droppable bounds but draggable rect overlaps. Ensures drops succeed even with imprecise aim.

**Alternative considered:** `closestCenter` - Rejected because it can select cells far from pointer position, leading to surprising drop results.

### End Time Calculation

When assigning a request to calendar:
```javascript
const duration = request.duration || 60; // Default 60 minutes
const [startH, startM] = startTime.split(':').map(Number);
const endMinutes = startH * 60 + startM + duration;
const endH = Math.floor(endMinutes / 60);
const endM = endMinutes % 60;
const endTime = `${endH}:${endM.toString().padStart(2, '0')}`;
```

Handles durations crossing hour boundaries (e.g., 3:45 PM + 60 min = 4:45 PM).

### History Integration

All drag-drop operations automatically create undo checkpoints:
- `assignRequest` → `historyCheckpoint: true` (set in useScheduleState)
- `updateEvent` → `historyCheckpoint: true`
- `unassignRequest` → `historyCheckpoint: true`

Users can undo/redo drag operations via Ctrl+Z/Ctrl+Y or toolbar buttons.

## Files Changed

### Created
- `src/components/Calendar/TimeSlotCell.jsx` — Droppable calendar cell component

### Modified
- `src/App.jsx` — DndContext wrapper, handleDragEnd logic, selectedDay state, day tab integration
- `src/components/RequestCard.jsx` — Added useDraggable hook with transform and opacity
- `src/components/Calendar/EventCard.jsx` — Added useDraggable hook with drag transform merged with grid positioning
- `src/components/Calendar/CalendarGrid.jsx` — Use TimeSlotCell, filter by currentDay, pass day to cells
- `src/components/Calendar/CalendarHeader.jsx` — Add day tabs with active state
- `src/components/RequestSidebar.jsx` — Add droppable unassign zone
- `src/styles/calendar.css` — Day tab styles and time-slot drag-over state
- `src/App.css` — Unassign zone styles with drag-over state

## Verification Results

All verification checks passed:

✓ `npm run build` completes without errors
✓ DndContext wraps sidebar and calendar (3 occurrences in App.jsx)
✓ handleDragEnd defined and used (2 occurrences in App.jsx)
✓ useSensor for PointerSensor and KeyboardSensor (4 occurrences in App.jsx)
✓ TimeSlotCell imported and used in CalendarGrid (3 occurrences)
✓ useDroppable in TimeSlotCell (2 occurrences)
✓ useDroppable in RequestSidebar (2 occurrences)
✓ sidebar-unassign type in RequestSidebar (2 occurrences)
✓ currentDay prop in CalendarGrid (7 occurrences)
✓ day-tab class in CalendarHeader (2 occurrences)

## Testing Notes

**Manual testing recommended:**

1. **Sidebar to Calendar (Assign):**
   - Drag RequestCard from sidebar to any time slot
   - Verify event appears at correct field/time/day
   - Verify request disappears from sidebar
   - Verify undo restores request to sidebar

2. **Calendar to Calendar (Reschedule):**
   - Drag EventCard to different time slot (same or different field)
   - Verify event moves to new position
   - Verify day tabs update to show event on correct day
   - Verify undo restores original position

3. **Calendar to Sidebar (Unassign):**
   - Drag EventCard to orange unassign zone at bottom of sidebar
   - Verify event disappears from calendar
   - Verify request reappears in sidebar
   - Verify undo restores event to calendar

4. **Day Navigation:**
   - Click each day tab (Mon-Sun)
   - Verify calendar shows only that day's events
   - Verify drop targets use correct date when assigning

5. **Click vs Drag:**
   - Click EventCard (no drag) → details modal should open
   - Drag EventCard short distance → should NOT open modal
   - Verify 8px threshold works correctly

6. **Visual Feedback:**
   - Drag over time slot → blue highlight appears
   - Drag over unassign zone → orange highlight appears
   - During drag → card opacity 50%, z-index high

**Expected behavior:**
- All three drag-drop patterns work smoothly
- Calendar filters to selected day
- Undo/redo works for all drag operations
- Auto-save triggers 5 seconds after drop
- No conflicts between click and drag handlers

## Integration Points

### Upstream Dependencies
- `useScheduleState` — Provides `actions.assignRequest()`, `actions.updateEvent()`, `actions.unassignRequest()`
- `useHistoryReducer` — Automatically creates checkpoints for drag actions
- `scheduleReducer` — Handles ASSIGN_REQUEST, UPDATE_EVENT, UNASSIGN_REQUEST actions
- `useWeekNavigation` — Provides `weekDays` array for day tabs

### Downstream Consumers
- Phase 04 Plan 03 (Visual Feedback & Validation) — Will add conflict detection, time constraints, visual warnings
- Phase 04 Plan 04 (Collision Detection & Overlaps) — Will add overlap prevention, duration validation

### Foundation for Phase 04 Completion
This plan establishes the core drag-drop UX that subsequent plans will enhance:
- **04-03**: Visual feedback during drag (ghost preview, invalid zones, field colors)
- **04-04**: Collision detection (prevent overlaps, show conflicts, suggest alternatives)

## Self-Check

Verifying all claimed files and commits exist:

✓ FOUND: src/components/Calendar/TimeSlotCell.jsx (created)
✓ FOUND: src/App.jsx (modified)
✓ FOUND: src/components/RequestCard.jsx (modified)
✓ FOUND: src/components/Calendar/EventCard.jsx (modified)
✓ FOUND: src/components/Calendar/CalendarGrid.jsx (modified)
✓ FOUND: src/components/Calendar/CalendarHeader.jsx (modified)
✓ FOUND: src/components/RequestSidebar.jsx (modified)
✓ FOUND: src/styles/calendar.css (modified)
✓ FOUND: src/App.css (modified)
✓ FOUND: commit 6339e87 (Task 1: draggable cards and droppable cells)
✓ FOUND: commit d6d9a19 (Task 2: DndContext wiring and day selection)

## Self-Check: PASSED

All files and commits verified successfully.
