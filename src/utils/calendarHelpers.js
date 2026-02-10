import { formatTimeSlot } from './dateHelpers.js';

// Calendar time range constants
export const CALENDAR_START_HOUR = 15; // 3pm
export const CALENDAR_END_HOUR = 22;   // 10pm
export const SLOT_DURATION_MINUTES = 30;

/**
 * Pre-computed array of time slots from 3pm to 9:30pm (14 slots total)
 * Each slot has hour, minute, and formatted label
 */
export const TIME_SLOTS = [];
for (let hour = CALENDAR_START_HOUR; hour < CALENDAR_END_HOUR; hour++) {
  for (let minute of [0, 30]) {
    TIME_SLOTS.push({
      hour,
      minute,
      label: formatTimeSlot(hour, minute)
    });
  }
}

/**
 * Get the CSS grid row number for an event based on its start time
 * @param {Date} startTime - Event start time
 * @returns {number} Grid row number (1-indexed, row 1 is header)
 */
export function getEventGridRow(startTime) {
  const startHour = startTime.getHours();
  const startMinute = startTime.getMinutes();
  const minutesFromCalendarStart = (startHour - CALENDAR_START_HOUR) * 60 + startMinute;
  return Math.floor(minutesFromCalendarStart / SLOT_DURATION_MINUTES) + 2;
}

/**
 * Get the number of grid rows an event should span
 * @param {number} durationMinutes - Event duration in minutes
 * @returns {number} Number of rows to span
 */
export function getEventRowSpan(durationMinutes) {
  return Math.ceil(durationMinutes / SLOT_DURATION_MINUTES);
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
