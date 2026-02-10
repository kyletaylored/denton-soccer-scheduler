# Phase 1: Backend Foundation - Research

**Researched:** 2026-02-09
**Domain:** Google Apps Script Web Apps, Google Sheets API, CORS workarounds, Authentication
**Confidence:** MEDIUM-HIGH

## Summary

Google Apps Script Web Apps provide a free serverless backend for the Denton Soccer Scheduler by exposing doGet/doPost endpoints that interact with Google Sheets as a database. The critical technical challenge is CORS: Apps Script doesn't natively support OPTIONS requests required for CORS preflight, requiring specific workarounds using text/plain MIME type and custom headers.

Authentication uses a shared password verified server-side in Apps Script with client-side SHA-256 hashing before transmission. Performance optimization requires batch operations (getValues/setValues) instead of cell-by-cell access, reducing execution time by 80%+. Apps Script has hard limits: 6 minutes per execution, 90 minutes trigger time per day for consumer accounts (6 hours for Workspace).

The standard pattern: deploy Web App with doGet/doPost/doOptions handlers, use PropertiesService for configuration storage, implement CORS headers manually, batch all Sheets operations, and expect 2-3 second cold start latency on first request.

**Primary recommendation:** Use doOptions() for CORS preflight, ContentService with text/plain to avoid preflight entirely, batch all Sheets reads/writes into single operations, and hash passwords client-side with Web Crypto API before transmission to Apps Script.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Google Apps Script | Runtime | Serverless backend execution | Only free serverless option for Google Workspace, zero deployment cost |
| SpreadsheetApp | Built-in | Google Sheets database access | Native Apps Script service, no external API needed |
| ContentService | Built-in | HTTP response formatting with CORS | Required for returning data from Web Apps |
| PropertiesService | Built-in | Configuration and secret storage | Persistent key-value storage scoped to script |
| Utilities | Built-in | Server-side password hashing (SHA-256) | Built-in cryptographic functions |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Web Crypto API (SubtleCrypto) | Browser native | Client-side password hashing | Hash passwords before transmission (baseline support since 2020) |
| CacheService | Built-in | Temporary data caching | Reduce repeated Sheets reads (not guaranteed persistence) |
| Session | Built-in | User context information | Access active user email for logging/audit |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Apps Script Web App | Firebase Functions | Firebase costs money, Apps Script is free but has 6-minute execution limit |
| Google Sheets | Firestore | Firestore costs money, Sheets is free and familiar to admins |
| Shared password | Google OAuth | OAuth requires user management, shared password sufficient for volunteer org |
| PropertiesService | Sheets Config tab | PropertiesService more secure (requires script edit access), Sheets easier to modify |

**Installation:**
No npm packages needed - all functionality is built into Google Apps Script runtime. Client-side uses browser native Web Crypto API.

## Architecture Patterns

### Recommended Project Structure
```
Code.gs (Apps Script)
├── doGet(e)              # Handle GET requests (read operations)
├── doPost(e)             # Handle POST requests (write operations)
├── doOptions()           # Handle CORS preflight OPTIONS requests
├── Authentication/       # Password verification functions
├── SheetOperations/      # Batch read/write functions
└── Utilities/            # Helper functions (CORS headers, validation)
```

### Pattern 1: CORS-Compliant Web App Endpoint
**What:** Implement doGet, doPost, and doOptions handlers with consistent CORS headers to enable cross-origin requests from frontend.

**When to use:** Every Apps Script Web App that needs to be called from a browser application.

**Example:**
```javascript
// Source: https://iith.dev/blog/app-script-cors/
function doPost(e) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  try {
    const data = JSON.parse(e.postData.contents);

    // Process request...

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "Data saved"
    }))
      .setMimeType(ContentService.MimeType.JSON)
      .setHeaders(headers);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.message
    }))
      .setMimeType(ContentService.MimeType.JSON)
      .setHeaders(headers);
  }
}

function doOptions() {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders({
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
}

function doGet() {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  // Read data...

  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders(headers);
}
```

### Pattern 2: Batch Sheet Operations
**What:** Read entire data ranges with getValues() and write entire ranges with setValues() instead of cell-by-cell operations.

**When to use:** Always. Single-cell operations are 10-20x slower and consume more execution time quota.

