import { useState, useEffect } from 'react';
import { fetchSchedule, fetchFields } from '../services/api.js';

// Polling interval: 30 seconds
const POLLING_INTERVAL = 30000;

/**
 * Custom hook for fetching and auto-refreshing public schedule data
 * Polls the API every 30 seconds to keep the schedule up-to-date
 *
 * @returns {Object} Schedule data and loading state
 * @property {Array} schedule - Array of schedule assignments
 * @property {Array} fields - Array of field objects
 * @property {boolean} isLoading - Loading state
 * @property {string|null} error - Error message if fetch fails
 * @property {Date|null} lastUpdated - Timestamp of last successful data fetch
 */
export function usePublicSchedule() {
  const [schedule, setSchedule] = useState([]);
  const [fields, setFields] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    // Load data function
    async function loadData() {
      try {
        setIsLoading(true);
        setError(null);

        // Fetch schedule and fields in parallel
        const [scheduleResult, fieldsResult] = await Promise.all([
          fetchSchedule(),
          fetchFields()
        ]);

        // Check for API errors (existing API returns {error: string} on failure)
        if (scheduleResult.error) {
          throw new Error(`Failed to fetch schedule: ${scheduleResult.error}`);
        }
        if (fieldsResult.error) {
          throw new Error(`Failed to fetch fields: ${fieldsResult.error}`);
        }

        // Update state on success
        setSchedule(scheduleResult);
        setFields(fieldsResult);
        setLastUpdated(new Date());
      } catch (err) {
        console.error('Failed to load public schedule data:', err);
        setError(err.message || 'Failed to load schedule data');
      } finally {
        setIsLoading(false);
      }
    }

    // Initial fetch
    loadData();

    // Set up polling interval
    const intervalId = setInterval(loadData, POLLING_INTERVAL);

    // Cleanup function - CRITICAL to prevent memory leaks
    return () => {
      clearInterval(intervalId);
    };
  }, []); // Empty deps - only run once on mount

  return {
    schedule,
    fields,
    isLoading,
    error,
    lastUpdated
  };
}
