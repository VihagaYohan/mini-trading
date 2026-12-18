import type { ThemePreference } from '@sarwa/ui';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

type ThemeContextValue = {
  preference: ThemePreference;
  theme: 'light' | 'dark';
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function systemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function AppThemeProvider({ children }: PropsWithChildren) {
  const [preference, setPreference] = useState<ThemePreference>(
    () => (localStorage.getItem('theme.preference') as ThemePreference | null) ?? 'system',
  );
  const [system, setSystem] = useState<'light' | 'dark'>(() => systemTheme());
  const theme = preference === 'system' ? system : preference;

  useEffect(() => {
    localStorage.setItem('theme.preference', preference);
  }, [preference]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const change = () => setSystem(media.matches ? 'dark' : 'light');
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  const value = useMemo(() => ({ preference, theme, setPreference }), [preference, theme]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useAppTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useAppTheme must be used below AppThemeProvider');
  return theme;
}
