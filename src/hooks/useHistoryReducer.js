/**
 * useHistoryReducer Hook
 *
 * Custom hook that wraps useReducer with undo/redo history tracking.
 * Only actions with `historyCheckpoint: true` create history entries.
 *
 * Compatible with React 19 (built as alternative to react-use-history-reducer).
 */

import { useReducer, useCallback, useRef } from 'react';

/**
 * Wraps a reducer with history tracking for undo/redo functionality
 *
 * @param {function} reducer - The reducer function to wrap
 * @param {*} initialState - Initial state for the reducer
 * @param {object} options - Configuration options
 * @param {number} options.max - Maximum number of history entries (default: 20)
 * @param {boolean} options.useCheckpoints - Only track actions with historyCheckpoint: true
 * @returns {[state, dispatch, history]} Tuple of state, dispatch, and history object
 */
export function useHistoryReducer(reducer, initialState, options = {}) {
  const { max = 20, useCheckpoints = false } = options;

  // History stacks
  const pastRef = useRef([]);
  const futureRef = useRef([]);

  // Wrapper reducer that intercepts actions and manages history
  const historyReducer = useCallback((state, action) => {
    // Handle undo action
    if (action.type === '@@HISTORY/UNDO') {
      const past = pastRef.current;
      if (past.length === 0) return state;

      const previous = past[past.length - 1];
      const newPast = past.slice(0, past.length - 1);

      pastRef.current = newPast;
      futureRef.current = [state, ...futureRef.current];

      return previous;
    }

    // Handle redo action
    if (action.type === '@@HISTORY/REDO') {
      const future = futureRef.current;
      if (future.length === 0) return state;

      const next = future[0];
      const newFuture = future.slice(1);

      futureRef.current = newFuture;
      pastRef.current = [...pastRef.current, state];

      return next;
    }

    // Apply the original reducer
    const newState = reducer(state, action);

    // Check if we should create a history checkpoint
    const shouldCheckpoint = useCheckpoints ? action.historyCheckpoint === true : true;

    if (shouldCheckpoint && newState !== state) {
      // Add current state to history
      pastRef.current = [...pastRef.current, state].slice(-max);
      // Clear future (any new action clears the redo stack)
      futureRef.current = [];
    }

    return newState;
  }, [reducer, max, useCheckpoints]);

  const [state, dispatch] = useReducer(historyReducer, initialState);

  // History control functions
  const undo = useCallback(() => {
    dispatch({ type: '@@HISTORY/UNDO' });
  }, []);

  const redo = useCallback(() => {
    dispatch({ type: '@@HISTORY/REDO' });
  }, []);

  const canUndo = pastRef.current.length > 0;
  const canRedo = futureRef.current.length > 0;

  const history = {
    undo,
    redo,
    canUndo,
    canRedo,
  };

  return [state, dispatch, history];
}
