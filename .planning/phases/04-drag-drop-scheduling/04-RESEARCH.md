# Phase 4: Drag-Drop Scheduling - Research

**Researched:** 2026-02-10
**Domain:** React drag-and-drop interfaces with undo/redo state management
**Confidence:** HIGH

## Summary

Phase 4 implements drag-and-drop scheduling where administrators can drag unassigned practice requests from a sidebar to calendar time slots, drag existing assignments to reschedule them, and drag assignments back to the sidebar to unassign them. This requires integrating a drag-and-drop library with the existing useReducer state management and adding undo/redo capabilities.

The research identifies **dnd-kit** as the modern standard for React drag-and-drop implementations in 2026. It's lightweight (10kb core), modular, built for performance, and avoids the problematic HTML5 Drag and Drop API. For undo/redo functionality, the research recommends **react-use-history-reducer**, which wraps the existing reducer without requiring modifications and provides history management with configurable limits.

The calendar's existing CSS Grid architecture is well-suited for drag-drop operations, as dnd-kit uses CSS transforms for positioning and supports custom collision detection algorithms for grid-based layouts.

**Primary recommendation:** Use @dnd-kit/core 6.3.1 with react-use-history-reducer for a minimal, maintainable solution that integrates cleanly with the existing useReducer architecture.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @dnd-kit/core | 6.3.1 | Drag and drop toolkit | Modern standard in 2026, lightweight (10kb), avoids HTML5 DnD API, excellent React integration, built-in accessibility |
| react-use-history-reducer | ^1.0.0 | Undo/redo for useReducer | Non-invasive wrapper, maintains useReducer API compatibility, configurable history limits |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @dnd-kit/modifiers | 3.x | Constrain drag behavior | If need to restrict dragging within calendar boundaries (optional for Phase 4) |
| @dnd-kit/utilities | 3.2.2 | Helper utilities | CSS utility functions (may not be needed) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| dnd-kit | React DnD | More complex setup, higher learning curve, larger bundle size, but more mature ecosystem |
| dnd-kit | Pragmatic Drag and Drop (Atlassian) | Framework-agnostic, built on HTML5 API, but newer (less battle-tested), more complex for React-only apps |
| dnd-kit | Custom pointer events | Full control, zero dependencies, but requires handling touch/keyboard/accessibility manually |
| react-use-history-reducer | Custom history implementation | Full control over history logic, but must implement past/future arrays, undo/redo logic, history limits manually |

**Installation:**
```bash
npm install @dnd-kit/core
npm install react-use-history-reducer
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── hooks/
│   └── useScheduleState.js      # Wrap with useHistoryReducer
├── components/
│   ├── RequestSidebar.jsx       # Contains draggable RequestCards
│   ├── RequestCard.jsx          # Augment with useDraggable hook
│   ├── Calendar/
│   │   ├── CalendarGrid.jsx    # Wrap with DndContext
│   │   ├── EventCard.jsx       # Augment with useDraggable hook
│   │   └── TimeSlotCell.jsx    # New component with useDroppable hook
│   └── DragPreview.jsx          # New component for DragOverlay content
└── utils/
    └── dragDropHelpers.js       # Drop validation, collision detection helpers
```

### Pattern 1: DndContext Provider
**What:** Wrap calendar and sidebar with DndContext to manage drag operations
**When to use:** At the component boundary that contains all draggable and droppable elements
**Example:**
```jsx
// Source: https://docs.dndkit.com
import { DndContext } from '@dnd-kit/core';

function App() {
  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over) {
      // Handle drop logic
    }
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <RequestSidebar />
      <CalendarGrid />
    </DndContext>
  );
}
```

### Pattern 2: Draggable Items
**What:** Use useDraggable hook to make elements draggable
**When to use:** For RequestCards in sidebar and EventCards in calendar
**Example:**
```jsx
// Source: https://docs.dndkit.com/api-documentation/draggable
import { useDraggable } from '@dnd-kit/core';

function RequestCard({ request }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: request.id,
    data: { type: 'unassigned-request', request }
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      {request.teamName}
    </div>
  );
}
```

