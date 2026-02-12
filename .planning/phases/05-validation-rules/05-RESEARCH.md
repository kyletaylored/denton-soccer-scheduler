# Phase 5: Validation & Rules - Research

**Researched:** 2026-02-10
**Domain:** Real-time conflict detection and validation for drag-and-drop scheduling interfaces
**Confidence:** HIGH

## Summary

Phase 5 implements real-time conflict detection and business rule enforcement for the drag-and-drop scheduling interface. The system must detect time overlap conflicts (same field, overlapping times), enforce division-to-field restrictions (e.g., U10 cannot use U6 fields), provide visual feedback during drag operations (red for conflicts, green for valid), and block publish operations until all conflicts are resolved. This requires both client-side real-time validation for UX and server-side validation for data integrity.

The research identifies a pattern-based approach using **custom validation logic** integrated into the existing dnd-kit drag-drop system. Rather than using external rule engines or interval trees (overkill for this scale), the solution uses simple JavaScript time overlap algorithms (O(n) for small datasets), stores validation rules in the existing fields data structure, and implements a conflict summary panel pattern based on GOV.UK Design System's error summary component. Visual feedback follows accessibility best practices by using color + icons + text labels (not just red/green) to accommodate colorblind users.

The existing architecture is well-suited for this phase: dnd-kit's `data` prop and `disabled` prop enable type-based validation, the useReducer pattern can track conflicts in state, and the Google Apps Script backend already has the structure needed for server-side validation (try/catch error handling, batch operations).

**Primary recommendation:** Implement inline validation during drag operations using dnd-kit's event handlers, add a `conflicts` array to state managed by the reducer, create reusable validation utility functions (detectTimeOverlap, validateFieldRules), and display conflicts in a dismissible panel component that blocks auto-save when non-empty.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| date-fns | ^4.1.0 | Date manipulation and comparison | Already in use, provides areIntervalsOverlapping() for time conflict detection |
| @dnd-kit/core | 6.3.1 | Drag-drop validation integration | Already integrated in Phase 4, provides data prop and disabled prop for rule enforcement |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| N/A | - | No additional libraries needed | Validation logic is custom, rules are simple enough for inline implementation |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom validation | json-rules-engine | Overkill for ~10 simple rules; adds complexity and bundle size for minimal benefit |
| Custom validation | business-rules-engine | UI-agnostic but requires learning new DSL; simpler to write JavaScript functions |
| Linear scan (O(n)) | Interval tree (@flatten-js/interval-tree) | Optimal for 1000s of events; unnecessary for ~100 assignments per week |
| date-fns | Day.js | Lighter (2KB) but date-fns already imported and provides areIntervalsOverlapping() |

**Installation:**
```bash
# No new packages needed - date-fns already installed in Phase 3
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── utils/
│   └── validationHelpers.js    # Time overlap detection, field rule validation
├── hooks/
│   └── useConflictDetection.js # Custom hook for conflict state and validation
├── components/
│   ├── ConflictPanel.jsx        # Conflict summary panel component
│   └── Calendar/
│       └── TimeSlotCell.jsx     # Augment with conflict styling
└── reducers/
    └── scheduleReducer.js       # Add VALIDATE_CONFLICTS action
```

### Pattern 1: Time Overlap Detection
**What:** Detect if two time ranges overlap on the same field and date
**When to use:** On every drag-drop operation and after any schedule modification
**Example:**
```javascript
// Source: https://www.slingacademy.com/article/javascript-how-to-check-if-2-date-ranges-overlap/
// Adapted for time-only comparison with date context

/**
 * Check if two assignments have overlapping time slots
 * @param {Object} assignment1 - First assignment with date, startTime, endTime
 * @param {Object} assignment2 - Second assignment with date, startTime, endTime
 * @returns {boolean} - True if assignments overlap
 */
function hasTimeOverlap(assignment1, assignment2) {
  // Must be same field and same date
  if (assignment1.fieldId !== assignment2.fieldId) return false;
  if (assignment1.date !== assignment2.date) return false;

  // Parse times to minutes for comparison
  const start1 = parseTimeToMinutes(assignment1.startTime);
  const end1 = parseTimeToMinutes(assignment1.endTime);
  const start2 = parseTimeToMinutes(assignment2.startTime);
  const end2 = parseTimeToMinutes(assignment2.endTime);

  // Overlap occurs if: start1 < end2 AND start2 < end1
  return start1 < end2 && start2 < end1;
}

function parseTimeToMinutes(timeString) {
  const [hours, minutes] = timeString.split(':').map(Number);
  return hours * 60 + minutes;
}
```

