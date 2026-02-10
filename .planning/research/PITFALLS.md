# Pitfalls Research

**Domain:** Scheduling Applications with React + Google Sheets
**Researched:** 2026-02-09
**Confidence:** HIGH (based on training data about React, Google Apps Script, and common scheduling app patterns)

## Critical Pitfalls

### Pitfall 1: Google Apps Script CORS Restrictions

**What goes wrong:**
React frontend makes fetch/axios requests to Google Apps Script Web App endpoints and receives CORS errors. Browser blocks the response even when the Apps Script returns data successfully. This completely breaks the integration between frontend and backend.

**Why it happens:**
Google Apps Script Web Apps do not support proper CORS headers. When returning JSON with `ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON)`, browsers enforce CORS and block cross-origin requests. Developers assume Apps Script is like any other REST API.

**How to avoid:**
- Use `ContentService.MimeType.TEXT` (text/plain) instead of `ContentService.MimeType.JSON`
- Return JSON string with text/plain content type: `ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.TEXT)`
- Parse the response as JSON on the frontend: `const data = JSON.parse(await response.text())`
- NEVER use application/json content type from Apps Script

**Warning signs:**
- Console shows CORS policy errors mentioning "Access-Control-Allow-Origin"
- Network tab shows request completed (200 status) but response is blocked
- Apps Script logs show successful execution but frontend receives errors
- Works in Postman/curl but fails in browser

**Phase to address:**
Phase 1: API Setup - Must be implemented correctly from the start. Retrofitting later means rewriting all API calls.

---

### Pitfall 2: Naive Conflict Detection Allowing Double-Booking

**What goes wrong:**
Calendar allows admins to drag events onto times that are already occupied. Multiple teams get assigned to the same field at the same time. Parents see conflicting schedules. Data integrity is compromised from day one.

**Why it happens:**
Developers implement drag-and-drop first, then try to "add validation later." By the time conflict detection is attempted, the state management is too complex and edge cases are everywhere. Common mistake: only checking exact time matches (`startTime === existingTime`) instead of time range overlaps.

**How to avoid:**
- Implement conflict detection BEFORE implementing drag-and-drop
- Write a pure function that checks if two time ranges overlap:
  ```javascript
  function hasConflict(event1, event2) {
    return event1.start < event2.end && event1.end > event2.start;
  }
  ```
