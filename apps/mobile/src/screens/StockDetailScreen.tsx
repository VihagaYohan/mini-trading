import { chartPointsOf, quoteChangeOf, useHistory, useStock } from '@mini/core/market';
import { useSizeClass } from '@mini/core/size';
import {
  formatCompactNumber,
  formatPercent,
  formatPercentChange,
  formatPrice,
  formatPriceChange,
} from '@mini/core/i18n';
import {
  ConnectionStatus,
  ErrorState,
  IconButton,
  KeyStats,
  PriceChart,
  RangeSelector,
  Stack,
  StockHeader,
  Text,
} from '@sarwa/ui';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { useMarketClient } from '@/providers/market';
import { useLiveQuote, useQuoteSubscription, useSocketStatus } from '@/providers/socket';
import { useWatchlist, useWatchlistClient, useWatchlistToggle } from '@/providers/watchlist';
import { SCREEN_EDGES } from '@/shell/edges';
import { useScreenPadding } from '@/shell/screen-padding';

type ChartRange = '1D' | '1W' | '1M' | '1Y' | '5Y';

function connectionStatus(socket: ReturnType<typeof useSocketStatus>) {
  if (socket === 'connected') return 'connected' as const;
  return 'offline' as const;
}

function dateText(time: number, locale: string, withTime: boolean) {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-US', {
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(time);
}

