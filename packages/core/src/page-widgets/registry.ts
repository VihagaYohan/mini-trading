import {
  parseRichText,
  type Locale,
  type Quote,
  type SectionOf,
  type StockListItem,
  type WidgetName,
} from '@mini/contracts';
import {
  Component,
  createElement as h,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import type { I18n } from '../i18n';
import {
  formatPercentChange,
  formatPoints,
  formatPointsChange,
  formatPrice,
  formatPriceChange,
} from '../i18n/format';
import { priceIndexOf } from '../market/price-index';
import { quoteChangeOf } from '../market/presentation';
import type { PageWidgetContext, PageWidgetRegistry } from '../page';
import type { SizeClass } from '../size';
import { selectSectionStocks, type MoversDirection } from './select';
import type { PageWidgetViews, SectionErrorProps, StockRowViewProps } from './views';

/** Hooks and handlers of the app. Injected, so core stays free of React Native and the DOM. */
export interface PageWidgetServices {
  useI18n(): { t: I18n['t']; locale: Locale };
  /** The one market list every stock section reads. */
  useStocks(): {
    data?: { items: readonly StockListItem[] };
    isPending: boolean;
    isError: boolean;
    isRefetching: boolean;
    refetch(): unknown;
  };
  useWatchlist(): { saved: ReadonlySet<string>; toggle(symbol: string): void; pending: boolean };
  useLiveQuote(symbol: string): Quote | undefined;
  /** Live quotes of several stocks, in the same order; one update per flush, not per stock. */
  useLiveQuotes(symbols: readonly string[]): readonly (Quote | undefined)[];
  /** Live prices for these symbols while the caller is mounted. */
  useQuoteSubscription(symbols: readonly string[]): void;
  /** True while the price stream is down: prices on screen may be old. */
  usePricesStale(): boolean;
  useSizeClass(): SizeClass;
  openUrl(url: string): void;
  /** A section that threw while rendering. It disappears; the rest of the page stays. */
  onSectionError?(error: unknown, sectionId: string): void;
}

type Context<W extends WidgetName> = PageWidgetContext & { section: SectionOf<W> };
type Bindings = { views: PageWidgetViews; services: PageWidgetServices };

/**
 * The `PageRenderer` registry for the widgets this release can show. Each section renders inside
 * its own error boundary: one that fails never takes the page down. Widgets not listed here are
 * skipped by the renderer (`unregisteredWidget`).
 */
export function createWidgetRegistry(
  views: PageWidgetViews,
  services: PageWidgetServices,
): PageWidgetRegistry<ReactElement> {
  const deps = { views, services };
  const bind =
    <W extends WidgetName>(Binding: (props: Bindings & { context: Context<W> }) => ReactNode) =>
    (context: PageWidgetContext) =>
      h(
        SectionBoundary,
        {
          // A new publish of the page tries a failed section again.
          resetKey: context.page.version,
          onError: (error: unknown) => services.onSectionError?.(error, context.section.id),
        },
        h(Binding, { ...deps, context: context as Context<W> }),
      );
  return {
    heroBanner: bind(HeroBinding),
    promoCard: bind(PromoBinding),
    richText: bind(RichTextBinding),
    sectionHeader: bind(SectionHeaderBinding),
    divider: bind(({ views }) => h(views.Divider)),
    spacer: bind<'spacer'>(({ views, context }) =>
      h(views.Spacer, { size: context.section.props.size }),
    ),
    stockCarousel: bind(StockCarouselBinding),
    watchlistSummary: bind(WatchlistBinding),
    marketMovers: bind(MoversBinding),
    marketSummary: bind(MarketSummaryBinding),
  };
}

class SectionBoundary extends Component<
  { resetKey: unknown; onError: (error: unknown) => void; children?: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidUpdate(previous: { resetKey: unknown }) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }
  override componentDidCatch(error: unknown) {
    this.props.onError(error);
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The action of an event, or nothing when the CMS set none: no control that does nothing. */
function action(context: PageWidgetContext, event: string, label: string | undefined) {
  const actions = context.section.actions as Record<string, unknown>;
  if (!label || !actions[event]) return undefined;
  return { label, onPress: () => context.trigger(event) };
}

function HeroBinding({ views, services, context }: Bindings & { context: Context<'heroBanner'> }) {
  const { locale } = services.useI18n();
  const { title, body, image, ctaLabel } = context.section.props;
  return h(views.HeroBanner, {
    title: title[locale],
    body: body?.[locale],
    image: image && { url: image.url, alt: image.alt[locale] },
    action: action(context, 'onCtaPress', ctaLabel?.[locale]),
    // The screen's title is the level 1 heading.
    headingLevel: 2,
    testID: `cms-${context.section.id}`,
  });
}

function PromoBinding({ views, services, context }: Bindings & { context: Context<'promoCard'> }) {
  const { locale } = services.useI18n();
  const { title, body, image, ctaLabel, tone } = context.section.props;
  const base = {
    title: title[locale],
    body: body?.[locale],
    image: image && { url: image.url, alt: image.alt[locale] },
    tone,
    testID: `cms-${context.section.id}`,
  };
  // The whole card leads somewhere when the CMS set `onPress`; else its button does, if any.
  return context.section.actions.onPress
    ? h(views.PromoCard, {
        ...base,
        onPress: () => context.trigger('onPress'),
        ctaLabel: ctaLabel?.[locale],
      })
    : h(views.PromoCard, { ...base, action: action(context, 'onCtaPress', ctaLabel?.[locale]) });
}

function RichTextBinding({
  views,
  services,
  context,
}: Bindings & { context: Context<'richText'> }) {
  const { locale } = services.useI18n();
  const markdown = context.section.props.markdown[locale];
  const blocks = useMemo(() => parseRichText(markdown), [markdown]);
  return h(views.RichText, {
    blocks,
    onLinkPress: services.openUrl,
    testID: `cms-${context.section.id}`,
  });
}

function SectionHeaderBinding({
  views,
  services,
  context,
}: Bindings & { context: Context<'sectionHeader'> }) {
  const { locale } = services.useI18n();
  const { title, ctaLabel } = context.section.props;
  return h(views.SectionHeader, {
    title: title[locale],
    action: action(context, 'onCtaPress', ctaLabel?.[locale]),
    testID: `cms-${context.section.id}`,
  });
}

type StockSection = Context<'stockCarousel' | 'watchlistSummary' | 'marketMovers'>;

/** The stocks of one section, live prices for exactly those, and the texts every list needs. */
function useSectionStocks(
  { services }: Bindings,
  context: StockSection,
  direction?: MoversDirection,
) {
  const { t, locale } = services.useI18n();
  const stocks = services.useStocks();
  const watchlist = services.useWatchlist();
  const items = useMemo(
    () =>
      selectSectionStocks(context.dataSource, stocks.data?.items ?? [], watchlist.saved, direction),
    [context.dataSource, direction, stocks.data, watchlist.saved],
  );
  const symbols = useMemo(() => items.map((item) => item.stock.symbol), [items]);
  services.useQuoteSubscription(symbols);
  const error: SectionErrorProps | undefined =
    stocks.isError && !stocks.data
      ? {
          title: t('errors.section'),
          body: t('errors.checkConnection'),
          retryLabel: t('common.retry'),
          onRetry: () => void stocks.refetch(),
          retrying: stocks.isRefetching,
        }
      : undefined;
  const title = context.section.props.title?.[locale];
  return {
    items,
    symbols,
    bySymbol: useMemo(() => new Map(items.map((item) => [item.stock.symbol, item])), [items]),
    group: {
      header: title ? { title } : undefined,
      accessibilityLabel: title ?? t('home.allStocks'),
      loading: stocks.isPending,
      loadingLabel: t('common.loading'),
      error,
      testID: `cms-${context.section.id}`,
    },
  };
}

/** One stock with its live price. Only this re-renders on a tick (rule 9). */
function useLiveStock(services: PageWidgetServices, item: StockListItem) {
  const { t } = services.useI18n();
  const live = services.useLiveQuote(item.stock.symbol);
  const stale = services.usePricesStale();
  const quote = live ?? item.quote;
  const change = quoteChangeOf(quote);
  const priceText = formatPrice(quote.price);
  const changeText = formatPercentChange(change.ratio);
  return {
    symbol: item.stock.symbol,
    price: quote.price,
    priceText,
    direction: change.direction,
    changeText,
    stale,
    accessibilityLabel: t(`stock.spoken.${change.direction}` as const, {
      symbol: item.stock.symbol,
      name: item.stock.name,
      price: priceText,
      percent: changeText,
    }),
  };
}

function LiveRow({
  views,
  services,
  item,
  onPress,
}: Bindings & { item: StockListItem; onPress: () => void }) {
  const { t } = services.useI18n();
  const watchlist = services.useWatchlist();
  const symbol = item.stock.symbol;
  const props: StockRowViewProps = {
    ...useLiveStock(services, item),
    name: item.stock.name,
    logoUrl: item.stock.logoUrl,
    sparkline: item.sparkline,
    star: {
      saved: watchlist.saved.has(symbol),
      onToggle: () => watchlist.toggle(symbol),
      accessibilityLabel: t('watchlist.starLabel', { symbol }),
      disabled: watchlist.pending,
    },
    onPress,
    testID: `cms-stock-${symbol}`,
  };
  return h(views.StockRow, props);
}

function LiveCard({
  views,
  services,
  item,
  onPress,
}: Bindings & { item: StockListItem; onPress: () => void }) {
  return h(views.StockCard, {
    ...useLiveStock(services, item),
    onPress,
    testID: `cms-stock-${item.stock.symbol}`,
  });
}

function rowRenderer(
  deps: Bindings,
  context: PageWidgetContext,
  bySymbol: ReadonlyMap<string, StockListItem>,
  Row: (props: Bindings & { item: StockListItem; onPress: () => void }) => ReactNode,
) {
  return (symbol: string) => {
    const item = bySymbol.get(symbol);
    return item
      ? h(Row, {
          ...deps,
          key: symbol,
          item,
          onPress: () => context.trigger('onItemPress', symbol),
        })
      : null;
  };
}

function WatchlistBinding(props: Bindings & { context: Context<'watchlistSummary'> }) {
  const { views, services, context } = props;
  const { t } = services.useI18n();
  const { symbols, bySymbol, group } = useSectionStocks(props, context);
  return h(views.StockList, {
    ...group,
    symbols,
    renderItem: rowRenderer(props, context, bySymbol, LiveRow),
    empty: { icon: 'star', title: t('watchlist.empty.title'), body: t('watchlist.empty.body') },
  });
}

function StockCarouselBinding(props: Bindings & { context: Context<'stockCarousel'> }) {
  const { views, services, context } = props;
  const sizeClass = services.useSizeClass();
  const { symbols, bySymbol, group } = useSectionStocks(props, context);
  const columns = context.layout?.[sizeClass]?.columns as 1 | 2 | 3 | 4 | undefined;
  return h(views.StockCards, {
    ...group,
    symbols,
    columns,
    renderItem: rowRenderer(props, context, bySymbol, LiveCard),
  });
}

function MoversBinding(props: Bindings & { context: Context<'marketMovers'> }) {
  const { views, services, context } = props;
  const { t } = services.useI18n();
  // The editor's direction, until the user picks a tab; a publish that changes it wins again.
  const initial = context.section.data.params.direction ?? 'gainers';
  const [picked, setPicked] = useState<{ from: MoversDirection; value: MoversDirection }>();
  const direction = picked?.from === initial ? picked.value : initial;
  const setDirection = (value: MoversDirection) => setPicked({ from: initial, value });
  const { symbols, bySymbol, group } = useSectionStocks(props, context, direction);
  const { header, testID, ...list } = group;
  return h(views.MarketMovers, {
    header: header ?? { title: t('home.topMovers') },
    tabs: [
      { value: 'gainers', label: t('home.gainers') },
      { value: 'losers', label: t('home.losers') },
    ],
    tabsLabel: header?.title ?? t('home.topMovers'),
    direction,
    onDirectionChange: setDirection,
    list: {
      ...list,
      accessibilityLabel: t(direction === 'gainers' ? 'home.gainers' : 'home.losers'),
      symbols,
      renderItem: rowRenderer(props, context, bySymbol, LiveRow),
    },
    testID,
  });
}

function MarketSummaryBinding({
  views,
  services,
  context,
}: Bindings & { context: Context<'marketSummary'> }) {
  const { t, locale } = services.useI18n();
  const stocks = services.useStocks();
  const items = stocks.data?.items;
  const symbols = useMemo(() => items?.map(({ stock }) => stock.symbol) ?? [], [items]);
  services.useQuoteSubscription(symbols);
  const live = services.useLiveQuotes(symbols);
  // The design's "Mini 500": every simulated stock, price-weighted.
  const index = items ? priceIndexOf(items, live) : undefined;
  const change = index
    ? quoteChangeOf({ price: index.value, previousClose: index.previousClose })
    : undefined;
  const name = t('home.indexName');
  const value = index ? formatPoints(index.value) : '';
  const percent = change ? formatPercentChange(change.ratio) : '';
  const word = { up: 'Up', down: 'Down', flat: 'Flat' }[change?.direction ?? 'flat'];
  const spoken = t(`home.summary.spoken${word}` as 'home.summary.spokenUp', {
    name,
    value,
    percent,
  });
  const card = {
    title: context.section.props.title?.[locale] ?? t('home.marketOverview'),
    subtitle: t('home.summary.subtitle', { name, market: t('home.simulatedIndex') }),
    valueText: value,
    direction: change?.direction ?? 'flat',
    changeText: change ? `${formatPointsChange(change.absolute)} (${percent})` : '',
    changeLabel: spoken,
    prices: index?.sparkline ?? [],
    loading: stocks.isPending,
    testID: `cms-${context.section.id}`,
  };
  // Pressable only when the CMS set where it leads.
  return context.section.actions.onPress
    ? h(views.MarketSummaryCard, {
        ...card,
        onPress: () => context.trigger('onPress'),
        accessibilityLabel: spoken,
      })
    : h(views.MarketSummaryCard, card);
}