### Pattern 3: Droppable Areas
**What:** Use useDroppable hook to designate drop targets
**When to use:** For time slot cells in calendar and sidebar unassign zone
**Example:**
```jsx
// Source: https://docs.dndkit.com/api-documentation/droppable
import { useDroppable } from '@dnd-kit/core';

function TimeSlotCell({ fieldId, time }) {
  const { isOver, setNodeRef } = useDroppable({
    id: `${fieldId}-${time}`,
    data: { fieldId, time }
  });

  return (
    <div
      ref={setNodeRef}
      className={`time-slot ${isOver ? 'drag-over' : ''}`}
    >
      {/* Slot content */}
    </div>
  );
}
```

### Pattern 4: Drag Preview with DragOverlay
**What:** Show custom preview during drag operation
**When to use:** Always - improves UX by showing what's being dragged
**Example:**
```jsx
// Source: https://docs.dndkit.com/api-documentation/draggable/drag-overlay
import { DragOverlay } from '@dnd-kit/core';

function App() {
  const [activeId, setActiveId] = useState(null);

  return (
    <DndContext onDragStart={({active}) => setActiveId(active.id)}>
      {/* Draggable items */}
      <DragOverlay>
        {activeId ? <DragPreview id={activeId} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
```

### Pattern 5: Undo/Redo with useHistoryReducer
**What:** Wrap existing useReducer with useHistoryReducer
**When to use:** In useScheduleState hook to add history tracking
**Example:**
```jsx
// Source: https://github.com/jakub-zawislak/react-use-history-reducer
import { useHistoryReducer } from 'react-use-history-reducer';

export function useScheduleState() {
  const [state, dispatch, history] = useHistoryReducer(
    scheduleReducer,
    initialState,
    { max: 20 } // Limit to 20 operations per UNDO-03
  );

  const actions = {
    undo: useCallback(() => history.undo(), [history]),
    redo: useCallback(() => history.redo(), [history]),
    // ... existing actions
  };

  return {
    state,
    actions,
    canUndo: history.canUndo,
    canRedo: history.canRedo
  };
}
```

### Pattern 6: Optimistic UI Updates
**What:** Update state immediately on drop, before server confirmation
**When to use:** For all drag-drop operations to feel instant
**Example:**
```jsx
const handleDragEnd = (event) => {
  const { active, over } = event;
  if (!over) return;

  // Optimistic update - immediate UI change
  actions.assignRequest(active.data.current.request, over.data.current.fieldId, ...);

  // Server sync happens in background via auto-save
  // Undo available if user catches mistake
};
```

### Anti-Patterns to Avoid
- **Modifying reducer for undo/redo:** react-use-history-reducer wraps without requiring changes - don't add undo logic to scheduleReducer.js
- **Using HTML5 DnD API directly:** Unreliable on mobile, poor React integration, accessibility issues
- **Making entire EventCard draggable:** Use drag handles or specific grab areas to avoid interfering with click events
- **Putting DndContext too high:** Should only wrap components participating in drag-drop, not entire App
- **Forgetting DragOverlay mount rule:** Must stay mounted at all times for animations to work - conditionally render children, not the component itself

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Drag detection across input methods | Custom event handlers for mouse/touch/keyboard | dnd-kit sensors | Handles pointer events, touch gestures, keyboard navigation, and accessibility automatically. Edge cases include touch delays, pointer capture, event propagation, and focus management |
| Drag preview/ghost | CSS clone of dragged element | DragOverlay component | Manages z-index, positioning relative to viewport, drop animations, and cleanup. Easy to get wrong with scroll containers and transformed elements |
| Collision detection | Manual bounding box calculations | dnd-kit collision algorithms | Provides rectangle intersection, pointer within bounds, and closest center algorithms. Custom grids need special handling for sparse layouts |
| Undo/redo state management | Manual past/future arrays | react-use-history-reducer | Handles history limits, state deep cloning, undo/redo stack management, and checkpoint optimization. Memory leaks and stale closures are common in custom implementations |
| Accessibility for drag-drop | Custom ARIA attributes and keyboard handlers | dnd-kit built-in accessibility | Includes screen reader announcements, keyboard sensor with arrow key navigation, focus management, and WCAG-compliant ARIA roles |

