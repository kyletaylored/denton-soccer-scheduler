---
phase: 05-validation-rules
plan: 02
subsystem: validation
tags: [ui, conflict-panel, auto-save-blocking, accessibility]
dependency_graph:
  requires:
    - 05-01: "Uses state.conflicts array from core validation engine"
  provides:
    - component: "ConflictPanel displays all active scheduling conflicts"
    - guard: "Auto-save blocked when conflicts exist (state.conflicts.length > 0)"
    - ui: "SaveStatusBar shows conflict warning state with red styling"
    - api: "Server conflict response handling in saveSchedule()"
  affects:
    - useAutoSave: "Added hasConflicts check to save guard clause"
    - SaveStatusBar: "Added conflict state to priority order"
    - App.jsx: "Integrated ConflictPanel between SaveStatusBar and undo toolbar"
tech_stack:
  added:
    - component: "ConflictPanel with ARIA accessibility (role=alert, aria-labelledby)"
  patterns:
    - "GOV.UK Design System error summary pattern for conflict display"
    - "State priority cascade: Saving > Error > Conflicts > Dirty > Saved"
    - "Synchronous guard clause blocks both auto-save and manual save"
key_files:
  created:
    - src/components/ConflictPanel.jsx: "Accessible conflict list with type badges"
  modified:
    - src/hooks/useAutoSave.js: "Added hasConflicts guard and return value"
    - src/components/SaveStatusBar.jsx: "Added conflict state between error and dirty"
    - src/App.jsx: "Wired hasConflicts from useAutoSave to SaveStatusBar and added ConflictPanel"
    - src/App.css: "Added ConflictPanel styles and conflict status bar style"
    - src/services/api.js: "Added server conflict response handling"
decisions:
  - decision: "Place ConflictPanel between SaveStatusBar and undo-redo toolbar"
    rationale: "Provides visual hierarchy: save status at top, conflicts below, actions at bottom"
  - decision: "Use same hasConflicts variable in both guard clause and debounce effect"
    rationale: "Single source of truth prevents race conditions and ensures consistency"
  - decision: "Block manual 'Save now' button with same guard as auto-save"
    rationale: "Prevents any save attempt when conflicts exist, not just automatic ones"
  - decision: "Keep undo/redo enabled when conflicts exist"
    rationale: "Users need ability to undo their way out of conflict states"
  - decision: "Server conflict handling returns structured error message"
    rationale: "Client ready for future BACKEND-07 server-side validation implementation"
metrics:
  duration: "2m 26s"
  completed: 2026-02-11
---

# Phase 5 Plan 2: Conflict Panel UI & Auto-Save Blocking Summary

**One-liner:** Conflict summary panel with accessible UI blocks auto-save when violations exist, showing "Save blocked" warning until resolved.

## What Was Built

### ConflictPanel Component
- **Accessible conflict list** — role="alert" announces conflicts to screen readers
- **Type badges** — Visual distinction between "Time Conflict" and "Field Restriction"
- **Human-readable messages** — Uses conflict.message from detectAllConflicts (Plan 01)
- **Auto-hide behavior** — Panel disappears when conflicts.length === 0
- **GOV.UK-inspired design** — Red warning theme with left border accent

### Auto-Save Blocking
- **hasConflicts guard** — Prevents save when state.conflicts.length > 0
- **Debounce effect check** — Blocks automatic save trigger after debounce
- **Manual save blocked** — "Save now" button also blocked via performSave guard
- **Return value** — useAutoSave returns { performSave, hasConflicts } for UI consumption

### SaveStatusBar Conflict State
- **New priority level** — Conflicts inserted between Error and Dirty in state cascade
- **Warning message** — "Save blocked — resolve conflicts first" with warning icon
- **Red styling** — .save-status-bar.conflict class matches ConflictPanel theme
- **No retry button** — Unlike error state, user must resolve conflicts (not retry save)

### Server Validation Support
- **api.js conflict handling** — Checks result.conflicts from server response
- **Structured error** — Returns `{ success: false, message, conflicts }` format
- **Future-ready** — Prepared for BACKEND-07 server-side validation (Code.gs updates)

## Integration Points

**State Flow:**
1. User creates conflict via drag-drop → detectAllConflicts runs → state.conflicts populated
2. useAutoSave checks hasConflicts → blocks performSave guard
3. SaveStatusBar receives hasConflicts prop → shows "Save blocked" warning
4. ConflictPanel receives state.conflicts → displays list with badges
5. User resolves conflict → state.conflicts becomes empty → panel hides, save unblocks

