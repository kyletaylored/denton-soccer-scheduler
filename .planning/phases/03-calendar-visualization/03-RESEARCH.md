# Phase 3: Calendar Visualization - Research

**Researched:** 2026-02-10
**Domain:** React calendar UI, resource scheduling, time-slot grids, event management
**Confidence:** HIGH

## Summary

Phase 3 requires building a visual calendar that displays time slots (3pm-10pm) on the Y-axis and soccer fields as resource columns on the X-axis, with the ability to view, edit, and delete scheduled events. The core challenges are: (1) choosing between a library (react-big-calendar, FullCalendar, DayPilot Lite) vs custom CSS Grid implementation, (2) efficiently rendering weekly views with resource columns, (3) implementing accessible modal/panel interactions for event details, (4) managing calendar state updates that integrate with existing auto-save, and (5) color-coding events by division for visual identification.

The React calendar ecosystem is mature with several excellent options. **react-big-calendar** (MIT licensed, 8,500+ GitHub stars, 500K+ weekly downloads) is the most popular open-source option for React-first applications, with built-in resource view support and Google Calendar-like UI. **FullCalendar** offers the most features but requires a $480/developer Premium license for resource timeline views. **DayPilot Lite** (Apache 2.0) is a lightweight open-source alternative with resource scheduling support. For this project's specific needs (weekly view, 7-hour time range, 3-8 field columns), a **custom CSS Grid solution** may be simpler and more maintainable than integrating a heavy library.

The recommended approach: evaluate react-big-calendar first for rapid prototyping, but strongly consider a custom CSS Grid implementation using time slots as grid rows and fields as columns. Custom implementations avoid library bloat, provide complete control over styling/interactions, and align perfectly with the simple weekly resource view requirements. Use CSS custom properties for division color-coding, React Portals for accessible modals, and date-fns (not moment.js) for date calculations.

**Primary recommendation:** Build custom CSS Grid calendar for maximum control and simplicity, OR use react-big-calendar if library features justify the complexity. Use date-fns for date manipulation, React Portals with native `<dialog>` element for accessible event modals, CSS custom properties for division color theming, and integrate with existing useReducer state management pattern.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19.2.0 | Already in use | React 19 provides modern hooks, Portals, and performance |
| date-fns | 4.x | Date/time calculations | Modular (200+ functions), tree-shakeable, 6M+ weekly downloads, no timezone complexity for local scheduling |
| CSS Grid | Native | Calendar grid layout | Native browser support, perfect for 2D time-slot/resource layout, no library needed |
| React Portals | Built-in | Modal rendering | Renders modal outside parent DOM for z-index/stacking control |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| react-big-calendar | 1.19.4 | Full calendar component (optional) | If preferring library over custom; MIT licensed, resource views built-in |
| @daypilot/daypilot-lite-react | 2026.x | Lightweight scheduler (optional) | Apache 2.0 licensed open-source alternative to react-big-calendar |
| date-fns-tz | 4.x | Timezone handling | Only if multi-timezone support needed (not required for local scheduling) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom CSS Grid | react-big-calendar | react-big-calendar provides drag-drop, complex views, localization out-of-box but adds ~150KB bundle size and library learning curve. Custom grid gives complete control for simple weekly resource view. |
| Custom CSS Grid | FullCalendar Premium | FullCalendar most feature-rich but requires $480/developer license for resource timeline. Premium features (recurring events, advanced views) not needed for Phase 3. |
| Custom CSS Grid | DayPilot Lite | DayPilot Lite is Apache 2.0 licensed and lighter than react-big-calendar, but less popular (documentation/community smaller). |
| date-fns | Day.js | Day.js is smallest (2KB) with Moment-like API, but date-fns has better TypeScript support, more functions (200+ vs 60+), and functional programming style. Use Day.js only if bundle size critical. |
| date-fns | Luxon | Luxon excellent for complex timezone/i18n needs but 67KB vs date-fns tree-shakeable modules. Overkill for local scheduling. |
| React Portal + dialog | react-modal | react-modal (300K+ weekly downloads) popular but native HTML `<dialog>` element now widely supported (2022+) with built-in accessibility, backdrop, and focus management. Prefer native when possible. |