**Key insight:** Drag-and-drop has far more edge cases than appear at first glance - mobile touch handling, keyboard navigation, screen readers, nested scrollable containers, transformed elements, and performance optimization. dnd-kit has solved these problems through years of iteration.

## Common Pitfalls

### Pitfall 1: Coordinate System Confusion
**What goes wrong:** Dragged items appear at wrong positions or jump unexpectedly when dropped in scrollable containers or CSS Grid layouts with transforms
**Why it happens:** dnd-kit uses viewport coordinates while CSS Grid uses local coordinates; scroll offsets and CSS transforms affect positioning
**How to avoid:** Use dnd-kit's transform values directly with CSS transforms, not by calculating absolute positions. Let CSS Grid handle final positioning after drop
**Warning signs:** Items "snap" to wrong locations on drop, ghost preview doesn't align with final position

### Pitfall 2: Overly Aggressive History Recording
**What goes wrong:** Every minor state update creates a history entry, filling the undo stack with duplicate or intermediate states
**Why it happens:** useHistoryReducer records every dispatch by default, including updates like save status changes
**How to avoid:** Use `useCheckpoints: true` configuration and explicitly mark drag-drop actions with `historyCheckpoint: true` in action objects. Don't record SAVE_START, SAVE_SUCCESS, etc.
**Warning signs:** Undo stack fills up quickly, undo/redo behaves unpredictably, memory usage grows

### Pitfall 3: Stale Event Data in Closures
**What goes wrong:** Drop handler uses outdated state or props when drag operation completes
**Why it happens:** Event handlers capture state/props at drag start but execute at drag end
**How to avoid:** Store necessary data in `active.data.current` and `over.data.current` objects during drag, not in closures. Use useCallback with proper dependencies
**Warning signs:** Dropped items have old field names, outdated request data, or missing properties

### Pitfall 4: Testing Drag-Drop Operations
**What goes wrong:** React Testing Library doesn't support drag-drop events natively; tests fail or require brittle workarounds
**Why it happens:** Testing Library doesn't simulate the complex event sequences dnd-kit expects
**How to avoid:** Test state logic separately from drag mechanics. Use direct action dispatches for unit tests. For integration tests, mock dnd-kit or test only the onDragEnd handler logic
**Warning signs:** Tests require fireEvent sequences, tests break when dnd-kit updates, excessive mocking

### Pitfall 5: Mobile Touch Delay Issues
**What goes wrong:** Drag doesn't start on mobile, or conflicts with scroll gestures
**Why it happens:** Touch sensors need activation constraints to distinguish taps from drags
**How to avoid:** Configure TouchSensor with `activationConstraint: { delay: 250, tolerance: 5 }` to require a 250ms press with <5px movement
**Warning signs:** Users report drag doesn't work on phones, scrolling accidentally triggers drag

### Pitfall 6: Accessibility Forgotten
**What goes wrong:** Keyboard users can't drag items, screen readers don't announce drag operations
**Why it happens:** Developers test only with mouse/touch, forgetting keyboard and screen reader users
**How to avoid:** Ensure draggable elements have `tabindex="0"`, test keyboard navigation (Tab to focus, Spacebar to grab, Arrow keys to move, Spacebar to drop). Keep dnd-kit's default accessibility features
**Warning signs:** Can't tab to draggable items, no screen reader announcements, keyboard shortcuts don't work

## Code Examples

Verified patterns from official sources:

