/**
 * Schedule State Reducer
 *
 * Centralized state management for schedule assignments, requests, fields,
 * and loading/saving operations. All state transitions flow through well-defined
 * action types.
 */

import { createSnapshot } from '../utils/stateHelpers.js';
import { detectAllConflicts } from '../utils/validationHelpers.js';

/**
 * Initial state for schedule reducer
 */
export const initialState = {
  assignments: [],     // Current schedule assignments from Schedule tab
  requests: [],        // All requests (unfiltered - filtering done in components)
  fields: [],          // Available field resources
  conflicts: [],       // Current validation conflicts (time overlaps, field restrictions)
  lastSaved: null,     // Snapshot of last saved state (for dirty comparison)
  isDirty: false,      // Has unsaved changes flag
  isSaving: false,     // Save operation in progress
  saveError: null,     // Last save error message
  lastSavedAt: null,   // Timestamp of last successful save
  isLoading: false,    // Data fetch in progress
  loadError: null,     // Data fetch error message
};

/**
 * Schedule reducer function
 * Handles all state transitions through action types
 *
 * @param {object} state - Current state
 * @param {object} action - Action with type and optional payload
 * @returns {object} New state
 */
export function scheduleReducer(state, action) {
  switch (action.type) {
    case 'LOAD_START':
      return {
        ...state,
        isLoading: true,
        loadError: null,
      };

    case 'LOAD_DATA': {
      const newState = {
        ...state,
        assignments: action.payload.schedule,
        requests: action.payload.requests,
        fields: action.payload.fields,
        lastSaved: createSnapshot({
          assignments: action.payload.schedule,
          requests: action.payload.requests,
        }),
        isDirty: false,
        isLoading: false,
        loadError: null,
      };
      // Recalculate conflicts after loading data
      newState.conflicts = detectAllConflicts(newState.assignments, newState.fields);
      return newState;
    }

    case 'LOAD_ERROR':
      return {
        ...state,
        loadError: action.payload.error,
        isLoading: false,
      };

    case 'ASSIGN_REQUEST': {
      // Move request from requests[] to assignments[] with field/time data
      const { request, fieldId, fieldName, day, startTime, endTime, duration } = action.payload;

      // Create new assignment object
      const newAssignment = {
        id: `assign-${Date.now()}`,
        requestId: request.id || `req-${Date.now()}`,
        teamName: request.teamName,
        division: request.division,
        fieldId,
        fieldName,
        date: day,
        startTime,
        endTime,
        duration,
        notes: request.notes || '',
        assignedAt: new Date().toISOString(),
      };

      // Remove request from requests array
      const updatedRequests = state.requests.filter(r => r !== request);

      const newState = {
        ...state,
        assignments: [...state.assignments, newAssignment],
        requests: updatedRequests,
        isDirty: true,
      };

      // Recalculate conflicts after assignment
      newState.conflicts = detectAllConflicts(newState.assignments, state.fields);
      return newState;
    }

    case 'UNASSIGN_REQUEST': {
      // Move assignment back to requests[]
      const { assignmentId } = action.payload;
      const assignment = state.assignments.find(a => a.id === assignmentId);

      if (!assignment) {
        return state; // Assignment not found, no change
      }

      // Recreate request object from assignment
      const restoredRequest = {
        id: assignment.requestId,
        teamName: assignment.teamName,
        division: assignment.division,
        notes: assignment.notes,
        status: 'pending',
      };

      // Remove from assignments
      const updatedAssignments = state.assignments.filter(a => a.id !== assignmentId);

      const newState = {
        ...state,
        assignments: updatedAssignments,
        requests: [...state.requests, restoredRequest],
        isDirty: true,
      };

      // Recalculate conflicts after unassignment
      newState.conflicts = detectAllConflicts(newState.assignments, state.fields);
      return newState;
    }

    case 'SAVE_START':
      return {
        ...state,
        isSaving: true,
        saveError: null,
      };

    case 'SAVE_SUCCESS':
      return {
        ...state,
        lastSaved: createSnapshot(state),
        isDirty: false,
        isSaving: false,
        lastSavedAt: new Date().toISOString(),
        saveError: null,
      };

    case 'SAVE_FAILURE':
      return {
        ...state,
        saveError: action.payload.error,
        isSaving: false,
      };

    case 'ROLLBACK':
      if (!state.lastSaved) {
        return state; // No saved state to rollback to
      }

      return {
        ...state,
        assignments: structuredClone(state.lastSaved.assignments),
        requests: structuredClone(state.lastSaved.requests),
        isDirty: false,
        isSaving: false,
        saveError: null,
      };

    case 'UPDATE_EVENT': {
      const { eventId, updates } = action.payload;
      const newState = {
        ...state,
        assignments: state.assignments.map(assignment =>
          assignment.id === eventId
            ? { ...assignment, ...updates }
            : assignment
        ),
        isDirty: true,
      };
      // Recalculate conflicts after update
      newState.conflicts = detectAllConflicts(newState.assignments, state.fields);
      return newState;
    }

    case 'DELETE_EVENT': {
      const { eventId } = action.payload;
      const newState = {
        ...state,
        assignments: state.assignments.filter(a => a.id !== eventId),
        isDirty: true,
      };
      // Recalculate conflicts after deletion
      newState.conflicts = detectAllConflicts(newState.assignments, state.fields);
      return newState;
    }

    case 'VALIDATE_CONFLICTS':
      // Explicit conflict validation (e.g., triggered by external event)
      return {
        ...state,
        conflicts: detectAllConflicts(state.assignments, state.fields),
      };

    default:
      return state;
  }
}
