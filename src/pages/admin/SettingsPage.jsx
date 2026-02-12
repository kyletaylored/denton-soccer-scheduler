import { Stack, Title, Text, Paper, Switch, Group, TextInput, Button } from '@mantine/core';

/**
 * SettingsPage component
 * App configuration and preferences
 */
export function SettingsPage() {
  return (
    <Stack gap="md">
      <Paper shadow="sm" p="md" withBorder>
        <Title order={2}>Settings</Title>
        <Text c="dimmed">Configure application preferences</Text>
      </Paper>

      <Paper shadow="sm" p="lg" withBorder>
        <Stack gap="lg">
          <div>
            <Title order={4} mb="xs">General</Title>
            <Stack gap="md">
              <Switch
                label="Enable auto-save"
                description="Automatically save changes after 5 seconds"
                defaultChecked
              />
              <Switch
                label="Show conflict warnings"
                description="Display real-time validation during drag-drop"
                defaultChecked
              />
            </Stack>
          </div>

          <div>
            <Title order={4} mb="xs">Google Apps Script API</Title>
            <Stack gap="md">
              <TextInput
                label="Spreadsheet ID"
                description="Google Sheets ID for data storage"
                placeholder="Enter spreadsheet ID"
                readOnly
                value="Configured in PropertiesService"
              />
              <Text size="sm" c="dimmed">
                API configuration is managed in Google Apps Script PropertiesService
              </Text>
            </Stack>
          </div>

          <Group justify="flex-end">
            <Button variant="light">Save Changes</Button>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  );
}
