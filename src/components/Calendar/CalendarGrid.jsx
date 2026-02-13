import { useMemo, Fragment } from 'react';
import { generateTimeSlots, getEventGridRow, getEventRowSpan, getFieldColumn } from '../../utils/calendarHelpers.js';
import { formatDayHeader } from '../../utils/dateHelpers.js';
import { EventCard } from './EventCard.jsx';
import { TimeSlotCell } from './TimeSlotCell.jsx';
import { useSettings } from '../../contexts/SettingsContext.jsx';
import '../../styles/calendar.css';
import '../../styles/colors.css';

/**
 * Parse event start time into a Date object
 * Handles both ISO strings and date + time string combinations
 * @param {Object} event - Assignment object with date and startTime
 * @returns {Date} Parsed start time
 */
function parseEventStartTime(event) {
  // Handle ISO format (if date already includes time)
  if (event.date.includes('T')) {
    return new Date(event.date);
  }

  // Handle separate date and time strings
  // Normalize time format (handle both "15:00" and "3:00 PM" formats)
  let timeString = event.startTime;

  // If time includes AM/PM, convert to 24-hour format
  if (timeString.includes('AM') || timeString.includes('PM')) {
    const isPM = timeString.includes('PM');
    const timeMatch = timeString.match(/(\d{1,2}):(\d{2})/);
    if (timeMatch) {
      let hours = parseInt(timeMatch[1], 10);
      const minutes = timeMatch[2];

      if (isPM && hours !== 12) hours += 12;
      if (!isPM && hours === 12) hours = 0;

      timeString = `${hours.toString().padStart(2, '0')}:${minutes}`;
    }
  }

  // Combine date and time
  return new Date(`${event.date}T${timeString}`);
}

/**
 * CalendarGrid component
 * Renders a CSS Grid calendar with time slots (3pm-9:30pm) as rows and fields as columns
 * Displays event cards positioned at correct time/field locations
 *
 * @param {Object} props
 * @param {Array} props.fields - Array of field objects
 * @param {Array} props.assignments - Array of assignment objects
 * @param {Array} props.weekDays - Array of 7 Date objects for the current week
 * @param {Date} props.currentDay - Currently selected day
 * @param {Function} props.onEventClick - Event click handler
 */
export function CalendarGrid({ fields, assignments, weekDays, currentDay, onEventClick }) {
  const { timeIncrement } = useSettings();

  // Generate time slots based on settings
  const timeSlots = useMemo(() => generateTimeSlots(timeIncrement), [timeIncrement]);

  // Handle empty fields case
  if (!fields || fields.length === 0) {
    return (
      <div className="calendar-empty">
        No fields loaded. Check your connection.
      </div>
    );
  }

  // Filter assignments to only those on the current day
  const visibleAssignments = useMemo(() => {
    if (!assignments || !currentDay || !(currentDay instanceof Date) || isNaN(currentDay.getTime())) {
      return [];
    }

    const dayStr = currentDay.toISOString().split('T')[0];

    return assignments.filter(assignment => {
      if (!assignment.date) return false;
      try {
        const eventDate = new Date(assignment.date);
        if (isNaN(eventDate.getTime())) return false;
        return eventDate.toISOString().split('T')[0] === dayStr;
      } catch {
        return false;
      }
    });
  }, [assignments, currentDay]);

  // Format current day as ISO date string for TimeSlotCell
  const currentDayStr = (currentDay && currentDay instanceof Date && !isNaN(currentDay.getTime()))
    ? currentDay.toISOString().split('T')[0]
    : '';

  return (
    <div
      data-component="CalendarGrid"
      className="calendar-grid"
      style={{
        '--field-count': fields.length,
        '--slot-count': timeSlots.length,
      }}
    >
      {/* Corner cell (row 1, col 1) */}
      <div className="corner-cell">Time</div>

      {/* Field headers (row 1, cols 2+) */}
      {fields.map((field, index) => (
        <div
          key={field.id}
          className="field-header"
          style={{ gridColumn: index + 2 }}
        >
          {field.name}
        </div>
      ))}

      {/* Time labels and time slot cells */}
      {timeSlots.map((slot, slotIndex) => {
        const gridRow = slotIndex + 2; // Row 2+ (row 1 is header)
        const isHourStart = slot.minute === 0;

        return (
          <Fragment key={`slot-${slotIndex}`}>
            {/* Time label (column 1) */}
            <div
              className="time-label"
              style={{ gridRow }}
            >
              {/* Only show label on the hour to reduce clutter */}
              {isHourStart ? slot.label : ''}
            </div>

            {/* Time slot cells for each field (columns 2+) */}
            {fields.map((field, fieldIndex) => (
              <TimeSlotCell
                key={`${slot.hour}-${slot.minute}-${field.id}`}
                fieldId={field.id}
                fieldName={field.name}
                time={`${slot.hour}:${slot.minute.toString().padStart(2, '0')}`}
                day={currentDayStr}
                isHourStart={isHourStart}
                style={{ gridRow, gridColumn: fieldIndex + 2 }}
              />
            ))}
          </Fragment>
        );
      })}

      {/* Render event cards with grid positioning */}
      {visibleAssignments.map(assignment => {
        try {
          const startTime = parseEventStartTime(assignment);
          const gridRow = getEventGridRow(startTime, timeIncrement);
          const rowSpan = getEventRowSpan(assignment.duration, timeIncrement);
          const gridColumn = getFieldColumn(assignment.fieldId, fields);

          return (
            <EventCard
              key={assignment.id}
              event={assignment}
              onClick={onEventClick}
              style={{
                gridRow: `${gridRow} / span ${rowSpan}`,
                gridColumn: gridColumn,
              }}
            />
          );
        } catch (error) {
          console.error('Error rendering event:', assignment, error);
          return null;
        }
      })}
    </div>
  );
}