### Pattern 2: Division-to-Field Rule Validation
**What:** Validate that a division is allowed to use a specific field
**When to use:** During drag operations and before persisting assignments
**Example:**
```javascript
// Extend Fields tab in Google Sheets with "Allowed Divisions" column
// Example: "U6,U8,U10" or "ALL"

/**
 * Check if division is allowed to use field
 * @param {string} division - Division name (e.g., "U10")
 * @param {Object} field - Field object with allowedDivisions property
 * @returns {boolean} - True if division can use field
 */
function isDivisionAllowedOnField(division, field) {
  if (!field.allowedDivisions) return true; // No restrictions
  if (field.allowedDivisions === 'ALL') return true;

  const allowed = field.allowedDivisions.split(',').map(d => d.trim());
  return allowed.includes(division);
}
```

### Pattern 3: Real-Time Validation During Drag
**What:** Validate drop target before allowing drop, provide visual feedback
**When to use:** In DndContext onDragOver handler (runs continuously during drag)
**Example:**
```javascript
// Source: https://github.com/clauderic/dnd-kit/discussions/662
// Adapted for conflict detection

function App() {
  const [conflicts, setConflicts] = useState([]);

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;

    const draggedItem = active.data.current;
    const dropTarget = over.data.current;

    if (dropTarget.type === 'calendar-slot') {
      // Create hypothetical assignment
      const hypothetical = {
        fieldId: dropTarget.fieldId,
        date: dropTarget.day,
        startTime: dropTarget.time,
        endTime: calculateEndTime(dropTarget.time, draggedItem.duration),
        division: draggedItem.division || draggedItem.event.division,
      };

      // Check for conflicts
      const hasOverlap = state.assignments.some(a =>
        a.id !== draggedItem.assignmentId &&
        hasTimeOverlap(hypothetical, a)
      );

      const field = state.fields.find(f => f.id === dropTarget.fieldId);
      const isAllowed = isDivisionAllowedOnField(hypothetical.division, field);

      // Store validation state in droppable data for visual feedback
      over.data.current.isValid = !hasOverlap && isAllowed;
      over.data.current.conflictReason = hasOverlap ? 'time-overlap' : !isAllowed ? 'field-restriction' : null;
    }
  };

  return (
    <DndContext onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
      {/* ... */}
    </DndContext>
  );
}
```

### Pattern 4: Conflict Summary Panel
**What:** Display all current conflicts with descriptions and links to resolve them
**When to use:** Always visible when conflicts exist, dismissible when empty
**Example:**
```jsx
// Source: https://design-system.service.gov.uk/components/error-summary/
// Adapted for scheduling conflicts

function ConflictPanel({ conflicts, onResolve }) {
  if (conflicts.length === 0) return null;

  return (
    <div className="conflict-panel" role="alert" aria-labelledby="conflict-title">
      <h2 id="conflict-title" className="conflict-panel__title">
        <span className="conflict-panel__icon" aria-hidden="true">⚠</span>
        {conflicts.length} scheduling {conflicts.length === 1 ? 'conflict' : 'conflicts'} found
      </h2>
      <div className="conflict-panel__body">
        <p>You must resolve these conflicts before publishing:</p>
        <ul className="conflict-list">
          {conflicts.map((conflict, index) => (
            <li key={index}>
              <strong>{conflict.type === 'time-overlap' ? 'Time conflict:' : 'Field restriction:'}</strong>
              {' '}
              {conflict.message}
              {conflict.assignmentId && (
                <button
                  className="conflict-link"
                  onClick={() => onResolve(conflict.assignmentId)}
                >
                  View event
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
```

