/**
 * RequestCard Component
 *
 * Displays individual coach practice request with collapsible details.
 * Slim view shows team, division, day, and time. Expands to show coach, duration, and notes.
 */

import { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Paper, Badge, Group, Stack, Text, Collapse, ActionIcon } from '@mantine/core';
import { IconChevronDown, IconChevronUp } from '@tabler/icons-react';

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

  const [expanded, setExpanded] = useState(false);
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
      p="xs"
      withBorder
      mb="xs"
    >
      <Stack gap={4}>
        {/* Slim view - Always visible */}
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
            <Group gap="xs" wrap="nowrap">
              <Text fw={600} size="sm" truncate style={{ flex: 1 }}>
                {teamName}
              </Text>
              <Badge color={divisionColor} size="sm">
                {division}
              </Badge>
            </Group>
            <Text size="xs" c="dimmed" lineClamp={1}>
              {firstPreference} {firstStartTime && `• ${firstStartTime}`}
            </Text>
          </Stack>

          <ActionIcon
            size="xs"
            variant="subtle"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
            style={{ flexShrink: 0 }}
          >
            {expanded ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
          </ActionIcon>
        </Group>

        {/* Expanded details */}
        <Collapse in={expanded}>
          <Stack gap="xs" mt="xs" pt="xs" style={{ borderTop: '1px solid var(--mantine-color-gray-3)' }}>
            <Text size="xs" c="dimmed">
              <Text span fw={500}>Coach:</Text> {coachName}
            </Text>

            {secondPreference && (
              <Text size="xs" c="dimmed">
                <Text span fw={500}>2nd choice:</Text> {secondPreference}
                {secondStartTime && ` • ${secondStartTime}`}
              </Text>
            )}

            <Text size="xs" c="dimmed">
              <Text span fw={500}>Duration:</Text> {duration || 60} min
            </Text>

            {truncatedNotes && (
              <Text size="xs" c="dimmed" fs="italic">
                <Text span fw={500}>Notes:</Text> {truncatedNotes}
              </Text>
            )}
          </Stack>
        </Collapse>
      </Stack>
    </Paper>
  );
}
