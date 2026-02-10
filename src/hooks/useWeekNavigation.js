import { useState, useMemo } from 'react';
import { startOfWeek, addWeeks, subWeeks, isThisWeek } from 'date-fns';
import { getWeekLabel, getWeekDays } from '../utils/dateHelpers.js';

/**
 * Custom hook for managing calendar week navigation
 * Uses Monday as week start (weekStartsOn: 1) for soccer scheduling
 *
 * @returns {Object} Week navigation state and actions
 */
export function useWeekNavigation() {
  const [currentWeekStart, setCurrentWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );

  // Memoize computed values based on currentWeekStart
  const weekDays = useMemo(
    () => getWeekDays(currentWeekStart, 1),
    [currentWeekStart]
  );

  const weekLabel = useMemo(
    () => getWeekLabel(currentWeekStart),
    [currentWeekStart]
  );

  const isCurrentWeek = useMemo(
    () => isThisWeek(currentWeekStart, { weekStartsOn: 1 }),
    [currentWeekStart]
  );

  // Navigation actions
  const goToPreviousWeek = () => {
    setCurrentWeekStart(prev => subWeeks(prev, 1));
  };

  const goToNextWeek = () => {
    setCurrentWeekStart(prev => addWeeks(prev, 1));
  };

  const goToToday = () => {
    setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
  };

  return {
    currentWeekStart,
    weekDays,
    weekLabel,
    isCurrentWeek,
    goToPreviousWeek,
    goToNextWeek,
    goToToday
  };
}
