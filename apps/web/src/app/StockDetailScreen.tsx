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
  Button,
  ConnectionStatus,
  ErrorState,
  IconButton,
  KeyStats,
  PriceChart,
  RangeSelector,
  Stack,
  StockHeader,
  Text,
  WatchlistStar,
} from '@sarwa/ui';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { useMarketClient } from '@/providers/market';
import { useLiveQuote, useQuoteSubscription, useSocketStatus } from '@/providers/socket';
import { useWatchlist, useWatchlistClient, useWatchlistToggle } from '@/providers/watchlist';

type ChartRange = '1D' | '1W' | '1M' | '1Y' | '5Y';

function dateText(time: number, locale: string, withTime: boolean) {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-US', {
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(time);
}

export function StockDetailScreen({
  symbol: propSymbol,
  embedded = false,
}: {
  symbol?: string;
  embedded?: boolean;
}) {
  const params = useParams<{ symbol?: string }>();
  const symbol = propSymbol ?? params.symbol ?? '';
  const { t, locale } = useAppI18n();
  const navigate = useNavigate();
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
      <DetailFrame showBack={!embedded && sizeClass !== 'expanded'} onBack={() => navigate(-1)}>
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

  const star = {
    saved,
    onToggle: () => toggle.mutate({ symbol, enabled: !saved }),
    accessibilityLabel: t('watchlist.starLabel', { symbol }),
    disabled: toggle.isPending || !symbol,
  };
  // On a computer the stock sits in cards, as in `Web · Markets · 1440` and `Web · Detail · 1440`.
  const card = embedded || sizeClass === 'expanded';
  const toolbar = card && (
    <div className="detail-page__toolbar">
      {embedded ? (
        <Button
          variant="link"
          label={t('stock.openFullPage')}
          href={`/stocks/${symbol}`}
          onPress={() => navigate(`/stocks/${symbol}`)}
          testID="stock-open-full-page"
        />
      ) : (
        <Stack direction="row" align="center" gap={8}>
          <IconButton
            icon="back"
            accessibilityLabel={t('common.back')}
            onPress={() => navigate(-1)}
          />
          <Text variant="label" tone="secondary">
            {t('stock.title')}
          </Text>
        </Stack>
      )}
      <WatchlistStar {...star} testID="stock-star" />
    </div>
  );
  const stats = (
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
                accessibilityLabel: `${t('stock.stats.dayRange')}: ${formatPrice(quote.low)}–${formatPrice(quote.high)}, ${formatPrice(quote.price)}`,
              }
            : undefined
        }
        loading={stock.isPending}
        columns={card ? 2 : undefined}
        testID="stock-stats"
      />
    </Stack>
  );
  const main = (
    <Stack gap={16}>
      <ConnectionStatus
        status={socket === 'connected' ? 'connected' : 'offline'}
        message={t('common.connection.reconnecting')}
        retry={{ label: t('common.retry'), onPress: () => void stock.refetch() }}
      />
      {toolbar}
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
        layout={card ? 'stacked' : 'inline'}
        star={card ? undefined : star}
        testID="stock-header"
      />
      {card ? (
        <>
          <div className="detail-page__chart">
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
          </div>
          <div className="detail-page__ranges">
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
          </div>
        </>
      ) : (
        <>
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
          <div className="detail-page__chart">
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
          </div>
        </>
      )}
    </Stack>
  );

  if (card && !embedded) {
    return (
      <div className="detail-page detail-page--full">
        <Text variant="titleLg" tone="brand" heading={1}>
          {`${t('markets.title')} / ${symbol}`}
        </Text>
        <div className="detail-page__columns">
          <div className="detail-card">{main}</div>
          <div className="detail-card">{stats}</div>
        </div>
      </div>
    );
  }

  return (
    <DetailFrame showBack={!embedded && sizeClass !== 'expanded'} onBack={() => navigate(-1)}>
      <div className="detail-page__content">
        <Stack gap={16}>
          {main}
          {(!card || embedded) && stats}
        </Stack>
      </div>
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
  const { t } = useAppI18n();
  return (
    <div className="detail-page">
      {showBack && (
        <div className="detail-page__back">
          <IconButton icon="back" accessibilityLabel={t('common.back')} onPress={onBack} />
        </div>
      )}
      {children}
    </div>
  );
}
