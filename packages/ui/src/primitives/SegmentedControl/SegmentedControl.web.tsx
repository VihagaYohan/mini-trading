import { useId } from 'react';
import { cx } from '../../internal/cx';
import { Text } from '../Text';
import type { SegmentedControlProps } from './SegmentedControl.types';

export function SegmentedControl<Value extends string>({
  accessibilityLabel,
  options,
  value,
  onChange,
  disabled,
  testID,
}: SegmentedControlProps<Value>) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={accessibilityLabel}
      aria-disabled={disabled || undefined}
      data-testid={testID}
      className="ui:box-border ui:flex ui:max-w-full ui:overflow-x-auto ui:[scrollbar-width:none] ui:rounded-md ui:border ui:border-border-subtle ui:bg-bg-surface"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <label
            key={option.value}
            lang={option.lang}
            className={cx(
              'ui:relative ui:box-border ui:flex ui:min-h-11 ui:min-w-11 ui:flex-1 ui:items-center ui:justify-center ui:rounded-md ui:px-3 ui:whitespace-nowrap',
              // Inside, because the control cuts off what is outside of it.
              'ui:has-focus-visible:outline-2 ui:has-focus-visible:-outline-offset-4',
              selected
                ? 'ui:has-focus-visible:outline-brand-on-primary'
                : 'ui:has-focus-visible:outline-border-focus',
              disabled ? 'ui:cursor-not-allowed' : 'ui:cursor-pointer',
              selected && (disabled ? 'ui:bg-border-subtle' : 'ui:bg-brand-primary'),
              !selected && !disabled && 'ui:hover:bg-border-subtle',
            )}
          >
            {/* Real radio buttons: the arrow keys work without code of ours. */}
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={selected}
              // Not `disabled`: the option just chosen would lose the focus when the app disables
              // the control while it works.
              aria-disabled={disabled || undefined}
              aria-label={option.accessibilityLabel ?? option.label}
              onChange={() => {
                if (!disabled) onChange(option.value);
              }}
              className="ui:sr-only"
            />
            <Text
              variant="label"
              weight="semibold"
              align="center"
              tone={disabled ? 'muted' : selected ? 'onBrand' : 'secondary'}
            >
              {option.label}
            </Text>
          </label>
        );
      })}
    </div>
  );
}
