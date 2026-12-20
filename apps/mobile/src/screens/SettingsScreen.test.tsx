import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@sarwa/ui';
import { beforeEach, expect, it, jest } from '@jest/globals';

import { SettingsScreen } from './SettingsScreen';

const mockSetLocale = jest.fn<(locale: string) => Promise<void>>(async () => {});
const mockSync = jest.fn<(locale: string) => boolean>(() => true);
const mockSetPreference = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-application', () => ({
  nativeApplicationVersion: '1.0.0',
  nativeBuildVersion: '7',
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@mini/core/size', () => ({ useSizeClass: () => 'compact' }));
jest.mock('@/providers/direction', () => ({
  syncLayoutDirection: (locale: string) => mockSync(locale),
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
      <SettingsScreen />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  mockSetLocale.mockClear();
  mockSync.mockClear();
  mockSetPreference.mockClear();
  mockPush.mockClear();
});

it('switches to Arabic and flips the layout direction', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByText('العربية'));
  expect(mockSetLocale).toHaveBeenCalledWith('ar');
  await waitFor(() => expect(mockSync).toHaveBeenCalledWith('ar'));
});

it('changes the theme and shows the version', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByText('settings.theme.dark'));
  expect(mockSetPreference).toHaveBeenCalledWith('dark');
  expect(screen.getByText('settings.version 1.0.0 7')).toBeTruthy();
});

it('sends guests to sign in', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByRole('button', { name: /auth.signIn|settings.guestAccount/ }));
  expect(mockPush).toHaveBeenCalledWith('/sign-in');
});
