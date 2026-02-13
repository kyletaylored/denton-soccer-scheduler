import { useState, useEffect } from 'react';
import { Stack, Title, Text, Paper, Switch, Group, Select, Badge, Divider } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import { useTimezone } from '../../contexts/TimezoneContext.jsx';

// Common US timezones
const TIMEZONE_OPTIONS = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Phoenix', label: 'Arizona Time (MST)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
];

const TIME_FORMAT_OPTIONS = [
  { value: '12', label: '12-hour (e.g., 3:30 PM)' },
  { value: '24', label: '24-hour (e.g., 15:30)' },
];

/**
 * SettingsPage component
 * App configuration and preferences
 */
export function SettingsPage() {
  const { timezone, setTimezone, timeFormat, setTimeFormat, browserTimezone } = useTimezone();

  // Load settings from localStorage
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(() => {
    const saved = localStorage.getItem('schedulerAutoSave');
    return saved === null ? true : saved === 'true';
  });

  const [conflictWarningsEnabled, setConflictWarningsEnabled] = useState(() => {
    const saved = localStorage.getItem('schedulerConflictWarnings');
    return saved === null ? true : saved === 'true';
  });

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem('schedulerAutoSave', autoSaveEnabled.toString());
  }, [autoSaveEnabled]);

  useEffect(() => {
    localStorage.setItem('schedulerConflictWarnings', conflictWarningsEnabled.toString());
  }, [conflictWarningsEnabled]);

  return (
    <Stack gap="md">
      <Paper shadow="sm" p="md" withBorder>
        <Title order={2}>Settings</Title>
        <Text c="dimmed">Configure application preferences</Text>
      </Paper>

      <Paper shadow="sm" p="lg" withBorder>
        <Stack gap="lg">
          <div>
            <Title order={4} mb="xs">Time & Display</Title>
            <Stack gap="md">
              <Select
                label="Timezone"
                description={
                  <Group gap="xs" mt={4}>
                    <Text size="xs" c="dimmed">
                      All times will be displayed in this timezone
                    </Text>
                    {timezone === browserTimezone && (
                      <Badge size="xs" color="green" leftSection={<IconCheck size={10} />}>
                        Browser Default
                      </Badge>
                    )}
                  </Group>
                }
                value={timezone}
                onChange={setTimezone}
                data={TIMEZONE_OPTIONS}
                searchable
              />

              <Select
                label="Time Format"
                description="Choose how times are displayed throughout the app"
                value={timeFormat}
                onChange={setTimeFormat}
                data={TIME_FORMAT_OPTIONS}
              />

              <Text size="xs" c="dimmed">
                Your browser's detected timezone: <Text span fw={500}>{browserTimezone}</Text>
              </Text>
            </Stack>
          </div>

          <Divider />

          <div>
            <Title order={4} mb="xs">Scheduling</Title>
            <Stack gap="md">
              <Switch
                label="Enable auto-save"
                description="Automatically save changes after 5 seconds of inactivity"
                checked={autoSaveEnabled}
                onChange={(e) => setAutoSaveEnabled(e.currentTarget.checked)}
              />
              <Switch
                label="Show conflict warnings"
                description="Display real-time validation warnings during drag-drop operations"
                checked={conflictWarningsEnabled}
                onChange={(e) => setConflictWarningsEnabled(e.currentTarget.checked)}
              />
            </Stack>
          </div>

          <Divider />

          <div>
            <Title order={4} mb="xs">Google Apps Script API</Title>
            <Stack gap="md">
              <Text size="sm" c="dimmed">
                API configuration is managed in Google Apps Script PropertiesService
              </Text>
            </Stack>
          </div>
        </Stack>
      </Paper>
    </Stack>
  );
}
