# Google Sheets Database Structure

This document describes the actual structure of the Google Sheets database for the Denton Soccer Scheduler application.

**Spreadsheet ID:** `1KLLvXhegfPb_JHmiys2881PEl1618vVIKa26RlQ_I7c`

## Overview

The Google Sheet "Denton Soccer Scheduler DB" serves as the database backend with four tabs:

- **Requests:** Team practice requests (Google Form-powered)
- **Fields:** Available field resources (28 fields)
- **Schedule:** Assigned practice times
- **Config:** Application configuration

## Tab Structures

### Requests Tab (Google Form-powered)

This tab receives submissions from a Google Form with first/second choice preferences for flexible scheduling.

**Columns:**

- `Timestamp` - Auto-populated by Google Form
- `Team Name` - Name of the team requesting practice time
- `Age Division` - Division level (U4-U8, U9-U12, U13+, etc.)
- `Coach Name` - Name of the team's coach
- `Coach Email` - Contact email for the coach
- `Practice Days (first choice)` - Preferred day of week
- `Practice Days (second choice)` - Alternative day of week
- `Start Time (first choice)` - Preferred start time
- `End Time (first choice)` - Preferred end time for first choice
- `Start Time (second choice)` - Alternative start time
- `End Time (second choice)` - Alternative end time for second choice
- `Comments` - Additional notes or special requests
- `Season` - Current season being scheduled (ie, Spring 2026)
- `Status` - Processing status (unassigned, assigned, etc.)

**Key Features:**

- First/second choice preferences enable flexible scheduling algorithm
- Form-driven input ensures consistent data format
- Email field enables automated notifications

### Fields Tab (28 fields)

Field resources with realistic geographic splits and age-appropriate divisions.

**Columns:**

- `Field ID` - Unique identifier for the field
- `Field Name` - Human-readable name (includes location hints: North/South, East/West)
- `Capacity` - Number of teams that can use simultaneously
- `Allowed Divisions` - Comma-separated list of age divisions (U4-U8, U9-U12, U13+)

**Sample Data:**
28 fields with realistic attributes:

- Geographic distribution (North/South, East/West indicators)
- Capacity variations (1-2 teams per field)
- Age-appropriate division assignments

### Schedule Tab

Assigned practice times resulting from the scheduling algorithm.

**Columns:**

- `ID` - Unique schedule entry ID
- `Request ID` - Reference to originating request
- `Team Name` - Name of the scheduled team
- `Division` - Age division
- `Field ID` - Assigned field identifier
- `Field Name` - Assigned field name
- `Date` - Practice date
- `Start Time` - Practice start time
- `End Time` - Practice end time
- `Duration` - Length of practice in minutes
- `Notes` - Special instructions or notes
- `Assigned At` - Timestamp of assignment

**Status:** Currently empty, will be populated by scheduler

### Config Tab

Application configuration and settings.

**Columns:**

- `Key` - Configuration parameter name
- `Value` - Configuration value
- `Description` - Explanation of the parameter

**Current Values:**

- `admin_password_hash`: (blank) - SHA-256 hash of admin password
- `app_version`: 1.0.0 - Current application version
- `season_name`: Fall 2026 - Current season identifier

## Integration Notes

### Apps Script Access

The spreadsheet is accessed via Google Apps Script using:

```javascript
const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
const requestsSheet = ss.getSheetByName("Requests");
const fieldsSheet = ss.getSheetByName("Fields");
const scheduleSheet = ss.getSheetByName("Schedule");
const configSheet = ss.getSheetByName("Config");
```

### Environment Configuration

The spreadsheet ID is stored in `.env.local`:

```
VITE_SPREADSHEET_ID=1KLLvXhegfPb_JHmiys2881PEl1618vVIKa26RlQ_I7c
```

**Important:** `.env.local` is excluded from version control via `.gitignore` (covered by `*.local` pattern).

## Schema Improvements Over Original Plan

The actual implementation includes several improvements:

1. **First/Second Choice Preferences:** The Requests tab captures both primary and alternate preferences for days and times, enabling more flexible scheduling.

2. **Realistic Field Distribution:** 28 fields with geographic indicators (North/South, East/West) better reflect real-world facility layouts.

3. **Age-Appropriate Divisions:** Fields are tagged with appropriate age divisions (U4-U8, U9-U12, U13+), ensuring proper field assignments.

4. **Form-Powered Input:** Google Form integration ensures consistent data entry and reduces manual input errors.

These enhancements provide better data quality and more scheduling flexibility than the original planned schema.