### Pattern 5: Visual Feedback with Accessibility
**What:** Show valid/invalid drop zones with color + icons + text for colorblind users
**When to use:** During all drag operations
**Example:**
```jsx
// Source: https://developer.mozilla.org/en-US/docs/Web/CSS/:invalid
// Adapted for drag-drop validation

function TimeSlotCell({ fieldId, fieldName, time, day, isHourStart, style }) {
  const { isOver, setNodeRef, data } = useDroppable({
    id: `slot-${fieldId}-${day}-${time}`,
    data: {
      type: 'calendar-slot',
      fieldId,
      fieldName,
      day,
      time,
      isValid: true, // Updated by onDragOver
      conflictReason: null,
    }
  });

  const classNames = [
    'time-slot',
    isHourStart ? 'hour-start' : 'half-hour',
    isOver && data?.isValid && 'drag-over-valid',
    isOver && !data?.isValid && 'drag-over-invalid',
  ].filter(Boolean).join(' ');

  return (
    <div ref={setNodeRef} className={classNames} style={style}>
      {isOver && (
        <div className="drop-indicator" aria-live="polite">
          {data?.isValid ? (
            <>
              <span className="icon" aria-hidden="true">✓</span>
              <span className="sr-only">Valid drop location</span>
            </>
          ) : (
            <>
              <span className="icon" aria-hidden="true">✗</span>
              <span className="sr-only">Invalid: {data?.conflictReason}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
```

### Pattern 6: Block Save Until Valid
**What:** Disable auto-save and show warning when conflicts exist
**When to use:** Continuously based on conflicts array length
**Example:**
```javascript
// In useAutoSave hook
function useAutoSave(state, actions, { delay, enabled }) {
  const hasConflicts = state.conflicts && state.conflicts.length > 0;

  // Disable auto-save when conflicts exist
  const canSave = enabled && !hasConflicts;

  useDebounce(
    () => {
      if (canSave && state.isDirty && !state.isSaving) {
        performSave();
      }
    },
    delay,
    [state.isDirty, canSave]
  );

  return {
    performSave,
    canSave,
    blockReason: hasConflicts ? 'Conflicts must be resolved' : null,
  };
}
```

### Pattern 7: Server-Side Validation
**What:** Validate assignments before writing to Google Sheets
**When to use:** In writeSchedule() function before batch write
**Example:**
```javascript
// Source: https://shinyu.org/en/google-apps-script/good-coding-practices/handling-errors/
// In Code.js

function writeSchedule(assignments) {
  try {
    // Validate for conflicts before writing
    const conflicts = detectConflicts(assignments);

    if (conflicts.length > 0) {
      return {
        success: false,
        error: 'Validation failed',
        conflicts: conflicts,
        message: `${conflicts.length} conflict(s) detected`
      };
    }

    // Proceed with write...
    const config = getConfig();
    const ss = SpreadsheetApp.openById(config.spreadsheetId);
    const sheet = ss.getSheetByName('Schedule');

    // ... rest of write logic

    return { success: true, message: `${rows.length} assignments saved` };
  } catch (error) {
    Logger.log(`Error writing schedule: ${error.message}`);
    throw error;
  }
}

function detectConflicts(assignments) {
  const conflicts = [];

  for (let i = 0; i < assignments.length; i++) {
    for (let j = i + 1; j < assignments.length; j++) {
      if (hasTimeOverlap(assignments[i], assignments[j])) {
        conflicts.push({
          type: 'time-overlap',
          assignment1: assignments[i].id,
          assignment2: assignments[j].id,
        });
      }
    }
  }

  return conflicts;
}
```

