# Technology Stack

**Project:** Denton Soccer Association Scheduler
**Researched:** 2026-02-09
**Confidence:** MEDIUM-LOW (training data only, external sources unavailable)

## Executive Summary

This stack research is based solely on training data (knowledge cutoff January 2025) as external verification sources (WebSearch, WebFetch, Context7) were unavailable. All recommendations should be validated against current documentation before implementation.

**Validation priority:** Verify library versions, licensing models, and API stability before proceeding.

## Recommended Stack

### Core Framework
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| React | ^19.2.0 (INSTALLED) | UI framework | Industry standard, excellent ecosystem, React 19 introduces optimizations for concurrent rendering | HIGH (already installed) |
| Vite | ^7.2.4 (INSTALLED) | Build tool | Fast dev server, optimized builds, better DX than CRA, native ESM support | HIGH (already installed) |
| TypeScript | ^5.7.x | Type safety | Critical for complex scheduling logic, reduces runtime errors, better IDE support | MEDIUM (standard practice, version estimate) |

### Calendar & Scheduling
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| react-big-calendar | ^1.15.x | Calendar UI | Zero-cost, MIT license, good React integration, supports custom views, proven in production | LOW (version/status unverified) |
| @dnd-kit/core | ^6.3.x | Drag-and-drop primitives | Modern, accessible, framework-agnostic, better performance than react-dnd | LOW (version unverified) |
| @dnd-kit/sortable | ^8.0.x | Sortable lists | Works with dnd-kit core, needed for time slot reordering | LOW (version unverified) |
| date-fns | ^4.1.x | Date utilities | Tree-shakeable, immutable, TypeScript-first, smaller bundle than moment.js | LOW (version unverified) |

**ALTERNATIVE CONSIDERED:** FullCalendar
- **Why NOT recommended:** Premium license required for resource scheduling features (timegrid with resources), violates zero-cost constraint
- **When to reconsider:** If budget becomes available, FullCalendar offers superior UX and docs

### UI Components
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| @mantine/core | ^7.x.x | Component library | Already chosen by project. Modern, accessible, good TypeScript support, comprehensive component set | LOW (validate calendar integration) |
| @mantine/hooks | ^7.x.x | React hooks | Complements Mantine core, provides useful hooks for modals, forms, etc | LOW |
| @mantine/dates | ^7.x.x | Date pickers | Mantine's date components, integrates with date-fns, needed for schedule filters | LOW (verify exists) |

**VALIDATION NEEDED:** Mantine's calendar components are NOT full scheduling calendars. Confirm @mantine/dates provides sufficient date picking, not scheduling views. May need custom integration with react-big-calendar.

### State Management
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| zustand | ^5.0.x | Global state | Already chosen. Lightweight (1KB), simpler than Redux, no boilerplate, good for medium complexity | MEDIUM (good fit for project) |
| immer | ^10.x.x | Immutable updates | Simplifies nested state updates, Zustand compatible, reduces bugs in schedule mutations | LOW (version unverified) |

**VALIDATION:** Zustand is appropriate for this use case (single admin editing, optimistic updates to Google Sheets). For multi-user real-time collaboration, would need different architecture.

### Backend Integration
| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Google Apps Script | N/A (Google managed) | Backend API | Required by project constraints, free tier sufficient for this scale | HIGH |
| Google Sheets API | V4 | Data persistence | Locked to Google Workspace per constraints | HIGH |

**Apps Script Patterns:**
- Deploy as Web App with `doGet()` for public read-only view
- Deploy with `doPost()` for admin write operations
- Use `ContentService.createTextOutput()` with JSON for API responses
- CORS handled automatically by Apps Script Web App deployment
- Authentication via Google account (built-in, no third-party auth needed)

### Supporting Libraries
| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| react-error-boundary | ^4.x.x | Error handling | Graceful error recovery in calendar views | LOW |
| @tanstack/react-query | ^5.x.x | Server state caching | Cache Google Sheets reads, optimistic updates, retry logic | LOW (may be overkill) |
| zod | ^3.x.x | Runtime validation | Validate Google Sheets data shape, type safety at runtime | MEDIUM |

**ALTERNATIVE for @tanstack/react-query:**
- Custom fetch wrapper with Zustand may be simpler for this use case
- React Query adds 50KB+ bundle size
- Recommended ONLY if complex caching/invalidation needed

