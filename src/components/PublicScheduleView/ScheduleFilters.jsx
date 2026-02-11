/**
 * ScheduleFilters component
 * Provides team and division filter dropdowns for narrowing the displayed schedule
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

  return (
    <div className="schedule-filters">
      <div className="filter-group">
        <label htmlFor="team-filter">Team:</label>
        <select
          id="team-filter"
          value={selectedTeam}
          onChange={(e) => onTeamChange(e.target.value)}
        >
          <option value="all">All Teams</option>
          {uniqueTeams.map(team => (
            <option key={team} value={team}>
              {team}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="division-filter">Division:</label>
        <select
          id="division-filter"
          value={selectedDivision}
          onChange={(e) => onDivisionChange(e.target.value)}
        >
          <option value="all">All Divisions</option>
          {uniqueDivisions.map(division => (
            <option key={division} value={division}>
              {division}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilter && (
        <button
          className="clear-filters-btn"
          onClick={handleClearFilters}
        >
          Clear Filters
        </button>
      )}
    </div>
  );
}
