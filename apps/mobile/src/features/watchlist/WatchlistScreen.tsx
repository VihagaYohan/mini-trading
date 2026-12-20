import { useStocks } from '@mini/core/market';
import { useSizeClass } from '@mini/core/size';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  List,
  Stack,
  StockRowSkeleton,
  Text,
  useToast,
} from '@sarwa/ui';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { useMarketClient } from '@/providers/market';
import { useSession } from '@/providers/session';
import { useQuoteSubscription, useSocketStatus } from '@/providers/socket';
import { useWatchlist, useWatchlistClient, useWatchlistToggle } from '@/providers/watchlist';
import { SCREEN_EDGES } from '@/shell/edges';
import { useScreenPadding } from '@/shell/screen-padding';

import { MarketRow, type MarketItem } from '@/components/MarketRow';

/**
 * Saved stocks with live prices, in the order they were saved. Removing one shows a toast with
 * Undo, so a mistaken tap on the star costs nothing. Guests see where their list lives.
 */
export function WatchlistScreen() {
  const padding = useScreenPadding();
  const { t } = useAppI18n();
  const router = useRouter();
  const analytics = useAnalytics();
  const sizeClass = useSizeClass();
  const session = useSession();
  const showToast = useToast();
  const stocks = useStocks(useMarketClient());
  const watchlistClient = useWatchlistClient();
  const watchlist = useWatchlist(watchlistClient);
  const toggle = useWatchlistToggle(watchlistClient);
  const socket = useSocketStatus();

  const items = useMemo(() => {
    const bySymbol = new Map(stocks.data?.items.map((item) => [item.stock.symbol, item]));
    return (watchlist.data?.items ?? []).flatMap(({ symbol }) => bySymbol.get(symbol) ?? []);
  }, [stocks.data, watchlist.data]);
  const symbols = useMemo(() => items.map(({ stock }) => stock.symbol), [items]);
  useQuoteSubscription(symbols);
  useEffect(() => {
    analytics.track('screen_viewed', { screen: 'watchlist' });
  }, [analytics]);

  const remove = useCallback(
    (item: MarketItem) => {
      const { symbol, name } = item.stock;
      // The toast waits for the removal: a failed one is rolled back, with nothing to undo.
      toggle.mutate(
        { symbol, enabled: false },
        {
          onSuccess: () =>
            showToast({
              message: t('watchlist.removed', { name }),
              tone: 'info',
              action: { label: t('common.undo'), onPress: () => void toggle.undo() },
            }),
        },
      );
    },
    [showToast, t, toggle],
  );

  const openStock = useCallback(
    (symbol: string) => {
      const route = { pathname: '/watchlist/[symbol]', params: { symbol } } as const;
      // As on Markets: on a tablet the detail pane changes in place, with no history to go back through.
      if (sizeClass === 'expanded') router.replace(route);
      else router.push(route);
    },
    [router, sizeClass],
  );

  const pending =
    watchlist.isPending || (stocks.isPending && Boolean(watchlist.data?.items.length));
  const failed = watchlist.isError || (stocks.isError && !stocks.data);

  return (
    <SafeAreaView style={styles.safeArea} edges={SCREEN_EDGES}>
      <ScrollView style={styles.scroll} contentContainerStyle={padding}>
        <Stack gap={16}>
          <Text variant="titleLg" heading={1}>
            {t('watchlist.title')}
          </Text>
          {session.status === 'guest' && (
            <Card variant="brand" testID="watchlist-guest">
              <Stack gap={12} align="start">
                <Text variant="label" tone="onBrandSurface">
                  {t('watchlist.guest')}
                </Text>
                <Button label={t('auth.signIn')} onPress={() => router.push('/sign-in')} />
              </Stack>
            </Card>
          )}
          {pending ? (
            <Stack gap={8} testID="watchlist-loading">
              {[0, 1, 2].map((index) => (
                <StockRowSkeleton key={index} />
              ))}
            </Stack>
          ) : failed ? (
            <ErrorState
              layout="page"
              title={t('errors.generic')}
              body={t('errors.checkConnection')}
              action={{
                label: t('common.retry'),
                onPress: () => {
                  void watchlist.refetch();
                  void stocks.refetch();
                },
              }}
              testID="watchlist-error"
            />
          ) : items.length === 0 ? (
            <EmptyState
              layout="page"
              icon="star"
              title={t('watchlist.empty.title')}
              body={t('watchlist.empty.body')}
              action={{
                label: t('watchlist.empty.action'),
                onPress: () => router.navigate('/markets'),
              }}
              testID="watchlist-empty"
            />
          ) : (
            <List accessibilityLabel={t('watchlist.title')} testID="watchlist-list">
              {items.map((item) => (
                <MarketRow
                  key={item.stock.symbol}
                  item={item}
                  saved
                  disabled={toggle.isPending}
                  onToggle={() => remove(item)}
                  onPress={() => openStock(item.stock.symbol)}
                  stale={socket !== 'connected'}
                  testIDPrefix="watchlist-row"
                />
              ))}
            </List>
          )}
        </Stack>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
});
