import { useDroppable } from '@dnd-kit/core';

/**
 * TimeSlotCell Component
 *
 * A droppable calendar cell representing a specific field and time slot.
 * Accepts draggable request cards and event cards.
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
  const droppableId = `slot-${fieldId}-${day}-${time}`;
  const { isOver, setNodeRef } = useDroppable({
    id: droppableId,
    data: {
      type: 'calendar-slot',
      fieldId,
      fieldName,
      day,       // Date string (e.g., "2026-02-10")
      time,      // Time string (e.g., "15:00")
    }
  });

  return (
    <div
      ref={setNodeRef}
      className={`time-slot ${isHourStart ? 'hour-start' : 'half-hour'} ${isOver ? 'drag-over' : ''}`}
      style={style}
      data-field-id={fieldId}
      data-time={time}
    />
  );
}
