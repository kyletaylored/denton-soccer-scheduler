/**
 * State Snapshot and Comparison Utilities
 *
 * Provides functions for creating deep copies of state and comparing
 * state to detect unsaved changes.
 */

/**
 * Create a deep copy snapshot of schedule state.
 * Uses structuredClone (native browser API) for deep copying.
 *
 * @param {object} state - Current state object
 * @returns {object} Deep copy of assignments and requests
 */
export function createSnapshot(state) {
  // Use structuredClone for deep copy (native browser API, supported since 2022)
  return structuredClone({
    assignments: state.assignments,
    requests: state.requests,
  });
}

/**
 * Check if current state differs from saved snapshot.
 * Returns true if there are unsaved changes.
 *
 * @param {object} currentState - Current state object
 * @param {object|null} savedSnapshot - Previously saved snapshot
 * @returns {boolean} True if state has unsaved changes
 */
export function isDirty(currentState, savedSnapshot) {
  if (!savedSnapshot) return false;
  return JSON.stringify({
    assignments: currentState.assignments,
    requests: currentState.requests,
  }) !== JSON.stringify(savedSnapshot);
}
