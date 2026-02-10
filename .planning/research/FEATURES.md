# Feature Research

**Domain:** Sports Practice Scheduling / Resource Calendar Admin Tool
**Researched:** 2026-02-09
**Confidence:** MEDIUM (training data only, web verification unavailable)

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Visual calendar grid | Standard calendar UX, users need to see time/resource matrix | MEDIUM | Week/day views, time slots, resource columns (fields). Desktop-optimized. |
| Drag-and-drop scheduling | Industry standard for manual scheduling, faster than forms | HIGH | Event creation, move between slots, resize for duration. Requires collision detection. |
| Conflict detection (hard) | Critical for sports: double-booking fields = angry parents | MEDIUM | Real-time validation: same field + overlapping time = error. Visual feedback before save. |
| Save/load schedule state | Must persist work between sessions | LOW | localStorage for quick start, then DB export/import for durability. |
| Public read-only view | Parents need to see schedules on mobile | MEDIUM | Separate URL, no auth needed, mobile-responsive, filterable by team/division. |
| Print-friendly output | Coaches still print schedules for field use | LOW | CSS print styles, condensed layout, one-page-per-week option. |
| Event details panel | See/edit practice details: team, division, field, time, notes | MEDIUM | Click event to open, edit inline or modal. Must show all constraint violations. |
| Undo/redo | Mistakes happen with drag-drop, needs quick recovery | MEDIUM | Action history stack (move, create, delete), limit to 20-50 actions. |
| Basic field metadata | Fields have names, some split into sub-sections | LOW | Field name, capacity (# simultaneous practices), split configuration (half/thirds). |
| Visual conflict indicators | Before publishing, admin must see all violations | MEDIUM | Red highlights on conflicting events, summary panel listing all issues. |
| Schedule validation panel | Checklist of rules before publish (age restrictions, field availability) | MEDIUM | Pre-publish gate: list all constraint violations, block publish if critical errors exist. |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Visual constraint system | SEE conflicts while dragging (vs spreadsheet blindness) | HIGH | Real-time ghost preview, red zones for conflicts, green zones for valid drops. Competitive vs Excel. |
| Request-to-schedule workflow | Import coach requests, visually assign them (vs copy-paste chaos) | MEDIUM | Import CSV from Google Form, unassigned queue, drag onto calendar. Tracks "assigned" state. |
| Division-specific rules | Automatically enforce age-appropriate field times (U6 not after 7pm) | MEDIUM | Configurable rules: division X → field types, time ranges. Warn/block violations. |
| Field split visualization | Visually show field halves/thirds in calendar | HIGH | Single field with horizontal lanes, drop onto sub-sections. Better than "Field 1A, Field 1B" labels. |
| Mobile-responsive public view | Parents view on phones, filter by kid's team | MEDIUM | Touch-friendly, filter by team/division/field, add to phone calendar. Most parents are mobile. |
| Change history / audit log | "Who moved my practice?" accountability | MEDIUM | Log all changes with timestamp, show in UI. Prevents admin disputes. |
| Export options | Export to PDF, CSV, or iCal for distribution | MEDIUM | Multiple formats for different audiences: coaches (PDF), spreadsheet users (CSV), calendar apps (iCal). |
| Quick-filter views | "Show only U10", "Show only Field 3", "Show only Monday" | LOW | Toggles in UI, grays out filtered items. Reduces visual clutter during editing. |
| Color-coding by division | Visual grouping: U6=blue, U8=green, U10=red | LOW | Auto-assign or configurable colors. Faster pattern recognition than reading labels. |
| Conflict auto-resolution suggestions | "Move this practice 30min later?" one-click fixes | HIGH | AI-lite: detect conflict, find nearest valid slot, offer as quick action. Saves manual searching. |
| Bulk operations | "Move all Monday U8 practices to Tuesday" after weather change | MEDIUM | Multi-select events, bulk edit time/field. Critical for rescheduling. |
| Template schedules | "Copy last season's schedule as starting point" | LOW | Save schedule as template, load into new season. Faster than starting from scratch. |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Automated scheduling algorithms | "Just auto-assign everything!" | Sports scheduling has soft constraints (coach preferences, sibling coordination) that algorithms can't model. Auto-schedules often need 50%+ manual fixes. | Import requests, visual assignment with smart suggestions (empty slots highlighted). |
| Real-time multi-admin collaboration | "Two admins editing at once!" | Single-admin tool per project context. Adds WebSocket complexity, conflict resolution UI, auth. Overkill for 1-person workflow. | Single admin desktop tool, published static view for viewers. Avoid operational complexity. |
| Email/SMS notifications | "Notify parents when schedule changes!" | Requires email service, opt-in management, "notify 200 parents" button risk (spam). Scope creep into communication platform. | Publish to public URL, parents bookmark/check. Add "last updated" timestamp. Manual communication stays in admin's control. |
| Coach login / request portal | "Coaches submit through the app!" | Adds auth, user management, request form builder. Google Forms already does this well. | Import CSV from existing Google Form. Don't rebuild form infrastructure. |
| In-app chat / comments | "Coaches ask questions on events!" | Communication platform scope creep. Moderation, notifications, spam. Distracts from core scheduling. | Event notes field for admin annotations. External communication stays external (email, Slack). |
| Mobile admin editing | "Schedule on phone!" | Drag-drop on mobile is painful, conflict detection harder to see on small screen. Designing for mobile compromises desktop UX. | Desktop-first admin tool (where precision matters), mobile-optimized read-only public view. |
| Recurring event patterns | "Every Monday 6-7pm for 8 weeks" | Sounds simple, but: skip holidays? reschedule rain-outs? bulk edit? Recurrence logic is complex, often needs breaking. | Bulk create (template + loop), then manual adjustments. Simpler than recurrence exceptions. |
| Advanced permissions / roles | "Assistant admin can edit U8 only" | Adds RBAC complexity. Project context says single admin. | Single admin, full access. If delegation needed later, add single read-only link. |
| Integration with league management systems | "Sync with TeamSnap/LeagueApps" | API integration requires maintenance as external systems change. Not in MVP scope. | Export to standard formats (CSV, iCal) for manual import elsewhere. |
| Weather alerts / field closures | "Auto-cancel practices when it rains" | Requires weather API, field closure rules, notification logic. Out of core scheduling scope. | Manual field closure mode (gray out times), admin handles communication externally. |

## Feature Dependencies

```
Visual Calendar Grid
    └──requires──> Calendar rendering library (FullCalendar, TUI Calendar, or custom)
    └──enables──> Drag-and-drop scheduling

Drag-and-drop Scheduling
    └──requires──> Visual calendar grid
    └──requires──> Event state management
    └──enables──> Conflict detection (hard)
    └──enables──> Undo/redo

Conflict Detection (hard)
    └──requires──> Event state management
    └──requires──> Time/resource overlap algorithm
    └──enhances──> Drag-and-drop (real-time feedback)

Save/Load Schedule State
    └──requires──> Data serialization (JSON)
    └──enables──> Public read-only view (shared data)
    └──enables──> Template schedules

Public Read-only View
    └──requires──> Save/load schedule state
    └──requires──> Separate URL routing
    └──benefits-from──> Mobile-responsive design
    └──benefits-from──> Color-coding by division

Request-to-schedule Workflow
    └──requires──> CSV import
    └──requires──> Unassigned queue UI
    └──enhances──> Drag-and-drop (populate from queue)

Division-specific Rules
    └──requires──> Rule configuration UI
    └──requires──> Constraint validation engine
    └──integrates-with──> Conflict detection

Field Split Visualization
    └──requires──> Advanced calendar rendering
    └──requires──> Sub-resource data model
    └──enhances──> Drag-and-drop (drop onto sub-sections)

Undo/Redo
    └──requires──> Action history tracking
    └──requires──> State snapshots
    └──integrates-with──> Drag-and-drop (capture move actions)

Export Options
    └──requires──> Save/load schedule state
    └──benefits-from──> Template rendering (PDF, iCal format)

Bulk Operations
    └──requires──> Multi-select UI
    └──requires──> Batch update logic
    └──integrates-with──> Undo/redo (bulk actions as single undo)

Conflict Auto-resolution Suggestions
    └──requires──> Conflict detection
    └──requires──> Empty slot finder algorithm
    └──enhances──> Conflict detection (actionable feedback)
```

### Dependency Notes

- **Drag-and-drop requires visual calendar:** Can't drag what you can't see. Calendar view is foundation.
- **Conflict detection enhances drag-drop:** Real-time feedback (red drop zones) prevents errors before commit.
- **Public view shares data with admin view:** Same data structure, different rendering (read-only, mobile-optimized).
- **Field split visualization is complex:** Requires calendar library with sub-resource support (FullCalendar Premium, TUI Calendar, or custom). Consider deferring.
- **Undo/redo integrates deeply:** Must capture state before every action. Add early or becomes painful retrofit.
- **Request-to-schedule is workflow layer:** Sits above core calendar, can be added after calendar works.

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to validate the concept.

- [ ] **Visual calendar grid (week view)** — Core UX, must see time/resource matrix. Without this, it's just a form.
- [ ] **Drag-and-drop event creation** — Manual assignment of practices to time slots. Core value prop vs spreadsheets.
- [ ] **Hard conflict detection (same field + time overlap)** — Critical: prevents double-booking fields. Real-time visual feedback.
- [ ] **Save/load schedule to JSON** — Persist work between sessions. Start with localStorage, add export to file.
- [ ] **Public read-only view (basic)** — Separate URL, shows same calendar, no editing. Desktop-first, mobile readable.
- [ ] **Event details panel (team, field, time)** — Click event to see/edit details. Minimal fields for MVP: team name, division, field, time.
- [ ] **Undo/redo (last 10 actions)** — Mistakes happen with drag-drop. Essential for confidence.
- [ ] **Visual conflict indicators** — Red borders on conflicting events, prevent publish if conflicts exist.
- [ ] **Print-friendly view** — Coaches need printable schedules. CSS print styles, one-week-per-page.

**Why these features:** Admin can visually build a schedule, catch conflicts, save work, publish for viewing. Validates core workflow: "Is drag-drop + conflict detection better than spreadsheets?"

### Add After Validation (v1.x)

Features to add once core is working.

- [ ] **Request-to-schedule workflow (CSV import)** — Import from Google Form, drag from unassigned queue onto calendar. Adds structured data input.
- [ ] **Division-specific rules (age-appropriate times)** — Configurable constraints: U6 only 5-6pm, U12 can go to 8pm. Automates policy enforcement.
- [ ] **Mobile-responsive public view** — Parents view on phones. Touch-friendly, filter by team. High value after proving desktop works.
- [ ] **Color-coding by division** — Visual grouping. Low complexity, high clarity. Add after data model stabilizes.
- [ ] **Export to PDF/CSV** — Distribution formats. Add after core scheduling workflow proves valuable.
- [ ] **Quick-filter views** — "Show only U10" toggles. Reduces clutter during editing. Add when schedules get complex.
- [ ] **Change history / audit log** — "Who moved this?" accountability. Add if multi-session usage reveals tracking need.
- [ ] **Template schedules** — Copy last season. Add once admins have successful seasons to reuse.

**Triggers for adding:**
- **Request workflow:** Admin says "Copy-pasting from Google Form is tedious"
- **Mobile view:** Parents complain "Can't read this on my phone"
- **Color-coding:** Admin says "Hard to tell divisions apart"
- **Export:** Coaches request "Send me a PDF"

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] **Field split visualization (halves/thirds)** — Complex rendering, high value for larger fields. Wait for user demand proof.
- [ ] **Conflict auto-resolution suggestions** — "Move to 6:30pm?" one-click fixes. AI-lite feature, defer until conflict patterns understood.
- [ ] **Bulk operations** — Multi-select, bulk edit. Wait for weather reschedule use case to emerge.
- [ ] **Advanced rule engine** — Custom constraints beyond age/time. Wait for "I need to enforce X" requests.
- [ ] **Integration with external calendars (iCal sync)** — Requires iCal format generation, calendar app testing. Defer until export format requests accumulate.

