import { lightTheme } from '@sarwa/tokens';
import { HideIfNarrow, KeepWidth } from '../../internal/RowParts';
import { Card } from '../../primitives/Card';
import { Icon } from '../../primitives/Icon';
import { Skeleton } from '../../primitives/Skeleton';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
import { textStyles } from '../../theme/typography';
import type { Direction } from '../../theme/direction';
import { Sparkline } from '../Sparkline';
import { SPARKLINE_SIZES } from '../Sparkline/Sparkline.types';

interface MarketSummaryBase {
  /** Translated: "Market overview". A heading. */
  title: string;
  /** Name of the simulated index, with its note: "Mini 500 · Simulated index". */
  subtitle: string;
  /** Formatted: "5,842.47". */
  valueText: string;
  /** Of the change as it is shown: a change that rounds to 0.00% is `flat`. */
  direction: Direction;
  /** Formatted, with its sign: "+46.95 (+0.81%)". */
  changeText: string;
  /**
   * Translated, with the direction in words: "Up 46.95, 0.81% today". Required: on the brand colour
   * the change has no price colour, and screen readers skip the arrow.
   */
  changeLabel: string;
  /** Today's values, oldest first, for the line. */
  prices: readonly number[];
  /** Before the first value: the card keeps its size and cannot be pressed. */
  loading?: boolean;
  testID?: string;
}

interface StaticSummary extends MarketSummaryBase {
  onPress?: never;
  accessibilityLabel?: never;
}

/** The whole card is one button, such as "open Markets". */
interface PressableSummary extends MarketSummaryBase {
  onPress: () => void;
  /** One translated sentence with the values: "Mini 500, 5,842.47, up 0.81%". */
  accessibilityLabel: string;
}

export type MarketSummaryCardProps = StaticSummary | PressableSummary;

// With a space that does not break. The card is brand-coloured, where the price colours are too
// faint, so the direction is in the arrow and the sign only.
const ARROW = { up: '▲\u00a0', down: '▼\u00a0', flat: '' };
const LINE = SPARKLINE_SIZES.lg;
// The skeletons are as high as the lines they stand for, so the card does not grow. Sizes are the
// same in both themes.
const heightOf = (variant: 'priceXl' | 'label') =>
  Math.round(lightTheme.fontSize[textStyles[variant].size] * textStyles[variant].lineHeight);
const VALUE_HEIGHT = heightOf('priceXl');
const CHANGE_HEIGHT = heightOf('label');

/** The simulated market at a glance, at the top of Home. */
export function MarketSummaryCard({
  title,
  subtitle,
  valueText,
  direction,
  changeText,
  changeLabel,
  prices,
  loading = false,
  onPress,
  accessibilityLabel,
  testID,
}: MarketSummaryCardProps) {
  const content = (
    <Stack gap={12}>
      <Stack direction="row" justify="between" align="center" gap={8}>
        <Text weight="semibold" tone="onBrandSurface" heading={2} lines={1}>
          {title}
        </Text>
        <Icon name="chart" tone="onBrandSurface" />
      </Stack>
      <Stack direction="row" justify="between" align="end" gap={12}>
        <KeepWidth>
          {loading ? (
            <Stack gap={4}>
              <Skeleton width={136} height={VALUE_HEIGHT} onBrandSurface />
              <Skeleton width={112} height={CHANGE_HEIGHT} onBrandSurface />
            </Stack>
          ) : (
            <Stack gap={4}>
              {/* Never cut: a price that loses its end is a wrong price. */}
              <Text variant="priceXl" tone="onBrandSurface">
                {valueText}
              </Text>
              <Text
                variant="label"
                weight="semibold"
                tone="onBrandSurface"
                ltr
                accessibilityLabel={changeLabel}
              >
                {ARROW[direction] + changeText}
              </Text>
            </Stack>
          )}
        </KeepWidth>
        {/* On a narrow phone the value matters more than the line. */}
        <HideIfNarrow width={LINE.width} height={LINE.height}>
          <Sparkline
            prices={loading ? [] : prices}
            direction={direction}
            size="lg"
            onBrandSurface
            testID={testID && `${testID}-line`}
          />
        </HideIfNarrow>
      </Stack>
      {/* Not cut to one line: a cut line takes its direction from its first letter, and the name of
          the index is Latin inside Arabic. */}
      <Text variant="caption" tone="onBrandSurface">
        {subtitle}
      </Text>
    </Stack>
  );
  // While it loads, the sentence of the button would read values that are not shown.
  if (onPress && !loading) {
    return (
      <Card
        variant="brand"
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
        testID={testID}
      >
        {content}
      </Card>
    );
  }
  return (
    <Card variant="brand" testID={testID}>
      {content}
    </Card>
  );
}