**Installation:**
```bash
# If using react-big-calendar approach
npm install react-big-calendar date-fns

# If using custom CSS Grid approach (recommended)
npm install date-fns
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── components/
│   ├── Calendar/
│   │   ├── CalendarGrid.jsx       # Main calendar grid component
│   │   ├── CalendarHeader.jsx     # Week navigation header
│   │   ├── TimeSlot.jsx            # Individual time slot cell
│   │   ├── EventCard.jsx           # Event display within cell
│   │   └── WeekNavigator.jsx      # Previous/Next week controls
│   ├── EventDetailsModal.jsx      # Modal for viewing/editing events
│   ├── RequestSidebar.jsx         # Already exists from Phase 2
│   └── SaveStatusBar.jsx          # Already exists from Phase 2
├── hooks/
│   ├── useCalendarState.js        # Calendar-specific state (current week, selected event)
│   ├── useScheduleState.js        # Already exists from Phase 2
│   ├── useAutoSave.js             # Already exists from Phase 2
│   └── useWeekNavigation.js       # Week navigation logic with date-fns
├── reducers/
│   └── scheduleReducer.js         # Extend with UPDATE_EVENT, DELETE_EVENT actions
├── utils/
│   ├── dateHelpers.js             # date-fns wrappers: getCurrentWeek, getWeekDays, etc.
│   ├── calendarHelpers.js         # Event positioning, overlap detection
│   └── colorScheme.js             # Division color mapping
└── styles/
    ├── calendar.css               # Calendar grid styles
    └── colors.css                 # CSS custom properties for division colors
```

### Pattern 1: CSS Grid Calendar Layout

**What:** Two-dimensional grid with time slots as rows (3pm-10pm = 7 hours × 2 slots/hour = 14 rows) and fields as columns (3-8 columns).

**When to use:** When calendar requirements are straightforward (single week view, fixed time range, resource columns) and library features (recurring events, complex views, drag-drop) are not needed yet.

**Example:**
```css
/* CSS Grid calendar - time slots on Y-axis, fields on X-axis */
.calendar-grid {
  display: grid;
  grid-template-columns: 80px repeat(var(--field-count), 1fr); /* Time labels + field columns */
  grid-template-rows: 60px repeat(14, 60px); /* Header + 30-min slots from 3pm-10pm */
  gap: 1px;
  background-color: #e0e0e0; /* Grid lines */
  overflow-x: auto; /* Horizontal scroll for many fields */
}

.time-label {
  grid-column: 1;
  padding: 8px;
  background: #f5f5f5;
  border-right: 2px solid #ccc;
}

.field-header {
  grid-row: 1;
  padding: 12px;
  font-weight: bold;
  background: #1976d2;
  color: white;
}

.time-slot {
  background: white;
  border: 1px solid #e0e0e0;
  position: relative; /* For absolute positioned events */
  min-height: 60px;
}

.event-card {
  position: absolute;
  inset: 2px;
  padding: 4px;
  border-radius: 4px;
  background: var(--division-color);
  cursor: pointer;
  overflow: hidden;
}
```

**Key insight:** CSS Grid's `grid-template-rows` and `grid-template-columns` map perfectly to calendar structure. Use CSS custom properties (`--field-count`, `--division-color`) for dynamic values.

### Pattern 2: Event Positioning in Time Slots

**What:** Calculate grid position based on event start time and duration. Events span multiple rows if duration > 30 minutes.

**When to use:** When rendering events within calendar grid cells.

**Example:**
```javascript
// utils/calendarHelpers.js
import { differenceInMinutes, parseISO } from 'date-fns';

const CALENDAR_START_HOUR = 15; // 3pm
const SLOT_DURATION_MINUTES = 30;

/**
 * Calculate grid row for event based on start time
 * Row 1 is header, Row 2 is 3:00pm, Row 3 is 3:30pm, etc.
 */
export function getEventGridRow(eventStartTime) {
  const startHour = eventStartTime.getHours();
  const startMinute = eventStartTime.getMinutes();

  const minutesFromCalendarStart =
    (startHour - CALENDAR_START_HOUR) * 60 + startMinute;

  const row = Math.floor(minutesFromCalendarStart / SLOT_DURATION_MINUTES) + 2;
  return row;
}

/**
 * Calculate how many rows event spans
 */
export function getEventRowSpan(durationMinutes) {
  return Math.ceil(durationMinutes / SLOT_DURATION_MINUTES);
}

/**
 * Get field column index (1-indexed, 0 is time labels)
 */
export function getFieldColumn(fieldId, fields) {
  return fields.findIndex(f => f.id === fieldId) + 2; // +2: skip time label column, 1-indexed
}

/**
 * Position event in grid
 */
export function getEventGridPosition(event, fields) {
  const startTime = parseISO(event.startTime);
  const gridRow = getEventGridRow(startTime);
  const gridColumn = getFieldColumn(event.fieldId, fields);
  const rowSpan = getEventRowSpan(event.durationMinutes);

  return {
    gridRow: `${gridRow} / span ${rowSpan}`,
    gridColumn: gridColumn,
  };
}
```

### Pattern 3: Week Navigation with date-fns

**What:** Navigate between weeks while maintaining current week state. Use date-fns for ISO week calculations.

**When to use:** Calendar header navigation (Previous Week / Next Week buttons).

