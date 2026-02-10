/**
 * EventDetailsModal Component
 *
 * Modal dialog for viewing, editing, and deleting calendar events.
 * Uses native HTML <dialog> element with React Portal for accessibility.
 */

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Event details modal with edit/delete functionality
 *
 * @param {object} props
 * @param {object} props.event - Event/assignment object to display
 * @param {Array} props.fields - Available fields for dropdown
 * @param {function} props.onUpdate - Callback when event is updated (eventId, updates)
 * @param {function} props.onDelete - Callback when event is deleted (eventId)
 * @param {function} props.onClose - Callback to close modal
 */
export function EventDetailsModal({ event, fields, onUpdate, onDelete, onClose }) {
  const dialogRef = useRef(null);
  const previousActiveElementRef = useRef(null);

  // Open modal and manage focus
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // Save current focus to restore later
    previousActiveElementRef.current = document.activeElement;

    // Open the modal
    dialog.showModal();

    // Cleanup: close dialog and restore focus
    return () => {
      dialog.close();
      if (previousActiveElementRef.current) {
        previousActiveElementRef.current.focus();
      }
    };
  }, []);

  /**
   * Handle form submission (Save Changes)
   */
  const handleSubmit = (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const updates = Object.fromEntries(formData);

    // Parse duration to integer
    updates.duration = parseInt(updates.duration, 10);

    // If field changed, look up new field name
    if (updates.fieldId !== event.fieldId) {
      const selectedField = fields.find(f => f.id === updates.fieldId);
      if (selectedField) {
        updates.fieldName = selectedField.name;
      }
    }

    // Call update handler
    onUpdate(event.id, updates);
    onClose();
  };

  /**
   * Handle delete button click
   */
  const handleDelete = () => {
    const confirmed = window.confirm(
      `Delete practice for ${event.teamName}? This cannot be undone.`
    );

    if (confirmed) {
      onDelete(event.id);
      onClose();
    }
  };

  // Render modal as portal at document.body level
  return createPortal(
    <dialog
      ref={dialogRef}
      className="event-modal"
      aria-labelledby="modal-title"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <header className="modal-header">
          <h2 id="modal-title">{event.teamName}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="modal-close-btn"
          >
            &times;
          </button>
        </header>

        <div className="modal-body">
          {/* Read-only fields */}
          <div className="form-row">
            <label>Team:</label>
            <span>{event.teamName}</span>
          </div>
          <div className="form-row">
            <label>Division:</label>
            <span>{event.division}</span>
          </div>

          {/* Editable fields */}
          <div className="form-row">
            <label htmlFor="modal-field">Field:</label>
            <select id="modal-field" name="fieldId" defaultValue={event.fieldId}>
              {fields.map(f => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label htmlFor="modal-date">Date:</label>
            <input id="modal-date" name="date" type="date" defaultValue={event.date} />
          </div>

          <div className="form-row">
            <label htmlFor="modal-time">Start Time:</label>
            <input
              id="modal-time"
              name="startTime"
              type="time"
              defaultValue={event.startTime}
              min="15:00"
              max="22:00"
            />
          </div>

          <div className="form-row">
            <label htmlFor="modal-duration">Duration (min):</label>
            <select id="modal-duration" name="duration" defaultValue={String(event.duration)}>
              <option value="30">30 min</option>
              <option value="60">60 min</option>
              <option value="90">90 min</option>
              <option value="120">120 min</option>
            </select>
          </div>

          <div className="form-row">
            <label htmlFor="modal-notes">Notes:</label>
            <textarea
              id="modal-notes"
              name="notes"
              rows="3"
              defaultValue={event.notes || ''}
            />
          </div>
        </div>

        <footer className="modal-actions">
          <button type="submit" className="btn-primary">Save Changes</button>
          <button type="button" onClick={handleDelete} className="btn-danger">Delete</button>
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
        </footer>
      </form>
    </dialog>,
    document.body
  );
}
