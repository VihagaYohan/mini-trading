import {
  createQuoteStream,
  quotesReducer,
  selectQuote,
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
import { AppState } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';

import { appConfig } from '@/config';

export type SocketStatus = 'disconnected' | 'connecting' | 'connected';
type RootState = { quotes: ReturnType<typeof quotesReducer> };
type Subscription = readonly string[];
type SocketContextValue = {
  status: SocketStatus;
  subscribe: (key: string, symbols: Subscription) => () => void;
};

const SocketContext = createContext<SocketContextValue>({
  status: 'disconnected',
  subscribe: () => () => {},
});

function statusOf(status: QuoteStreamStatus): SocketStatus {
  if (status === 'live') return 'connected';
  if (status === 'connecting' || status === 'reconnecting') return 'connecting';
  return 'disconnected';
}

function nativeSocket(url: string): MarketSocket {
  return new WebSocket(url) as unknown as MarketSocket;
}

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useDispatch();
  const [status, setStatus] = useState<SocketStatus>('disconnected');
  const stream = useRef<ReturnType<typeof createQuoteStream> | null>(null);
  const subscriptions = useRef(new Map<string, Subscription>());

  const syncSubscriptions = useCallback(() => {
    const symbols = new Set<string>();
    for (const list of subscriptions.current.values()) {
      for (const symbol of list) symbols.add(symbol);
    }
    stream.current?.setSymbols([...symbols]);
  }, []);

  useEffect(() => {
    if (!appConfig.wsUrl) return undefined;
    const quoteStream = createQuoteStream({
      open: () => nativeSocket(appConfig.wsUrl!),
      now: Date.now,
      after: (ms, run) => {
        const timer = setTimeout(run, ms);
        return () => clearTimeout(timer);
      },
      dispatch,
      onStatus: (next) => setStatus(statusOf(next)),
    });
    stream.current = quoteStream;
    syncSubscriptions();
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') quoteStream.wake();
    });
    return () => {
      appState.remove();
      quoteStream.stop();
      stream.current = null;
      setStatus('disconnected');
    };
  }, [dispatch, syncSubscriptions]);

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

  const value = useMemo(() => ({ status, subscribe }), [status, subscribe]);
  return <SocketContext value={value}>{children}</SocketContext>;
}

export function useSocketStatus() {
  return useContext(SocketContext).status;
}

export function useQuoteSubscription(symbols: Subscription) {
  const { subscribe } = useContext(SocketContext);
  const key = useId();
  const serialized = symbols.join('|');
  const stableSymbols = useMemo(() => symbols, [serialized]);
  useEffect(() => subscribe(key, stableSymbols), [key, stableSymbols, subscribe]);
}

export function useLiveQuote(symbol: string) {
  return useSelector((state: RootState) => selectQuote(state, symbol));
}
