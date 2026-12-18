import type { Theme } from '@sarwa/tokens';
import type { Tone } from './tones.types';

export const toneColors: Record<Tone, keyof Theme['color']> = {
  primary: 'textPrimary',
  secondary: 'textSecondary',
  muted: 'textMuted',
  inverse: 'textInverse',
  brand: 'brandPrimary',
  onBrand: 'brandOnPrimary',
  onBrandSurface: 'brandOnSurface',
  up: 'priceUp',
  down: 'priceDown',
  neutral: 'priceNeutral',
  success: 'statusSuccess',
  warning: 'statusWarning',
  danger: 'statusDanger',
  info: 'statusInfo',
};