**Why defer:**
- **Field splits:** High complexity, uncertain value. Current workaround: "Field 1A", "Field 1B" as separate resources.
- **Auto-resolution:** Requires understanding conflict patterns first. Premature optimization.
- **Bulk ops:** Rare use case (weather), don't over-engineer for edge cases.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority | Notes |
|---------|------------|---------------------|----------|-------|
| Visual calendar grid | HIGH | MEDIUM | P1 | Foundation, enables all other features |
| Drag-and-drop scheduling | HIGH | HIGH | P1 | Core value prop, differentiator vs spreadsheets |
| Hard conflict detection | HIGH | MEDIUM | P1 | Critical for sports scheduling, prevents errors |
| Save/load schedule | HIGH | LOW | P1 | Must persist work, quick win |
| Public read-only view | HIGH | MEDIUM | P1 | Distribution is core use case |
| Event details panel | HIGH | LOW | P1 | Basic CRUD, required for editing |
| Undo/redo | MEDIUM | MEDIUM | P1 | Essential with drag-drop, prevents frustration |
| Visual conflict indicators | HIGH | LOW | P1 | Surface errors before publish |
| Print-friendly view | MEDIUM | LOW | P1 | Coaches need physical schedules |
| Request-to-schedule workflow | MEDIUM | MEDIUM | P2 | Improves workflow, not blocking |
| Division-specific rules | MEDIUM | MEDIUM | P2 | Policy enforcement, high value for complex orgs |
| Mobile-responsive public view | HIGH | MEDIUM | P2 | High value, but MVP can launch desktop-first |
| Color-coding by division | MEDIUM | LOW | P2 | Quick add, high clarity improvement |
| Export to PDF/CSV | MEDIUM | MEDIUM | P2 | Distribution format flexibility |
| Quick-filter views | LOW | LOW | P2 | Nice-to-have, reduces clutter |
| Change history / audit log | LOW | MEDIUM | P2 | Accountability, wait for multi-session usage |
| Template schedules | LOW | LOW | P2 | Fast second-season setup |
| Field split visualization | MEDIUM | HIGH | P3 | Complex, workaround exists (separate resources) |
| Conflict auto-resolution | MEDIUM | HIGH | P3 | AI-lite, defer until patterns understood |
| Bulk operations | LOW | MEDIUM | P3 | Edge case (weather), don't over-engineer |
| Advanced rule engine | LOW | HIGH | P3 | Wait for custom constraint requests |
| iCal sync integration | LOW | MEDIUM | P3 | Nice-to-have, export CSV works for now |

