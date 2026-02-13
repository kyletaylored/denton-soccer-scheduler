/**
 * Validation Helpers
 *
 * Core validation engine for time overlap detection and field restriction rules.
 * Provides real-time conflict detection during drag operations and post-mutation
 * conflict scanning.
 */

/**
 * Convert time string (HH:MM) to minutes since midnight
 * @param {string} timeString - Time in format "HH:MM" (e.g., "15:00")
 * @returns {number} Minutes since midnight
 */
export function parseTimeToMinutes(timeString) {
  if (!timeString) return 0;
  const [hours, minutes] = timeString.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Format time string to 12-hour display with AM/PM
 * @param {string} timeString - Time in format "HH:MM" (e.g., "15:00")
 * @returns {string} Formatted time (e.g., "3:00 PM")
 */
export function formatTime(timeString) {
  if (!timeString) return 'N/A';
  const [hours, minutes] = timeString.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  const displayMinutes = minutes.toString().padStart(2, '0');
  return `${displayHours}:${displayMinutes} ${period}`;
}

/**
 * Check if two assignments have overlapping time ranges on the same field and date
 * Uses strict less-than comparison: adjacent events (e.g., 16:00-17:00 and 17:00-18:00) do NOT overlap
 *
 * @param {Object} a1 - First assignment
 * @param {string} a1.fieldId - Field ID
 * @param {string} a1.date - Date string (YYYY-MM-DD)
 * @param {string} a1.startTime - Start time (HH:MM)
 * @param {string} a1.endTime - End time (HH:MM)
 * @param {Object} a2 - Second assignment
 * @returns {boolean} True if times overlap on same field/date
 */
export function hasTimeOverlap(a1, a2) {
  // Must be same field and same date
  if (a1.fieldId !== a2.fieldId) return false;
  if (a1.date !== a2.date) return false;

  // Skip if either assignment has missing time data
  if (!a1.startTime || !a1.endTime || !a2.startTime || !a2.endTime) return false;

  // Convert times to minutes for comparison
  const start1 = parseTimeToMinutes(a1.startTime);
  const end1 = parseTimeToMinutes(a1.endTime);
  const start2 = parseTimeToMinutes(a2.startTime);
  const end2 = parseTimeToMinutes(a2.endTime);

  // Overlap if start1 < end2 AND start2 < end1
  // Adjacent events (end1 === start2) do NOT overlap
  return start1 < end2 && start2 < end1;
}

/**
 * Check if a division is allowed on a given field
 * @param {string} division - Division code (e.g., "U6", "U8", "U10")
 * @param {Object} field - Field object
 * @param {string|Array} [field.allowedDivisions] - Array of allowed divisions, or comma-separated string, "ALL", or empty
 * @returns {boolean} True if division is allowed
 */
export function isDivisionAllowedOnField(division, field) {
  // No restrictions if field has no allowedDivisions property
  if (!field.allowedDivisions) {
    return true;
  }

  // Handle array format (from normalized API data)
  if (Array.isArray(field.allowedDivisions)) {
    // Empty array means all divisions allowed
    if (field.allowedDivisions.length === 0) {
      return true;
    }
    return field.allowedDivisions.includes(division);
  }

  // Handle string format (legacy or direct from API)
  if (typeof field.allowedDivisions === 'string') {
    // Empty string means all divisions allowed
    if (field.allowedDivisions.trim() === '' || field.allowedDivisions.trim() === 'ALL') {
      return true;
    }
    // Parse comma-separated list and check for division
    const allowed = field.allowedDivisions.split(',').map(d => d.trim());
    return allowed.includes(division);
  }

  // Default to allowed if unexpected format
  return true;
}

/**
 * Detect all conflicts in current assignments
 * Scans for time overlaps and field restriction violations
 *
 * @param {Array} assignments - Array of assignment objects
 * @param {Array} fields - Array of field objects with restriction rules
 * @returns {Array} Array of conflict objects with type, severity, message
 */
export function detectAllConflicts(assignments, fields) {
  const conflicts = [];

  // Check for time overlaps (O(n^2) comparison)
  for (let i = 0; i < assignments.length; i++) {
    for (let j = i + 1; j < assignments.length; j++) {
      const a1 = assignments[i];
      const a2 = assignments[j];

      if (hasTimeOverlap(a1, a2)) {
        conflicts.push({
          id: `overlap-${a1.id}-${a2.id}`,
          type: 'time-overlap',
          severity: 'error',
          assignment1: a1.id,
          assignment2: a2.id,
          message: `${a1.teamName} (${a1.fieldName}, ${formatTime(a1.startTime)}-${formatTime(a1.endTime)}) overlaps with ${a2.teamName} (${a2.fieldName}, ${formatTime(a2.startTime)}-${formatTime(a2.endTime)})`
        });
      }
    }
  }

  // Check for field restriction violations
  for (const assignment of assignments) {
    const field = fields.find(f => f.id === assignment.fieldId);
    if (field && !isDivisionAllowedOnField(assignment.division, field)) {
      const allowedList = field.allowedDivisions || 'none';
      conflicts.push({
        id: `rule-${assignment.id}`,
        type: 'field-restriction',
        severity: 'error',
        assignmentId: assignment.id,
        message: `${assignment.division} ${assignment.teamName} is not allowed on ${assignment.fieldName} (allowed: ${allowedList})`
      });
    }
  }

  return conflicts;
}

/**
 * Validate a hypothetical drop target in real-time
 * Used during drag operations to provide immediate feedback
 *
 * @param {Object} hypothetical - Hypothetical assignment to validate
 * @param {string} hypothetical.fieldId - Target field ID
 * @param {string} hypothetical.date - Target date (YYYY-MM-DD)
 * @param {string} hypothetical.startTime - Target start time (HH:MM)
 * @param {string} hypothetical.endTime - Target end time (HH:MM)
 * @param {string} hypothetical.division - Division being scheduled
 * @param {Array} assignments - Current assignments to check against
 * @param {Array} fields - Field definitions with restriction rules
 * @param {string|null} excludeId - Assignment ID to exclude (for self-overlap prevention when rescheduling)
 * @returns {Object} { isValid: boolean, reason: string|null }
 */
export function validateDrop(hypothetical, assignments, fields, excludeId = null) {
  // Filter out the excluded assignment (prevents self-overlap when rescheduling)
  const relevantAssignments = excludeId
    ? assignments.filter(a => a.id !== excludeId)
    : assignments;

  // Check for time overlaps
  for (const assignment of relevantAssignments) {
    if (hasTimeOverlap(hypothetical, assignment)) {
      return {
        isValid: false,
        reason: 'Time slot occupied'
      };
    }
  }

  // Check for field restrictions
  const field = fields.find(f => f.id === hypothetical.fieldId);
  if (field && !isDivisionAllowedOnField(hypothetical.division, field)) {
    const allowedList = field.allowedDivisions || 'none';
    return {
      isValid: false,
      reason: `${hypothetical.division} not allowed on ${field.name} (allowed: ${allowedList})`
    };
  }

  return {
    isValid: true,
    reason: null
  };
}
