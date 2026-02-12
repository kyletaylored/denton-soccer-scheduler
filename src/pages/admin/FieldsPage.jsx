import { useState } from 'react';
import { Stack, Title, Text, Paper, Badge, Group, Table, Button, Modal, TextInput, MultiSelect, Alert } from '@mantine/core';
import { IconEdit, IconPlus, IconCheck, IconX } from '@tabler/icons-react';
import { updateField } from '../../services/api.js';

/**
 * FieldsPage component
 * View and manage practice fields
 */
export function FieldsPage({ fields }) {
  const [editingField, setEditingField] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveResult, setSaveResult] = useState(null);

  const availableDivisions = ['U4/5', 'U5/6', 'U7/8', 'U9/10', 'U11/12', 'U13/14', 'U15/16', 'U17/18'];

  const handleEdit = (field) => {
    setEditingField({ ...field });
    setIsModalOpen(true);
    setSaveResult(null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveResult(null);

    const result = await updateField(editingField);

    setIsSaving(false);
    setSaveResult(result);

    if (result.success) {
      // Close modal after brief delay to show success message
      setTimeout(() => {
        setIsModalOpen(false);
        setEditingField(null);
        setSaveResult(null);
      }, 1500);
    }
  };

  const handleCancel = () => {
    setIsModalOpen(false);
    setEditingField(null);
    setSaveResult(null);
  };

  return (
    <Stack gap="md">
      <Paper shadow="sm" p="md" withBorder>
        <Group justify="space-between">
          <div>
            <Title order={2}>Practice Fields</Title>
            <Text c="dimmed">Manage field availability and restrictions</Text>
          </div>
          <Button leftSection={<IconPlus size={16} />} variant="light">
            Add Field
          </Button>
        </Group>
      </Paper>

      <Paper shadow="sm" p="md" withBorder>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Field Name</Table.Th>
              <Table.Th>ID</Table.Th>
              <Table.Th>Capacity</Table.Th>
              <Table.Th>Allowed Divisions</Table.Th>
              <Table.Th>Actions</Table.Th>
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
                <Table.Td>
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<IconEdit size={14} />}
                    onClick={() => handleEdit(field)}
                  >
                    Edit
                  </Button>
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

      {/* Edit Field Modal */}
      <Modal
        opened={isModalOpen}
        onClose={handleCancel}
        title="Edit Practice Field"
        size="lg"
      >
        {editingField && (
          <Stack gap="md">
            <TextInput
              label="Field ID"
              value={editingField.id || ''}
              onChange={(e) => setEditingField({ ...editingField, id: e.target.value })}
              description="Unique identifier for the field"
            />

            <TextInput
              label="Field Name"
              value={editingField.name || ''}
              onChange={(e) => setEditingField({ ...editingField, name: e.target.value })}
              placeholder="North Field 1"
            />

            <TextInput
              label="Capacity"
              value={editingField.capacity || ''}
              onChange={(e) => setEditingField({ ...editingField, capacity: e.target.value })}
              placeholder="e.g., 20 players"
            />

            <MultiSelect
              label="Allowed Divisions"
              description="Select which age divisions can use this field (leave empty for all)"
              value={editingField.allowedDivisions || []}
              onChange={(value) => setEditingField({ ...editingField, allowedDivisions: value })}
              data={availableDivisions}
              searchable
              clearable
            />

            {saveResult && (
              <Alert
                color={saveResult.success ? 'green' : 'red'}
                icon={saveResult.success ? <IconCheck size={16} /> : <IconX size={16} />}
              >
                {saveResult.message || (saveResult.success ? 'Field updated successfully!' : 'Failed to update field')}
              </Alert>
            )}

            <Group justify="flex-end">
              <Button variant="subtle" onClick={handleCancel} disabled={isSaving}>
                Cancel
              </Button>
              <Button onClick={handleSave} loading={isSaving}>
                Save Changes
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
