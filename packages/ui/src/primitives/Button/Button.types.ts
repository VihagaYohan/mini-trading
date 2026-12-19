import type { Tone } from '../../theme/tones.types';
import type { IconName } from '../Icon';

/** `link`: bold brand text with no box, as "See all" in `Home · 390`. Its hit area is still 44 high. */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'accent' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  /** Translated. Also what screen readers say. */
  label: string;
  onPress?: () => void;
  /** Web: renders a link, and `onPress` gets the normal clicks. Native uses `onPress` only. */
  href?: string;
  /** Default: `primary`. */
  variant?: ButtonVariant;
  /** Default: `md`. */
  size?: ButtonSize;
  /** Before the label. */
  icon?: IconName;
  disabled?: boolean;
  /** Shows a spinner in place of the label, at the same width. Presses do nothing. */
  loading?: boolean;
  /** Web: sends the form around it. */
  submit?: boolean;
  id?: string;
  testID?: string;
}

export const buttonTones: Record<ButtonVariant, Tone> = {
  primary: 'onBrand',
  secondary: 'primary',
  ghost: 'brand',
  destructive: 'inverse',
  accent: 'brand',
  link: 'brand',
};
