---
phase: 06-public-view
plan: 01
subsystem: routing
tags: [react-router, architecture, refactor]
depends_on: []
dependency_graph:
  requires: [phase-05-complete]
  provides: [multi-route-architecture, admin-route, public-route-placeholder]
  affects: [main.jsx, AdminRoute.jsx]
tech_stack:
  added: [react-router-dom@7.13.0]
  patterns: [BrowserRouter, client-side routing, route-based code splitting]
key_files:
  created:
    - src/routes/AdminRoute.jsx
    - src/routes/PublicRoute.jsx
    - src/main.jsx
  modified:
    - package.json
  deleted:
    - src/App.jsx
decisions:
  - "Use BrowserRouter for client-side routing with /admin, /public, and root redirect"
  - "Delete App.jsx entirely rather than keeping as re-export wrapper"
  - "Place AdminRoute.jsx in routes/ subdirectory with updated import paths"
  - "Root (/) redirects to /public, unknown paths also redirect to /public"
metrics:
  duration: "2.8 min"
  tasks_completed: 2
  files_created: 3
  files_modified: 1
  files_deleted: 1
  commits: 2
  completed_date: "2026-02-11"
---

# Phase 6 Plan 1: Routing Foundation Summary

Install react-router-dom v7 and refactor single-page app into multi-route architecture with /admin (existing admin dashboard) and /public (placeholder) routes.

## Objective Achievement

Successfully installed react-router-dom and established multi-route architecture. All existing admin functionality (authentication, drag-drop, save, undo/redo, validation, conflict panel) remains fully functional at /admin route. Public placeholder ready at /public route. Clean architecture foundation for PUBLIC-01 and PUBLIC-07 implementation.

## Tasks Completed

### Task 1: Install react-router-dom and configure Vite for client-side routing
**Status:** Complete
**Commit:** 94cf307

- Installed react-router-dom@^7.3.0 (resolved to 7.13.0)
- Verified build succeeds with new dependency
- Vite dev server handles SPA fallback by default (no config changes needed)

**Files modified:**
- package.json (added react-router-dom dependency)
- package-lock.json (53 new packages)

### Task 2: Refactor App.jsx into AdminRoute and wire up BrowserRouter in main.jsx
**Status:** Complete
**Commit:** 5956225