**Example:**
```javascript
// Source: https://developers.google.com/apps-script/guides/support/best-practices
// BAD - Cell-by-cell (70 seconds for 100x100)
function slowWrite() {
  const sheet = SpreadsheetApp.getActiveSheet();
  for (let i = 0; i < 100; i++) {
    for (let j = 0; j < 100; j++) {
      sheet.getRange(i + 1, j + 1).setValue(i + j);
    }
  }
}

// GOOD - Batch operation (1 second for 100x100)
function fastWrite() {
  const sheet = SpreadsheetApp.getActiveSheet();
  const data = [];
  for (let i = 0; i < 100; i++) {
    const row = [];
    for (let j = 0; j < 100; j++) {
      row.push(i + j);
    }
    data.push(row);
  }
  sheet.getRange(1, 1, 100, 100).setValues(data);
}
```

### Pattern 3: Password Verification with Hashing
**What:** Hash password on client with Web Crypto API, transmit hash, verify against stored hash in PropertiesService on server.

**When to use:** All authentication flows to prevent plain-text password transmission.

**Example:**
```javascript
// CLIENT SIDE - Hash before transmission
// Source: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest
async function hashPassword(password) {
  const msgUint8 = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => ('00' + b.toString(16)).slice(-2)).join('');
  return hashHex;
}

// Usage
const passwordHash = await hashPassword(userPassword);
fetch(scriptUrl, {
  method: 'POST',
  body: JSON.stringify({ passwordHash })
});

// SERVER SIDE - Verify in Apps Script
// Source: Official Utilities documentation
function verifyPassword(submittedHash) {
  const properties = PropertiesService.getScriptProperties();
  const storedHash = properties.getProperty('ADMIN_PASSWORD_HASH');

  if (submittedHash === storedHash) {
    return { authenticated: true };
  }
  return { authenticated: false };
}

// Generate stored hash (run once in Apps Script)
function setupPassword() {
  const password = 'your-admin-password';
  const hash = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    password
  );
  const hashHex = hash.map(b => ('00' + (b & 0xFF).toString(16)).slice(-2)).join('');

  PropertiesService.getScriptProperties()
    .setProperty('ADMIN_PASSWORD_HASH', hashHex);
}
```

### Pattern 4: Structured Sheet Access
**What:** Open spreadsheet by ID, access sheet by name, validate existence before operations.

**When to use:** All sheet operations from Web App endpoints.

**Example:**
```javascript
// Source: https://developers.google.com/apps-script/reference/spreadsheet/spreadsheet-app
function getScheduleData() {
  const spreadsheetId = PropertiesService.getScriptProperties()
    .getProperty('SPREADSHEET_ID');

  const ss = SpreadsheetApp.openById(spreadsheetId);
  const scheduleSheet = ss.getSheetByName('Schedule');

  if (!scheduleSheet) {
    throw new Error('Schedule sheet not found');
  }

  // Get all data at once
  const data = scheduleSheet.getDataRange().getValues();

  // First row is headers
  const headers = data[0];
  const rows = data.slice(1);

  // Convert to objects
  return rows.map(row => {
    const obj = {};
    headers.forEach((header, i) => {
      obj[header] = row[i];
    });
    return obj;
  });
}
```

### Pattern 5: Configuration Storage with PropertiesService
**What:** Store configuration like spreadsheet ID, password hash, and settings in PropertiesService instead of hardcoding.

**When to use:** Any configuration that differs between development and production or contains secrets.

**Example:**
```javascript
// Source: https://developers.google.com/apps-script/guides/properties
// Setup configuration (run once)
function setupConfig() {
  const scriptProperties = PropertiesService.getScriptProperties();
  scriptProperties.setProperties({
    'SPREADSHEET_ID': 'abc123def456',
    'ADMIN_PASSWORD_HASH': 'generated-hash-here',
    'APP_VERSION': '1.0.0'
  });
}

// Access configuration
function getConfig() {
  const properties = PropertiesService.getScriptProperties();
  return {
    spreadsheetId: properties.getProperty('SPREADSHEET_ID'),
    passwordHash: properties.getProperty('ADMIN_PASSWORD_HASH'),
    version: properties.getProperty('APP_VERSION')
  };
}

// Update single property
function updateVersion(newVersion) {
  PropertiesService.getScriptProperties()
    .setProperty('APP_VERSION', newVersion);
}
```

