# Phase 2: State & Data Flow - Research

**Researched:** 2026-02-10
**Domain:** React state management, optimistic updates, auto-save patterns, data synchronization
**Confidence:** HIGH

## Summary

Phase 2 focuses on implementing robust client-side state management for the scheduler application. The core challenges are: (1) managing schedule state with optimistic UI updates that roll back on failure, (2) tracking dirty state with visual indicators, (3) implementing debounced auto-save without spamming the server, and (4) importing coach requests from Google Sheets into the UI.

React 19 (currently in use per package.json) provides built-in `useOptimistic` for optimistic updates, but rollback must be implemented manually. For complex related state (schedule assignments, requests, fields), `useReducer` is superior to `useState` because it centralizes state update logic and prevents partial state inconsistencies. TanStack Query is the ecosystem standard for server state management but adds complexity that may be unnecessary for this application's simple CRUD operations.

The recommended approach for this phase: use `useReducer` for centralized state management, implement custom optimistic update logic with manual rollback, create a `useDebounce` hook for auto-save with proper cleanup, and use functional state updates to avoid race conditions. Visual dirty tracking requires comparing current state against a saved snapshot.

**Primary recommendation:** Use `useReducer` with action types for schedule operations (ASSIGN, UNASSIGN, UPDATE, IMPORT_REQUESTS), implement optimistic updates manually with saved snapshots for rollback, debounce auto-save with 5-second delay using `useEffect` cleanup, and track dirty state by deep-comparing current state with last-saved state.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19.2.0 | Component framework with useOptimistic, useReducer | Already in use; React 19 includes optimistic update primitives |
| useReducer (built-in) | React 19 | Complex state with related fields (schedule, requests, fields) | Centralizes state logic, prevents partial updates, easier to test |
| useState (built-in) | React 19 | Simple independent state (loading, errors, messages) | Sufficient for single-value state |
| useEffect (built-in) | React 19 | Debounced auto-save, data fetching lifecycle | Built-in lifecycle management |
| useRef (built-in) | React 19 | Stale closure prevention, previous state snapshots | Persists values across renders without triggering re-renders |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| AbortController (native) | Browser native | Cancel in-flight API requests to prevent race conditions | When fetching data that may be superseded by newer requests |
| structuredClone (native) | Browser native | Deep clone state for rollback snapshots | When creating state snapshots before optimistic updates (supported all modern browsers 2022+) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Manual useReducer | TanStack Query (React Query) | TanStack Query handles caching, optimistic updates, and rollback automatically but adds 45KB bundle size and complexity for simple CRUD operations. Use if implementing real-time multi-admin features in future. |
| Manual useReducer | Zustand | Zustand (4KB) provides global state with less boilerplate than Context, but this phase doesn't need global state—all state is owned by App component. Consider if state needs to be accessed by distant components. |
| Custom debounce | lodash.debounce | Lodash adds 24KB for single function. Custom `useDebounce` hook with `setTimeout` is 10 lines and sufficient. |
| Deep comparison | JSON.stringify | `JSON.stringify` for dirty checking works but fails on circular refs, undefined values, and is slower than libraries. Use Immer's produce or shallow comparison if performance issues arise. |

**Installation:**
No additional packages needed. All functionality uses React 19 built-ins and browser native APIs.

## Architecture Patterns

### Recommended Project Structure
```
src/
├── hooks/
│   ├── useAuth.js              # Already implemented (Phase 1)
│   ├── useScheduleState.js     # NEW: useReducer for schedule state
│   ├── useDebounce.js          # NEW: Debounce hook for auto-save
│   └── useAutoSave.js          # NEW: Combines debounce + save logic
├── reducers/
│   └── scheduleReducer.js      # NEW: Reducer function + action creators
├── services/
│   └── api.js                  # Already implemented (Phase 1)
├── utils/
│   ├── crypto.js               # Already implemented (Phase 1)
│   └── stateHelpers.js         # NEW: Deep compare, snapshot utils
└── App.jsx                     # Update to use new state management
```

### Pattern 1: useReducer for Related State

