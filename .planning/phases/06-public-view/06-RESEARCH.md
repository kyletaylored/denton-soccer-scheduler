# Phase 6: Public View - Research

**Researched:** 2026-02-10
**Domain:** Read-only public schedule views with mobile-responsive design and client-side routing
**Confidence:** HIGH

## Summary

Phase 6 implements a read-only public view of the schedule accessible at a dedicated URL without authentication. The public view must be mobile-responsive with list format on mobile (<768px) and calendar grid on tablet/desktop (≥768px), provide filtering by team name and division, and automatically update when the admin saves schedule changes. This phase introduces multi-route architecture to the single-page application, separating public and admin interfaces while sharing underlying data fetching logic.

The research identifies a pattern-based approach using **React Router v6/v7** for client-side routing (no server-side rendering needed for this scale), **CSS media queries with mobile-first design** for responsive layouts, and **polling with useEffect + setInterval** for automatic updates (simpler than WebSockets for read-only infrequent updates). The existing Vite + React stack is well-suited for adding routing with minimal configuration. The public view can reuse existing API functions (fetchSchedule, fetchFields, fetchRequests) and calendar components (EventCard, date helpers) while creating new mobile-optimized list view components.

The key architectural decision is whether to share state between routes using React Context or keep them independent. For this application, independent state per route is recommended because admin and public views have different requirements (admin needs undo/redo, conflicts, save status; public needs only read-only display). This simplifies implementation and avoids coupling concerns. Polling interval should be conservative (30-60 seconds) to balance freshness with server load.