**Priority key:**
- **P1:** Must have for launch (validates core workflow)
- **P2:** Should have, add when MVP proves valuable (improves workflow)
- **P3:** Nice to have, future consideration (wait for user demand)

## Competitor Feature Analysis

| Feature | TeamSnap/LeagueApps (Enterprise) | Google Calendar (Free) | Excel/Sheets (Manual) | Our Approach |
|---------|----------------------------------|------------------------|------------------------|--------------|
| Drag-drop scheduling | Yes (complex, multi-feature app) | No (manual event entry) | No (copy-paste cells) | **Yes (core feature, simple focused UI)** |
| Conflict detection | Automated (warnings) | Manual (users spot overlaps) | Manual (conditional formatting if configured) | **Automated real-time visual feedback** |
| Resource scheduling | Yes (fields, facilities) | Via shared calendars (clunky) | Manual column headers | **Yes (fields as calendar columns)** |
| Public viewing | Yes (team pages, app required) | Yes (share link, Google account friction) | Yes (share link, no mobile optimization) | **Yes (no-auth public URL, mobile-responsive)** |
| Mobile editing | Yes (native apps) | Yes (mobile web/app) | Painful (spreadsheet on phone) | **No (desktop admin, mobile view-only)** |
| Request workflow | Yes (integrated forms) | No | No (Google Form → manual copy) | **Yes (import CSV from Google Form)** |
| Cost | $100-500/year | Free | Free | **Free (self-hosted or static)** |
| Setup complexity | High (onboarding, training) | Low (existing Google users) | Low (spreadsheet familiarity) | **Low (single-page app, no account)** |