### Development Tools
| Tool | Version | Purpose | Notes | Confidence |
|------|---------|---------|-------|------------|
| ESLint | ^9.39.1 (INSTALLED) | Linting | Already configured | HIGH |
| Prettier | ^3.x.x | Code formatting | Standard pairing with ESLint | MEDIUM |
| @testing-library/react | ^16.x.x | Component testing | If testing is prioritized | LOW (version guess) |
| vitest | ^3.x.x | Test runner | Fast, Vite-native alternative to Jest | LOW (version guess) |

## Installation

```bash
# Core additions (validate versions first)
npm install @mantine/core @mantine/hooks @mantine/dates
npm install zustand immer
npm install react-big-calendar date-fns
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npm install zod

# Optional: Advanced server state
npm install @tanstack/react-query

# Dev dependencies
npm install -D typescript @types/react-big-calendar
npm install -D prettier eslint-config-prettier
npm install -D vitest @testing-library/react @testing-library/jest-dom
```

## Alternatives Considered

| Category | Recommended | Alternative | Why Not Alternative | Confidence |
|----------|-------------|-------------|---------------------|------------|
| Calendar UI | react-big-calendar | FullCalendar | Premium license for resource views violates zero-cost | MEDIUM |
| Calendar UI | react-big-calendar | react-calendar | Too basic, no scheduling views | MEDIUM |
| Drag-drop | @dnd-kit | react-dnd | dnd-kit is more modern, better performance, accessibility | MEDIUM |
| Drag-drop | @dnd-kit | react-beautiful-dnd | Archived/unmaintained by Atlassian | MEDIUM |
| Date library | date-fns | moment.js | Moment is deprecated, large bundle, mutable API | HIGH |
| Date library | date-fns | dayjs | date-fns has better TypeScript, more functional | LOW |
| State | Zustand | Redux Toolkit | Redux is overkill for this complexity | MEDIUM |
| State | Zustand | Jotai/Recoil | Less mature, similar complexity to Zustand | LOW |
| Backend | Apps Script | Firebase | Violates Google Sheets constraint | HIGH |
| Backend | Apps Script | Supabase | Violates zero-cost + Google Sheets constraint | HIGH |

## What NOT to Use

| Avoid | Why | Use Instead | Confidence |
|-------|-----|-------------|------------|
| moment.js | Deprecated, 289KB minified, mutable API | date-fns or dayjs | HIGH |
| react-beautiful-dnd | Archived by maintainers (Atlassian) | @dnd-kit | HIGH |
| FullCalendar Premium | Resource timeline views require paid license | react-big-calendar | MEDIUM |
| Create React App | Deprecated, slow, Vite is standard | Vite (already using) | HIGH |
| Class components | Legacy React pattern | Function components + hooks | HIGH |
| PropTypes | Runtime type checking only | TypeScript | HIGH |
| Axios | Unnecessary dependency | native fetch API | MEDIUM |

## Stack Patterns by Use Case

### If you need real-time collaboration (NOT current requirement):
- Add WebSockets or Server-Sent Events
- Consider replacing Zustand with Jotai for atomic updates
- Google Apps Script may not be sufficient (6-minute execution limit)
- May need to move to Firebase Realtime Database

### If schedule data exceeds 10,000 rows:
- Google Sheets V4 API batch operations
- Implement virtual scrolling in calendar (react-window)
- Consider pagination or lazy loading strategies
- May hit Google Sheets API quotas (read: 100 req/100 sec/user)

### If offline support needed (NOT current requirement):
- Add service worker for PWA
- IndexedDB for local persistence
- Conflict resolution strategy for offline edits

## Version Compatibility Matrix

| Package | Compatible With | Critical Notes | Confidence |
|---------|-----------------|----------------|------------|
| React 19.x | react-big-calendar ^1.15 | Verify React 19 compatibility (may need beta builds) | LOW |
| React 19.x | @dnd-kit ^6.x | Likely compatible, verify in official docs | LOW |
| Mantine 7.x | date-fns ^4.x | Mantine dates uses date-fns internally | LOW |
| Zustand 5.x | React 19 | Should be compatible, verify concurrent rendering behavior | LOW |
| TypeScript 5.7 | All above | Use strict mode for scheduling logic type safety | MEDIUM |

