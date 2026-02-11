import { getEventCardStyle } from '../utils/colorScheme.js';

/**
 * DragPreview renders the ghost overlay that follows the cursor during drag.
 * Shows different previews for unassigned requests vs assigned events.
 */
export function DragPreview({ activeItem }) {
  if (!activeItem) return null;

  if (activeItem.type === 'unassigned-request') {
    const { request } = activeItem;
    return (
      <div className="drag-preview drag-preview-request">
        <span className="drag-preview-team">{request.teamName}</span>
        <span className="drag-preview-division">{request.division}</span>
        <span className="drag-preview-duration">{request.duration || 60} min</span>
      </div>
    );
  }

  if (activeItem.type === 'assigned-event') {
    const { event } = activeItem;
    const colorStyle = getEventCardStyle(event.division);
    return (
      <div className="drag-preview drag-preview-event" style={colorStyle}>
        <span className="drag-preview-team">{event.teamName}</span>
        <span className="drag-preview-division">{event.division}</span>
      </div>
    );
  }

  return null;
}
