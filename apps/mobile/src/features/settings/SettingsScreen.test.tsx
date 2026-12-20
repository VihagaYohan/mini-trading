import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ThemeProvider, ToastProvider } from '@sarwa/ui';
import { beforeEach, expect, it, jest } from '@jest/globals';

import { SettingsScreen } from './SettingsScreen';

const mockSetLocale = jest.fn<(locale: string) => Promise<void>>(async () => {});
const mockSync = jest.fn<(locale: string) => boolean>(() => true);
const mockSetPreference = jest.fn();
const mockPush = jest.fn();
const mockSignOut = jest.fn(async () => {});
const USER = {
  id: '00000000-0000-4000-8000-000000000002',
  email: 'demo@example.com',
  name: 'Demo Reviewer',
  pictureUrl: null,
  role: 'user' as const,
};
let mockUser: typeof USER | null = null;

jest.mock('expo-application', () => ({
  nativeApplicationVersion: '1.0.0',
  nativeBuildVersion: '7',
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@mini/core/size', () => ({ useSizeClass: () => 'compact' }));
jest.mock('@/providers/direction', () => ({
  syncLayoutDirection: (locale: string) => mockSync(locale),
}));
jest.mock('@/providers/session', () => ({
  useAuth: () => ({ signOut: mockSignOut }),
  useSession: () =>
    mockUser ? { status: 'signed_in', user: mockUser } : { status: 'guest', user: null },
}));
jest.mock('@/providers/theme', () => ({
  useAppTheme: () => ({ preference: 'system', theme: 'light', setPreference: mockSetPreference }),
}));
jest.mock('@/providers/i18n', () => ({
  useAppI18n: () => ({
    locale: 'en',
    setLocale: mockSetLocale,
    t: (key: string, values?: Record<string, string>) =>
      values ? `${key} ${Object.values(values).join(' ')}` : key,
  }),
}));

function renderScreen() {
  return render(
    <ThemeProvider theme="light" language="en">
      <ToastProvider closeLabel="common.close">
        <SettingsScreen />
      </ToastProvider>
    </ThemeProvider>,
  );
}

beforeEach(() => {
  mockSetLocale.mockClear();
  mockSync.mockClear();
  mockSetPreference.mockClear();
  mockPush.mockClear();
  mockSignOut.mockClear();
  mockUser = null;
});

it('switches to Arabic from the language sheet and flips the layout direction', async () => {
  await renderScreen();
  expect(screen.getByLabelText('settings.choose settings.language English')).toBeTruthy();
  await fireEvent.press(screen.getByText('English'));
  await fireEvent.press(screen.getByText('العربية'));
  expect(mockSetLocale).toHaveBeenCalledWith('ar');
  await waitFor(() => expect(mockSync).toHaveBeenCalledWith('ar'));
});

it('changes the theme from its sheet and shows the version', async () => {
  await renderScreen();
  await fireEvent.press(
    screen.getByLabelText('settings.choose settings.theme.label settings.theme.system'),
  );
  await fireEvent.press(screen.getByText('settings.theme.dark'));
  expect(mockSetPreference).toHaveBeenCalledWith('dark');
  expect(screen.getByText('settings.appVersion 1.0.0 7')).toBeTruthy();
});

it('opens the legal pages from the CMS', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByText('settings.privacy'));
  expect(mockPush).toHaveBeenCalledWith('/page/privacy-policy');
});
it('sends guests to sign in', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByRole('button', { name: /auth.signIn|settings.guestAccount/ }));
  expect(mockPush).toHaveBeenCalledWith('/sign-in');
});

it('shows the signed-in account and signs out after the confirmation', async () => {
  mockUser = USER;
  await renderScreen();
  expect(screen.getByText('Demo Reviewer')).toBeTruthy();
  expect(screen.getByText('demo@example.com')).toBeTruthy();
  expect(screen.queryByText('settings.guestAccount')).toBeNull();

  await fireEvent.press(screen.getByText('auth.signOut'));
  expect(screen.getByText('auth.signOutDeviceBody')).toBeTruthy();
  expect(mockSignOut).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId('settings-sign-out-confirm'));
  expect(mockSignOut).toHaveBeenCalledTimes(1);
  expect(await screen.findByText('auth.signedOut')).toBeTruthy();
});