**Primary recommendation:** Install react-router-dom v6, create two routes (/admin and /public), reuse existing components for calendar grid on desktop, create new MobileScheduleList component for mobile list view, implement CSS media query at 768px breakpoint, add team/division filter dropdowns, and use 30-second polling interval for automatic updates on public view.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-router-dom | ^7.3.0 | Client-side routing for multi-page SPA | Industry standard for React routing, v7 is stable (released Dec 2024) and backward-compatible with v6 |
| React | ^19.2.0 | UI framework | Already in use, no changes needed |
| date-fns | ^4.1.0 | Date formatting and parsing | Already in use for calendar operations |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| N/A | - | No additional libraries needed | CSS media queries built-in, polling implemented with useEffect |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| React Router | TanStack Router | More type-safe but newer (less mature), requires migration mindset, overkill for simple two-route app |
| React Router | Next.js | Full framework with SSR/SSG but massive overkill for read-only public view with no SEO requirements, requires complete rewrite |
| Polling (setInterval) | WebSockets | Real-time bidirectional communication but overkill for one-way read-only updates that happen infrequently (admin saves), adds server complexity (Google Apps Script doesn't support WebSockets) |
| Polling (setInterval) | Server-Sent Events (SSE) | Server push without WebSocket complexity but still requires Apps Script modifications, polling is simpler |
| CSS media queries | React component library (MUI, Chakra) | Pre-built responsive components but adds 200KB+ bundle size for features already achievable with CSS |
| Native CSS media queries | CSS-in-JS (styled-components, Emotion) | Runtime CSS generation but slower performance and larger bundle, no benefit over native CSS for this use case |

**Installation:**
```bash
npm install react-router-dom@^7.3.0
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── routes/
│   ├── AdminRoute.jsx           # Admin dashboard (existing App.jsx refactored)
│   ├── PublicRoute.jsx          # Public read-only schedule view
│   └── RootLayout.jsx           # Optional layout wrapper (or keep minimal)
├── components/
│   ├── PublicScheduleView/
│   │   ├── PublicCalendarGrid.jsx    # Desktop calendar (reuses CalendarGrid logic)
│   │   ├── MobileScheduleList.jsx    # Mobile list view component
│   │   └── ScheduleFilters.jsx       # Team/division filter dropdowns
│   └── Calendar/                     # Existing calendar components (reused)
├── hooks/
│   └── usePublicSchedule.js     # Custom hook for polling schedule data
├── utils/
│   ├── filterHelpers.js         # Filter logic for team/division
│   └── calendarHelpers.js       # Existing calendar utilities (reused)
└── main.jsx                     # Router setup and route definitions
```

### Pattern 1: React Router v7 Setup with Vite
**What:** Configure React Router for multiple routes in a Vite-based React app
**When to use:** When adding multi-page navigation to existing single-page app
**Example:**
```jsx
// Source: https://blog.logrocket.com/react-router-v7-guide/
// main.jsx

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminRoute from './routes/AdminRoute.jsx';
import PublicRoute from './routes/PublicRoute.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="/admin" element={<AdminRoute />} />
        <Route path="/public" element={<PublicRoute />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
```

### Pattern 2: Public Route with Independent State
**What:** Public view with its own data fetching, no shared state with admin route
**When to use:** When routes have different state requirements and don't need synchronization
**Example:**
```jsx
// routes/PublicRoute.jsx

import { useState, useEffect } from 'react';
import { usePublicSchedule } from '../hooks/usePublicSchedule.js';
import { PublicCalendarGrid } from '../components/PublicScheduleView/PublicCalendarGrid.jsx';
import { MobileScheduleList } from '../components/PublicScheduleView/MobileScheduleList.jsx';
import { ScheduleFilters } from '../components/PublicScheduleView/ScheduleFilters.jsx';

export default function PublicRoute() {
  const { schedule, fields, isLoading, error } = usePublicSchedule();
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [selectedDivision, setSelectedDivision] = useState('all');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Responsive design: listen for window resize
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Filter schedule based on selections
  const filteredSchedule = schedule.filter(event => {
    if (selectedTeam !== 'all' && event.teamName !== selectedTeam) return false;
    if (selectedDivision !== 'all' && event.division !== selectedDivision) return false;
    return true;
  });

  if (isLoading) return <div className="loading-spinner">Loading schedule...</div>;
  if (error) return <div className="error-message">Error: {error}</div>;

  return (
    <div className="public-schedule-container">
      <header className="public-header">
        <h1>Denton Soccer Schedule</h1>
      </header>

      <ScheduleFilters
        schedule={schedule}
        selectedTeam={selectedTeam}
        selectedDivision={selectedDivision}
        onTeamChange={setSelectedTeam}
        onDivisionChange={setSelectedDivision}
      />

      {isMobile ? (
        <MobileScheduleList schedule={filteredSchedule} fields={fields} />
      ) : (
        <PublicCalendarGrid schedule={filteredSchedule} fields={fields} />
      )}
    </div>
  );
}
```

### Pattern 3: Auto-Refresh Polling with useEffect
**What:** Periodically fetch updated data from server using setInterval
**When to use:** For read-only data that updates infrequently (not real-time chat/stock tickers)
**Example:**
```javascript
// Source: https://plainenglish.io/blog/using-reacts-useeffect-hook-to-fetch-data-and-periodically-refresh-that-data-2a69b6d44081
// hooks/usePublicSchedule.js

import { useState, useEffect } from 'react';
import { fetchSchedule, fetchFields } from '../services/api.js';

const POLLING_INTERVAL = 30000; // 30 seconds

export function usePublicSchedule() {
  const [schedule, setSchedule] = useState([]);
  const [fields, setFields] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    try {
      const [scheduleData, fieldsData] = await Promise.all([
        fetchSchedule(),
        fetchFields()
      ]);

      if (scheduleData.error) throw new Error(scheduleData.error);
      if (fieldsData.error) throw new Error(fieldsData.error);

      setSchedule(scheduleData);
      setFields(fieldsData);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Failed to load public schedule:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Initial load
    loadData();

    // Set up polling interval
    const intervalId = setInterval(loadData, POLLING_INTERVAL);

    // Cleanup: clear interval on unmount
    return () => clearInterval(intervalId);
  }, []); // Empty dependency array: run once on mount, clean up on unmount

  return { schedule, fields, isLoading, error };
}
```

### Pattern 4: Mobile-First Responsive Design with CSS Media Queries
**What:** Design for mobile first, then add styles for larger screens at 768px breakpoint
**When to use:** When building responsive layouts that adapt to device width
**Example:**
```css
/* Source: https://www.browserstack.com/guide/what-are-css-and-media-query-breakpoints */
/* styles/public-schedule.css */

/* Mobile-first: Base styles for small screens (< 768px) */
.public-schedule-container {
  padding: 1rem;
  max-width: 100%;
}

.public-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.public-header h1 {
  font-size: 1.5rem;
  margin: 0;
}

/* Mobile list view - vertical card layout */
.mobile-schedule-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.schedule-list-item {
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 1rem;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

/* Hide calendar grid on mobile */
.public-calendar-grid {
  display: none;
}

/* Tablet and Desktop: 768px and up */
@media (min-width: 768px) {
  .public-schedule-container {
    padding: 2rem;
    max-width: 1400px;
    margin: 0 auto;
  }

  .public-header h1 {
    font-size: 2rem;
  }

  /* Hide mobile list view on larger screens */
  .mobile-schedule-list {
    display: none;
  }

  /* Show calendar grid on desktop */
  .public-calendar-grid {
    display: grid;
    grid-template-columns: 80px repeat(var(--field-count), minmax(120px, 1fr));
    grid-template-rows: 48px repeat(14, 48px);
    gap: 1px;
    background-color: #e0e0e0;
    border: 1px solid #e0e0e0;
    border-radius: 4px;
  }
}
```

### Pattern 5: Mobile Schedule List Component
**What:** List-based schedule view optimized for mobile with card-based layout
**When to use:** On screens < 768px wide where calendar grid is too cramped
**Example:**
```jsx
// components/PublicScheduleView/MobileScheduleList.jsx

import { format, parseISO } from 'date-fns';

/**
 * Mobile-optimized list view for schedule
 * Groups events by date, displays as vertical cards
 */
export function MobileScheduleList({ schedule, fields }) {
  // Group events by date
  const eventsByDate = schedule.reduce((acc, event) => {
    const date = event.date.split('T')[0]; // Normalize to YYYY-MM-DD
    if (!acc[date]) acc[date] = [];
    acc[date].push(event);
    return acc;
  }, {});

  // Sort dates chronologically
  const sortedDates = Object.keys(eventsByDate).sort();

  return (
    <div className="mobile-schedule-list">
      {sortedDates.map(date => (
        <div key={date} className="date-group">
          <h2 className="date-header">
            {format(parseISO(date), 'EEEE, MMMM d')}
          </h2>
          <div className="events-list">
            {eventsByDate[date]
              .sort((a, b) => a.startTime.localeCompare(b.startTime))
              .map(event => (
                <div key={event.id} className="schedule-list-item">
                  <div className="event-time">
                    {formatTime(event.startTime)} - {formatTime(event.endTime)}
                  </div>
                  <div className="event-team">{event.teamName}</div>
                  <div className="event-field">{event.fieldName}</div>
                  <div className="event-division">{event.division}</div>
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function formatTime(timeString) {
  const [h, m] = timeString.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${m.toString().padStart(2, '0')} ${ampm}`;
}
```

### Pattern 6: Filter Dropdowns for Team and Division
**What:** Dropdown select components for filtering schedule by team or division
**When to use:** When users need to narrow down schedule to specific teams/divisions
**Example:**
```jsx
// components/PublicScheduleView/ScheduleFilters.jsx

