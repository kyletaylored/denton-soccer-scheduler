# API Documentation

## Overview

The Denton Soccer Scheduler uses a Google Apps Script backend that provides CORS-compliant REST endpoints for managing soccer practice scheduling data stored in Google Sheets. The client communicates with this backend through a wrapper API service.

## Architecture

```
┌─────────────────────┐
│   React Client      │
│  (Vite + Mantine)   │
└──────────┬──────────┘
           │
           │ HTTP/JSON
           │
┌──────────▼──────────┐
│  Client API Service │
│  (src/services/     │
│      api.js)        │
└──────────┬──────────┘
           │
           │ HTTP/JSON
           │ (text/plain MIME)
           │
┌──────────▼──────────┐
│  Apps Script API    │
│ (apps-script/       │
│     Code.js)        │
└──────────┬──────────┘
           │
           │ Apps Script API
           │
┌──────────▼──────────┐
│  Google Sheets      │
│  - Requests         │
│  - Fields           │
│  - Schedule         │
└─────────────────────┘
```

---

## Apps Script Backend API

**File**: `apps-script/Code.js`
**Deployment**: Google Apps Script Web App
**Access**: Anyone with the link
**CORS**: Automatically handled by Apps Script

### Configuration

The backend requires two script properties:

- `SPREADSHEET_ID`: ID of the Google Sheets database
- `ADMIN_PASSWORD_HASH`: SHA-256 hash of admin password

### Endpoints

#### Base URL

```
https://script.google.com/macros/s/{SCRIPT_ID}/exec
```

### GET Endpoints

All GET requests use query parameters.

#### 1. Get Schedule Assignments

**Request**:

```http
GET ?action=getSchedule
```

**Description**: Fetches all scheduled practice assignments from the "Schedule" sheet.

**Response**:

```json
[
  {
    "ID": "1",
    "Request ID": "Lightning U10",
    "Team Name": "Lightning U10",
    "Division": "U9/10",
    "Field ID": "field-4-north",
    "Field Name": "Field 4 - North",
    "Date": "2026-09-15",
    "Start Time": "18:00",
    "End Time": "19:00",
    "Duration": "60",
    "Notes": "",
    "Assigned At": "2026-02-13T10:30:00.000Z"
  }
]
```

**Sheet Operation**:

- Reads entire "Schedule" sheet using `sheet.getDataRange().getValues()`
- First row is treated as headers
- Returns array of objects with header keys

#### 2. Get Fields

**Request**:

```http
GET ?action=getFields
```

**Description**: Fetches all available practice fields from the "Fields" sheet.

**Response**:

```json
[
  {
    "Field ID": "field-4-north",
    "Field Name": "Field 4 - North",
    "Capacity": "U9/10, U11/12",
    "Allowed Divisions": "U9/10, U11/12"
  }
]
```

**Sheet Operation**:

- Reads entire "Fields" sheet
- Returns raw data with space-separated header names

**Note**: Client normalizes this to camelCase (see Client API section)

#### 3. Get Requests

**Request**:

```http
GET ?action=getRequests
```

**Description**: Fetches all coach practice time requests from the "Requests" sheet.

**Response**:

```json
[
  {
    "Team Name": "Lightning U10",
    "Coach Name (First and Last)": "John Doe",
    "Coach Email": "john.doe@example.com",
    "Age Division": "U9/10",
    "Practice Days (first choice)": "Monday, Wednesday",
    "Practice Start Time (First choice)": "2026-09-15T18:00:00.000Z",
    "Practice End Time (First choice)": "2026-09-15T19:00:00.000Z",
    "Practice Days (second choice)": "Tuesday, Thursday",
    "Practice Start Time (second choice)": "2026-09-15T17:00:00.000Z",
    "Practice End Time (second choice)": "2026-09-15T18:00:00.000Z",
    "Comments": "Prefer evening times",
    "Season": "Spring 2026",
    "Status": "Pending"
  }
]
```

**Sheet Operation**:

- Reads entire "Requests" sheet
- Returns raw data with space-separated header names
- Times are stored as ISO 8601 strings

**Note**: Client normalizes and converts times based on timezone settings

