import { startOfWeek, endOfWeek, format, eachDayOfInterval } from 'date-fns';

/**
 * Get the start of the current week
 * @param {number} weekStartsOn - Day of week (0=Sunday, 1=Monday). Default 1 for soccer scheduling.
 * @returns {Date} Start of the current week
 */
export function getCurrentWeekStart(weekStartsOn = 1) {
  return startOfWeek(new Date(), { weekStartsOn });
}

/**
 * Format a time slot as a readable string
 * @param {number} hour - Hour (24-hour format)
 * @param {number} minute - Minute
 * @returns {string} Formatted time string (e.g., "3:00 PM")
 */
export function formatTimeSlot(hour, minute) {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return format(date, 'h:mm a');
}

/**
 * Get a formatted week label
 * @param {Date} weekStart - Start date of the week
 * @returns {string} Week label (e.g., "Feb 10 - Feb 16, 2026")
 */
export function getWeekLabel(weekStart) {
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  const startLabel = format(weekStart, 'MMM d');
  const endLabel = format(weekEnd, 'MMM d, yyyy');
  return `${startLabel} - ${endLabel}`;
}

/**
 * Get an array of dates for a given week
 * @param {Date} weekStart - Start date of the week
 * @param {number} weekStartsOn - Day of week (0=Sunday, 1=Monday). Default 1.
 * @returns {Date[]} Array of 7 Date objects
 */
export function getWeekDays(weekStart, weekStartsOn = 1) {
  const weekEnd = endOfWeek(weekStart, { weekStartsOn });
  return eachDayOfInterval({ start: weekStart, end: weekEnd });
}

/**
 * Format a day header for the calendar
 * @param {Date} date - Date to format
 * @returns {string} Day header string (e.g., "Mon 2/10")
 */
export function formatDayHeader(date) {
  return format(date, 'EEE M/d');
}