**Competitive positioning:**
- **vs TeamSnap/LeagueApps:** Simpler, free, focused on scheduling only (not full league management)
- **vs Google Calendar:** Better conflict detection, resource view, scheduling-specific UX
- **vs Excel/Sheets:** Visual drag-drop, real-time conflict detection, mobile viewing
- **Niche:** Single-admin sports scheduling where existing tools are overkill (TeamSnap) or under-powered (Sheets)

## Domain-Specific Considerations

### Sports Practice Scheduling Unique Constraints

1. **Field splits:** Soccer fields often split into halves/thirds for younger divisions (U6/U8). Traditional calendar apps treat resources as atomic. Consider:
   - **MVP workaround:** "Field 1A", "Field 1B" as separate resources
   - **Future enhancement:** Visual split lanes within single field resource

2. **Age-appropriate times:** Younger kids (U6/U8) practice 5-6pm, older kids (U12-U18) can go until 8-9pm. Hard-coded policy enforcement needed:
   - **Configurable rules:** Division → allowed time ranges
   - **Visual feedback:** Gray out invalid drop zones for division

3. **Coach preferences vs hard constraints:** Coaches request "Mondays 6pm preferred" but schedulers must balance across all teams. Avoid over-engineering soft constraints:
   - **MVP:** Import requests as data, admin manually assigns
   - **Future:** Highlight unmet preferences (warning, not error)