## Critical Validation Steps

**BEFORE implementation, verify:**

1. **react-big-calendar React 19 support** - May need canary/beta version
2. **Mantine 7.x calendar capabilities** - Does NOT provide scheduling calendar, only date pickers
3. **FullCalendar licensing** - Confirm free tier limitations haven't changed
4. **@dnd-kit current version** - My version numbers may be outdated
5. **Google Apps Script CORS** - Confirm deployment as Web App still bypasses CORS
6. **date-fns vs dayjs** - Benchmark bundle size impact for mobile users

## Google Apps Script Specific Patterns

### Recommended Architecture

```javascript
// Apps Script Web App endpoint structure
function doGet(e) {
  // Public read-only schedule view
  return ContentService.createTextOutput(JSON.stringify(getSchedule()))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  // Admin write operations (requires authentication)
  const data = JSON.parse(e.postData.contents);
  // Validate admin permissions
  // Write to Sheets
  return ContentService.createTextOutput(JSON.stringify({success: true}))
    .setMimeType(ContentService.MimeType.JSON);
}
```

### CORS Handling
- Apps Script Web Apps deployed as "Execute as: Me" + "Who has access: Anyone" handle CORS automatically
- No need for CORS proxy or custom headers
- Fetch from React will work without additional configuration

### Deployment Pattern
1. Deploy Apps Script as Web App
2. Get deployment URL (format: `https://script.google.com/macros/s/{SCRIPT_ID}/exec`)
3. Store URL in Vite environment variables
4. Use deployment URL as API base in React app

### Rate Limits (Google Workspace Free)
- 20,000 URL Fetch calls/day
- 6 minute execution time limit per script run
- 100 MB attachment size limit
- These limits are sufficient for municipal sports scheduling use case

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| Core framework (React/Vite) | HIGH | Already installed, well-established |
| Calendar libraries | LOW | Unable to verify current versions, React 19 compatibility, or licensing |
| UI library (Mantine) | MEDIUM | Reasonable choice, but calendar integration unverified |
| State management (Zustand) | MEDIUM | Good fit for use case, but complexity may be underestimated |
| Apps Script patterns | MEDIUM | Based on training data, but deployment patterns may have changed |
| Version numbers | LOW | All versions are estimates from training data cutoff |

## Risks & Mitigation

### Risk: react-big-calendar React 19 incompatibility
**Likelihood:** Medium
**Impact:** High (blocks calendar development)
**Mitigation:**
- Verify compatibility before adding as dependency
- Test with React 19 in isolated sandbox
- Fallback: Use React 18 if necessary (downgrade)

### Risk: Mantine + react-big-calendar styling conflicts
**Likelihood:** Medium
**Impact:** Medium (requires custom CSS)
**Mitigation:**
- Use CSS modules to isolate calendar styles
- Test calendar + Mantine integration early
- Be prepared to eject Mantine if conflicts are severe

### Risk: Google Apps Script execution limits
**Likelihood:** Low (for current scale)
**Impact:** High (can't save schedules)
**Mitigation:**
- Batch operations to minimize calls
- Implement retry logic for failed saves
- Monitor quota usage in Google Cloud Console

### Risk: Zero-cost hosting limits (GitHub Pages)
**Likelihood:** Low
**Impact:** Low (100GB bandwidth/month sufficient)
**Mitigation:**
- Monitor GitHub Pages usage
- Implement efficient caching headers
- Consider Cloudflare CDN if needed (also free)

## Sources

**All recommendations based on training data (knowledge cutoff January 2025).**

External verification attempted but unavailable:
- WebSearch: Permission denied
- WebFetch: Permission denied
- Context7: Not attempted due to other failures

**Required validation sources:**
- react-big-calendar: https://github.com/jquense/react-big-calendar
- FullCalendar: https://fullcalendar.io/pricing
- @dnd-kit: https://docs.dndkit.com
- Mantine: https://mantine.dev
- Zustand: https://docs.pmnd.rs/zustand
- Google Apps Script: https://developers.google.com/apps-script/guides/web

---
*Stack research for: React scheduling application with Google Sheets backend*
*Researched: 2026-02-09*
*Confidence: MEDIUM-LOW - Requires validation against current documentation*
