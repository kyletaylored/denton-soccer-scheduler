/**
 * RequestSidebar Component
 *
 * Displays scrollable list of unassigned coach requests
 * with count badge and empty state handling.
 */

import { useDroppable } from '@dnd-kit/core';
import { Stack, Paper, Badge, Group, Title, Text, Box } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import { RequestCard } from './RequestCard.jsx';

/**
 * RequestSidebar component
 * @param {object} props
 * @param {Array} props.requests - Array of unassigned request objects
 * @param {number} props.totalCount - Total number of requests (assigned + unassigned)
 */
export function RequestSidebar({ requests, totalCount }) {
  // Droppable zone for unassigning events
  const { isOver: isOverUnassign, setNodeRef: setUnassignRef } = useDroppable({
    id: 'sidebar-unassign-zone',
    data: { type: 'sidebar-unassign' }
  });

  return (
    <Stack data-component="RequestSidebar" gap="md" style={{ height: '100%' }}>
      {/* Header */}
      <Paper shadow="xs" p="md" withBorder>
        <Group justify="space-between" align="center">
          <Title order={4}>Unassigned Requests</Title>
          <Badge size="lg" variant="filled" color="blue">
            {requests.length} / {totalCount}
          </Badge>
        </Group>
      </Paper>

      {/* Request list */}
      <Box style={{ flex: 1, overflowY: 'auto', paddingRight: '8px' }}>
        {requests.length === 0 ? (
          <Paper shadow="sm" p="xl" withBorder style={{ textAlign: 'center' }}>
            <IconCheck size={48} style={{ opacity: 0.3, margin: '0 auto 16px' }} />
            <Text c="dimmed" size="sm">
              All requests have been assigned!
            </Text>
          </Paper>
        ) : (
          <Stack gap="xs">
            {requests.map((request, index) => (
              <RequestCard
                key={request.id || request.teamName || index}
                request={request}
              />
            ))}
          </Stack>
        )}
      </Box>

      {/* Unassign drop zone */}
      <Paper
        ref={setUnassignRef}
        shadow={isOverUnassign ? 'md' : 'xs'}
        p="md"
        withBorder
        style={{
          backgroundColor: isOverUnassign ? 'var(--mantine-color-blue-0)' : 'transparent',
          borderColor: isOverUnassign ? 'var(--mantine-color-blue-6)' : undefined,
          borderStyle: 'dashed',
          textAlign: 'center',
          transition: 'all 0.2s ease'
        }}
      >
        <Text size="sm" c={isOverUnassign ? 'blue' : 'dimmed'} fw={500}>
          Drop here to unassign
        </Text>
      </Paper>
    </Stack>
  );
}
