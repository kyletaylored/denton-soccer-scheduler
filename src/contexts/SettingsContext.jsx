/**
 * SettingsContext
 *
 * Provides application-wide settings configuration.
 * Settings are persisted in localStorage.
 */

import { createContext, useContext, useState, useEffect } from 'react';

const SettingsContext = createContext();

/**
 * SettingsProvider component
 * Wraps the app to provide settings configuration
 */
export function SettingsProvider({ children }) {
  const [timeIncrement, setTimeIncrement] = useState(() => {
    const saved = localStorage.getItem('schedulerTimeIncrement');
    return saved || '30'; // Default to 30-minute increments
  });

  const [autoSaveEnabled, setAutoSaveEnabled] = useState(() => {
    const saved = localStorage.getItem('schedulerAutoSave');
    return saved === null ? true : saved === 'true';
  });

  const [conflictWarningsEnabled, setConflictWarningsEnabled] = useState(() => {
    const saved = localStorage.getItem('schedulerConflictWarnings');
    return saved === null ? true : saved === 'true';
  });

  // Save to localStorage whenever settings change
  useEffect(() => {
    localStorage.setItem('schedulerTimeIncrement', timeIncrement);
  }, [timeIncrement]);

  useEffect(() => {
    localStorage.setItem('schedulerAutoSave', autoSaveEnabled.toString());
  }, [autoSaveEnabled]);

  useEffect(() => {
    localStorage.setItem('schedulerConflictWarnings', conflictWarningsEnabled.toString());
  }, [conflictWarningsEnabled]);

  const value = {
    timeIncrement: parseInt(timeIncrement, 10),
    setTimeIncrement,
    autoSaveEnabled,
    setAutoSaveEnabled,
    conflictWarningsEnabled,
    setConflictWarningsEnabled,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

/**
 * Hook to access settings context
 * @returns {{ timeIncrement: number, setTimeIncrement: function, autoSaveEnabled: boolean, setAutoSaveEnabled: function, conflictWarningsEnabled: boolean, setConflictWarningsEnabled: function }}
 */
export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return context;
}
