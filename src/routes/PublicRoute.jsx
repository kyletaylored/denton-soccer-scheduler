import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Container, Stack, Group, Title, Text, ActionIcon, Paper, LoadingOverlay, Box, Anchor } from '@mantine/core';
import { IconChevronLeft, IconChevronRight, IconCalendarEvent, IconRefresh } from '@tabler/icons-react';
import { usePublicSchedule } from '../hooks/usePublicSchedule.js';
import { useWeekNavigation } from '../hooks/useWeekNavigation.js';
import ScheduleFilters from '../components/PublicScheduleView/ScheduleFilters.jsx';
import MobileScheduleList from '../components/PublicScheduleView/MobileScheduleList.jsx';
import PublicCalendarGrid from '../components/PublicScheduleView/PublicCalendarGrid.jsx';
import '../styles/public-schedule.css';
import '../styles/colors.css';

/**
 * PublicRoute component
 * Public-facing schedule view with responsive mobile list / desktop calendar layout
 * Features: team/division filters, auto-refresh polling, week navigation
 * Desktop-first: calendar always visible, mobile list on small screens
 */
export default function PublicRoute() {
  // Fetch schedule data with manual refresh (no auto-polling)
  const { schedule, fields, isLoading, error, lastUpdated, refresh } = usePublicSchedule();

  // Week navigation
  const {
    weekDays,
    weekLabel,
    isCurrentWeek,
    goToPreviousWeek,
    goToNextWeek,
    goToToday
  } = useWeekNavigation();

  // Filter state
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [selectedDivision, setSelectedDivision] = useState('all');
  const [selectedDay, setSelectedDay] = useState(null);

  // Initialize selectedDay when weekDays change
  useEffect(() => {
    if (weekDays && weekDays.length > 0) {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];

      // Check if today is in the current week
      const todayInWeek = weekDays.find(day => {
        return day.toISOString().split('T')[0] === todayStr;
      });

      // If today is in current week, select it; otherwise select first day
      setSelectedDay(todayInWeek || weekDays[0]);
    }
  }, [weekDays]);

  // Filter schedule by selected team and division
  const filteredSchedule = schedule.filter(event => {
    if (selectedTeam !== 'all' && event.teamName !== selectedTeam) {
      return false;
    }
    if (selectedDivision !== 'all' && event.division !== selectedDivision) {
      return false;
    }
    return true;
  });

  // Error state
  if (error) {
    return (
      <Container size="md" py="xl">
        <Paper shadow="sm" p="xl" radius="md" withBorder>
          <Stack align="center" gap="md">
            <Title order={2} c="red">Failed to Load Schedule</Title>
            <Text c="dimmed">{error}</Text>
            <ActionIcon
              size="lg"
              variant="filled"
              color="blue"
              onClick={() => window.location.reload()}
            >
              Retry
            </ActionIcon>
          </Stack>
        </Paper>
      </Container>
    );
  }

  // Empty schedule state
  if (schedule.length === 0 && !isLoading) {
    return (
      <Container size="lg" py="xl">
        <Stack gap="lg">
          <Paper shadow="sm" p="xl" radius="md" withBorder>
            <Stack align="center" gap="xs">
              <Title order={1} c="blue">Denton Soccer Schedule</Title>
              <Text size="lg" c="dimmed">Practice schedule for all teams</Text>
            </Stack>
          </Paper>
          <Paper shadow="sm" p="xl" radius="md" withBorder>
            <Text ta="center" size="lg" c="dimmed">No events scheduled yet</Text>
          </Paper>
          <Box ta="center" py="xl">
            <Anchor href="/admin" size="lg" fw={500}>Admin Login</Anchor>
          </Box>
        </Stack>
      </Container>
    );
  }

  return (
    <Box pos="relative" style={{ minHeight: '100vh', background: '#f8f9fa' }}>
      {/* Loading overlay - only visible on initial load */}
      <LoadingOverlay visible={isLoading && !lastUpdated} />

      <Container size="xl" py="lg">
        <Stack gap="md">
          {/* Header */}
          <Paper shadow="sm" p="xl" radius="md" withBorder>
            <Group justify="space-between" align="flex-start">
              <Stack align="center" gap="xs" style={{ flex: 1 }}>
                <Title order={1} c="blue">Denton Soccer Schedule</Title>
                <Text size="lg" c="dimmed">Practice schedule for all teams</Text>
                <Text size="sm" c="dimmed" fs="italic">All times are Central Time (CT)</Text>
              </Stack>
              <ActionIcon
                onClick={refresh}
                loading={isLoading}
                size="lg"
                variant="light"
                color="blue"
                title="Refresh schedule"
              >
                <IconRefresh size={20} />
              </ActionIcon>
            </Group>
          </Paper>

          {/* Filters */}
          <ScheduleFilters
            schedule={schedule}
            selectedTeam={selectedTeam}
            selectedDivision={selectedDivision}
            onTeamChange={setSelectedTeam}
            onDivisionChange={setSelectedDivision}
          />

          {/* Week navigation */}
          <Group justify="center" gap="md">
            <ActionIcon
              size="lg"
              variant="default"
              onClick={goToPreviousWeek}
              aria-label="Previous week"
            >
              <IconChevronLeft size={18} />
            </ActionIcon>
            <Text fw={600} size="md">{weekLabel}</Text>
            {!isCurrentWeek && (
              <ActionIcon
                size="lg"
                variant="filled"
                color="blue"
                onClick={goToToday}
                aria-label="Go to today"
              >
                <IconCalendarEvent size={18} />
              </ActionIcon>
            )}
            <ActionIcon
              size="lg"
              variant="default"
              onClick={goToNextWeek}
              aria-label="Next week"
            >
              <IconChevronRight size={18} />
            </ActionIcon>
          </Group>

          {/* Day selector tabs */}
          {selectedDay && (
            <div className="public-day-tabs">
              {weekDays.map(day => {
                const isActive = day.toISOString().split('T')[0] === selectedDay.toISOString().split('T')[0];
                return (
                  <button
                    key={day.toISOString()}
                    className={`day-tab ${isActive ? 'active' : ''}`}
                    onClick={() => setSelectedDay(day)}
                  >
                    {format(day, 'EEE M/d')}
                  </button>
                );
              })}
            </div>
          )}

          {/* Both views always render; CSS controls visibility based on viewport */}
          <MobileScheduleList
            schedule={filteredSchedule}
            fields={fields}
            currentDay={selectedDay}
            weekDays={weekDays}
          />

          <PublicCalendarGrid
            schedule={filteredSchedule}
            fields={fields}
            currentDay={selectedDay}
          />

          {/* Last updated indicator */}
          {lastUpdated && (
            <Text ta="center" c="dimmed" size="sm">
              Last updated: {format(lastUpdated, 'h:mm a')} · Click refresh button to update
            </Text>
          )}

          {/* Footer */}
          <Box ta="center" py="xl">
            <Anchor href="/admin" size="lg" fw={500}>Admin Login</Anchor>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
