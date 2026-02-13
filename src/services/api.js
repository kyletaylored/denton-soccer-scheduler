/**
 * API Service Module for Apps Script Web App Integration
 *
 * Provides functions for authenticating admin users and fetching/saving
 * schedule data from Google Apps Script backend.
 *
 * All functions handle CORS, error responses, and data validation.
 */

import { hashPassword } from '../utils/crypto.js';

// Get API URL from environment variables
const API_URL = import.meta.env.VITE_API_URL;

// Validate API URL is configured
if (!API_URL) {
  throw new Error(
    'VITE_API_URL is not configured. Please add it to your .env.local file.\n' +
    'Example: VITE_API_URL=https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec'
  );
}

/**
 * Make a GET request to the Apps Script API.
 *
 * @param {string} action - The action parameter (e.g., 'getSchedule', 'getFields')
 * @returns {Promise<any>} Parsed JSON response
 * @throws {Error} If request fails or response is invalid
 */
async function apiGet(action) {
  try {
    const url = `${API_URL}?action=${encodeURIComponent(action)}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'text/plain', // Apps Script returns text/plain to avoid CORS preflight
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const text = await response.text();
    const data = JSON.parse(text);

    return data;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON response from API: ${error.message}`);
    }
    throw new Error(`API GET request failed: ${error.message}`);
  }
}

/**
 * Make a POST request to the Apps Script API.
 *
 * @param {object} payload - The request payload
 * @returns {Promise<any>} Parsed JSON response
 * @throws {Error} If request fails or response is invalid
 */
