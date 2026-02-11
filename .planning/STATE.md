# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-09)

**Core value:** Administrators must be able to visually assign practice times without spreadsheet errors, and parents must instantly see accurate schedules.
**Current focus:** Phase 4 - Drag-and-Drop Interactions

## Current Position

Phase: 4 of 7 (Drag-and-Drop Interactions)
Plan: 3 of 4 in current phase
Status: ✓ Complete
Last activity: 2026-02-11 — Completed Phase 4 plan 04-03 (Visual Feedback & Drop Zone Highlighting)

Progress: [████████░░] ~78%

## Performance Metrics

**Velocity:**
- Total plans completed: 13
- Average duration: 2.5 min
- Total execution time: 0.60 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-backend-foundation | 4 | 18 min | 4.5 min |
| 02-state-data-flow | 3 | 5 min | 1.7 min |
| 03-calendar-visualization | 3 | 6 min | 2.0 min |
| 04-drag-drop-scheduling | 3 | 7.8 min | 2.6 min |

**Recent Trend:**
- Last 5 plans: 03-03 (2 min), 04-01 (2.4 min), 04-02 (3.3 min), 04-03 (2.1 min)
- Trend: Excellent velocity, consistent sub-4 minute average

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- **01-01:** Use actual form-powered Requests schema with first/second preferences (provides better scheduling flexibility than planned single-choice schema)
- **01-02:** Use text/plain MIME type for API responses to prevent browser preflight OPTIONS requests (reduces latency)
- **01-02:** Implement client-side password hashing with SHA-256 for authentication (avoids sending plain-text passwords)
- **01-02:** Store configuration in PropertiesService for flexibility (SPREADSHEET_ID, ADMIN_PASSWORD_HASH)
- **01-03:** Use text/plain Content-Type on frontend POST requests to match backend and avoid CORS preflight (eliminates CORS errors)
- **01-04:** Use parallel Promise.all for data fetching (fetch schedule, fields, and requests simultaneously for faster load times)
- **02-01:** Use native structuredClone for state snapshots instead of JSON.parse/stringify (better performance and handles more data types)
- **02-01:** Pass state.assignments to saveSchedule() instead of empty array (save functionality now works with real data)
- **02-02:** Use id/teamName as unique identifier for requests (teamName serves as natural key when id unavailable)
- **02-02:** Calculate unassignedRequests as derived state during render (follows anti-pattern guidance from 02-RESEARCH.md)
- **02-02:** Set-based filtering with assignedRequestIds for O(1) lookup performance
- **02-03:** Use isDirty boolean for debounce trigger instead of state object to avoid infinite re-render loops
- **02-03:** Call rollback() after saveFailure() to preserve error message before state revert
- **02-03:** Skip auto-save on initial mount using hasMountedRef to prevent saving stale data
- **02-03:** 5-second debounce delay for auto-save to balance responsiveness with server load
- **03-01:** Use Monday (weekStartsOn: 1) as week start for soccer scheduling (practices run Mon-Fri)
- **03-01:** Pre-compute TIME_SLOTS array at module load for better render performance
- **03-01:** Display time labels only on the hour to reduce visual clutter
- **03-01:** Use CSS Grid with dynamic --field-count variable for responsive calendar layout
- **03-01:** Reuse App.css division color palette and extend to U16/U19 for consistency
- **03-02:** Use CSS Grid line placement (gridRow/gridColumn) for event positioning instead of absolute positioning
- **03-02:** Parse time format flexibly (handle both "15:00" and "3:00 PM" formats from reducer)
- **03-02:** Filter assignments to current week using useMemo for performance
- **03-02:** Add aria-label with full event details for screen reader accessibility
- **03-02:** Replace max-width constraint on #root to allow full-width calendar layout
- **03-03:** Use native <dialog> element for modal UI (built-in accessibility and focus management)
- **03-03:** DELETE_EVENT removes assignment permanently, distinct from UNASSIGN_REQUEST which restores to requests
- **03-03:** Use browser confirm() dialog for delete confirmation (simple and accessible)
- **03-03:** Form-based modal with defaultValue for simpler code and better performance
- **04-01:** Built custom useHistoryReducer hook instead of react-use-history-reducer (React 19 compatibility)
- **04-01:** Use checkpoint-based history with historyCheckpoint: true flag (prevents save/load from cluttering undo history)
- **04-01:** Support both Ctrl+Y and Cmd+Shift+Z for redo (cross-platform keyboard shortcuts)
- **04-02:** Add day selector tabs instead of showing entire week on single grid (provides precise drop targeting)
- **04-02:** Use 8px distance activation constraint for PointerSensor (prevents accidental drags when clicking)
- **04-02:** Use pointerWithin + rectIntersection collision detection (precise targeting with fallback)
- **04-03:** Use dropAnimation={null} for DragOverlay (prevents jitter since grid positioning is instant via reducer)
- **04-03:** Render DragOverlay unconditionally with conditional children (per dnd-kit docs for proper animation)

### Pending Todos

None yet.

### Blockers/Concerns

None yet.

## Session Continuity

Last session: 2026-02-11
Stopped at: Completed 04-03-PLAN.md (Visual Feedback & Drop Zone Highlighting)
Resume file: .planning/phases/04-drag-drop-scheduling/04-03-SUMMARY.md

## Phase 01 Status

**Phase 01 (Backend Foundation) is COMPLETE.**

All backend infrastructure is functional and integrated:
- ✓ Google Sheets database with Fields, Requests, Schedule tabs (01-01)
- ✓ Apps Script Web App API with authenticate, fetch, and save endpoints (01-02)
- ✓ Frontend authentication hook, API service, password hashing utility (01-03)
- ✓ Integrated UI with login flow, data display, and save functionality (01-04)

**Phase goal achieved:** Admin can authenticate and the application can read/write schedule data from Google Sheets

## Phase 02 Status

**Phase 02 (State & Data Flow) is COMPLETE.**

Completed:
- ✓ Centralized state management with useReducer (02-01)
- ✓ Request import and sidebar UI with filtering (02-02)
- ✓ Auto-save with rollback and visual status UI (02-03)

**Phase goal achieved:** State management with auto-save, rollback on failure, and visual feedback is fully functional

## Phase 03 Status

**Phase 03 (Calendar Visualization) is COMPLETE.**

Completed:
- ✓ Calendar grid foundation with date utilities and week navigation (03-01)
- ✓ Event rendering and positioning with calendar integration (03-02)
- ✓ Event details modal with edit/delete functionality (03-03)

**Phase goal achieved:** Visual calendar with event management (view, edit, delete) is fully functional. Admin can click events to view details, edit properties, or delete events. All changes auto-save after 5-second debounce.

## Phase 04 Status

**Phase 04 (Drag-and-Drop Interactions) is IN PROGRESS.**

Completed:
- ✓ Undo/redo foundation with history tracking and keyboard shortcuts (04-01)
- ✓ Drag-and-drop scheduling with three interaction patterns (04-02)
- ✓ Visual feedback with ghost preview and drop zone highlighting (04-03)

In Progress:
- [ ] Conflict warnings and overlap prevention

**Current status:** Complete drag-drop UX with visual feedback. Admin sees ghost preview following cursor during drag, drop zones highlight with color feedback (blue for time slots, orange for unassign zone), and source items show reduced opacity. Grab cursors indicate draggability. All operations integrate with undo/redo and auto-save. Next: collision detection and conflict warnings.