**What:** Manage schedule assignments, requests, and fields together in a single reducer with clearly defined actions.

**When to use:** When multiple pieces of state update together or have complex interdependencies.

**Example:**
```javascript
// reducers/scheduleReducer.js
const initialState = {
  assignments: [],      // Current schedule assignments
  requests: [],         // Unassigned requests from form
  fields: [],          // Available field resources
  lastSaved: null,     // Snapshot of last saved state
  isDirty: false,      // Has unsaved changes
};

function scheduleReducer(state, action) {
  switch (action.type) {
    case 'LOAD_DATA': {
      return {
        ...state,
        assignments: action.payload.schedule,
        requests: action.payload.requests,
        fields: action.payload.fields,
        lastSaved: {
          schedule: action.payload.schedule,
          requests: action.payload.requests,
        },
        isDirty: false,
      };
    }

    case 'ASSIGN_REQUEST': {
      // Move request from unassigned to schedule
      const newAssignment = {
        ...action.payload.request,
        fieldId: action.payload.fieldId,
        startTime: action.payload.startTime,
        assignedAt: new Date().toISOString(),
      };

      return {
        ...state,
        assignments: [...state.assignments, newAssignment],
        requests: state.requests.filter(r => r.id !== action.payload.request.id),
        isDirty: true,
      };
    }

    case 'SAVE_SUCCESS': {
      // Update lastSaved snapshot and clear dirty flag
      return {
        ...state,
        lastSaved: {
          schedule: state.assignments,
          requests: state.requests,
        },
        isDirty: false,
      };
    }

    case 'ROLLBACK': {
      // Restore from lastSaved snapshot on save failure
      return {
        ...state,
        assignments: state.lastSaved.schedule,
        requests: state.lastSaved.requests,
        isDirty: false,
      };
    }

    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
```

**Why this pattern:** Centralizes all state transitions in one testable function, prevents partial updates from leaving state inconsistent, and makes rollback trivial by storing snapshots.

### Pattern 2: Optimistic Updates with Manual Rollback

**What:** Update UI immediately on user action, send request to server, rollback if server fails.

**When to use:** Any operation that modifies schedule state (assign, unassign, update).

**Example:**
```javascript
// hooks/useScheduleState.js
function useScheduleState() {
  const [state, dispatch] = useReducer(scheduleReducer, initialState);
  const [saveError, setSaveError] = useState(null);

  const assignRequest = async (request, fieldId, startTime) => {
    // 1. Optimistic update - UI changes immediately
    dispatch({
      type: 'ASSIGN_REQUEST',
      payload: { request, fieldId, startTime }
    });

    try {
      // 2. Send to server
      const result = await saveSchedule(state.assignments);

      if (!result.success) {
        throw new Error(result.message);
      }

      // 3. Success - update snapshot
      dispatch({ type: 'SAVE_SUCCESS' });
      setSaveError(null);

    } catch (error) {
      // 4. Failure - rollback UI to previous state
      dispatch({ type: 'ROLLBACK' });
      setSaveError(error.message);
    }
  };

  return { state, assignRequest, saveError };
}
```

**Critical:** React 19's `useOptimistic` provides syntax sugar but does NOT handle rollback automatically. You must track previous state and restore it manually on error, exactly as shown above.

### Pattern 3: Debounced Auto-Save

**What:** Delay save operation until user stops making changes for 5 seconds, cancel pending saves when new changes occur.

**When to use:** Auto-save functionality where immediate saves would spam the server.

**Example:**
```javascript
// hooks/useDebounce.js
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    // Set up timer
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Clean up timer on value change or unmount
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// hooks/useAutoSave.js
function useAutoSave(state, saveFunction) {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);

  // Debounce the state changes
  const debouncedState = useDebounce(state, 5000);

  useEffect(() => {
    // Skip save if not dirty
    if (!state.isDirty) return;

    // Skip initial mount
    if (!lastSavedAt && debouncedState === state) return;

    const performSave = async () => {
      setIsSaving(true);
      try {
        await saveFunction(debouncedState);
        setLastSavedAt(new Date());
      } catch (error) {
        console.error('Auto-save failed:', error);
      } finally {
        setIsSaving(false);
      }
    };

    performSave();
  }, [debouncedState]); // Only trigger when debounced value changes

  return { isSaving, lastSavedAt };
}
```

