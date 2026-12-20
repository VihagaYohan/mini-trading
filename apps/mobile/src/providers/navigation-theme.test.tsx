import { darkTheme, lightTheme } from '@sarwa/tokens';
import { render, screen } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { useTheme } from 'expo-router';
import { Text } from 'react-native';

import { NavigationThemeProvider, navigationTheme } from './navigation-theme';

let mockTheme: 'light' | 'dark' = 'dark';
const mockSetBackground = jest.fn<(color: string) => Promise<void>>(() => Promise.resolve());
jest.mock('./theme', () => ({ useAppTheme: () => ({ theme: mockTheme }) }));
jest.mock('expo-system-ui', () => ({
  setBackgroundColorAsync: (color: string) => mockSetBackground(color),
}));
jest.mock('expo-status-bar', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  return { StatusBar: ({ style }: { style: string }) => <MockText>{`status-${style}`}</MockText> };
});

function Probe() {
  const { colors, dark } = useTheme();
  return (
    <Text>{`${dark ? 'dark' : 'light'} ${String(colors.background)} ${String(colors.text)}`}</Text>
  );
}

describe('navigationTheme', () => {
  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ] as const)('paints %s screens with the token canvas and text', (name, tokens) => {
    const theme = navigationTheme(name);
    expect(theme.dark).toBe(name === 'dark');
    expect(theme.colors).toMatchObject({
      background: tokens.color.bgCanvas,
      card: tokens.color.bgSurface,
      text: tokens.color.textPrimary,
      border: tokens.color.borderSubtle,
      primary: tokens.color.brandPrimary,
    });
  });
});

describe('NavigationThemeProvider', () => {
  beforeEach(() => {
    mockSetBackground.mockClear();
  });

  it('gives the navigators, status bar and root view the dark theme', async () => {
    mockTheme = 'dark';
    await render(
      <NavigationThemeProvider>
        <Probe />
      </NavigationThemeProvider>,
    );
    expect(
      screen.getByText(`dark ${darkTheme.color.bgCanvas} ${darkTheme.color.textPrimary}`),
    ).toBeTruthy();
    expect(screen.getByText('status-light')).toBeTruthy();
    expect(mockSetBackground).toHaveBeenCalledWith(darkTheme.color.bgCanvas);
  });

  it('switches back to the light canvas and dark status bar text', async () => {
    mockTheme = 'light';
    await render(
      <NavigationThemeProvider>
        <Probe />
      </NavigationThemeProvider>,
    );
    expect(
      screen.getByText(`light ${lightTheme.color.bgCanvas} ${lightTheme.color.textPrimary}`),
    ).toBeTruthy();
    expect(screen.getByText('status-dark')).toBeTruthy();
    expect(mockSetBackground).toHaveBeenCalledWith(lightTheme.color.bgCanvas);
  });
});
