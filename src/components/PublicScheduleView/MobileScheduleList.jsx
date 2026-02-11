import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { getEventCardStyle } from '../../utils/colorScheme.js';

/**
 * Format time string from 24-hour to 12-hour format
 * @param {string} timeString - Time in format "16:00"
 * @returns {string} Time in format "4:00 PM"
 */
function formatTime(timeString) {
  const [hours, minutes] = timeString.split(':').map(num => parseInt(num, 10));
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return format(date, 'h:mm a');
}

/**
 * MobileScheduleList component
 * Displays schedule as a list of date-grouped event cards for mobile viewports
 *
 * @param {Object} props
 * @param {Array} props.schedule - Array of schedule assignments to display
 * @param {Array} props.fields - Array of field objects (for field names)
 * @param {Date} props.currentDay - Currently selected day
 * @param {Array} props.weekDays - Array of 7 Date objects for the current week
 */
export default function MobileScheduleList({ schedule, fields, currentDay, weekDays }) {
  // Filter schedule to current day and group by date
  const groupedEvents = useMemo(() => {
    if (!schedule || !currentDay) {
      return {};
    }

    const dayStr = currentDay.toISOString().split('T')[0];

    // Filter to current day
    const dayEvents = schedule.filter(event => {
      const eventDate = new Date(event.date).toISOString().split('T')[0];
      return eventDate === dayStr;
    });

    // Group by date (ISO date string YYYY-MM-DD)
    const groups = {};
    dayEvents.forEach(event => {
      const dateKey = new Date(event.date).toISOString().split('T')[0];
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(event);
    });

    // Sort events within each group by startTime
    Object.keys(groups).forEach(dateKey => {
      groups[dateKey].sort((a, b) => {
        return a.startTime.localeCompare(b.startTime);
      });
    });

    return groups;
  }, [schedule, currentDay]);

  // Get sorted date keys
  const sortedDates = useMemo(() => {
    return Object.keys(groupedEvents).sort();
  }, [groupedEvents]);

  // Handle empty state
  if (sortedDates.length === 0) {
    return (
      <div className="mobile-schedule-list">
        <div className="empty-state">
          <p>No events scheduled for this day</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mobile-schedule-list">
      {sortedDates.map(dateKey => {
        const events = groupedEvents[dateKey];
        const dateLabel = format(parseISO(dateKey), 'EEEE, MMMM d');

        return (
          <div key={dateKey} className="date-group">
            <h2 className="date-header">{dateLabel}</h2>
            <div className="events-list">
              {events.map(event => {
                const cardStyle = getEventCardStyle(event.division);

                return (
                  <div
                    key={event.id}
                    className="schedule-list-item"
                    style={cardStyle}
                  >
                    <div className="event-time">
                      {formatTime(event.startTime)} - {formatTime(event.endTime)}
                    </div>
                    <div className="event-team">{event.teamName}</div>
                    <div className="event-field">{event.fieldName}</div>
                    <div className="event-division-badge">{event.division}</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
