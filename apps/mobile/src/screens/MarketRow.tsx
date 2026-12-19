import { quoteChangeOf, type useStocks } from '@mini/core/market';
import { formatPercentChange, formatPrice } from '@mini/core/i18n';
import { StockRow } from '@sarwa/ui';

import { useAppI18n } from '@/providers/i18n';
import { useLiveQuote } from '@/providers/socket';

export type MarketItem = NonNullable<ReturnType<typeof useStocks>['data']>['items'][number];

/** One stock with its live price and a star: shared by Markets and Watchlist. */
export function MarketRow({
  item,
  saved,
  disabled,
  onToggle,
  onPress,
  stale,
  testIDPrefix = 'market-row',
}: {
  item: MarketItem;
  saved: boolean;
  disabled: boolean;
  onToggle: () => void;
  onPress: () => void;
  stale: boolean;
  testIDPrefix?: string;
}) {
  const { t } = useAppI18n();
  const live = useLiveQuote(item.stock.symbol);
  const current = live ?? item.quote;
  const change = quoteChangeOf(current);
  return (
    <StockRow
      symbol={item.stock.symbol}
      name={item.stock.name}
      logoUrl={item.stock.logoUrl}
      price={current.price}
      priceText={formatPrice(current.price)}
      direction={change.direction}
      changeText={formatPercentChange(change.ratio)}
      sparkline={item.sparkline}
      accessibilityLabel={t(`stock.spoken.${change.direction}` as const, {
        symbol: item.stock.symbol,
        name: item.stock.name,
        price: formatPrice(current.price),
        percent: formatPercentChange(change.ratio),
      })}
      star={{
        saved,
        onToggle,
        accessibilityLabel: t('watchlist.starLabel', { symbol: item.stock.symbol }),
        disabled,
      }}
      onPress={onPress}
      stale={stale || !live}
      testID={`${testIDPrefix}-${item.stock.symbol}`}
    />
  );
}
