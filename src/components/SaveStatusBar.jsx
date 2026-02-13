/**
 * SaveStatusBar Component
 *
 * Combined toolbar with save status and undo/redo controls:
 * - Save status: Badges for saving, saved, errors, conflicts
 * - Undo/Redo: Controls with keyboard shortcuts
 * - Save actions: Manual save and retry buttons
 */

import { Paper, Group, Text, Badge, Button, Loader, ActionIcon, Divider } from '@mantine/core';
import { IconDeviceFloppy, IconAlertTriangle, IconCheck, IconArrowBack, IconArrowForward } from '@tabler/icons-react';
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
 * @param {boolean} props.canUndo - Can undo state
 * @param {boolean} props.canRedo - Can redo state
 * @param {function} props.onUndo - Undo callback
 * @param {function} props.onRedo - Redo callback
 */
export function SaveStatusBar({
  isDirty,
  isSaving,
  saveError,
  lastSavedAt,
  hasConflicts,
  onRetry,
  onManualSave,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) {
  return (
    <Paper data-component="SaveStatusBar" shadow="xs" p="md" withBorder>
      <Group justify="space-between" wrap="nowrap">
        {/* Left: Save Status */}
        <Group gap="md" wrap="nowrap">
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
              {format(new Date(lastSavedAt), 'h:mm a')}
            </Text>
          )}
        </Group>

        {/* Center: Undo/Redo */}
        <Group gap="xs">
          <ActionIcon
            onClick={onUndo}
            disabled={!canUndo}
            variant="light"
            title="Undo (Ctrl+Z)"
            size="lg"
          >
            <IconArrowBack size={18} />
          </ActionIcon>
          <ActionIcon
            onClick={onRedo}
            disabled={!canRedo}
            variant="light"
            title="Redo (Ctrl+Y)"
            size="lg"
          >
            <IconArrowForward size={18} />
          </ActionIcon>
          <Text size="sm" c="dimmed">
            {canUndo ? 'Changes can be undone' : 'No changes'}
          </Text>
        </Group>

        {/* Right: Action Buttons */}
        <Group gap="xs">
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
