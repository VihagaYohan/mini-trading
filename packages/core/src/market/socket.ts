import {
  type ClientMessage,
  MAX_SYMBOLS_PER_MESSAGE,
  parseServerMessage,
  type ServerMessage,
  symbolSchema,
  type Tick,
} from '@mini/contracts';
import { quoteActions } from './quotes';

export interface MarketSocket {
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  send(frame: string): void;
  close(): void;
}
type Cancel = () => void;
export interface QuoteDependencies {
  /** Open a fresh socket to /ws. Events arrive asynchronously. */
  open(): MarketSocket;
  now(): number;
  after(ms: number, run: () => void): Cancel;
  dispatch(action: ReturnType<typeof quoteActions.snapshot | typeof quoteActions.ticks>): void;
  onError?(error: Extract<ServerMessage, { type: 'error' }>): void;
}
const HEARTBEAT = 15000;

/** One owner supplies the complete desired set. An empty set stops all work. */
export function createQuoteStream({ open, now, after, dispatch, onError }: QuoteDependencies) {
  let wanted = new Set<string>();
  let socket: MarketSocket | undefined;
  let ready = false;
  let delay = 500;
  let retry: Cancel | undefined;
  let watchdog: Cancel | undefined;
  let flush: Cancel | undefined;
  let pending: Tick[] = [];
  const synced = new Set<string>();

  function disconnect() {
    const old = socket;
    socket = undefined;
    ready = false;
    watchdog?.();
    flush?.();
    watchdog = flush = undefined;
    pending = [];
    synced.clear();
    if (old) {
      old.onopen = old.onclose = old.onerror = old.onmessage = null;
      try {
        old.close();
      } catch {
        // Already detached. A failed platform close must not prevent recovery.
      }
    }
  }

  function recover() {
    disconnect();
    retry = after(delay, connect);
    delay = Math.min(delay * 2, 30000);
  }

  function send(message: ClientMessage) {
    if (!socket || !ready) return false;
    try {
      socket.send(JSON.stringify(message));
      return true;
    } catch {
      recover();
      return false;
    }
  }

  function change(type: 'subscribe' | 'unsubscribe', symbols: string[]) {
    for (let i = 0; i < symbols.length; i += MAX_SYMBOLS_PER_MESSAGE) {
      if (!send({ type, symbols: symbols.slice(i, i + MAX_SYMBOLS_PER_MESSAGE) })) break;
    }
  }

  function enqueue(ticks: Tick[]) {
    for (const tick of ticks) if (synced.has(tick.symbol)) pending.push(tick);
    if (!flush && pending.length)
      flush = after(250, () => {
        const batch = pending;
        pending = [];
        flush = undefined;
        if (batch.length) dispatch(quoteActions.ticks(batch));
      });
  }

  function connect() {
    retry = undefined;
    let current: MarketSocket;
    try {
      current = open();
    } catch {
      recover();
      return;
    }
    socket = current;
    let ping: number | undefined;
    function heartbeat() {
      if (socket !== current) return;
      if (!ready || ping !== undefined) {
        recover();
        return;
      }
      ping = now();
      if (send({ type: 'ping', time: ping })) watchdog = after(HEARTBEAT, heartbeat);
    }
    watchdog = after(HEARTBEAT, heartbeat);
    current.onclose = current.onerror = () => {
      if (current === socket) recover();
    };
    current.onopen = () => {
      if (current !== socket || ready) return;
      ready = true;
      watchdog?.();
      watchdog = after(HEARTBEAT, heartbeat);
      change('subscribe', [...wanted]);
    };
    current.onmessage = ({ data }) => {
      if (current !== socket || !ready || typeof data !== 'string') return;
      const message = parseServerMessage(data);
      switch (message?.type) {
        case 'pong':
          if (message.time === ping) {
            ping = undefined;
            delay = 500;
          }
          break;
        case 'snapshot': {
          const quotes = message.quotes.filter((q) => wanted.has(q.symbol));
          for (const q of quotes) synced.add(q.symbol);
          if (quotes.length) {
            const snapshotTimes = new Map(quotes.map((q) => [q.symbol, q.time]));
            pending = pending.filter((t) => t.time > (snapshotTimes.get(t.symbol) ?? -1));
            dispatch(quoteActions.snapshot(quotes));
          }
          break;
        }
        case 'tick':
          enqueue(message.ticks);
          break;
        case 'error':
          onError?.(message);
          break;
      }
    };
  }

  function setSymbols(symbols: readonly string[]) {
    const next = new Set(symbols.map((s) => symbolSchema.parse(s)));
    const removed = [...wanted].filter((s) => !next.has(s));
    const added = [...next].filter((s) => !wanted.has(s));
    wanted = next;
    if (!wanted.size) {
      retry?.();
      retry = undefined;
      delay = 500;
      disconnect();
    } else if (!socket && !retry) connect();
    else if (ready) {
      for (const s of removed) synced.delete(s);
      pending = pending.filter((t) => wanted.has(t.symbol));
      change('unsubscribe', removed);
      change('subscribe', added);
    }
  }
  return { setSymbols, stop: () => setSymbols([]) };
}
