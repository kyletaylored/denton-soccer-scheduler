/**
 * SaveStatusBar Component
 *
 * Visual indicator for save status with contextual states using Mantine components:
 * - Saving: blue Badge with Loader
 * - Error: red Badge with warning icon and retry button
 * - Dirty: gray Badge with "Unsaved Changes" and save now button
 * - Saved: green Badge with checkmark and "Last saved {time}"
 * - Blocked: yellow Badge when conflicts exist
 * - Default: hidden (no bar shown)
 */

import { Paper, Group, Text, Badge, Button, Loader } from '@mantine/core';
import { IconDeviceFloppy, IconAlertTriangle, IconCheck } from '@tabler/icons-react';
import { format } from 'date-fns';

/**
 * SaveStatusBar Component
 *
 * @param {object} props
 * @param {boolean} props.isDirty - Unsaved changes exist
 * @param {boolean} props.isSaving - Save in progress
 * @param {string|null} props.saveError - Last save error message
 * @param {string|null} props.lastSavedAt - ISO timestamp of last successful save
 * @param {boolean} props.hasConflicts - Scheduling conflicts exist
 * @param {function} props.onRetry - Callback to retry failed save
 * @param {function} props.onManualSave - Callback to trigger immediate save
 */
export function SaveStatusBar({
  isDirty,
  isSaving,
  saveError,
  lastSavedAt,
  hasConflicts,
  onRetry,
  onManualSave,
}) {
  return (
    <Paper shadow="xs" p="md" withBorder>
      <Group justify="space-between">
        <Group>
          {isDirty && !isSaving && !saveError && !hasConflicts && (
            <Badge color="gray" leftSection={<IconDeviceFloppy size={14} />}>
              Unsaved Changes
            </Badge>
          )}
          {isSaving && (
            <Badge color="blue" leftSection={<Loader size={14} />}>
              Saving...
            </Badge>
          )}
          {!isDirty && !isSaving && lastSavedAt && !saveError && (
            <Badge color="green" leftSection={<IconCheck size={14} />}>
              Saved
            </Badge>
          )}
          {hasConflicts && (
            <Badge color="yellow" leftSection={<IconAlertTriangle size={14} />}>
              Save Blocked
            </Badge>
          )}
          {saveError && (
            <Badge color="red" leftSection={<IconAlertTriangle size={14} />}>
              Save Failed
            </Badge>
          )}

          {lastSavedAt && (
            <Text size="sm" c="dimmed">
              Last saved: {format(new Date(lastSavedAt), 'h:mm a')}
            </Text>
          )}
        </Group>

        <Group>
          {saveError && (
            <Button onClick={onRetry} size="sm" variant="light" color="red">
              Retry
            </Button>
          )}
          {!hasConflicts && (
            <Button
              onClick={onManualSave}
              size="sm"
              variant="light"
              leftSection={<IconDeviceFloppy size={16} />}
            >
              Save Now
            </Button>
          )}
        </Group>
      </Group>
    </Paper>
  );
}
