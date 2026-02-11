/**
 * ConflictPanel Component
 *
 * Displays scheduling conflicts in an accessible panel.
 * Based on GOV.UK Design System's error summary pattern.
 * Shows when conflicts exist, hides when all resolved.
 *
 * @param {Object} props
 * @param {Array} props.conflicts - Array of conflict objects from state
 */
export function ConflictPanel({ conflicts }) {
  if (!conflicts || conflicts.length === 0) return null;

  return (
    <div className="conflict-panel" role="alert" aria-labelledby="conflict-title">
      <div className="conflict-panel__header">
        <h3 id="conflict-title" className="conflict-panel__title">
          <span className="conflict-panel__icon" aria-hidden="true">&#9888;</span>
          {conflicts.length} scheduling {conflicts.length === 1 ? 'conflict' : 'conflicts'} found
        </h3>
      </div>
      <div className="conflict-panel__body">
        <p className="conflict-panel__subtitle">
          Resolve all conflicts before saving:
        </p>
        <ul className="conflict-list">
          {conflicts.map((conflict) => (
            <li key={conflict.id} className="conflict-item">
              <span className={`conflict-type-badge ${conflict.type}`}>
                {conflict.type === 'time-overlap' ? 'Time Conflict' : 'Field Restriction'}
              </span>
              <span className="conflict-message">{conflict.message}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
