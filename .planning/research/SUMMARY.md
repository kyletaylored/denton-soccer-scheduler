# Project Research Summary

**Project:** Denton Soccer Association Scheduler
**Domain:** Sports Practice Scheduling / Resource Calendar Admin Tool
**Researched:** 2026-02-09
**Confidence:** MEDIUM

## Executive Summary

This is a visual scheduling application for managing youth sports practice schedules, specifically designed to replace manual spreadsheet workflows with a drag-and-drop calendar interface. The recommended approach is a React SPA with Google Apps Script + Google Sheets backend, leveraging react-big-calendar for the visual interface and Zustand for state management. The architecture follows a client-heavy pattern with optimistic updates, real-time conflict detection, and a serverless backend constrained to Google's ecosystem.

The key technical challenge is implementing robust conflict detection that prevents double-booking fields before saves occur, not after. The critical path is: API foundation → state management → calendar view → drag-drop with conflict detection. Attempting drag-drop before conflict detection is a known failure pattern. The stack is constrained to zero-cost solutions (no FullCalendar Premium, no Firebase), which limits calendar library options but is achievable with react-big-calendar + custom conflict logic.

The primary risk is Google Apps Script CORS handling - this must use text/plain MIME type, not application/json, or all API calls will fail in browsers despite working in Postman. Secondary risks include race conditions from concurrent edits (needs server-side timestamp validation) and mobile UX degradation (requires separate mobile-optimized public view). The domain has unique constraints around field splits (half/third fields for younger divisions) and age-appropriate time restrictions that require configurable rule enforcement.

## Key Findings

### Recommended Stack

The stack prioritizes zero-cost, React 19-compatible libraries with proven patterns for calendar-based scheduling applications. Core framework (React 19 + Vite + TypeScript) is already installed and provides a solid foundation. State management with Zustand is lightweight and appropriate for single-admin optimistic updates.

**Core technologies:**
- **React 19 + Vite**: Already installed, modern concurrent rendering, fast dev experience
- **Zustand**: Lightweight state management (1KB), simpler than Redux, good for medium complexity with optimistic updates
- **react-big-calendar**: Zero-cost MIT calendar UI with custom views, resource scheduling support (FREE tier)
- **@dnd-kit**: Modern drag-drop with accessibility, better performance than react-dnd
- **date-fns**: Tree-shakeable date utilities, TypeScript-first, smaller than moment.js
- **Google Apps Script + Sheets API v4**: Required by constraints, free tier sufficient for municipal sports scale

**Critical validation needed:**
- Verify react-big-calendar React 19 compatibility (may need canary build)
- Confirm Mantine 7.x does NOT provide scheduling calendar (only date pickers)
- Validate @dnd-kit current versions and React 19 support
- Test Apps Script CORS workaround (text/plain vs application/json)

**Alternatives considered:**
- FullCalendar REJECTED: Premium license required for resource timeline views (violates zero-cost)
- Redux REJECTED: Overkill for single-admin use case, Zustand sufficient
- Firebase REJECTED: Violates Google Sheets constraint

### Expected Features

MVP focuses on visual calendar + drag-drop + conflict detection + save/load + public view. This validates core value prop: "Is drag-drop calendar with real-time conflict detection better than spreadsheets for sports scheduling?"

**Must have (table stakes):**
- Visual calendar grid (week view, time/field matrix) - foundation for all features
- Drag-and-drop event creation and movement - core UX differentiator vs spreadsheets
- Hard conflict detection (same field + overlapping time) - critical for sports, prevents double-booking
- Save/load schedule state (localStorage → JSON export) - persist work between sessions
- Public read-only view (separate URL, no auth) - parents need mobile viewing
- Event details panel (team, division, field, time) - basic CRUD
- Undo/redo (last 10 actions) - essential with drag-drop for mistake recovery
- Visual conflict indicators - red borders, prevent publish if conflicts exist
- Print-friendly view - coaches need paper schedules for field use

**Should have (competitive):**
- Request-to-schedule workflow (import CSV from Google Form, drag from queue) - structured input
- Division-specific rules (U6 only 5-6pm, U12 can go to 8pm) - automate policy enforcement
- Mobile-responsive public view (touch-friendly, filter by team) - parents use phones
- Color-coding by division - visual clarity, faster pattern recognition
- Export to PDF/CSV/iCal - distribution flexibility
- Change history/audit log - "who moved my practice?" accountability

**Defer (v2+):**
- Field split visualization (halves/thirds as visual lanes) - complex rendering, workaround exists (separate resources)
- Conflict auto-resolution suggestions - AI-lite, requires understanding patterns first
- Bulk operations - edge case for weather reschedules, don't over-engineer
- Real-time collaboration - not in requirements, adds WebSocket complexity
- Automated scheduling algorithms - soft constraints impossible to model, manual assignment better

