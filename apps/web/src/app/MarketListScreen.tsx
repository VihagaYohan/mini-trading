import {
  filterMarketItems,
  quoteChangeOf,
  sortMarketItems,
  useStocks,
  type MarketSort,
} from '@mini/core/market';
import { formatPercentChange, formatPointsChange, formatPrice } from '@mini/core/i18n';
import {
  EmptyState,
  ErrorState,
  Input,
  List,
  SegmentedControl,
  Stack,
  StockRow,
  StockRowSkeleton,
  StockTableHeader,
  Text,
  ConnectionStatus,
  Banner,
  Button,
} from '@sarwa/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { useLiveQuote, useQuoteSubscription, useSocketStatus } from '@/providers/socket';
import { useMarketClient } from '@/providers/market';
import { useWatchlist, useWatchlistClient, useWatchlistToggle } from '@/providers/watchlist';
import { useSizeClass } from '@mini/core/size';

import { StockDetailScreen } from './StockDetailScreen';

const SORTS: readonly MarketSort[] = ['name', 'price', 'percentChange', 'watchlistFirst'];

function connectionStatus(socket: ReturnType<typeof useSocketStatus>, hasData: boolean) {
  if (socket === 'connected') return 'connected' as const;
  return hasData ? ('offline' as const) : ('reconnecting' as const);
}