### Anti-Patterns to Avoid

- **Using application/json without doOptions:** Browsers will send OPTIONS preflight which Apps Script can't handle without doOptions(). Use text/plain or implement doOptions().
- **Cell-by-cell operations:** Never use getValue()/setValue() in loops. Always batch with getValues()/setValues().
- **Hardcoded configuration:** Never hardcode spreadsheet IDs or secrets in code. Use PropertiesService.
- **Plain-text passwords:** Never send passwords unhashed. Always hash client-side before transmission.
- **Ignoring execution limits:** Apps Script has 6-minute execution limit. For large operations, break into smaller chunks.
- **Assuming zero latency:** Cold start can be 2-3 seconds. Design UI to show loading states.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Password hashing | Custom hash algorithms | Web Crypto API (client) + Utilities.computeDigest (server) | Cryptographic primitives are hard to implement correctly; use browser/platform native methods |
| CORS headers | Complex middleware systems | doOptions() + ContentService.setHeaders() | Apps Script has specific CORS limitations; follow established patterns |
| Duplicate detection | Manual array comparisons | Sheet formulas or indexed lookups | Server-side conflict detection should use efficient algorithms; O(n²) loops hit execution limits |
| Authentication tokens | Custom JWT implementation | Simple session tokens in PropertiesService | Apps Script doesn't have crypto libraries for JWT; shared password auth is sufficient for use case |
| Data validation | Try-catch everything | Sheet data validation + server-side checks | Google Sheets has built-in validation; leverage it for data quality |
| Retry logic | Custom exponential backoff | Apps Script's native retry for UrlFetch | Apps Script has built-in retry mechanisms for external services |

**Key insight:** Apps Script is a constrained environment (6-minute limit, no npm packages, synchronous execution). Use built-in services (Utilities, ContentService, SpreadsheetApp, PropertiesService) instead of reimplementing functionality. Leverage Google Sheets' native features (formulas, data validation) to reduce server-side processing.

## Common Pitfalls

### Pitfall 1: CORS Preflight Failure
**What goes wrong:** Browser sends OPTIONS request before POST, Apps Script returns 405 Method Not Allowed, frontend shows CORS error.

**Why it happens:** Apps Script Web Apps only handle GET and POST by default. Browsers send OPTIONS for CORS preflight when using application/json.

**How to avoid:** Implement doOptions() function that returns ContentService with CORS headers, OR use text/plain MIME type in fetch requests (avoids preflight for "simple requests").

**Warning signs:** Console shows "Access to fetch at '...' from origin '...' has been blocked by CORS policy" and "Response to preflight request doesn't pass access control check".

### Pitfall 2: Hitting 6-Minute Execution Limit
**What goes wrong:** Apps Script terminates execution mid-operation, data partially written, error returned to client.

**Why it happens:** Cell-by-cell operations, complex calculations, or large dataset processing exceeds 6-minute hard limit.

**How to avoid:** Batch all operations, minimize external API calls, use CacheService for repeated data, break large operations into chunks with continuation tokens.

**Warning signs:** Script timeout errors, "Exceeded maximum execution time" messages, operations that worked with small datasets failing with production data.

### Pitfall 3: Cold Start Latency on First Request
**What goes wrong:** First API request takes 2-3 seconds even for simple operations. Users report slow app performance.

**Why it happens:** Apps Script runs in shared infrastructure. First invocation after idle period requires container startup.

**How to avoid:** Accept 2-3 second cold start as architectural limitation. Show loading states in UI. Deploy in production mode (not /dev). Consider "keep-alive" ping for high-traffic periods.

**Warning signs:** First request after inactivity much slower than subsequent requests, users complaining about initial load time.

### Pitfall 4: PropertiesService Size Limits
**What goes wrong:** setProperty() fails silently or throws error when storing large datasets.

**Why it happens:** Individual properties limited to ~500KB, total storage 512KB across all properties.

**How to avoid:** Use PropertiesService only for configuration and small data. Store large datasets in Sheets. For data between 9KB-500KB, split into chunks or use CacheService temporarily.

**Warning signs:** Properties not persisting, "Exceeded maximum property size" errors, data truncation.

