import type { StockListItem } from '@mini/contracts';
import { quoteChangeOf } from '@mini/core/market';
import { formatPercentChange, formatPointsChange, formatPrice } from '@mini/core/i18n';
import { StockRow } from '@sarwa/ui';

import { useAppI18n } from '@/providers/i18n';
import { useLiveQuote } from '@/providers/socket';

/** One stock in the list or table. Re-renders on its own ticks only. */
export function MarketRow({
  item,
  saved,
  disabled,
  onToggle,
  onPress,
  href,
  selected,
  stale,
  table,
}: {
  item: StockListItem;
  saved: boolean;
  disabled: boolean;
  onToggle: () => void;
  onPress: () => void;
  href: string;
  selected: boolean;
  stale: boolean;
  table: boolean;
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
      href={href}
      selected={selected}
      stale={stale || !live}
      layout={table ? 'table' : 'list'}
      changeAbsText={formatPointsChange(change.absolute)}
      testID={`market-row-${item.stock.symbol}`}
    />
  );
}
