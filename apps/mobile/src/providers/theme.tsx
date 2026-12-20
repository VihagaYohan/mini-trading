import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemePreference } from '@sarwa/ui';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { useColorScheme } from 'react-native';

const KEY = 'theme.preference';
const PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system'];

type ThemeContextValue = {
  preference: ThemePreference;
  theme: 'light' | 'dark';
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Light, dark or the device's choice, kept between launches. A UI preference, not server state. */
export function AppThemeProvider({ children }: PropsWithChildren) {
  const scheme = useColorScheme();
  const [preference, setStored] = useState<ThemePreference>('system');

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(KEY).then((value) => {
      const saved = PREFERENCES.find((option) => option === value);
      if (mounted && saved) setStored(saved);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setStored(next);
    void AsyncStorage.setItem(KEY, next);
  }, []);

  const theme = preference === 'system' ? (scheme === 'dark' ? 'dark' : 'light') : preference;
  const value = useMemo(
    () => ({ preference, theme, setPreference }),
    [preference, theme, setPreference],
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useAppTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useAppTheme must be used below AppThemeProvider');
  return theme;
}
