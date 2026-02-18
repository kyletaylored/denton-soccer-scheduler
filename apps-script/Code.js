/**
 * Denton Soccer Scheduler API
 * Google Apps Script Web App providing CORS-compliant REST endpoints
 *
 * Required Script Properties (Project Settings > Script Properties):
 * - SPREADSHEET_ID: ID of the Google Sheets database
 * - ADMIN_PASSWORD_HASH: SHA-256 hash of admin password
 */

// ============================================================================
// CONFIGURATION MANAGEMENT
// ============================================================================

/**
 * Initialize script properties (run once during setup)
 * Sets SPREADSHEET_ID to the hardcoded value
 */
function setupConfig() {
  const props = PropertiesService.getScriptProperties();

  // Set spreadsheet ID
  props.setProperty('SPREADSHEET_ID', '1KLLvXhegfPb_JHmiys2881PEl1618vVIKa26RlQ_I7c');

  // Initialize empty password hash (will be set after generatePasswordHash)
  props.setProperty('ADMIN_PASSWORD_HASH', '');

  Logger.log('Configuration initialized');
  Logger.log('SPREADSHEET_ID: 1KLLvXhegfPb_JHmiys2881PEl1618vVIKa26RlQ_I7c');
  Logger.log('Run generatePasswordHash() next to create password hash');
}

/**
 * Retrieve configuration from script properties
 */
function getConfig() {
  const props = PropertiesService.getScriptProperties();
  return {
    spreadsheetId: props.getProperty('SPREADSHEET_ID'),
    passwordHash: props.getProperty('ADMIN_PASSWORD_HASH')
  };
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

/**
 * Generate SHA-256 hash of password (setup utility)
 * Run this function once to generate hash, then add to Script Properties
 */
function generatePasswordHash() {
  const password = 'admin123'; // Change this to your desired password
  const hash = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    password,
    Utilities.Charset.UTF_8
  );

  // Convert byte array to hex string
  const hexHash = hash.map(byte => {
    const v = (byte < 0) ? 256 + byte : byte;
    return ('0' + v.toString(16)).slice(-2);
  }).join('');

  Logger.log('Password: ' + password);
  Logger.log('Hash: ' + hexHash);
  Logger.log('Copy this hash to Script Properties > ADMIN_PASSWORD_HASH');

  return hexHash;
}

/**
 * Verify password hash against stored hash
 * @param {string} passwordHash - Client-provided password hash
 * @returns {boolean} - True if hash matches
 */
function verifyPassword(passwordHash) {
  const config = getConfig();

  if (!config.passwordHash || config.passwordHash === '') {
    Logger.log('No password hash configured');
    return false;
  }

  return passwordHash === config.passwordHash;
}

// ============================================================================
// SHEET OPERATIONS
// ============================================================================

/**
 * Read entire sheet and convert to array of objects
 * Uses batch operations for performance
 * @param {string} sheetName - Name of the sheet to read
 * @returns {Array<Object>} - Array of row objects with header keys
 */
function readSheet(sheetName) {
  try {
    const config = getConfig();
    const ss = SpreadsheetApp.openById(config.spreadsheetId);
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      throw new Error(`Sheet "${sheetName}" not found`);
    }

    // Batch read entire sheet
    const data = sheet.getDataRange().getValues();

    if (data.length === 0) {
      return [];
    }

    // First row is headers
    const headers = data[0];

    // Convert remaining rows to objects
    const rows = data.slice(1)
      .filter(row => row[0]) // Filter out empty rows
      .map(row => {
        const obj = {};
        headers.forEach((header, index) => {
          obj[header] = row[index];
        });
        return obj;
      });

    return rows;
  } catch (error) {
    Logger.log(`Error reading sheet "${sheetName}": ${error.message}`);
    throw error;
  }
}

/**
 * Write schedule assignments to Schedule tab
 * Uses batch operations for performance
 * @param {Array<Object>} assignments - Array of schedule assignments
 * @returns {Object} - Success status
 */
function writeSchedule(assignments) {
  try {
    const config = getConfig();
    const ss = SpreadsheetApp.openById(config.spreadsheetId);
    const sheet = ss.getSheetByName('Schedule');

    if (!sheet) {
      throw new Error('Schedule sheet not found');
    }

    // Expected headers
    const headers = [
      'ID', 'Request ID', 'Team Name', 'Division', 'Field ID', 'Field Name',
      'Date', 'Start Time', 'End Time', 'Duration', 'Notes', 'Assigned At'
    ];

    // Clear existing data (keep headers)
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, headers.length).clear();
    }

    if (assignments.length === 0) {
      return { success: true, message: 'Schedule cleared' };
    }

    // Convert objects to rows
    const rows = assignments.map((assignment, index) => [
      assignment.id || index + 1,
      assignment.requestId || '',
      assignment.teamName || '',
      assignment.division || '',
      assignment.fieldId || '',
      assignment.fieldName || '',
      assignment.date || '',
      assignment.startTime || '',
      assignment.endTime || '',
      assignment.duration || '',
      assignment.notes || '',
      assignment.assignedAt || new Date().toISOString()
    ]);

    // Batch write
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);

    return {
      success: true,
      message: `${rows.length} assignments saved`,
      count: rows.length
    };
  } catch (error) {
    Logger.log(`Error writing schedule: ${error.message}`);
    throw error;
  }
}

