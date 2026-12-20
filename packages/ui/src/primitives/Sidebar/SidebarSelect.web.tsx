import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '../../internal/shadcn';
import { Icon } from '../Icon';
import { Text } from '../Text';
import type { SidebarSelectProps } from './SidebarSelect.types';

/** Room an option takes (44 px target) and the list's own padding, to choose above or below. */
const OPTION = 44;
const LIST_PADDING = 8;

/**
 * A select-only combobox (WAI-ARIA APG): the row is the trigger and its list opens right next to
 * it, below when there is room and above otherwise, so it never jumps away as the browser's own
 * select popup can. Focus stays on the trigger; arrows move the active option.
 */
export function SidebarSelect<Value extends string>({
  icon,
  accessibilityLabel,
  value,
  options,
  onChange,
  testID,
}: SidebarSelectProps<Value>) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(true);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const [active, setActive] = useState(selectedIndex);
  const current = options[selectedIndex];
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const show = (index = selectedIndex) => {
    setActive(index);
    setOpen(true);
  };
  const hide = () => setOpen(false);
  const choose = (index: number) => {
    const option = options[index];
    hide();
    trigger.current?.focus();
    if (option && option.value !== value) onChange(option.value);
  };

  // Below the row when it fits, otherwise above it (the sidebar's settings sit at the bottom).
  useLayoutEffect(() => {
    if (!open || !root.current) return;
    const rect = root.current.getBoundingClientRect();
    const needed = options.length * OPTION + LIST_PADDING * 2;
    setAbove(window.innerHeight - rect.bottom < needed && rect.top > needed);
  }, [open, options.length]);

  // A press anywhere else closes the list.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        show();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        show(event.key === 'Home' ? 0 : last);
      }
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActive((index) => Math.min(last, index + 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActive((index) => Math.max(0, index - 1));
        break;
      case 'Home':
        event.preventDefault();
        setActive(0);
        break;
      case 'End':
        event.preventDefault();
        setActive(last);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        choose(active);
        break;
      case 'Escape':
        event.preventDefault();
        hide();
        break;
      case 'Tab':
        hide();
        break;
    }
  };

  return (
    <div ref={root} className="ui:relative">
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-label={accessibilityLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? optionId(active) : undefined}
        data-testid={testID}
        onClick={() => (open ? hide() : show())}
        onKeyDown={onKeyDown}
        className={cn(
          'ui:box-border ui:flex ui:min-h-12 ui:w-full ui:cursor-pointer ui:appearance-none ui:items-center ui:rounded-lg ui:border ui:border-solid ui:bg-transparent ui:text-start ui:hover:bg-border-subtle ui:focus-visible:outline-2 ui:focus-visible:-outline-offset-2 ui:focus-visible:outline-border-focus',
          open ? 'ui:border-border-strong ui:bg-border-subtle' : 'ui:border-transparent',
        )}
        // The chevron gets the same room from the edge as the icon at the start, like the
        // Content Studio's selects (`CMS · Home editor · Actions · 1440`).
        style={{
          gap: 'var(--mt-space-12)',
          paddingInlineStart: 'var(--mt-space-16)',
          paddingInlineEnd: 'var(--mt-space-20)',
        }}
      >
        <Icon name={icon} tone="secondary" />
        <span className="ui:min-w-0 ui:flex-1" lang={current?.lang}>
          <Text variant="label" tone="secondary" lines={1}>
            {current?.label ?? ''}
          </Text>
        </span>
        <span
          className={cn(
            'ui:flex ui:shrink-0 ui:transition-transform ui:motion-reduce:transition-none',
            open && 'ui:rotate-180',
          )}
        >
          <Icon name="chevronDown" tone="secondary" size="sm" />
        </span>
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={accessibilityLabel}
          data-testid={testID && `${testID}-list`}
          data-placement={above ? 'above' : 'below'}
          // Keeps focus on the trigger while an option is pressed.
          onMouseDown={(event) => event.preventDefault()}
          className={cn(
            'ui:absolute ui:inset-x-0 ui:z-50 ui:m-0 ui:box-border ui:flex ui:list-none ui:flex-col ui:rounded-lg ui:border ui:border-solid ui:border-border-subtle ui:bg-bg-surface-raised',
            above ? 'ui:bottom-full' : 'ui:top-full',
          )}
          style={{
            padding: 'var(--mt-space-4)',
            gap: 'var(--mt-space-2)',
            [above ? 'marginBottom' : 'marginTop']: 'var(--mt-space-4)',
          }}
        >
          {options.map((option, index) => {
            const selected = option.value === value;
            return (
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={selected}
                lang={option.lang}
                data-testid={testID && `${testID}-${option.value}`}
                onClick={() => choose(index)}
                onPointerMove={() => setActive(index)}
                className={cn(
                  'ui:flex ui:min-h-11 ui:cursor-pointer ui:items-center ui:rounded-md',
                  index === active && 'ui:bg-border-subtle',
                )}
                style={{
                  gap: 'var(--mt-space-12)',
                  paddingInlineStart: 'var(--mt-space-12)',
                  paddingInlineEnd: 'var(--mt-space-16)',
                }}
              >
                <span className="ui:min-w-0 ui:flex-1">
                  <Text variant="label" tone={selected ? 'primary' : 'secondary'} lines={1}>
                    {option.label}
                  </Text>
                </span>
                {selected && <Icon name="check" tone="brand" size="sm" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
