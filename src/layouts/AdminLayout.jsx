import { AppShell, Burger, Group, Title, ActionIcon, Text, NavLink, Stack, Box, Avatar, useMantineColorScheme, useComputedColorScheme, Button } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconCalendar,
  IconList,
  IconSettings,
  IconMapPin,
  IconSun,
  IconMoon,
  IconUser,
  IconLogout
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
        width: 300,
        breakpoint: 'sm',
        collapsed: { mobile: !mobileOpened, desktop: !desktopOpened },
      }}
      padding="md"
    >
      {/* Header */}
      <AppShell.Header style={{ backgroundColor: 'var(--mantine-color-blue-9)', borderBottom: 'none' }}>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={mobileOpened} onClick={toggleMobile} hiddenFrom="sm" size="sm" color="white" />
            <Burger opened={desktopOpened} onClick={toggleDesktop} visibleFrom="sm" size="sm" color="white" />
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
      <AppShell.Navbar p="md">
        <AppShell.Section grow>
          <Stack gap="xs">
            <Text size="xs" fw={700} c="dimmed" tt="uppercase" px="sm" pt="sm">
              Navigation
            </Text>
            {navItems.map((item) => (
              <NavLink
                key={item.value}
                active={currentPage === item.value}
                label={item.label}
                description={item.description}
                leftSection={<item.icon size={20} stroke={1.5} />}
                onClick={() => onNavigate(item.value)}
              />
            ))}
          </Stack>
        </AppShell.Section>

        {/* User profile section at bottom */}
        <AppShell.Section>
          <Stack gap="xs">
            <Box
              p="sm"
              style={(theme) => ({
                borderTop: `1px solid ${theme.colors.gray[3]}`,
                backgroundColor: computedColorScheme === 'dark' ? theme.colors.dark[6] : theme.colors.gray[0],
                borderRadius: theme.radius.md,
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
                onClick={onLogout}
                variant="subtle"
                color="red"
                size="sm"
                fullWidth
                leftSection={<IconLogout size={16} />}
                mt="xs"
              >
                Logout
              </Button>
            </Box>
          </Stack>
        </AppShell.Section>
      </AppShell.Navbar>

      {/* Main Content */}
      <AppShell.Main>
        {children}
      </AppShell.Main>
    </AppShell>
  );
}