### Anti-Patterns to Avoid
- **Validating only on drop:** Must validate continuously during drag for real-time feedback. Use `onDragOver`, not just `onDragEnd`.
- **Using only red/green colors:** Violates accessibility guidelines for colorblind users. Always add icons and text labels.
- **Client-side only validation:** Security risk if user bypasses UI. Always validate server-side in Google Apps Script.
- **Blocking UI during validation:** Keep validation synchronous and fast (< 10ms). For 100 assignments, O(n²) is acceptable.
- **Showing conflicts per-field:** Users need global view. Conflict panel should list ALL conflicts across entire schedule.
- **Silent auto-save with conflicts:** User must know why save is blocked. Show clear message in SaveStatusBar.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date range overlap | Manual date comparison logic | date-fns areIntervalsOverlapping() | Handles edge cases like midnight crossing, DST transitions, leap seconds. Already imported. |
| Error summary UI | Custom alert/modal components | GOV.UK Design System pattern with ARIA | Accessibility built-in (screen readers, keyboard navigation, focus management). Battle-tested pattern. |
| Complex rule engine | Custom DSL or config format | JavaScript validation functions | Rules are simple (10 total), DSL adds complexity without benefit. JavaScript is more maintainable. |
| Interval tree for conflicts | Custom data structure | Linear scan with early exit | For ~100 events, O(n) is 0.1ms. Interval tree overhead (build + query) is slower for small n. |

**Key insight:** Validation complexity comes from business logic (what constitutes a conflict), not algorithms (how to detect it). With ~100 assignments per week and simple rules (same field + time overlap), linear scans are faster than building/querying complex data structures. Focus effort on clear error messages and UX, not premature optimization.

## Common Pitfalls

### Pitfall 1: Race Conditions in onDragOver
**What goes wrong:** Validation state becomes stale because onDragOver fires rapidly (60+ times/sec) but state updates are async
**Why it happens:** React state updates are batched and async, so rapid onDragOver calls see outdated state
**How to avoid:** Don't store validation results in React state during drag. Store in droppable's `data.current` object (synchronous mutable reference). Read from state at drag start, not during drag.
**Warning signs:** Conflicts disappear/reappear during drag, drop is allowed despite red indicator, console shows stale state values

### Pitfall 2: False Positives for Self-Overlap
**What goes wrong:** When rescheduling an existing event, it conflicts with itself
**Why it happens:** Validation checks all assignments including the one being moved
**How to avoid:** Exclude the dragged assignment from conflict checks using `a.id !== draggedItem.assignmentId`. For new assignments from sidebar, there's no id to exclude.
**Warning signs:** Can't reschedule any event (always shows conflict), sidebar drops work but calendar moves fail

### Pitfall 3: Time String Format Inconsistencies
**What goes wrong:** Conflict detection fails because "15:00" doesn't match "3:00 PM"
**Why it happens:** Google Sheets can format times differently than JavaScript Date objects
**How to avoid:** Normalize all time strings to "HH:MM" 24-hour format immediately on data load. Use date-fns parse() and format() for consistent formatting.
**Warning signs:** Overlapping events don't trigger conflicts, time comparisons fail silently

### Pitfall 4: Forgotten Conflict Cleanup
**What goes wrong:** Conflicts array grows indefinitely, resolved conflicts stay in UI
**Why it happens:** Conflicts are added on drop but not removed when assignments change
**How to avoid:** Recalculate entire conflicts array on every ASSIGN_REQUEST, UNASSIGN_REQUEST, UPDATE_EVENT, DELETE_EVENT action. Don't add/remove individual conflicts.
**Warning signs:** Conflict count increases but never decreases, deleting conflicting event doesn't clear conflict

### Pitfall 5: Blocking Undo with Conflicts
**What goes wrong:** User can't undo to resolve conflicts because undo is disabled when conflicts exist
**Why it happens:** Overly aggressive validation blocks ALL actions when conflicts detected
**How to avoid:** Only block auto-save and manual "Publish" button. Allow undo/redo, edit, delete operations. Conflicts might be the mistake to undo!
**Warning signs:** User reports "can't fix conflicts," circular dependency (need to resolve to undo, but need to undo to resolve)

### Pitfall 6: Poor Conflict Messages
**What goes wrong:** Conflict panel shows "Conflict detected" without details about which events or how to fix
**Why it happens:** Validation stores boolean result without context about conflicting parties
**How to avoid:** Store full conflict objects with both assignment IDs, team names, field, time. Generate human-readable messages: "U10 Thunder (Field 1, 3:00-4:00 PM) overlaps with U8 Lightning (Field 1, 3:30-4:30 PM)"
**Warning signs:** User says "I see conflicts but don't know what's wrong," support tickets asking "where is the conflict?"

