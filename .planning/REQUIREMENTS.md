# Requirements: Denton Soccer Association Scheduler

**Defined:** 2026-02-09
**Core Value:** Administrators must be able to visually assign practice times without spreadsheet errors, and parents must instantly see accurate schedules.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Backend & Data

- [ ] **BACKEND-01**: Google Sheets database with four tabs (Requests, Fields, Schedule, Config)
- [ ] **BACKEND-02**: Apps Script Web App API endpoint that reads schedule data
- [ ] **BACKEND-03**: Apps Script Web App API endpoint that writes schedule assignments
- [ ] **BACKEND-04**: CORS workaround using text/plain MIME type (not application/json)
- [ ] **BACKEND-05**: Field configuration table (ID, name, capacity, divisions allowed)
- [ ] **BACKEND-06**: Request normalization from Google Form responses to structured format
- [ ] **BACKEND-07**: Server-side conflict detection before writing to Sheets
- [ ] **BACKEND-08**: Batch save operations to minimize Apps Script API calls

### Authentication & Security

- [ ] **AUTH-01**: Admin can authenticate with shared password verified by Apps Script
- [ ] **AUTH-02**: Write endpoints require password authentication
- [ ] **AUTH-03**: Read endpoints are public (no authentication required)
- [ ] **AUTH-04**: Password is hashed before transmission (not sent in plain text)

### Calendar Visualization

- [ ] **CAL-01**: Visual calendar grid displays time slots (3pm-10pm) on Y-axis
- [ ] **CAL-02**: Calendar displays fields as resource columns on X-axis
- [ ] **CAL-03**: Calendar shows week view optimized for desktop
- [ ] **CAL-04**: Assigned events display on calendar with team name and division
- [ ] **CAL-05**: Events are color-coded by division for quick visual identification
- [ ] **CAL-06**: Calendar defaults to current week on load
- [ ] **CAL-07**: Calendar allows navigation to previous/next weeks

### Drag-and-Drop Scheduling

- [ ] **DRAG-01**: Unassigned requests appear in sidebar with team name, division, preferences
- [ ] **DRAG-02**: Admin can drag request from sidebar to calendar time slot
- [ ] **DRAG-03**: Dropped request creates new assignment on calendar
- [ ] **DRAG-04**: Admin can drag existing assignment to different time/field
- [ ] **DRAG-05**: Admin can drag assignment back to sidebar to unassign
- [ ] **DRAG-06**: Optimistic UI updates (calendar updates immediately on drop)
- [ ] **DRAG-07**: Dragged event shows ghost preview at drop location

### Conflict Detection & Validation

- [ ] **CONFLICT-01**: System detects time overlap conflicts (same field, overlapping times)
- [ ] **CONFLICT-02**: System prevents dropping event on conflicting time slot
- [ ] **CONFLICT-03**: Conflicting drop zones show red visual indicator during drag
- [ ] **CONFLICT-04**: Valid drop zones show green visual indicator during drag
- [ ] **CONFLICT-05**: System shows conflict summary panel listing all violations
- [ ] **CONFLICT-06**: Conflicts block publish operation until resolved
- [ ] **CONFLICT-07**: Server-side validation prevents saving conflicting assignments

### Division & Field Rules

- [ ] **RULES-01**: System enforces division-to-field restrictions (U10 cannot use U6 fields)
- [ ] **RULES-02**: Field capacity constraints prevent over-booking (max assignments per time slot)
- [ ] **RULES-03**: Division configuration defines age ranges and allowed fields
- [ ] **RULES-04**: System validates division rules during drag-drop operations

### State Management & Persistence

- [ ] **STATE-01**: Application tracks "dirty" assignments (unsaved changes)
- [ ] **STATE-02**: Visual indicator shows unsaved changes exist
- [ ] **STATE-03**: Debounced auto-save triggers 5 seconds after last change
- [ ] **STATE-04**: Failed saves rollback UI to previous state
- [ ] **STATE-05**: Success message confirms save completion with timestamp
- [ ] **STATE-06**: Application loads current schedule from Google Sheets on mount
- [ ] **STATE-07**: Loading spinner shows during data fetch operations

### Undo/Redo

