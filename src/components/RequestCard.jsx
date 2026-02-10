/**
 * RequestCard Component
 *
 * Displays individual coach practice request with team details,
 * preferences, and division-specific visual badge.
 */

import { useDraggable } from '@dnd-kit/core';

/**
 * Maps division string to CSS class for badge styling
 * @param {string} division - Division string (e.g., "U10", "U8")
 * @returns {string} CSS class name for division badge
 */
function getDivisionClass(division) {
  if (!division) return 'division-default';

  // Extract age number from division string
  const match = division.match(/U?(\d+)/i);
  if (!match) return 'division-default';

  const age = parseInt(match[1], 10);

  if (age <= 6) return 'division-u6';
  if (age <= 8) return 'division-u8';
  if (age <= 10) return 'division-u10';
  if (age <= 12) return 'division-u12';
  return 'division-u14';
}

/**
 * RequestCard component
 * @param {object} props
 * @param {object} props.request - Request object with team, coach, and preference data
 */
export function RequestCard({ request }) {
  const {
    teamName,
    division,
    coachName,
    preferredDay,
    preferredTime,
    secondDay,
    secondTime,
    duration,
    notes
  } = request;

  const divisionClass = getDivisionClass(division);

  // Truncate notes to 50 characters with ellipsis
  const truncatedNotes = notes && notes.length > 50
    ? notes.substring(0, 50) + '...'
    : notes;

  // Make card draggable
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `request-${request.id || request.teamName}`,
    data: {
      type: 'unassigned-request',
      request,
    }
  });

  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.5 : undefined,
    cursor: 'grab',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="request-card"
    >
      <div className="request-card-header">
        <span className="request-team-name">{teamName}</span>
        <span className={`division-badge ${divisionClass}`}>
          {division}
        </span>
      </div>

      <div className="request-coach">
        {coachName}
      </div>

      <div className="request-preferences">
        <div>
          <span className="pref-label">1st: </span>
          {preferredDay} {preferredTime}
        </div>
        {secondDay && (
          <div>
            <span className="pref-label">2nd: </span>
            {secondDay} {secondTime}
          </div>
        )}
      </div>

      <div className="request-duration">
        {duration} min
      </div>

      {truncatedNotes && (
        <div className="request-notes">
          {truncatedNotes}
        </div>
      )}
    </div>
  );
}
