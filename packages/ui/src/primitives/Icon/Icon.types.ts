import type { Tone } from '../../theme/tones.types';

/** `back`, `forward` and `signOut` turn around in Arabic. Add an icon here and in both implementations. */
export const iconNames = [
  'arrowDown',
  'arrowUp',
  'back',
  'bell',
  'chart',
  'chevronDown',
  'check',
  'clock',
  'close',
  'cloud',
  'cloudOff',
  'copy',
  'error',
  'filter',
  'forward',
  'home',
  'info',
  'language',
  'leaf',
  'markets',
  'moon',
  'monitor',
  'noResults',
  'plus',
  'refresh',
  'search',
  'settings',
  'signOut',
  'smartphone',
  'sort',
  'star',
  'success',
  'sun',
  'tablet',
  'trash',
  'user',
  'warning',
  'wifiOff',
] as const;
export type IconName = (typeof iconNames)[number];

export interface IconProps {
  name: IconName;
  /** 16, 20 or 32. Default: `md`. */
  size?: 'sm' | 'md' | 'lg';
  /** Default: `primary`. */
  tone?: Tone;
  /** Without a label, screen readers skip the icon. */
  accessibilityLabel?: string;
  testID?: string;
}

export const iconSizes = { sm: 16, md: 20, lg: 32 } as const;
