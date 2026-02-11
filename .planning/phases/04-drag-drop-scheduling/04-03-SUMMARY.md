---
phase: 04-drag-drop-scheduling
plan: 03
subsystem: drag-drop-visual-feedback
tags: [dnd-kit, drag-overlay, visual-feedback, ghost-preview, drop-zones]
requires: [DndContext, draggable-cards, droppable-cells]
provides: [drag-ghost-preview, drop-zone-highlighting, drag-visual-feedback]
affects: [App.jsx, DragPreview, RequestCard, EventCard, TimeSlotCell]
tech-stack:
  added: ["DragOverlay-component", "DragPreview-component", "drag-preview-styles"]
  patterns: ["ghost-overlay-pattern", "drop-zone-feedback", "cursor-states"]
key-files:
  created:
    - src/components/DragPreview.jsx
  modified:
    - src/App.jsx
    - src/App.css
    - src/styles/calendar.css
decisions:
  - summary: "Use dropAnimation={null} for DragOverlay to disable default drop animation"
    rationale: "Items snap immediately to grid positions via reducer state updates. Default animation causes visual jitter since the item position is controlled by grid placement, not animation."
    alternatives: ["use default animation", "custom animation duration"]
    chosen: "disable-animation"
  - summary: "Render DragOverlay unconditionally with conditional children"
    rationale: "Per dnd-kit docs, DragOverlay must always be mounted (not conditionally rendered) for animations to work correctly. Only children should be conditional based on drag state."
    alternatives: ["conditionally render entire DragOverlay", "use portal"]
    chosen: "always-render-overlay"
metrics:
  duration_minutes: 2.1
  tasks_completed: 2
  files_created: 1
  files_modified: 3
  commits: 2
  completed_at: "2026-02-11T00:02:41Z"
---

# Phase 04 Plan 03: Visual Feedback & Drop Zone Highlighting Summary

**One-liner:** Ghost preview overlay with compact drag cards and drop zone visual feedback (blue highlights for time slots, orange for unassign zone, grab cursors).

## What Was Built

Implemented complete visual feedback system for drag-and-drop operations:

1. **DragPreview Component** (`DragPreview.jsx`):
   - Renders ghost overlay that follows cursor during drag
   - Two preview variants based on drag item type:
     - **Unassigned requests**: White card with blue border, shows team/division/duration
     - **Assigned events**: Color-coded card matching calendar event colors, shows team/division
   - Uses `getEventCardStyle()` for consistent division color theming
   - Compact design (140-200px width) for clean visual feedback

2. **DragOverlay Integration** (`App.jsx`):
   - Added `activeDragItem` state to track currently dragged item
   - `onDragStart` handler sets active item from drag data
   - `onDragEnd` clears active item (preview disappears on drop)
   - `onDragCancel` clears active item (preview disappears on cancel)
   - DragOverlay rendered inside DndContext with `dropAnimation={null}`
   - Always rendered (not conditional) per dnd-kit best practices

3. **Visual Feedback Styles** (`App.css`):
   - **Drag Preview**: Box shadow, rounded corners, pointer-events: none
   - **Request Card**: Grab cursor, reduced opacity (0.4) during drag
   - **Drag Preview Request**: White background, blue border, flex column layout
   - **Drag Preview Event**: Border-left styling, division color background
   - Truncated text with ellipsis for long team names

