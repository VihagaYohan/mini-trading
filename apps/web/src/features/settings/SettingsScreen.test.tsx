import { ThemeProvider } from '@sarwa/ui';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { SettingsScreen } from './SettingsScreen';

const setLocale = vi.fn();
const setPreference = vi.fn();

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@/providers/i18n', () => ({
  useAppI18n: () => ({
    locale: 'en',
    setLocale,
    t: (key: string, values?: Record<string, string>) =>
      values ? `${key} ${Object.values(values).join(' ')}` : key,
  }),
}));
const auth = vi.hoisted(() => ({
  state: { status: 'guest', user: null } as {
    status: string;
    user: null | { id: string; name: string; email: string; pictureUrl: null; role: 'user' };
  },
  signOut: vi.fn(async () => undefined),
}));
vi.mock('@/providers/auth', () => ({
  useAuth: () => auth,
  useAuthState: () => auth.state,
}));
vi.mock('@/features/auth', () => ({
  SignInDialog: ({ open }: { open: boolean }) =>
    open ? <div data-testid="sign-in-dialog" /> : null,
}));
vi.mock('@/providers/theme', () => ({
  useAppTheme: () => ({ preference: 'system', setPreference }),
}));

afterEach(() => {
  cleanup();
  auth.state = { status: 'guest', user: null };
  auth.signOut.mockClear();
  setLocale.mockClear();
  setPreference.mockClear();
});

function renderScreen() {
  render(
    <ThemeProvider theme="light" language="en">
      <SettingsScreen />
    </ThemeProvider>,
  );
}

it('shows each preference with its value, and changes the language from its sheet', () => {
  renderScreen();
  fireEvent.click(within(screen.getByTestId('settings-language')).getByRole('button'));
  fireEvent.click(within(screen.getByTestId('settings-language-ar')).getByRole('button'));
  expect(setLocale).toHaveBeenCalledWith('ar');
  expect(screen.getByTestId('settings-theme').textContent).toContain('settings.theme.system');
});

it('opens the legal pages from the CMS', () => {
  renderScreen();
  expect(
    within(screen.getByTestId('settings-privacy-policy')).getByRole('link').getAttribute('href'),
  ).toBe('/page/privacy-policy');
});

it('opens the sign-in dialog for a guest', () => {
  renderScreen();
  expect(screen.queryByTestId('sign-in-dialog')).toBeNull();
  fireEvent.click(screen.getByTestId('settings-sign-in'));
  expect(screen.getByTestId('sign-in-dialog')).toBeTruthy();
});

it('shows the signed-in person and signs out after confirming', () => {
  auth.state = {
    status: 'signed_in',
    user: {
      id: '00000000-0000-4000-8000-000000000002',
      name: 'Demo Reviewer',
      email: 'demo@example.com',
      pictureUrl: null,
      role: 'user',
    },
  };
  renderScreen();
  expect(screen.getByTestId('settings-account-menu').textContent).toContain('demo@example.com');
  fireEvent.click(screen.getByTestId('settings-sign-out'));
  expect(auth.signOut).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId('settings-sign-out-confirm'));
  expect(auth.signOut).toHaveBeenCalledOnce();
});
