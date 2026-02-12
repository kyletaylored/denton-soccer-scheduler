import { Stack, Title, Text, Paper, Badge, Group, Table } from '@mantine/core';

/**
 * FieldsPage component
 * View and manage practice fields
 */
export function FieldsPage({ fields }) {
  return (
    <Stack gap="md">
      <Paper shadow="sm" p="md" withBorder>
        <Title order={2}>Practice Fields</Title>
        <Text c="dimmed">Manage field availability and restrictions</Text>
      </Paper>

      <Paper shadow="sm" p="md" withBorder>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Field Name</Table.Th>
              <Table.Th>ID</Table.Th>
              <Table.Th>Capacity</Table.Th>
              <Table.Th>Allowed Divisions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {fields.map((field) => (
              <Table.Tr key={field.id}>
                <Table.Td>{field.name}</Table.Td>
                <Table.Td>
                  <Badge variant="light">{field.id}</Badge>
                </Table.Td>
                <Table.Td>{field.capacity || 'N/A'}</Table.Td>
                <Table.Td>
                  <Group gap="xs">
                    {field.allowedDivisions?.map((div) => (
                      <Badge key={div} size="sm">{div}</Badge>
                    )) || <Text size="sm" c="dimmed">All</Text>}
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>

        {fields.length === 0 && (
          <Text ta="center" c="dimmed" py="xl">
            No fields configured
          </Text>
        )}
      </Paper>
    </Stack>
  );
}
