import { useId } from 'react';
import { cva, cn } from '../../internal/shadcn';
import { Text } from '../Text';
import { segmentTone, type SegmentedControlProps } from './SegmentedControl.types';

const tabVariants = cva(
  // 28 high, as in the design; the hit area above and below makes up the 44 px touch target.
  'ui:relative ui:flex ui:min-h-7 ui:items-center ui:whitespace-nowrap ui:rounded-sm ui:after:absolute ui:after:inset-x-0 ui:after:-inset-y-2 ui:has-focus-visible:outline-2 ui:has-focus-visible:outline-border-focus',
  { variants: { disabled: { true: 'ui:cursor-not-allowed', false: 'ui:cursor-pointer' } } },
);

const segmentVariants = cva(
  'ui:relative ui:box-border ui:flex ui:min-h-11 ui:min-w-11 ui:flex-1 ui:items-center ui:justify-center ui:rounded-md ui:px-3 ui:whitespace-nowrap ui:has-focus-visible:outline-2 ui:has-focus-visible:-outline-offset-4',
  {
    variants: {
      selected: {
        true: 'ui:bg-brand-primary ui:has-focus-visible:outline-brand-on-primary',
        false: 'ui:has-focus-visible:outline-border-focus ui:hover:bg-border-subtle',
      },
      disabled: { true: 'ui:cursor-not-allowed', false: 'ui:cursor-pointer' },
    },
  },
);

export function SegmentedControl<Value extends string>({
  accessibilityLabel,
  options,
  value,
  onChange,
  disabled,
  variant = 'segmented',
  testID,
}: SegmentedControlProps<Value>) {
  const name = useId();
  const tabs = variant === 'tabs';
  return (
    <div
      role="radiogroup"
      aria-label={accessibilityLabel}
      aria-disabled={disabled || undefined}
      data-testid={testID}
      className={
        tabs
          ? 'ui:flex ui:max-w-full ui:gap-6 ui:overflow-x-auto ui:py-2 ui:[scrollbar-width:none]'
          : 'ui:box-border ui:flex ui:max-w-full ui:overflow-x-auto ui:[scrollbar-width:none] ui:rounded-md ui:border ui:border-border-subtle ui:bg-bg-surface'
      }
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <label
            key={option.value}
            lang={option.lang}
            className={
              tabs
                ? tabVariants({ disabled })
                : cn(
                    segmentVariants({ selected, disabled }),
                    disabled && selected && 'ui:bg-border-subtle',
                  )
            }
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
              weight={tabs ? (selected ? 'bold' : 'medium') : 'semibold'}
              align="center"
              tone={segmentTone(tabs, selected, disabled)}
            >
              {option.label}
            </Text>
          </label>
        );
      })}
    </div>
  );
}
