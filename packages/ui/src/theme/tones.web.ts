import type { Tone } from './tones.types';

// Whole class names, so that Tailwind finds them.
export const toneClasses: Record<Tone, string> = {
  primary: 'ui:text-text-primary',
  secondary: 'ui:text-text-secondary',
  muted: 'ui:text-text-muted',
  inverse: 'ui:text-text-inverse',
  brand: 'ui:text-brand-primary',
  onBrand: 'ui:text-brand-on-primary',
  onBrandSurface: 'ui:text-brand-on-surface',
  up: 'ui:text-price-up',
  down: 'ui:text-price-down',
  neutral: 'ui:text-price-neutral',
  success: 'ui:text-status-success',
  warning: 'ui:text-status-warning',
  danger: 'ui:text-status-danger',
  info: 'ui:text-status-info',
};