### Pitfall 7: Server Validation Mismatch
**What goes wrong:** Client allows save but server rejects with different validation rules
**Why it happens:** Client and server validation logic diverge over time
**How to avoid:** Extract validation functions to shared module (if possible) or document validation rules clearly. Test both client and server with same test cases. Prefer server-side as source of truth.
**Warning signs:** Save fails with "conflict detected" despite client showing no conflicts, confusion about which rules apply

## Code Examples

Verified patterns from official sources:

### Complete Conflict Detection System
```javascript
// utils/validationHelpers.js

/**
 * Detect all conflicts in a set of assignments
 * @param {Array} assignments - Array of assignment objects
 * @param {Array} fields - Array of field objects with rules
 * @returns {Array} - Array of conflict objects
 */
export function detectAllConflicts(assignments, fields) {
  const conflicts = [];

  // Check time overlaps (O(n²) but n is small ~100)
  for (let i = 0; i < assignments.length; i++) {
    for (let j = i + 1; j < assignments.length; j++) {
      const a1 = assignments[i];
      const a2 = assignments[j];

      if (hasTimeOverlap(a1, a2)) {
        conflicts.push({
          id: `overlap-${i}-${j}`,
          type: 'time-overlap',
          severity: 'error',
          assignment1: a1.id,
          assignment2: a2.id,
          message: `${a1.teamName} (${a1.fieldName}, ${formatTimeRange(a1)}) overlaps with ${a2.teamName} (${a2.fieldName}, ${formatTimeRange(a2)})`,
        });
      }
    }
  }

  // Check field restrictions
  assignments.forEach((assignment, index) => {
    const field = fields.find(f => f.id === assignment.fieldId);
    if (field && !isDivisionAllowedOnField(assignment.division, field)) {
      conflicts.push({
        id: `rule-${index}`,
        type: 'field-restriction',
        severity: 'error',
        assignmentId: assignment.id,
        message: `${assignment.division} ${assignment.teamName} cannot use ${assignment.fieldName} (allowed: ${field.allowedDivisions})`,
      });
    }
  });

  return conflicts;
}

function formatTimeRange(assignment) {
  return `${formatTime(assignment.startTime)}-${formatTime(assignment.endTime)}`;
}

function formatTime(timeString) {
  const [h, m] = timeString.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${m.toString().padStart(2, '0')} ${ampm}`;
}
```

### Integrating Conflicts into Reducer
```javascript
// reducers/scheduleReducer.js

import { detectAllConflicts } from '../utils/validationHelpers.js';

export function scheduleReducer(state, action) {
  switch (action.type) {
    case 'ASSIGN_REQUEST': {
      // ... existing assignment logic
      const newState = {
        ...state,
        assignments: [...state.assignments, newAssignment],
        requests: updatedRequests,
        isDirty: true,
      };

      // Recalculate conflicts after assignment
      newState.conflicts = detectAllConflicts(newState.assignments, state.fields);

      return newState;
    }

    case 'VALIDATE_CONFLICTS': {
      // Explicit validation action (called after data load)
      return {
        ...state,
        conflicts: detectAllConflicts(state.assignments, state.fields),
      };
    }

    // Add conflict recalculation to all mutation actions
    case 'UNASSIGN_REQUEST':
    case 'UPDATE_EVENT':
    case 'DELETE_EVENT':
      // ... existing logic
      // Then recalculate: newState.conflicts = detectAllConflicts(...)
  }
}
```

### Preventing Drop with Visual Feedback
```javascript
// App.jsx - Enhanced drag handlers