**Example:**
```javascript
// hooks/useWeekNavigation.js
import { useState } from 'react';
import {
  startOfWeek,
  endOfWeek,
  addWeeks,
  subWeeks,
  format,
  eachDayOfInterval
} from 'date-fns';

export function useWeekNavigation() {
  const [currentWeekStart, setCurrentWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 0 }) // Sunday
  );

  const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 0 });

  const weekDays = eachDayOfInterval({
    start: currentWeekStart,
    end: weekEnd
  });

  const goToPreviousWeek = () => {
    setCurrentWeekStart(prev => subWeeks(prev, 1));
  };

  const goToNextWeek = () => {
    setCurrentWeekStart(prev => addWeeks(prev, 1));
  };

  const goToCurrentWeek = () => {
    setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }));
  };

  const weekLabel = `${format(currentWeekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`;

  return {
    currentWeekStart,
    weekEnd,
    weekDays,
    weekLabel,
    goToPreviousWeek,
    goToNextWeek,
    goToCurrentWeek,
  };
}
```

### Pattern 4: Accessible Event Modal with React Portal

**What:** Render modal outside main DOM tree using Portal, trap focus, restore focus on close, follow ARIA practices.

**When to use:** Event details view/edit/delete functionality.

**Example:**
```javascript
// components/EventDetailsModal.jsx
import { createPortal } from 'react-dom';
import { useEffect, useRef } from 'react';

export function EventDetailsModal({ event, onClose, onSave, onDelete }) {
  const dialogRef = useRef(null);
  const returnFocusRef = useRef(document.activeElement);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // Use native dialog element for accessibility
    dialog.showModal();

    // Return focus on close
    return () => {
      dialog.close();
      returnFocusRef.current?.focus();
    };
  }, []);

  const handleClose = () => {
    dialogRef.current?.close();
    onClose();
  };

  // Render modal in portal at document.body level
  return createPortal(
    <dialog
      ref={dialogRef}
      className="event-modal"
      aria-labelledby="event-title"
      onClose={handleClose}
    >
      <div className="modal-header">
        <h2 id="event-title">{event.teamName}</h2>
        <button
          onClick={handleClose}
          aria-label="Close dialog"
        >
          ×
        </button>
      </div>

      <div className="modal-body">
        <p><strong>Division:</strong> {event.division}</p>
        <p><strong>Field:</strong> {event.field}</p>
        <p><strong>Time:</strong> {event.time}</p>
        <p><strong>Duration:</strong> {event.duration} minutes</p>
        {event.notes && <p><strong>Notes:</strong> {event.notes}</p>}
      </div>

      <div className="modal-actions">
        <button onClick={() => onSave(event)}>Save Changes</button>
        <button onClick={() => onDelete(event.id)}>Delete Event</button>
        <button onClick={handleClose}>Cancel</button>
      </div>
    </dialog>,
    document.body
  );
}
```

**Key insight:** Native HTML `<dialog>` element (supported since 2022) provides built-in modal semantics, backdrop, ESC key handling, and focus trapping. Use React Portal to render at document.body level to avoid z-index issues.

### Pattern 5: Division Color Coding with CSS Custom Properties

**What:** Define division colors as CSS variables, apply dynamically to event cards for visual identification.

**When to use:** Color-coding events by division (CAL-05).

**Example:**
```css
/* styles/colors.css - CSS custom properties for divisions */
:root {
  --color-u8: #4CAF50;     /* Green */
  --color-u10: #2196F3;    /* Blue */
  --color-u12: #FF9800;    /* Orange */
  --color-u14: #9C27B0;    /* Purple */
  --color-u16: #F44336;    /* Red */
  --color-u19: #00BCD4;    /* Cyan */

  /* Add opacity variants for hover states */
  --color-u8-light: #4CAF5020;
  --color-u10-light: #2196F320;
  /* ... etc */
}

.event-card {
  background-color: var(--division-color);
  border-left: 4px solid var(--division-color-dark);
}

.event-card:hover {
  background-color: var(--division-color-light);
}
```

```javascript
// utils/colorScheme.js
const DIVISION_COLORS = {
  'U8': { base: 'var(--color-u8)', light: 'var(--color-u8-light)' },
  'U10': { base: 'var(--color-u10)', light: 'var(--color-u10-light)' },
  'U12': { base: 'var(--color-u12)', light: 'var(--color-u12-light)' },
  'U14': { base: 'var(--color-u14)', light: 'var(--color-u14-light)' },
  'U16': { base: 'var(--color-u16)', light: 'var(--color-u16-light)' },
  'U19': { base: 'var(--color-u19)', light: 'var(--color-u19-light)' },
};

export function getDivisionColor(division) {
  return DIVISION_COLORS[division] || { base: '#9E9E9E', light: '#9E9E9E20' };
}

// Apply inline styles for dynamic colors
export function getEventCardStyle(event) {
  const colors = getDivisionColor(event.division);
  return {
    '--division-color': colors.base,
    '--division-color-light': colors.light,
  };
}
```

### Pattern 6: Integrating with Existing State Management

**What:** Extend existing `scheduleReducer` from Phase 2 to handle event updates and deletions. Keep calendar-specific UI state (selected event, current week) separate.

**When to use:** When adding calendar functionality to existing application with Phase 2 state management.

**Example:**
```javascript
// reducers/scheduleReducer.js - Add new actions
function scheduleReducer(state, action) {
  switch (action.type) {
    // ... existing actions from Phase 2

    case 'UPDATE_EVENT': {
      const { eventId, updates } = action.payload;
      return {
        ...state,
        assignments: state.assignments.map(assignment =>
          assignment.id === eventId
            ? { ...assignment, ...updates }
            : assignment
        ),
        isDirty: true,
      };
    }

    case 'DELETE_EVENT': {
      const { eventId } = action.payload;
      return {
        ...state,
        assignments: state.assignments.filter(a => a.id !== eventId),
        isDirty: true,
      };
    }

    default:
      return state;
  }
}

// hooks/useCalendarState.js - Separate calendar UI state
import { useState } from 'react';
import { startOfWeek } from 'date-fns';

export function useCalendarState() {
  const [currentWeek, setCurrentWeek] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 0 })
  );
  const [selectedEventId, setSelectedEventId] = useState(null);

  return {
    currentWeek,
    setCurrentWeek,
    selectedEventId,
    setSelectedEventId,
  };
}
```

**Key insight:** Keep schedule data state (assignments, requests) in useReducer/scheduleReducer for auto-save integration. Keep transient UI state (current week, selected event) in separate useState/useCalendarState to avoid unnecessary re-renders and auto-save triggers.

### Anti-Patterns to Avoid

- **Mixing schedule state with calendar UI state:** Don't put currentWeek or selectedEvent in scheduleReducer—these are UI-only state that shouldn't trigger auto-save
- **Inline event styling without CSS variables:** Avoid `style={{ backgroundColor: getColor(division) }}` on every render—use CSS custom properties for better performance
- **Re-calculating event positions on every render:** Memoize event positioning calculations with useMemo when event list doesn't change
- **Direct DOM manipulation:** Don't use refs to manipulate calendar grid—use declarative React rendering with grid positioning
- **Parsing dates in render:** Parse ISO date strings once in useMemo, not on every render—date parsing is expensive

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date arithmetic | Custom date math (adding months, week calculations) | date-fns functions (addWeeks, startOfWeek, etc.) | Edge cases: DST transitions, leap years, month boundaries. date-fns handles all correctly. |
| Modal focus trapping | Custom keyboard event handlers | Native `<dialog>` element + React Portal | Focus trap logic is complex (handling Tab, Shift+Tab, ESC). Native dialog has built-in support. |
| Timezone conversions | Manual UTC offset calculations | date-fns-tz OR keep everything local | DST transitions break manual calculations. For local scheduling, use user's browser timezone (default). |
| Event overlap detection | Custom collision algorithms | Existing algorithms or CSS grid overlap | Off-by-one errors, edge cases (midnight crossing, multi-day events). Use proven algorithms. |
| Color contrast checking | Manual WCAG calculations | Browser DevTools or wcag-contrast library | WCAG AA/AAA compliance requires precise calculations. Test with tools. |
| Accessible ARIA labels | Manual aria-* attributes everywhere | React-aria hooks (if needed) OR semantic HTML | ARIA authoring practices have many rules. Semantic HTML (`<dialog>`, `<button>`) provides much for free. |

**Key insight:** Calendar domain has many edge cases (time zones, DST, date boundaries, accessibility). Use battle-tested libraries for complex domains. However, for THIS project's simple requirements (local scheduling, single week view, no recurring events), custom CSS Grid implementation is simpler than learning a complex calendar library.

## Common Pitfalls

### Pitfall 1: Time Zone and DST Handling

**What goes wrong:** Events display at wrong times during daylight saving transitions, or show on wrong day when parsed.

**Why it happens:** JavaScript Date objects use local timezone. ISO 8601 strings like "2026-03-08T14:00:00" are parsed as local time, but "2026-03-08T14:00:00Z" (with Z) is UTC. During DST transitions, local time "springs forward" or "falls back" causing offset changes.

**How to avoid:**
- For local-only scheduling (this project), use ISO strings WITHOUT timezone (e.g., "2026-03-08T14:00:00")
- Parse dates consistently: `parseISO(dateString)` from date-fns treats as local
- Store times as ISO strings in data, parse to Date objects only for display/calculations
- Test calendar display during DST transition dates (March 8, 2026 and November 1, 2026 in US)

**Warning signs:**
- Events appear 1 hour off after DST change
- Events display on wrong day when viewed in different timezone
- getTimezoneOffset() showing different values for summer vs winter dates

### Pitfall 2: Performance with Many Events

**What goes wrong:** Calendar becomes sluggish with hundreds of events, especially when filtering/searching or changing weeks.

**Why it happens:** Re-rendering every event card on state change, re-calculating positions on every render, unnecessary re-parsing of date strings.

**How to avoid:**
- Memoize event list filtering: `useMemo(() => events.filter(...), [events, weekStart])`
- Memoize event position calculations: `useMemo(() => getEventGridPosition(event), [event])`
- Use React.memo() for EventCard component to prevent re-renders when props unchanged
- If >200 events in view, consider virtual scrolling (react-window) for time slots
- Keep event data normalized—don't duplicate field/division objects in every event

**Warning signs:**
- Noticeable lag when clicking between weeks
- Janky scrolling performance
- React DevTools Profiler shows EventCard rendering hundreds of times
- Console shows "too many re-renders" warnings

### Pitfall 3: Focus Management in Modals

**What goes wrong:** After closing modal, focus disappears or returns to wrong element. Keyboard users can't navigate modal. Focus escapes modal to background.

**Why it happens:** React re-rendering removes modal from DOM before focus restored. Tab key moves focus outside modal to background elements.

**How to avoid:**
- Save reference to element that opened modal: `const returnFocusRef = useRef(document.activeElement)`
- Restore focus in cleanup: `useEffect(() => () => returnFocusRef.current?.focus(), [])`
- Use native `<dialog>` element—has built-in focus trap
- Test with keyboard only: can you Tab through modal? Does ESC close it? Does focus return correctly?

**Warning signs:**
- Focus disappears after closing modal
- Tab key moves focus behind modal
- Screen readers don't announce modal content
- Can't close modal with ESC key

### Pitfall 4: CSS Grid Browser Compatibility

**What goes wrong:** Calendar layout breaks in older browsers, grid items misaligned.

**Why it happens:** CSS Grid has excellent modern support (95%+ browsers) but older browsers need fallbacks.

**How to avoid:**
- CSS Grid widely supported since 2017, safe for modern browsers
- Check caniuse.com for target browser versions
- Provide fallback layout with flexbox if supporting IE11 (unlikely in 2026)
- Use feature detection: `@supports (display: grid) { ... }`

**Warning signs:**
- Grid collapses to single column in older browsers
- Time slots not aligned with field columns
- Events appear in wrong grid cells

### Pitfall 5: Event Overlap and Collision

**What goes wrong:** Multiple events in same time slot overlap and become unreadable. No visual indication of scheduling conflicts.

**Why it happens:** Events positioned absolutely within grid cells without overlap detection.

**How to avoid:**
- For Phase 3: simple approach—allow overlaps but make events clickable and show warning badge
- Calculate overlap: check if event time ranges intersect with other events in same field
- Visual indicators: show "2 events" badge, narrow events side-by-side, or use different opacity
- Validation: check for conflicts in scheduleReducer UPDATE_EVENT/CREATE_EVENT actions
- Phase 4 will handle conflicts with drag-drop validation

**Warning signs:**
- Events completely overlap and only top event visible
- No indication that two teams scheduled same time/field
- Users don't notice double-booking until printing schedule

### Pitfall 6: State Updates Not Triggering Auto-Save

**What goes wrong:** User edits event in modal, changes saved locally but not persisted to backend.

**Why it happens:** Event updates modify state but isDirty flag not set, or auto-save debounce skipped.

**How to avoid:**
- Ensure UPDATE_EVENT and DELETE_EVENT actions set `isDirty: true` in reducer
- Event modal should call dispatch(updateEvent(...)) which triggers auto-save via useAutoSave hook
- Test: edit event, wait 5 seconds (debounce delay), check network tab for save request
- Show save status in UI (SaveStatusBar already exists from Phase 2)

**Warning signs:**
- Changes lost when refreshing page
- SaveStatusBar shows "Saved" immediately without delay
- No network request after editing event

### Pitfall 7: Color Coding Without Accessibility

**What goes wrong:** Division color-coding is only visual—screen reader users and colorblind users can't distinguish divisions.

**Why it happens:** Relying solely on color to convey information violates WCAG 2.2 AA (Guideline 1.4.1: Use of Color).

**How to avoid:**
- Include division text in event card: "U12 - Team Name"
- Use patterns/textures in addition to color (e.g., stripes for U8, dots for U10)
- Ensure color contrast ratios meet WCAG AA: 4.5:1 for text, 3:1 for UI components
- Add aria-label with full event details: `aria-label="U12 Eagles, Field 3, 5:00-6:00pm"`
- Provide legend/key showing division colors with text labels

**Warning signs:**
- Can't distinguish divisions in grayscale/colorblind simulation
- Screen readers don't announce division information
- Color contrast checker fails WCAG AA

## Code Examples

Verified patterns from research:

### Building Calendar Grid with CSS Grid

```css
/* Two-dimensional grid: time slots × field resources */
.calendar-grid {
  display: grid;
  grid-template-columns: 80px repeat(var(--field-count), minmax(150px, 1fr));
  grid-template-rows: 60px repeat(14, 60px); /* 14 slots = 7 hours × 2 slots/hour */
  gap: 1px;
  background-color: #e0e0e0;
  overflow-x: auto;
}

/* Time labels column */
.time-label {
  grid-column: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 12px;
  background: #f5f5f5;
  border-right: 2px solid #ccc;
  font-size: 14px;
  color: #666;
}

/* Field header row */
.field-header {
  grid-row: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  font-weight: 600;
  background: #1976d2;
  color: white;
  text-align: center;
}

/* Empty top-left corner cell */
.corner-cell {
  grid-column: 1;
  grid-row: 1;
  background: #f5f5f5;
  border-right: 2px solid #ccc;
  border-bottom: 2px solid #ccc;
}

/* Time slot cells */
.time-slot {
  position: relative;
  background: white;
  min-height: 60px;
  border: 1px solid #e0e0e0;
}

/* Event cards within slots */
.event-card {
  position: absolute;
  inset: 2px;
  padding: 6px;
  border-radius: 4px;
  border-left: 4px solid;
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.event-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.15);
}
```

### Calculating Event Grid Position

```javascript
// utils/calendarHelpers.js
import { parseISO, differenceInMinutes } from 'date-fns';

const CALENDAR_START_HOUR = 15; // 3pm
const CALENDAR_END_HOUR = 22; // 10pm
const SLOT_DURATION_MINUTES = 30;

/**
 * Get grid row for event start time
 * @param {Date} startTime - Event start time
 * @returns {number} Grid row (1-indexed, row 1 is header)
 */
export function getEventGridRow(startTime) {
  const hour = startTime.getHours();
  const minute = startTime.getMinutes();

  // Calculate minutes from calendar start (3pm)
  const minutesFromStart = (hour - CALENDAR_START_HOUR) * 60 + minute;

  // Calculate row (add 2: 1 for header, 1 for 1-indexed grid)
  const row = Math.floor(minutesFromStart / SLOT_DURATION_MINUTES) + 2;

  return row;
}

/**
 * Get number of rows event spans
 * @param {number} durationMinutes - Event duration in minutes
 * @returns {number} Number of rows to span
 */
export function getEventRowSpan(durationMinutes) {
  return Math.ceil(durationMinutes / SLOT_DURATION_MINUTES);
}

/**
 * Get grid column for field
 * @param {string} fieldId - Field ID
 * @param {Array} fields - Array of field objects
 * @returns {number} Grid column (2-indexed, column 1 is time labels)
 */
export function getFieldColumn(fieldId, fields) {
  const fieldIndex = fields.findIndex(f => f.id === fieldId);
  return fieldIndex + 2; // +2: skip time label column
}

/**
 * Check if event time is within calendar bounds
 * @param {Date} startTime - Event start time
 * @param {number} durationMinutes - Event duration
 * @returns {boolean} True if event fits in calendar
 */
export function isEventInCalendarBounds(startTime, durationMinutes) {
  const hour = startTime.getHours();
  const minute = startTime.getMinutes();
  const endMinutes = (hour * 60 + minute) + durationMinutes;
  const endHour = Math.floor(endMinutes / 60);

  return hour >= CALENDAR_START_HOUR && endHour <= CALENDAR_END_HOUR;
}

/**
 * Get CSS grid position for event
 * @param {Object} event - Event object with startTime, durationMinutes, fieldId
 * @param {Array} fields - Array of field objects
 * @returns {Object} CSS style object with gridRow and gridColumn
 */
export function getEventGridStyle(event, fields) {
  const startTime = typeof event.startTime === 'string'
    ? parseISO(event.startTime)
    : event.startTime;

  const row = getEventGridRow(startTime);
  const rowSpan = getEventRowSpan(event.durationMinutes);
  const column = getFieldColumn(event.fieldId, fields);

  return {
    gridRow: `${row} / span ${rowSpan}`,
    gridColumn: column,
  };
}
```

### Week Navigation with date-fns

```javascript
// hooks/useWeekNavigation.js
import { useState, useMemo } from 'react';
import {
  startOfWeek,
  endOfWeek,
  addWeeks,
  subWeeks,
  format,
  eachDayOfInterval,
  isThisWeek,
} from 'date-fns';

export function useWeekNavigation(weekStartsOn = 0) {
  const [currentWeekStart, setCurrentWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn })
  );

  const weekData = useMemo(() => {
    const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn });
    const weekDays = eachDayOfInterval({ start: currentWeekStart, end: weekEnd });
    const isCurrentWeek = isThisWeek(currentWeekStart, { weekStartsOn });
    const weekLabel = `${format(currentWeekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`;

    return { weekEnd, weekDays, isCurrentWeek, weekLabel };
  }, [currentWeekStart, weekStartsOn]);

  const goToPreviousWeek = () => {
    setCurrentWeekStart(prev => subWeeks(prev, 1));
  };

  const goToNextWeek = () => {
    setCurrentWeekStart(prev => addWeeks(prev, 1));
  };

  const goToToday = () => {
    setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn }));
  };

  return {
    currentWeekStart,
    ...weekData,
    goToPreviousWeek,
    goToNextWeek,
    goToToday,
  };
}
```

### Accessible Modal with Native Dialog

```javascript
// components/EventDetailsModal.jsx
import { createPortal } from 'react-dom';
import { useEffect, useRef } from 'react';
import { format, parseISO } from 'date-fns';

export function EventDetailsModal({
  event,
  onClose,
  onUpdate,
  onDelete,
  isOpen
}) {
  const dialogRef = useRef(null);
  const previousActiveElementRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      // Save current focus to return later
      previousActiveElementRef.current = document.activeElement;

      // Show modal dialog with native focus trap
      dialog.showModal();
    } else {
      dialog.close();
    }

    return () => {
      // Restore focus on unmount
      previousActiveElementRef.current?.focus();
    };
  }, [isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const updates = Object.fromEntries(formData);
    onUpdate(event.id, updates);
    onClose();
  };

  const handleDelete = () => {
    if (confirm(`Delete practice for ${event.teamName}?`)) {
      onDelete(event.id);
      onClose();
    }
  };

  const startTime = parseISO(event.startTime);
  const timeLabel = format(startTime, 'h:mm a');

  return createPortal(
    <dialog
      ref={dialogRef}
      className="event-modal"
      aria-labelledby="modal-title"
      onClose={onClose}
    >
      <form method="dialog" onSubmit={handleSubmit}>
        <header className="modal-header">
          <h2 id="modal-title">{event.teamName}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="close-button"
          >
            ×
          </button>
        </header>

        <div className="modal-body">
          <div className="form-group">
            <label htmlFor="division">Division:</label>
            <input
              id="division"
              name="division"
              defaultValue={event.division}
              readOnly
            />
          </div>

          <div className="form-group">
            <label htmlFor="field">Field:</label>
            <select id="field" name="fieldId" defaultValue={event.fieldId}>
              {/* Populated from fields list */}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="time">Start Time:</label>
            <input
              id="time"
              name="startTime"
              type="time"
              defaultValue={format(startTime, 'HH:mm')}
            />
          </div>

          <div className="form-group">
            <label htmlFor="duration">Duration (minutes):</label>
            <input
              id="duration"
              name="durationMinutes"
              type="number"
              min="30"
              step="30"
              defaultValue={event.durationMinutes}
            />
          </div>

          <div className="form-group">
            <label htmlFor="notes">Notes:</label>
            <textarea
              id="notes"
              name="notes"
              rows="3"
              defaultValue={event.notes}
            />
          </div>
        </div>

        <footer className="modal-actions">
          <button type="submit" className="btn-primary">
            Save Changes
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="btn-danger"
          >
            Delete Practice
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
          >
            Cancel
          </button>
        </footer>
      </form>
    </dialog>,
    document.body
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Moment.js for dates | date-fns or Day.js | ~2020 | Moment.js deprecated, immutable, large bundle (67KB). date-fns is modular (tree-shakeable), functional, smaller. Day.js is smallest (2KB) Moment-compatible API. |
| Custom modal focus trap | Native `<dialog>` element | 2022 | HTML dialog element achieved "Baseline" browser support in 2022 with built-in focus trap, backdrop, ESC handling, and accessibility. |
| Class-based calendar libraries | Headless/unstyled libraries | ~2023 | Shift from opinionated UI (FullCalendar, Big Calendar) to headless components (react-aria, radix-ui) for full styling control. |
| CSS-in-JS for theming | CSS custom properties | 2021+ | Native CSS variables provide theming without runtime cost. CSS-in-JS adds bundle size and runtime overhead. |
| Grid layout with floats/flexbox | CSS Grid for 2D layouts | 2017+ | CSS Grid designed for 2D layouts like calendars. Browser support excellent (95%+). Simpler than float/flexbox hacks. |
| redux for all state | useState/useReducer + Context | 2019+ (Hooks) | React Hooks reduced need for Redux in most apps. Use local state for simple cases, Context for shared, Redux only for complex global state. |
| Manual ARIA everywhere | Semantic HTML + minimal ARIA | Ongoing | ARIA Authoring Practices updated to prefer semantic HTML (`<dialog>`, `<button>`) over manual ARIA. "No ARIA is better than bad ARIA." |

**Deprecated/outdated:**
- **Moment.js**: Official deprecation notice on website—project in maintenance mode since 2020, recommends alternatives
- **react-modal library**: Not deprecated but native `<dialog>` element is preferred for new projects due to built-in accessibility
- **CSS-in-JS for performance-critical styles**: Trend moving back to CSS Modules and CSS custom properties for theming

## Open Questions

1. **Should we use a library or build custom?**
   - What we know: Libraries (react-big-calendar, FullCalendar) provide drag-drop, recurring events, complex views but add complexity and bundle size. Custom CSS Grid is simpler for basic weekly resource view.
   - What's unclear: Will Phase 4 drag-drop and Phase 5+ features justify library investment now?
   - Recommendation: Start with custom CSS Grid for Phase 3. Re-evaluate in Phase 4 if drag-drop complexity is high. Custom gives learning opportunity and full control.

2. **How to handle event overlap in Phase 3?**
   - What we know: Multiple events can be scheduled at same time/field. Phase 3 requirements don't specify overlap prevention.
   - What's unclear: Should Phase 3 detect and warn about overlaps, or just display them?
   - Recommendation: Display overlaps visually (show both events with badge "2 events") but allow them. Phase 4 drag-drop will need conflict validation anyway.

3. **What level of accessibility compliance is required?**
   - What we know: WCAG 2.2 AA is standard for public-facing sites. ARIA practices recommend semantic HTML.
   - What's unclear: Is this internal admin tool or public-facing? What's target compliance level?
   - Recommendation: Target WCAG 2.2 AA minimum—achievable with semantic HTML, color contrast, keyboard navigation, and screen reader testing. Use native `<dialog>`, proper labels, and aria-label for complex widgets.

4. **Should we implement virtual scrolling for performance?**
   - What we know: Virtual scrolling (react-window) improves performance with large lists by only rendering visible items.
   - What's unclear: How many events will typically be on screen? Soccer season has ~30-50 teams × 2-3 practices/week = 60-150 events/week across 3-8 fields.
   - Recommendation: Skip virtual scrolling for Phase 3. With 150 events max and simple event cards, performance should be fine. Measure with React DevTools Profiler and add if needed.

5. **How to handle mobile/tablet views?**
   - What we know: Requirements specify "week view optimized for desktop" (CAL-03). No mobile requirements mentioned.
   - What's unclear: Should calendar work on tablets? Should mobile show different view (day view)?
   - Recommendation: Desktop-first for Phase 3 per requirements. Add `overflow-x: auto` for horizontal scroll on smaller screens. Consider mobile optimization in future phase if needed.

## Sources

### Primary (HIGH confidence)

- [React Documentation - createPortal](https://react.dev/reference/react-dom/createPortal) - Portal API for modal rendering
- [MDN - CSS Custom Properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties) - CSS variables for theming
- [date-fns Documentation](https://date-fns.org/) - Modern date utility library
- [React Spectrum - Calendar Accessibility](https://react-spectrum.adobe.com/react-aria/Calendar.html) - ARIA patterns for calendars
- [CSS-Tricks - Building a Conference Schedule with CSS Grid](https://css-tricks.com/building-a-conference-schedule-with-css-grid/) - CSS Grid calendar pattern

### Secondary (MEDIUM confidence)

- [react-big-calendar GitHub](https://github.com/jquense/react-big-calendar) - Most popular React calendar library (MIT)
- [FullCalendar Documentation - Resource Timeline](https://fullcalendar.io/docs/timeline-view) - Premium calendar features
- [FullCalendar Pricing](https://fullcalendar.io/pricing) - $480/developer for Premium
- [DayPilot Lite Open-Source](https://javascript.daypilot.org/open-source/) - Apache 2.0 calendar library
- [Builder.io - React Calendar Components 2025](https://www.builder.io/blog/best-react-calendar-component-ai) - Library comparison
- [Bryntum - React FullCalendar vs Big Calendar](https://bryntum.com/blog/react-fullcalendar-vs-big-calendar/) - Detailed comparison
- [Developerway - React Modal Dialog](https://www.developerway.com/posts/hard-react-questions-and-modal-dialog) - Modal best practices
- [MDN - Native Dialog Element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog) - HTML dialog element support
- [Kent C. Dodds - useState vs useReducer](https://kentcdodds.com/blog/should-i-usestate-or-usereducer) - State management patterns
- [TkDodo - useState vs useReducer](https://tkdodo.eu/blog/use-state-vs-use-reducer) - Detailed comparison
- [Phrase Blog - Best JavaScript Date Libraries](https://phrase.com/blog/posts/best-javascript-date-time-libraries/) - Date library comparison

### Tertiary (LOW confidence)

- [Teamup Blog - Color Code Your Calendar](https://blog.teamup.com/how-to-color-code-your-calendar-like-a-pro/) - Color coding patterns (general advice, not React-specific)
- [GitHub - Javascript Event Calendar](https://github.com/rajeshdavidbabu/Javascript-Event-Calender) - Overlap detection example (educational, not production library)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - date-fns widely recommended, CSS Grid native, React Portals official API
- Architecture: HIGH - Patterns verified from official docs and established practices
- Library comparison: MEDIUM - Based on current npm stats and documentation, but ecosystem changes rapidly
- Pitfalls: HIGH - Common issues documented across multiple sources and GitHub issues

**Research date:** 2026-02-10
**Valid until:** ~60 days (calendar libraries stable, best practices evolve slowly)

**Note:** No CONTEXT.md exists for this phase. Researcher had full discretion to explore options and recommend approaches. Recommendation is custom CSS Grid implementation for simplicity, with react-big-calendar as alternative if library features justify complexity.