### Pitfall 5: Shared Password Security Without Rate Limiting
**What goes wrong:** Brute force attacks possible against shared password endpoint without throttling.

**Why it happens:** Apps Script doesn't have built-in rate limiting or request throttling.

**How to avoid:** Implement simple rate limiting with PropertiesService (track failed attempts by IP or session), use strong password (20+ characters), monitor logs for repeated failures, accept risk for low-value volunteer app.

**Warning signs:** Large number of authentication failures in logs, suspicious access patterns.

### Pitfall 6: Sheet Structure Changes Breaking Code
**What goes wrong:** Code references columns by index (A=0, B=1), admin reorders columns, code reads wrong data.

**Why it happens:** Hard-coded column indices are brittle when sheet structure changes.

**How to avoid:** Read header row, map column names to indices dynamically, reference by name not position. Document expected sheet structure in Config tab.

**Warning signs:** Data appearing in wrong fields, type errors when expecting numbers but getting strings, sudden data mismatches after "minor" sheet edits.

### Pitfall 7: Forgetting Data Type Conversion
**What goes wrong:** Dates stored as strings, numbers treated as text, comparisons fail, sorting breaks.

**Why it happens:** Sheets stores everything as string by default. Apps Script's getValues() returns values as-is without type coercion.

**How to avoid:** Explicitly convert types when reading from sheets: new Date(value), Number(value), String(value). Use sheet formatting to enforce types.

**Warning signs:** Date sorting not working, numeric comparisons returning wrong results, "1" + "1" = "11" instead of 2.

### Pitfall 8: Not Handling Null/Undefined from Empty Cells
**What goes wrong:** Code throws "Cannot read property X of undefined" when accessing data from empty cells.

**Why it happens:** Empty cells return empty string "" or null, code expects object or array.

**How to avoid:** Validate data existence before accessing properties. Use optional chaining (?.), provide defaults (value || defaultValue), filter out empty rows.

**Warning signs:** Intermittent errors when sheet has blank rows, errors appearing/disappearing based on data presence.

## Code Examples

Verified patterns from official sources:

### Reading Sheet Data with Headers
```javascript
// Source: https://developers.google.com/apps-script/reference/spreadsheet/spreadsheet-app
function readScheduleData() {
  const ss = SpreadsheetApp.openById(
    PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')
  );
  const sheet = ss.getSheetByName('Schedule');

  // Batch read - get all data at once
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const rows = data.slice(1);

  // Convert to objects with header keys
  return rows
    .filter(row => row[0]) // Skip empty rows
    .map(row => {
      const obj = {};
      headers.forEach((header, i) => {
        obj[header] = row[i];
      });
      return obj;
    });
}
```

### Writing Schedule Assignments (Batch)
```javascript
// Source: https://developers.google.com/apps-script/guides/support/best-practices
function saveScheduleAssignments(assignments) {
  const ss = SpreadsheetApp.openById(
    PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')
  );
  const sheet = ss.getSheetByName('Schedule');

  // Get existing data to preserve structure
  const existingData = sheet.getDataRange().getValues();
  const headers = existingData[0];

  // Find column indices
  const fieldCol = headers.indexOf('Field');
  const timeCol = headers.indexOf('Time');
  const divisionCol = headers.indexOf('Division');

  // Build update array
  const updates = [];
  assignments.forEach(assignment => {
    // Find row by request ID or other identifier
    const rowIndex = findRowIndex(existingData, assignment.requestId);
    if (rowIndex > 0) { // Skip header row
      updates.push({
        range: sheet.getRange(rowIndex + 1, fieldCol + 1, 1, 3),
        values: [[assignment.field, assignment.time, assignment.division]]
      });
    }
  });

  // Execute all updates at once
  updates.forEach(update => {
    update.range.setValues(update.values);
  });

  return { success: true, updated: updates.length };
}
```

### Client-Side Password Hashing with Web Crypto API
```javascript
// Source: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest
async function authenticateUser(password) {
  // Hash password client-side
  const msgUint8 = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const passwordHash = hashArray
    .map(b => ('00' + b.toString(16)).slice(-2))
    .join('');

  // Send hash to server
  const response = await fetch(SCRIPT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'authenticate',
      passwordHash
    })
  });

  const result = await response.json();
  return result.authenticated;
}
```