- [ ] **UNDO-01**: Admin can undo last drag-drop operation (Ctrl+Z or button)
- [ ] **UNDO-02**: Admin can redo previously undone operation (Ctrl+Y or button)
- [ ] **UNDO-03**: Undo history stores last 20 operations
- [ ] **UNDO-04**: Undo/redo buttons show enabled/disabled state

### Event Management

- [ ] **EVENT-01**: Admin can click event to view details panel
- [ ] **EVENT-02**: Details panel shows team, division, field, time, duration, notes
- [ ] **EVENT-03**: Admin can edit event details in modal/panel
- [ ] **EVENT-04**: Admin can delete event from details panel
- [ ] **EVENT-05**: Event changes trigger conflict re-validation

### Public View

- [ ] **PUBLIC-01**: Public view displays read-only schedule at dedicated URL
- [ ] **PUBLIC-02**: Public view is mobile-responsive (no horizontal scroll)
- [ ] **PUBLIC-03**: Public view allows filtering by team name
- [ ] **PUBLIC-04**: Public view allows filtering by division
- [ ] **PUBLIC-05**: Public view displays events in list format on mobile (<768px)
- [ ] **PUBLIC-06**: Public view displays calendar grid on tablet/desktop (≥768px)
- [ ] **PUBLIC-07**: Public view has no authentication requirement
- [ ] **PUBLIC-08**: Public view updates automatically when admin saves changes

### Request Import & Workflow

- [ ] **IMPORT-01**: System imports requests from Google Form responses sheet
- [ ] **IMPORT-02**: Imported requests populate unassigned sidebar
- [ ] **IMPORT-03**: Request cards show preferred days and times
- [ ] **IMPORT-04**: Assigned requests are removed from sidebar
- [ ] **IMPORT-05**: System tracks assignment status (unassigned/assigned/archived)

### Polish & Usability

- [ ] **UI-01**: Print-friendly CSS styles for schedule output
- [ ] **UI-02**: Loading states show during all async operations
- [ ] **UI-03**: Error messages are user-friendly (not "Error 500")
- [ ] **UI-04**: Empty calendar shows helpful message ("Drag from sidebar to assign")
- [ ] **UI-05**: Calendar scrolls to current time range (not midnight)
- [ ] **UI-06**: Sidebar search filters requests by team name
- [ ] **UI-07**: "Last saved" timestamp displays after successful save

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Advanced Features

- **EXPORT-01**: Export schedule to PDF format
- **EXPORT-02**: Export schedule to CSV format
- **EXPORT-03**: Export schedule to iCal format for calendar apps
- **TEMPLATE-01**: Save schedule as template for next season
- **TEMPLATE-02**: Load schedule from template with date offset
- **BULK-01**: Bulk select multiple events for mass operations
- **BULK-02**: Move selected events to different day/time
- **AUDIT-01**: Change history log showing who changed what and when
- **AUDIT-02**: Audit log visible to admins in UI

### Multi-Admin Support

- **MULTI-01**: Optimistic locking prevents concurrent edit conflicts
- **MULTI-02**: Stale data detection forces refresh before save
- **MULTI-03**: Per-user authentication (not shared password)
- **MULTI-04**: Activity feed shows recent changes by other admins

### Field Splits