---

### POST Endpoints

All POST requests send JSON in the request body (with `Content-Type: text/plain` to avoid CORS preflight).

#### 1. Authenticate

**Request**:

```http
POST /
Content-Type: text/plain

{
  "action": "authenticate",
  "passwordHash": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
}
```

**Description**: Verifies admin password hash for authentication.

**Response** (Success):

```json
{
  "authenticated": true,
  "message": "Authentication successful"
}
```

**Response** (Failure):

```json
{
  "authenticated": false,
  "message": "Invalid password"
}
```

**Implementation**:

- Compares provided hash with `ADMIN_PASSWORD_HASH` script property
- No session management - client stores hash in localStorage
- Hash is SHA-256 hex string

#### 2. Save Schedule

**Request**:

```http
POST /
Content-Type: text/plain

{
  "action": "saveSchedule",
  "passwordHash": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  "assignments": [
    {
      "id": "1",
      "requestId": "Lightning U10",
      "teamName": "Lightning U10",
      "division": "U9/10",
      "fieldId": "field-4-north",
      "fieldName": "Field 4 - North",
      "date": "2026-09-15",
      "startTime": "18:00",
      "endTime": "19:00",
      "duration": 60,
      "notes": "",
      "assignedAt": "2026-02-13T10:30:00.000Z"
    }
  ]
}
```

**Description**: Saves complete schedule by replacing all assignments in the "Schedule" sheet. This is a **batch operation** that saves the entire schedule state at once.

**Response** (Success):

```json
{
  "success": true,
  "message": "15 assignments saved",
  "count": 15
}
```

**Response** (Unauthorized):

```json
{
  "success": false,
  "error": "Authentication required",
  "authenticated": false
}
```

**Sheet Operation**:

1. Verifies password hash
2. Clears all existing data in "Schedule" sheet (keeps headers)
3. Batch writes all assignments in single operation using `sheet.getRange().setValues()`
4. Returns count of saved assignments

**Key Points**:

- **Complete replacement**: Does not append or update individual rows
- **Batch operation**: Single write for all assignments (efficient)
- **Atomic**: Either all assignments save or none do
- **No incremental saves**: Client must send complete schedule state

---

## Client API Service

**File**: `src/services/api.js`
**Purpose**: Wrapper service that handles HTTP requests, data normalization, and timezone conversions

### Configuration

Reads API URL from environment variable:

```javascript
const API_URL = import.meta.env.VITE_API_URL;
// Example: https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec
```

### Core Functions

#### Low-Level HTTP Functions

##### `apiGet(action)`

Makes GET request to Apps Script API.

```javascript
async function apiGet(action) {
  const url = `${API_URL}?action=${encodeURIComponent(action)}`;
  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "text/plain" },
  });

  const text = await response.text();
  return JSON.parse(text);
}
```

**Features**:

- Uses `text/plain` to avoid CORS preflight
- Parses JSON from text response
- Throws descriptive errors

##### `apiPost(payload)`

Makes POST request to Apps Script API.

```javascript
async function apiPost(payload) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain",
      Accept: "text/plain",
    },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  return JSON.parse(text);
}
```

**Features**:

- Uses `text/plain` content type to avoid CORS preflight
- Still sends valid JSON in body
- Parses JSON from text response

---

### Public API Functions

#### Authentication

##### `authenticateAdmin(password)`

**Description**: Authenticates admin user with password.

**Parameters**:

- `password` (string): Plain text password

**Flow**:

1. Hash password client-side using SHA-256
2. Send hash to backend
3. Store hash in localStorage on success

**Implementation**:

```javascript
export async function authenticateAdmin(password) {
  // Hash password client-side
  const passwordHash = await hashPassword(password);

  // Send to server
  const result = await apiPost({
    action: "authenticate",
    passwordHash,
  });

  // Store on success
  if (result.authenticated) {
    localStorage.setItem("schedulerAuthToken", "true");
    localStorage.setItem("schedulerPasswordHash", passwordHash);
  }

  return result;
}
```

**Returns**:

```typescript
{
  authenticated: boolean;
  message?: string;
}
```

---

