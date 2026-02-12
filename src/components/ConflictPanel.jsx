/**
 * ConflictPanel Component
 *
 * Displays scheduling conflicts using Mantine Alert component.
 * Shows when conflicts exist, hides when all resolved.
 *
 * @param {Object} props
 * @param {Array} props.conflicts - Array of conflict objects from state
 */

import { Alert, Stack, Text, Badge, Group, Paper } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';

export function ConflictPanel({ conflicts }) {
  if (!conflicts || conflicts.length === 0) return null;

  return (
    <Alert
      icon={<IconAlertTriangle />}
      title={`${conflicts.length} Scheduling Conflict${conflicts.length > 1 ? 's' : ''} Found`}
      color="red"
      variant="filled"
    >
      <Stack gap="xs">
        <Text size="sm">
          Conflicts must be resolved before saving. Use Undo or drag events to fix:
        </Text>

        {conflicts.map((conflict, index) => (
          <Paper key={index} p="sm" withBorder bg="rgba(255,255,255,0.1)">
            <Group gap="xs">
              <Badge color="dark" size="sm">
                {conflict.type === 'time-overlap' ? 'Time Conflict' : 'Field Restriction'}
              </Badge>
              <Text size="sm" c="white">
                {conflict.message}
              </Text>
            </Group>
          </Paper>
        ))}
      </Stack>
    </Alert>
  );
}
