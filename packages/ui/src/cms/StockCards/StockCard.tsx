import { lightTheme } from '@sarwa/tokens';
import { Card } from '../../primitives/Card';
import { Icon } from '../../primitives/Icon';
import { Skeleton } from '../../primitives/Skeleton';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
import { ChangeBadge } from '../../widgets/ChangeBadge';
import { textStyles } from '../../theme/typography';
import { PriceText } from '../../widgets/PriceText';
import type { StockCardItem } from './StockCards.types';

// The skeleton lines are as high as the lines they stand for, so the card does not grow when the
// data arrives. Sizes are the same in both themes.
const heightOf = (variant: 'label' | 'price') =>
  Math.round(lightTheme.fontSize[textStyles[variant].size] * textStyles[variant].lineHeight);
const SYMBOL_HEIGHT = heightOf('label');
const PRICE_HEIGHT = heightOf('price');

/** One stock as a small card: symbol, live price and today's change. The card is the button. */
export function StockCard({
  symbol,
  priceText,
  price,
  direction,
  changeText,
  accessibilityLabel,
  onPress,
  href,
  stale,
  testID,
}: StockCardItem & { testID?: string }) {
  return (
    <Card
      variant="raised"
      padding={16}
      onPress={onPress}
      href={href}
      accessibilityLabel={accessibilityLabel}
      labelCoversContent
      testID={testID}
    >
      <Stack gap={8}>
        <Text variant="label" weight="bold" tone="brand" ltr>
          {symbol}
        </Text>
        <PriceText text={priceText} value={price} stale={stale} />
        {/* As in `StockRow`: an old change would mislead, and grey alone does not say it. The label
            says it in words. */}
        {stale ? (
          <Icon name="clock" size="sm" tone="muted" />
        ) : (
          <ChangeBadge direction={direction} text={changeText} />
        )}
      </Stack>
    </Card>
  );
}

/** As large as a `StockCard`. Screen readers skip it: the group says "Loading" once. */
export function StockCardSkeleton() {
  return (
    <Card variant="raised" padding={16}>
      <Stack gap={8}>
        <Skeleton width={48} height={SYMBOL_HEIGHT} />
        <Skeleton width={88} height={PRICE_HEIGHT} />
        <Skeleton width={64} height={SYMBOL_HEIGHT} />
      </Stack>
    </Card>
  );
}
