import { Star } from 'lucide-react';
import { cn } from '../../internal/shadcn';
import { Press } from '../../internal/Press';
import { STAR_SIZE, type WatchlistStarProps } from './WatchlistStar.types';

export function WatchlistStar({
  saved,
  onToggle,
  accessibilityLabel,
  disabled,
  testID,
}: WatchlistStarProps) {
  return (
    <Press
      testID={testID}
      onPress={onToggle}
      label={accessibilityLabel}
      pressed={saved}
      disabled={disabled}
      ring="inside"
      className="ui:flex ui:size-11 ui:shrink-0 ui:items-center ui:justify-center ui:rounded-md ui:border-0 ui:bg-transparent ui:p-0 ui:transition-transform ui:duration-fast ui:active:scale-90 ui:motion-reduce:transition-none ui:motion-reduce:active:scale-100"
    >
      <Star
        aria-hidden="true"
        size={STAR_SIZE}
        className={cn(
          saved ? 'ui:fill-star-active ui:text-star-active' : 'ui:fill-none ui:text-star-inactive',
          disabled && 'ui:opacity-50',
        )}
      />
    </Press>
  );
}