async function apiPost(payload) {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain', // Use text/plain to avoid CORS preflight
        'Accept': 'text/plain',
      },
      body: JSON.stringify(payload), // Still send JSON, just with text/plain Content-Type
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const text = await response.text();
    const data = JSON.parse(text);

    return data;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON response from API: ${error.message}`);
    }
    throw new Error(`API POST request failed: ${error.message}`);
  }
}

/**
 * Authenticate admin user with password.
 *
 * Hashes password client-side before sending to server.
 * On success, stores auth token in localStorage.
 *
 * @param {string} password - Plain text password
 * @returns {Promise<{authenticated: boolean, message?: string}>}
 *
 * @example
 * const result = await authenticateAdmin('myPassword123');
 * if (result.authenticated) {
 *   console.log('Login successful');
 * }
 */
export async function authenticateAdmin(password) {
  try {
    // Hash password client-side
    const passwordHash = await hashPassword(password);

    // Send hash to server
    const result = await apiPost({
      action: 'authenticate',
      passwordHash,
    });

    // Store auth token on success
    if (result.authenticated) {
      localStorage.setItem('schedulerAuthToken', 'true');
      localStorage.setItem('schedulerPasswordHash', passwordHash);
    }

    return result;
  } catch (error) {
    return {
      authenticated: false,
      message: `Authentication failed: ${error.message}`,
    };
  }
}

/**
 * Fetch all schedule assignments from Google Sheets.
 *
 * @returns {Promise<Array<object>>} Array of schedule assignments
 *
 * Schedule assignment structure:
 * {
 *   id: string,
 *   requestId: string,
 *   teamName: string,
 *   division: string,
 *   fieldId: string,
 *   fieldName: string,
 *   date: string,
 *   startTime: string,
 *   endTime: string,
 *   duration: number,
 *   notes: string,
 *   assignedAt: string
 * }
 */
export async function fetchSchedule() {
  try {
    const data = await apiGet('getSchedule');
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Failed to fetch schedule:', error);
    return { error: error.message };
  }
}

/**
 * Normalize field data from API response
 * Transforms space-separated property names to camelCase
 */
function normalizeField(field) {
  return {
    id: field['Field ID'],
    name: field['Field Name'],
    capacity: field['Capacity'],
    allowedDivisions: field['Allowed Divisions'] ? field['Allowed Divisions'].split(',').map(d => d.trim()) : []
  };
}

/**
 * Fetch all field resources from Google Sheets.
 *
 * @returns {Promise<Array<object>>} Array of field resources
 *
 * Field structure:
 * {
 *   id: string,
 *   name: string,
 *   capacity: string,
 *   allowedDivisions: string[]
 * }
 */
export async function fetchFields() {
  try {
    const data = await apiGet('getFields');
    if (Array.isArray(data)) {
      return data.map(normalizeField);
    }
    return [];
  } catch (error) {
    console.error('Failed to fetch fields:', error);
    return { error: error.message };
  }
}

/**
 * Normalize request data from API response
 * Transforms space-separated property names to camelCase
 * Calculates duration from start/end times
 * Converts times to specified timezone and format
 *
 * @param {object} request - Raw request from API
 * @param {string} timezone - IANA timezone identifier (e.g., "America/Chicago")
 * @param {string} timeFormat - '12' for 12-hour or '24' for 24-hour format
 * @returns {object} Normalized request object
 */
function normalizeRequest(request, timezone, timeFormat = '12') {
  // Parse time from ISO string using specified timezone and format
  const parseTime = (isoString) => {
    if (!isoString) return null;

    try {
      const date = new Date(isoString);
      const use12Hour = timeFormat === '12';

      // Use Intl.DateTimeFormat to convert to target timezone
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: 'numeric',
        minute: '2-digit',
        hour12: use12Hour,
      });

      return formatter.format(date);
    } catch (error) {
      console.error('Error parsing time in timezone:', error);
      // Fallback to UTC if timezone parsing fails
      const date = new Date(isoString);
      const hours = date.getUTCHours();
      const minutes = date.getUTCMinutes();
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
  };

  // Calculate duration in minutes from start/end times
  const calculateDuration = (startIso, endIso) => {
    if (!startIso || !endIso) return 60; // Default 60 minutes
    const start = new Date(startIso);
    const end = new Date(endIso);
    return (end - start) / (1000 * 60); // Convert ms to minutes
  };

  const firstStartTime = parseTime(request['Practice Start Time (First choice)']);
  const firstEndTime = parseTime(request['Practice End Time (First choice)']);
  const duration = calculateDuration(
    request['Practice Start Time (First choice)'],
    request['Practice End Time (First choice)']
  );

  return {
    id: request['Team Name'], // Use team name as ID since no unique ID provided
    teamName: request['Team Name'],
    division: request['Age Division'],
    coachName: request['Coach Name (First and Last)'],
    coachEmail: request['Coach Email'],
    firstPreference: request['Practice Days (first choice)'],
    firstStartTime: firstStartTime,
    firstEndTime: firstEndTime,
    secondPreference: request['Practice Days (second choice)'],
    secondStartTime: parseTime(request['Practice Start Time (second choice)']),
    secondEndTime: parseTime(request['Practice End Time (second choice)']),
    duration: duration,
    notes: request['Comments'] || '',
    status: request['Status'] || ''
  };
}

/**
 * Fetch all practice time requests from Google Sheets.
 *
 * @param {string} timezone - IANA timezone identifier (e.g., "America/Chicago")
 * @param {string} timeFormat - '12' for 12-hour or '24' for 24-hour format
 * @returns {Promise<Array<object>>} Array of practice requests
 *
 * Request structure:
 * {
 *   id: string,
 *   teamName: string,
 *   division: string,
 *   coachName: string,
 *   coachEmail: string,
 *   firstPreference: string,
 *   firstStartTime: string,
 *   firstEndTime: string,
 *   secondPreference: string,
 *   secondStartTime: string,
 *   secondEndTime: string,
 *   duration: number,
 *   notes: string,
 *   status: string
 * }
 */
export async function fetchRequests(timezone = 'UTC', timeFormat = '12') {
  try {
    const data = await apiGet('getRequests');
    if (Array.isArray(data)) {
      return data.map(req => normalizeRequest(req, timezone, timeFormat));
    }
    return [];
  } catch (error) {
    console.error('Failed to fetch requests:', error);
    return { error: error.message };
  }
}

/**
 * Save schedule assignments to Google Sheets.
 *
 * Requires authentication. Uses stored password hash from localStorage.
 *
 * @param {Array<object>} assignments - Array of schedule assignments to save
 * @returns {Promise<{success: boolean, message?: string}>}
 *
 * @example
 * const assignments = [
 *   {
 *     requestId: 'req-001',
 *     teamName: 'Lightning U10',
 *     division: 'U10',
 *     fieldId: 'field-001',
 *     fieldName: 'North Field 1',
 *     date: '2026-09-15',
 *     startTime: '18:00',
 *     endTime: '19:00',
 *     duration: 60,
 *     notes: ''
 *   }
 * ];
 * const result = await saveSchedule(assignments);
 */
export async function saveSchedule(assignments) {
  try {
    // Check authentication
    const passwordHash = localStorage.getItem('schedulerPasswordHash');
    if (!passwordHash) {
      return {
        success: false,
        message: 'Not authenticated. Please log in first.',
      };
    }

    // Validate assignments
    if (!Array.isArray(assignments)) {
      return {
        success: false,
        message: 'Assignments must be an array',
      };
    }

    // Send to server
    const result = await apiPost({
      action: 'saveSchedule',
      passwordHash,
      assignments,
    });

    // Handle server-side conflict detection
    if (result.conflicts && result.conflicts.length > 0) {
      return {
        success: false,
        message: `Server detected ${result.conflicts.length} conflict(s). ${result.message || ''}`,
        conflicts: result.conflicts,
      };
    }

    return result;
  } catch (error) {
    return {
      success: false,
      message: `Failed to save schedule: ${error.message}`,
    };
  }
}

/**
 * Update a practice request in Google Sheets.
 *
 * Requires authentication. Uses stored password hash from localStorage.
 *
 * @param {object} request - The request object to update
 * @returns {Promise<{success: boolean, message?: string}>}
 *
 * @example
 * const request = {
 *   id: 'Lightning U10',
 *   teamName: 'Lightning U10',
 *   division: 'U9/10',
 *   coachName: 'John Doe',
 *   coachEmail: 'john@example.com',
 *   firstPreference: 'Monday, Wednesday',
 *   firstStartTime: '18:00',
 *   firstEndTime: '19:00',
 *   secondPreference: 'Tuesday, Thursday',
 *   secondStartTime: '17:00',
 *   secondEndTime: '18:00',
 *   duration: 60,
 *   notes: 'Prefer evening times',
 *   status: 'Pending'
 * };
 * const result = await updateRequest(request);
 */
export async function updateRequest(request) {
  try {
    // Check authentication
    const passwordHash = localStorage.getItem('schedulerPasswordHash');
    if (!passwordHash) {
      return {
        success: false,
        message: 'Not authenticated. Please log in first.',
      };
    }

    // Validate request
    if (!request || typeof request !== 'object') {
      return {
        success: false,
        message: 'Request must be an object',
      };
    }

    // Send to server
    const result = await apiPost({
      action: 'updateRequest',
      passwordHash,
      request,
    });

    return result;
  } catch (error) {
    return {
      success: false,
      message: `Failed to update request: ${error.message}`,
    };
  }
}

/**
 * Update a field in Google Sheets.
 *
 * Requires authentication. Uses stored password hash from localStorage.
 *
 * @param {object} field - The field object to update
 * @returns {Promise<{success: boolean, message?: string}>}
 *
 * @example
 * const field = {
 *   id: 'field-001',
 *   name: 'North Field 1',
 *   capacity: '20 players',
 *   allowedDivisions: ['U7/8', 'U9/10']
 * };
 * const result = await updateField(field);
 */
export async function updateField(field) {
  try {
    // Check authentication
    const passwordHash = localStorage.getItem('schedulerPasswordHash');
    if (!passwordHash) {
      return {
        success: false,
        message: 'Not authenticated. Please log in first.',
      };
    }

    // Validate field
    if (!field || typeof field !== 'object') {
      return {
        success: false,
        message: 'Field must be an object',
      };
    }

    // Send to server
    const result = await apiPost({
      action: 'updateField',
      passwordHash,
      field,
    });

    return result;
  } catch (error) {
    return {
      success: false,
      message: `Failed to update field: ${error.message}`,
    };
  }
}
