/**
 * Authentication Hook with localStorage Persistence
 *
 * Manages admin authentication state for the scheduler application.
 * Persists authentication across page refreshes using localStorage.
 */

import { useState, useEffect } from 'react';
import { authenticateAdmin } from '../services/api.js';

/**
 * Custom hook for authentication state management.
 *
 * @returns {{
 *   isAuthenticated: boolean,
 *   isLoading: boolean,
 *   error: string | null,
 *   login: (password: string) => Promise<void>,
 *   logout: () => void
 * }}
 *
 * @example
 * function LoginForm() {
 *   const { isAuthenticated, isLoading, login, logout, error } = useAuth();
 *
 *   if (isAuthenticated) {
 *     return <button onClick={logout}>Logout</button>;
 *   }
 *
 *   return (
 *     <div>
 *       {error && <p className="error">{error}</p>}
 *       <input type="password" id="password" />
 *       <button onClick={() => login(document.getElementById('password').value)}>
 *         {isLoading ? 'Logging in...' : 'Login'}
 *       </button>
 *     </div>
 *   );
 * }
 */
export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check localStorage for existing auth token on mount
  useEffect(() => {
    const checkAuth = () => {
      const authToken = localStorage.getItem('schedulerAuthToken');
      const passwordHash = localStorage.getItem('schedulerPasswordHash');

      // Only consider authenticated if both token and hash exist
      if (authToken === 'true' && passwordHash) {
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
    };

    checkAuth();
  }, []);

  /**
   * Attempt to log in with the provided password.
   *
   * @param {string} password - Plain text password
   * @returns {Promise<void>}
   */
  const login = async (password) => {
    // Validate input
    if (!password || typeof password !== 'string') {
      setError('Password is required');
      return;
    }

    if (password.trim().length === 0) {
      setError('Password cannot be empty');
      return;
    }

    // Clear previous error
    setError(null);
    setIsLoading(true);

    try {
      // Call API to authenticate
      const result = await authenticateAdmin(password);

      if (result.authenticated) {
        setIsAuthenticated(true);
        setError(null);
      } else {
        setIsAuthenticated(false);
        setError(result.message || 'Authentication failed. Please check your password.');
      }
    } catch (err) {
      setIsAuthenticated(false);
      setError(`Login error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Log out the current user.
   * Clears authentication state and localStorage.
   */
  const logout = () => {
    // Clear localStorage
    localStorage.removeItem('schedulerAuthToken');
    localStorage.removeItem('schedulerPasswordHash');

    // Reset state
    setIsAuthenticated(false);
    setError(null);
  };

  return {
    isAuthenticated,
    isLoading,
    error,
    login,
    logout,
  };
}
