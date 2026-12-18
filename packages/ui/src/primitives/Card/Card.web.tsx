import { cx } from '../../internal/cx';
import { Press } from '../../internal/Press';
import { raisedShadow } from '../../theme/layout';
import type { CardProps } from './Card.types';

const SHADOW = raisedShadow('color-mix(in srgb, var(--mt-color-bg-overlay) 12%, transparent)');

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
      className={cx(
        'ui:relative ui:box-border ui:min-w-0 ui:rounded-lg ui:border',
        variant === 'brand' ? 'ui:bg-brand-primary' : 'ui:bg-bg-surface',
        variant === 'flat' ? 'ui:border-border-subtle' : 'ui:border-transparent',
        onPress &&
          (variant === 'brand'
            ? 'ui:hover:bg-brand-primary-pressed'
            : 'ui:hover:border-border-strong'),
      )}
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
