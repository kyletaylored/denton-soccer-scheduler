import { AppShell, Burger, Group, Title, ActionIcon, Text, NavLink, Stack, Box, Avatar, useMantineColorScheme, useComputedColorScheme, Button, Tooltip } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconCalendar,
  IconList,
  IconSettings,
  IconMapPin,
  IconSun,
  IconMoon,
  IconUser,
  IconLogout,
  IconChevronLeft,
  IconChevronRight
} from '@tabler/icons-react';

/**
 * AdminLayout component
 * Full-width app shell with header, collapsible sidebar, and main content area
 * Provides navigation between admin pages and dark mode toggle
 */
export function AdminLayout({ children, currentPage, onNavigate, onLogout }) {
  const [mobileOpened, { toggle: toggleMobile }] = useDisclosure();
  const [desktopOpened, { toggle: toggleDesktop }] = useDisclosure(true);
  const { setColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme('light', { getInitialValueInEffect: true });

  const toggleColorScheme = () => {
    setColorScheme(computedColorScheme === 'dark' ? 'light' : 'dark');
  };

  const navItems = [
    { icon: IconCalendar, label: 'Calendar & Assignments', value: 'calendar', description: 'Main scheduling view' },
    { icon: IconList, label: 'Requests', value: 'requests', description: 'Coach practice requests' },
    { icon: IconMapPin, label: 'Fields', value: 'fields', description: 'Manage practice fields' },
    { icon: IconSettings, label: 'Settings', value: 'settings', description: 'App configuration' },
  ];

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: desktopOpened ? 300 : 60,
        breakpoint: 'sm',
        collapsed: { mobile: !mobileOpened },
      }}
      padding="md"
    >
      {/* Header */}
      <AppShell.Header style={{ backgroundColor: 'var(--mantine-color-blue-9)', borderBottom: 'none' }}>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={mobileOpened} onClick={toggleMobile} hiddenFrom="sm" size="sm" color="white" />
            <Title order={3} c="white">Denton Soccer Scheduler</Title>
          </Group>

          <Group>
            <ActionIcon
              onClick={toggleColorScheme}
              variant="subtle"
              size="lg"
              color="white"
              title={`Switch to ${computedColorScheme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {computedColorScheme === 'dark' ? <IconSun size={20} /> : <IconMoon size={20} />}
            </ActionIcon>
          </Group>
        </Group>
      </AppShell.Header>

      {/* Sidebar */}
      <AppShell.Navbar p={desktopOpened ? "md" : "xs"} onClick={() => !desktopOpened && toggleDesktop()}>
        <AppShell.Section grow>
          <Stack gap="xs">
            {desktopOpened ? (
              <Group justify="space-between" px="sm" pt="sm">
                <Text size="xs" fw={700} c="dimmed" tt="uppercase">
                  Navigation
                </Text>
                <ActionIcon
                  size="sm"
                  variant="subtle"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleDesktop();
                  }}
                  visibleFrom="sm"
                >
                  <IconChevronLeft size={16} />
                </ActionIcon>
              </Group>
            ) : (
              <Group justify="center" pt="sm" visibleFrom="sm">
                <ActionIcon
                  size="sm"
                  variant="subtle"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleDesktop();
                  }}
                >
                  <IconChevronRight size={16} />
                </ActionIcon>
              </Group>
            )}

            {navItems.map((item) => (
              desktopOpened ? (
                <NavLink
                  key={item.value}
                  active={currentPage === item.value}
                  label={item.label}
                  description={item.description}
                  leftSection={<item.icon size={20} stroke={1.5} />}
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate(item.value);
                  }}
                />
              ) : (
                <Tooltip
                  key={item.value}
                  label={item.label}
                  position="right"
                  withArrow
                  visibleFrom="sm"
                >
                  <NavLink
                    active={currentPage === item.value}
                    leftSection={<item.icon size={20} stroke={1.5} />}
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(item.value);
                    }}
                    style={{ justifyContent: 'center' }}
                  />
                </Tooltip>
              )
            ))}
          </Stack>
        </AppShell.Section>

        {/* User profile section at bottom */}
        <AppShell.Section>
          <Stack gap="xs">
            {desktopOpened ? (
              <Box
                p="sm"
                style={(theme) => ({
                  backgroundColor: computedColorScheme === 'dark' ? theme.colors.dark[6] : theme.colors.gray[0],
                  borderRadius: theme.radius.md,
                  marginBlock: "1em",
                })}
              >
                <Group>
                  <Avatar color="blue" radius="xl" size="md">
                    <IconUser size={20} />
                  </Avatar>
                  <Stack gap={0} style={{ flex: 1 }}>
                    <Text size="sm" fw={500}>Admin User</Text>
                    <Text size="xs" c="dimmed">Authenticated</Text>
                  </Stack>
                </Group>
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    onLogout();
                  }}
                  // variant="subtle"
                  color="red"
                  size="sm"
                  fullWidth
                  leftSection={<IconLogout size={16} />}
                  mt="sm"
                >
                  Logout
                </Button>
              </Box>
            ) : (
              <Tooltip label="Admin User" position="right" withArrow visibleFrom="sm">
                <Box
                  p="xs"
                  style={(theme) => ({
                    borderTop: `1px solid ${theme.colors.gray[3]}`,
                    backgroundColor: computedColorScheme === 'dark' ? theme.colors.dark[6] : theme.colors.gray[0],
                    borderRadius: theme.radius.md,
                    display: 'flex',
                    justifyContent: 'center',
                  })}
                >
                  <Avatar color="blue" radius="xl" size="md">
                    <IconUser size={20} />
                  </Avatar>
                </Box>
              </Tooltip>
            )}
          </Stack>
        </AppShell.Section>
      </AppShell.Navbar>

      {/* Main Content */}
      <AppShell.Main style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
        {children}
      </AppShell.Main>
    </AppShell>
  );
}
