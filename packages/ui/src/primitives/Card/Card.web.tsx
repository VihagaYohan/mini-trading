import { cva, cn } from '../../internal/shadcn';
import { Press } from '../../internal/Press';
import { raisedShadow } from '../../theme/layout';
import type { CardProps } from './Card.types';

const SHADOW = raisedShadow('color-mix(in srgb, var(--mt-color-bg-overlay) 12%, transparent)');
const cardVariants = cva('ui:relative ui:box-border ui:min-w-0 ui:rounded-lg ui:border', {
  variants: {
    variant: {
      flat: 'ui:border-border-subtle ui:bg-bg-surface',
      raised: 'ui:border-transparent ui:bg-bg-surface',
      brand: 'ui:border-transparent ui:bg-brand-surface',
    },
  },
  defaultVariants: { variant: 'flat' },
});

export function Card({
  children,
  variant = 'flat',
  padding = 20,
  onPress,
  href,
  accessibilityLabel,
  testID,
}: CardProps) {
  return (
    <div
      data-testid={testID}
      className={cn(cardVariants({ variant }), onPress && 'ui:hover:border-border-strong')}
      style={{
        padding: `var(--mt-space-${padding})`,
        boxShadow: variant === 'raised' ? SHADOW : undefined,
      }}
    >
      {children}
      {/* On top of the content, not around it: headings stay headings for screen readers. */}
      {onPress && (
        <Press
          onPress={onPress}
          href={href}
          label={accessibilityLabel}
          className="ui:absolute ui:inset-0 ui:size-full ui:rounded-lg ui:border-0 ui:bg-transparent ui:p-0"
        />
      )}
    </div>
  );
}
