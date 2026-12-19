import type { MouseEvent, ReactNode } from 'react';
import { cn } from './shadcn';

interface PressProps {
  onPress?: () => void;
  href?: string;
  disabled?: boolean;
  /** Stays focusable and keeps its name, but does nothing. */
  busy?: boolean;
  submit?: boolean;
  label?: string;
  /** For toggles. */
  pressed?: boolean;
  /** `'page'` for the open place in a navigation, `true` for the chosen item of a list. */
  current?: boolean | 'page';
  /** Makes it a switch. */
  checked?: boolean;
  /** Where the focus ring goes. `inside` is for places that cut off what is around them. */
  ring?: keyof typeof RING;
  className?: string;
  id?: string;
  testID?: string;
  children?: ReactNode;
}

const FOCUS = 'ui:focus-visible:outline-2';

// One of these, never two: which class wins depends on the order in the stylesheet.
const RING = {
  outside: 'ui:focus-visible:outline-offset-2 ui:focus-visible:outline-border-focus',
  inside: 'ui:focus-visible:-outline-offset-2 ui:focus-visible:outline-border-focus',
  insideBrand: 'ui:focus-visible:-outline-offset-2 ui:focus-visible:outline-brand-on-primary',
};

/** A button, or a link when it has an address. Removes the browser's own look. */
export function Press({
  onPress,
  href,
  disabled,
  busy,
  submit,
  label,
  pressed,
  current,
  checked,
  ring = 'outside',
  className,
  id,
  testID,
  children,
}: PressProps) {
  const shared = {
    id,
    'data-testid': testID,
    'aria-label': label,
    'aria-busy': busy || undefined,
    'aria-current': current || undefined,
    className: cn(
      'ui:box-border ui:m-0 ui:font-body ui:text-start ui:no-underline',
      disabled || busy ? 'ui:cursor-not-allowed' : 'ui:cursor-pointer',
      FOCUS,
      RING[ring],
      className,
    ),
  };

  if (href !== undefined) {
    return (
      <a
        {...shared}
        role={disabled ? 'link' : undefined}
        href={disabled ? undefined : href}
        aria-disabled={disabled || busy || undefined}
        onClick={(event: MouseEvent) => {
          if (disabled || busy) return event.preventDefault();
          // Let the browser open new tabs and windows.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          if (!onPress) return;
          event.preventDefault();
          onPress();
        }}
      >
        {children}
      </a>
    );
  }
  return (
    <button
      {...shared}
      type={submit ? 'submit' : 'button'}
      disabled={disabled}
      aria-disabled={busy || undefined}
      role={checked === undefined ? undefined : 'switch'}
      aria-checked={checked}
      aria-pressed={pressed}
      onClick={(event) => {
        if (busy) event.preventDefault();
        else onPress?.();
      }}
    >
      {children}
    </button>
  );
}
