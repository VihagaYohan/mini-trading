import {
  createQuoteStream,
  selectQuote,
  type quotesReducer,
  type MarketSocket,
  type QuoteStreamStatus,
} from '@mini/core/market';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPageSync } from '@mini/core/page-client';
import { useQueryClient } from '@tanstack/react-query';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';

import { appConfig } from '@/config';

export type SocketStatus = 'disconnected' | 'connecting' | 'connected';
type RootState = { quotes: ReturnType<typeof quotesReducer> };
type Subscription = readonly string[];
type SocketContextValue = {
  status: SocketStatus;
  subscribe: (key: string, symbols: Subscription) => () => void;
  /** Keeps the socket open for CMS publishes while a page is on screen. Returns the release. */
  listen: () => () => void;
};

const SocketContext = createContext<SocketContextValue>({
  status: 'disconnected',
  subscribe: () => () => {},
  listen: () => () => {},
});

function statusOf(status: QuoteStreamStatus): SocketStatus {
  if (status === 'live') return 'connected';
  if (status === 'connecting' || status === 'reconnecting') return 'connecting';
  return 'disconnected';
}

function browserSocket(url: string): MarketSocket {
  return new WebSocket(url) as unknown as MarketSocket;
}

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  // CMS publishes arrive on the quotes socket and refetch the affected page.
  const pageSync = useMemo(() => createPageSync(queryClient), [queryClient]);
  const [status, setStatus] = useState<SocketStatus>('disconnected');
  const stream = useRef<ReturnType<typeof createQuoteStream> | null>(null);
  const subscriptions = useRef(new Map<string, Subscription>());
  const listeners = useRef(0);

  const syncSubscriptions = useCallback(() => {
    const symbols = new Set<string>();
    for (const list of subscriptions.current.values())
      for (const symbol of list) symbols.add(symbol);
    stream.current?.setSymbols([...symbols]);
  }, []);

  useEffect(() => {
    if (!appConfig.wsUrl) return undefined;
    const quoteStream = createQuoteStream({
      open: () => browserSocket(appConfig.wsUrl!),
      now: Date.now,
      after: (ms, run) => {
        const timer = window.setTimeout(run, ms);
        return () => window.clearTimeout(timer);
      },
      dispatch,
      onLayoutUpdated: pageSync.onLayoutUpdated,
      onStatus: (next) => {
        pageSync.onStatus(next);
        setStatus(statusOf(next));
      },
    });
    stream.current = quoteStream;
    quoteStream.setListening(listeners.current > 0);
    syncSubscriptions();
    return () => {
      quoteStream.stop();
      stream.current = null;
      setStatus('disconnected');
    };
  }, [dispatch, pageSync, syncSubscriptions]);

  const subscribe = useCallback(
    (key: string, symbols: Subscription) => {
      subscriptions.current.set(key, symbols);
      syncSubscriptions();
      return () => {
        subscriptions.current.delete(key);
        syncSubscriptions();
      };
    },
    [syncSubscriptions],
  );

  const listen = useCallback(() => {
    listeners.current += 1;
    stream.current?.setListening(true);
    return () => {
      listeners.current -= 1;
      stream.current?.setListening(listeners.current > 0);
    };
  }, []);

  const value = useMemo(() => ({ status, subscribe, listen }), [status, subscribe, listen]);
  return <SocketContext value={value}>{children}</SocketContext>;
}

/** For a CMS page: while mounted, a publish reaches it even when it shows no stocks. */
export function usePageListening() {
  const { listen } = useContext(SocketContext);
  useEffect(listen, [listen]);
}

export function useSocketStatus() {
  return useContext(SocketContext).status;
}

export function useQuoteSubscription(symbols: Subscription) {
  const { subscribe } = useContext(SocketContext);
  const key = useId();
  // Keyed by the symbols, not the array: a caller that builds a new array on every render
  // (every tick) would otherwise unsubscribe and resubscribe, and with no other subscriber
  // the socket closes and reopens in a loop.
  const joined = symbols.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `joined` stands for `symbols`.
  useEffect(() => subscribe(key, symbols), [key, joined, subscribe]);
}

/** Several symbols at once; re-renders only when one of their quotes changes. */
export function useLiveQuotes(symbols: readonly string[]) {
  return useSelector(
    (state: RootState) => symbols.map((symbol) => selectQuote(state, symbol)),
    shallowEqual,
  );
}

export function useLiveQuote(symbol: string) {
  return useSelector((state: RootState) => selectQuote(state, symbol));
}
