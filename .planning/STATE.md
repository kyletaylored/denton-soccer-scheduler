# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-09)

**Core value:** Administrators must be able to visually assign practice times without spreadsheet errors, and parents must instantly see accurate schedules.
**Current focus:** Phase 6 - Public View

## Current Position

Phase: 6 of 7 (Public View)
Plan: 5 of 5 in current phase
Status: ✓ Complete
Last activity: 2026-02-12 — Completed Phase 6 plan 06-05 (Admin UI Mantine Refactor)

Progress: [█████████░] ~99%

## Performance Metrics

**Velocity:**
- Total plans completed: 20
- Average duration: 2.5 min
- Total execution time: 0.95 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-backend-foundation | 4 | 18 min | 4.5 min |
| 02-state-data-flow | 3 | 5 min | 1.7 min |
| 03-calendar-visualization | 3 | 6 min | 2.0 min |
| 04-drag-drop-scheduling | 3 | 7.8 min | 2.6 min |
| 05-validation-rules | 2 | 7.4 min | 3.7 min |
| 06-public-view | 5 | 13.2 min | 2.6 min |

**Recent Trend:**
- Last 5 plans: 06-02 (3.0 min), 06-03 (1.9 min), 06-04 (3.2 min), 06-05 (2.3 min)
- Trend: Excellent velocity maintained, consistent execution times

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
- **05-01:** Use strict less-than for overlap detection: adjacent events (16:00-17:00 and 17:00-18:00) do NOT overlap
- **05-01:** Recalculate entire conflicts array on every mutation instead of incremental updates for correctness
- **05-01:** Use synchronous data.current mutation in onDragOver to avoid race conditions with isOver state changes
- **05-01:** Default droppable isValid to true so slots without evaluation show as valid
- **05-01:** Add vitest as test framework (Vite-native, faster than Jest for ESM projects)
- **05-02:** Place ConflictPanel between SaveStatusBar and undo-redo toolbar for visual hierarchy
- **05-02:** Use same hasConflicts variable in both guard clause and debounce effect for consistency
- **05-02:** Block manual "Save now" button with same guard as auto-save to prevent any save when conflicts exist
- **05-02:** Keep undo/redo enabled when conflicts exist so users can undo their way out
- **05-02:** Server conflict handling returns structured error message (client ready for future BACKEND-07)
- **06-01:** Use BrowserRouter for client-side routing with /admin, /public, and root redirect
- **06-01:** Delete App.jsx entirely rather than keeping as re-export wrapper
- **06-01:** Place AdminRoute.jsx in routes/ subdirectory with updated import paths
- **06-01:** Root (/) redirects to /public, unknown paths also redirect to /public
- **06-02:** Use CSS-only responsive toggle (display: none/block) instead of JavaScript window.innerWidth for layout switching
- **06-02:** Both mobile list and desktop calendar always render in DOM; CSS controls visibility at 768px breakpoint
- **06-02:** 30-second polling interval for auto-refresh balances freshness with server load
- **06-02:** Natural sort for divisions (parse number from string) ensures U6 < U10 < U16 order
- **06-03:** Use Mantine UI v7.15+ for professional, accessible component library foundation
- **06-03:** Configure PostCSS with .cjs extension for ESM compatibility (package.json has type: module)
- **06-03:** Map all seven division colors (U6-U19) to Mantine color scales with 10 shades each
- **06-03:** Wrap entire app at main.jsx level (affects both admin and public routes)
- **06-04:** Use LoadingOverlay only on initial load (when lastUpdated is null) to prevent calendar flash
- **06-04:** Implement desktop-first CSS: calendar visible by default, mobile list only <768px
- **06-04:** Calendar always renders structure (no conditional rendering) to eliminate flash
- **06-04:** Replace native select with Mantine Select (searchable, clearable) for better UX
- **06-04:** Add empty state handling with IconCalendarOff for both calendar and mobile list views
- **06-04:** Replace week nav buttons with ActionIcon components for consistent iconography
- **06-05:** Use Mantine LoadingOverlay to eliminate admin view loading flicker
- **06-05:** Replace vanilla login form with Mantine PasswordInput and Button with loading state
- **06-05:** Refactor SaveStatusBar with Mantine Badge components for all status states
- **06-05:** Use color-coded badges: green (saved), blue (saving), gray (unsaved), yellow (blocked), red (error)
- **06-05:** Replace ConflictPanel with Mantine Alert component (filled red variant for visibility)
- **06-05:** Use date-fns format for timestamp display instead of custom formatTimeAgo

### Pending Todos

None yet.

### Blockers/Concerns

None yet.

## Session Continuity

Last session: 2026-02-12
Stopped at: Completed 06-05-PLAN.md (Admin UI Mantine Refactor)
Resume file: .planning/phases/06-public-view/06-05-SUMMARY.md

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

**Phase 04 (Drag-and-Drop Interactions) is COMPLETE.**

Completed:
- ✓ Undo/redo foundation with history tracking and keyboard shortcuts (04-01)
- ✓ Drag-and-drop scheduling with three interaction patterns (04-02)
- ✓ Visual feedback with ghost preview and drop zone highlighting (04-03)

**Phase goal achieved:** Full drag-and-drop interaction system with undo/redo, three drop patterns (sidebar→calendar, calendar→calendar, calendar→sidebar), visual feedback with ghost preview and drop zone highlighting. All operations integrate with state management and auto-save.

## Phase 05 Status

**Phase 05 (Validation Rules) is IN PROGRESS.**

Completed:
- ✓ Core validation engine with time overlap detection and field restrictions (05-01)
- ✓ Conflict panel UI with auto-save blocking (05-02)

In Progress:
- [ ] Future enhancements (05-03 if needed)

**Current status:** Validation engine complete with TDD coverage (24 tests). Real-time drag validation shows green checkmark for valid drops, red X for invalid. ConflictPanel displays all scheduling conflicts with accessible UI (role="alert", type badges). Auto-save blocked when conflicts exist (hasConflicts guard). SaveStatusBar shows "Save blocked" warning. Undo/redo remains enabled. Server conflict response handling ready for BACKEND-07. Phase 5 core functionality complete.

## Phase 06 Status

**Phase 06 (Public View) is COMPLETE.**

Completed:
- ✓ Routing foundation with multi-route architecture (06-01)
- ✓ Public schedule view with responsive layout and auto-refresh (06-02)
- ✓ Mantine UI library setup with custom theme (06-03)
- ✓ Public view Mantine refactor with desktop-first design (06-04)
- ✓ Admin view Mantine refactor with smooth loading and professional UI (06-05)

**Phase goal achieved:** Public schedule view fully functional at /public with professional Mantine UI components throughout. Desktop-first responsive design with calendar visible by default. Mobile list view on screens <768px. No calendar flash on refresh - smooth LoadingOverlay on initial load only. Searchable, clearable filters using Mantine Select. Professional empty state handling with icons and helpful messages. Week navigation uses Mantine ActionIcon buttons. All PUBLIC-01 through PUBLIC-08 requirements satisfied with polished, accessible UI. Admin view now also uses Mantine components with smooth LoadingOverlay, professional status indicators (color-coded badges), and Alert-based conflict display. Complete UI consistency across admin and public views.
