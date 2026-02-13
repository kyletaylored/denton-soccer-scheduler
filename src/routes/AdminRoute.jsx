import { useState, useEffect, useRef } from 'react';
import { Container, Stack, Paper, PasswordInput, Button, Title, Alert, LoadingOverlay, Box, Text as MantineText } from '@mantine/core';
import { useAuth } from '../hooks/useAuth.js';
import { useScheduleState } from '../hooks/useScheduleState.js';
import { useAutoSave } from '../hooks/useAutoSave.js';
import { useTimezone } from '../contexts/TimezoneContext.jsx';
import { fetchSchedule, fetchFields, fetchRequests } from '../services/api.js';
import { AdminLayout } from '../layouts/AdminLayout.jsx';
import { CalendarPage } from '../pages/admin/CalendarPage.jsx';
import { RequestsPage } from '../pages/admin/RequestsPage.jsx';
import { FieldsPage } from '../pages/admin/FieldsPage.jsx';
import { SettingsPage } from '../pages/admin/SettingsPage.jsx';

/**
 * AdminRoute component
 * Admin dashboard with navigation between Calendar, Requests, Fields, and Settings
 * Uses AppShell layout with sidebar navigation and dark mode support
 */
export default function AdminRoute() {
  // Authentication state
  const { isAuthenticated, isLoading: authLoading, error: authError, login, logout } = useAuth();

  // Timezone and time format state
  const { timezone, timeFormat } = useTimezone();

  // Password input state
  const [password, setPassword] = useState('');

  // Current page state
  const [currentPage, setCurrentPage] = useState('calendar');

  // Schedule state management
  const { state, actions, canUndo, canRedo } = useScheduleState();

  // Auto-save functionality
  const { performSave, hasConflicts } = useAutoSave(state, actions, {
    delay: 5000,
    enabled: isAuthenticated,
  });

  // Track if we've already loaded data to prevent repeated fetches
  const hasLoadedRef = useRef(false);
  const lastTimezoneRef = useRef(timezone);
  const lastTimeFormatRef = useRef(timeFormat);

  useEffect(() => {
    // Re-fetch if timezone or time format changes
    if (isAuthenticated && (lastTimezoneRef.current !== timezone || lastTimeFormatRef.current !== timeFormat)) {
      hasLoadedRef.current = false;
      lastTimezoneRef.current = timezone;
      lastTimeFormatRef.current = timeFormat;
    }

    // Only fetch once per authentication session or settings change
    if (isAuthenticated && !hasLoadedRef.current) {
      hasLoadedRef.current = true;
      actions.startLoading();

      Promise.all([
        fetchSchedule(),
        fetchFields(),
        fetchRequests(timezone, timeFormat)
      ])
        .then(([schedule, fields, requests]) => {
          if (schedule.error) throw new Error(`Schedule: ${schedule.error}`);
          if (fields.error) throw new Error(`Fields: ${fields.error}`);
          if (requests.error) throw new Error(`Requests: ${requests.error}`);

          actions.loadData(schedule, fields, requests);
        })
        .catch((err) => {
          actions.loadError(err.message);
          console.error('Data fetch error:', err);
        });
    }
  }, [isAuthenticated, timezone, timeFormat, actions]);

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Ctrl+Z or Cmd+Z for undo
      if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
        if (canUndo) {
          event.preventDefault();
          actions.undo();
        }
      }
      // Ctrl+Y or Cmd+Shift+Z for redo
      if ((event.ctrlKey || event.metaKey) && (event.key === 'y' || (event.shiftKey && event.key === 'z'))) {
        if (canRedo) {
          event.preventDefault();
          actions.redo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, actions]);

  // Handle login form submission
  const handleLogin = (e) => {
    e.preventDefault();
    login(password);
  };

  // Handle logout
  const handleLogout = () => {
    hasLoadedRef.current = false; // Reset for next login
    logout();
    setCurrentPage('calendar'); // Reset to calendar page
  };

  // Render login form when not authenticated
  if (!isAuthenticated) {
    return (
      <Container size="xs" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
        <Paper shadow="md" p="xl" radius="md" withBorder style={{ width: '100%' }}>
          <Stack>
            <Title order={2} ta="center">⚽ Denton Soccer Scheduler</Title>
            <Title order={3} ta="center" c="dimmed">Admin Login</Title>

            <form onSubmit={handleLogin}>
              <Stack>
                <PasswordInput
                  label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={authLoading}
                  autoFocus
                  size="md"
                />

                {authError && <Alert color="red">{authError}</Alert>}

                <Button type="submit" size="md" loading={authLoading}>
                  Login
                </Button>
              </Stack>
            </form>
          </Stack>
        </Paper>
      </Container>
    );
  }

  // Show loading screen while initial data loads
  if (isAuthenticated && state.isLoading && !state.loadError) {
    return (
      <Container size="xs" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
        <Paper shadow="md" p="xl" radius="md" withBorder style={{ width: '100%' }}>
          <Stack align="center" gap="lg">
            <Title order={3}>Loading Scheduler Data...</Title>
            <LoadingOverlay
              visible={true}
              zIndex={1}
              overlayProps={{ radius: 'sm', blur: 0, bg: 'transparent' }}
              loaderProps={{ color: 'blue', type: 'bars', size: 'lg' }}
            />
            <MantineText c="dimmed" size="sm" ta="center" mt={60}>
              Fetching schedule, fields, and requests from Google Sheets
            </MantineText>
          </Stack>
        </Paper>
      </Container>
    );
  }

  // Render authenticated admin view with layout
  return (
    <AdminLayout
      currentPage={currentPage}
      onNavigate={setCurrentPage}
      onLogout={handleLogout}
    >
      <Box pos="relative" style={{ minHeight: 400 }}>
        {/* Loading overlay for subsequent operations */}
        <LoadingOverlay
          visible={state.isLoading}
          zIndex={1000}
          overlayProps={{ radius: 'sm', blur: 2 }}
          loaderProps={{ color: 'blue', type: 'bars' }}
        />

        {/* Main content */}
        {!state.isLoading && !state.loadError && (
          <>
            {currentPage === 'calendar' && (
              <CalendarPage
                state={state}
                actions={actions}
                hasConflicts={hasConflicts}
                performSave={performSave}
                canUndo={canUndo}
                canRedo={canRedo}
              />
            )}
            {currentPage === 'requests' && (
              <RequestsPage requests={state.requests} />
            )}
            {currentPage === 'fields' && (
              <FieldsPage fields={state.fields} />
            )}
            {currentPage === 'settings' && (
              <SettingsPage />
            )}
          </>
        )}

        {state.loadError && (
          <Alert color="red" title="Error loading data">
            {state.loadError}
          </Alert>
        )}
      </Box>
    </AdminLayout>
  );
}
