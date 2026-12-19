import { cn } from '../../internal/shadcn';
import { linePath, plot } from '../../internal/plot';
import { directionTones } from '../../theme/direction';
import { toneClasses } from '../../theme/tones';
import { SPARKLINE_SIZES, type SparklineProps } from './Sparkline.types';

export function Sparkline({
  prices,
  direction,
  size = 'sm',
  onBrandSurface,
  testID,
}: SparklineProps) {
  const { width, height, stroke } = SPARKLINE_SIZES[size];
  return (
    <svg
      aria-hidden="true"
      data-testid={testID}
      width={width}
      height={height}
      className={cn(
        'ui:shrink-0',
        toneClasses[onBrandSurface ? 'onBrandSurface' : directionTones[direction]],
      )}
    >
      {prices.length > 1 && (
        <path
          d={linePath(plot(prices), width, height)}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