**Key insight:** Use `useCallback` for `saveFunction` to prevent infinite loops. Clean up timeout in `useEffect` return to prevent memory leaks.

### Pattern 4: Prevent Race Conditions with AbortController

**What:** Cancel in-flight API requests when new requests are made, preventing stale data from overwriting fresh data.

**When to use:** Data fetching operations that can be superseded by newer requests.

**Example:**
```javascript
// In App.jsx or custom hook
useEffect(() => {
  const abortController = new AbortController();

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_URL, {
        signal: abortController.signal
      });

      const data = await response.json();
      setScheduleData(data);
    } catch (error) {
      // Ignore abort errors
      if (error.name === 'AbortError') {
        console.log('Fetch aborted');
        return;
      }
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  fetchData();

  // Cleanup: abort on unmount or dependency change
  return () => {
    abortController.abort();
  };
}, [dependency]);
```

### Pattern 5: Dirty State Tracking

**What:** Compare current state against last saved snapshot to determine if changes exist.

**When to use:** Showing "unsaved changes" indicator, preventing navigation with unsaved data.

**Example:**
```javascript
// utils/stateHelpers.js
function isDirty(currentState, savedSnapshot) {
  // Use JSON serialization for deep comparison
  // Alternative: use Immer's original() or shallow comparison
  return JSON.stringify(currentState) !== JSON.stringify(savedSnapshot);
}

// In component
const hasUnsavedChanges = isDirty(
  { schedule: state.assignments, requests: state.requests },
  state.lastSaved
);

// Visual indicator
{hasUnsavedChanges && (
  <div className="dirty-indicator">
    <span className="dot red"></span>
    Unsaved changes
  </div>
)}
```

### Anti-Patterns to Avoid

- **Mutating state directly:** Always return new objects/arrays from reducer. React uses `Object.is()` comparison and won't re-render if you mutate.
- **Calling setState in render:** Causes infinite loops. Use `useEffect` or event handlers only.
- **Forgetting useEffect cleanup:** Debounce timers and AbortController must be cleaned up to prevent memory leaks.
- **Stale closures in callbacks:** Use functional state updates (`setState(prev => ...)`) when state depends on previous value.
- **Derived state with useEffect:** Calculate derived values directly in render, don't use `useEffect` to sync state with other state.
- **Ignoring dependencies in useEffect:** ESLint plugin-react-hooks will warn you. Missing dependencies cause stale closures.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Debounce logic | Complex setTimeout management | Custom `useDebounce` hook with cleanup | 10 lines of code, well-understood pattern, no external dependencies needed |
| Deep object comparison | Manual recursive comparison | `JSON.stringify()` for simple cases, Immer for complex | Deep comparison is deceptively complex (circular refs, undefined, functions). JSON works for plain data. |
| Optimistic updates framework | Custom sync/rollback system | React 19 `useOptimistic` + manual rollback | React 19 provides the primitive, just add error handling with snapshots |
| State snapshots | Custom object cloning | `structuredClone()` (native browser API) | Handles circular refs, dates, RegExp, typed arrays. Supported all modern browsers since 2022. |
| Request cancellation | Custom abort flags | AbortController (native browser API) | Standard fetch cancellation mechanism, no custom implementation needed |
| Action creators | Inline dispatch objects | Separate action creator functions | Centralizes action structure, easier to test, prevents typos in action.type |

**Key insight:** React 19 and modern browsers provide all the primitives needed. Don't reach for large state management libraries until you encounter specific limitations. TanStack Query is excellent for real-time sync and complex caching but adds significant complexity for simple CRUD operations.

## Common Pitfalls

### Pitfall 1: State Updates Don't Appear Immediately

**What goes wrong:** Dispatch an action, immediately read state, value hasn't changed yet. Logs show old value.