- Check conflicts across multiple dimensions: field/location, team (team can't be in two places), coach availability
- Block the drag operation at the UI level, don't just show a warning after the fact
- Write tests for edge cases: same start time, same end time, partial overlap, complete containment

**Warning signs:**
- Calendar UI allows dragging without any validation feedback
- Conflict checks happen on save instead of on drag
- Only checking `startTime === otherStartTime` (misses overlaps)
- No visual feedback showing conflicting events while dragging

**Phase to address:**
Phase 2: Calendar Drag-Drop - Must be core logic, not an afterthought. Write conflict detection first, then enable dragging only when conflicts are prevented.

---

### Pitfall 3: Optimistic UI Updates Without Rollback Strategy

**What goes wrong:**
User drags an event to new time. UI updates immediately. Save to Google Sheets fails (network error, quota exceeded, concurrent edit). UI now shows incorrect data. User thinks save succeeded. Schedule is corrupted with phantom events.

**Why it happens:**
Developers implement optimistic updates for better UX ("feels faster") but don't implement the harder part: rolling back on failure. The "update state → call API → handle error" pattern is incomplete without "→ revert state if API fails."

**How to avoid:**
- Store previous state before optimistic update:
  ```javascript
  const previousEvents = [...events];
  setEvents(newEvents); // optimistic
  try {
    await saveToSheets(newEvents);
  } catch (error) {
    setEvents(previousEvents); // rollback
    showError("Save failed. Changes reverted.");
  }
  ```
- Show loading state during save (spinner on the moved event)
- Consider pessimistic updates for critical operations (wait for API success before updating UI)
- Implement retry logic for transient failures
- Add a "last saved" timestamp to detect stale data

**Warning signs:**
- State updates happen before API calls, not after
- No try/catch blocks around API calls
- No error handling that reverts state
- Users report "changes disappeared" or "schedule is wrong"
- No visual indicator during save operation

**Phase to address:**
Phase 2: Calendar Drag-Drop - Must be implemented alongside optimistic updates. Don't implement optimistic updates without rollback.

---

### Pitfall 4: Google Sheets Row Iteration Performance Degradation

**What goes wrong:**
Apps Script uses `getRange('A2:Z').getValues()` to read all rows, then iterates with `.forEach()` to find specific records. Works fine with 50 events. Takes 5+ seconds with 200+ events. Times out with 500+ events. Cold starts become unusable.

**Why it happens:**
Treating Google Sheets like a database and using linear search patterns. Developers come from SQL background and translate "SELECT * WHERE" directly to "read all rows, filter in code." Each `getRange()` call is expensive; nested loops multiply the cost.

**How to avoid:**
- Read entire sheet once: `const data = sheet.getDataRange().getValues()`
- Build lookup structures: `const eventById = Object.fromEntries(data.map(row => [row[0], row]))`
- Batch writes: collect all changes, write once with `setValues()`
- Use column indices, not searching: know that column A is ID, column B is date, etc.
- Consider data structure: separate sheets for current vs. archived events
- Cache frequently accessed data with CacheService for 5-10 minutes

**Warning signs:**
- Multiple `getRange()` calls in a single request handler
- Nested loops over sheet data
- Reading entire sheet to update one row
- No caching strategy for read-heavy operations
- Cold start times over 2 seconds

**Phase to address:**
Phase 1: API Setup - Design data access patterns upfront. Bad patterns compound as features are added.

---

### Pitfall 5: Shared Password Authentication Sending Plain JSON

**What goes wrong:**
Admin password is sent to Apps Script via POST body: `{ password: "soccer2024" }`. Anyone with browser dev tools open can see the password. Compromised password means anyone can modify the schedule. No way to revoke access without updating and redeploying code.

**Why it happens:**
Developers need "simple auth" for MVP and implement the simplest possible solution. Google Apps Script doesn't have built-in session management. Proper auth seems "too complex for a small project." Security is deferred to "later phases."

**How to avoid:**
- Minimum: Hash password on client before sending: `sha256(password + salt)` where salt is in code
- Better: Use Google Apps Script's built-in `Session.getActiveUser()` and deploy as "Execute as: User" instead of shared password
- Best: OAuth with Google identity: only specific Google accounts (admins) can access write endpoints
- Never log passwords in Apps Script Logger
- Separate read-only public endpoints from write endpoints with auth
- Consider time-limited tokens instead of long-lived passwords

**Warning signs:**
- Password visible in Network tab request body
- Same password for all admins (no individual accountability)
- Password hardcoded in frontend or backend
- No distinction between read and write permissions
- "We'll add proper auth later" (never happens)

**Phase to address:**
Phase 1: API Setup - Security must be foundational. Retrofit is expensive and risky.

---

### Pitfall 6: Race Conditions from Concurrent Edits

**What goes wrong:**
Two admins open the app simultaneously. Admin A moves Event 1 to 9am. Admin B moves Event 2 to 9am. Both saves succeed. Now two events at 9am. Conflict detection ran on stale data. Both admins see different states.

**Why it happens:**
Frontend checks conflicts against local state. By the time API request reaches Google Sheets, another edit has already modified the data. No server-side validation. Apps Script processes requests independently without coordination.

**How to avoid:**
- Implement server-side conflict detection in Apps Script:
  ```javascript
  function validateAndSave(newEvent, clientTimestamp) {
    const currentData = sheet.getDataRange().getValues();
    const serverTimestamp = getLastModified();
    if (serverTimestamp > clientTimestamp) {
      return { error: "Data changed, please refresh" };
    }
    // Check conflicts against current data, not client data
    if (hasConflict(newEvent, currentData)) {
      return { error: "Conflict detected" };
    }
    // Save with timestamp
    saveEvent(newEvent, Date.now());
  }
  ```
- Send client timestamp with each save request
- Compare server timestamp; reject if stale
- Force client to refresh and retry
- Consider optimistic locking: version number in each row

**Warning signs:**
- Conflict detection only runs in frontend
- No timestamp or version tracking on events
- No "data has changed" errors ever appear (means no checking)
- Multiple users report conflicting data after simultaneous edits

**Phase to address:**
Phase 3: Multi-User Support - Can defer for MVP with single admin, but plan for it. Adding later requires API redesign.

---

### Pitfall 7: Mobile Calendar UX Breaking on Small Screens

**What goes wrong:**
Desktop calendar with drag-and-drop looks great. On mobile, events are tiny, hit targets are too small, dragging is awkward, and horizontal scrolling is required. Parents can't view schedules on phones. 60%+ of users affected.

**Why it happens:**
Developers build on desktop, test on desktop, ship on desktop. "Mobile responsive" means "doesn't crash" not "actually usable." Drag-and-drop libraries assume mouse interaction. Touch events behave differently.

**How to avoid:**
- Design mobile-first for public read-only view
- Use different layouts for mobile vs. desktop:
  - Desktop: Week grid with drag-and-drop
  - Mobile: List view with date sections
- Test on actual phones, not just browser resize
- Use touch-friendly libraries (react-dnd has touch backend, but need to configure)
- Make admin view desktop-only (admins use computers); public view mobile-optimized
- Minimum touch target size: 44x44px (Apple) or 48x48dp (Android)

**Warning signs:**
- Calendar library documentation only shows desktop screenshots
- No mobile breakpoint logic in calendar component
- Testing only done via browser DevTools responsive mode
- No touch event handlers for drag operations
- Hit targets smaller than 40px

**Phase to address:**
Phase 4: Public View - Must be mobile-first since parents are primary users. Admin view can remain desktop-only.

---

### Pitfall 8: State Management Complexity Explosion

**What goes wrong:**
Initial app uses `useState` for events array. Add filters: new state. Add drag preview: new state. Add undo: new state. Add multi-select: new state. Now 10+ useState hooks with interdependencies. Bugs everywhere: stale closures, infinite render loops, state out of sync.

**Why it happens:**
Starting simple with `useState` is correct for MVP. But as features grow, developers keep adding more `useState` instead of refactoring to a proper state management solution. Each feature adds 2-3 more state variables. Dependencies between states create bugs.

**How to avoid:**
- Plan state management architecture upfront for 5+ state entities
- For 3+ related state values, use `useReducer`:
  ```javascript
  const [state, dispatch] = useReducer(calendarReducer, initialState);
  // state: { events, filters, selection, dragState }
  ```
- Consider Zustand or Jotai for global state (lighter than Redux)
- If using Context, split into multiple contexts (events vs. UI state)
- Don't lift state to root if only 2-3 components need it
- Use React Query or SWR for server state (separate from UI state)

**Warning signs:**
- More than 5 `useState` hooks in one component
- Props drilling through 3+ levels
- Same state value duplicated in multiple components
- Bugs related to "stale state" or "component not re-rendering"
- Difficulty explaining what state lives where

**Phase to address:**
Phase 2: Calendar Drag-Drop - Choose state management before drag-drop complexity. Refactoring from useState to useReducer later is painful.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Skipping server-side validation | Faster initial development | Data corruption, security vulnerabilities | Never - server validation is mandatory |
| Hardcoded field/team lists instead of data-driven | No admin UI needed | Every change requires code deploy | Only if list truly never changes (rare) |
| Single Google Sheet for all data | Simple data model | Performance degrades, hard to query | Small scale (<100 events, <20 teams) |
| Global loading state instead of per-operation | Easier to implement | Bad UX: entire app locks during one save | MVP only, refactor by Phase 3 |
| No event versioning/audit log | Less data storage | No way to recover from mistakes | MVP only if single admin, not production |
| Inline styles instead of CSS classes | Faster to write | Impossible to theme, poor performance | Never - use CSS modules or styled-components |
| Mock data instead of real Sheets during dev | Faster local dev | Integration bugs found late | Acceptable if have staging Sheets environment |

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Google Apps Script API | Using application/json MIME type | Use text/plain MIME type, parse JSON manually |
| Apps Script deployment | Deploying as "Execute as: Me" | Deploy as "Execute as: User" for auth, or "Me" with proper CORS workaround |
| Apps Script quotas | Ignoring 6-minute execution limit | Batch operations, use time-based triggers for long tasks |
| Sheets date handling | Treating date columns as strings | Convert Sheets serial dates: `new Date((value - 25569) * 86400 * 1000)` |
| Apps Script caching | Not using CacheService | Cache read-heavy data for 5-10 minutes to avoid quota limits |
| Concurrent requests | No request queuing | Apps Script processes concurrently; implement locking via PropertiesService |
| Authentication | Sending credentials in GET params | Use POST body, hash/encrypt sensitive data |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Reading entire sheet on every request | Cold starts >2s, timeout errors | Read once, cache with CacheService, use conditional reads | >200 rows or >10 columns |
| Creating new Date() in render | UI feels sluggish, high CPU | Memoize date parsing, use useMemo | Rendering >50 calendar events |
| Inline conflict checking during render | Calendar lags during drag | Move conflict detection to event handler, debounce | >30 events on screen |
| Not virtualizing calendar grid | Scroll stutters, memory issues | Use react-window or virtuoso for large lists | >100 events or >7 day view |
| Fetching full schedule on every route | Slow navigation, excessive API calls | Load once, store in state/cache, refresh on stale | >50 events or <10Mbps connection |
| Re-rendering entire calendar on single event change | Lag after every drag | Memoize event components with React.memo | >50 events rendered |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Public write access to admin endpoints | Anyone can modify schedule | Separate read/write endpoints, require auth on write |
| Exposing Apps Script URL in frontend code | Direct API access without app | Expected - secure via Apps Script auth, not obscurity |
| No rate limiting on save operations | Malicious/accidental DOS | Implement request throttling in Apps Script with CacheService |
| Logging sensitive data in Apps Script Logger | Logs visible to sheet owner | Never log passwords, use generic error messages |
| Allowing HTML in event names/descriptions | XSS vulnerability | Sanitize all user input, use textContent not innerHTML |
| No CSRF protection on state-changing operations | Session hijacking | Use tokens, check referer, require re-auth for sensitive ops |
| Calendar data in localStorage without expiration | Stale data shown indefinitely | Set TTL, validate timestamp, refresh on focus |

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No visual feedback during save | User clicks save, nothing happens, clicks again, duplicate save | Show spinner on save button, disable during request |
| Allowing drag without showing conflicts | User drags, saves, sees error, has to redo | Show red overlay on conflict during drag, block drop |
| No "last saved" indicator | User unsure if changes persisted | Show "Saved at 3:42 PM" message, auto-refresh timestamp |
| Calendar starts at midnight | User has to scroll to find 3-9pm practice times | Default view to relevant time range (3pm-10pm) |
| No empty state message | Blank calendar looks broken | Show "No events scheduled. Drag from the list to add." |
| Error messages: "Error 500" | User doesn't know what to do | "Save failed. Check your internet connection and try again." |
| No keyboard navigation | Accessibility issues, power users frustrated | Arrow keys navigate, Enter to edit, Escape to cancel |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Drag-drop calendar:** Often missing conflict detection - verify overlapping events are prevented, not just warned
- [ ] **Save button:** Often missing error handling - verify failure shows message and reverts UI state
- [ ] **Google Sheets integration:** Often missing server-side validation - verify conflicts checked in Apps Script, not just frontend
- [ ] **Authentication:** Often missing secure password handling - verify password hashed/encrypted, not plain text
- [ ] **Mobile view:** Often missing touch-friendly controls - verify 44px+ hit targets, no horizontal scroll required
- [ ] **Loading states:** Often missing per-operation feedback - verify each async action has visual indicator
- [ ] **Time zone handling:** Often missing or incorrect - verify events display in user's local time, stored consistently
- [ ] **Concurrent edit handling:** Often missing stale data detection - verify timestamp validation on server side

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| CORS errors blocking all API calls | LOW | Update Apps Script to use text/plain MIME type; update frontend to parse text as JSON; redeploy |
| Double-booked events in production | MEDIUM | Add server-side conflict detection; audit existing data for conflicts; manually fix conflicts; notify affected users |
| Corrupted data from race conditions | HIGH | Add server-side timestamp validation; implement optimistic locking; potentially lose recent changes; restore from backup if available |
| Performance degradation at scale | MEDIUM | Implement caching layer; optimize data access patterns; add pagination; consider archiving old events |
| Compromised admin password | HIGH | Rotate password; deploy new version; audit all recent changes; consider switching to OAuth |
| Mobile UX unusable | MEDIUM | Build separate mobile view; may require new component library; consider read-only mobile with desktop-only admin |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Apps Script CORS errors | Phase 1: API Setup | Test fetch calls from browser, check Content-Type is text/plain |
| Naive conflict detection | Phase 2: Calendar Drag-Drop | Try to drag event onto occupied time, verify drop is blocked |
| Optimistic updates without rollback | Phase 2: Calendar Drag-Drop | Simulate API failure, verify UI reverts to previous state |
| Poor Sheets performance | Phase 1: API Setup | Load 200+ events, verify <2s response time including cold start |
| Insecure password handling | Phase 1: API Setup | Check Network tab, verify password not visible in request |
| Race conditions from concurrent edits | Phase 3: Multi-User Support | Two browsers, simultaneous edits, verify conflict detected |
| Mobile UX issues | Phase 4: Public View | Test on actual phone, verify no horizontal scroll, 44px+ hit targets |
| State management explosion | Phase 2: Calendar Drag-Drop | Code review: if >5 useState in calendar component, refactor to useReducer |

## Sources

**Note:** WebSearch was not available for this research session. Findings are based on training data knowledge of:
- React patterns and common anti-patterns (HIGH confidence)
- Google Apps Script CORS limitations and workarounds (HIGH confidence - well-documented issue)
- Drag-and-drop calendar UX patterns (HIGH confidence)
- Conflict detection algorithms (HIGH confidence)
- Mobile responsive design best practices (HIGH confidence)

**Recommended verification:**
- Google Apps Script official documentation on CORS and MIME types
- React documentation on useReducer vs useState tradeoffs
- Google Apps Script quotas and limitations documentation
- Specific drag-and-drop library documentation (react-dnd, dnd-kit) for chosen solution

---
*Pitfalls research for: Denton Soccer Association Scheduler*
*Researched: 2026-02-09*
