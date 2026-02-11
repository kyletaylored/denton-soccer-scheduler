# Roadmap: Denton Soccer Association Scheduler

## Overview

This roadmap transforms spreadsheet-based soccer practice scheduling into a visual drag-and-drop system. We start by building the Google Sheets backend and authentication layer, then layer in state management and calendar visualization. Next comes interactive scheduling with drag-drop and undo capabilities, followed by validation rules to prevent conflicts. Finally, we add a mobile-responsive public view and polish the user experience. Each phase delivers verifiable capability that moves closer to replacing manual scheduling workflows.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Backend Foundation** - Google Sheets database and Apps Script API with authentication
- [ ] **Phase 2: State & Data Flow** - State management, data loading, and request import
- [ ] **Phase 3: Calendar Visualization** - Read-only calendar with event display and details
- [x] **Phase 4: Drag-Drop Scheduling** - Interactive scheduling with undo/redo
- [x] **Phase 5: Validation & Rules** - Conflict detection and division rules enforcement
- [ ] **Phase 6: Public View** - Mobile-responsive public schedule viewing
- [ ] **Phase 7: Polish & Usability** - Final UX improvements and print support

## Phase Details

### Phase 1: Backend Foundation
**Goal**: Admin can authenticate and the application can read/write schedule data from Google Sheets
**Depends on**: Nothing (first phase)
**Requirements**: BACKEND-01, BACKEND-02, BACKEND-03, BACKEND-04, BACKEND-05, BACKEND-08, AUTH-01, AUTH-02, AUTH-03, AUTH-04
**Success Criteria** (what must be TRUE):
  1. Google Sheets database exists with four tabs (Requests, Fields, Schedule, Config) containing sample data
  2. Admin can authenticate with shared password and receive authentication token
  3. Application can fetch schedule data from Google Sheets via Apps Script endpoint
  4. Application can save schedule assignments to Google Sheets via Apps Script endpoint
  5. Apps Script API uses proper CORS headers to avoid browser errors
**Plans**: 4 plans in 4 waves

Plans:
- [x] 01-01-PLAN.md — Create Google Sheets database structure with sample data
- [x] 01-02-PLAN.md — Build and deploy Apps Script Web App API with CORS support
- [x] 01-03-PLAN.md — Implement frontend authentication and API integration
- [x] 01-04-PLAN.md — Wire authentication and data fetching into application UI (gap closure)

### Phase 2: State & Data Flow
**Goal**: Application manages schedule state with optimistic updates, dirty tracking, and request import
**Depends on**: Phase 1
**Requirements**: STATE-01, STATE-02, STATE-03, STATE-04, STATE-05, STATE-06, STATE-07, IMPORT-01, IMPORT-02, IMPORT-03, IMPORT-04, IMPORT-05, BACKEND-06
**Success Criteria** (what must be TRUE):
  1. Application loads current schedule from Google Sheets on mount with loading spinner
  2. Coach requests from Google Form are imported and appear in unassigned sidebar
  3. Visual indicator shows when there are unsaved changes
  4. Failed saves automatically roll back UI to previous state with error message
  5. Successful saves display "Last saved" timestamp
**Plans**: 3 plans in 3 waves

Plans:
- [ ] 02-01-PLAN.md — State foundation: schedule reducer, useScheduleState hook, and App.jsx integration with loading spinner
- [ ] 02-02-PLAN.md — Request import: RequestCard/RequestSidebar components with unassigned filtering and sidebar layout
- [ ] 02-03-PLAN.md — Auto-save and dirty tracking: useDebounce, useAutoSave hooks, SaveStatusBar with rollback on failure

### Phase 3: Calendar Visualization
**Goal**: Admin can view schedule as a visual calendar grid with event details
**Depends on**: Phase 2
**Requirements**: CAL-01, CAL-02, CAL-03, CAL-04, CAL-05, CAL-06, CAL-07, EVENT-01, EVENT-02, EVENT-03, EVENT-04, EVENT-05
**Success Criteria** (what must be TRUE):
  1. Calendar displays time slots (3pm-10pm) on Y-axis and fields as columns on X-axis
  2. Assigned practices appear on calendar with team name and division color-coding
  3. Calendar defaults to current week and allows navigation to previous/next weeks
  4. Admin can click any event to view details panel showing team, division, field, time, duration, notes
  5. Admin can edit event details or delete events from details panel
**Plans**: 3 plans in 3 waves

Plans:
- [ ] 03-01-PLAN.md — Calendar grid foundation: install date-fns, create date/calendar/color utilities, build CalendarGrid and CalendarHeader with week navigation
- [ ] 03-02-PLAN.md — Event display: create EventCard component with division color-coding, position events on grid, integrate calendar into App.jsx
- [ ] 03-03-PLAN.md — Event details modal: view/edit/delete events, extend reducer with UPDATE_EVENT and DELETE_EVENT actions

