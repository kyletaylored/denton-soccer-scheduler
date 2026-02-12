import { Select, Group, Button, Paper } from '@mantine/core';

/**
 * ScheduleFilters component
 * Provides team and division filter dropdowns for narrowing the displayed schedule
 * Uses Mantine Select components with searchable and clearable options
 *
 * @param {Object} props
 * @param {Array} props.schedule - Full schedule array for extracting unique values
 * @param {string} props.selectedTeam - Currently selected team ('all' or team name)
 * @param {string} props.selectedDivision - Currently selected division ('all' or division)
 * @param {Function} props.onTeamChange - Handler for team filter changes
 * @param {Function} props.onDivisionChange - Handler for division filter changes
 */
export default function ScheduleFilters({
  schedule,
  selectedTeam,
  selectedDivision,
  onTeamChange,
  onDivisionChange
}) {
  // Extract unique team names, sort alphabetically
  const uniqueTeams = Array.from(
    new Set(schedule.map(event => event.teamName).filter(Boolean))
  ).sort();

  // Extract unique divisions, sort naturally (U6 before U10 before U16)
  const uniqueDivisions = Array.from(
    new Set(schedule.map(event => event.division).filter(Boolean))
  ).sort((a, b) => {
    // Parse number from division string (e.g., "U10 Boys" -> 10)
    const numA = parseInt(a.match(/\d+/)?.[0] || '0', 10);
    const numB = parseInt(b.match(/\d+/)?.[0] || '0', 10);
    return numA - numB;
  });

  // Check if any filter is active
  const hasActiveFilter = selectedTeam !== 'all' || selectedDivision !== 'all';

  // Clear all filters
  const handleClearFilters = () => {
    onTeamChange('all');
    onDivisionChange('all');
  };

  // Convert teams to Mantine Select data format
  const teamData = [
    { value: 'all', label: 'All Teams' },
    ...uniqueTeams.map(team => ({ value: team, label: team }))
  ];

  // Convert divisions to Mantine Select data format
  const divisionData = [
    { value: 'all', label: 'All Divisions' },
    ...uniqueDivisions.map(division => ({ value: division, label: division }))
  ];

  return (
    <Paper shadow="sm" p="md" radius="md" withBorder>
      <Group justify="center" gap="lg" wrap="wrap">
        <Select
          label="Filter by Team"
          placeholder="All Teams"
          data={teamData}
          value={selectedTeam}
          onChange={onTeamChange}
          searchable
          clearable
          style={{ minWidth: 200 }}
        />

        <Select
          label="Filter by Division"
          placeholder="All Divisions"
          data={divisionData}
          value={selectedDivision}
          onChange={onDivisionChange}
          searchable
          clearable
          style={{ minWidth: 200 }}
        />

        {hasActiveFilter && (
          <Button
            variant="light"
            color="red"
            onClick={handleClearFilters}
            style={{ marginTop: 24 }}
          >
            Clear Filters
          </Button>
        )}
      </Group>
    </Paper>
  );
}
