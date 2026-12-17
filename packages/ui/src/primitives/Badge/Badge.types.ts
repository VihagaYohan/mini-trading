import type { Tone } from '../../theme/tones.types';
import type { IconName } from '../Icon';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'outline';

export interface BadgeProps {
  /** Translated. Says the status in words, so that it does not depend on the colour. */
  label: string;
  /** Default: `neutral`. */
  tone?: BadgeTone;
  icon?: IconName;
  testID?: string;
}

export const badgeTones: Record<BadgeTone, Tone> = {
  neutral: 'secondary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info',
  outline: 'secondary',
};
