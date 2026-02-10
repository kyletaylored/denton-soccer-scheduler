# Architecture Research: React Scheduling SPA with Google Sheets Backend

**Domain:** Scheduling application (visual calendar, drag-drop, conflict validation)
**Backend:** Serverless (Google Apps Script + Google Sheets)
**Researched:** 2026-02-09
**Confidence:** MEDIUM

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         PRESENTATION LAYER                      │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐         │
│  │  Calendar   │  │  Unassigned  │  │  Public View   │         │
│  │    View     │  │   Sidebar    │  │   (Read-only)  │         │
│  │ (drag-drop) │  │   (queue)    │  │                │         │
│  └──────┬──────┘  └──────┬───────┘  └────────┬───────┘         │
│         │                │                    │                 │
├─────────┴────────────────┴────────────────────┴─────────────────┤
│                         STATE LAYER                              │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────────┐   │
│  │             Zustand Store (Client State)                 │   │
│  │  ┌───────────┐  ┌──────────┐  ┌───────────┐             │   │
│  │  │ Schedule  │  │ Requests │  │  Dirty    │             │   │
│  │  │   State   │  │  Queue   │  │  Tracker  │             │   │
│  │  └───────────┘  └──────────┘  └───────────┘             │   │
│  └──────────────────────────────────────────────────────────┘   │
│         │                                                        │
├─────────┴──────────────────────────────────────────────────────┤
│                         SERVICE LAYER                            │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐        │
│  │ API Client  │  │  Validation  │  │  Conflict       │        │
│  │  Service    │  │   Service    │  │  Detection      │        │
│  └──────┬──────┘  └──────────────┘  └─────────────────┘        │
│         │                                                        │
├─────────┴──────────────────────────────────────────────────────┤
│                      BACKEND LAYER                               │
├─────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────┐                 │
│  │   Google Apps Script Web App Endpoint      │                 │
│  │                                             │                 │
│  │   GET  /api/schedule    (read state)       │                 │
│  │   POST /api/schedule    (save state)       │                 │
│  │   GET  /api/requests    (unassigned)       │                 │
│  │   GET  /api/config      (fields, times)    │                 │
│  └────────────────┬───────────────────────────┘                 │
│                   │                                              │
├───────────────────┴──────────────────────────────────────────────┤
│                      DATA LAYER                                  │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                   Google Sheets                           │   │
│  │                                                            │   │
│  │  [Form Responses] → [Requests] → [Schedule] ← [Config]   │   │
│  │       (raw)          (normalized)  (assigned)  (settings) │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| **Calendar View** | Render time slots, fields as grid; handle drag-drop interactions; show assignments | React component with CSS Grid or calendar library (react-big-calendar, FullCalendar) |
| **Unassigned Sidebar** | Display unassigned requests; initiate drag operations; filter/search | React component with virtualized list (react-window for large lists) |
| **Public View** | Read-only schedule for parents; responsive, mobile-friendly | Separate route with same calendar component, no edit controls |
| **Zustand Store** | Global state: schedule assignments, unassigned requests, dirty tracking | Single store with slices for schedule, requests, UI state |
| **API Client Service** | HTTP requests to Google Apps Script; error handling; retries | fetch/axios wrapper with CORS handling, retry logic |
| **Validation Service** | Client-side validation before save; conflict detection | Pure functions checking time overlaps, field capacity |
| **Conflict Detection** | Real-time feedback during drag; prevent invalid assignments | Runs on optimistic updates, compares time/field constraints |
| **Apps Script API** | RESTful endpoints; read/write Sheets; transform data structures | doGet/doPost handlers in Apps Script, JSON responses |
| **Google Sheets Schema** | Four sheets: FormResponses (raw), Requests (normalized), Schedule (state), Config (fields/times) | Structured tables with headers, ID columns for joins |

## Recommended Project Structure