4. **Drop Zone Feedback** (`calendar.css`):
   - **Time Slot Hover**: Blue dashed border (2px) and light blue background (#e3f2fd)
   - **Transition**: 150ms ease for smooth highlight appearance
   - **Event Card Cursor**: Grab cursor on hover, grabbing during drag
   - **Event Card Dragging**: Reduced opacity (0.4) at origin position

## Deviations from Plan

None. Plan executed exactly as written. All components, styles, and visual feedback implemented according to specification.

## Technical Implementation

### Ghost Preview Architecture

The ghost preview system uses dnd-kit's DragOverlay component with custom rendering:

```
DndContext (App.jsx)
├── activeDragItem state
├── onDragStart → setActiveDragItem(event.active.data.current)
├── onDragEnd → setActiveDragItem(null)
├── onDragCancel → setActiveDragItem(null)
└── DragOverlay (dropAnimation={null})
    └── DragPreview (activeItem={activeDragItem})
        ├── Preview for 'unassigned-request' type
        └── Preview for 'assigned-event' type
```

**Key design decision:** DragOverlay is always rendered (not `{activeDragItem && <DragOverlay>}`). Only the children are conditional. This ensures dnd-kit's animation system works correctly.

### Drop Animation Disabled

**Problem:** Default dnd-kit drop animation moves the dragged item from cursor position to drop target. But our calendar uses CSS Grid positioning - the item snaps immediately to its grid cell via reducer state update.

**Solution:** `dropAnimation={null}` disables the default animation. This prevents visual jitter where the animation conflicts with grid placement.

**Result:** Clean instant snap to grid position on drop.

### Visual Feedback States

The implementation provides three visual cues during drag operations:

1. **Source Feedback** (origin card):
   - Reduced opacity (0.4) via `isDragging` from useDraggable
   - Grab cursor on hover, grabbing cursor during drag
   - Indicates item is "taken" but still shows position

2. **Ghost Preview** (follows cursor):
   - Compact card with shadow (0 4px 12px rgba(0,0,0,0.2))
   - Division color coding for events
   - Essential info only (team/division/duration)
   - pointer-events: none (doesn't interfere with drop detection)

3. **Drop Target Feedback** (destination):
   - Blue dashed border + light blue background for time slots
   - Orange background for unassign zone
   - 150ms transition for smooth appearance
   - Higher specificity (.time-slot.drag-over) wins over hover state

### Cursor States

The cursor provides immediate affordance:

```css
.request-card { cursor: grab; }
.request-card:active { cursor: grabbing; }
.event-card { cursor: grab; }
.event-card:active { cursor: grabbing; }
```

**Why both request and event cards?**
- Request cards drag from sidebar to calendar (assign)
- Event cards drag within calendar (reschedule) and to sidebar (unassign)
- Both need grab cursor to indicate draggability

### Color Consistency

DragPreview uses the same color system as calendar event cards:

```javascript
// For assigned events
const colorStyle = getEventCardStyle(event.division);
// Returns { backgroundColor, borderLeftColor, color }
```

This ensures ghost preview matches the final rendered event appearance. Users get consistent visual feedback throughout the drag operation.

## Files Changed

### Created
- `src/components/DragPreview.jsx` — Ghost preview component rendering compact cards

### Modified
- `src/App.jsx` — DragOverlay integration, activeDragItem state, drag handlers
- `src/App.css` — Drag preview styles, request card cursor/opacity, general styles
- `src/styles/calendar.css` — Time slot drag-over feedback, event card cursor/opacity

## Verification Results

All verification checks passed:

✓ `npm run build` completes without errors (built in 542ms)
✓ DragOverlay imported and used in App.jsx (4 occurrences)
✓ DragPreview imported and used in App.jsx (2 occurrences)
✓ onDragStart handler registered (1 occurrence)
✓ onDragCancel handler registered (1 occurrence)
✓ activeDragItem state tracked (2 occurrences)
✓ DragPreview.jsx file exists
✓ drag-preview styles in App.css (6 occurrences)
✓ drag-over styles in calendar.css (1 occurrence)
✓ cursor: grab in calendar.css (2 occurrences)
✓ cursor: grab in App.css (2 occurrences)

## Testing Notes

**Manual testing recommended:**

1. **Ghost Preview - Request Drag:**
   - Drag RequestCard from sidebar
   - Verify compact preview appears at cursor (white card, blue border)
   - Preview shows team name, division, duration
   - Source card shows reduced opacity (0.4)
   - Preview disappears on drop or cancel

2. **Ghost Preview - Event Drag:**
   - Drag EventCard from calendar
   - Verify compact preview appears at cursor (color-coded card)
   - Preview shows team name and division
   - Preview color matches event division color
   - Source card shows reduced opacity (0.4)
   - Preview disappears on drop or cancel

3. **Drop Zone Feedback - Time Slots:**
   - Drag request or event over calendar time slots
   - Verify blue dashed border and light blue background appear
   - Hover highlight is smooth (150ms transition)
   - Highlight appears on pointer-within detection
   - Highlight disappears when drag moves away

4. **Drop Zone Feedback - Unassign Zone:**
   - Drag event to orange unassign zone in sidebar
   - Verify orange border and background appear
   - Zone text color changes to orange
   - Highlight disappears after drop or drag-away

5. **Cursor States:**
   - Hover over RequestCard → grab cursor
   - Hover over EventCard → grab cursor
   - Start dragging → grabbing cursor
   - Drop or cancel → grab cursor restored

6. **No Animation Jitter:**
   - Drop request on calendar → event appears instantly at grid position
   - No visible animation between cursor position and final position
   - No visual lag or stutter

**Expected behavior:**
- Ghost preview always follows cursor during drag
- Source cards show reduced opacity but remain visible
- Drop zones highlight when hovered during drag
- No animation conflicts with grid positioning
- All transitions are smooth (no flicker)

## Integration Points

### Upstream Dependencies
- `@dnd-kit/core` — DragOverlay component, useDraggable isDragging state
- `useScheduleState` — No changes required (already provides drag handlers)
- `getEventCardStyle` — Used for color-coding event previews
- Existing draggable/droppable components — Work seamlessly with new visual feedback

### Downstream Consumers
- Phase 04 Plan 04 (Collision Detection) — Will add conflict warnings that can be styled similarly
- Future enhancements — Can extend DragPreview with additional info (time, field name)

### Foundation for Phase 04 Completion
This plan completes the core drag-drop visual experience. The final plan (04-04) will add:
- Collision detection (prevent double-booking same time/field)
- Overlap warnings (visual indicators when events conflict)
- Constraint validation (e.g., practice within operating hours)

## Self-Check

Verifying all claimed files and commits exist:

✓ FOUND: src/components/DragPreview.jsx (created)
✓ FOUND: src/App.jsx (modified)
✓ FOUND: src/App.css (modified)
✓ FOUND: src/styles/calendar.css (modified)
✓ FOUND: commit 6b01b07 (Task 1: DragOverlay and DragPreview)
✓ FOUND: commit 1c73560 (Task 2: visual feedback styles)

## Self-Check: PASSED

All files and commits verified successfully.
