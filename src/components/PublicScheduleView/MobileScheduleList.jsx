import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { Paper, Stack, Text, Badge, Group, Center } from '@mantine/core';
import { IconCalendarOff } from '@tabler/icons-react';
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
        <Paper withBorder p="xl" radius="md" style={{ minHeight: 300 }}>
          <Center style={{ height: 250, flexDirection: 'column' }}>
            <IconCalendarOff size={48} stroke={1.5} color="#aaa" />
            <Text size="lg" fw={500} mt="md" c="dimmed">
              No practices scheduled for this day
            </Text>
            <Text size="sm" c="dimmed" mt="xs">
              Check another day or contact your coach
            </Text>
          </Center>
        </Paper>
      </div>
    );
  }

  return (
    <div className="mobile-schedule-list">
      {sortedDates.map(dateKey => {
        const events = groupedEvents[dateKey];
        const dateLabel = format(parseISO(dateKey), 'EEEE, MMMM d');

        return (
          <Stack key={dateKey} gap="sm" mb="lg">
            <Text size="lg" fw={600} c="blue" pb="xs" style={{ borderBottom: '2px solid #1976d2' }}>
              {dateLabel}
            </Text>
            <Stack gap="xs">
              {events.map(event => {
                const cardStyle = getEventCardStyle(event.division);

                return (
                  <Paper
                    key={event.id}
                    shadow="sm"
                    p="md"
                    radius="md"
                    withBorder
                    style={{ borderLeftWidth: 4, borderLeftColor: cardStyle.borderLeftColor }}
                  >
                    <Stack gap="xs">
                      <Text size="sm" fw={600} c="blue">
                        {formatTime(event.startTime)} - {formatTime(event.endTime)}
                      </Text>
                      <Text size="md" fw={600}>{event.teamName}</Text>
                      <Text size="sm" c="dimmed">{event.fieldName}</Text>
                      <Badge size="sm" variant="light" style={{ alignSelf: 'flex-start' }}>
                        {event.division}
                      </Badge>
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          </Stack>
        );
      })}
    </div>
  );
}
