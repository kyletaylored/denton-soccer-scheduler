---
phase: 05-validation-rules
plan: 01
subsystem: validation
tags: [validation, conflict-detection, tdd, vitest, drag-drop, accessibility]

# Dependency graph
requires:
  - phase: 04-drag-drop-scheduling
    provides: Drag-and-drop interactions with DndContext and TimeSlotCell components
provides:
  - validationHelpers.js with time overlap detection and field restriction rules
  - Real-time drag validation with visual feedback (green/red indicators)
  - Conflicts array in state recalculated on every mutation
  - Self-overlap prevention for rescheduling events
affects: [05-02, 05-03, conflict-panel, auto-save-blocking]

# Tech tracking
tech-stack:
  added: [vitest]
  patterns: [TDD with RED-GREEN-REFACTOR cycle, real-time validation during drag, synchronous data.current mutation for race condition avoidance]

key-files:
  created:
    - src/utils/validationHelpers.js
    - src/utils/__tests__/validationHelpers.test.js
  modified:
    - src/reducers/scheduleReducer.js
    - src/App.jsx
    - src/components/Calendar/TimeSlotCell.jsx
    - src/styles/calendar.css

key-decisions:
  - "Use strict less-than for overlap detection: adjacent events (16:00-17:00 and 17:00-18:00) do NOT overlap"
  - "Recalculate entire conflicts array on every mutation instead of incremental updates for correctness"
  - "Use synchronous data.current mutation in onDragOver to avoid race conditions with isOver state changes"
  - "Default droppable isValid to true so slots without evaluation show as valid"
  - "Add vitest as test framework (Vite-native, faster than Jest for ESM projects)"

patterns-established:
  - "TDD execution: RED (failing tests) → GREEN (minimal implementation) → REFACTOR (cleanup)"
  - "Validation helpers as pure functions for easy testing"
  - "Conflicts as derived state recalculated from assignments + fields after mutations"
  - "Real-time drag validation via onDragOver instead of onDragEnd for immediate user feedback"

# Metrics
duration: 5min
completed: 2026-02-11
---

# Phase 5 Plan 1: Core Validation Engine Summary

**Time overlap detection with strict adjacency rules, field restriction validation, real-time drag feedback with green checkmark/red X indicators, and TDD-driven implementation with 24 passing tests**

## Performance

- **Duration:** 5 minutes
- **Started:** 2026-02-11T01:34:58Z
- **Completed:** 2026-02-11T01:40:06Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Full validation engine with TDD coverage (24 tests, all passing)
- Real-time drag validation preventing invalid drops before they happen
- Visual accessibility with green checkmark for valid drops, red X with screen reader text for invalid
- Conflicts array automatically maintained in reducer state after every mutation
- Self-overlap prevention when rescheduling existing events

## Task Commits

Each task was committed atomically following TDD cycle:

1. **Task 1: TDD — Create validationHelpers.js with conflict detection and field rules**
   - RED: `e20b678` (test: add failing tests for validation helpers)
   - GREEN: `272394a` (feat: implement validation helpers)

2. **Task 2: Integrate validation into reducer, App.jsx drag handlers, and TimeSlotCell visual feedback**
   - `d0c4962` (feat: integrate validation into reducer and drag handlers)

## Files Created/Modified

### Created
- `src/utils/validationHelpers.js` - Core validation engine with parseTimeToMinutes, hasTimeOverlap, isDivisionAllowedOnField, detectAllConflicts, validateDrop functions
- `src/utils/__tests__/validationHelpers.test.js` - 24 comprehensive tests covering all validation scenarios
- `package.json` - Added test script for vitest

### Modified
- `src/reducers/scheduleReducer.js` - Added conflicts array to state, recalculate on LOAD_DATA, ASSIGN_REQUEST, UNASSIGN_REQUEST, UPDATE_EVENT, DELETE_EVENT, added VALIDATE_CONFLICTS action
- `src/App.jsx` - Added handleDragOver for real-time validation, validateDrop import, drop prevention check in handleDragEnd
- `src/components/Calendar/TimeSlotCell.jsx` - Enhanced with useRef for droppable data, visual feedback for valid/invalid drops with icons and accessible text
- `src/styles/calendar.css` - Replaced generic drag-over styles with drag-over-valid (green) and drag-over-invalid (red) states, added drop-indicator, drop-icon, and sr-only styles

## Decisions Made

1. **Strict overlap detection:** Adjacent events like 16:00-17:00 and 17:00-18:00 do NOT overlap (uses `start1 < end2 && start2 < end1` comparison). This allows back-to-back scheduling without false positives.

2. **Full conflicts recalculation:** Instead of incremental updates (add/remove individual conflicts), recalculate entire conflicts array on every mutation. Simpler, more maintainable, and eliminates subtle bugs from missed edge cases.

3. **Synchronous data.current mutation:** onDragOver mutates `dropTarget.isValid` and `dropTarget.conflictReason` synchronously on the data.current object. This avoids race conditions since dnd-kit fires onDragOver before updating isOver, making the validation result available when TimeSlotCell re-renders.

4. **TDD with vitest:** Chose vitest over Jest for native Vite/ESM support, faster execution, and better alignment with project's build tool.

5. **Self-overlap exclusion:** When rescheduling an existing event (drag assigned-event to new slot), exclude the event's own assignment ID from overlap checks to prevent false conflicts with itself.

## Deviations from Plan

None - plan executed exactly as written. TDD cycle followed precisely (RED → GREEN → no refactor needed), all integration points worked as specified, and all verification checks passed.

## Issues Encountered

None. Build succeeded on first attempt, all tests passed, grep verifications confirmed all required integrations present.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Validation engine ready for consumption by:
- **Plan 05-02:** Conflict panel UI can read `state.conflicts` array
- **Plan 05-03:** Auto-save blocking can check `state.conflicts.length > 0`
- **Future conflict resolution features:** Can leverage validateDrop() and detectAllConflicts() for suggestions

All must-have truths verified:
- Dragging over occupied slot shows red indicator with X icon
- Dragging over available slot shows green indicator with checkmark
- Dropping on conflicting slot is prevented
- Division-restricted teams show red indicator on disallowed fields
- state.conflicts populated after mutations
- Rescheduling events doesn't falsely conflict with self

## Self-Check: PASSED

All files verified:
- FOUND: src/utils/validationHelpers.js
- FOUND: src/utils/__tests__/validationHelpers.test.js

All commits verified:
- FOUND: e20b678 (test: RED phase)
- FOUND: 272394a (feat: GREEN phase)
- FOUND: d0c4962 (feat: integration)

---
*Phase: 05-validation-rules*
*Completed: 2026-02-11*