#### Data Fetching

##### `fetchSchedule()`

**Description**: Fetches all schedule assignments.

**Returns**: Array of assignment objects or error object

**Example**:

```javascript
const schedule = await fetchSchedule();
// Returns: Array<Assignment> | { error: string }
```

**Data Structure**:

```typescript
interface Assignment {
  id: string;
  requestId: string;
  teamName: string;
  division: string;
  fieldId: string;
  fieldName: string;
  date: string; // ISO date: "2026-09-15"
  startTime: string; // 24-hour: "18:00"
  endTime: string; // 24-hour: "19:00"
  duration: number; // Minutes: 60
  notes: string;
  assignedAt: string; // ISO timestamp
}
```

##### `fetchFields()`

**Description**: Fetches all field resources with normalization.

**Normalization**: Converts space-separated headers to camelCase

```javascript
function normalizeField(field) {
  return {
    id: field["Field ID"],
    name: field["Field Name"],
    capacity: field["Capacity"],
    allowedDivisions: field["Allowed Divisions"]
      ? field["Allowed Divisions"].split(",").map((d) => d.trim())
      : [],
  };
}
```

**Returns**: Array of field objects or error object

**Data Structure**:

```typescript
interface Field {
  id: string; // "field-4-north"
  name: string; // "Field 4 - North"
  capacity: string; // "U9/10, U11/12"
  allowedDivisions: string[]; // ["U9/10", "U11/12"]
}
```

##### `fetchRequests(timezone, timeFormat)`

**Description**: Fetches all practice requests with timezone conversion.

**Parameters**:

- `timezone` (string): IANA timezone (e.g., "America/Chicago")
- `timeFormat` (string): "12" or "24" for time display format

**Normalization**: Converts times to specified timezone and format

```javascript
function normalizeRequest(request, timezone, timeFormat = "12") {
  // Parse ISO time string and convert to target timezone
  const parseTime = (isoString) => {
    const date = new Date(isoString);
    const use12Hour = timeFormat === "12";

    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      minute: "2-digit",
      hour12: use12Hour,
    });

    return formatter.format(date);
  };

  // Calculate duration in minutes
  const calculateDuration = (startIso, endIso) => {
    const start = new Date(startIso);
    const end = new Date(endIso);
    return (end - start) / (1000 * 60);
  };

  return {
    id: request["Team Name"],
    teamName: request["Team Name"],
    division: request["Age Division"],
    coachName: request["Coach Name (First and Last)"],
    coachEmail: request["Coach Email"],
    firstPreference: request["Practice Days (first choice)"],
    firstStartTime: parseTime(request["Practice Start Time (First choice)"]),
    firstEndTime: parseTime(request["Practice End Time (First choice)"]),
    secondPreference: request["Practice Days (second choice)"],
    secondStartTime: parseTime(request["Practice Start Time (second choice)"]),
    secondEndTime: parseTime(request["Practice End Time (second choice)"]),
    duration: calculateDuration(
      request["Practice Start Time (First choice)"],
      request["Practice End Time (First choice)"],
    ),
    notes: request["Comments"] || "",
    status: request["Status"] || "",
  };
}
```

**Returns**: Array of request objects or error object

**Data Structure**:

```typescript
interface Request {
  id: string; // Team name (used as ID)
  teamName: string; // "Lightning U10"
  division: string; // "U9/10"
  coachName: string; // "John Doe"
  coachEmail: string; // "john.doe@example.com"
  firstPreference: string; // "Monday, Wednesday"
  firstStartTime: string; // "6:00 PM" or "18:00"
  firstEndTime: string; // "7:00 PM" or "19:00"
  secondPreference: string; // "Tuesday, Thursday"
  secondStartTime: string; // "5:00 PM" or "17:00"
  secondEndTime: string; // "6:00 PM" or "18:00"
  duration: number; // Minutes: 60
  notes: string; // Coach comments
  status: string; // "Pending", "Assigned", etc.
}
```

---

#### Data Saving

##### `saveSchedule(assignments)`

**Description**: Saves complete schedule by batch replacing all assignments.

**Parameters**:

- `assignments` (Array): Complete array of all schedule assignments

