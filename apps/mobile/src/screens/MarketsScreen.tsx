import {
  filterMarketItems,
  quoteChangeOf,
  sortMarketItems,
  useStocks,
  type MarketSort,
} from '@mini/core/market';
import { useSizeClass } from '@mini/core/size';
import { formatPercentChange, formatPrice } from '@mini/core/i18n';
import {
  Button,
  ConnectionStatus,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  List,
  SegmentedControl,
  Stack,
  StockRow,
  StockRowSkeleton,
  Text,
} from '@sarwa/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { useLiveQuote, useQuoteSubscription, useSocketStatus } from '@/providers/socket';
import { useMarketClient } from '@/providers/market';
import { useWatchlist, useWatchlistClient, useWatchlistToggle } from '@/providers/watchlist';
import { SCREEN_EDGES } from '@/shell/edges';

const SORTS: readonly MarketSort[] = ['name', 'price', 'percentChange', 'watchlistFirst'];

function connectionStatus(socket: ReturnType<typeof useSocketStatus>, hasData: boolean) {
  if (socket === 'connected') return 'connected' as const;
  return hasData ? ('offline' as const) : ('reconnecting' as const);
}

export function MarketsScreen() {
  const { t } = useAppI18n();
  const router = useRouter();
  const analytics = useAnalytics();
  const client = useMarketClient();
  const sizeClass = useSizeClass();
  const watchlistClient = useWatchlistClient();
  const stocks = useStocks(client);
  const watchlist = useWatchlist(watchlistClient);
  const toggle = useWatchlistToggle(watchlistClient);
  const socket = useSocketStatus();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<MarketSort>('name');
  const [sortOpen, setSortOpen] = useState(false);
  const saved = useMemo(
    () => new Set(watchlist.data?.items.map(({ symbol }) => symbol)),
    [watchlist.data],
  );
  const items = useMemo(() => {
    const filtered = filterMarketItems(stocks.data?.items ?? [], query);
    return sortMarketItems(filtered, sort, saved);
  }, [query, saved, sort, stocks.data]);
  const symbols = useMemo(() => items.map(({ stock }) => stock.symbol), [items]);
  useQuoteSubscription(symbols);
  useEffect(() => {
    analytics.track('screen_viewed', { screen: 'markets' });
  }, [analytics]);
  const sortLabel = t(`markets.sort.${sort}` as const);

  const openStock = useCallback(
    (symbol: string) => {
      const route = { pathname: '/markets/[symbol]', params: { symbol } } as const;
      if (sizeClass === 'expanded') router.replace(route);
      else router.push(route);
    },
    [router, sizeClass],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={SCREEN_EDGES}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Stack gap={16}>
          <Stack gap={4}>
            <Text variant="titleLg" heading={1}>
              {t('markets.title')}
            </Text>
            <Text variant="caption" tone="secondary">
              {t('markets.subtitle')}
            </Text>
            <Text variant="caption" tone="muted">
              {t('common.simulatedMarket')}
            </Text>
          </Stack>
          {(stocks.data || stocks.isError) && (
            <ConnectionStatus
              status={connectionStatus(socket, Boolean(stocks.data))}
              message={
                socket === 'connected'
                  ? t('common.connection.delayed', { time: t('common.connection.refreshing') })
                  : t('common.connection.reconnecting')
              }
              retry={{ label: t('common.retry'), onPress: () => void stocks.refetch() }}
            />
          )}
          <Input
            label={t('markets.search.placeholder')}
            hideLabel
            type="search"
            value={query}
            onChange={setQuery}
            placeholder={t('markets.search.placeholder')}
            clearLabel={t('markets.search.clear')}
          />
          <Stack direction="row" justify="between" align="center" gap={8}>
            <Text variant="label" tone="secondary">
              {t('markets.sort.title')}: {sortLabel}
            </Text>
            <Button
              variant="ghost"
              size="sm"
              icon="sort"
              label={t('markets.sort.title')}
              onPress={() => setSortOpen(true)}
            />
          </Stack>
          {stocks.isPending ? (
            <Stack gap={8} testID="markets-loading">
              {[0, 1, 2, 3, 4].map((index) => (
                <StockRowSkeleton key={index} testID={`market-skeleton-${index}`} />
              ))}
            </Stack>
          ) : stocks.isError ? (
            <ErrorState
              title={t('errors.markets')}
              body={t('errors.checkConnection')}
              action={{ label: t('common.retry'), onPress: () => void stocks.refetch() }}
              layout="page"
              testID="markets-error"
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon="noResults"
              title={query ? t('markets.search.empty', { query }) : t('markets.search.emptyHint')}
              body={query ? t('markets.search.emptyHint') : undefined}
              layout="page"
              testID="markets-empty"
            />
          ) : (
            <List accessibilityLabel={t('markets.pane.list')} testID="markets-list">
              {items.map((item) => (
                <MarketRow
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
                  stale={socket !== 'connected'}
                />
              ))}
            </List>
          )}
        </Stack>
      </ScrollView>
      <Dialog
        open={sortOpen}
        onClose={() => setSortOpen(false)}
        closeLabel={t('common.close')}
        title={t('markets.sort.title')}
        icon="sort"
      >
        <SegmentedControl
          accessibilityLabel={t('markets.sort.title')}
          options={SORTS.map((value) => ({ value, label: t(`markets.sort.${value}` as const) }))}
          value={sort}
          onChange={(value) => {
            setSort(value);
            setSortOpen(false);
          }}
        />
      </Dialog>
    </SafeAreaView>
  );
}

function MarketRow({
  item,
  saved,
  disabled,
  onToggle,
  onPress,
  stale,
}: {
  item: NonNullable<ReturnType<typeof useStocks>['data']>['items'][number];
  saved: boolean;
  disabled: boolean;
  onToggle: () => void;
  onPress: () => void;
  stale: boolean;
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
      testID={`market-row-${item.stock.symbol}`}
    />
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  content: { padding: 20 },
});
