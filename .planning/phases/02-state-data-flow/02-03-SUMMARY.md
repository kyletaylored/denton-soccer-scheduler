---
phase: 02-state-data-flow
plan: 03
subsystem: state-management
tags: [auto-save, debounce, rollback, ui-feedback]
dependency_graph:
  requires:
    - 02-01-useScheduleState
    - 02-02-RequestSidebar
  provides:
    - useDebounce
    - useAutoSave
    - SaveStatusBar
  affects:
    - App.jsx-state-flow
tech_stack:
  added:
    - useDebounce-hook
    - useAutoSave-hook
  patterns:
    - debounced-auto-save
    - optimistic-ui-with-rollback
    - visual-save-status
key_files:
  created:
    - src/hooks/useDebounce.js
    - src/hooks/useAutoSave.js
    - src/components/SaveStatusBar.jsx
  modified:
    - src/App.jsx
    - src/App.css
decisions:
  - "Use isDirty boolean for debounce trigger instead of state object to avoid infinite re-render loops"
  - "Call rollback() after saveFailure() to preserve error message before state revert"
  - "Skip auto-save on initial mount using hasMountedRef to prevent saving stale data"
  - "5-second debounce delay for auto-save to balance responsiveness with server load"
metrics:
  duration_minutes: 2.1
  tasks_completed: 2
  files_created: 3
  files_modified: 2
  commits: 2
  completed_at: "2026-02-10T22:27:10Z"
---

# Phase 02 Plan 03: Auto-Save with Rollback and Status UI Summary

**One-liner:** Debounced auto-save with 5-second delay, automatic rollback on failure, and visual save status bar showing saving/error/dirty/saved states.

## What Was Built

Implemented a complete auto-save lifecycle with visual feedback:

1. **useDebounce Hook** - Generic debounce implementation with timer cleanup
2. **useAutoSave Hook** - Debounced auto-save that triggers 5 seconds after last change, with automatic rollback on save failure
3. **SaveStatusBar Component** - Visual indicator showing contextual save status with appropriate actions
4. **App Integration** - Wired auto-save into App.jsx, removed manual "Test Save" button

## Architecture

### Auto-Save Flow

```
User Edit → isDirty=true → Debounce (5s) → Auto-Save Trigger
                                                    ↓
                                            API Call (saveSchedule)
                                                    ↓
                                    ┌───────────────┴───────────────┐
                                    ↓                               ↓
                              Success                           Failure
                                    ↓                               ↓
                          saveSuccess()                    saveFailure()
                          Update lastSaved                 Set error message
                          isDirty=false                           ↓
                          Show green checkmark              rollback()
                                                           Restore lastSaved
                                                           Show error + retry
```

### State Priority in SaveStatusBar

1. **Saving** (isSaving=true) → Spinner + "Saving..."
2. **Error** (saveError exists) → Warning + error message + "Retry" button
3. **Dirty** (isDirty=true) → Orange dot + "Unsaved changes" + "Save now" button
4. **Saved** (lastSavedAt exists) → Green checkmark + "Last saved {timeAgo}"
5. **Default** → Hidden (no bar shown)

## Key Implementation Details

### Anti-Pattern Avoidance

**Problem:** Debouncing entire state object causes infinite re-render loops due to object identity changes on every update.

**Solution:** Debounce only the `isDirty` boolean flag:
```javascript
const debouncedIsDirty = useDebounce(state.isDirty, delay);
```

### Rollback Timing

**Critical:** `rollback()` must be called AFTER `saveFailure()` to preserve the error message before state reverts:
```javascript
actions.saveFailure(error.message);
actions.rollback(); // Restore last saved state while keeping error visible
```

### Initial Mount Guard

**Problem:** Auto-save would trigger immediately on mount if any data exists.

**Solution:** Skip auto-save on initial mount using `hasMountedRef`:
```javascript
useEffect(() => {
  if (!hasMountedRef.current) {
    hasMountedRef.current = true;
    return; // Skip auto-save on mount
  }
  // ... auto-save logic
}, [debouncedIsDirty]);
```

### Timer Cleanup

**Memory Leak Prevention:** useDebounce cleans up pending timers on value change or unmount:
```javascript
return () => {
  clearTimeout(handler); // Cleanup prevents memory leaks
};
```

## Files Created

### src/hooks/useDebounce.js
Generic debounce hook that delays value updates until specified time elapses without changes. Includes proper cleanup to prevent memory leaks.

**Exports:** `useDebounce(value, delay)`