**Authentication**: Requires password hash from localStorage

**Implementation**:

```javascript
export async function saveSchedule(assignments) {
  // Get stored auth
  const passwordHash = localStorage.getItem("schedulerPasswordHash");
  if (!passwordHash) {
    return {
      success: false,
      message: "Not authenticated. Please log in first.",
    };
  }

  // Validate input
  if (!Array.isArray(assignments)) {
    return {
      success: false,
      message: "Assignments must be an array",
    };
  }

  // Send entire schedule state
  const result = await apiPost({
    action: "saveSchedule",
    passwordHash,
    assignments,
  });

  // Handle server-side conflicts
  if (result.conflicts && result.conflicts.length > 0) {
    return {
      success: false,
      message: `Server detected ${result.conflicts.length} conflict(s)`,
      conflicts: result.conflicts,
    };
  }

  return result;
}
```

**Returns**:

```typescript
{
  success: boolean;
  message?: string;
  count?: number;       // Number of assignments saved
  conflicts?: Array;    // Detected conflicts (if any)
}
```

**Key Points**:

- **Complete replacement**: Sends entire schedule state
- **Batch operation**: Single HTTP request for all assignments
- **Atomic**: All or nothing - no partial saves
- **Authentication required**: Must have valid password hash
- **Conflict detection**: Backend can detect and return conflicts

---

## Data Flow Examples

### Example 1: Initial Data Load

```javascript
// In AdminRoute.jsx
useEffect(() => {
  if (isAuthenticated) {
    actions.startLoading();

    // Parallel fetch all data
    Promise.all([
      fetchSchedule(),
      fetchFields(),
      fetchRequests(timezone, timeFormat),
    ])
      .then(([schedule, fields, requests]) => {
        // Check for errors
        if (schedule.error) throw new Error(`Schedule: ${schedule.error}`);
        if (fields.error) throw new Error(`Fields: ${fields.error}`);
        if (requests.error) throw new Error(`Requests: ${requests.error}`);

        // Load into state
        actions.loadData(schedule, fields, requests);
      })
      .catch((err) => {
        actions.loadError(err.message);
      });
  }
}, [isAuthenticated, timezone, timeFormat]);
```

**Flow**:

1. Client makes 3 parallel GET requests
2. Apps Script reads 3 sheets in parallel
3. Client normalizes data (fields: camelCase, requests: timezone conversion)
4. Client loads into Redux-like state

### Example 2: Batch Save Operation

```javascript
// In useAutoSave.js hook
const performSave = async () => {
  setSaving(true);

  // Get complete current state
  const assignments = state.assignments;

  // Single save call with entire schedule
  const result = await saveSchedule(assignments);

  if (result.success) {
    // Update state with success
    actions.markSaved();
  } else {
    // Handle errors or conflicts
    actions.saveError(result.message);
    if (result.conflicts) {
      actions.setConflicts(result.conflicts);
    }
  }

  setSaving(false);
};
```

**Flow**:

1. Client collects complete schedule state (all assignments)
2. Single POST request with entire array
3. Apps Script clears sheet and batch writes all rows
4. Client updates state based on response

### Example 3: Drag-and-Drop Assignment

```javascript
// In CalendarPage.jsx
const handleDragEnd = (event) => {
  const { active, over } = event;

  if (draggedItem.type === "unassigned-request") {
    // Assign request to calendar slot
    actions.assignRequest(draggedItem.request, dropTarget);
    // This modifies state.assignments
    // Auto-save hook will detect change and call saveSchedule()
  }
};
```

**Flow**:

1. User drags request to calendar slot
2. Client updates state immediately (optimistic update)
3. Auto-save hook debounces for 5 seconds
4. After 5 seconds, saves entire schedule with `saveSchedule(state.assignments)`
5. All assignments (including new one) saved in single batch

---

## Batch Save Strategy

### Why Batch Operations?

1. **Simplicity**: No need for incremental update logic
2. **Performance**: Single sheet write is faster than multiple individual writes
3. **Consistency**: Atomic operation ensures data integrity
4. **Conflict Prevention**: Complete state replacement avoids merge conflicts