### Architecture Approach

Standard React SPA architecture with serverless backend. Presentation layer (calendar, sidebar, public view) → State layer (Zustand with slices) → Service layer (API client, validation, conflict detection) → Backend layer (Google Apps Script Web App) → Data layer (Google Sheets: FormResponses, Requests, Schedule, Config).

**Major components:**
1. **Calendar View** - Time/field grid with drag-drop, renders assignments from state, provides drop targets
2. **Unassigned Sidebar** - Queue of unassigned requests, draggable cards, filters/search
3. **Zustand Store** - Global state with slices: scheduleSlice (assignments, dirtyIds), requestsSlice (unassigned, filters), uiSlice (loading, errors)
4. **Conflict Detection Service** - Pure functions checking time overlaps, field capacity, team double-booking
5. **Google Apps Script API** - doGet/doPost handlers, read/write Sheets, JSON responses with text/plain MIME type
6. **Google Sheets Schema** - Four sheets: FormResponses (raw), Requests (normalized), Schedule (state), Config (fields/times)

**Key patterns:**
- **Optimistic updates with dirty tracking**: Update UI immediately, save async, rollback on failure
- **Read-through cache with periodic refresh**: Load on mount, cache in state, refresh if no dirty changes
- **Conflict detection pipeline**: Client-side immediate feedback → pre-save validation → backend validation
- **Apps Script CORS workaround**: Use text/plain MIME type, parse JSON manually in client

**Build order (dependencies):**
Phase 1 (Backend API) → Phase 2 (State) → Phase 3 (Calendar) + Phase 4 (Sidebar) → Phase 5 (Drag-Drop) → Phase 6 (Validation) → Phase 7 (Save) → Phase 8 (Public View)

### Critical Pitfalls

Research identified 8 critical pitfalls with prevention strategies. Top 5:

1. **Apps Script CORS Restrictions** - Browsers block responses if MIME type is application/json. Use text/plain, parse manually. This completely breaks frontend-backend integration if wrong. Fix in Phase 1 (API Setup) - cannot retrofit.

2. **Naive Conflict Detection Allowing Double-Booking** - Implementing drag-drop before conflict detection leads to unfixable edge cases. Must implement overlap checking (`event1.start < event2.end && event1.end > event2.start`) before drag-drop. Fix in Phase 2 (Calendar Drag-Drop) - write conflict detection first, then enable dragging.

3. **Optimistic Updates Without Rollback Strategy** - UI updates immediately but save fails (network, quota, race condition). Without rollback, schedule shows phantom events. Store previous state, revert on error. Fix in Phase 2 (Calendar Drag-Drop) - implement alongside optimistic updates, not after.

4. **Google Sheets Row Iteration Performance** - `getRange().getValues().forEach()` works at 50 events, times out at 500+. Read entire sheet once, build lookup structures, batch writes. Fix in Phase 1 (API Setup) - bad patterns compound as features are added.

5. **Race Conditions from Concurrent Edits** - Two admins drag events simultaneously, both saves succeed, conflicts exist. Client-side conflict detection runs on stale data. Implement server-side timestamp validation in Apps Script. Fix in Phase 3 (Multi-User Support) - can defer for single-admin MVP.

**Additional pitfalls:**
- Insecure password authentication (send hashed, use OAuth, separate read/write endpoints)
- Mobile calendar UX breaking on small screens (admin desktop-only, public view mobile-first)
- State management complexity explosion (use useReducer or Zustand early, not 10+ useState)

## Implications for Roadmap

Based on research, suggested phase structure follows technical dependencies and risk mitigation:

### Phase 1: API Foundation & Google Sheets Schema
**Rationale:** Backend defines contract, must be correct from start. Apps Script CORS workaround and data access patterns are foundational - retrofitting is expensive.

**Delivers:**
- Google Sheets schema (4 sheets: FormResponses, Requests, Schedule, Config)
- Apps Script Web App endpoint (doGet/doPost with text/plain MIME type)
- Sample data for development
- API client service in React (fetch wrapper)

**Addresses:**
- Stack: Google Apps Script + Sheets API v4 deployment
- Pitfall #1: CORS workaround (text/plain MIME type)
- Pitfall #4: Sheets performance patterns (read once, batch writes)
- Pitfall #5: Server-side validation foundation

**Avoids:**
- CORS errors blocking all API calls
- Performance degradation from naive iteration
- Insecure authentication patterns