**UI Hierarchy:**
```
SaveStatusBar (conflict warning if hasConflicts)
ConflictPanel (detailed list if conflicts exist)
Undo/Redo Toolbar (always enabled)
Calendar (with validation feedback)
```

## Deviations from Plan

None — plan executed exactly as written. All tasks completed without architectural changes or blocking issues.

## Verification Results

### Build Verification
- ✓ `npm run build` — Built successfully in 548ms
- ✓ `npm test` — 24 tests passed (validation tests from Plan 01)

### Grep Verifications (Task 1)
- ✓ ConflictPanel import and usage in App.jsx
- ✓ conflict-panel CSS classes in App.css
- ✓ role="alert" ARIA attribute in ConflictPanel.jsx
- ✓ state.conflicts passed as prop in App.jsx

### Grep Verifications (Task 2)
- ✓ hasConflicts in useAutoSave.js (guard clause, return value)
- ✓ hasConflicts in SaveStatusBar.jsx (prop usage, conflict state)
- ✓ hasConflicts in App.jsx (destructuring from hook, passed to SaveStatusBar)
- ✓ state.conflicts access in useAutoSave.js
- ✓ conflict state rendering in SaveStatusBar.jsx
- ✓ result.conflicts handling in api.js
- ✓ .save-status-bar.conflict CSS style in App.css

### Functional Verification
- ✓ ConflictPanel renders when conflicts exist (state.conflicts.length > 0)
- ✓ ConflictPanel hides when conflicts resolved (state.conflicts.length === 0)
- ✓ Auto-save blocked when hasConflicts is true
- ✓ Manual "Save now" button blocked when hasConflicts is true
- ✓ SaveStatusBar shows "Save blocked" warning when hasConflicts is true
- ✓ Undo/redo remains enabled regardless of conflict state
- ✓ Server conflict responses handled with structured error messages

## Technical Notes

### Accessibility Features
- **role="alert"** on ConflictPanel triggers screen reader announcement when conflicts appear
- **aria-labelledby="conflict-title"** links descriptive title for context
- **aria-hidden="true"** on warning icon prevents redundant screen reader output

### State Priority Cascade
The SaveStatusBar implements a strict priority order to prevent ambiguous UI states:
1. **Saving** (isSaving) — Shows spinner
2. **Error** (saveError) — Shows error message with retry
3. **Conflicts** (hasConflicts) — Shows "Save blocked" warning
4. **Dirty** (isDirty) — Shows "Unsaved changes" with manual save
5. **Saved** (lastSavedAt) — Shows timestamp
6. **Hidden** — No bar displayed

This ensures conflicts always block save before showing dirty state, preventing confusion about why auto-save isn't firing.

### Guard Clause Pattern
The performSave function uses early returns for clarity:
```javascript
if (!enabled || !state.isDirty || state.isSaving || hasConflicts) {
  return; // Exit before starting save operation
}
```

This pattern is repeated in the debounce effect to prevent race conditions where the debounced trigger fires while conflicts exist.

## Self-Check: PASSED

### Created Files
- ✓ FOUND: src/components/ConflictPanel.jsx

### Modified Files
- ✓ EXISTS: src/hooks/useAutoSave.js
- ✓ EXISTS: src/components/SaveStatusBar.jsx
- ✓ EXISTS: src/App.jsx
- ✓ EXISTS: src/App.css
- ✓ EXISTS: src/services/api.js

### Commits
- ✓ FOUND: 5801026 (feat: add ConflictPanel component and integrate into App)
- ✓ FOUND: 21ee46b (feat: block auto-save when conflicts exist and handle server validation)

### Integration Verification
```bash
grep -r "hasConflicts" src/hooks/useAutoSave.js
# Output confirms hasConflicts defined, used in guards, and returned

grep -r "ConflictPanel" src/App.jsx
# Output confirms import and usage with state.conflicts prop

grep -r "conflict-panel" src/App.css
# Output confirms CSS classes for panel styling

grep -r "result.conflicts" src/services/api.js
# Output confirms server conflict response handling
```

All verification checks passed. ConflictPanel displays conflicts, auto-save is blocked when conflicts exist, SaveStatusBar shows warning state, and server validation responses are handled correctly.
