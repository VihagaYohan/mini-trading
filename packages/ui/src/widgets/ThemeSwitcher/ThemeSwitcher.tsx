import { useMemo } from 'react';
import { SegmentedControl } from '../../primitives/SegmentedControl';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface ThemeSwitcherProps {
  /** Translated: "Theme". */
  accessibilityLabel: string;
  /** Translated: "Light", "Dark", "System". */
  labels: Record<ThemePreference, string>;
  value: ThemePreference;
  onChange: (theme: ThemePreference) => void;
  testID?: string;
}

const ORDER = ['light', 'dark', 'system'] as const;

/** The app resolves `system` from the device and passes the result to `ThemeProvider`. */
export function ThemeSwitcher({ labels, ...props }: ThemeSwitcherProps) {
  const options = useMemo(() => ORDER.map((value) => ({ value, label: labels[value] })), [labels]);
  return <SegmentedControl {...props} options={options} />;
}