**Why it happens:** React state updates are asynchronous. State is a snapshot—calling dispatch doesn't modify the current render's state variable.

**How to avoid:** If you need the next state value, calculate it manually using the reducer function: `const nextState = reducer(state, action)`. Don't rely on state variable updating immediately.

**Warning signs:**
- Console logs showing old values after dispatch
- Conditional logic based on state failing after updates
- Symptoms of "state not updating" when it's actually updating on next render

**Source:** [useReducer – React](https://react.dev/reference/react/useReducer)

### Pitfall 2: Race Conditions with Fast State Changes

**What goes wrong:** User makes rapid changes (e.g., fast typing, multiple clicks). Previous API responses overwrite newer changes. UI shows stale data.

**Why it happens:** API requests complete out-of-order. Request A sent before Request B, but Request B responds first, then Request A's response overwrites B's data.

**How to avoid:** Use AbortController to cancel previous requests when new ones are initiated. Use functional state updates: `setState(prev => ...)` instead of `setState(value)`.

**Warning signs:**
- UI "jumping back" to old values after rapid input
- Stale data appearing intermittently
- State inconsistencies that resolve after stopping interaction

**Source:** [Handling API request race conditions in React](https://www.linkedin.com/pulse/handling-api-request-race-conditions-react-sebastien-lorber)

### Pitfall 3: Memory Leaks from Uncleared Timers

**What goes wrong:** Component unmounts, but debounce timers continue running. Console warnings about "setState on unmounted component". Memory usage grows.

**Why it happens:** `setTimeout` in `useEffect` without cleanup function. Timer callbacks attempt to update state after unmount.

**How to avoid:** Always return cleanup function from `useEffect` that calls `clearTimeout()`. ESLint plugin-react-hooks will warn about missing cleanup.

**Warning signs:**
- Console warnings: "Can't perform a React state update on an unmounted component"
- Memory leaks in long-running sessions
- Unexpected state updates after navigating away from page

**Source:** [React Debounce: A Beginner's Guide](https://www.dhiwise.com/post/ultimate-guide-to-implementing-react-debounce-effectively)

### Pitfall 4: Stale Closures in Event Handlers

**What goes wrong:** Event handler uses old state value even after state updates. Auto-save saves old data instead of current data.

**Why it happens:** Functions capture variables at creation time. If dependencies array is wrong, function keeps referencing old values.

**How to avoid:**
1. Use functional state updates: `setState(prev => prev + 1)`
2. Include all dependencies in `useEffect`/`useCallback` arrays
3. Use `useRef` to store latest value without triggering re-renders

**Warning signs:**
- State updates using wrong base value
- Auto-save saving stale data
- Event handlers seeing old props/state values

**Source:** [Be Aware of Stale Closures when Using React Hooks](https://dmitripavlutin.com/react-hooks-stale-closures/)

### Pitfall 5: Mutating State Instead of Returning New Objects

**What goes wrong:** Dispatch action, reducer mutates state object, component doesn't re-render. UI frozen despite state changes.

**Why it happens:** React uses `Object.is()` comparison. If you mutate and return the same object reference, React thinks nothing changed.

**How to avoid:** Always use spread operator or create new arrays/objects: `return { ...state, field: newValue }`. Enable React Strict Mode to catch mutations (reducer runs twice in dev).

**Warning signs:**
- UI not updating after state changes
- React DevTools shows state changed but component didn't re-render
- Works in dev, breaks in production (Strict Mode catches it)

**Source:** [useReducer – React](https://react.dev/reference/react/useReducer)

### Pitfall 6: Infinite Re-Render Loops with Auto-Save

**What goes wrong:** "Too many re-renders" error. Browser freezes. App crashes.

**Why it happens:** Auto-save triggers on state change, save updates state, which triggers auto-save again, infinite loop.

**How to avoid:**
1. Debounce auto-save to break the immediate loop
2. Check `isDirty` flag before saving
3. Update `lastSaved` snapshot separately from main state
4. Use `useCallback` with proper dependencies for save functions

**Warning signs:**
- "Maximum update depth exceeded" errors
- Browser hangs when making changes
- Console flooded with repeated log messages

**Source:** [useReducer – React](https://react.dev/reference/react/useReducer)

### Pitfall 7: Partial State Updates Losing Fields

**What goes wrong:** Dispatch action to update one field, other fields become undefined. Data loss.

**Why it happens:** Returning only the changed field instead of spreading existing state: `return { age: 42 }` loses all other fields.

**How to avoid:** Always spread existing state first: `return { ...state, age: 42 }`. This preserves all fields while updating one.

**Warning signs:**
- Fields randomly becoming undefined
- Data "disappearing" after updates
- Type errors about missing properties

**Source:** [useReducer – React](https://react.dev/reference/react/useReducer)

### Pitfall 8: Loading Spinner Never Shown (Too Fast)

**What goes wrong:** Loading state flickers or never appears. User sees blank screen then content, feels janky.

**Why it happens:** State updates synchronously before browser paints. Loading state set to true and false in same render cycle.

**How to avoid:** Use `useTransition` or `useDeferredValue` for concurrent rendering, OR add minimum loading delay (300ms) to prevent flash of loading content.

**Warning signs:**
- Loading spinners invisible on fast connections
- Jarring content appearance without transition
- Skeleton screens never rendering

**Source:** [React loading spinner best practices](https://www.whitespectre.com/ideas/skeleton-screens-for-a-better-loading-experience-in-react/)

## Code Examples

Verified patterns from official sources and established practices:

### Complete useScheduleState Hook

```javascript
// hooks/useScheduleState.js
import { useReducer, useCallback } from 'react';
import { scheduleReducer, initialState } from '../reducers/scheduleReducer';
import { saveSchedule } from '../services/api';

export function useScheduleState() {
  const [state, dispatch] = useReducer(scheduleReducer, initialState);

  const loadData = useCallback((schedule, fields, requests) => {
    dispatch({
      type: 'LOAD_DATA',
      payload: { schedule, fields, requests }
    });
  }, []);

  const assignRequest = useCallback(async (request, fieldId, startTime) => {
    // Optimistic update
    dispatch({
      type: 'ASSIGN_REQUEST',
      payload: { request, fieldId, startTime }
    });

    try {
      const result = await saveSchedule(state.assignments);

      if (!result.success) {
        throw new Error(result.message || 'Save failed');
      }

      dispatch({ type: 'SAVE_SUCCESS' });
      return { success: true };

    } catch (error) {
      // Rollback on failure
      dispatch({ type: 'ROLLBACK' });
      return { success: false, error: error.message };
    }
  }, [state.assignments]);

  return {
    state,
    loadData,
    assignRequest,
  };
}
```

### Debounced Auto-Save Hook

```javascript
// hooks/useAutoSave.js
// Source: Smarter Forms in React: Building a useAutoSave Hook
import { useState, useEffect, useCallback } from 'react';

export function useAutoSave(state, saveFunction, delay = 5000) {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [saveError, setSaveError] = useState(null);

  // Memoize save function to prevent infinite loops
  const memoizedSave = useCallback(saveFunction, []);

  useEffect(() => {
    // Skip if no changes
    if (!state.isDirty) return;

    // Set up debounce timer
    const timerId = setTimeout(async () => {
      setIsSaving(true);
      setSaveError(null);

      try {
        await memoizedSave(state);
        setLastSavedAt(new Date());
      } catch (error) {
        setSaveError(error.message);
        console.error('Auto-save failed:', error);
      } finally {
        setIsSaving(false);
      }
    }, delay);

    // Cleanup: cancel timer if state changes before delay expires
    return () => clearTimeout(timerId);
  }, [state, delay, memoizedSave]);

  return { isSaving, lastSavedAt, saveError };
}
```

### Request Import Pattern

```javascript
// In App.jsx - Import requests and filter assigned
useEffect(() => {
  if (isAuthenticated) {
    const fetchData = async () => {
      setDataLoading(true);

      try {
        const [schedule, fields, requests] = await Promise.all([
          fetchSchedule(),
          fetchFields(),
          fetchRequests()
        ]);

        // Filter requests to show only unassigned
        const assignedRequestIds = new Set(
          schedule.map(a => a.requestId).filter(Boolean)
        );

        const unassignedRequests = requests.filter(
          r => !assignedRequestIds.has(r.id)
        );

        dispatch({
          type: 'LOAD_DATA',
          payload: {
            schedule,
            fields,
            requests: unassignedRequests
          }
        });

      } catch (error) {
        setDataError(error.message);
      } finally {
        setDataLoading(false);
      }
    };

    fetchData();
  }
}, [isAuthenticated]);
```

### Dirty State Indicator Component

```javascript
// components/DirtyIndicator.jsx
export function DirtyIndicator({ isDirty, lastSavedAt, isSaving }) {
  if (isSaving) {
    return (
      <div className="save-status saving">
        <span className="spinner"></span>
        Saving...
      </div>
    );
  }

  if (isDirty) {
    return (
      <div className="save-status dirty">
        <span className="dot red"></span>
        Unsaved changes
      </div>
    );
  }

  if (lastSavedAt) {
    const timeAgo = formatTimeAgo(lastSavedAt);
    return (
      <div className="save-status saved">
        <span className="dot green"></span>
        Last saved {timeAgo}
      </div>
    );
  }

  return null;
}

function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);

  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return date.toLocaleDateString();
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Redux for all state | useState/useReducer for local, TanStack Query for server | ~2021-2022 with React 18 | Redux still used in large apps, but React hooks sufficient for local state. Server state separated with dedicated libraries. |
| Context API for everything | Context only for infrequent updates (theme, auth) | ~2019-2020 | Context re-renders all consumers. Use sparingly for state that changes often. |
| Class components with this.setState | Function components with hooks | ~2019 React 16.8 | Hooks are standard. Class components legacy but still supported. |
| Manual optimistic updates | React 19 useOptimistic + manual rollback | React 19 (Dec 2024) | useOptimistic simplifies syntax but rollback still manual. Not a complete solution. |
| lodash.debounce | Custom useDebounce hook | ~2020+ with hooks | No external dependency needed for simple debounce pattern. |
| JSON.stringify for comparison | Immer or structural sharing | ~2018+ | JSON.stringify works but Immer enables mutation syntax while maintaining immutability. Overkill for simple apps. |
| componentWillReceiveProps | useEffect with dependencies | ~2019 React 16.8 | Old lifecycle methods deprecated. useEffect is modern approach. |

**Deprecated/outdated:**
- **Redux for local component state:** Still common but unnecessary. Use useState/useReducer for component-owned state.
- **Deriving state with useEffect:** Anti-pattern. Calculate derived values during render, not in useEffect.
- **Deeply nested state objects:** Hard to update immutably. Prefer flat state structure with IDs and lookups.
- **Custom event emitters for state sync:** Context API or state management libraries handle this better.

## Open Questions

1. **Should we use TanStack Query for server state management?**
   - What we know: TanStack Query handles caching, optimistic updates, rollback automatically. Industry standard for server state.
   - What's unclear: Whether the complexity (learning curve, 45KB bundle) is justified for simple CRUD operations. Current API is straightforward fetch/save.
   - Recommendation: Start with manual useReducer approach for Phase 2. Revisit TanStack Query in Phase 4 if implementing undo/redo (it has built-in mutation history) or real-time sync in future phases.

2. **How deep should state snapshots go for rollback?**
   - What we know: Need snapshots of assignments and requests for rollback. `structuredClone()` handles deep cloning.
   - What's unclear: Whether full deep clone on every action is performant with 100+ assignments. Alternative is shallow cloning with immutable updates.
   - Recommendation: Start with `structuredClone()` for simplicity. If performance issues arise (unlikely with <1000 records), switch to Immer or immutable data structures.

3. **Should auto-save retry on failure?**
   - What we know: Auto-save should debounce 5 seconds after last change. Network failures happen.
   - What's unclear: Whether failed auto-saves should retry automatically or require user action. Automatic retry risks overwriting intentional changes.
   - Recommendation: Don't retry automatically. Show persistent error message with "Retry" button. User decides when to reattempt. Rollback UI on failure as specified in requirements.

4. **How to handle concurrent edits from multiple browser tabs?**
   - What we know: Same user could open scheduler in multiple tabs. Each tab maintains independent state.
   - What's unclear: What happens when Tab A saves, Tab B has stale data and overwrites Tab A's changes. Last-write-wins could lose data.
   - Recommendation: Out of scope for Phase 2 (single-admin assumption). Document as known limitation. If needed, implement version-based optimistic locking in Phase 5 (conflict detection).

5. **Should request import be real-time or manual refresh?**
   - What we know: Requirements specify "System imports requests from Google Form responses sheet" (IMPORT-01).
   - What's unclear: Whether import happens on every page load, periodic polling, or manual button. Form responses could arrive while admin is scheduling.
   - Recommendation: Load on mount for Phase 2. Add manual "Refresh Requests" button. Consider periodic polling (30s) in future if users request it. Real-time sync with Google Sheets would require Apps Script triggers or WebSocket, out of scope for v1.

## Sources

### Primary (HIGH confidence)
- [useReducer – React](https://react.dev/reference/react/useReducer) - Official React documentation for useReducer patterns and pitfalls
- [useOptimistic – React](https://react.dev/reference/react/useOptimistic) - Official React 19 documentation for optimistic updates
- [React 19 – React Blog](https://react.dev/blog/2024/12/05/react-19) - Official release notes for React 19 features
- [Choosing the State Structure – React](https://react.dev/learn/choosing-the-state-structure) - Official guidance on structuring state
- [AbortSignal - Web APIs | MDN](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal) - Browser native request cancellation

### Secondary (MEDIUM confidence)
- [Optimistic Updates | TanStack Query Docs](https://tanstack.com/query/v4/docs/framework/react/guides/optimistic-updates) - Industry-standard approach to optimistic updates with rollback
- [Smarter Forms in React: Building a useAutoSave Hook](https://darius-marlowe.medium.com/smarter-forms-in-react-building-a-useautosave-hook-with-debounce-and-react-query-d4d7f9bb052e) - Debounce + auto-save pattern
- [React State Management in 2025: What You Actually Need](https://www.developerway.com/posts/react-state-management-2025) - Current state management landscape
- [Zustand vs. Redux Toolkit vs. Jotai](https://betterstack.com/community/guides/scaling-nodejs/zustand-vs-redux-toolkit-vs-jotai/) - State management library comparison
- [Top 5 React State Management Tools Developers Actually Use in 2026](https://www.syncfusion.com/blogs/post/react-state-management-libraries) - Usage statistics and trends

### Tertiary (LOW confidence - community patterns)
- [React patterns to avoid common pitfalls](https://blog.logrocket.com/react-patterns-common-pitfalls-local-state-management/) - Community-identified anti-patterns
- [Be Aware of Stale Closures when Using React Hooks](https://dmitripavlutin.com/react-hooks-stale-closures/) - Stale closure explanations
- [Handling API request race conditions in React](https://www.linkedin.com/pulse/handling-api-request-race-conditions-react-sebastien-lorber) - Race condition solutions
- [Skeleton loading screen design](https://blog.logrocket.com/ux-design/skeleton-loading-screen-design/) - Loading state UX patterns
- [React Error Boundaries Guide](https://refine.dev/blog/react-error-boundaries/) - Error boundary patterns for Phase 2

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - React 19 and browser APIs are well-documented and stable
- Architecture: HIGH - useReducer, debounce, and optimistic update patterns are established best practices with official documentation
- Pitfalls: HIGH - Pitfalls verified against official React docs and consistent across multiple sources

**Research date:** 2026-02-10
**Valid until:** 2026-03-10 (30 days) - React is stable with infrequent breaking changes. State management patterns are mature. React 19 released Dec 2024, widely adopted by Feb 2026.
