import {
  executePageAction,
  PageRenderer,
  type PageActionEvent,
  type PageWidgetContext,
} from '@mini/core/page';
import { usePage } from '@mini/core/page-client';
import { buildPath } from '@mini/contracts';
import { quoteChangeOf, useStocks } from '@mini/core/market';
import { formatPercentChange, formatPrice, formatPriceChange } from '@mini/core/i18n';
import { FeatureFlagsContext } from '@mini/core/flags';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  List,
  MarketSummaryCard,
  Skeleton,
  Stack,
  StockRow,
  Text,
} from '@sarwa/ui';
import { darkTheme, lightTheme } from '@sarwa/tokens';
import { useCallback, useContext, useMemo, type ReactElement } from 'react';
import { Linking, ScrollView, StyleSheet, useColorScheme, View as NativeView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { useMarketClient } from '@/providers/market';
import { usePageClient } from '@/providers/page';
import { useQuoteSubscription, usePageListening } from '@/providers/socket';
import { useSession } from '@/providers/session';
import { useWatchlist, useWatchlistClient, useWatchlistToggle } from '@/providers/watchlist';
import { SCREEN_EDGES } from '@/shell/edges';

type View = ReactElement;

export function CmsHomeScreen({ fallback }: { fallback: ReactElement }) {
  const { locale, t } = useAppI18n();
  const pageClient = usePageClient();
  const flags = useContext(FeatureFlagsContext);
  const analytics = useAnalytics();
  const session = useSession();
  const watchlistClient = useWatchlistClient();
  const watchlist = useWatchlist(watchlistClient);
  const toggle = useWatchlistToggle(watchlistClient);
  const saved = useMemo(
    () => new Set(watchlist.data?.items.map((item) => item.symbol)),
    [watchlist.data],
  );
  // The last good page stays on screen when the CMS cannot be reached.
  const page = usePage(pageClient, 'home');
  usePageListening();

  const onAction = useCallback(
    ({ action, event, sectionId }: PageActionEvent) => {
      analytics.track('cms_action_triggered', { event, sectionId, action: action.type });
      executePageAction(action, {
        navigate: (route) => router.push(buildPath(route) as never),
        openStock: (symbol) => router.push(`/markets/${symbol}` as never),
        toggleWatchlist: (symbol) => toggle.mutate({ symbol, enabled: !saved.has(symbol) }),
        openUrl: (url) => void Linking.openURL(url),
      });
    },
    [analytics, saved, toggle],
  );

  const renderer = useMemo(() => new PageRenderer<View>(createWidgets()), []);
  const rendered = useMemo(() => {
    if (!page.data) return null;
    return renderer.render(
      page.data,
      {
        locale,
        audience: session.status === 'signed_in' ? 'signedIn' : 'guests',
        flags,
        route: { name: 'home' },
      },
      { onAction },
    );
  }, [flags, locale, onAction, page.data, renderer, session.status]);

  if (page.isPending) return <CmsHomeLoading />;
  // An unreachable CMS keeps the last good page; any other error falls back to the built-in screen.
  if ((page.isError && !page.isFallback) || !rendered || rendered.status !== 'ok') return fallback;

  return (
    <SafeAreaView style={styles.safeArea} edges={SCREEN_EDGES}>
      <ScrollView contentContainerStyle={styles.content} testID="cms-home">
        <Stack gap={24}>
          <Stack gap={4}>
            <Text variant="titleLg" heading={1}>
              {rendered.page.title[locale]}
            </Text>
            <Text variant="caption" tone="secondary">
              {t('common.disclaimer')}
            </Text>
          </Stack>
          {rendered.sections.map(({ id, view }) => (
            <NativeView key={id}>{view}</NativeView>
          ))}
          {rendered.sections.length === 0 && (
            <EmptyState
              layout="page"
              icon="info"
              title={t('errors.generic')}
              body={t('errors.checkConnection')}
            />
          )}
        </Stack>
      </ScrollView>
    </SafeAreaView>
  );
}

function CmsHomeLoading() {
  return (
    <SafeAreaView style={styles.safeArea} edges={SCREEN_EDGES}>
      <ScrollView contentContainerStyle={styles.content} testID="cms-home-loading">
        <Stack gap={16}>
          <Skeleton width="35%" height={32} />
          <Skeleton shape="block" height={180} />
          <Skeleton shape="block" height={140} />
        </Stack>
      </ScrollView>
    </SafeAreaView>
  );
}

function createWidgets() {
  return {
    heroBanner: (context: PageWidgetContext) => <CmsHero context={context} />,
    promoCard: (context: PageWidgetContext) => <CmsPromo context={context} />,
    richText: (context: PageWidgetContext) => <CmsRichText context={context} />,
    sectionHeader: (context: PageWidgetContext) => <CmsSectionHeader context={context} />,
    divider: () => <CmsDivider />,
    spacer: (context: PageWidgetContext) => <NativeView style={spacerStyle(spacerSize(context))} />,
    stockCarousel: (context: PageWidgetContext) => <CmsStockList context={context} />,
    marketMovers: (context: PageWidgetContext) => <CmsStockList context={context} />,
    watchlistSummary: (context: PageWidgetContext) => <CmsStockList context={context} />,
    marketSummary: (context: PageWidgetContext) => <CmsMarketSummary context={context} />,
  };
}

function CmsHero({ context }: { context: PageWidgetContext }) {
  const title = textProp(context, 'title');
  const body = textProp(context, 'body');
  const cta = textProp(context, 'ctaLabel');
  return (
    <Card variant="brand" padding={24}>
      <Stack gap={16}>
        <Badge label={context.section.widget} tone="outline" />
        <Stack gap={8}>
          <Text variant="titleLg" heading={2} tone="onBrandSurface">
            {title}
          </Text>
          {body && <Text tone="onBrandSurface">{body}</Text>}
        </Stack>
        {cta && (
          <Button label={cta} variant="secondary" onPress={() => context.trigger('onCtaPress')} />
        )}
      </Stack>
    </Card>
  );
}

function CmsDivider() {
  const theme = useColorScheme() === 'dark' ? darkTheme : lightTheme;
  return <NativeView style={[styles.divider, { backgroundColor: theme.color.borderSubtle }]} />;
}

function CmsPromo({ context }: { context: PageWidgetContext }) {
  const title = textProp(context, 'title');
  const body = textProp(context, 'body');
  const cta = textProp(context, 'ctaLabel');
  return (
    <Card variant="raised">
      <Stack gap={12}>
        <Badge label={context.section.widget} tone="info" />
        {title && (
          <Text variant="titleMd" heading={2}>
            {title}
          </Text>
        )}
        {body && <Text tone="secondary">{body}</Text>}
        {cta && (
          <Button label={cta} variant="secondary" onPress={() => context.trigger('onCtaPress')} />
        )}
      </Stack>
    </Card>
  );
}

function CmsRichText({ context }: { context: PageWidgetContext }) {
  return (
    <Card>
      <Text>{localizedProp(context, 'markdown') ?? ''}</Text>
    </Card>
  );
}

function CmsSectionHeader({ context }: { context: PageWidgetContext }) {
  const title = textProp(context, 'title');
  const cta = textProp(context, 'ctaLabel');
  return (
    <Stack direction="row" justify="between" align="center" gap={12}>
      <Text variant="titleMd" heading={2}>
        {title}
      </Text>
      {cta && (
        <Button
          label={cta}
          size="sm"
          variant="ghost"
          onPress={() => context.trigger('onCtaPress')}
        />
      )}
    </Stack>
  );
}

function CmsMarketSummary({ context }: { context: PageWidgetContext }) {
  const { t } = useAppI18n();
  const stocks = useStocks(useMarketClient());
  const item = stocks.data?.items[0];
  const change = item && quoteChangeOf(item.quote);
  const changeText = change
    ? `${formatPriceChange(change.absolute)} (${formatPercentChange(change.ratio)})`
    : '';
  const spoken = change
    ? t(
        `home.summary.spoken${change.direction === 'up' ? 'Up' : change.direction === 'down' ? 'Down' : 'Flat'}` as const,
        {
          name: t('home.simulatedIndex'),
          value: item ? formatPrice(item.quote.price) : '',
          percent: formatPercentChange(change.ratio),
        },
      )
    : '';
  return (
    <MarketSummaryCard
      title={textProp(context, 'title') ?? t('home.marketOverview')}
      subtitle={`${t('home.simulatedIndex')} · ${t('common.simulatedMarket')}`}
      valueText={item ? formatPrice(item.quote.price) : ''}
      direction={change?.direction ?? 'flat'}
      changeText={changeText}
      changeLabel={spoken}
      prices={item?.sparkline ?? []}
      loading={stocks.isPending}
      onPress={() => context.trigger('onPress')}
      accessibilityLabel={spoken}
      testID="cms-market-summary"
    />
  );
}

function CmsStockList({ context }: { context: PageWidgetContext }) {
  const { t } = useAppI18n();
  const stocks = useStocks(useMarketClient());
  const watchlistClient = useWatchlistClient();
  const watchlist = useWatchlist(watchlistClient);
  const toggle = useWatchlistToggle(watchlistClient);
  const saved = useMemo(
    () => new Set(watchlist.data?.items.map((item) => item.symbol)),
    [watchlist.data],
  );
  const items = useMemo(() => {
    const all = stocks.data?.items ?? [];
    const data = context.dataSource;
    if (!data || data.source === 'marketSummary') return all.slice(0, 5);
    if (data.source === 'watchlist') {
      return all.filter((item) => saved.has(item.stock.symbol)).slice(0, data.params.limit);
    }
    if (data.source === 'topMovers') {
      const direction = data.params.direction;
      const limit = data.params.limit;
      return [...all]
        .sort((a, b) => {
          const difference = quoteChangeOf(a.quote).ratio - quoteChangeOf(b.quote).ratio;
          return direction === 'losers' ? difference : -difference;
        })
        .filter(
          (item) =>
            !direction ||
            quoteChangeOf(item.quote).direction === (direction === 'gainers' ? 'up' : 'down'),
        )
        .slice(0, limit);
    }
    if (data.source === 'featuredStocks') {
      const symbols = new Set(data.params.symbols);
      return all.filter((item) => symbols.has(item.stock.symbol));
    }
    return all.slice(0, 5);
  }, [context.dataSource, saved, stocks.data]);
  const symbols = useMemo(() => items.map((item) => item.stock.symbol), [items]);
  useQuoteSubscription(symbols);
  if (stocks.isPending)
    return (
      <Card>
        <Skeleton height={120} />
      </Card>
    );
  if (stocks.isError) {
    return (
      <ErrorState title={t('errors.generic')} body={t('errors.checkConnection')} layout="page" />
    );
  }
  if (!items.length) {
    return (
      <EmptyState
        icon="noResults"
        title={t('markets.search.emptyHint')}
        body={t('markets.search.emptyHint')}
        layout="page"
      />
    );
  }
  return (
    <Stack gap={12}>
      {textProp(context, 'title') && (
        <Text variant="titleMd" heading={2}>
          {textProp(context, 'title')}
        </Text>
      )}
      <List accessibilityLabel={textProp(context, 'title') ?? 'CMS stock list'}>
        {items.map((item) => {
          const change = quoteChangeOf(item.quote);
          const symbol = item.stock.symbol;
          return (
            <StockRow
              key={symbol}
              symbol={symbol}
              name={item.stock.name}
              logoUrl={item.stock.logoUrl}
              price={item.quote.price}
              priceText={formatPrice(item.quote.price)}
              direction={change.direction}
              changeText={formatPercentChange(change.ratio)}
              sparkline={item.sparkline}
              accessibilityLabel={`${symbol}, ${item.stock.name}, ${formatPrice(item.quote.price)}`}
              onPress={() => context.trigger('onItemPress', symbol)}
              star={{
                saved: saved.has(symbol),
                onToggle: () => toggle.mutate({ symbol, enabled: !saved.has(symbol) }),
                accessibilityLabel: t('watchlist.starLabel', { symbol }),
                disabled: toggle.isPending,
              }}
              testID={`cms-stock-row-${symbol}`}
            />
          );
        })}
      </List>
    </Stack>
  );
}

function spacerSize(context: PageWidgetContext) {
  const props = context.section.props as { size?: 'sm' | 'md' | 'lg' };
  return props.size ?? 'md';
}

function textProp(context: PageWidgetContext, key: string) {
  return localizedProp(context, key);
}

function localizedProp(context: PageWidgetContext, key: string) {
  const value = (context.section.props as Record<string, unknown>)[key];
  if (!value || typeof value !== 'object') return undefined;
  const localized = value as Record<string, unknown>;
  const text = localized[context.locale];
  return typeof text === 'string' ? text : undefined;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { padding: 20, paddingBottom: 32 },
  divider: { height: StyleSheet.hairlineWidth },
  spacerSm: { height: 8 },
  spacerMd: { height: 16 },
  spacerLg: { height: 32 },
});

function spacerStyle(size: 'sm' | 'md' | 'lg') {
  return size === 'sm' ? styles.spacerSm : size === 'lg' ? styles.spacerLg : styles.spacerMd;
}