### Phase 4: Drag-Drop Scheduling
**Goal**: Admin can assign practices by dragging from sidebar to calendar with full undo/redo support
**Depends on**: Phase 3
**Requirements**: DRAG-01, DRAG-02, DRAG-03, DRAG-04, DRAG-05, DRAG-06, DRAG-07, UNDO-01, UNDO-02, UNDO-03, UNDO-04
**Success Criteria** (what must be TRUE):
  1. Admin can drag unassigned request from sidebar to calendar time slot to create assignment
  2. Admin can drag existing assignment to different time/field to reschedule
  3. Admin can drag assignment back to sidebar to unassign
  4. Dragged events show ghost preview at drop location during drag operation
  5. Admin can undo last 20 drag-drop operations using Ctrl+Z or undo button
  6. Admin can redo previously undone operations using Ctrl+Y or redo button
**Plans**: 3 plans in 3 waves

Plans:
- [x] 04-01-PLAN.md — Install dnd-kit and history reducer, wrap useScheduleState with undo/redo (max 20), add toolbar buttons and keyboard shortcuts
- [x] 04-02-PLAN.md — Core drag-and-drop: DndContext, draggable RequestCard/EventCard, droppable TimeSlotCell, day tabs, sidebar unassign zone, handleDragEnd routing
- [x] 04-03-PLAN.md — Ghost preview with DragOverlay, drop zone visual feedback, drag-drop styling polish

### Phase 5: Validation & Rules
**Goal**: System prevents scheduling conflicts and enforces division-to-field restrictions
**Depends on**: Phase 4
**Requirements**: CONFLICT-01, CONFLICT-02, CONFLICT-03, CONFLICT-04, CONFLICT-05, CONFLICT-06, CONFLICT-07, RULES-01, RULES-02, RULES-03, RULES-04, BACKEND-07
**Success Criteria** (what must be TRUE):
  1. System detects time overlap conflicts (same field, overlapping times) in real-time
  2. Conflicting drop zones show red visual indicator during drag operation
  3. Valid drop zones show green visual indicator during drag operation
  4. System prevents dropping events on conflicting time slots
  5. Conflict summary panel lists all violations and blocks publish until resolved
  6. System enforces division-to-field restrictions (e.g., U10 cannot use U6 fields)
  7. Server-side validation prevents saving conflicting assignments even if client bypassed
**Plans**: 2 plans in 2 waves

Plans:
- [x] 05-01-PLAN.md — Core validation engine with TDD, real-time drag feedback, and conflict detection
- [x] 05-02-PLAN.md — ConflictPanel UI with auto-save blocking and server validation handling

Plans:
- [ ] 05-01-PLAN.md — Core validation engine (TDD), real-time drag feedback with valid/invalid indicators, reducer conflict tracking
- [ ] 05-02-PLAN.md — ConflictPanel UI, auto-save blocking when conflicts exist, server validation response handling

### Phase 6: Public View
**Goal**: Parents and coaches can view schedules on mobile devices without authentication
**Depends on**: Phase 5
**Requirements**: PUBLIC-01, PUBLIC-02, PUBLIC-03, PUBLIC-04, PUBLIC-05, PUBLIC-06, PUBLIC-07, PUBLIC-08
**Success Criteria** (what must be TRUE):
  1. Public view displays read-only schedule at dedicated URL without login
  2. Public view is mobile-responsive with no horizontal scroll on phones
  3. Parents can filter schedule by team name or division
  4. Schedule displays as list format on mobile (<768px) and calendar grid on tablet/desktop (≥768px)
  5. Public view automatically updates when admin saves schedule changes
**Plans**: 2 plans in 2 waves

Plans:
- [ ] 06-01-PLAN.md — Install react-router-dom, refactor App.jsx into AdminRoute, configure BrowserRouter with /admin and /public routes
- [ ] 06-02-PLAN.md — Build PublicRoute with responsive mobile list/desktop calendar, team/division filters, 30-second polling, week navigation

### Phase 7: Polish & Usability
**Goal**: Application provides professional UX with print support, search, and helpful empty states
**Depends on**: Phase 6
**Requirements**: UI-01, UI-02, UI-03, UI-04, UI-05, UI-06, UI-07
**Success Criteria** (what must be TRUE):
  1. Print-friendly CSS allows printing clean schedule without UI chrome
  2. All async operations show loading states (spinners or skeletons)
  3. Error messages are user-friendly (not technical error codes)
  4. Empty calendar shows helpful message ("Drag from sidebar to assign practices")
  5. Sidebar search allows filtering requests by team name
  6. Calendar scrolls to current time range (not midnight) on load
**Plans**: TBD

Plans:
- [ ] 07-01: [Brief description]

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Backend Foundation | 4/4 | ✓ Complete | 2026-02-10 |
| 2. State & Data Flow | 0/3 | Planned | - |
| 3. Calendar Visualization | 0/3 | Planned | - |
| 4. Drag-Drop Scheduling | 3/3 | ✓ Complete | 2026-02-10 |
| 5. Validation & Rules | 2/2 | ✓ Complete | 2026-02-11 |
| 6. Public View | 0/2 | Planned | - |
| 7. Polish & Usability | 0/TBD | Not started | - |
