import type { Clock } from '../../application/ports/clock';
import type { PriceFeed, PriceListener } from '../../application/ports/price-feed';
import { type PriceModel, SAMPLE_INTERVAL } from '../../domain/price-model';
import type { Quote, Tick } from '../../domain/quote';
import { SECOND, dayOf, startOfDay } from '../../domain/time';

/** Apps mark a price as stale after 30 s, so an unchanged price is repeated well before that. */
const REPEAT_AFTER = 5 * SECOND;

/** The running day. High and low depend on every price shown so far. */
interface Session {
  day: number;
  open: number;
  previousClose: number;
  high: number;
  low: number;
  sampledUntil: number;
}

/** Live prices: reads the model at the current time, several times a second. */
export class SimulatedPriceFeed implements PriceFeed {
  private readonly sessions = new Map<string, Session>();
  private readonly lastSent = new Map<string, Tick>();
  private readonly listeners = new Set<PriceListener>();
  private timer: NodeJS.Timeout | undefined;
  private day: number;

  constructor(
    private readonly models: ReadonlyMap<string, PriceModel>,
    private readonly clock: Clock,
  ) {
    this.day = dayOf(clock.now());
  }

  start(intervalMs: number): void {
    this.timer ??= setInterval(() => this.tick(), intervalMs);
  }

  stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  quotes(symbols: readonly string[]): Quote[] {
    const time = this.clock.now();
    return symbols.flatMap((symbol) => {
      const model = this.models.get(symbol);
      if (!model) return [];
      // The reader now knows this price, the others still know the last tick. Send the next one.
      this.lastSent.delete(symbol);
      return [this.quote(model, time)];
    });
  }

  subscribe(listener: PriceListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private tick(): void {
    const time = this.clock.now();
    if (dayOf(time) !== this.day) {
      this.day = dayOf(time);
      for (const listener of this.listeners) listener.onNewDay();
    }

    const ticks: Tick[] = [];
    for (const model of this.models.values()) {
      const { symbol, price, volume } = this.quote(model, time);
      const last = this.lastSent.get(symbol);
      if (last && last.price === price && time - last.time < REPEAT_AFTER) continue;
      const tick = { symbol, price, volume, time };
      this.lastSent.set(symbol, tick);
      ticks.push(tick);
    }
    if (ticks.length) for (const listener of this.listeners) listener.onTicks(ticks);
  }

  private quote(model: PriceModel, time: number): Quote {
    const price = model.priceAt(time);
    const session = this.sessionAt(model, time);
    session.high = Math.max(session.high, price);
    session.low = Math.min(session.low, price);
    const { open, previousClose, high, low } = session;
    const volume = model.volumeAt(time);
    return { symbol: model.symbol, price, previousClose, open, high, low, volume, time };
  }

  /** Includes the prices of today that nobody asked for, such as those before a restart. */
  private sessionAt(model: PriceModel, time: number): Session {
    const day = dayOf(time);
    let session = this.sessions.get(model.symbol);
    if (session?.day !== day) {
      const start = startOfDay(day);
      const open = model.priceAt(start);
      const previousClose = model.closeOf(day - 1);
      session = { day, open, previousClose, high: open, low: open, sampledUntil: start };
      this.sessions.set(model.symbol, session);
    }
    for (let next = session.sampledUntil + SAMPLE_INTERVAL; next <= time; next += SAMPLE_INTERVAL) {
      const price = model.priceAt(next);
      session.high = Math.max(session.high, price);
      session.low = Math.min(session.low, price);
      session.sampledUntil = next;
    }
    return session;
  }
}
