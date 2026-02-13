/**
 * TimezoneContext
 *
 * Provides timezone configuration for the application.
 * Defaults to the user's browser timezone.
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
 * Wraps the app to provide timezone configuration
 */
export function TimezoneProvider({ children }) {
  const [timezone, setTimezone] = useState(() => {
    // Try to load from localStorage first
    const saved = localStorage.getItem('schedulerTimezone');
    return saved || getBrowserTimezone();
  });

  // Save to localStorage whenever timezone changes
  useEffect(() => {
    localStorage.setItem('schedulerTimezone', timezone);
  }, [timezone]);

  const value = {
    timezone,
    setTimezone,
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
 * @returns {{ timezone: string, setTimezone: function, browserTimezone: string }}
 */
export function useTimezone() {
  const context = useContext(TimezoneContext);
  if (!context) {
    throw new Error('useTimezone must be used within TimezoneProvider');
  }
  return context;
}

/**
 * Parse ISO time string to HH:MM format in the specified timezone
 * @param {string} isoString - ISO date string (e.g., "1899-12-31T01:30:00.000Z")
 * @param {string} timezone - IANA timezone identifier
 * @returns {string|null} Time in HH:MM format or null if invalid
 */
export function parseTimeInTimezone(isoString, timezone) {
  if (!isoString) return null;

  try {
    const date = new Date(isoString);

    // Use Intl.DateTimeFormat to convert to target timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const hour = parts.find(p => p.type === 'hour').value;
    const minute = parts.find(p => p.type === 'minute').value;

    return `${hour}:${minute}`;
  } catch (error) {
    console.error('Error parsing time in timezone:', error);
    return null;
  }
}
