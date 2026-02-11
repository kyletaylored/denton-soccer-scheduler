import { useEffect, useRef, useCallback } from 'react';
import { useDebounce } from './useDebounce.js';
import { saveSchedule } from '../services/api.js';

/**
 * Auto-save hook with debounced dirty tracking and automatic rollback on failure.
 *
 * Triggers save after specified delay of inactivity. On save failure, automatically
 * rolls back UI to last saved state to prevent data loss.
 *
 * @param {object} state - Schedule state from useScheduleState (assignments, isDirty, isSaving, conflicts)
 * @param {object} actions - Action dispatchers from useScheduleState (startSave, saveSuccess, saveFailure, rollback)
 * @param {object} options - Configuration options
 * @param {number} options.delay - Debounce delay in ms (default 5000)
 * @param {boolean} options.enabled - Whether auto-save is active (default true)
 * @returns {{performSave: function, hasConflicts: boolean}} Object with manual save trigger function and conflict status
 *
 * @example
 * const { performSave, hasConflicts } = useAutoSave(state, actions, {
 *   delay: 5000,
 *   enabled: isAuthenticated,
 * });
 */
export function useAutoSave(state, actions, { delay = 5000, enabled = true } = {}) {
  // Track whether component has mounted to skip initial save
  const hasMountedRef = useRef(false);

  // Debounce the isDirty flag (not the entire state object to avoid infinite loops)
  const debouncedIsDirty = useDebounce(state.isDirty, delay);

  // Check if conflicts exist
  const hasConflicts = state.conflicts && state.conflicts.length > 0;

  /**
   * Perform save operation with error handling and rollback.
   * Guards against concurrent saves, disabled state, and conflicts.
   */
  const performSave = useCallback(async () => {
    // Guard clauses
    if (!enabled || !state.isDirty || state.isSaving || hasConflicts) {
      return;
    }

    try {
      // Start save operation
      actions.startSave();

      // Call API to save assignments
      const result = await saveSchedule(state.assignments);

      if (result.success) {
        // Save succeeded
        actions.saveSuccess();
      } else {
        // Save failed - set error message then rollback
        actions.saveFailure(result.message || 'Unknown error');
        actions.rollback();
      }
    } catch (error) {
      // Exception occurred - set error message then rollback
      actions.saveFailure(error.message);
      actions.rollback();
    }
  }, [enabled, state.isDirty, state.isSaving, state.assignments, actions, hasConflicts]);

  // Trigger save when debounced dirty flag becomes true
  useEffect(() => {
    // Skip save on initial mount
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    // Trigger save if dirty and not already saving and no conflicts
    if (debouncedIsDirty && state.isDirty && !state.isSaving && !hasConflicts) {
      performSave();
    }
  }, [debouncedIsDirty, state.isDirty, state.isSaving, hasConflicts, performSave]);

  return { performSave, hasConflicts };
}