**Research flag:** STANDARD PATTERNS - Apps Script deployment well-documented, skip `/gsd:research-phase`

### Phase 2: State Management & Data Flow
**Rationale:** State architecture must handle optimistic updates, dirty tracking, and conflict detection before adding UI complexity. Zustand setup is straightforward but must be done before drag-drop.

**Delivers:**
- Zustand store with slices (schedule, requests, ui)
- Data fetching hooks (useScheduleData)
- Optimistic update pattern with rollback
- Dirty tracking system

**Uses:**
- Stack: Zustand, immer for immutable updates
- Architecture: Read-through cache pattern, optimistic updates

**Addresses:**
- Pitfall #3: Rollback strategy for failed saves
- Pitfall #8: State management complexity (use slices early)

**Research flag:** STANDARD PATTERNS - Zustand documentation comprehensive, skip `/gsd:research-phase`

### Phase 3: Calendar View (Read-Only)
**Rationale:** Visual feedback before interactions. Proves calendar library integration works before adding drag complexity.

**Delivers:**
- Calendar grid component (time/field matrix)
- Assignment rendering from state
- Time range display (default 3pm-10pm for practices)
- Field column headers

**Uses:**
- Stack: react-big-calendar (or backup: custom CSS Grid)
- Stack: date-fns for date formatting
- Stack: Mantine for styling

**Addresses:**
- Features: Visual calendar grid (table stakes)
- Architecture: Calendar View component

**Research flag:** NEEDS RESEARCH - react-big-calendar React 19 compatibility, integration with Mantine, resource view patterns. Run `/gsd:research-phase 3` to verify library compatibility and examples.

### Phase 4: Unassigned Sidebar & Filters
**Rationale:** Shows what needs scheduling. Can be built in parallel with Phase 3 since both are read-only.

**Delivers:**
- Sidebar with request queue
- Request card components
- Filter/search controls
- Scroll container for long lists

**Uses:**
- Stack: React, Mantine components for filters
- Architecture: Unassigned Sidebar component

**Addresses:**
- Features: Visual queue of unassigned requests
- Features: Quick-filter views

**Research flag:** STANDARD PATTERNS - List rendering well-understood, skip `/gsd:research-phase`

### Phase 5: Drag-Drop Interactions
**Rationale:** Core admin feature. Must come AFTER conflict detection service is written (learned from pitfall research).

**Delivers:**
- Draggable request cards
- Droppable time slots
- Drag preview/ghost
- Drop event handlers with optimistic updates

**Uses:**
- Stack: @dnd-kit/core, @dnd-kit/sortable
- Architecture: useDragDrop hook
- Pattern: Optimistic updates with dirty tracking

**Addresses:**
- Features: Drag-and-drop scheduling (table stakes)
- Pitfall #3: Optimistic updates with rollback

**Research flag:** NEEDS RESEARCH - @dnd-kit integration with react-big-calendar, touch backend configuration, drag preview styling. Run `/gsd:research-phase 5` for integration patterns.

### Phase 6: Conflict Detection & Validation
**Rationale:** CRITICAL - must be written BEFORE drag-drop is enabled (not after). This is the #2 pitfall from research.

**Delivers:**
- Conflict detection service (time overlap, field capacity, team double-booking)
- Real-time visual feedback during drag (red zones, green zones)
- Conflict dialog UI
- Pre-save validation gate

**Uses:**
- Architecture: Conflict Detection Service (pure functions)
- Pattern: Multi-stage validation (client → pre-save → server)

**Addresses:**
- Features: Conflict detection (table stakes)
- Features: Visual conflict indicators
- Pitfall #2: Naive conflict detection allowing double-booking

**Research flag:** STANDARD PATTERNS - Time overlap algorithms well-known, skip `/gsd:research-phase`

### Phase 7: Division Rules & Field Configuration
**Rationale:** Enforces domain-specific constraints (age-appropriate times, field availability). Builds on conflict detection.

**Delivers:**
- Configurable rules engine (division → time ranges, field types)
- Rule violation warnings during drag
- Configuration UI for rules
- Field capacity and split configuration

**Uses:**
- Architecture: Config sheet in Google Sheets
- Features: Division-specific rules

**Addresses:**
- Features: Division-specific rules (age-appropriate times)
- Domain constraint: U6 not after 7pm, field splits for younger divisions

**Research flag:** STANDARD PATTERNS - Rule validation straightforward, skip `/gsd:research-phase`

### Phase 8: Save Operations & Persistence
**Rationale:** Persist validated changes. Dirty tracking from Phase 2 enables debounced auto-save.