### src/hooks/useAutoSave.js
Auto-save hook combining debounce with save logic and rollback. Debounces isDirty flag, triggers save after delay, and automatically rolls back on failure.

**Exports:** `useAutoSave(state, actions, options)` → `{ performSave }`

**Options:**
- `delay`: Debounce delay in ms (default 5000)
- `enabled`: Whether auto-save is active (default true)

### src/components/SaveStatusBar.jsx
Visual save status indicator with contextual states and actions. Shows spinner during save, error message with retry, unsaved changes warning, or last saved timestamp.

**Exports:** `SaveStatusBar({ isDirty, isSaving, saveError, lastSavedAt, onRetry, onManualSave })`

**Helper:** `formatTimeAgo(isoString)` - Formats timestamps as "just now", "Xm ago", "Xh ago", or formatted time

## Files Modified

### src/App.jsx
- Added imports for `useAutoSave` and `SaveStatusBar`
- Wired `useAutoSave` hook with 5-second delay and authentication gating
- Rendered `SaveStatusBar` below header with state props
- Removed old `handleTestSave` function and manual "Test Save" button
- Removed manual save status messages (replaced by SaveStatusBar)

### src/App.css
- Added `.save-status-bar` styles with state-specific colors
- Saving: blue background (#e3f2fd)
- Error: red background (#ffebee)
- Dirty: orange background (#fff3e0)
- Saved: green background (#e8f5e9)
- Added `.spinner-small` for 16px loading indicator
- Styled status bar buttons with hover effects

## Testing & Verification

All verification checks passed:

✓ useDebounce.js exports function with timer cleanup
✓ useAutoSave.js imports useDebounce and calls rollback on failure
✓ SaveStatusBar.jsx exports component handling all states
✓ App.jsx imports and uses auto-save hooks
✓ Old "Test Save" button removed (grep count = 0)
✓ CSS styles exist for all status bar states
✓ Build succeeds without errors (vite build passed)

## Deviations from Plan

None - plan executed exactly as written.

## Success Criteria

✓ Visual indicator clearly shows when unsaved changes exist (orange "Unsaved changes" bar)
✓ Auto-save fires 5 seconds after the last state change without spamming the server
✓ Failed saves roll back the UI to the previous state and show error message with retry option
✓ Successful saves show "Last saved" timestamp that updates with relative time
✓ Saving state shows spinner to indicate operation in progress
✓ No memory leaks from uncleaned timers (useDebounce cleanup verified)
✓ No infinite re-render loops from auto-save (isDirty boolean debounced, not state object)

All success criteria met.

## Commits

1. **0f96a4f** - `feat(02-03): create useDebounce and useAutoSave hooks`
   - Created useDebounce.js with timer cleanup
   - Created useAutoSave.js with rollback on failure
   - Includes mount guard and performSave export

2. **6a19268** - `feat(02-03): wire auto-save with SaveStatusBar component`
   - Created SaveStatusBar.jsx with all status states
   - Wired auto-save into App.jsx
   - Removed old manual save button
   - Added CSS styling for status bar

## Impact on Codebase

### Additions
- 3 new files (useDebounce, useAutoSave, SaveStatusBar)
- 105 lines in hooks
- 115 lines in component
- 65 lines of CSS

### Modifications
- App.jsx: Removed manual save logic, added auto-save wiring
- App.css: Added save status bar styles

### State Flow Enhancement
The state management lifecycle is now complete:
1. User action triggers state change
2. Reducer updates state and sets `isDirty=true`
3. useAutoSave debounces isDirty flag
4. Auto-save triggers after 5 seconds of inactivity
5. On success: update lastSaved, clear isDirty
6. On failure: show error, rollback to lastSaved
7. SaveStatusBar provides visual feedback at every step

## Next Steps

Phase 02-03 completes the auto-save and rollback infrastructure. The next plan can now build on this foundation to implement drag-and-drop scheduling UI with confidence that all changes are automatically saved and can be rolled back on failure.

Recommended next focus:
- Calendar/grid UI for visual schedule management
- Drag-and-drop request assignment to time slots
- Real-time conflict detection

## Self-Check: PASSED

**Files Verification:**
✓ src/hooks/useDebounce.js exists
✓ src/hooks/useAutoSave.js exists
✓ src/components/SaveStatusBar.jsx exists
✓ src/App.jsx modified
✓ src/App.css modified

**Commits Verification:**
✓ 0f96a4f exists in git log
✓ 6a19268 exists in git log

All claimed files and commits verified.
