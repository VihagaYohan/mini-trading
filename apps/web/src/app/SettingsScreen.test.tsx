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
vi.mock('@/providers/theme', () => ({
  useAppTheme: () => ({ preference: 'system', setPreference }),
}));

afterEach(() => {
  cleanup();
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
