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
/** `reconnecting` lasts until a socket opens again. Prices on screen may be old until then. */
export type QuoteStreamStatus = 'idle' | 'connecting' | 'live' | 'reconnecting';
export interface QuoteDependencies {
  /** Open a fresh socket to /ws. Events arrive asynchronously. */
  open(): MarketSocket;
  now(): number;
  after(ms: number, run: () => void): Cancel;
  dispatch(action: ReturnType<typeof quoteActions.snapshot | typeof quoteActions.ticks>): void;
  onError?(error: Extract<ServerMessage, { type: 'error' }>): void;
  /** The CMS published a page. See `createPageSync` in `@mini/core/page-client`. */
  onLayoutUpdated?(event: Omit<Extract<ServerMessage, { type: 'layout.updated' }>, 'type'>): void;
  /** Called on every change. Feeds the connection banner. */
  onStatus?(status: QuoteStreamStatus): void;
  /** From 0 to 1. Spreads retries, so that clients do not all return at once after a deploy. */
  random?(): number;
}
const HEARTBEAT = 15000;
/** After waking up: how long a socket may take to open, or to prove that it is still alive. */
const PROBE_TIMEOUT = 5000;

/** One owner supplies the complete desired set. An empty set stops all work. */
export function createQuoteStream({
  open,
  now,
  after,
  dispatch,
  onError,
  onLayoutUpdated,
  onStatus,
  random = Math.random,
}: QuoteDependencies) {
  let status: QuoteStreamStatus = 'idle';
  let wanted = new Set<string>();
  /** A CMS page is on screen: keep the socket open for `layout.updated`, even with no symbols. */
  let listening = false;
  let socket: MarketSocket | undefined;
  let ready = false;
  let delay = 500;
  let retry: Cancel | undefined;
  let watchdog: Cancel | undefined;
  let flush: Cancel | undefined;
  let pending: Tick[] = [];
  let probe: (() => void) | undefined;
  const synced = new Set<string>();

  function report(next: QuoteStreamStatus) {
    if (next === status) return;
    status = next;
    onStatus?.(next);
  }

  function disconnect() {
    const old = socket;
    socket = undefined;
    ready = false;
    watchdog?.();
    flush?.();
    watchdog = flush = probe = undefined;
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
    retry = after(delay * (0.5 + random() / 2), connect);
    delay = Math.min(delay * 2, 30000);
    report('reconnecting');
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
    let probing = false;
    function heartbeat() {
      if (socket !== current) return;
      probing = false;
      if (!ready || ping !== undefined) {
        recover();
        return;
      }
      ping = now();
      if (send({ type: 'ping', time: ping })) watchdog = after(HEARTBEAT, heartbeat);
    }
    watchdog = after(HEARTBEAT, heartbeat);
    probe = () => {
      // Online and foreground events often come together. Only the first starts the clock.
      if (probing) return;
      probing = true;
      // A handshake that began without a network hangs. Do not wait long for it.
      if (!ready) delay = 500;
      else if (ping === undefined) {
        ping = now();
        if (!send({ type: 'ping', time: ping })) return;
      }
      watchdog?.();
      watchdog = after(PROBE_TIMEOUT, heartbeat);
    };
    current.onclose = current.onerror = () => {
      if (current === socket) recover();
    };
    current.onopen = () => {
      if (current !== socket || ready) return;
      ready = true;
      probing = false;
      watchdog?.();
      watchdog = after(HEARTBEAT, heartbeat);
      report('live');
      change('subscribe', [...wanted]);
    };
    current.onmessage = ({ data }) => {
      if (current !== socket || !ready || typeof data !== 'string') return;
      const message = parseServerMessage(data);
      switch (message?.type) {
        case 'pong':
          if (message.time === ping) {
            ping = undefined;
            probing = false;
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
        case 'layout.updated':
          onLayoutUpdated?.({ slug: message.slug, version: message.version });
          break;
      }
    };
  }

  /** Opens or closes the socket for the current needs. True when it is ready to send. */
  function ensure(): boolean {
    if (!wanted.size && !listening) {
      retry?.();
      retry = undefined;
      delay = 500;
      disconnect();
      report('idle');
      return false;
    }
    if (!socket && !retry) {
      report('connecting');
      connect();
      return false;
    }
    return ready;
  }

  function setSymbols(symbols: readonly string[]) {
    const next = new Set(symbols.map((s) => symbolSchema.parse(s)));
    const removed = [...wanted].filter((s) => !next.has(s));
    const added = [...next].filter((s) => !wanted.has(s));
    wanted = next;
    if (ensure()) {
      for (const s of removed) synced.delete(s);
      pending = pending.filter((t) => wanted.has(t.symbol));
      change('unsubscribe', removed);
      change('subscribe', added);
    }
  }

  /** On while a CMS page is visible, so that a publish reaches it without polling. */
  function setListening(on: boolean) {
    listening = on;
    ensure();
  }

  /**
   * Call when the device is online again or the app returns to the foreground. Retries at once
   * instead of waiting up to 30 s, and checks a socket the system may have closed silently.
   */
  function wake() {
    if (retry) {
      retry();
      delay = 500;
      connect();
    } else probe?.();
  }
  return {
    setSymbols,
    setListening,
    wake,
    stop: () => {
      listening = false;
      setSymbols([]);
    },
  };
}