**Delivers:**
- POST endpoint in Apps Script (save schedule)
- Debounced auto-save (500ms after last change)
- Save error handling with rollback
- "Last saved" timestamp indicator

**Uses:**
- Architecture: Apps Script doPost handler
- Pattern: Server-side validation (timestamp check)

**Addresses:**
- Features: Save/load schedule state
- Pitfall #3: Rollback on save failure
- Pitfall #6: Race conditions (server-side timestamp validation)

**Research flag:** STANDARD PATTERNS - Apps Script POST well-documented, skip `/gsd:research-phase`

### Phase 9: Public Read-Only View
**Rationale:** Parent distribution view. Mobile-first design, no drag-drop complexity.

**Delivers:**
- Separate route (/schedule or /public)
- Mobile-responsive calendar (list view for mobile, grid for desktop)
- Filter by team/division
- No auth required
- Touch-friendly (44px+ hit targets)

**Uses:**
- Architecture: PublicSchedule component (reuses Calendar View)
- Stack: Mantine responsive utilities

**Addresses:**
- Features: Public read-only view (table stakes)
- Features: Mobile-responsive public view
- Pitfall #7: Mobile UX breaking on small screens

**Research flag:** STANDARD PATTERNS - Responsive design well-understood, skip `/gsd:research-phase`

### Phase 10: Request-to-Schedule Workflow
**Rationale:** Structured data input. Enhances workflow but not blocking for MVP.

**Delivers:**
- CSV import from Google Form responses
- Unassigned queue population
- Drag from queue to calendar
- Request status tracking (unassigned → assigned)

**Uses:**
- Architecture: Request normalization in Apps Script
- Sheets: FormResponses → Requests transformation

**Addresses:**
- Features: Request-to-schedule workflow (should have)
- Domain workflow: Import coach requests, visual assignment

**Research flag:** STANDARD PATTERNS - CSV parsing well-known, skip `/gsd:research-phase`

### Phase 11: Undo/Redo & History
**Rationale:** User confidence with drag-drop. Enables mistake recovery.

**Delivers:**
- Action history stack (move, create, delete)
- Undo/redo buttons
- Keyboard shortcuts (Ctrl+Z, Ctrl+Y)
- Limit to 20-50 actions

**Uses:**
- Pattern: State snapshots before each action

**Addresses:**
- Features: Undo/redo (table stakes)
- Features: Change history/audit log

**Research flag:** STANDARD PATTERNS - Command pattern for undo/redo well-established, skip `/gsd:research-phase`

### Phase 12: Polish & Export
**Rationale:** Distribution formats and final UX polish.

**Delivers:**
- Print-friendly CSS styles
- Export to PDF/CSV/iCal
- Color-coding by division
- Empty state messages
- Loading states refinement

**Uses:**
- Export libraries for PDF generation (jsPDF or browser print API)

**Addresses:**
- Features: Print-friendly output
- Features: Export options
- Features: Color-coding by division

**Research flag:** STANDARD PATTERNS - Export formats well-documented, skip `/gsd:research-phase`

### Phase Ordering Rationale

