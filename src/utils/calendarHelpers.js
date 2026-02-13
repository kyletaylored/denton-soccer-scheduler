import { formatTimeSlot } from './dateHelpers.js';

// Calendar time range constants
export const CALENDAR_START_HOUR = 15; // 3pm
export const CALENDAR_END_HOUR = 22;   // 10pm

/**
 * Generate time slots based on increment setting
 * @param {number} incrementMinutes - Time increment in minutes (15, 30, or 60)
 * @returns {Array} Array of time slot objects with hour, minute, and label
 */
export function generateTimeSlots(incrementMinutes = 30) {
  const slots = [];
  const startMinutes = CALENDAR_START_HOUR * 60;
  const endMinutes = CALENDAR_END_HOUR * 60;

  for (let totalMinutes = startMinutes; totalMinutes < endMinutes; totalMinutes += incrementMinutes) {
    const hour = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;
    slots.push({
      hour,
      minute,
      label: formatTimeSlot(hour, minute)
    });
  }

  return slots;
}

/**
 * Pre-computed array of time slots with 30-minute increments (default)
 * Use generateTimeSlots() for dynamic increments
 */
export const TIME_SLOTS = generateTimeSlots(30);

/**
 * Get the CSS grid row number for an event based on its start time
 * @param {Date} startTime - Event start time
 * @param {number} slotDurationMinutes - Time slot duration in minutes
 * @returns {number} Grid row number (1-indexed, row 1 is header)
 */
export function getEventGridRow(startTime, slotDurationMinutes = 30) {
  const startHour = startTime.getHours();
  const startMinute = startTime.getMinutes();
  const minutesFromCalendarStart = (startHour - CALENDAR_START_HOUR) * 60 + startMinute;
  return Math.floor(minutesFromCalendarStart / slotDurationMinutes) + 2;
}

/**
 * Get the number of grid rows an event should span
 * @param {number} durationMinutes - Event duration in minutes
 * @param {number} slotDurationMinutes - Time slot duration in minutes
 * @returns {number} Number of rows to span
 */
export function getEventRowSpan(durationMinutes, slotDurationMinutes = 30) {
  return Math.ceil(durationMinutes / slotDurationMinutes);
}

/**
 * Get the CSS grid column number for a field
 * @param {string} fieldId - Field ID
 * @param {Array} fields - Array of field objects
 * @returns {number} Grid column number (1-indexed, column 1 is time labels)
 */
export function getFieldColumn(fieldId, fields) {
  const index = fields.findIndex(f => f.id === fieldId);
  return index + 2; // +2 because column 1 is time labels
}

/**
 * Check if an event fits within the calendar time bounds
 * @param {number} startHour - Event start hour (24-hour format)
 * @param {number} startMinute - Event start minute
 * @param {number} durationMinutes - Event duration in minutes
 * @returns {boolean} True if event fits within calendar bounds
 */
export function isEventInCalendarBounds(startHour, startMinute, durationMinutes) {
  const startMinutesFromMidnight = startHour * 60 + startMinute;
  const endMinutesFromMidnight = startMinutesFromMidnight + durationMinutes;

  const calendarStartMinutes = CALENDAR_START_HOUR * 60;
  const calendarEndMinutes = CALENDAR_END_HOUR * 60;

  return (
    startMinutesFromMidnight >= calendarStartMinutes &&
    endMinutesFromMidnight <= calendarEndMinutes
  );
}
