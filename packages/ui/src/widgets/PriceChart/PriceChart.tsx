import { StatusRegion } from '../../internal/StatusRegion';
import { useAnnounce } from '../../internal/useAnnounce';
import { Button } from '../../primitives/Button';
import { Icon } from '../../primitives/Icon';
import { Skeleton } from '../../primitives/Skeleton';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
import { ChartCanvas } from './ChartCanvas';
import type { PriceChartProps } from './PriceChart.types';

/** The price over time, with a crosshair for mouse, finger, keys and screen readers. */
export function PriceChart({
  state = 'ready',
  texts,
  onRetry,
  height = 224,
  testID,
  ...canvas
}: PriceChartProps) {
  const loading = state === 'loading';
  const failed = state === 'error';
  const ready = state === 'ready' && canvas.points.length > 0;
  const title = failed ? texts.errorTitle : texts.emptyTitle;
  const body = failed ? texts.errorBody : texts.emptyBody;
  useAnnounce(loading ? texts.loading : ready ? undefined : title);

  return (
    <Stack testID={testID}>
      <StatusRegion label={loading ? texts.loading : undefined} height={height}>
        {loading ? (
          <Skeleton shape="block" height={height} />
        ) : ready ? null : (
          <Stack gap={12} align="center">
            <Icon name="chart" size="lg" tone="muted" />
            <Stack gap={4} align="center">
              <Text weight="semibold" align="center">
                {title}
              </Text>
              {body && (
                <Text variant="label" tone="secondary" align="center">
                  {body}
                </Text>
              )}
            </Stack>
            {failed && <Button label={texts.retry} onPress={onRetry} />}
          </Stack>
        )}
      </StatusRegion>
      {ready && <ChartCanvas {...canvas} height={height} testID={testID && `${testID}-canvas`} />}
    </Stack>
  );
}