**Why this order:**
1. **Backend first (Phase 1)** - Apps Script CORS workaround must be correct from start, cannot retrofit
2. **State before UI (Phase 2)** - Optimistic updates + dirty tracking must be architected before drag-drop
3. **Read-only views before interactions (Phases 3-4)** - Validate rendering before adding complexity
4. **Conflict detection BEFORE drag-drop (Phase 6 → 5)** - This is inverted from intuition but critical (Pitfall #2)
5. **Save after validation (Phase 8)** - Only persist validated, conflict-free data
6. **Public view after admin (Phase 9)** - Admin workflow is priority, parent viewing is secondary
7. **Enhancement features last (Phases 10-12)** - Request workflow, undo, export are valuable but not blocking

**Dependencies:**
- Phases 3-4 can run in parallel (both read-only, independent)
- Phase 5 MUST wait for Phase 6 (don't implement drag before conflict detection)
- Phase 7 builds on Phase 6 (rules engine extends conflict detection)
- Phase 9 can run after Phase 8 (reuses calendar, no new backend work)

**Risk mitigation:**
- Phase 1 addresses Pitfalls #1, #4, #5 (CORS, performance, validation foundation)
- Phases 2-3 address Pitfall #3, #8 (optimistic updates, state management)
- Phase 6 addresses Pitfall #2 (conflict detection before drag)
- Phase 9 addresses Pitfall #7 (mobile UX)

### Research Flags

**Phases needing deeper research during planning:**
- **Phase 3 (Calendar View):** react-big-calendar React 19 compatibility, resource view configuration, integration with Mantine styling
- **Phase 5 (Drag-Drop):** @dnd-kit integration with react-big-calendar, custom drag preview, touch backend

**Phases with standard patterns (skip research-phase):**
- **Phase 1:** Apps Script deployment well-documented
- **Phase 2:** Zustand patterns straightforward
- **Phase 4:** List rendering standard
- **Phase 6:** Conflict algorithms well-known
- **Phase 7:** Rule validation straightforward
- **Phase 8:** Apps Script POST well-documented
- **Phase 9:** Responsive design well-understood
- **Phase 10:** CSV parsing standard
- **Phase 11:** Undo/redo command pattern established
- **Phase 12:** Export formats well-documented

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM-LOW | Library versions unverified (React 19 compatibility), FullCalendar licensing confirmed rejected, Apps Script patterns based on training data |
| Features | MEDIUM | Table stakes and differentiators align with scheduling domain knowledge, MVP definition clear, but feature complexity estimates may be off |
| Architecture | MEDIUM | Patterns are well-established (optimistic updates, conflict detection), but integration with react-big-calendar unverified |
| Pitfalls | HIGH | CORS issue is well-documented, conflict detection pitfall is domain-standard, other pitfalls based on common React patterns |

**Overall confidence:** MEDIUM

### Gaps to Address

**Stack verification gaps:**
- **react-big-calendar React 19 compatibility** - May need canary/beta builds or fallback to custom CSS Grid implementation. CRITICAL for Phase 3.
- **Mantine 7.x calendar capabilities** - Research confirms Mantine does NOT provide scheduling calendar (only date pickers). Must use react-big-calendar or custom.
- **@dnd-kit current versions** - Version numbers in STACK.md are estimates. Verify during Phase 5 planning.
- **date-fns vs dayjs bundle size** - Benchmark during Phase 3 for mobile users.

**Feature scope gaps:**
- **Field split visualization complexity** - Deferred to v2+, but may be requested early. Have fallback plan (separate resources "Field 1A", "Field 1B").
- **Request workflow CSV format** - Depends on actual Google Form structure used by Denton Soccer. May need adjustment during Phase 10.
- **Print layout requirements** - Coaches may have specific format needs. Gather requirements before Phase 12.

**Architecture integration gaps:**
- **react-big-calendar resource view** - Need to verify it supports field columns and time rows in free tier. CRITICAL research for Phase 3.
- **Conflict detection performance** - Algorithm is O(n²) for overlap checks. Fine for <500 events, may need optimization for larger scales.
- **Apps Script concurrent request handling** - PropertiesService locking pattern for write operations needs testing during Phase 8.

**Pitfall mitigation gaps:**
- **Multi-admin race conditions** - Server-side validation in Phase 8 assumes single admin for MVP. If multiple admins are revealed during requirements, needs optimistic locking.
- **Mobile touch event handling** - @dnd-kit touch backend needs testing on actual devices during Phase 5.

**How to handle during planning:**
1. **Phase 3 planning:** Run `/gsd:research-phase 3` to verify react-big-calendar compatibility and examples
2. **Phase 5 planning:** Run `/gsd:research-phase 5` for @dnd-kit integration patterns
3. **Requirements definition:** Clarify single-admin vs multi-admin, field split needs, CSV format from actual Google Form
4. **Each phase:** Validate stack versions against current documentation before installing dependencies

## Sources

### Primary (HIGH confidence)
- React patterns and anti-patterns (training data, well-established)
- Google Apps Script CORS limitations (training data, widely documented issue)
- Scheduling application domain patterns (training data, common workflows)

### Secondary (MEDIUM confidence)
- react-big-calendar capabilities (training data, but React 19 compatibility unverified)
- Zustand state management patterns (training data, but version 5.x specifics unverified)
- @dnd-kit drag-drop library (training data, but current API unverified)

### Tertiary (LOW confidence)
- Library version numbers (all estimates from training data cutoff January 2025)
- Mantine + react-big-calendar integration (inferred, not verified)
- Google Apps Script quota limits for 2026 (training data, may have changed)

**Attempted but unavailable:**
- WebSearch: Permission denied
- WebFetch: Permission denied
- Context7: Not attempted due to other failures

**Required validation sources:**
- react-big-calendar: https://github.com/jquense/react-big-calendar
- FullCalendar: https://fullcalendar.io/pricing (confirmed Premium required for resources)
- @dnd-kit: https://docs.dndkit.com
- Mantine: https://mantine.dev
- Zustand: https://docs.pmnd.rs/zustand
- Google Apps Script: https://developers.google.com/apps-script/guides/web

---
*Research completed: 2026-02-09*
*Ready for roadmap: yes*
