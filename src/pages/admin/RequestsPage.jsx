import { useState } from 'react';
import { Stack, Title, Text, Paper, Badge, Group, Table, Button, Modal, TextInput, Textarea, Select, Alert } from '@mantine/core';
import { IconEdit, IconPlus, IconCheck, IconX } from '@tabler/icons-react';
import { updateRequest } from '../../services/api.js';

/**
 * RequestsPage component
 * View and manage all coach practice requests with edit functionality
 */
export function RequestsPage({ requests }) {
  const [editingRequest, setEditingRequest] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveResult, setSaveResult] = useState(null);

  const handleEdit = (request) => {
    setEditingRequest({ ...request });
    setIsModalOpen(true);
    setSaveResult(null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveResult(null);

    const result = await updateRequest(editingRequest);

    setIsSaving(false);
    setSaveResult(result);

    if (result.success) {
      // Close modal after brief delay to show success message
      setTimeout(() => {
        setIsModalOpen(false);
        setEditingRequest(null);
        setSaveResult(null);
      }, 1500);
    }
  };

  const handleCancel = () => {
    setIsModalOpen(false);
    setEditingRequest(null);
    setSaveResult(null);
  };

  return (
    <Stack gap="md">
      <Paper shadow="sm" p="md" withBorder>
        <Group justify="space-between">
          <div>
            <Title order={2}>Practice Requests</Title>
            <Text c="dimmed">All coach requests from Google Forms</Text>
          </div>
          <Button leftSection={<IconPlus size={16} />} variant="light">
            Add Request
          </Button>
        </Group>
      </Paper>

      <Paper shadow="sm" p="md" withBorder>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Team</Table.Th>
              <Table.Th>Division</Table.Th>
              <Table.Th>Coach</Table.Th>
              <Table.Th>Duration</Table.Th>
              <Table.Th>First Preference</Table.Th>
              <Table.Th>Second Preference</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {requests.map((request, index) => (
              <Table.Tr key={request.id || index}>
                <Table.Td>{request.teamName}</Table.Td>
                <Table.Td>
                  <Badge>{request.division}</Badge>
                </Table.Td>
                <Table.Td>
                  <Text size="sm">{request.coachName}</Text>
                  <Text size="xs" c="dimmed">{request.coachEmail}</Text>
                </Table.Td>
                <Table.Td>{request.duration || 60} min</Table.Td>
                <Table.Td>
                  <Text size="sm">
                    {request.firstPreference}
                    {request.firstStartTime && ` • ${request.firstStartTime}-${request.firstEndTime}`}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Text size="sm">
                    {request.secondPreference}
                    {request.secondStartTime && ` • ${request.secondStartTime}-${request.secondEndTime}`}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Badge color={request.status ? 'green' : 'gray'}>
                    {request.status || 'Pending'}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<IconEdit size={14} />}
                    onClick={() => handleEdit(request)}
                  >
                    Edit
                  </Button>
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

      {/* Edit Request Modal */}
      <Modal
        opened={isModalOpen}
        onClose={handleCancel}
        title="Edit Practice Request"
        size="lg"
      >
        {editingRequest && (
          <Stack gap="md">
            <TextInput
              label="Team Name"
              value={editingRequest.teamName || ''}
              onChange={(e) => setEditingRequest({ ...editingRequest, teamName: e.target.value })}
            />

            <Select
              label="Age Division"
              value={editingRequest.division || ''}
              onChange={(value) => setEditingRequest({ ...editingRequest, division: value })}
              data={['U4/5', 'U5/6', 'U7/8', 'U9/10', 'U11/12', 'U13/14', 'U15/16', 'U17/18']}
            />

            <TextInput
              label="Coach Name"
              value={editingRequest.coachName || ''}
              onChange={(e) => setEditingRequest({ ...editingRequest, coachName: e.target.value })}
            />

            <TextInput
              label="Coach Email"
              type="email"
              value={editingRequest.coachEmail || ''}
              onChange={(e) => setEditingRequest({ ...editingRequest, coachEmail: e.target.value })}
            />

            <TextInput
              label="Duration (minutes)"
              type="number"
              value={editingRequest.duration || 60}
              onChange={(e) => setEditingRequest({ ...editingRequest, duration: parseInt(e.target.value) })}
            />

            <TextInput
              label="First Preference Days"
              value={editingRequest.firstPreference || ''}
              onChange={(e) => setEditingRequest({ ...editingRequest, firstPreference: e.target.value })}
              placeholder="Monday, Tuesday"
            />

            <Group grow>
              <TextInput
                label="First Start Time"
                value={editingRequest.firstStartTime || ''}
                onChange={(e) => setEditingRequest({ ...editingRequest, firstStartTime: e.target.value })}
                placeholder="15:00"
              />
              <TextInput
                label="First End Time"
                value={editingRequest.firstEndTime || ''}
                onChange={(e) => setEditingRequest({ ...editingRequest, firstEndTime: e.target.value })}
                placeholder="16:00"
              />
            </Group>

            <TextInput
              label="Second Preference Days"
              value={editingRequest.secondPreference || ''}
              onChange={(e) => setEditingRequest({ ...editingRequest, secondPreference: e.target.value })}
              placeholder="Thursday, Friday"
            />

            <Group grow>
              <TextInput
                label="Second Start Time"
                value={editingRequest.secondStartTime || ''}
                onChange={(e) => setEditingRequest({ ...editingRequest, secondStartTime: e.target.value })}
                placeholder="17:00"
              />
              <TextInput
                label="Second End Time"
                value={editingRequest.secondEndTime || ''}
                onChange={(e) => setEditingRequest({ ...editingRequest, secondEndTime: e.target.value })}
                placeholder="18:00"
              />
            </Group>

            <Textarea
              label="Notes"
              value={editingRequest.notes || ''}
              onChange={(e) => setEditingRequest({ ...editingRequest, notes: e.target.value })}
              rows={3}
            />

            <Select
              label="Status"
              value={editingRequest.status || 'Pending'}
              onChange={(value) => setEditingRequest({ ...editingRequest, status: value })}
              data={['Pending', 'Assigned', 'Cancelled']}
            />

            {saveResult && (
              <Alert
                color={saveResult.success ? 'green' : 'red'}
                icon={saveResult.success ? <IconCheck size={16} /> : <IconX size={16} />}
              >
                {saveResult.message || (saveResult.success ? 'Request updated successfully!' : 'Failed to update request')}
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
