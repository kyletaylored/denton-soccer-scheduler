# Denton Soccer Association Scheduler

## What This Is

A serverless, single-page application that transforms soccer practice scheduling from manual spreadsheet work into visual drag-and-drop. Admins assign hundreds of teams across dozens of fields using a calendar interface connected to Google Sheets. Parents and coaches view schedules through a mobile-friendly public page.

## Core Value

Administrators must be able to visually assign practice times without spreadsheet errors, and parents must instantly see accurate schedules.

## Requirements

### Validated

- ✓ React + Vite development environment — existing
- ✓ Basic project structure with components — existing

### Active

- [ ] Google Apps Script API endpoint that reads/writes to Google Sheets
- [ ] Google Sheets database with Requests, Fields, Schedule, and Config tabs
- [ ] Admin authentication via shared password (verified by Apps Script)
- [ ] Admin dashboard with unassigned requests sidebar
- [ ] Visual calendar displaying fields as resources and time slots
- [ ] Drag-and-drop from sidebar to calendar to assign practice times
- [ ] Field splitting support (e.g., Field 6 becomes 6A and 6B)
- [ ] Division restrictions (U10 cannot be scheduled on U6 fields)
- [ ] Conflict detection (prevent double-booking same field/time)
- [ ] Batch save to Google Sheets with dirty state tracking
- [ ] Public view page with team/division filtering
- [ ] Mobile-responsive public view (read-only)
- [ ] Admin interface optimized for desktop use

### Out of Scope

- Real-time collaboration (multiple admins editing simultaneously) — Complexity exceeds benefit for single-admin workflow
- Email notifications to coaches — Association already has communication channels via existing Google Workspace
- Mobile admin interface — Drag-and-drop on touch devices creates UX complexity; desktop is sufficient
- Enterprise authentication (OAuth, SSO) — Shared password meets security needs for local volunteer organization
- Historical season management — Focus on current season only; past schedules live in archived Google Sheets
- Automatic scheduling algorithm — Admin expertise required for complex field/division rules; tool assists, doesn't replace judgment

## Context

**Current Workflow Pain Points:**
- Coaches submit practice preferences via Google Form
- Responses sit in raw spreadsheet with 200+ rows
- Admin manually cross-references fields, times, divisions, and conflicts
- Mental overhead tracking field splits and age restrictions
- Schedule distribution requires manual PDF generation and email blasts
- Any change requires regenerating and redistributing entire schedule

**Existing Infrastructure:**
- Google Workspace (Forms + Sheets) already in use
- Coaches and parents familiar with Google ecosystem
- No budget for paid hosting or cloud services
- Association owns all data files within Google Drive

**Technical Environment:**
- Vite React template already initialized (from codebase map)
- Modern browser support assumed (last 2 versions Chrome/Safari/Firefox)
- GitHub account available for Pages hosting

## Constraints

- **Timeline**: Fall season approaching — must ship working system before registration closes
- **Budget**: $0 ongoing costs — must use free tiers (Google Sheets, GitHub Pages)
- **Technology**: Locked to Google Workspace backend — association policy requires data stay within Google Drive
- **Authentication**: No cloud auth providers — must use self-hosted password check via Apps Script
- **CORS**: Apps Script Web App deployment requires `Content-Type: text/plain` workaround to bypass preflight
- **Performance**: Apps Script cold start can take 2-3 seconds on first request — must show loading state
- **Desktop Admin**: Drag-and-drop interface requires mouse precision — mobile admin not required
- **Mobile Viewing**: Parents check schedules on phones — public view must be responsive

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Google Sheets as database | Zero cost, admins already familiar, data ownership stays with association | — Pending |
| Apps Script Web App API | Only free serverless option that connects to Sheets without OAuth complexity | — Pending |
| Shared password auth | Simple, sufficient security for volunteer organization, no external dependencies | — Pending |
| GitHub Pages hosting | Free static hosting, familiar developer workflow, zero maintenance | — Pending |
| Mantine UI library | Professional components out of box, calendar + form primitives reduce build time | — Pending |
| Zustand for state | Lightweight, handles "unsaved changes" tracking without Redux complexity | — Pending |
| No real-time sync | Single admin workflow means optimistic updates sufficient, avoids WebSocket complexity | — Pending |
| Desktop-first admin UX | Drag-and-drop requires precision, volunteers will use laptops for scheduling work | — Pending |

---
*Last updated: 2026-02-09 after initialization*