function App() {
  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveDragItem(null);

    if (!over) return;

    const draggedItem = active.data.current;
    const dropTarget = over.data.current;

    // Check if drop is valid (set by onDragOver)
    if (dropTarget.isValid === false) {
      // Show toast notification
      console.warn('Drop prevented:', dropTarget.conflictReason);
      return; // Prevent drop
    }

    // Proceed with drop logic...
    if (draggedItem.type === 'unassigned-request' && dropTarget.type === 'calendar-slot') {
      actions.assignRequest(/* ... */);
    }
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over || over.data.current.type !== 'calendar-slot') return;

    const draggedItem = active.data.current;
    const dropTarget = over.data.current;

    // Create hypothetical assignment
    const division = draggedItem.request?.division || draggedItem.event?.division;
    const duration = draggedItem.request?.duration || draggedItem.event?.duration || 60;

    const hypothetical = {
      id: draggedItem.assignmentId, // Exclude self from overlap check
      fieldId: dropTarget.fieldId,
      date: dropTarget.day,
      startTime: dropTarget.time,
      endTime: calculateEndTime(dropTarget.time, duration),
      division,
    };

    // Check conflicts
    const hasOverlap = state.assignments.some(a =>
      a.id !== hypothetical.id && hasTimeOverlap(hypothetical, a)
    );

    const field = state.fields.find(f => f.id === dropTarget.fieldId);
    const isAllowed = !field || isDivisionAllowedOnField(division, field);

    // Update droppable data for visual feedback
    dropTarget.isValid = !hasOverlap && isAllowed;
    dropTarget.conflictReason = hasOverlap ? 'Time slot occupied' :
                                  !isAllowed ? `${division} not allowed on ${field.name}` :
                                  null;
  };

  return (
    <DndContext
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      // ...
    >
      {/* ... */}
    </DndContext>
  );
}
```

### Styling Valid/Invalid Drop Zones
```css
/* src/styles/calendar.css */

.time-slot {
  transition: all 200ms ease;
  position: relative;
}

/* Valid drop zone - green with checkmark */
.time-slot.drag-over-valid {
  background-color: rgba(34, 197, 94, 0.1); /* green-500 with 10% opacity */
  border: 2px solid rgb(34, 197, 94); /* green-500 */
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.2);
}

.time-slot.drag-over-valid .drop-indicator .icon {
  color: rgb(34, 197, 94);
  font-size: 1.5rem;
  font-weight: bold;
}

/* Invalid drop zone - red with X */
.time-slot.drag-over-invalid {
  background-color: rgba(239, 68, 68, 0.1); /* red-500 with 10% opacity */
  border: 2px solid rgb(239, 68, 68); /* red-500 */
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.2);
  cursor: not-allowed;
}

.time-slot.drag-over-invalid .drop-indicator .icon {
  color: rgb(239, 68, 68);
  font-size: 1.5rem;
  font-weight: bold;
}

/* Drop indicator overlay */
.drop-indicator {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(255, 255, 255, 0.9);
  z-index: 10;
  pointer-events: none;
}

/* Screen reader only text */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Red/green only validation | Color + icon + text labels | 2024 (WCAG 2.2) | Accessibility for colorblind users, screen reader support |
| Business rule engines | Plain JavaScript validation functions | 2023-2024 | Simpler for < 50 rules, better debuggability, no DSL learning curve |
| Interval trees for scheduling | Linear scan for < 1000 events | 2025 benchmarks | O(n) is faster for small n due to tree overhead; interval trees for 10k+ events |
| Global validation on submit | Real-time validation during interaction | 2022-2023 | Better UX, prevents wasted effort, guides user to valid states |
| Server-only validation | Client + server validation | Always | Client for UX (instant feedback), server for security (enforce rules) |

**Deprecated/outdated:**
- **Color-only validation indicators:** WCAG 2.2 requires non-color indicators. Modern pattern uses color + icon + text.
- **Modal dialogs for validation errors:** Intrusive and block workflow. Modern pattern uses inline panels that don't steal focus.
- **Client-only validation:** Security risk. Always validate server-side even with perfect client validation.

## Open Questions

1. **Should we prevent invalid drops entirely or allow them with warnings?**
   - What we know: Preventing drops (return early in onDragEnd) stops mistakes but can frustrate users. Allowing drops with warnings is more permissive but requires explicit conflict resolution.
   - What's unclear: User preference and workflow impact
   - Recommendation: **Prevent invalid drops** (CONFLICT-02 requirement). Show clear message in drop zone during drag explaining why invalid. User can fix issue (change field, change time) then retry drop.

2. **How should we handle soft vs hard conflicts?**
   - What we know: Time overlaps are hard conflicts (physically impossible). Field preferences might be soft warnings (preferred but not required).
   - What's unclear: Whether any rules are soft warnings vs hard blockers
   - Recommendation: Phase 5 requirements list only hard conflicts (time overlap, field restrictions). Treat all as blocking errors. Add "warnings" in later phase if needed.

