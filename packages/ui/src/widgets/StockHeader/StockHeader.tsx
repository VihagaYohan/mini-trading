import { Avatar } from '../../primitives/Avatar';
import { Icon } from '../../primitives/Icon';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
import type { Direction } from '../../theme/direction';
import { ChangeBadge } from '../ChangeBadge';
import { PriceText } from '../PriceText';
import { WatchlistStar, type WatchlistStarProps } from '../WatchlistStar';

export interface StockHeaderProps {
  symbol: string;
  name: string;
  exchange: string;
  logoUrl?: string | null;
  price?: number;
  priceText: string;
  direction: Direction;
  /** Formatted: "+$2.24 (+1.20%)". */
  changeText: string;
  /** Translated sentence for the change, without the period that follows it: "Up $2.24, 1.20%". */
  changeLabel?: string;
  /** Translated: "Today". */
  periodLabel: string;
  star?: Omit<WatchlistStarProps, 'testID'>;
  /** Translated, when the price is old: "Updated 14:32". Takes the place of the change. */
  staleLabel?: string;
  /** The company is known, but not the price. */
  loading?: boolean;
  /**
   * Default: `inline`, the price at the end of the name row. `stacked` puts the price under the
   * name, as in the stock card of `Web · Markets · 1440`.
   */
  layout?: 'inline' | 'stacked';
  testID?: string;
}

/**
 * The top of the stock page. Company and price are below each other, or next to each other where
 * both fit.
 */
export function StockHeader({
  symbol,
  name,
  exchange,
  logoUrl,
  price,
  priceText,
  direction,
  changeText,
  changeLabel,
  periodLabel,
  star,
  staleLabel,
  loading,
  layout = 'inline',
  testID,
}: StockHeaderProps) {
  const stacked = layout === 'stacked';
  return (
    <Stack
      direction={stacked ? 'column' : 'row'}
      gap={16}
      justify="between"
      align={stacked ? 'start' : 'center'}
      wrap={!stacked}
      testID={testID}
    >
      <Stack direction="row" gap={12} align="center">
        <Avatar name={symbol} imageUrl={logoUrl} size="md" />
        <Stack>
          <Text variant="titleMd" heading={1} lines={2}>
            {name}
          </Text>
          <Text variant="caption" tone="muted" ltr>
            {`${symbol} · ${exchange}`}
          </Text>
        </Stack>
        {star && <WatchlistStar {...star} />}
      </Stack>
      <Stack gap={4} align="start">
        <PriceText
          key={symbol}
          text={priceText}
          value={price}
          size="display"
          stale={Boolean(staleLabel)}
          loading={loading}
        />
        {!loading && (
          <Stack direction="row" gap={8} align="center">
            {staleLabel ? (
              <>
                <Icon name="clock" size="sm" tone="muted" />
                <Text variant="label" tone="muted">
                  {staleLabel}
                </Text>
              </>
            ) : (
              <>
                <ChangeBadge
                  direction={direction}
                  text={changeText}
                  size="md"
                  accessibilityLabel={changeLabel}
                />
                <Text variant="label" tone="muted">
                  {periodLabel}
                </Text>
              </>
            )}
          </Stack>
        )}
      </Stack>
    </Stack>
  );
}