export function MarketListScreen({ mode }: { mode: 'markets' | 'watchlist' }) {
  const { t } = useAppI18n();
  const client = useMarketClient();
  const stocks = useStocks(client);
  const watchlistClient = useWatchlistClient();
  const watchlist = useWatchlist(watchlistClient);
  const toggle = useWatchlistToggle(watchlistClient);
  const socket = useSocketStatus();
  const navigate = useNavigate();
  const sizeClass = useSizeClass();
  // `Web · Markets · 1440`: columns in a card, the stock in a card beside it.
  const table = sizeClass === 'expanded';
  const { symbol } = useParams<{ symbol?: string }>();
  const [params] = useSearchParams();
  const analytics = useAnalytics();
  const [query, setQuery] = useState(params.get('query') ?? '');
  const [sort, setSort] = useState<MarketSort>('name');
  const [sortOpen, setSortOpen] = useState(false);

  const saved = useMemo(
    () => new Set(watchlist.data?.items.map(({ symbol: itemSymbol }) => itemSymbol)),
    [watchlist.data],
  );
  const items = useMemo(() => {
    const filtered = filterMarketItems(stocks.data?.items ?? [], query).filter(
      (item) => mode === 'markets' || saved.has(item.stock.symbol),
    );
    return sortMarketItems(filtered, sort, saved);
  }, [mode, query, saved, sort, stocks.data]);
  const symbols = useMemo(() => items.map(({ stock }) => stock.symbol), [items]);
  useQuoteSubscription(symbols);

  useEffect(() => {
    analytics.track('screen_viewed', { screen: mode });
  }, [analytics, mode]);

  const openStock = useCallback(
    (nextSymbol: string) => {
      navigate(`/${mode}/${nextSymbol}`);
    },
    [mode, navigate],
  );

  const title = (
    <Text variant="titleLg" tone="brand" heading={1}>
      {t(`${mode}.title` as const)}
    </Text>
  );
  const subtitle = (
    <Text variant="caption" tone={table ? 'muted' : 'secondary'}>
      {mode === 'markets' || table ? t('markets.subtitle') : t('watchlist.guest')}
    </Text>
  );
  const sortButton = (
    <Button
      variant="ghost"
      size="sm"
      icon="sort"
      label={t('markets.sort.title')}
      onPress={() => setSortOpen((open) => !open)}
    />
  );
  // On a computer the subtitle sits at the end of the title row, as in `Web · Markets · 1440`.
  const header = table ? (
    <div className="market-page__list-header">
      {title}
      <Stack direction="row" align="center" gap={12}>
        {subtitle}
        {sortButton}
      </Stack>
    </div>
  ) : (
    <div className="market-page__list-header">
      <Stack gap={4}>
        {title}
        {subtitle}
      </Stack>
      {sortButton}
    </div>
  );

  const list = (
    <div className="market-page__list">
      <div className="market-page__list-content">
        {!table && header}
        {/* `Web · Watchlist · 1440`: on a computer, where the watchlist is kept is a note above it. */}
        {table && mode === 'watchlist' && (
          <Banner
            message={t('watchlist.guest')}
            tone="success"
            icon="info"
            quiet
            testID="watchlist-guest"
          />
        )}
        {mode === 'markets' && (
          <div className="market-page__search">
            <Input
              label={t('markets.search.placeholder')}
              hideLabel
              type="search"
              value={query}
              onChange={setQuery}
              placeholder={t('markets.search.placeholder')}
              clearLabel={t('markets.search.clear')}
            />
          </div>
        )}
        {sortOpen && (
          <SegmentedControl
            accessibilityLabel={t('markets.sort.title')}
            options={SORTS.map((value) => ({ value, label: t(`markets.sort.${value}` as const) }))}
            value={sort}
            onChange={(value) => {
              setSort(value);
              setSortOpen(false);
            }}
          />
        )}
        {(stocks.data || stocks.isError) && (
          <ConnectionStatus
            // With no stock on screen the socket stays closed on purpose: nothing to warn about.
            status={
              symbols.length === 0 ? 'connected' : connectionStatus(socket, Boolean(stocks.data))
            }
            message={t('common.connection.reconnecting')}
            retry={{ label: t('common.retry'), onPress: () => void stocks.refetch() }}
          />
        )}
        {stocks.isPending ? (
          <Stack gap={8} testID="markets-loading">
            {[0, 1, 2, 3, 4].map((index) => (
              <StockRowSkeleton key={index} testID={`market-skeleton-${index}`} />
            ))}
          </Stack>
        ) : stocks.isError ? (
          <ErrorState
            title={mode === 'markets' ? t('errors.markets') : t('errors.generic')}
            body={t('errors.checkConnection')}
            action={{ label: t('common.retry'), onPress: () => void stocks.refetch() }}
            layout="page"
            testID="markets-error"
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={mode === 'watchlist' && !query ? 'star' : 'noResults'}
            title={
              mode === 'watchlist' && !query
                ? t('watchlist.empty.title')
                : t('markets.search.empty', { query })
            }
            body={
              mode === 'watchlist' && !query
                ? t('watchlist.empty.body')
                : t('markets.search.emptyHint')
            }
            action={
              mode === 'watchlist' && !query
                ? { label: t('watchlist.empty.action'), onPress: () => navigate('/markets') }
                : undefined
            }
            layout="page"
            testID="markets-empty"
          />
        ) : (
          <>
            {!table && (
              <div className="market-page__table-header" aria-hidden="true">
                <span>{t('markets.column.symbol')}</span>
                <span>{t('markets.column.price')}</span>
                <span>{t('markets.column.percentChange')}</span>
                <span />
              </div>
            )}
            <List accessibilityLabel={t('markets.pane.list')} testID="markets-list">
              {table && (
                <div aria-hidden="true" className="market-page__table-head">
                  <StockTableHeader
                    labels={{
                      symbol: t('markets.column.symbol'),
                      sparkline: t('markets.column.day'),
                      price: t('markets.column.price'),
                      change: t('markets.column.change'),
                      percent: t('markets.column.percentChange'),
                    }}
                  />
                </div>
              )}
              {items.map((item) => (
                <WebMarketRow
                  key={item.stock.symbol}
                  item={item}
                  saved={saved.has(item.stock.symbol)}
                  disabled={toggle.isPending}
                  onToggle={() =>
                    toggle.mutate({
                      symbol: item.stock.symbol,
                      enabled: !saved.has(item.stock.symbol),
                    })
                  }
                  onPress={() => openStock(item.stock.symbol)}
                  href={`/${mode}/${item.stock.symbol}`}
                  selected={symbol === item.stock.symbol}
                  stale={socket !== 'connected'}
                  table={table}
                />
              ))}
            </List>
          </>
        )}
      </div>
    </div>
  );

  const detail = symbol ? <StockDetailScreen symbol={symbol} embedded /> : undefined;
  if (sizeClass !== 'expanded') {
    return symbol ? <StockDetailScreen symbol={symbol} /> : list;
  }
  return (
    <div className="market-page market-page--desktop" data-testid="markets-split-view">
      <div className="market-page__heading">{header}</div>
      <section className="market-page__pane" aria-label={t('markets.pane.list')}>
        {list}
      </section>
      <section
        className="market-page__pane market-page__detail-card"
        aria-label={t('markets.pane.detail')}
      >
        {detail ?? (
          <EmptyState
            icon="markets"
            title={t('markets.select.title')}
            body={t('markets.select.body')}
            layout="page"
          />
        )}
      </section>
    </div>
  );
}

function WebMarketRow({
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
  item: NonNullable<ReturnType<typeof useStocks>['data']>['items'][number];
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
