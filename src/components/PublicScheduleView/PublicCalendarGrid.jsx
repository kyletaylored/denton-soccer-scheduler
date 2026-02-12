import { useMemo } from 'react';
import { format } from 'date-fns';
import { Paper, Center, Text } from '@mantine/core';
import { IconCalendarOff } from '@tabler/icons-react';
import { TIME_SLOTS, getEventGridRow, getEventRowSpan, getFieldColumn } from '../../utils/calendarHelpers.js';
import { getEventCardStyle } from '../../utils/colorScheme.js';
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
 * Format time for event card display
 * @param {string} timeString - Time in "HH:MM" format
 * @returns {string} Formatted time like "4:00 PM"
 */
function formatTimeDisplay(timeString) {
  const [hours, minutes] = timeString.split(':').map(num => parseInt(num, 10));
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return format(date, 'h:mm a');
}

/**
 * PublicCalendarGrid component
 * Read-only version of the admin calendar grid for public viewing
 * No drag-drop, no click handlers - purely display
 *
 * @param {Object} props
 * @param {Array} props.schedule - Array of schedule assignments
 * @param {Array} props.fields - Array of field objects
 * @param {Date} props.currentDay - Currently selected day
 */
export default function PublicCalendarGrid({ schedule, fields, currentDay }) {
  // Handle empty fields case
  if (!fields || fields.length === 0) {
    return (
      <div className="calendar-empty">
        No fields loaded.
      </div>
    );
  }

  // Filter assignments to only those on the current day
  const visibleAssignments = useMemo(() => {
    if (!schedule || !currentDay) {
      return [];
    }

    const dayStr = currentDay.toISOString().split('T')[0];

    return schedule.filter(assignment => {
      const eventDate = new Date(assignment.date).toISOString().split('T')[0];
      return eventDate === dayStr;
    });
  }, [schedule, currentDay]);

  // Show empty state when no events for selected day
  if (visibleAssignments.length === 0) {
    return (
      <Paper withBorder p="xl" radius="md" className="public-calendar-grid" style={{ minHeight: 400 }}>
        <Center style={{ height: 350, flexDirection: 'column' }}>
          <IconCalendarOff size={48} stroke={1.5} color="#aaa" />
          <Text size="lg" fw={500} mt="md" c="dimmed">
            No practices scheduled for this day
          </Text>
          <Text size="sm" c="dimmed" mt="xs">
            Check another day or contact your coach
          </Text>
        </Center>
      </Paper>
    );
  }

  return (
    <div
      className="public-calendar-grid"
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
                className="public-time-slot"
                style={{ gridRow, gridColumn: fieldIndex + 2 }}
              />
            ))}
          </div>
        );
      })}

      {/* Render event cards with grid positioning - READ ONLY */}
      {visibleAssignments.map(assignment => {
        try {
          const startTime = parseEventStartTime(assignment);
          const gridRow = getEventGridRow(startTime);
          const rowSpan = getEventRowSpan(assignment.duration);
          const gridColumn = getFieldColumn(assignment.fieldId, fields);
          const cardStyle = getEventCardStyle(assignment.division);

          return (
            <div
              key={assignment.id}
              className="public-event-card"
              style={{
                gridRow: `${gridRow} / span ${rowSpan}`,
                gridColumn: gridColumn,
                ...cardStyle
              }}
            >
              <div className="event-team">{assignment.teamName}</div>
              <div className="event-division">{assignment.division}</div>
              <div className="event-time-range">
                {formatTimeDisplay(assignment.startTime)} - {formatTimeDisplay(assignment.endTime)}
              </div>
            </div>
          );
        } catch (error) {
          console.error('Failed to render event:', assignment, error);
          return null;
        }
      })}
    </div>
  );
}