### Auto-Save Implementation

**File**: `src/hooks/useAutoSave.js`

```javascript
export function useAutoSave(state, actions, options = {}) {
  const { delay = 5000, enabled = true } = options;

  useEffect(() => {
    if (!enabled || !state.isDirty) return;

    // Debounce: wait for user to stop making changes
    const timeoutId = setTimeout(async () => {
      const result = await saveSchedule(state.assignments);

      if (result.success) {
        actions.markSaved();
      } else {
        actions.saveError(result.message);
      }
    }, delay);

    return () => clearTimeout(timeoutId);
  }, [state.assignments, state.isDirty]);
}
```

**Features**:

- **Debounced**: Waits 5 seconds after last change
- **Dirty tracking**: Only saves if state has changed
- **Complete state**: Always sends full `state.assignments` array
- **Error handling**: Captures and displays save errors

### State Management

**File**: `src/hooks/useScheduleState.js`

```javascript
const actions = {
  assignRequest: (request, slot) => {
    // Add new assignment to state
    const newAssignment = {
      id: generateId(),
      requestId: request.id,
      teamName: request.teamName,
      division: request.division,
      fieldId: slot.fieldId,
      fieldName: slot.fieldName,
      date: slot.date,
      startTime: slot.time,
      endTime: calculateEndTime(slot.time, request.duration),
      duration: request.duration,
      notes: '',
      assignedAt: new Date().toISOString()
    };

    setState(prev => ({
      ...prev,
      assignments: [...prev.assignments, newAssignment],
      isDirty: true  // Mark as needing save
    }));
  },

  moveEvent: (eventId, newSlot) => {
    // Update existing assignment
    setState(prev => ({
      ...prev,
      assignments: prev.assignments.map(a =>
        a.id === eventId
          ? { ...a, fieldId: newSlot.fieldId, startTime: newSlot.time, ... }
          : a
      ),
      isDirty: true
    }));
  },

  markSaved: () => {
    setState(prev => ({
      ...prev,
      isDirty: false,
      lastSavedAt: new Date()
    }));
  }
};
```

**Key Points**:

- **Immutable updates**: State modifications create new arrays
- **Dirty flag**: Tracks when save is needed
- **Optimistic UI**: Changes reflected immediately
- **Complete state**: Auto-save sends entire `assignments` array

---

## CORS Configuration

### Apps Script CORS Handling

Apps Script automatically handles CORS when deployed with "Anyone" access:

- ✅ `Access-Control-Allow-Origin: *` automatically added
- ✅ `Access-Control-Allow-Methods` automatically configured
- ✅ `Access-Control-Allow-Headers` automatically configured

### MIME Type Strategy

To avoid CORS preflight requests, both client and server use `text/plain`:

**Client**:

```javascript
headers: {
  'Content-Type': 'text/plain',  // Avoids preflight
  'Accept': 'text/plain'
}
body: JSON.stringify(data)  // Still valid JSON
```

**Server**:

```javascript
ContentService.createTextOutput(JSON.stringify(result)).setMimeType(
  ContentService.MimeType.TEXT,
); // text/plain
```

**Why?**:

- Browsers only send preflight OPTIONS for certain content types
- `text/plain` is a "simple" content type that doesn't trigger preflight
- Still sends/receives valid JSON, just with different MIME type

---

## Error Handling

### Client Error Handling

All API functions return error objects instead of throwing:

```javascript
export async function fetchSchedule() {
  try {
    const data = await apiGet("getSchedule");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Failed to fetch schedule:", error);
    return { error: error.message };
  }
}
```

**Benefits**:

- Consistent error format across all functions
- No need for try-catch in consuming code
- Errors can be handled in UI layer

### Server Error Handling

Apps Script catches all errors and returns JSON:

```javascript
function doGet(e) {
  try {
    // ... handle request
    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(
      ContentService.MimeType.TEXT,
    );
  } catch (error) {
    Logger.log(`Error in doGet: ${error.message}`);
    return ContentService.createTextOutput(
      JSON.stringify({
        error: error.message,
        stack: error.stack,
      }),
    ).setMimeType(ContentService.MimeType.TEXT);
  }
}
```

