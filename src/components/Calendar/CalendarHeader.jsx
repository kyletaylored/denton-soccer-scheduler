/**
 * CalendarHeader component
 * Week navigation header with prev/next/today controls
 */
export function CalendarHeader({ weekLabel, isCurrentWeek, onPrevWeek, onNextWeek, onToday }) {
  return (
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
  );
}
