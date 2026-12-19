import { Press } from '../../internal/Press';
import { cva, cn } from '../../internal/shadcn';
import type { SwitchProps } from './Switch.types';

const switchTrackVariants = cva(
  'ui:box-border ui:flex ui:h-7 ui:w-full ui:items-center ui:rounded-full ui:p-[3px]', // ui-rules-ignore-line: thumb 22 in a track of 28, as in the design
  {
    variants: {
      checked: {
        true: 'ui:justify-end ui:bg-brand-primary',
        false: 'ui:justify-start ui:bg-border-strong',
      },
      disabled: { true: 'ui:opacity-50' },
    },
  },
);

const switchThumbVariants = cva('ui:size-[22px] ui:rounded-full', {
  // ui-rules-ignore-line: design thumb
  variants: {
    checked: {
      true: 'ui:bg-brand-on-primary',
      false: 'ui:bg-bg-surface',
    },
  },
});

export function Switch({ value, onChange, accessibilityLabel, disabled, testID }: SwitchProps) {
  return (
    <Press
      testID={testID}
      label={accessibilityLabel}
      checked={value}
      disabled={disabled}
      onPress={() => onChange(!value)}
      className="ui:flex ui:h-11 ui:w-[52px] ui:shrink-0 ui:items-center ui:rounded-md ui:border-0 ui:bg-transparent ui:p-0"
    >
      <span className={cn(switchTrackVariants({ checked: value, disabled }))}>
        <span className={cn(switchThumbVariants({ checked: value }))} />
      </span>
    </Press>
  );
}