/**
 * Filter controls for public schedule
 * Extracts unique teams and divisions from schedule data
 */
export function ScheduleFilters({ schedule, selectedTeam, selectedDivision, onTeamChange, onDivisionChange }) {
  // Extract unique teams and divisions
  const teams = ['all', ...new Set(schedule.map(e => e.teamName).filter(Boolean))].sort();
  const divisions = ['all', ...new Set(schedule.map(e => e.division).filter(Boolean))].sort();

  return (
    <div className="schedule-filters">
      <div className="filter-group">
        <label htmlFor="team-filter">Team:</label>
        <select
          id="team-filter"
          value={selectedTeam}
          onChange={(e) => onTeamChange(e.target.value)}
        >
          <option value="all">All Teams</option>
          {teams.filter(t => t !== 'all').map(team => (
            <option key={team} value={team}>{team}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="division-filter">Division:</label>
        <select
          id="division-filter"
          value={selectedDivision}
          onChange={(e) => onDivisionChange(e.target.value)}
        >
          <option value="all">All Divisions</option>
          {divisions.filter(d => d !== 'all').map(division => (
            <option key={division} value={division}>{division}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
```

### Pattern 7: Refactor Existing App.jsx into AdminRoute
**What:** Move existing admin dashboard code into a route component
**When to use:** When converting single-page app to multi-route architecture
**Example:**
```jsx
// routes/AdminRoute.jsx
// This is essentially the existing App.jsx with minimal changes

import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { useScheduleState } from '../hooks/useScheduleState.js';
// ... rest of existing imports from App.jsx

export default function AdminRoute() {
  // Existing App.jsx logic goes here unchanged
  // Authentication, state management, drag-drop, etc.

  return (
    <div className="container">
      {/* Existing admin dashboard UI */}
    </div>
  );
}
```

### Anti-Patterns to Avoid
- **Shared state between admin and public routes via Context:** Creates tight coupling, complicates state management. Admin needs undo/redo/conflicts, public doesn't. Keep routes independent.
- **Aggressive polling intervals (<10 seconds):** Wastes bandwidth, increases server load for data that changes infrequently (only when admin saves). Use 30-60 second intervals.
- **Mobile detection with user agent strings:** Unreliable, unmaintainable. Use CSS media queries and window.innerWidth for responsive design.
- **Single responsive component for both mobile and desktop:** Leads to complex conditional rendering. Use separate components (MobileScheduleList vs PublicCalendarGrid) and hide/show with CSS.
- **Inline styles for media queries:** CSS-in-JS media queries hurt performance and increase bundle size. Use native CSS media queries in .css files.
- **Polling without cleanup:** Memory leaks when component unmounts with active setInterval. Always return clearInterval from useEffect.
- **Deep component sharing between admin and public:** Creates maintenance burden. Only share low-level utilities (date formatting, API calls), not high-level components.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Client-side routing | Custom hash-based router or manual history API | React Router v6/v7 | Handles edge cases (browser back/forward, nested routes, redirects, lazy loading), battle-tested by millions of apps |
| Responsive breakpoint detection | JavaScript resize listeners with complex logic | CSS media queries + minimal window.innerWidth check | CSS media queries are declarative, performant (browser-optimized), and don't require JavaScript |
| Polling implementation | Custom setInterval with complex state management | useEffect + setInterval with cleanup | Built-in React pattern, automatic cleanup on unmount, prevents memory leaks |
| Date formatting for different locales | String concatenation and regex parsing | date-fns format() and parse() | Already imported, handles timezones, DST, locale-specific formatting, edge cases |
| Filter logic | Complex reduce/map chains with nested conditions | Simple filter() with early returns | Readable, maintainable, performant for small datasets (~100 events) |

**Key insight:** Phase 6 adds routing and responsive UI but doesn't need complex state management or real-time infrastructure. The simplest solutions (React Router for routing, CSS media queries for responsive, polling for updates) are sufficient and avoid premature optimization. Focus effort on mobile UX (touch-friendly targets, readable text sizes) and filter usability (clear labels, responsive dropdowns).

## Common Pitfalls

### Pitfall 1: Memory Leaks from Uncleaned Polling Intervals
**What goes wrong:** Polling continues after user navigates away, creating memory leaks and unnecessary API calls
**Why it happens:** setInterval runs indefinitely unless explicitly cleared with clearInterval
**How to avoid:** Always return cleanup function from useEffect that calls clearInterval. Store interval ID in variable to clear it.
**Warning signs:** DevTools shows increasing API requests after navigating away, memory usage grows over time, console errors about state updates on unmounted components

### Pitfall 2: Mobile Breakpoint Inconsistency
**What goes wrong:** Mobile list view appears on desktop or calendar grid appears on mobile
**Why it happens:** JavaScript window.innerWidth and CSS @media (min-width: 768px) don't match, or resize listener doesn't update state
**How to avoid:** Use exact same breakpoint value (768px) in both CSS and JavaScript. Test on real devices, not just browser DevTools (viewport size !== device width).
**Warning signs:** Layout breaks at certain widths, scroll bars appear unexpectedly, components overlap

### Pitfall 3: Stale Data After Admin Saves
**What goes wrong:** Admin saves changes but public view doesn't update for 30+ seconds (next poll)
**Why it happens:** Polling interval is fixed, doesn't know about save events
**How to avoid:** Accept 30-second delay as acceptable (admin can manually refresh), or implement "last updated" timestamp display so users know data freshness. Alternative: add manual refresh button.
**Warning signs:** User reports seeing old schedule, confusion about what's "published," support tickets about missing events

### Pitfall 4: Route Confusion - Admin vs Public URL
**What goes wrong:** Users land on /admin and expect public view, or public users see login page
**Why it happens:** Default route (/) redirects to /admin, no clear navigation between routes
**How to avoid:** Set / to redirect to /public (most users are parents/coaches viewing schedule). Add visible "Admin Login" link on public view footer. Admin route handles authentication internally.
**Warning signs:** User reports "can't find schedule," confusion about login requirement, high bounce rate on admin route

### Pitfall 5: Filters Not Resetting Between Selections
**What goes wrong:** User selects team filter, then changes division filter, but previous team filter still applies
**Why it happens:** Filters are AND conditions not OR, user expects changing one filter to reset others
**How to avoid:** Document expected behavior: filters are cumulative (AND). Add "Clear Filters" button. Show active filter count indicator.
**Warning signs:** User reports "no events shown" when filters are too restrictive, confusion about filter logic

### Pitfall 6: Calendar Grid Overflow on Small Tablets
**What goes wrong:** At 768px breakpoint, calendar grid appears but fields overflow horizontally with awkward scroll
**Why it happens:** 768px is minimum for grid visibility, but 3+ fields need more width for comfortable viewing
**How to avoid:** Test on real iPad (768px wide). Consider using list view up to 1024px if grid feels cramped. Allow horizontal scroll but ensure it's smooth and obvious (visible scrollbar, scroll hint).
**Warning signs:** Horizontal scroll feels janky, users don't realize they can scroll, field names cut off

### Pitfall 7: Large Bundle Size from React Router
**What goes wrong:** Production build increases by 50KB+ after adding react-router-dom
**Why it happens:** Router includes features not needed (data loaders, lazy loading, Remix compatibility)
**How to avoid:** Accept bundle size increase (50KB gzipped is acceptable). If concerned, measure actual impact with `npm run build` and check dist/ size. React Router v7 is well tree-shaken.
**Warning signs:** Build size > 500KB, slow mobile load times, poor Lighthouse scores

## Code Examples

Verified patterns from official sources:

### Complete Vite + React Router v7 Setup
```jsx
// main.jsx - Entry point with routing
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminRoute from './routes/AdminRoute.jsx';
import PublicRoute from './routes/PublicRoute.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/public" replace />} />
        <Route path="/admin" element={<AdminRoute />} />
        <Route path="/public" element={<PublicRoute />} />
        <Route path="*" element={<Navigate to="/public" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
```

### Public Route with Auto-Refresh
```jsx
// routes/PublicRoute.jsx
import { useState, useEffect } from 'react';
import { fetchSchedule, fetchFields } from '../services/api.js';
import { PublicCalendarGrid } from '../components/PublicScheduleView/PublicCalendarGrid.jsx';
import { MobileScheduleList } from '../components/PublicScheduleView/MobileScheduleList.jsx';
import { ScheduleFilters } from '../components/PublicScheduleView/ScheduleFilters.jsx';
import '../styles/public-schedule.css';

const POLLING_INTERVAL = 30000; // 30 seconds

export default function PublicRoute() {
  const [schedule, setSchedule] = useState([]);
  const [fields, setFields] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [selectedDivision, setSelectedDivision] = useState('all');

  // Auto-refresh with polling
  useEffect(() => {
    const loadData = async () => {
      try {
        const [scheduleData, fieldsData] = await Promise.all([
          fetchSchedule(),
          fetchFields()
        ]);

        if (scheduleData.error) throw new Error(scheduleData.error);
        if (fieldsData.error) throw new Error(fieldsData.error);

        setSchedule(scheduleData);
        setFields(fieldsData);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    // Initial load
    loadData();

    // Set up polling
    const intervalId = setInterval(loadData, POLLING_INTERVAL);

    // Cleanup on unmount
    return () => clearInterval(intervalId);
  }, []);

  // Filter schedule
  const filteredSchedule = schedule.filter(event => {
    if (selectedTeam !== 'all' && event.teamName !== selectedTeam) return false;
    if (selectedDivision !== 'all' && event.division !== selectedDivision) return false;
    return true;
  });

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading schedule...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <p>Error loading schedule: {error}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="public-schedule-container">
      <header className="public-header">
        <h1>Denton Soccer Schedule</h1>
        <p className="subtitle">Practice and game schedule for all teams</p>
      </header>

      <ScheduleFilters
        schedule={schedule}
        selectedTeam={selectedTeam}
        selectedDivision={selectedDivision}
        onTeamChange={setSelectedTeam}
        onDivisionChange={setSelectedDivision}
      />

      {/* Mobile list view (< 768px) */}
      <MobileScheduleList schedule={filteredSchedule} fields={fields} />

      {/* Desktop calendar grid (>= 768px) */}
      <PublicCalendarGrid schedule={filteredSchedule} fields={fields} />

      <footer className="public-footer">
        <a href="/admin">Admin Login</a>
      </footer>
    </div>
  );
}
```

### Mobile-First Responsive Styling
```css
/* styles/public-schedule.css */

/* Mobile-first base styles */
.public-schedule-container {
  padding: 1rem;
  max-width: 100%;
  min-height: 100vh;
  background: #f8f9fa;
}

.public-header {
  text-align: center;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.public-header h1 {
  margin: 0 0 0.5rem 0;
  font-size: 1.5rem;
  color: #1976d2;
}

.public-header .subtitle {
  margin: 0;
  color: #666;
  font-size: 0.9rem;
}

/* Filters */
.schedule-filters {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.filter-group label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #555;
}

.filter-group select {
  padding: 0.6rem;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 0.9rem;
  background: white;
  /* Ensure minimum 44x44px touch target */
  min-height: 44px;
}

/* Mobile list view - shown by default */
.mobile-schedule-list {
  display: block;
}

.date-group {
  margin-bottom: 1.5rem;
}

.date-header {
  font-size: 1.1rem;
  color: #333;
  margin: 0 0 0.75rem 0;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid #1976d2;
}

.events-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.schedule-list-item {
  background: white;
  border: 1px solid #e0e0e0;
  border-left: 4px solid #1976d2;
  border-radius: 6px;
  padding: 1rem;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  /* Touch-friendly spacing */
  min-height: 80px;
}

.event-time {
  font-weight: 600;
  color: #1976d2;
  font-size: 1rem;
  margin-bottom: 0.25rem;
}

.event-team {
  font-weight: 600;
  font-size: 1.05rem;
  color: #333;
  margin-bottom: 0.25rem;
}

.event-field {
  font-size: 0.9rem;
  color: #666;
}

.event-division {
  font-size: 0.85rem;
  color: #888;
  margin-top: 0.25rem;
}

/* Desktop calendar grid - hidden on mobile */
.public-calendar-grid {
  display: none;
}

/* Footer */
.public-footer {
  text-align: center;
  padding: 2rem 1rem;
  color: #888;
  font-size: 0.85rem;
}

.public-footer a {
  color: #1976d2;
  text-decoration: none;
}

.public-footer a:hover {
  text-decoration: underline;
}

/* Tablet and Desktop: 768px and up */
@media (min-width: 768px) {
  .public-schedule-container {
    padding: 2rem;
    max-width: 1400px;
    margin: 0 auto;
  }

  .public-header h1 {
    font-size: 2rem;
  }

  .public-header .subtitle {
    font-size: 1rem;
  }

  /* Horizontal filter layout on larger screens */
  .schedule-filters {
    flex-direction: row;
    justify-content: center;
    gap: 2rem;
  }

  .filter-group {
    flex-direction: row;
    align-items: center;
    gap: 0.5rem;
  }

  .filter-group label {
    flex-shrink: 0;
  }

  .filter-group select {
    min-width: 200px;
  }

  /* Hide mobile list on larger screens */
  .mobile-schedule-list {
    display: none;
  }

  /* Show calendar grid on desktop */
  .public-calendar-grid {
    display: grid;
    grid-template-columns: 80px repeat(var(--field-count), minmax(120px, 1fr));
    grid-template-rows: 48px repeat(14, 48px);
    gap: 1px;
    background-color: #e0e0e0;
    border: 1px solid #e0e0e0;
    border-radius: 4px;
    overflow-x: auto;
  }

  /* Allow horizontal scroll on smaller desktops */
  .public-calendar-grid {
    min-width: 100%;
  }
}

/* Large Desktop: 1200px and up */
@media (min-width: 1200px) {
  .public-header h1 {
    font-size: 2.5rem;
  }
}
```

### Filter Helpers for Team/Division
```javascript
// utils/filterHelpers.js

/**
 * Extract unique teams from schedule
 * @param {Array} schedule - Array of assignment objects
 * @returns {Array} Sorted array of unique team names
 */
export function getUniqueTeams(schedule) {
  const teams = new Set(schedule.map(event => event.teamName).filter(Boolean));
  return Array.from(teams).sort();
}

/**
 * Extract unique divisions from schedule
 * @param {Array} schedule - Array of assignment objects
 * @returns {Array} Sorted array of unique divisions
 */
export function getUniqueDivisions(schedule) {
  const divisions = new Set(schedule.map(event => event.division).filter(Boolean));
  // Sort divisions naturally (U6, U8, U10, etc.)
  return Array.from(divisions).sort((a, b) => {
    const aNum = parseInt(a.replace(/\D/g, ''), 10);
    const bNum = parseInt(b.replace(/\D/g, ''), 10);
    return aNum - bNum;
  });
}

/**
 * Filter schedule by team and division
 * @param {Array} schedule - Array of assignment objects
 * @param {string} team - Team name or 'all'
 * @param {string} division - Division name or 'all'
 * @returns {Array} Filtered schedule
 */
export function filterSchedule(schedule, team, division) {
  return schedule.filter(event => {
    if (team !== 'all' && event.teamName !== team) return false;
    if (division !== 'all' && event.division !== division) return false;
    return true;
  });
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Server-side rendering (SSR) | Client-side rendering (CSR) with SPA | 2015-2020 | For simple read-only views, CSR is simpler and cheaper (no Node.js server needed) |
| WebSockets for all real-time updates | Polling for infrequent updates | 2020-2025 | Polling is sufficient when updates are rare (< 1/minute), simpler infrastructure |
| CSS frameworks (Bootstrap, Tailwind) | Native CSS with custom utility classes | 2023-2025 | Smaller bundle, faster load times for simple responsive layouts |
| Separate mobile and desktop apps | Responsive web design | 2012-2015 | Single codebase, same URL works on all devices |
| User agent detection for mobile | CSS media queries | 2015-2020 | More reliable, works with responsive browser windows, no JavaScript needed |
| Hash-based routing (#/page) | History API routing (/page) | 2014-2019 | Cleaner URLs, better SEO, browser back/forward works naturally |

**Deprecated/outdated:**
- **Hash-based routing (/#/admin):** Modern browsers support History API, React Router uses it by default. Hash routing only needed for legacy IE11 support (not relevant in 2026).
- **Server-side rendering for simple public views:** SSR/SSG (Next.js, Remix) is overkill when SEO doesn't matter (schedule not indexed by Google) and data is dynamic (changes frequently).
- **Mobile-specific domains (m.example.com):** Responsive design means same domain works on all devices. Mobile-specific domains are outdated and hurt SEO.

## Open Questions

1. **Should public view have week navigation or show all weeks at once?**
   - What we know: Admin view has week navigation (Phase 3). Schedule is ongoing throughout season (months of data).
   - What's unclear: Whether parents/coaches want to see full season at once or week-by-week
   - Recommendation: **Start with week navigation** (reuse existing CalendarHeader component). Add "View Full Season" toggle later if users request it. Week view is easier to scan on mobile.

2. **Should polling pause when browser tab is inactive (Page Visibility API)?**
   - What we know: Polling every 30 seconds wastes bandwidth if user has tab in background for hours
   - What's unclear: Whether optimization is worth additional code complexity
   - Recommendation: **Defer to later phase**. Start with simple always-on polling. If server load becomes issue, add Page Visibility API to pause when document.hidden is true. Premature optimization.

3. **How should we handle timezone differences for public viewers?**
   - What we know: All events stored in local time (no timezone info in dates). Denton Soccer is local league.
   - What's unclear: Whether parents traveling out of state need timezone conversion
   - Recommendation: **Display times as-is (local to Denton)**. Add note in header: "All times are Central Time (CT)." Timezone conversion is complex and likely unnecessary for local youth sports.

4. **Should we add calendar export (iCal/Google Calendar) functionality?**
   - What we know: Parents might want to sync schedule to personal calendars
   - What's unclear: Whether this is high-priority for Phase 6 or can be added later
   - Recommendation: **Defer to Phase 7 or 8**. Phase 6 focuses on basic view/filter. Export requires generating .ics files and handling per-team filtered exports. Add after validating public view usage.

5. **What happens if admin route (/admin) is accessed on mobile?**
   - What we know: Admin dashboard has drag-drop interface optimized for desktop
   - What's unclear: Whether to block mobile access to admin or allow with warning
   - Recommendation: **Allow but show warning**. Admin might need to make quick changes from phone. Show toast message: "Admin dashboard works best on desktop. Some features may be difficult to use on mobile."

## Sources

### Primary (HIGH confidence)
- [React Router Official Documentation](https://reactrouter.com/) - Routing setup and patterns
- [React Router v7 Guide (LogRocket)](https://blog.logrocket.com/react-router-v7-guide/) - Latest v7 features and migration
- [MDN: Media Query Fundamentals](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Media_queries) - CSS media query syntax and best practices
- [BrowserStack: CSS Media Query Breakpoints Guide](https://www.browserstack.com/guide/what-are-css-and-media-query-breakpoints) - Responsive breakpoint recommendations
- [Using React's useEffect Hook to Fetch Data and Periodically Refresh (Plain English)](https://plainenglish.io/blog/using-reacts-useeffect-hook-to-fetch-data-and-periodically-refresh-that-data-2a69b6d44081) - Polling implementation pattern

### Secondary (MEDIUM confidence)
- [React Router Protected Routes (Robin Wieruch)](https://www.robinwieruch.de/react-router-private-routes/) - Public vs protected route patterns
- [Authentication with React Router v6 (LogRocket)](https://blog.logrocket.com/authentication-react-router-v6/) - Route-based auth patterns
- [Mobiscroll: Responsive Event Calendar](https://mobiscroll.com/event-calendar-scheduler) - Mobile calendar design patterns
- [Calendar UI Examples (Eleken)](https://www.eleken.co/blog-posts/calendar-ui) - Calendar UX best practices
- [WebSockets vs Long Polling (RxDB)](https://rxdb.info/articles/websockets-sse-polling-webrtc-webtransport.html) - When to use polling vs WebSockets
- [React Context to Share State Between Components (DigitalOcean)](https://www.digitalocean.com/community/tutorials/how-to-share-state-across-react-components-with-context) - Context API patterns
- [React Dropdown Filtering (Syncfusion)](https://ej2.syncfusion.com/react/documentation/drop-down-list/filtering) - Filter dropdown patterns
- [Mobile-First UX Design Best Practices (Trinergy)](https://www.trinergydigital.com/news/mobile-first-ux-design-best-practices-in-2026) - Mobile UX guidelines
- [Mobile App Accessibility Guide (Accessibility Checker)](https://www.accessibilitychecker.org/guides/mobile-apps-accessibility/) - Touch target sizes, screen reader support

### Tertiary (LOW confidence)
- Various WebSearch results on React Router setup with Vite, polling implementations, and responsive design - useful for understanding current ecosystem but not cited as authoritative sources

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - React Router v6/v7 is industry standard, well-documented, stable release
- Architecture: HIGH - Patterns verified against official docs, adapted from existing Phase 1-5 code structure
- Responsive design: HIGH - CSS media queries are well-established, 768px breakpoint is standard across industry
- Polling: HIGH - useEffect + setInterval is standard React pattern, verified in multiple sources
- Mobile UX: MEDIUM - Best practices verified but not tested on actual project data

**Research date:** 2026-02-10
**Valid until:** ~2026-03-10 (30 days - routing patterns are stable, no major changes expected)

**Key assumptions:**
- Public view has no SEO requirements (schedule is not indexed by search engines)
- Schedule updates are infrequent (only when admin saves, maybe 1-10 times per day)
- Denton Soccer is local league (all viewers in same timezone or don't need timezone conversion)
- No authentication required for public view (schedule is not sensitive data)
- Mobile traffic is significant (parents checking schedule on phones at fields)
- React Router v7 is stable (released December 2024, widely adopted)
- Google Apps Script backend cannot support WebSockets (Apps Script is serverless HTTP-only)

**Research limitations:**
- Did not test mobile UX on real devices (patterns based on industry standards)
- Did not profile polling impact on Google Apps Script quotas (assumed 30-second polling is acceptable)
- Did not verify calendar grid responsiveness on all tablet sizes (768px breakpoint is standard but may need adjustment)
- Did not implement proof-of-concept for filter dropdowns (pattern based on React examples)
