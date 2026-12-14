import { AppShell, Burger, Drawer, Group, Menu, Stack, Text, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { NavLink as RouterNavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { colors } from '../theme';

const STUDENT_NAV_LINKS = [
  { to: '/', label: 'Tổng quan', end: true },
  { to: '/registration', label: 'Đăng ký tín chỉ', end: false },
  { to: '/courses', label: 'Học phần', end: false },
  { to: '/schedule', label: 'Lịch học & thi', end: false },
];

const ADMIN_NAV_LINKS = [{ to: '/admin', label: 'Tổng quan', end: true }];

const ADMIN_SIDEBAR_LINKS = [
  { to: '/admin/courses', label: 'Quản lý học phần' },
  { to: '/admin/sections', label: 'Quản lý lớp học phần' },
  { to: '/admin/reports', label: 'Báo cáo đăng ký' },
];

const PROFILE_LINK = { to: '/profile', label: 'Hồ sơ cá nhân', end: false };

function initialsOf(name: string): string {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const [mobileNavOpened, { open: openMobileNav, close: closeMobileNav }] = useDisclosure(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = user?.role === 'Admin';
  const topNavLinks = isAdmin ? ADMIN_NAV_LINKS : STUDENT_NAV_LINKS;
  const mobileNavLinks: { to: string; label: string; end?: boolean }[] =
    isAdmin ? [...ADMIN_NAV_LINKS, ...ADMIN_SIDEBAR_LINKS] : [...STUDENT_NAV_LINKS, PROFILE_LINK];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={isAdmin ? { width: 220, breakpoint: 'sm' } : undefined}
      padding="md"
      styles={{ main: { background: colors.bg } }}
    >
      <AppShell.Header style={{ background: colors.brand, color: '#fff', border: 'none' }}>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Burger
            opened={mobileNavOpened}
            onClick={openMobileNav}
            aria-label="Mở điều hướng"
            color="#fff"
            hiddenFrom="sm"
            size="sm"
          />
          <Group gap={10} wrap="nowrap" mr={8}>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 6,
                background: colors.gold,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: colors.brand,
                fontWeight: 700,
                fontSize: 13,
                flex: 'none',
              }}
            >
              C
            </div>
            <Text ff="'Be Vietnam Pro', system-ui, sans-serif" fz={20}>
              Đăng ký học phần
            </Text>
          </Group>

          <Group gap={4} style={{ flex: 1 }} visibleFrom="sm">
            {topNavLinks.map((link) => (
              <RouterNavLink
                key={link.to}
                to={link.to}
                end={link.end}
                style={({ isActive }) => ({
                  textDecoration: 'none',
                  background: isActive ? 'rgba(255,255,255,.16)' : 'transparent',
                  color: isActive ? '#fff' : 'rgba(255,255,255,.72)',
                  fontSize: 13.5,
                  fontWeight: isActive ? 600 : 500,
                  padding: '8px 13px',
                  borderRadius: 7,
                  whiteSpace: 'nowrap',
                })}
              >
                {link.label}
              </RouterNavLink>
            ))}
          </Group>

          <Menu shadow="md" width={180} position="bottom-end">
            <Menu.Target>
              <UnstyledButton>
                <Group gap="xs" wrap="nowrap">
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 999,
                      background: colors.gold,
                      color: colors.brand,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      flex: 'none',
                    }}
                  >
                    {user ? initialsOf(user.name) : ''}
                  </div>
                </Group>
              </UnstyledButton>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Label>{user?.name}</Menu.Label>
              <Menu.Label c="dimmed" mt={-8}>
                {user?.email}
              </Menu.Label>
              {!isAdmin && (
                <Menu.Item component={RouterNavLink} to="/profile" onClick={closeMobileNav}>
                  Hồ sơ cá nhân
                </Menu.Item>
              )}
              <Menu.Item onClick={handleLogout}>Đăng xuất</Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </AppShell.Header>

      <Drawer opened={mobileNavOpened} onClose={closeMobileNav} title="Điều hướng" size="xs" hiddenFrom="sm">
        <Stack gap={4}>
          {mobileNavLinks.map((link) => (
            <RouterNavLink
              key={link.to}
              to={link.to}
              end={link.end ?? false}
              onClick={closeMobileNav}
              style={({ isActive }) => ({
                display: 'block',
                background: isActive ? colors.brandSoft : 'transparent',
                color: isActive ? colors.brand : colors.textSecondary,
                borderRadius: 8,
                padding: '11px 12px',
                fontSize: 14,
                fontWeight: isActive ? 600 : 500,
                textDecoration: 'none',
              })}
            >
              {link.label}
            </RouterNavLink>
          ))}
          <UnstyledButton
            onClick={() => { closeMobileNav(); handleLogout(); }}
            style={{ padding: '11px 12px', color: '#B42318', fontSize: 14, textAlign: 'left' }}
          >
            Đăng xuất
          </UnstyledButton>
        </Stack>
      </Drawer>

      {isAdmin && (
        <AppShell.Navbar p="md" style={{ borderColor: colors.cardBorder }}>
          <Text fz={11} fw={600} tt="uppercase" c={colors.placeholder} px={12} pb={10} style={{ letterSpacing: '.08em' }}>
            Quản trị
          </Text>
          <Stack gap={2}>
            {ADMIN_SIDEBAR_LINKS.map((link) => {
              const active = location.pathname.startsWith(link.to);
              return (
                <UnstyledButton
                  key={link.to}
                  component={RouterNavLink}
                  to={link.to}
                  style={{
                    display: 'block',
                    background: active ? colors.brandSoft : 'transparent',
                    color: active ? colors.brand : colors.textSecondary,
                    borderRadius: 8,
                    padding: '9px 12px',
                    fontSize: 13.5,
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {link.label}
                </UnstyledButton>
              );
            })}
          </Stack>
        </AppShell.Navbar>
      )}

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
