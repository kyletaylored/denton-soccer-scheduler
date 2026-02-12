import { useState, useEffect, useCallback } from 'react';
import { fetchSchedule, fetchFields } from '../services/api.js';

/**
 * Custom hook for fetching public schedule data with manual refresh
 * NO auto-polling - Google Apps Script cannot handle frequent requests
 *
 * @returns {Object} Schedule data, loading state, and refresh function
 * @property {Array} schedule - Array of schedule assignments
 * @property {Array} fields - Array of field objects
 * @property {boolean} isLoading - Loading state
 * @property {string|null} error - Error message if fetch fails
 * @property {Date|null} lastUpdated - Timestamp of last successful data fetch
 * @property {Function} refresh - Manual refresh function
 */
export function usePublicSchedule() {
  const [schedule, setSchedule] = useState([]);
  const [fields, setFields] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Load data function
  const loadData = useCallback(async () => {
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
  }, []);

  // Initial fetch only - NO auto-polling
  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    schedule,
    fields,
    isLoading,
    error,
    lastUpdated,
    refresh: loadData // Expose manual refresh function
  };
}
