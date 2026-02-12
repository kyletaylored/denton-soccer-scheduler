import { Stack, Title, Text, Paper, Badge, Group, Table } from '@mantine/core';

/**
 * RequestsPage component
 * View and manage all coach practice requests
 */
export function RequestsPage({ requests }) {
  return (
    <Stack gap="md">
      <Paper shadow="sm" p="md" withBorder>
        <Title order={2}>Practice Requests</Title>
        <Text c="dimmed">All coach requests from Google Forms</Text>
      </Paper>

      <Paper shadow="sm" p="md" withBorder>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Team</Table.Th>
              <Table.Th>Division</Table.Th>
              <Table.Th>Duration</Table.Th>
              <Table.Th>Preferences</Table.Th>
              <Table.Th>Status</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {requests.map((request, index) => (
              <Table.Tr key={request.id || index}>
                <Table.Td>{request.teamName}</Table.Td>
                <Table.Td>
                  <Badge>{request.division}</Badge>
                </Table.Td>
                <Table.Td>{request.duration || 60} min</Table.Td>
                <Table.Td>
                  <Text size="sm">
                    {request.firstPreference && `1st: ${request.firstPreference}`}
                    {request.secondPreference && `, 2nd: ${request.secondPreference}`}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Badge color={request.assigned ? 'green' : 'gray'}>
                    {request.assigned ? 'Assigned' : 'Unassigned'}
                  </Badge>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>

        {requests.length === 0 && (
          <Text ta="center" c="dimmed" py="xl">
            No requests found
          </Text>
        )}
      </Paper>
    </Stack>
  );
}
