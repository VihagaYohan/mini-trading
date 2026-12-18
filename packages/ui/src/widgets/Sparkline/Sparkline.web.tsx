import { cx } from '../../internal/cx';
import { linePath, plot } from '../../internal/plot';
import { directionTones } from '../../theme/direction';
import { toneClasses } from '../../theme/tones';
import { SPARKLINE, type SparklineProps } from './Sparkline.types';

export function Sparkline({ prices, direction, testID }: SparklineProps) {
  const { width, height, stroke } = SPARKLINE;
  return (
    <svg
      aria-hidden="true"
      data-testid={testID}
      width={width}
      height={height}
      className={cx('ui:shrink-0', toneClasses[directionTones[direction]])}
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