- **FIELD-01**: Visual field split display (Field 6 becomes 6A, 6B lanes)
- **FIELD-02**: Drag to specific field lane (not just field ID)
- **FIELD-03**: Split configuration defines how fields divide

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Automated scheduling algorithm | Admin expertise required for complex constraints; tool assists, doesn't replace judgment |
| Real-time collaboration (simultaneous editing) | Single-admin workflow; complexity exceeds benefit |
| Email/SMS notifications to coaches | Association has existing Google Workspace communication channels |
| Mobile admin interface (drag-drop on touch) | Touch UX is poor for drag-drop; desktop admin is sufficient |
| Coach login portal | Requests collected via existing Google Form; no need for custom portal |
| In-app chat/messaging | Out of scope; use existing communication tools |
| Weather alerts | External integration complexity; out of scope for v1 |
| Historical season management | Focus on current season; past schedules archived in Google Sheets |
| League management features (rosters, scores, standings) | Dedicated scheduling tool, not full league management system |
| OAuth/SSO authentication | Shared password sufficient for volunteer organization; OAuth complexity unnecessary |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| BACKEND-01 | Phase 1 | Pending |
| BACKEND-02 | Phase 1 | Pending |
| BACKEND-03 | Phase 1 | Pending |
| BACKEND-04 | Phase 1 | Pending |
| BACKEND-05 | Phase 1 | Pending |
| BACKEND-06 | Phase 2 | Pending |
| BACKEND-07 | Phase 5 | Pending |
| BACKEND-08 | Phase 1 | Pending |
| AUTH-01 | Phase 1 | Pending |
| AUTH-02 | Phase 1 | Pending |
| AUTH-03 | Phase 1 | Pending |
| AUTH-04 | Phase 1 | Pending |
| STATE-01 | Phase 2 | Pending |
| STATE-02 | Phase 2 | Pending |
| STATE-03 | Phase 2 | Pending |
| STATE-04 | Phase 2 | Pending |
| STATE-05 | Phase 2 | Pending |
| STATE-06 | Phase 2 | Pending |
| STATE-07 | Phase 2 | Pending |
| IMPORT-01 | Phase 2 | Pending |
| IMPORT-02 | Phase 2 | Pending |
| IMPORT-03 | Phase 2 | Pending |
| IMPORT-04 | Phase 2 | Pending |
| IMPORT-05 | Phase 2 | Pending |
| CAL-01 | Phase 3 | Pending |
| CAL-02 | Phase 3 | Pending |
| CAL-03 | Phase 3 | Pending |
| CAL-04 | Phase 3 | Pending |
| CAL-05 | Phase 3 | Pending |
| CAL-06 | Phase 3 | Pending |
| CAL-07 | Phase 3 | Pending |
| EVENT-01 | Phase 3 | Pending |
| EVENT-02 | Phase 3 | Pending |
| EVENT-03 | Phase 3 | Pending |
| EVENT-04 | Phase 3 | Pending |
| EVENT-05 | Phase 3 | Pending |
| DRAG-01 | Phase 4 | Pending |
| DRAG-02 | Phase 4 | Pending |
| DRAG-03 | Phase 4 | Pending |
| DRAG-04 | Phase 4 | Pending |
| DRAG-05 | Phase 4 | Pending |
| DRAG-06 | Phase 4 | Pending |
| DRAG-07 | Phase 4 | Pending |
| UNDO-01 | Phase 4 | Pending |
| UNDO-02 | Phase 4 | Pending |
| UNDO-03 | Phase 4 | Pending |
| UNDO-04 | Phase 4 | Pending |
| CONFLICT-01 | Phase 5 | Pending |
| CONFLICT-02 | Phase 5 | Pending |
| CONFLICT-03 | Phase 5 | Pending |
| CONFLICT-04 | Phase 5 | Pending |
| CONFLICT-05 | Phase 5 | Pending |
| CONFLICT-06 | Phase 5 | Pending |
| CONFLICT-07 | Phase 5 | Pending |
| RULES-01 | Phase 5 | Pending |
| RULES-02 | Phase 5 | Pending |
| RULES-03 | Phase 5 | Pending |
| RULES-04 | Phase 5 | Pending |
| PUBLIC-01 | Phase 6 | Pending |
| PUBLIC-02 | Phase 6 | Pending |
| PUBLIC-03 | Phase 6 | Pending |
| PUBLIC-04 | Phase 6 | Pending |
| PUBLIC-05 | Phase 6 | Pending |
| PUBLIC-06 | Phase 6 | Pending |
| PUBLIC-07 | Phase 6 | Pending |
| PUBLIC-08 | Phase 6 | Pending |
| UI-01 | Phase 7 | Pending |
| UI-02 | Phase 7 | Pending |
| UI-03 | Phase 7 | Pending |
| UI-04 | Phase 7 | Pending |
| UI-05 | Phase 7 | Pending |
| UI-06 | Phase 7 | Pending |
| UI-07 | Phase 7 | Pending |

**Coverage:**
- v1 requirements: 62 total
- Mapped to phases: 62
- Unmapped: 0

---
*Requirements defined: 2026-02-09*
*Last updated: 2026-02-09 after roadmap creation*
