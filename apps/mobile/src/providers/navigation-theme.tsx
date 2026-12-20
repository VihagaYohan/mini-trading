import { darkTheme, lightTheme } from '@sarwa/tokens';
import { DarkTheme, DefaultTheme, ThemeProvider, type Theme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo, type PropsWithChildren } from 'react';

import { useAppTheme } from './theme';

/**
 * React Navigation paints every screen with its own theme, light grey by default. Screens leave
 * their background to it, so it must come from our tokens or dark mode keeps a light canvas.
 */
export function navigationTheme(name: 'light' | 'dark'): Theme {
  const base = name === 'dark' ? DarkTheme : DefaultTheme;
  const { color } = name === 'dark' ? darkTheme : lightTheme;
  return {
    ...base,
    dark: name === 'dark',
    colors: {
      ...base.colors,
      primary: color.brandPrimary,
      background: color.bgCanvas,
      card: color.bgSurface,
      text: color.textPrimary,
      border: color.borderSubtle,
      notification: color.statusDanger,
    },
  };
}

/** The app's light or dark choice for the navigators, the status bar and the native root view. */
export function NavigationThemeProvider({ children }: PropsWithChildren) {
  const { theme } = useAppTheme();
  const value = useMemo(() => navigationTheme(theme), [theme]);

  useEffect(() => {
    // The window behind the screens, seen during transitions and when the keyboard opens.
    SystemUI.setBackgroundColorAsync(value.colors.background).catch(() => {});
  }, [value]);

  return (
    <ThemeProvider value={value}>
      {/* Follows the app's choice, not the device's, so it stays readable on either canvas. */}
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      {children}
    </ThemeProvider>
  );
}
