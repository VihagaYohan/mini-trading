import { cva, cn } from '../../internal/shadcn';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { badgeTones, type BadgeProps } from './Badge.types';

const badgeVariants = cva(
  'ui:box-border ui:inline-flex ui:min-h-6 ui:w-fit ui:items-center ui:gap-1 ui:rounded-full ui:border ui:px-2',
  {
    variants: {
      tone: {
        neutral: 'ui:border-transparent ui:bg-border-subtle',
        success: 'ui:border-transparent ui:bg-status-success/10',
        warning: 'ui:border-transparent ui:bg-status-warning/10',
        danger: 'ui:border-transparent ui:bg-status-danger/10',
        info: 'ui:border-transparent ui:bg-status-info/10',
        outline: 'ui:border-border-strong',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export function Badge({ label, tone = 'neutral', icon, testID }: BadgeProps) {
  return (
    <span data-testid={testID} className={cn(badgeVariants({ tone }))}>
      {icon && <Icon name={icon} size="sm" tone={badgeTones[tone]} />}
      <Text variant="caption" weight="semibold" tone={badgeTones[tone]}>
        {label}
      </Text>
    </span>
  );
}
