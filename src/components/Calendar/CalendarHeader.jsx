/**
 * CalendarHeader component
 * Week navigation header with prev/next/today controls and day tabs
 */
export function CalendarHeader({ weekLabel, isCurrentWeek, onPrevWeek, onNextWeek, onToday, weekDays, currentDay, onDaySelect }) {
  return (
    <div>
      <nav className="calendar-nav" aria-label="Week navigation">
        <button
          className="nav-btn prev-btn"
          onClick={onPrevWeek}
          aria-label="Previous week"
        >
          ← Prev
        </button>

        <div className="week-info">
          <span className="week-label">{weekLabel}</span>
          {!isCurrentWeek && (
            <button
              className="today-btn"
              onClick={onToday}
              aria-label="Go to current week"
            >
              Today
            </button>
          )}
        </div>

        <button
          className="nav-btn next-btn"
          onClick={onNextWeek}
          aria-label="Next week"
        >
          Next →
        </button>
      </nav>

      {weekDays && currentDay && (
        <div className="day-tabs">
          {weekDays.map(day => {
            const isSelected = day.toDateString() === currentDay.toDateString();
            const dayLabel = day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
            return (
              <button
                key={day.toISOString()}
                className={`day-tab ${isSelected ? 'active' : ''}`}
                onClick={() => onDaySelect(day)}
              >
                {dayLabel}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
