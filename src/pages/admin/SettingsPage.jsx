import { Stack, Title, Text, Paper, Switch, Group, Select, Button, Badge } from '@mantine/core';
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

/**
 * SettingsPage component
 * App configuration and preferences
 */
export function SettingsPage() {
  const { timezone, setTimezone, browserTimezone } = useTimezone();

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
              <Text size="xs" c="dimmed">
                Your browser's detected timezone: <Text span fw={500}>{browserTimezone}</Text>
              </Text>
            </Stack>
          </div>

          <div>
            <Title order={4} mb="xs">General</Title>
            <Stack gap="md">
              <Switch
                label="Enable auto-save"
                description="Automatically save changes after 5 seconds"
                defaultChecked
                disabled
              />
              <Switch
                label="Show conflict warnings"
                description="Display real-time validation during drag-drop"
                defaultChecked
                disabled
              />
              <Text size="xs" c="dimmed">
                These settings are currently read-only
              </Text>
            </Stack>
          </div>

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
