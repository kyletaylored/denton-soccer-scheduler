/**
 * useScheduleState Hook
 *
 * Custom hook wrapping useReducer with memoized action dispatchers.
 * Provides convenient interface for managing schedule state.
 */

import { useCallback } from 'react';
import { scheduleReducer, initialState } from '../reducers/scheduleReducer.js';
import { useHistoryReducer } from './useHistoryReducer.js';

/**
 * Custom hook for schedule state management.
 * Returns state, dispatch, and memoized action functions.
 *
 * @returns {{
 *   state: object,
 *   dispatch: function,
 *   actions: object,
 *   canUndo: boolean,
 *   canRedo: boolean
 * }}
 *
 * @example
 * function App() {
 *   const { state, actions } = useScheduleState();
 *
 *   useEffect(() => {
 *     actions.startLoading();
 *     fetchData()
 *       .then(data => actions.loadData(data.schedule, data.fields, data.requests))
 *       .catch(err => actions.loadError(err.message));
 *   }, []);
 *
 *   return <div>{state.isLoading ? 'Loading...' : `${state.assignments.length} assignments`}</div>;
 * }
 */
export function useScheduleState() {
  const [state, dispatch, history] = useHistoryReducer(
    scheduleReducer,
    initialState,
    { max: 20, useCheckpoints: true }
  );

  // Memoized action functions
  const actions = {
    /**
     * Start loading data
     */
    startLoading: useCallback(() => {
      dispatch({ type: 'LOAD_START' });
    }, [dispatch]),

    /**
     * Load schedule data
     * @param {Array} schedule - Schedule assignments
     * @param {Array} fields - Field resources
     * @param {Array} requests - Practice requests
     */
    loadData: useCallback((schedule, fields, requests) => {
      dispatch({
        type: 'LOAD_DATA',
        payload: { schedule, fields, requests },
      });
    }, [dispatch]),

    /**
     * Set load error
     * @param {string} error - Error message
     */
    loadError: useCallback((error) => {
      dispatch({
        type: 'LOAD_ERROR',
        payload: { error },
      });
    }, [dispatch]),

    /**
     * Assign a request to a field/time slot
     * @param {object} request - Request object
     * @param {string} fieldId - Field ID
     * @param {string} fieldName - Field name
     * @param {string} day - Date string
     * @param {string} startTime - Start time
     * @param {string} endTime - End time
     * @param {number} duration - Duration in minutes
     */
    assignRequest: useCallback((request, fieldId, fieldName, day, startTime, endTime, duration) => {
      dispatch({
        type: 'ASSIGN_REQUEST',
        payload: { request, fieldId, fieldName, day, startTime, endTime, duration },
        historyCheckpoint: true,
      });
    }, [dispatch]),

    /**
     * Unassign a request (move from assignments back to requests)
     * @param {string} assignmentId - Assignment ID
     */
    unassignRequest: useCallback((assignmentId) => {
      dispatch({
        type: 'UNASSIGN_REQUEST',
        payload: { assignmentId },
        historyCheckpoint: true,
      });
    }, [dispatch]),

    /**
     * Update an existing event's properties
     * @param {string} eventId - Assignment ID
     * @param {object} updates - Object with fields to update
     */
    updateEvent: useCallback((eventId, updates) => {
      dispatch({
        type: 'UPDATE_EVENT',
        payload: { eventId, updates },
        historyCheckpoint: true,
      });
    }, [dispatch]),

    /**
     * Delete an event from the schedule
     * @param {string} eventId - Assignment ID to remove
     */
    deleteEvent: useCallback((eventId) => {
      dispatch({
        type: 'DELETE_EVENT',
        payload: { eventId },
        historyCheckpoint: true,
      });
    }, [dispatch]),

    /**
     * Start save operation
     */
    startSave: useCallback(() => {
      dispatch({ type: 'SAVE_START' });
    }, [dispatch]),

    /**
     * Mark save as successful
     */
    saveSuccess: useCallback(() => {
      dispatch({ type: 'SAVE_SUCCESS' });
    }, [dispatch]),

    /**
     * Mark save as failed
     * @param {string} error - Error message
     */
    saveFailure: useCallback((error) => {
      dispatch({
        type: 'SAVE_FAILURE',
        payload: { error },
      });
    }, [dispatch]),

    /**
     * Rollback state to last saved snapshot
     */
    rollback: useCallback(() => {
      dispatch({ type: 'ROLLBACK' });
    }, [dispatch]),

    /**
     * Undo the last action
     */
    undo: useCallback(() => history.undo(), [history]),

    /**
     * Redo the last undone action
     */
    redo: useCallback(() => history.redo(), [history]),
  };

  return {
    state,
    dispatch,
    actions,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
  };
}
