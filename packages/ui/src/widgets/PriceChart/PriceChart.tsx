import { Placeholder } from '../../internal/Placeholder';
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
  const failed = state === 'error';
  useAnnounce(failed ? texts.errorTitle : undefined);

  if (state === 'loading') {
    return (
      <Placeholder label={texts.loading} height={height} testID={testID}>
        <Skeleton shape="block" height={height} />
      </Placeholder>
    );
  }
  if (failed || canvas.points.length === 0) {
    const body = failed ? texts.errorBody : texts.emptyBody;
    return (
      <Placeholder height={height} testID={testID}>
        <Stack gap={12} align="center">
          <Icon name="chart" size="lg" tone="muted" />
          <Stack gap={4} align="center">
            <Text weight="semibold" align="center">
              {failed ? texts.errorTitle : texts.emptyTitle}
            </Text>
            {body && (
              <Text variant="label" tone="secondary" align="center">
                {body}
              </Text>
            )}
          </Stack>
          {failed && <Button label={texts.retry} onPress={onRetry} />}
        </Stack>
      </Placeholder>
    );
  }
  return <ChartCanvas {...canvas} height={height} testID={testID} />;
}
