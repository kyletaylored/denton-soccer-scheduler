import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { usePublicSchedule } from '../hooks/usePublicSchedule.js';
import { useWeekNavigation } from '../hooks/useWeekNavigation.js';
import ScheduleFilters from '../components/PublicScheduleView/ScheduleFilters.jsx';
import MobileScheduleList from '../components/PublicScheduleView/MobileScheduleList.jsx';
import PublicCalendarGrid from '../components/PublicScheduleView/PublicCalendarGrid.jsx';
import '../styles/public-schedule.css';
import '../styles/colors.css';

/**
 * PublicRoute component
 * Public-facing schedule view with responsive mobile list / desktop calendar layout
 * Features: team/division filters, auto-refresh polling, week navigation
 */
export default function PublicRoute() {
  // Fetch schedule data with auto-refresh polling
  const { schedule, fields, isLoading, error, lastUpdated } = usePublicSchedule();

  // Week navigation
  const {
    weekDays,
    weekLabel,
    isCurrentWeek,
    goToPreviousWeek,
    goToNextWeek,
    goToToday
  } = useWeekNavigation();

  // Filter state
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [selectedDivision, setSelectedDivision] = useState('all');
  const [selectedDay, setSelectedDay] = useState(null);

  // Initialize selectedDay when weekDays change
  useEffect(() => {
    if (weekDays && weekDays.length > 0) {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];

      // Check if today is in the current week
      const todayInWeek = weekDays.find(day => {
        return day.toISOString().split('T')[0] === todayStr;
      });

      // If today is in current week, select it; otherwise select first day
      setSelectedDay(todayInWeek || weekDays[0]);
    }
  }, [weekDays]);

  // Filter schedule by selected team and division
  const filteredSchedule = schedule.filter(event => {
    if (selectedTeam !== 'all' && event.teamName !== selectedTeam) {
      return false;
    }
    if (selectedDivision !== 'all' && event.division !== selectedDivision) {
      return false;
    }
    return true;
  });

  // Loading state
  if (isLoading && !lastUpdated) {
    return (
      <div className="public-schedule-container">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading schedule...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="public-schedule-container">
        <div className="error-container">
          <h2>Failed to Load Schedule</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  // Empty schedule state
  if (schedule.length === 0 && !isLoading) {
    return (
      <div className="public-schedule-container">
        <header className="public-header">
          <h1>Denton Soccer Schedule</h1>
          <p className="subtitle">Practice schedule for all teams</p>
        </header>
        <div className="empty-state">
          <p>No events scheduled yet</p>
        </div>
        <footer className="public-footer">
          <a href="/admin">Admin Login</a>
        </footer>
      </div>
    );
  }

  return (
    <div className="public-schedule-container">
      {/* Header */}
      <header className="public-header">
        <h1>Denton Soccer Schedule</h1>
        <p className="subtitle">Practice schedule for all teams</p>
        <p className="timezone-note">All times are Central Time (CT)</p>
      </header>

      {/* Filters */}
      <ScheduleFilters
        schedule={schedule}
        selectedTeam={selectedTeam}
        selectedDivision={selectedDivision}
        onTeamChange={setSelectedTeam}
        onDivisionChange={setSelectedDivision}
      />

      {/* Week navigation */}
      <div className="public-week-nav">
        <button onClick={goToPreviousWeek}>← Prev Week</button>
        <span className="week-label">{weekLabel}</span>
        {!isCurrentWeek && <button onClick={goToToday}>Today</button>}
        <button onClick={goToNextWeek}>Next Week →</button>
      </div>

      {/* Day selector tabs */}
      {selectedDay && (
        <div className="public-day-tabs">
          {weekDays.map(day => {
            const isActive = day.toISOString().split('T')[0] === selectedDay.toISOString().split('T')[0];
            return (
              <button
                key={day.toISOString()}
                className={`day-tab ${isActive ? 'active' : ''}`}
                onClick={() => setSelectedDay(day)}
              >
                {format(day, 'EEE M/d')}
              </button>
            );
          })}
        </div>
      )}

      {/* Both views always render; CSS controls visibility based on viewport */}
      <MobileScheduleList
        schedule={filteredSchedule}
        fields={fields}
        currentDay={selectedDay}
        weekDays={weekDays}
      />

      <PublicCalendarGrid
        schedule={filteredSchedule}
        fields={fields}
        currentDay={selectedDay}
      />

      {/* Last updated indicator */}
      {lastUpdated && (
        <p className="last-updated">
          Last updated: {format(lastUpdated, 'h:mm a')}
        </p>
      )}

      {/* Footer */}
      <footer className="public-footer">
        <a href="/admin">Admin Login</a>
      </footer>
    </div>
  );
}
