import type { ButtonVariant } from './Button.types';

/** Shared with IconButton. */
export const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'ui:border-transparent ui:bg-brand-primary ui:hover:bg-brand-primary-pressed ui:active:bg-brand-primary-pressed',
  secondary:
    'ui:border-border-strong ui:bg-bg-surface ui:hover:bg-border-subtle ui:active:bg-border-subtle',
  ghost:
    'ui:border-transparent ui:bg-transparent ui:hover:bg-border-subtle ui:active:bg-border-subtle',
  destructive: 'ui:border-transparent ui:bg-status-danger ui:hover:opacity-90 ui:active:opacity-90',
};
export const DISABLED = 'ui:border-transparent ui:bg-border-subtle';
