import { TIME_SLOTS } from '../../utils/calendarHelpers.js';
import { formatDayHeader } from '../../utils/dateHelpers.js';
import '../../styles/calendar.css';
import '../../styles/colors.css';

/**
 * CalendarGrid component
 * Renders a CSS Grid calendar with time slots (3pm-9:30pm) as rows and fields as columns
 * This is the empty grid shell - events will be added in Plan 03-02
 *
 * @param {Object} props
 * @param {Array} props.fields - Array of field objects
 * @param {Array} props.assignments - Array of assignment objects (not used yet)
 * @param {Array} props.weekDays - Array of 7 Date objects for the current week
 * @param {Function} props.onEventClick - Event click handler (not used yet)
 */
export function CalendarGrid({ fields, assignments, weekDays, onEventClick }) {
  // Handle empty fields case
  if (!fields || fields.length === 0) {
    return (
      <div className="calendar-empty">
        No fields loaded. Check your connection.
      </div>
    );
  }

  return (
    <div
      className="calendar-grid"
      style={{ '--field-count': fields.length }}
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
      {TIME_SLOTS.map((slot, slotIndex) => {
        const gridRow = slotIndex + 2; // Row 2+ (row 1 is header)
        const isHourStart = slot.minute === 0;

        return (
          <div key={`slot-${slotIndex}`}>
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
              <div
                key={`${slot.hour}-${slot.minute}-${field.id}`}
                className={`time-slot ${isHourStart ? 'hour-start' : 'half-hour'}`}
                style={{ gridRow, gridColumn: fieldIndex + 2 }}
                data-field-id={field.id}
                data-time={`${slot.hour}:${slot.minute.toString().padStart(2, '0')}`}
              >
                {/* Empty cell - events will be rendered here in Plan 03-02 */}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