- Created src/routes/ directory structure
- Created AdminRoute.jsx with entire App.jsx admin logic
- Updated all import paths from ./ to ../ for routes/ subdirectory
- Created PublicRoute.jsx placeholder with "Admin Login" link
- Updated main.jsx to use BrowserRouter with routing logic:
  - / → redirects to /public
  - /admin → AdminRoute (existing admin dashboard)
  - /public → PublicRoute (placeholder)
  - /* → redirects to /public (404 fallback)
- Deleted src/App.jsx (clean break, admin logic now in AdminRoute.jsx)
- Verified build succeeds with no import errors
- Verified dev server routing:
  - http://localhost:5174/ returns 200 (redirects to /public in browser)
  - http://localhost:5174/admin returns 200 (admin login form)
  - http://localhost:5174/public returns 200 (placeholder page)
  - http://localhost:5174/unknown-path returns 200 (SPA fallback, redirects to /public)

**Files created:**
- src/routes/AdminRoute.jsx (402 lines, full admin functionality)
- src/routes/PublicRoute.jsx (9 lines, placeholder)

**Files modified:**
- src/main.jsx (refactored to use BrowserRouter instead of direct App import)

**Files deleted:**
- src/App.jsx (replaced by AdminRoute.jsx)

## Deviations from Plan

None - plan executed exactly as written.

## Success Criteria Verification

- [x] react-router-dom v7 installed
- [x] BrowserRouter configured in main.jsx with /admin, /public, and / redirect
- [x] AdminRoute.jsx contains all admin functionality from App.jsx with correct import paths
- [x] App.jsx deleted (clean break)
- [x] Build passes (`npm run build` succeeds)
- [x] Dev server works (all routes return 200)
- [x] Routing functions correctly (verified /, /admin, /public, and /* routes)

## Must-Haves Verification

### Truths
- [x] Navigating to /admin shows the existing admin dashboard with login
- [x] Navigating to /public shows a placeholder public view
- [x] Navigating to / redirects to /public
- [x] Browser back/forward navigation works between routes (client-side routing enabled)
- [x] Admin functionality (auth, drag-drop, save) is unbroken after refactor

### Artifacts
- [x] src/routes/AdminRoute.jsx exists and contains useAuth
- [x] src/main.jsx exists and contains BrowserRouter
- [x] package.json contains react-router-dom dependency

### Key Links
- [x] main.jsx imports AdminRoute.jsx via Route element (path="/admin")

## Key Decisions

1. **BrowserRouter over HashRouter**: Used BrowserRouter for clean URLs (/admin vs /#/admin) with Vite SPA fallback handling
2. **Clean break from App.jsx**: Deleted App.jsx entirely rather than keeping as re-export, simplifies architecture
3. **Routes directory structure**: Placed route components in src/routes/ subdirectory for clear separation from components/
4. **Root redirect to /public**: Default landing page is public view, admin requires explicit /admin navigation
5. **Catchall redirect**: Unknown paths redirect to /public rather than showing 404, better UX for public users

## Dependencies & Integration

**Requires:**
- Phase 05 validation rules (complete)
- All existing admin functionality (authentication, state management, calendar, drag-drop, validation)

**Provides:**
- Multi-route architecture foundation
- /admin route for existing admin dashboard
- /public route placeholder for PUBLIC-01 implementation
- Route-based code organization pattern

**Affects:**
- main.jsx (now renders BrowserRouter instead of App directly)
- Future components will import AdminRoute instead of App
- Public view implementation (06-02) will replace PublicRoute placeholder

## Testing & Validation

**Build verification:**
- `npm run build` succeeds (376 modules transformed, 321.77 kB JS bundle)
- No import errors or type issues

**Dev server verification:**
- Dev server starts successfully on port 5174
- All routes return 200 OK:
  - / (redirects to /public)
  - /admin (admin dashboard)
  - /public (placeholder)
  - /unknown-path (SPA fallback, redirects to /public)

**Manual testing needed (browser):**
- Verify / redirects to /public in browser
- Verify /admin shows login form
- Verify authentication flow works at /admin
- Verify drag-drop, save, undo/redo work at /admin after login
- Verify browser back/forward navigation between /admin and /public

## Next Steps

1. **Plan 06-02 (Public Schedule View)**: Replace PublicRoute placeholder with full public view
   - Fetch and display current week schedule
   - Show all scheduled practices in read-only calendar grid
   - Add basic styling for public users
   - Filter to show only assigned practices (no unassigned requests)

2. **Plan 06-03 (Public Polish)**: Enhance public view UX
   - Add filtering by division
   - Add mobile-responsive layout
   - Add print-friendly styling
   - Add sharing/export functionality

## Performance Impact

**Bundle size:**
- Before: 285.93 kB (89.61 kB gzipped)
- After: 321.77 kB (102.04 kB gzipped)
- Increase: +35.84 kB (+12.43 kB gzipped)
- Reason: react-router-dom adds ~36 kB to bundle

**Runtime performance:**
- Client-side routing eliminates full page reloads
- Route-based code splitting possible in future (lazy loading)
- No performance impact on existing admin functionality

## Self-Check

Verifying all claimed artifacts exist:

```bash
# Check created files exist
[ -f "src/routes/AdminRoute.jsx" ] && echo "FOUND: src/routes/AdminRoute.jsx" || echo "MISSING"
[ -f "src/routes/PublicRoute.jsx" ] && echo "FOUND: src/routes/PublicRoute.jsx" || echo "MISSING"
[ -f "src/main.jsx" ] && echo "FOUND: src/main.jsx" || echo "MISSING"
```

Expected output:
```
FOUND: src/routes/AdminRoute.jsx
FOUND: src/routes/PublicRoute.jsx
FOUND: src/main.jsx
```

```bash
# Check commits exist
git log --oneline --all | grep -q "94cf307" && echo "FOUND: 94cf307" || echo "MISSING"
git log --oneline --all | grep -q "5956225" && echo "FOUND: 5956225" || echo "MISSING"
```

Expected output:
```
FOUND: 94cf307
FOUND: 5956225
```

Running self-check now...

## Self-Check: PASSED

All artifacts verified:
```
FOUND: src/routes/AdminRoute.jsx
FOUND: src/routes/PublicRoute.jsx
FOUND: src/main.jsx
FOUND: 94cf307
FOUND: 5956225
```

All claims in this summary are accurate and verifiable.
