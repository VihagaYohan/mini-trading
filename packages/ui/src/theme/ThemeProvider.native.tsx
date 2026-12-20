import { darkTheme, lightTheme, type Theme } from '@sarwa/tokens';
import { createContext, useContext, useMemo } from 'react';
import type { Language, ThemeName, ThemeProviderProps } from './ThemeProvider.types';

interface ThemeValue {
  theme: Theme;
  /** Which of the two themes, for native props that take a scheme, such as the iOS keyboard. */
  scheme: ThemeName;
  language: Language;
}

const ThemeContext = createContext<ThemeValue>({
  theme: lightTheme,
  scheme: 'light',
  language: 'en',
});

/** The direction of the layout comes from React Native's I18nManager, which the app sets. */
export function ThemeProvider({ theme, language, children }: ThemeProviderProps) {
  const value = useMemo(
    () => ({ theme: theme === 'dark' ? darkTheme : lightTheme, scheme: theme, language }),
    [theme, language],
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

/** Internal: components of this package read the theme with it. */
export const useTheme = () => useContext(ThemeContext);