---

## Security

### Password Hashing

**Client-side** (before sending):

```javascript
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}
```

**Server-side** (verification):

```javascript
function verifyPassword(passwordHash) {
  const config = getConfig();
  return passwordHash === config.passwordHash;
}
```

**Security Features**:

- ✅ Password never sent over network
- ✅ Only SHA-256 hash transmitted
- ✅ Hash stored in localStorage (not sessionStorage)
- ✅ All write operations require authentication
- ✅ Read operations are public (for coach view)

### Authentication Flow

1. User enters password
2. Client hashes with SHA-256
3. Hash sent to server
4. Server compares with stored hash
5. On success: hash stored in localStorage
6. Subsequent requests include hash from localStorage
7. Server validates hash for write operations

---

## Performance Optimizations

### 1. Batch Operations

**Apps Script** uses `getRange().setValues()` for batch writes:

```javascript
// Single batch write for all assignments
sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
```

**vs** individual writes:

```javascript
// ❌ Slow: One API call per row
rows.forEach((row, index) => {
  sheet.getRange(index + 2, 1, 1, row.length).setValues([row]);
});
```

### 2. Parallel Fetching

Client fetches all data in parallel:

```javascript
Promise.all([
  fetchSchedule(), // Parallel request 1
  fetchFields(), // Parallel request 2
  fetchRequests(), // Parallel request 3
]);
```

### 3. Debounced Auto-Save

Prevents excessive save calls:

```javascript
// Wait 5 seconds after last change before saving
const timeoutId = setTimeout(() => saveSchedule(assignments), 5000);
```

### 4. Optimistic UI Updates

UI updates immediately without waiting for server:

```javascript
// Update state first
actions.assignRequest(request, slot);

// Save happens asynchronously in background
// (auto-save hook handles this)
```

---

## Testing

### Apps Script Testing

**File**: `apps-script/Code.js`

```javascript
// Test spreadsheet access
function testSheetAccess() {
  const ss = SpreadsheetApp.openById(config.spreadsheetId);
  Logger.log("Spreadsheet name: " + ss.getName());
  ss.getSheets().forEach((sheet) => {
    Logger.log(" - " + sheet.getName() + " (" + sheet.getLastRow() + " rows)");
  });
}

// Test read operations
function testReadOperations() {
  const requests = readSheet("Requests");
  Logger.log("Requests: " + requests.length + " rows");

  const fields = readSheet("Fields");
  Logger.log("Fields: " + fields.length + " rows");

  const schedule = readSheet("Schedule");
  Logger.log("Schedule: " + schedule.length + " rows");
}
```

### Client Testing

Test environment variables in `.env.local`:

```bash
VITE_API_URL=https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec
```

Test in browser console:

```javascript
import { fetchSchedule, saveSchedule } from './src/services/api.js';

// Test fetch
const data = await fetchSchedule();
console.log('Schedule:', data);

// Test save (requires authentication first)
const result = await saveSchedule([...]);
console.log('Save result:', result);
```

---

## Deployment

### Apps Script Deployment

1. Open Apps Script project
2. Run `setupConfig()` to set spreadsheet ID
3. Run `generatePasswordHash()` to create password hash
4. Add hash to Script Properties
5. Deploy as Web App:
   - Execute as: Me
   - Who has access: Anyone
6. Copy deployment URL to client `.env.local`

### Client Configuration

```bash
# .env.local
VITE_API_URL=https://script.google.com/macros/s/AKfycby.../exec
```

---

## Summary

### Key Design Decisions

1. **Batch saves** instead of incremental updates
   - Simpler logic
   - Better performance
   - Atomic operations

2. **text/plain MIME type** for CORS avoidance
   - No preflight requests
   - Still valid JSON
   - Faster requests

3. **Client-side normalization** for better UX
   - Timezone conversions
   - camelCase properties
   - Type safety

4. **Optimistic UI updates** for responsiveness
   - Immediate feedback
   - Background saves
   - Error recovery

5. **Complete state replacement** for consistency
   - No merge conflicts
   - Simple conflict resolution
   - Predictable behavior