4. **Weather reschedules:** Spring soccer = rain cancellations. Bulk rescheduling is reality:
   - **MVP:** Undo/redo + manual drag to new dates
   - **Future:** Bulk select + offset (move all Monday to Tuesday)

5. **Season structure:** 8-12 week seasons, then rebuild schedule. Template reuse is high-value:
   - **MVP:** Export JSON, import to new season
   - **Future:** "Save as template" with smart date offset

### Technical Constraints

1. **Desktop admin, mobile viewing:** Don't compromise desktop drag-drop UX for mobile editing. Mobile is for parents (read-only), not admins.

2. **No backend in MVP:** Static site or localStorage first. Avoid server complexity until multi-device sync is required.

3. **Conflict detection performance:** With 50 teams × 2 practices/week = 100 events, O(n²) overlap checks are fine. Optimize if exceeds 500 events.

4. **Print layout:** Coaches print schedules for field use. PDF export or CSS print styles are MVP requirements, not nice-to-haves.

## Sources

**Note:** Web verification tools (WebSearch, WebFetch) were unavailable during research. Findings based on training data knowledge of:

- Scheduling application patterns (FullCalendar, DHTMLX Scheduler, TUI Calendar)
- Sports league management systems (TeamSnap, LeagueApps, SportsEngine)
- Resource booking systems (Calendly, Resource Guru, Booker)
- Calendar application standards (Google Calendar, Outlook Calendar)

**Confidence level:** MEDIUM
- Table stakes features: HIGH confidence (industry standard patterns)
- Differentiators: MEDIUM confidence (competitive analysis based on training data)
- Anti-features: MEDIUM-HIGH confidence (common pitfalls in scheduling systems)
- Implementation complexity: MEDIUM confidence (depends on chosen tech stack)

**Recommended validation:**
- Review competitor products directly (TeamSnap, LeagueApps demos)
- Survey Denton Soccer admins: "What features do you wish spreadsheets had?"
- Test calendar libraries (FullCalendar, TUI Calendar) for drag-drop + resource views

---
*Feature research for: Denton Soccer Association Scheduler*
*Researched: 2026-02-09*
*Confidence: MEDIUM (training data only, web verification unavailable)*