```
src/
├── components/           # React UI components
│   ├── calendar/         # Calendar-related components
│   │   ├── CalendarView.jsx        # Main calendar grid
│   │   ├── TimeSlot.jsx             # Individual time slot cell
│   │   ├── FieldColumn.jsx          # Field header/column
│   │   └── AssignmentCard.jsx       # Draggable assignment display
│   ├── sidebar/          # Sidebar components
│   │   ├── UnassignedSidebar.jsx    # Main sidebar container
│   │   ├── RequestCard.jsx          # Draggable request item
│   │   └── RequestFilters.jsx       # Filter/search controls
│   ├── public/           # Public view components
│   │   ├── PublicSchedule.jsx       # Read-only schedule view
│   │   └── ParentView.jsx           # Filtered view for specific teams
│   └── shared/           # Reusable components
│       ├── LoadingSpinner.jsx
│       ├── ErrorBoundary.jsx
│       └── ConflictBadge.jsx
├── store/                # State management
│   ├── index.js          # Zustand store setup
│   ├── scheduleSlice.js  # Schedule state and actions
│   ├── requestsSlice.js  # Unassigned requests state
│   └── uiSlice.js        # UI state (loading, errors, filters)
├── services/             # Business logic
│   ├── api.js            # API client (fetch wrapper)
│   ├── validation.js     # Validation rules
│   ├── conflicts.js      # Conflict detection logic
│   └── transforms.js     # Data transformation utilities
├── hooks/                # Custom React hooks
│   ├── useDragDrop.js    # Drag-drop logic
│   ├── useScheduleData.js # Fetch and sync schedule
│   └── useAutoSave.js    # Debounced auto-save
├── utils/                # Pure utility functions
│   ├── dateHelpers.js    # Date/time formatting
│   ├── sorting.js        # Sort algorithms
│   └── constants.js      # App constants
├── styles/               # CSS/styling
│   ├── calendar.css
│   ├── sidebar.css
│   └── global.css
├── App.jsx               # Root component with routing
└── main.jsx              # Entry point
```

### Structure Rationale

