import { useStocks } from '@mini/core/market';
import { createWidgetRegistry, type PageWidgetServices } from '@mini/core/page-widgets';
import { useSizeClass } from '@mini/core/size';
import {
  Divider,
  HeroBanner,
  MarketMovers,
  MarketSummaryCard,
  PromoCard,
  RichText,
  SectionHeader,
  Spacer,
  StockCard,
  StockCards,
  StockList,
  StockRow,
} from '@sarwa/ui';
import { useCallback, useMemo, useRef } from 'react';
import { Linking } from 'react-native';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { useMarketClient } from '@/providers/market';
import {
  useLiveQuote,
  useLiveQuotes,
  useQuoteSubscription,
  useSocketStatus,
} from '@/providers/socket';
import { useWatchlist, useWatchlistClient, useWatchlistToggle } from '@/providers/watchlist';

/** The widgets of this app: `@sarwa/ui` views. The bindings that feed them live in core. */
export const views = {
  HeroBanner,
  PromoCard,
  RichText,
  SectionHeader,
  Divider,
  Spacer,
  StockList,
  StockCards,
  MarketMovers,
  MarketSummaryCard,
  StockRow,
  StockCard,
};

/** The saved stocks, and a toggle that adds or removes one. */
export function useSavedStocks() {
  const client = useWatchlistClient();
  const watchlist = useWatchlist(client);
  const toggle = useWatchlistToggle(client);
  const saved = useMemo(
    () => new Set(watchlist.data?.items.map((item) => item.symbol)),
    [watchlist.data],
  );
  // Stable, so screens can keep it in their memos: it reads the latest state when called.
  const latest = useRef({ saved, mutate: toggle.mutate });
  latest.current = { saved, mutate: toggle.mutate };
  const toggleSymbol = useCallback((symbol: string) => {
    const { saved: now, mutate } = latest.current;
    mutate({ symbol, enabled: !now.has(symbol) });
  }, []);
  return { saved, toggle: toggleSymbol, pending: toggle.isPending };
}

const services: Omit<PageWidgetServices, 'onSectionError'> = {
  useI18n: useAppI18n,
  useStocks: () => useStocks(useMarketClient()),
  useWatchlist: useSavedStocks,
  useLiveQuote,
  useLiveQuotes,
  useQuoteSubscription,
  usePricesStale: () => useSocketStatus() !== 'connected',
  useSizeClass,
  openUrl: (url) => void Linking.openURL(url),
};

/** One registry for the app's lifetime; a section that throws is reported, not shown. */
export function useWidgetRegistry() {
  const analytics = useAnalytics();
  return useMemo(
    () =>
      createWidgetRegistry(views, {
        ...services,
        onSectionError: (error, sectionId) =>
          analytics.track('cms_section_failed', { sectionId, message: String(error) }),
      }),
    [analytics],
  );
}
