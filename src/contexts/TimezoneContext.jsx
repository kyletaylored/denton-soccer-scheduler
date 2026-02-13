/**
 * TimezoneContext
 *
 * Provides timezone and time format configuration for the application.
 * Defaults to the user's browser timezone and 12-hour format.
 */

import { createContext, useContext, useState, useEffect } from 'react';

const TimezoneContext = createContext();

/**
 * Get the user's browser timezone
 * @returns {string} IANA timezone identifier (e.g., "America/Chicago")
 */
function getBrowserTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * TimezoneProvider component
 * Wraps the app to provide timezone and time format configuration
 */
export function TimezoneProvider({ children }) {
  const [timezone, setTimezone] = useState(() => {
    // Try to load from localStorage first
    const saved = localStorage.getItem('schedulerTimezone');
    return saved || getBrowserTimezone();
  });

  const [timeFormat, setTimeFormat] = useState(() => {
    // Try to load from localStorage, default to 12-hour
    const saved = localStorage.getItem('schedulerTimeFormat');
    return saved || '12';
  });

  // Save to localStorage whenever timezone changes
  useEffect(() => {
    localStorage.setItem('schedulerTimezone', timezone);
  }, [timezone]);

  // Save to localStorage whenever time format changes
  useEffect(() => {
    localStorage.setItem('schedulerTimeFormat', timeFormat);
  }, [timeFormat]);

  const value = {
    timezone,
    setTimezone,
    timeFormat,
    setTimeFormat,
    browserTimezone: getBrowserTimezone(),
  };

  return (
    <TimezoneContext.Provider value={value}>
      {children}
    </TimezoneContext.Provider>
  );
}

/**
 * Hook to access timezone context
 * @returns {{ timezone: string, setTimezone: function, timeFormat: string, setTimeFormat: function, browserTimezone: string }}
 */
export function useTimezone() {
  const context = useContext(TimezoneContext);
  if (!context) {
    throw new Error('useTimezone must be used within TimezoneProvider');
  }
  return context;
}

/**
 * Parse ISO time string to formatted time in the specified timezone
 * @param {string} isoString - ISO date string (e.g., "1899-12-31T01:30:00.000Z")
 * @param {string} timezone - IANA timezone identifier
 * @param {string} format - '12' for 12-hour or '24' for 24-hour format
 * @returns {string|null} Time in formatted string or null if invalid
 */
export function parseTimeInTimezone(isoString, timezone, format = '12') {
  if (!isoString) return null;

  try {
    const date = new Date(isoString);
    const use12Hour = format === '12';

    // Use Intl.DateTimeFormat to convert to target timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: use12Hour,
    });

    return formatter.format(date);
  } catch (error) {
    console.error('Error parsing time in timezone:', error);
    return null;
  }
}