- **components/**: Organized by feature domain (calendar, sidebar, public) for clear boundaries
- **store/**: Centralized state using slices pattern for maintainability
- **services/**: Business logic separated from UI for testability and reuse
- **hooks/**: Encapsulate complex interactions (drag-drop, data fetching) for reusability

## Architectural Patterns

### Pattern 1: Optimistic Updates with Dirty Tracking

**What:** Update UI immediately on user action, mark as "dirty", save to backend asynchronously. Rollback on failure.

**When to use:** All drag-drop operations, assignment changes. Critical for responsive UX.

**Trade-offs:**
- **Pro:** Instant feedback, feels native
- **Pro:** Works offline temporarily
- **Con:** Must handle rollback on save failure
- **Con:** Conflict resolution if multiple admins (unlikely for this use case)

**Example:**
```javascript
// store/scheduleSlice.js
const scheduleSlice = (set, get) => ({
  assignments: [],
  dirtyIds: new Set(),

  assignRequest: (requestId, timeSlot, field) => {
    const newAssignment = { id: crypto.randomUUID(), requestId, timeSlot, field };

    // Optimistic update
    set((state) => ({
      assignments: [...state.assignments, newAssignment],
      dirtyIds: new Set([...state.dirtyIds, newAssignment.id])
    }));

    // Async save
    saveToBackend(newAssignment)
      .then(() => {
        set((state) => {
          const newDirty = new Set(state.dirtyIds);
          newDirty.delete(newAssignment.id);
          return { dirtyIds: newDirty };
        });
      })
      .catch(() => {
        // Rollback on failure
        set((state) => ({
          assignments: state.assignments.filter(a => a.id !== newAssignment.id),
          dirtyIds: new Set([...state.dirtyIds].filter(id => id !== newAssignment.id))
        }));
        alert('Save failed. Please try again.');
      });
  }
});
```

### Pattern 2: Read-Through Cache with Periodic Refresh

**What:** Load data from backend on mount, cache in client state, refresh periodically. Backend is source of truth.

**When to use:** Initial load, public view, background sync for multi-admin scenarios.

**Trade-offs:**
- **Pro:** Reduces API calls, faster perceived performance
- **Pro:** Can work with stale data temporarily
- **Con:** Must handle cache invalidation
- **Con:** Refresh interval tuning needed (too frequent = API load, too slow = stale data)

**Example:**
```javascript
// hooks/useScheduleData.js
import { useEffect } from 'react';
import { useStore } from '../store';
import { fetchSchedule } from '../services/api';

export function useScheduleData(refreshInterval = 60000) {
  const { setSchedule, setRequests } = useStore();

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await fetchSchedule();
        setSchedule(data.assignments);
        setRequests(data.unassigned);
      } catch (error) {
        console.error('Failed to load schedule:', error);
      }
    };

    // Initial load
    loadData();

    // Periodic refresh (only if no dirty changes)
    const interval = setInterval(() => {
      if (useStore.getState().dirtyIds.size === 0) {
        loadData();
      }
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval]);
}
```

### Pattern 3: Conflict Detection Pipeline

**What:** Multi-stage validation: client-side immediate feedback → pre-save validation → backend validation.

**When to use:** All assignment operations. Prevents invalid states from persisting.

**Trade-offs:**
- **Pro:** Fast feedback prevents user errors
- **Pro:** Backend validation prevents data corruption
- **Con:** Validation logic duplicated (client + backend)
- **Con:** Must keep validation rules in sync

**Example:**
```javascript
// services/conflicts.js
export function detectConflicts(newAssignment, existingAssignments, config) {
  const conflicts = [];

  // Check 1: Time slot overlap for same field
  const fieldConflicts = existingAssignments.filter(a =>
    a.field === newAssignment.field &&
    timeSlotsOverlap(a.timeSlot, newAssignment.timeSlot)
  );
  if (fieldConflicts.length > 0) {
    conflicts.push({ type: 'FIELD_OCCUPIED', assignments: fieldConflicts });
  }

  // Check 2: Team already scheduled at this time
  const teamConflicts = existingAssignments.filter(a =>
    a.teamId === newAssignment.teamId &&
    a.timeSlot === newAssignment.timeSlot
  );
  if (teamConflicts.length > 0) {
    conflicts.push({ type: 'TEAM_DOUBLE_BOOKED', assignments: teamConflicts });
  }

  // Check 3: Field capacity
  const fieldAssignments = existingAssignments.filter(a =>
    a.field === newAssignment.field && a.timeSlot === newAssignment.timeSlot
  );
  const capacity = config.fields.find(f => f.id === newAssignment.field)?.capacity || 1;
  if (fieldAssignments.length >= capacity) {
    conflicts.push({ type: 'FIELD_AT_CAPACITY', capacity });
  }

  return conflicts;
}

// Usage in component
const handleDrop = (requestId, timeSlot, field) => {
  const newAssignment = { requestId, timeSlot, field };
  const conflicts = detectConflicts(newAssignment, assignments, config);

  if (conflicts.length > 0) {
    // Show conflict UI
    setConflictDialog({ show: true, conflicts, newAssignment });
    return;
  }

  // No conflicts, proceed with assignment
  assignRequest(requestId, timeSlot, field);
};
```

### Pattern 4: Google Apps Script CORS Workaround

**What:** Deploy Apps Script as Web App with "Anyone" access, use jsonp parameter for legacy browsers, or enable CORS in response headers.

**When to use:** All API calls from React SPA to Google Apps Script.

**Trade-offs:**
- **Pro:** Avoids CORS preflight issues
- **Pro:** No proxy server needed
- **Con:** Must secure with authentication token in production
- **Con:** "Anyone" access requires careful permission design

**Example:**
```javascript
// Apps Script (Code.gs)
function doGet(e) {
  const path = e.parameter.path;

  if (path === 'schedule') {
    const data = getScheduleData();
    return createJsonResponse(data);
  } else if (path === 'requests') {
    const data = getUnassignedRequests();
    return createJsonResponse(data);
  }

  return createJsonResponse({ error: 'Unknown path' }, 404);
}

function doPost(e) {
  const path = e.parameter.path;
  const payload = JSON.parse(e.postData.contents);

  if (path === 'schedule') {
    saveSchedule(payload);
    return createJsonResponse({ success: true });
  }

  return createJsonResponse({ error: 'Unknown path' }, 404);
}

function createJsonResponse(data, statusCode = 200) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// React Client (services/api.js)
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec';

export async function fetchSchedule() {
  const response = await fetch(`${APPS_SCRIPT_URL}?path=schedule`);
  if (!response.ok) throw new Error('Failed to fetch schedule');
  return response.json();
}

export async function saveSchedule(assignments) {
  const response = await fetch(`${APPS_SCRIPT_URL}?path=schedule`, {
    method: 'POST',
    body: JSON.stringify({ assignments })
  });
  if (!response.ok) throw new Error('Failed to save schedule');
  return response.json();
}
```

## Data Flow

### Initial Load Flow

```
[User visits /admin]
    ↓
[React App mounts]
    ↓
[useScheduleData hook triggers]
    ↓
[API Client] → GET /api/schedule → [Apps Script]
    ↓                                       ↓
    ↓                            [Read Schedule sheet]
    ↓                            [Read Requests sheet]
    ↓                            [Read Config sheet]
    ↓                                       ↓
[API Client] ← JSON response ← [Apps Script]
    ↓
[Zustand Store updates]
    ↓
[Calendar + Sidebar re-render with data]
```

### Drag-Drop Assignment Flow

```
[User drags RequestCard to TimeSlot]
    ↓
[onDrop handler fires]
    ↓
[Conflict detection runs] → [Conflicts found?]
    ↓ NO                           ↓ YES
    ↓                         [Show conflict dialog]
    ↓                         [User cancels]
    ↓
[Optimistic update to Zustand]
    ↓
[UI updates immediately] (card moves to calendar)
    ↓
[Mark assignment as "dirty"]
    ↓
[Debounced save triggers] (500ms after last change)
    ↓
[API Client] → POST /api/schedule → [Apps Script]
    ↓                                       ↓
    ↓                            [Validate on server]
    ↓                            [Write to Schedule sheet]
    ↓                                       ↓
[API Client] ← Success/Error ← [Apps Script]
    ↓
[Remove "dirty" flag OR rollback on error]
```

### Public View Flow

```
[Parent visits /schedule?teamId=123]
    ↓
[React App loads PublicSchedule component]
    ↓
[Fetch schedule data] (same API, filtered response)
    ↓
[Render read-only calendar]
    ↓
[Highlight only assignments for teamId=123]
```

### State Management Flow

```
┌─────────────────────────────────────────────────┐
│              Zustand Store                      │
├─────────────────────────────────────────────────┤
│  scheduleSlice:                                 │
│    - assignments: Assignment[]                  │
│    - dirtyIds: Set<string>                      │
│    - assignRequest(req, time, field)            │
│    - removeAssignment(id)                       │
│                                                  │
│  requestsSlice:                                 │
│    - unassigned: Request[]                      │
│    - filters: FilterState                       │
│    - applyFilter(filter)                        │
│                                                  │
│  uiSlice:                                       │
│    - isLoading: boolean                         │
│    - error: string | null                       │
│    - conflictDialog: ConflictDialog | null      │
└─────────────────────────────────────────────────┘
           ↓ (subscribe)
┌─────────────────────────────────────────────────┐
│         React Components                        │
├─────────────────────────────────────────────────┤
│  const assignments = useStore(s => s.assignments);
│  const assignRequest = useStore(s => s.assignRequest);
└─────────────────────────────────────────────────┘
```

## Google Sheets Schema Design

### Sheet 1: FormResponses (Raw)

Source of truth from Google Form. **Never modify directly.**

| Timestamp | Team Name | Age Group | Preferred Days | Preferred Times | Contact Email |
|-----------|-----------|-----------|----------------|-----------------|---------------|
| 2026-02-01 10:30 | Tigers | U10 | Mon,Wed | 5-6pm | coach@... |

### Sheet 2: Requests (Normalized)

Processed version of form responses. Used by React app.

| ID | TeamName | AgeGroup | PreferredDays | PreferredTimes | Status | CreatedAt |
|----|----------|----------|---------------|----------------|--------|-----------|
| req_001 | Tigers | U10 | Mon,Wed | 17:00-18:00 | unassigned | 2026-02-01 |
| req_002 | Lions | U12 | Tue,Thu | 18:00-19:00 | assigned | 2026-02-01 |

**Status values:** `unassigned`, `assigned`, `conflict`, `archived`

### Sheet 3: Schedule (State)

Current schedule state. Written by admin drag-drop actions.

| AssignmentID | RequestID | Field | Day | StartTime | EndTime | CreatedBy | UpdatedAt |
|--------------|-----------|-------|-----|-----------|---------|-----------|-----------|
| asn_001 | req_001 | Field A | Monday | 17:00 | 18:00 | admin@... | 2026-02-03 |
| asn_002 | req_002 | Field B | Tuesday | 18:00 | 19:00 | admin@... | 2026-02-03 |

### Sheet 4: Config (Settings)

Field availability, time slots, season settings.

**Config A: Fields**

| FieldID | FieldName | Capacity | Available | Notes |
|---------|-----------|----------|-----------|-------|
| field_a | Field A | 1 | TRUE | Main field |
| field_b | Field B | 1 | TRUE | Practice field |
| field_c | Field C | 2 | TRUE | Can split for small-sided |

**Config B: TimeSlots**

| Day | StartTime | EndTime | Available |
|-----|-----------|---------|-----------|
| Monday | 17:00 | 18:00 | TRUE |
| Monday | 18:00 | 19:00 | TRUE |
| Tuesday | 17:00 | 18:00 | TRUE |

**Config C: Settings**

| Key | Value | Description |
|-----|-------|-------------|
| season_name | Spring 2026 | Current season |
| schedule_locked | FALSE | Prevent edits when TRUE |
| min_age_u6 | 4 | Minimum age for U6 |

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 1-50 teams (MVP) | Single Sheets file, no caching, manual admin only. Simple drag-drop with basic validation. |
| 50-200 teams | Add request batching (save multiple assignments at once). Implement virtualized scrolling for long lists. Consider Apps Script caching layer (CacheService). |
| 200+ teams | Move to real database (Firebase, Supabase). Sheets becomes read-only export. Add multi-admin with optimistic locking. Background job for conflict detection. |

### Scaling Priorities

1. **First bottleneck (50+ teams):** Google Sheets read/write latency. Apps Script has 6-minute execution limit.
   - **Fix:** Batch API calls. Use Apps Script CacheService for frequently-read data (config, requests). Limit to 1 save per 5 seconds (debounce).

2. **Second bottleneck (200+ teams):** Google Sheets row limits (10M cells, but performance degrades at ~5K rows).
   - **Fix:** Archive old schedules to separate Sheets. Implement pagination in API. Consider migration to real database.

## Anti-Patterns

### Anti-Pattern 1: Storing Computed State in Sheets

**What people do:** Add columns to Schedule sheet like "HasConflict", "Duration", "DayOfWeek" that can be derived from other columns.

**Why it's wrong:**
- Duplicate source of truth leads to stale data
- Increases write complexity (must update multiple fields)
- Apps Script must recompute on every read anyway

**Do this instead:**
- Store only source data (RequestID, Field, StartTime, EndTime)
- Compute derived values in React (conflict detection, formatting, durations)
- Use Google Sheets formulas for admin convenience (separate columns marked as "computed")

### Anti-Pattern 2: Polling for Changes Without Dirty Tracking

**What people do:** Refresh from backend every N seconds unconditionally.

**Why it's wrong:**
- Overwrites unsaved local changes
- Wastes API quota
- Causes UI flicker on refresh

**Do this instead:**
- Only refresh if no dirty changes exist
- Use longer refresh interval (60s+)
- Implement proper conflict resolution if multi-admin is needed

### Anti-Pattern 3: Client-Only Validation

**What people do:** Validate assignments in React, trust client to prevent conflicts, save directly to Sheets.

**Why it's wrong:**
- Race conditions if multiple admins
- Malicious users can bypass client validation
- Data corruption from bugs

**Do this instead:**
- Validate in React for UX (instant feedback)
- Re-validate in Apps Script before writing to Sheets
- Return validation errors to client, show conflict resolution UI

### Anti-Pattern 4: Monolithic State Object

**What people do:** Single giant state object with all data: `{ schedule, requests, config, ui, ... }`.

**Why it's wrong:**
- Re-renders entire app on any state change
- Hard to reason about dependencies
- Difficult to test individual slices

**Do this instead:**
- Use Zustand slices pattern
- Separate concerns: scheduleSlice, requestsSlice, uiSlice
- Components subscribe only to slices they need

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Google Forms | Form responses → Sheets (native) → Apps Script normalize | Form submission triggers Apps Script onFormSubmit() to normalize data into Requests sheet |
| Google Apps Script | RESTful Web App (doGet/doPost) | Deploy as "Anyone with link", use query params for routing, return JSON |
| Google Sheets | Apps Script reads/writes via SpreadsheetApp | Use named ranges for schema stability (Config!FieldList, Schedule!Data) |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Components ↔ Store | Zustand selectors | Use shallow equality checks to prevent unnecessary re-renders |
| Components ↔ Services | Direct function calls | Services are pure functions, no side effects |
| Store ↔ Services | Store actions call services | Services return data, don't mutate store directly |
| Frontend ↔ Backend | fetch() with JSON payloads | Handle CORS, retries in API client wrapper |

## Build Order Recommendations

### Phase 1: Data Layer + API Foundation
**Why first:** Can't build UI without data. Backend defines contract.

1. Design Google Sheets schema (4 sheets)
2. Create sample data in Sheets
3. Build Apps Script API endpoints (doGet for schedule, requests, config)
4. Test API with Postman/curl
5. Deploy Apps Script as Web App

**Validation:** Can fetch JSON data from published URL.

### Phase 2: State Management + API Client
**Why next:** State layer bridges backend and UI.

1. Set up Zustand store with slices
2. Create API client service (fetch wrapper)
3. Build hooks for data fetching (useScheduleData)
4. Add error handling and loading states

**Validation:** Can log fetched data to console in React.

### Phase 3: Calendar View (Read-Only)
**Why next:** Visual feedback before interactions.

1. Build CalendarView component (grid layout)
2. Render time slots and field columns
3. Display assignments from store
4. Style for readability

**Validation:** Can see schedule in browser.

### Phase 4: Unassigned Sidebar (Read-Only)
**Why next:** Shows what needs scheduling.

1. Build UnassignedSidebar component
2. Render request cards from store
3. Add filters/search
4. Style for scrolling

**Validation:** Can see unassigned requests.

### Phase 5: Drag-Drop Interactions
**Why next:** Core admin feature.

1. Implement useDragDrop hook (HTML5 drag API or library like react-dnd)
2. Make RequestCard draggable
3. Make TimeSlot droppable
4. Handle drop events with optimistic updates

**Validation:** Can drag card to calendar, see immediate update.

### Phase 6: Conflict Detection + Validation
**Why next:** Prevents invalid assignments.

1. Build conflict detection service
2. Add validation on drop
3. Show conflict dialog UI
4. Implement conflict resolution options

**Validation:** Can't create overlapping assignments.

### Phase 7: Save to Backend
**Why next:** Persist changes.

1. Add POST endpoint to Apps Script (save schedule)
2. Implement dirty tracking in store
3. Add debounced auto-save
4. Handle save errors with rollback

**Validation:** Changes persist after refresh.

### Phase 8: Public View
**Why last:** Admin features are priority.

1. Create PublicSchedule component (reuse CalendarView)
2. Add read-only styling
3. Implement team filtering
4. Deploy to separate route

**Validation:** Parents can view their schedule.

### Dependencies

```
Phase 1 (Backend) → Phase 2 (State) → Phase 3 (Calendar) ┐
                                                           ├→ Phase 5 (Drag-Drop)
Phase 1 (Backend) → Phase 2 (State) → Phase 4 (Sidebar) ┘
                                                           ↓
                                                    Phase 6 (Validation)
                                                           ↓
                                                    Phase 7 (Save)
                                                           ↓
                                                    Phase 8 (Public)
```

**Parallelizable:** Phases 3 and 4 can be built simultaneously after Phase 2.

## Sources

**Confidence Note:** This research is based on established patterns from my training data (React state management, calendar UI patterns, Google Apps Script integration). No current documentation was accessible due to WebSearch unavailability.

**Verification recommended:**
- Google Apps Script Web App deployment documentation (CORS, authentication)
- Zustand documentation for latest API patterns (useStore, slices)
- React 19 updates (concurrent rendering, use() hook impact on data fetching)
- HTML5 Drag and Drop API or react-dnd library current status

**Patterns based on:**
- Standard React SPA architecture (component/service/store separation)
- Zustand state management patterns (slices, selectors)
- Optimistic UI patterns (dirty tracking, rollback)
- Serverless backend patterns (stateless API, client-heavy logic)
- Scheduling domain knowledge (conflict detection, calendar grids)

**Confidence level:** MEDIUM — Patterns are well-established but unverified against current 2026 documentation.

---
*Architecture research for: Denton Soccer Association Scheduler*
*Researched: 2026-02-09*
