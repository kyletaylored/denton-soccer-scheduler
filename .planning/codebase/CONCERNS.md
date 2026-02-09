# Codebase Concerns

**Analysis Date:** 2026-02-09

## Tech Debt

**Template Application:**
- Issue: This is a fresh Vite + React template with no custom business logic implemented yet
- Files: `src/App.jsx`, `src/main.jsx`, `src/App.css`, `src/index.css`
- Impact: The entire "Denton Soccer Scheduler" application is currently just the Vite + React demo counter app. No scheduling functionality exists.
- Fix approach: Implement actual soccer scheduling features (teams, games, schedule generation, etc.)

**No TypeScript:**
- Issue: Project uses JavaScript (.jsx) despite having TypeScript dependencies in devDependencies
- Files: `package.json` includes `@types/react` and `@types/react-dom`, but all source files are `.jsx` not `.tsx`
- Impact: Missing type safety, no autocomplete benefits, higher chance of runtime errors
- Fix approach: Migrate to TypeScript by renaming files to `.tsx`, adding `tsconfig.json`, and adding type annotations

**Hardcoded Styling:**
- Issue: All styles are in CSS files with no design system, CSS-in-JS, or utility framework
- Files: `src/App.css`, `src/index.css`
- Impact: Will become difficult to maintain consistent styling as app grows; no theming system in place
- Fix approach: Consider adding Tailwind CSS, styled-components, or another styling solution before building out features

## Known Bugs

**No Application Logic:**
- Symptoms: Application displays "Vite + React" demo page instead of soccer scheduler functionality
- Files: `src/App.jsx`
- Trigger: Accessing the application at any route
- Workaround: None - this is the entire application currently

## Security Considerations

**No Environment Variable Management:**
- Risk: No `.env` file or environment configuration detected; future API keys or sensitive config may be committed directly to source code
- Files: Missing `.env.example` or similar documentation
- Current mitigation: `.gitignore` includes `*.local` pattern which would catch `.env.local`
- Recommendations: Add `.env.example` file to document required environment variables before adding any external integrations

**No Input Validation:**
- Risk: No validation libraries detected (no zod, yup, joi, etc. in dependencies)
- Files: `package.json`
- Current mitigation: None - application has no user inputs yet
- Recommendations: Add validation library (zod recommended for TypeScript compatibility) before implementing forms

**No Authentication System:**
- Risk: No auth library or pattern detected; future user data will need protection
- Files: No auth-related files in `src/`
- Current mitigation: Application has no user-specific features yet
- Recommendations: Plan authentication strategy before implementing user-specific scheduling features

## Performance Bottlenecks

**No Code Splitting:**
- Problem: Single-page app with no route-based code splitting configured
- Files: `vite.config.js`, `src/main.jsx`
- Cause: No routing library installed (react-router, tanstack-router, etc.)
- Improvement path: Add routing with lazy loading once application grows beyond single page

**No Production Optimizations:**
- Problem: Default Vite config with no customization
- Files: `vite.config.js` (7 lines, minimal configuration)
- Cause: Template defaults not optimized for production bundle size
- Improvement path: Configure chunk splitting, compression, and tree-shaking settings as app grows

## Fragile Areas

**No Component Structure:**
- Files: `src/App.jsx` (single monolithic component)
- Why fragile: All future features will need to be added to this single file without any organizational structure
- Safe modification: Create `src/components/` directory structure before adding features
- Test coverage: No tests exist

**Missing Error Boundaries:**
- Files: `src/main.jsx`
- Why fragile: No error boundaries wrapping app; any component error will crash entire application
- Safe modification: Add React error boundary before deploying to production
- Test coverage: No error handling tests

## Scaling Limits

**No State Management:**
- Current capacity: Single component with local `useState`
- Limit: Will become unmaintainable once scheduling data needs to be shared across multiple components
- Scaling path: Add state management (Context API, Zustand, or Redux) before building multi-component features

**No API Integration:**
- Current capacity: Static client-side only application
- Limit: No backend connection for persisting schedules, user data, or team information
- Scaling path: Add API client (fetch/axios), consider React Query/TanStack Query for server state management

**No Database Schema:**
- Current capacity: No data persistence
- Limit: Application cannot save or retrieve scheduling data
- Scaling path: Need to design data model for teams, games, venues, time slots, and constraints before implementation

## Dependencies at Risk

**React 19 Bleeding Edge:**
- Risk: Using React 19.2.0 which is a very recent release; potential stability issues
- Impact: May encounter bugs or breaking changes in React 19 ecosystem compatibility
- Migration plan: Monitor React 19 stability; be prepared to pin to 18.x if issues arise

**Vite 7.x Beta/RC:**
- Risk: Vite 7.2.4 is a newer major version that may have ecosystem compatibility issues
- Impact: Some plugins or tools may not be fully compatible yet
- Migration plan: Can downgrade to Vite 6.x stable if compatibility issues emerge

## Missing Critical Features

**No Routing:**
- Problem: No client-side routing library installed
- Blocks: Cannot create separate pages for schedules, teams, settings, etc.
- Priority: High - needed before building multi-page scheduler interface

**No Testing Infrastructure:**
- Problem: No test framework installed (no Jest, Vitest, React Testing Library)
- Blocks: Cannot write automated tests for scheduling logic
- Priority: High - critical for ensuring schedule generation correctness

**No Form Management:**
- Problem: No form library (React Hook Form, Formik, etc.)
- Blocks: Building team creation, game scheduling, and other data entry forms will be painful
- Priority: Medium - needed before building data input features

**No Date/Time Library:**
- Problem: No date manipulation library (date-fns, dayjs, luxon)
- Blocks: Scheduling application needs robust date/time handling for game times, recurring events, timezone support
- Priority: Critical - core requirement for a soccer scheduler

**No Data Fetching:**
- Problem: No API client or data fetching library (React Query, SWR, RTK Query)
- Blocks: Cannot load or persist schedule data from a backend
- Priority: High - needed for any real-world usage

## Test Coverage Gaps

**Zero Test Coverage:**
- What's not tested: Entire application has no tests
- Files: No test files in `src/`; no test framework in `package.json`
- Risk: Any future scheduling logic (complex algorithms for game assignments, conflict detection, etc.) will be untested
- Priority: Critical - scheduling conflicts and fairness algorithms are error-prone without tests

**No E2E Testing:**
- What's not tested: User workflows for creating schedules
- Files: No Playwright, Cypress, or similar E2E framework
- Risk: Cannot verify end-to-end scheduling workflow works correctly
- Priority: Medium - important once core features are built

---

*Concerns audit: 2026-02-09*