### Server-Side Hash Comparison
```javascript
// Source: https://developers.google.com/apps-script/reference/utilities/utilities
function verifyAuthentication(passwordHash) {
  const properties = PropertiesService.getScriptProperties();
  const storedHash = properties.getProperty('ADMIN_PASSWORD_HASH');

  if (!storedHash) {
    throw new Error('Admin password not configured');
  }

  // Simple comparison (constant-time not critical for shared password)
  if (passwordHash === storedHash) {
    // Generate simple session token
    const sessionToken = Utilities.getUuid();
    const expiresAt = Date.now() + (24 * 60 * 60 * 1000); // 24 hours

    // Store session
    PropertiesService.getUserProperties().setProperty(
      'session_' + sessionToken,
      expiresAt.toString()
    );

    return {
      authenticated: true,
      token: sessionToken
    };
  }

  return { authenticated: false };
}
```

### Conflict Detection Before Write
```javascript
// Source: Apps Script best practices
function detectConflicts(newAssignments) {
  const ss = SpreadsheetApp.openById(
    PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')
  );
  const sheet = ss.getSheetByName('Schedule');

  // Batch read existing schedule
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const rows = data.slice(1);

  // Build time-field index
  const timeFieldIndex = {};
  rows.forEach(row => {
    const time = row[headers.indexOf('Time')];
    const field = row[headers.indexOf('Field')];
    const key = `${time}|${field}`;
    if (!timeFieldIndex[key]) {
      timeFieldIndex[key] = [];
    }
    timeFieldIndex[key].push(row);
  });

  // Check for conflicts
  const conflicts = [];
  newAssignments.forEach(assignment => {
    const key = `${assignment.time}|${assignment.field}`;
    const existing = timeFieldIndex[key] || [];

    if (existing.length > 0) {
      conflicts.push({
        assignment,
        existingAssignments: existing
      });
    }
  });

  return conflicts;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| HtmlService.createHtmlOutputFromFile() for APIs | ContentService with JSON | ~2014-2015 | ContentService is the standard for API responses; HtmlService for UI only |
| application/json without CORS handling | text/plain or doOptions() + headers | Ongoing issue | Must explicitly handle CORS; no automatic support |
| SHA-1 for password hashing | SHA-256 minimum | ~2017 security update | SHA-1 deprecated for security; use SHA-256 or stronger |
| Manual JSON parsing with eval() | JSON.parse() | ~2011 | eval() is security risk; always use JSON.parse() |
| ScriptDb (deprecated) | Sheets or external DB | 2014 | ScriptDb removed; Sheets is standard for Apps Script data storage |
| Execution limit: 5 minutes | Execution limit: 6 minutes | 2020 | Slight increase but still hard limit; batch operations critical |
| Consumer: 20k UrlFetch/day | Consumer: 20k, Workspace: 100k | Current | Workspace accounts get 5x quota for external API calls |

**Deprecated/outdated:**
- **ScriptDb:** Removed in 2014. Use Google Sheets, external database, or Firebase.
- **SHA-1 for passwords:** Vulnerable to collision attacks. Minimum SHA-256, prefer bcrypt/PBKDF2 for production.
- **UiApp:** Deprecated in favor of HtmlService for custom UIs.
- **XML Service for SOAP:** Still exists but REST APIs are modern standard.

## Open Questions

1. **Session token expiration and renewal**
   - What we know: PropertiesService can store session tokens with expiration timestamps
   - What's unclear: Best practice for token renewal without requiring re-authentication every 24 hours
   - Recommendation: Start with 24-hour sessions, implement refresh tokens if user feedback indicates friction

2. **Optimal batch size for large datasets**
   - What we know: 6-minute execution limit, batch operations are 10-20x faster than cell-by-cell
   - What's unclear: Exact threshold where batch size becomes counterproductive (memory vs time tradeoff)
   - Recommendation: Start with reading/writing full sheets (under 1000 rows should be fine), monitor execution time, chunk if approaching limits

3. **Rate limiting implementation strategy**
   - What we know: Apps Script has no built-in rate limiting, PropertiesService could track attempts
   - What's unclear: Whether PropertiesService writes during rate limit tracking will slow down legitimate requests
   - Recommendation: Implement simple counter (5 failed attempts per 15 minutes), log failures for monitoring, accept that determined attacker could still brute-force

4. **Handling concurrent writes from multiple admins**
   - What we know: Google Sheets handles concurrent edits automatically at cell level
   - What's unclear: Whether Apps Script's batch setValues() operations can create race conditions
   - Recommendation: Implement last-write-wins for Phase 1, add optimistic locking with version numbers if conflicts occur in practice

5. **Client-side hashing algorithm compatibility**
   - What we know: Web Crypto API SHA-256 available in all modern browsers since 2020
   - What's unclear: Whether SHA-256 output from Web Crypto API matches Utilities.computeDigest() format
   - Recommendation: Test hash compatibility during implementation, both produce hex strings but verify format matches

## Sources

### Primary (HIGH confidence)
- [Web Apps | Apps Script | Google for Developers](https://developers.google.com/apps-script/guides/web) - Official guide for doGet/doPost, deployment, permissions
- [Content Service | Apps Script | Google for Developers](https://developers.google.com/apps-script/guides/content) - ContentService MIME types and response formatting
- [Quotas for Google Services | Apps Script | Google for Developers](https://developers.google.com/apps-script/guides/services/quotas) - Execution limits, daily quotas (updated 2026)
- [Properties Service | Apps Script | Google for Developers](https://developers.google.com/apps-script/guides/properties) - Configuration storage, size limits, security
- [Best Practices | Apps Script | Google for Developers](https://developers.google.com/apps-script/guides/support/best-practices) - Batch operations, performance optimization
- [Class Utilities | Apps Script | Google for Developers](https://developers.google.com/apps-script/reference/utilities/utilities) - computeDigest() for SHA-256 hashing
- [Class SpreadsheetApp | Apps Script | Google for Developers](https://developers.google.com/apps-script/reference/spreadsheet/spreadsheet-app) - openById, getSheetByName patterns
- [SubtleCrypto: digest() method - Web APIs | MDN](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest) - Web Crypto API SHA-256 implementation

### Secondary (MEDIUM confidence)
- [Fixing CORS Errors in Google Apps Script | Lambda IITH](https://iith.dev/blog/app-script-cors/) - Complete CORS implementation with doOptions() (verified against official docs)
- [Benchmark: Reading and Writing Spreadsheet using Google Apps Script](https://gist.github.com/tanaikech/d102c9600ba12a162c667287d2f20fe4) - Performance comparison of batch vs cell-by-cell operations
- [Google Apps Script Quotas & Workarounds (2026) | FolderPal](https://folderpal.io/articles/google-apps-script-quotas-and-workarounds-2026-breaking-limits-on-drive-automation) - 2026 quota updates confirming 6-minute limit
- [User Authentication in Google Apps Script web apps | bpwebs.com](https://www.bpwebs.com/user-authentication-in-google-apps-script-web-apps/) - Authentication patterns and session management
- [How to Use Hash Functions in Google Sheets: SHA256, MD5, and Beyond](https://knowledge.buka.sh/how-to-use-hash-functions-in-google-sheets-sha256-md5-and-beyond/) - Utilities.computeDigest() examples
- [Report: Specification of Properties Service for Google Apps Script | Kanshi Tanaike](https://medium.com/google-cloud/report-specification-of-properties-service-for-google-apps-script-198c487f3896) - PropertiesService size limits and performance

### Tertiary (LOW confidence - community discussions)
- [Struggling with CORS in Google Apps Script? Here's the Fix | Diya Vijay](https://diyavijay.medium.com/struggling-with-cors-in-google-apps-script-heres-the-fix-e3eec09f07dd) - Alternative CORS approaches
- [Google Apps Script Community discussions on doGet/doPost](https://groups.google.com/g/google-apps-script-community/) - Various threads on routing, performance, CORS issues
- [Apps Script cold start latency discussions](https://groups.google.com/g/google-apps-script-community/c/M0UHwkNKYUE) - Community reports on performance

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official Google documentation confirms all built-in services and capabilities
- Architecture: MEDIUM-HIGH - Official patterns documented, CORS workaround verified across multiple sources
- Pitfalls: MEDIUM - Combination of official documentation, benchmarks, and consistent community reports

**Research date:** 2026-02-09
**Valid until:** 2026-03-09 (30 days) - Apps Script is stable platform with infrequent breaking changes. Quota limits and API surface area rarely change. CORS patterns established for several years.