export function StockDetailScreen({ symbol: propSymbol }: { symbol?: string }) {
  const params = useLocalSearchParams<{ symbol?: string }>();
  const symbol = propSymbol ?? params.symbol ?? '';
  const { t, locale } = useAppI18n();
  const router = useRouter();
  const analytics = useAnalytics();
  const sizeClass = useSizeClass();
  const client = useMarketClient();
  const watchlistClient = useWatchlistClient();
  const stock = useStock(client, symbol);
  const [range, setRange] = useState<ChartRange>('1D');
  const history = useHistory(client, { symbol, range });
  const watchlist = useWatchlist(watchlistClient);
  const toggle = useWatchlistToggle(watchlistClient);
  const socket = useSocketStatus();
  const live = useLiveQuote(symbol);
  useQuoteSubscription(symbol ? [symbol] : []);

  useEffect(() => {
    analytics.track('screen_viewed', { screen: `stock:${symbol}` });
    analytics.track('stock_viewed', { symbol });
  }, [analytics, symbol]);

  const detail = stock.data;
  const quote = live ?? detail?.quote;
  const change = quote && quoteChangeOf(quote);
  const saved = Boolean(watchlist.data?.items.some((item) => item.symbol === symbol));
  const points = useMemo(() => chartPointsOf(history.data?.candles ?? []), [history.data]);
  const rangeNames = useMemo(
    () => ({
      '1D': t('stock.range.1D'),
      '1W': t('stock.range.1W'),
      '1M': t('stock.range.1M'),
      '1Y': t('stock.range.1Y'),
      '5Y': t('stock.range.5Y'),
    }),
    [t],
  );

  if (stock.isError) {
    return (
      <DetailFrame showBack={sizeClass !== 'expanded'} onBack={() => router.back()}>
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

  const direction = change?.direction ?? 'flat';
  const price = quote?.price ?? Number.NaN;
  const absoluteChange = change?.absolute ?? Number.NaN;
  const percentChange = change?.ratio ?? Number.NaN;
  const stale = Boolean(quote) && (socket !== 'connected' || !live);
  const chartSummary = change
    ? t(
        `stock.chart.summary${direction === 'up' ? 'Up' : direction === 'down' ? 'Down' : 'Flat'}` as const,
        {
          range: t(`stock.range.${range}` as const),
          percent: formatPercent(percentChange),
          from: points[0] ? formatPrice(points[0].price) : formatPrice(price),
          to: formatPrice(price),
        },
      )
    : t('stock.chart.loading', { range: t(`stock.range.${range}` as const) });

  return (
    <DetailFrame showBack={sizeClass !== 'expanded'} onBack={() => router.back()}>
      <Stack gap={16}>
        <ConnectionStatus
          status={connectionStatus(socket)}
          message={t('common.connection.reconnecting')}
          retry={{ label: t('common.retry'), onPress: () => void stock.refetch() }}
        />
        <StockHeader
          symbol={symbol}
          name={detail?.stock.name ?? symbol}
          exchange={detail?.stock.exchange ?? '—'}
          logoUrl={detail?.stock.logoUrl}
          price={price}
          priceText={formatPrice(price)}
          direction={direction}
          changeText={`${formatPriceChange(absoluteChange)} (${formatPercentChange(percentChange)})`}
          changeLabel={
            change
              ? t(`stock.spoken.${direction}` as const, {
                  symbol,
                  name: detail?.stock.name ?? symbol,
                  price: formatPrice(price),
                  percent: formatPercentChange(percentChange),
                })
              : undefined
          }
          periodLabel={t('stock.today')}
          staleLabel={stale ? t('common.connection.reconnecting') : undefined}
          loading={stock.isPending}
          star={{
            saved,
            onToggle: () => toggle.mutate({ symbol, enabled: !saved }),
            accessibilityLabel: t('watchlist.starLabel', { symbol }),
            disabled: toggle.isPending || !symbol,
          }}
          testID="stock-header"
        />
        <RangeSelector
          accessibilityLabel={t('stock.range.label')}
          names={rangeNames}
          value={range}
          onChange={(next) => {
            setRange(next);
            analytics.track('range_changed', { symbol, range: next });
          }}
          disabled={history.isFetching && !history.data}
          testID="stock-ranges"
        />
        <PriceChart
          points={points}
          state={history.isPending ? 'loading' : history.isError ? 'error' : 'ready'}
          live={range === '1D'}
          accessibilityLabel={chartSummary}
          formatPrice={formatPrice}
          formatTime={(time) => dateText(time, locale, true)}
          formatAxis={(time) => dateText(time, locale, false)}
          texts={{
            loading: t('stock.chart.loading', { range: t(`stock.range.${range}` as const) }),
            errorTitle: t('stock.chart.errorTitle'),
            errorBody: t('stock.chart.errorBody'),
            retry: t('common.retry'),
            emptyTitle: t('stock.chart.emptyTitle'),
            emptyBody: t('stock.chart.emptyBody'),
          }}
          onRetry={() => void history.refetch()}
          testID="stock-chart"
        />
        <Stack gap={12}>
          <Text variant="titleMd" heading={2}>
            {t('stock.stats.title')}
          </Text>
          <KeyStats
            items={[
              { label: t('stock.stats.open'), value: formatPrice(quote?.open ?? Number.NaN) },
              {
                label: t('stock.stats.previousClose'),
                value: formatPrice(quote?.previousClose ?? Number.NaN),
              },
              { label: t('stock.stats.high'), value: formatPrice(quote?.high ?? Number.NaN) },
              { label: t('stock.stats.low'), value: formatPrice(quote?.low ?? Number.NaN) },
              {
                label: t('stock.stats.volume'),
                value: formatCompactNumber(quote?.volume ?? Number.NaN, locale),
              },
            ]}
            range={
              quote
                ? {
                    low: quote.low,
                    high: quote.high,
                    current: quote.price,
                    accessibilityLabel: t('stock.stats.dayRangeSpoken', {
                      low: formatPrice(quote.low),
                      high: formatPrice(quote.high),
                      price: formatPrice(quote.price),
                    }),
                  }
                : undefined
            }
            loading={stock.isPending}
            testID="stock-stats"
          />
        </Stack>
      </Stack>
    </DetailFrame>
  );
}

function DetailFrame({
  children,
  onBack,
  showBack,
}: {
  children: React.ReactNode;
  onBack: () => void;
  showBack: boolean;
}) {
  const padding = useScreenPadding();
  const { t } = useAppI18n();
  return (
    <SafeAreaView style={styles.safeArea} edges={SCREEN_EDGES}>
      <ScrollView style={styles.scroll} contentContainerStyle={padding}>
        <Stack gap={16}>
          {showBack && (
            <IconButton icon="back" accessibilityLabel={t('common.back')} onPress={onBack} />
          )}
          {children}
        </Stack>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
});
