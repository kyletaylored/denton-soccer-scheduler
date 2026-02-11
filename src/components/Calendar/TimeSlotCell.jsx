import { useRef } from 'react';
import { useDroppable } from '@dnd-kit/core';

/**
 * TimeSlotCell Component
 *
 * A droppable calendar cell representing a specific field and time slot.
 * Accepts draggable request cards and event cards.
 * Shows visual feedback for valid/invalid drops during drag.
 *
 * @param {Object} props
 * @param {string} props.fieldId - Field ID
 * @param {string} props.fieldName - Field name
 * @param {string} props.time - Time string (e.g., "15:00")
 * @param {string} props.day - ISO date string (e.g., "2026-02-10")
 * @param {boolean} props.isHourStart - Whether this slot is on the hour
 * @param {Object} props.style - Grid positioning styles
 */
export function TimeSlotCell({ fieldId, fieldName, time, day, isHourStart, style }) {
  const droppableData = useRef({
    type: 'calendar-slot',
    fieldId,
    fieldName,
    day,
    time,
    isValid: true,        // Default to valid
    conflictReason: null, // Updated by onDragOver
  });

  // Update ref when props change
  droppableData.current.fieldId = fieldId;
  droppableData.current.fieldName = fieldName;
  droppableData.current.day = day;
  droppableData.current.time = time;

  const droppableId = `slot-${fieldId}-${day}-${time}`;
  const { isOver, setNodeRef } = useDroppable({
    id: droppableId,
    data: droppableData.current,
  });

  // Read validation result (set by App.jsx onDragOver)
  const isValid = droppableData.current.isValid;
  const conflictReason = droppableData.current.conflictReason;

  const classNames = [
    'time-slot',
    isHourStart ? 'hour-start' : 'half-hour',
    isOver && isValid && 'drag-over-valid',
    isOver && !isValid && 'drag-over-invalid',
  ].filter(Boolean).join(' ');

  return (
    <div
      ref={setNodeRef}
      className={classNames}
      style={style}
      data-field-id={fieldId}
      data-time={time}
    >
      {isOver && (
        <div className="drop-indicator" aria-live="polite">
          {isValid ? (
            <span className="drop-icon valid" aria-hidden="true">&#10003;</span>
          ) : (
            <>
              <span className="drop-icon invalid" aria-hidden="true">&#10007;</span>
              <span className="sr-only">Invalid: {conflictReason}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