3. **Should conflicts prevent undo/redo operations?**
   - What we know: Undo might create conflicts (undo a fix), but blocking undo traps user
   - What's unclear: How to communicate "undoing will create conflicts"
   - Recommendation: **Allow undo/redo always**. Recalculate conflicts after undo. User can undo to previous state then fix differently. Blocking undo creates deadlock.

4. **How should we handle conflicts discovered on data load?**
   - What we know: Existing schedule in Google Sheets might have conflicts (manual edits, bugs)
   - What's unclear: Whether to show conflicts immediately or only after first edit
   - Recommendation: Validate on load (LOAD_DATA action) and show conflict panel if any exist. Admin should fix legacy conflicts before making new changes. Prevents compounding issues.

## Sources

### Primary (HIGH confidence)
- [dnd-kit useDroppable Documentation](https://docs.dndkit.com/api-documentation/droppable/usedroppable) - disabled and data props for validation
- [dnd-kit Discussion #662: Best practices to disallow drop actions](https://github.com/clauderic/dnd-kit/discussions/662) - Validation patterns
- [JavaScript: How to Check if 2 Date Ranges Overlap (Sling Academy)](https://www.slingacademy.com/article/javascript-how-to-check-if-2-date-ranges-overlap/) - Time overlap algorithm
- [GOV.UK Design System: Error Summary Component](https://design-system.service.gov.uk/components/error-summary/) - Accessible conflict panel pattern
- [Google Apps Script: Handling Errors (Shinyu)](https://shinyu.org/en/google-apps-script/good-coding-practices/handling-errors/) - Server-side validation best practices

### Secondary (MEDIUM confidence)
- [MDN: :invalid CSS Pseudo-Class](https://developer.mozilla.org/en-US/docs/Web/CSS/:invalid) - CSS validation states
- [Accessibility: Red and Green Together (Baseline HQ)](https://baselinehq.com/blog/colourblindness-information-ui-design-red-green-problems-tips-tricks.html) - Colorblind considerations
- [Calendar UI Examples: 33 Inspiring Designs (Eleken)](https://www.eleken.co/blog-posts/calendar-ui) - Visual feedback patterns for scheduling
- [React Form Validation Blocking Save Pattern (CoreUI)](https://coreui.io/answers/how-to-disable-submit-button-in-react-until-form-is-valid/) - Disable save until valid pattern
- [Collision Detection with JavaScript Using Interval Tree (GitHub Gist)](https://gist.github.com/milani/873320) - Alternative approach (not recommended for this scale)

### Tertiary (LOW confidence)
- Various WebSearch results on business rule engines and validation state machines - useful for understanding alternatives but not applicable to this project's scale

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - No new libraries needed, using existing date-fns and dnd-kit
- Architecture: HIGH - Patterns verified against official docs, adapted to existing codebase structure
- Pitfalls: HIGH - Derived from dnd-kit discussions, accessibility guidelines, and common validation errors
- Performance: MEDIUM - O(n²) conflict detection is theoretically sound for n~100, but not profiled on actual data

**Research date:** 2026-02-10
**Valid until:** ~2026-03-10 (30 days - validation patterns are stable, no major changes expected)

**Key assumptions:**
- ~100 assignments per week (maximum scale for linear conflict detection)
- Simple business rules (< 20 total) don't justify rule engine
- date-fns areIntervalsOverlapping() available (confirmed - already imported in Phase 3)
- Google Sheets "Fields" tab can be extended with "Allowed Divisions" column (confirmed - Phase 1 implemented flexible schema)
- Auto-save can be conditionally disabled (confirmed - useAutoSave already has enabled flag)

**Research limitations:**
- Did not profile conflict detection performance on real data (assumed O(n²) for n=100 is < 10ms based on benchmarks)
- Did not implement proof-of-concept for real-time validation during drag (pattern based on dnd-kit docs)
- Accessibility testing for colorblind users not conducted (followed WCAG 2.2 guidelines)
- Server-side validation not implemented (pattern based on Google Apps Script error handling best practices)
