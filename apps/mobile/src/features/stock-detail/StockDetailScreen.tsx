import {
  formatPercent,
  formatPercentChange,
  formatPrice,
  formatPriceChange,
} from '@mini/core/i18n';
import { useSizeClass } from '@mini/core/size';
import { ConnectionStatus, ErrorState, Stack, StockHeader } from '@sarwa/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAppI18n } from '@/providers/i18n';
import { DetailFrame } from './components/DetailFrame';
import { StockChart } from './components/StockChart';
import { StockKeyStats } from './components/StockKeyStats';
import { useStockDetail } from './hooks/useStockDetail';

type Direction = 'up' | 'down' | 'flat';
const suffix = (direction: Direction) =>
  direction === 'up' ? 'Up' : direction === 'down' ? 'Down' : 'Flat';

/** One stock: a page on phones, the side of the split view on tablets. */
export function StockDetailScreen({ symbol: propSymbol }: { symbol?: string }) {
  const params = useLocalSearchParams<{ symbol?: string }>();
  const symbol = propSymbol ?? params.symbol ?? '';
  const { t } = useAppI18n();
  const router = useRouter();
  const sizeClass = useSizeClass();
  const detail = useStockDetail(symbol);
  const { stock, quote, change, points, range, socket, stale, star } = detail;
  const showBack = sizeClass !== 'expanded';

  if (stock.isError) {
    return (
      <DetailFrame showBack={showBack} onBack={() => router.back()}>
        <ErrorState
          title={t('errors.generic')}
          body={t('errors.checkConnection')}
          action={{ label: t('common.retry'), onPress: () => void stock.refetch() }}
          layout="page"
          testID="stock-detail-error"
        />
      </DetailFrame>
    );
  }

  const name = detail.detail?.stock.name ?? symbol;
  const direction = change?.direction ?? 'flat';
  const price = quote?.price ?? Number.NaN;
  const percentChange = change?.ratio ?? Number.NaN;
  const rangeName = t(`stock.range.${range}` as const);
  const chartSummary = change
    ? t(`stock.chart.summary${suffix(direction)}` as const, {
        range: rangeName,
        percent: formatPercent(percentChange),
        from: formatPrice(points[0]?.price ?? price),
        to: formatPrice(price),
      })
    : t('stock.chart.loading', { range: rangeName });

  return (
    <DetailFrame showBack={showBack} onBack={() => router.back()}>
      <Stack gap={16}>
        <ConnectionStatus
          status={socket === 'connected' ? 'connected' : 'offline'}
          message={t('common.connection.reconnecting')}
          retry={{ label: t('common.retry'), onPress: () => void stock.refetch() }}
        />
        <StockHeader
          symbol={symbol}
          name={name}
          exchange={detail.detail?.stock.exchange ?? '—'}
          logoUrl={detail.detail?.stock.logoUrl}
          price={price}
          priceText={formatPrice(price)}
          direction={direction}
          changeText={`${formatPriceChange(change?.absolute ?? Number.NaN)} (${formatPercentChange(percentChange)})`}
          changeLabel={
            change
              ? t(`stock.spoken.${direction}` as const, {
                  symbol,
                  name,
                  price: formatPrice(price),
                  percent: formatPercentChange(percentChange),
                })
              : undefined
          }
          periodLabel={t('stock.today')}
          staleLabel={stale ? t('common.connection.reconnecting') : undefined}
          loading={stock.isPending}
          star={{ ...star, accessibilityLabel: t('watchlist.starLabel', { symbol }) }}
          testID="stock-header"
        />
        <StockChart detail={detail} summary={chartSummary} />
        <StockKeyStats detail={detail} />
      </Stack>
    </DetailFrame>
  );
}
