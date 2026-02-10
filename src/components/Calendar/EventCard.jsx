import { getEventCardStyle } from '../../utils/colorScheme.js';

/**
 * EventCard component
 * Displays a single event on the calendar grid with team name and division badge
 *
 * @param {Object} props
 * @param {Object} props.event - Event/assignment object
 * @param {Function} props.onClick - Click handler
 * @param {Object} props.style - Additional inline styles for grid positioning
 */
export function EventCard({ event, onClick, style }) {
  // Extract division prefix (e.g., "U10 Boys" -> "U10")
  const divisionMatch = event.division?.match(/U\d+/i);
  const divisionLabel = divisionMatch ? divisionMatch[0].toUpperCase() : event.division;

  // Combine color styles with grid positioning styles
  const colorStyle = getEventCardStyle(event.division);
  const combinedStyle = { ...colorStyle, ...style };

  // Handle keyboard events for accessibility
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(event);
    }
  };

  return (
    <div
      className="event-card"
      style={combinedStyle}
      onClick={() => onClick(event)}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`${event.teamName}, ${event.division}, ${event.fieldName}`}
    >
      <span className="event-team">{event.teamName}</span>
      <span className="event-division">{divisionLabel}</span>
    </div>
  );
}