/**
 * Adds a short UUID for a new row added by a Google Form submission.
 * This function must be linked to an 'On form submit' trigger.
 * @param {GoogleAppsScript.Events.SheetsOnFormSubmit} e The form submit event object.
 */
function addUuidToRequest(e) {
  // SETTINGS
  const ID_COLUMN_INDEX = 15; // Column O is the 15th column (1-indexed)

  // The event object 'e' provides the range of the newly submitted row.
  const range = e.range;
  const sheet = range.getSheet();

  // The form submission range is typically the entire row of new data.
  // We can get the row number from this range.
  const newRow = range.getRow();

  // Target the 'ID' column cell (Column O) in the new row
  const idCell = sheet.getRange(newRow, ID_COLUMN_INDEX);

  // Set the value in the ID cell
  idCell.setValue(generateShortUuid());
}

/**
 * Generates a short UUID.
 */
function generateShortUuid() {
  // Generate a full UUID
  const fullUuid = Utilities.getUuid();

  // Slice to get the first 8 characters for a shorter ID.
  const shortUuid = fullUuid.substring(0, 8);

  return shortUuid;
}

// ============================================================================
// HTTP HANDLERS
// ============================================================================

/**
 * Handle GET requests
 * Actions: getSchedule, getFields, getRequests
 * @param {Object} e - Event object with parameters
 * @returns {TextOutput} - JSON response with CORS headers
 */
function doGet(e) {
  try {
    const action = e.parameter.action;

    let result;
    switch (action) {
      case 'getSchedule':
        result = readSheet('Schedule');
        break;

      case 'getFields':
        result = readSheet('Fields');
        break;

      case 'getRequests':
        result = readSheet('Requests');
        break;

      default:
        result = {
          error: 'Invalid action',
          validActions: ['getSchedule', 'getFields', 'getRequests']
        };
    }

    // Return JSON with text/plain MIME type
    // text/plain prevents browser preflight OPTIONS request
    // CORS is automatically handled by Apps Script when deployed with "Anyone" access
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.TEXT);

  } catch (error) {
    Logger.log(`Error in doGet: ${error.message}`);
    return ContentService
      .createTextOutput(JSON.stringify({
        error: error.message,
        stack: error.stack
      }))
      .setMimeType(ContentService.MimeType.TEXT);
  }
}

/**
 * Handle POST requests
 * Actions: authenticate, saveSchedule
 * All write actions require password authentication
 * @param {Object} e - Event object with postData
 * @returns {TextOutput} - JSON response with CORS headers
 */
function doPost(e) {
  try {
    // Parse JSON body
    const body = JSON.parse(e.postData.contents);
    const action = body.action;

    let result;
    switch (action) {
      case 'authenticate':
        // Verify password hash
        const authenticated = verifyPassword(body.passwordHash);
        result = {
          authenticated: authenticated,
          message: authenticated ? 'Authentication successful' : 'Invalid password'
        };
        break;

      case 'saveSchedule':
        // Require authentication for write operations
        if (!verifyPassword(body.passwordHash)) {
          result = {
            success: false,
            error: 'Authentication required',
            authenticated: false
          };
          break;
        }

        // Save schedule assignments
        result = writeSchedule(body.assignments || []);
        break;

      default:
        result = {
          error: 'Invalid action',
          validActions: ['authenticate', 'saveSchedule']
        };
    }

    // Return JSON with text/plain MIME type
    // CORS is automatically handled by Apps Script when deployed with "Anyone" access
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.TEXT);

  } catch (error) {
    Logger.log(`Error in doPost: ${error.message}`);
    return ContentService
      .createTextOutput(JSON.stringify({
        error: error.message,
        stack: error.stack
      }))
      .setMimeType(ContentService.MimeType.TEXT);
  }
}

/**
 * Handle OPTIONS requests for CORS preflight
 * Required even though text/plain MIME type should prevent preflight
 * CORS is automatically handled by Apps Script when deployed with "Anyone" access
 * @returns {TextOutput} - Empty response
 */
function doOptions() {
  return ContentService
    .createTextOutput('')
    .setMimeType(ContentService.MimeType.TEXT);
}

// ============================================================================
// TESTING UTILITIES
// ============================================================================

/**
 * Test function to verify sheet access
 * Run this to test that spreadsheet ID is configured correctly
 */
function testSheetAccess() {
  try {
    const config = getConfig();
    Logger.log('Config: ' + JSON.stringify(config));

    const ss = SpreadsheetApp.openById(config.spreadsheetId);
    Logger.log('Spreadsheet name: ' + ss.getName());

    const sheets = ss.getSheets();
    Logger.log('Sheet count: ' + sheets.length);
    sheets.forEach(sheet => {
      Logger.log(' - ' + sheet.getName() + ' (' + sheet.getLastRow() + ' rows)');
    });

    Logger.log('Sheet access test PASSED');
  } catch (error) {
    Logger.log('Sheet access test FAILED: ' + error.message);
  }
}

/**
 * Test function to read all data
 */
function testReadOperations() {
  try {
    Logger.log('Testing readSheet operations...');

    const requests = readSheet('Requests');
    Logger.log('Requests: ' + requests.length + ' rows');

    const fields = readSheet('Fields');
    Logger.log('Fields: ' + fields.length + ' rows');

    const schedule = readSheet('Schedule');
    Logger.log('Schedule: ' + schedule.length + ' rows');

    Logger.log('Read operations test PASSED');
  } catch (error) {
    Logger.log('Read operations test FAILED: ' + error.message);
  }
}
