import { chartPointsOf, quoteChangeOf, useHistory, useStock } from '@mini/core/market';
import { useEffect, useMemo, useState } from 'react';

import { useAnalytics } from '@/providers/analytics';
import { useMarketClient } from '@/providers/market';
import { useLiveQuote, useQuoteSubscription, useSocketStatus } from '@/providers/socket';
import { useWatchlist, useWatchlistClient, useWatchlistToggle } from '@/providers/watchlist';

export type ChartRange = '1D' | '1W' | '1M' | '1Y' | '5Y';

/**
 * Everything the stock screen shows, from the API, the live socket and the watchlist.
 * The screen only lays it out.
 */
export function useStockDetail(symbol: string) {
  const analytics = useAnalytics();
  const client = useMarketClient();
  const watchlistClient = useWatchlistClient();
  const stock = useStock(client, symbol);
  const [range, setRangeState] = useState<ChartRange>('1D');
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

  const quote = live ?? stock.data?.quote;
  const change = quote && quoteChangeOf(quote);
  const saved = Boolean(watchlist.data?.items.some((item) => item.symbol === symbol));
  const points = useMemo(() => chartPointsOf(history.data?.candles ?? []), [history.data]);

  return {
    stock,
    history,
    detail: stock.data,
    quote,
    change,
    points,
    range,
    setRange: (next: ChartRange) => {
      setRangeState(next);
      analytics.track('range_changed', { symbol, range: next });
    },
    socket,
    /** A price from the API, not yet confirmed by the socket. */
    stale: Boolean(quote) && (socket !== 'connected' || !live),
    star: {
      saved,
      onToggle: () => toggle.mutate({ symbol, enabled: !saved }),
      disabled: toggle.isPending || !symbol,
    },
  };
}

export type StockDetail = ReturnType<typeof useStockDetail>;