### Detecting Drop on Calendar vs Sidebar
```jsx
// Source: https://docs.dndkit.com
function handleDragEnd(event) {
  const { active, over } = event;

  if (!over) {
    // Dropped outside any droppable area - do nothing
    return;
  }

  const draggedItem = active.data.current;
  const dropTarget = over.data.current;

  if (dropTarget.type === 'calendar-slot') {
    // Assign request to calendar
    actions.assignRequest(
      draggedItem.request,
      dropTarget.fieldId,
      dropTarget.fieldName,
      dropTarget.day,
      dropTarget.startTime,
      dropTarget.endTime,
      dropTarget.duration
    );
  } else if (dropTarget.type === 'sidebar-unassign') {
    // Unassign - move back to sidebar
    actions.unassignRequest(draggedItem.assignmentId);
  }
}
```

### Validating Drop Locations
```jsx
// Source: Custom pattern based on dnd-kit docs
function isValidDrop(draggedItem, dropTarget) {
  // Can't drop on self
  if (draggedItem.assignmentId === dropTarget.occupiedBy) {
    return false;
  }

  // Check time slot is available
  if (dropTarget.type === 'calendar-slot' && dropTarget.occupied) {
    return false;
  }

  // Validate field compatibility (if needed)
  if (draggedItem.request.fieldRequirements) {
    // Custom validation logic
  }

  return true;
}
```

### Conditional Collision Detection for Grid
```jsx
// Source: https://docs.dndkit.com/api-documentation/context-provider/collision-detection-algorithms
import { pointerWithin, rectIntersection } from '@dnd-kit/core';

function customCollisionDetection(args) {
  // Use pointer-within for precise calendar slot detection
  const pointerCollisions = pointerWithin(args);

  if (pointerCollisions.length > 0) {
    return pointerCollisions;
  }

  // Fallback to rectangle intersection for sidebar
  return rectIntersection(args);
}

<DndContext collisionDetection={customCollisionDetection}>
```

### Keyboard Shortcuts for Undo/Redo
```jsx
// Source: Common React pattern
useEffect(() => {
  const handleKeyDown = (event) => {
    // Ctrl+Z or Cmd+Z for undo
    if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
      if (canUndo) {
        event.preventDefault();
        actions.undo();
      }
    }

    // Ctrl+Y or Cmd+Shift+Z for redo
    if ((event.ctrlKey || event.metaKey) && (event.key === 'y' || (event.shiftKey && event.key === 'z'))) {
      if (canRedo) {
        event.preventDefault();
        actions.redo();
      }
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, [canUndo, canRedo, actions]);
```

