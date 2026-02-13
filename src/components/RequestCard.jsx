/**
 * RequestCard Component
 *
 * Displays individual coach practice request with team details,
 * preferences, and division-specific visual badge.
 */

import { useDraggable } from '@dnd-kit/core';
import { Paper, Badge, Group, Stack, Text } from '@mantine/core';
import { IconClock, IconUser } from '@tabler/icons-react';

/**
 * Maps division string to badge color
 * @param {string} division - Division string (e.g., "U10", "U8")
 * @returns {string} Mantine color name for badge
 */
function getDivisionColor(division) {
  if (!division) return 'gray';

  // Extract age number from division string
  const match = division.match(/U?(\d+)/i);
  if (!match) return 'gray';

  const age = parseInt(match[1], 10);

  if (age <= 6) return 'pink';
  if (age <= 8) return 'orange';
  if (age <= 10) return 'blue';
  if (age <= 12) return 'green';
  return 'violet';
}

/**
 * RequestCard component
 * @param {object} props
 * @param {object} props.request - Request object with team, coach, and preference data
 */
export function RequestCard({ request }) {
  const {
    teamName,
    division,
    coachName,
    firstPreference,
    firstStartTime,
    secondPreference,
    secondStartTime,
    duration,
    notes
  } = request;

  const divisionColor = getDivisionColor(division);

  // Truncate notes to 50 characters with ellipsis
  const truncatedNotes = notes && notes.length > 50
    ? notes.substring(0, 50) + '...'
    : notes;

  // Make card draggable
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `request-${request.id || request.teamName}`,
    data: {
      type: 'unassigned-request',
      request,
    }
  });

  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.5 : undefined,
    cursor: 'grab',
  };

  return (
    <Paper
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      shadow="sm"
      p="sm"
      withBorder
      mb="xs"
    >
      <Stack gap="xs">
        {/* Header with team name and division */}
        <Group justify="space-between" align="flex-start">
          <Text fw={600} size="sm" style={{ flex: 1 }}>
            {teamName}
          </Text>
          <Badge color={divisionColor} size="sm">
            {division}
          </Badge>
        </Group>

        {/* Coach name */}
        <Group gap="xs">
          <IconUser size={14} style={{ opacity: 0.6 }} />
          <Text size="xs" c="dimmed">
            {coachName}
          </Text>
        </Group>

        {/* Preferences */}
        <Stack gap={4}>
          <Text size="xs" c="dimmed">
            <Text span fw={500}>1st:</Text> {firstPreference}
            {firstStartTime && ` • ${firstStartTime}`}
          </Text>
          {secondPreference && (
            <Text size="xs" c="dimmed">
              <Text span fw={500}>2nd:</Text> {secondPreference}
              {secondStartTime && ` • ${secondStartTime}`}
            </Text>
          )}
        </Stack>

        {/* Duration */}
        <Group gap="xs">
          <IconClock size={14} style={{ opacity: 0.6 }} />
          <Text size="xs" c="dimmed">
            {duration || 60} min
          </Text>
        </Group>

        {/* Notes */}
        {truncatedNotes && (
          <Text size="xs" c="dimmed" fs="italic">
            {truncatedNotes}
          </Text>
        )}
      </Stack>
    </Paper>
  );
}
