import type { ButtonVariant } from './Button.types';
import { cva } from '../../internal/shadcn';

/** Shared with IconButton. */
export const buttonVariants = cva(
  'ui:relative ui:inline-flex ui:items-center ui:justify-center ui:rounded-md ui:border',
  {
    variants: {
      variant: {
        primary:
          'ui:border-transparent ui:bg-brand-primary ui:hover:bg-brand-primary-pressed ui:active:bg-brand-primary-pressed',
        secondary:
          'ui:border-border-strong ui:bg-bg-surface ui:hover:bg-border-subtle ui:active:bg-border-subtle',
        ghost:
          'ui:border-transparent ui:bg-transparent ui:hover:bg-border-subtle ui:active:bg-border-subtle',
        destructive:
          'ui:border-transparent ui:bg-status-danger ui:hover:opacity-90 ui:active:opacity-90',
        accent: 'ui:border-transparent ui:bg-nav-selected ui:hover:opacity-90 ui:active:opacity-90',
        // No size classes go with it (see `Button`): the text lines up with the edge of what is below.
        link: 'ui:border-transparent ui:bg-transparent ui:p-0 ui:hover:underline ui:after:absolute ui:after:inset-x-0 ui:after:-inset-y-3',
      },
      size: {
        sm: 'ui:min-h-9 ui:px-3 ui:py-1 ui:after:absolute ui:after:inset-x-0 ui:after:-inset-y-1.5',
        md: 'ui:min-h-12 ui:px-5 ui:py-2',
        lg: 'ui:min-h-14 ui:px-6 ui:py-3',
      },
      disabled: {
        true: 'ui:border-transparent ui:bg-border-subtle',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md', disabled: false },
  },
);

export const variantClasses: Record<ButtonVariant, string> = {
  primary: buttonVariants({ variant: 'primary' }),
  secondary: buttonVariants({ variant: 'secondary' }),
  ghost: buttonVariants({ variant: 'ghost' }),
  destructive: buttonVariants({ variant: 'destructive' }),
  accent: buttonVariants({ variant: 'accent' }),
  link: buttonVariants({ variant: 'link', size: null }),
};
export const DISABLED = 'ui:border-transparent ui:bg-border-subtle';