### Styling Drop Target Feedback
```css
/* Source: Common dnd-kit pattern */
.time-slot {
  transition: background-color 200ms ease;
}

.time-slot.drag-over {
  background-color: var(--color-hover-bg);
  border: 2px dashed var(--color-primary);
}

.time-slot.occupied {
  pointer-events: none; /* Can't drop here */
  opacity: 0.6;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| React DnD | dnd-kit | ~2020-2021 | Lighter bundle, better React integration, no HTML5 API dependency |
| HTML5 Drag and Drop API | Pointer events + state | 2024-2025 | Better mobile support, consistent cross-browser behavior |
| Redux for undo/redo | useReducer with history wrapper | 2023-2024 | Less boilerplate, works with existing reducers, no Redux dependency |
| Manual keyboard handlers | dnd-kit KeyboardSensor | Built-in | Accessibility by default, WCAG compliant |
| react-beautiful-dnd | dnd-kit or Pragmatic DnD | 2023 (deprecated) | react-beautiful-dnd no longer maintained, community moved to alternatives |

**Deprecated/outdated:**
- **react-beautiful-dnd**: Atlassian deprecated it in favor of Pragmatic Drag and Drop (Feb 2023). Many projects migrated to dnd-kit instead
- **redux-undo**: Still works but overkill if not already using Redux. Modern approach uses useReducer wrappers
- **Manual `onDragStart`/`onDragEnd` handlers**: HTML5 DnD API is unreliable. Modern libraries use pointer/touch events

## Open Questions

1. **Should time slot cells be individually droppable, or should we detect drops at the grid level?**
   - What we know: Individual cells are more precise but create many droppable instances (28 time slots × 4 fields = 112 droppables per day × 7 days = 784 droppables)
   - What's unclear: Performance impact of 784 droppable instances vs complexity of grid-level collision detection
   - Recommendation: Start with individual cells for simplicity. dnd-kit is optimized for many droppables. Profile if performance issues arise.

2. **Should undo/redo persist across browser sessions?**
   - What we know: react-use-history-reducer supports persistence via `currentHistoryState` return value
   - What's unclear: Whether users expect undo history to persist after logout/login
   - Recommendation: Start without persistence (simpler). Add if users request it. Phase 4 requirements don't mandate persistence.

3. **How should we handle dragging an already-assigned event to a new time slot?**
   - What we know: EventCards need useDraggable hook, time slots need useDroppable. Could treat as "reschedule" action
   - What's unclear: Whether this should create a new history entry or chain with the original assignment
   - Recommendation: Treat as a separate action (UPDATE_ASSIGNMENT). Each drag-drop creates one undo checkpoint, regardless of source.

4. **Should we show all droppable areas visually, or only when dragging?**
   - What we know: Showing drop zones on drag improves discoverability. Always showing them might clutter UI
   - What's unclear: User preference and discoverability tradeoff
   - Recommendation: Show drop zone highlights only during active drag (`isOver` and global drag state). Matches common calendar UX patterns.

## Sources

### Primary (HIGH confidence)
- [dnd-kit Official Documentation](https://docs.dndkit.com) - Core concepts, API documentation, accessibility guide
- [dnd-kit GitHub Repository](https://github.com/clauderic/dnd-kit) - Source code, issue discussions
- [@dnd-kit/core npm package](https://www.npmjs.com/package/@dnd-kit/core) - Version 6.3.1, installation instructions
- [react-use-history-reducer GitHub](https://github.com/jakub-zawislak/react-use-history-reducer) - API documentation, usage patterns
- [React useReducer Documentation](https://react.dev/reference/react/useReducer) - Official React docs

### Secondary (MEDIUM confidence)
- [Top 5 Drag-and-Drop Libraries for React in 2026 | Puck](https://puckeditor.com/blog/top-5-drag-and-drop-libraries-for-react) - Ecosystem comparison, library tradeoffs
- [How I Built Drag and Drop in React Without Libraries (Using Pointer Events) | Medium](https://medium.com/@aswathyraj/how-i-built-drag-and-drop-in-react-without-libraries-using-pointer-events-a0f96843edb7) - Alternative approach context
- [Testing dndkit using React Testing Library · Issue #261](https://github.com/clauderic/dnd-kit/issues/261) - Testing challenges and solutions
- [React Query with DnD Kit: Optimistic Updates Discussion](https://github.com/clauderic/dnd-kit/discussions/1522) - Optimistic UI patterns
- [Redux: Implementing Undo History](https://redux.js.org/usage/implementing-undo-history) - Undo/redo architectural patterns

### Tertiary (LOW confidence)
- Various GitHub discussions and Medium articles on specific implementation details - useful for identifying pitfalls but not authoritative

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - dnd-kit and react-use-history-reducer are well-documented, stable, and widely used in 2026
- Architecture: HIGH - Patterns verified against official documentation and community examples
- Pitfalls: MEDIUM-HIGH - Derived from GitHub issues, discussions, and documented gotchas, but some are experiential

**Research date:** 2026-02-10
**Valid until:** ~2026-03-10 (30 days - dnd-kit is stable, no major breaking changes expected)

**Key assumptions:**
- React 19.2.0 compatibility (confirmed - dnd-kit supports React 16.8+)
- Existing useReducer architecture can be wrapped without breaking changes (confirmed by react-use-history-reducer design)
- CSS Grid positioning works with dnd-kit transforms (confirmed - dnd-kit uses CSS transforms)
- Auto-save handles persistence (confirmed - Phase 2 already implements this)

**Research limitations:**
- Did not implement proof-of-concept - patterns are from documentation and community examples
- Testing patterns are limited - dnd-kit testing is a known challenge area
- Performance profiling not conducted - recommendations based on documentation claims (10kb core, optimized for many droppables)
