import type { Candle } from './candle';
import { gaussian, hash, hashText } from './random';
import { DAY, HOUR, MINUTE, SECOND, dayOf, startOfDay } from './time';

export interface PriceModelOptions {
  seed: number;
  symbol: string;
  /** Opening price on `REFERENCE_DAY`. */
  referencePrice: number;
  /** Yearly, as a ratio: 0.25 moves about 1.3% a day. */
  volatility: number;
  /** Expected yearly growth, as a ratio. */
  drift: number;
  /** Shares per day. */
  averageVolume: number;
}

/** Prices match the design on this day. Every earlier and later price follows from it. */
export const REFERENCE_DAY = dayOf(Date.UTC(2026, 11, 17));
/** The oldest day with prices, early enough for a 5-year chart. */
export const FIRST_DAY = dayOf(Date.UTC(2020, 0, 1));

/** Today's high and low look at the price this often. Candles use a multiple of it. */
export const SAMPLE_INTERVAL = 30 * SECOND;

/** The part of a day's variance that happens between the close and the next open. */
const GAP_VARIANCE = 0.1;
/** 2^17 steps a day: one every 0.66 s. */
const BRIDGE_LEVELS = 17;

/** Each kind of random number gets its own stream. */
const DAY_RETURN = 1;
const GAP = 2;
const VOLUME = 3;
const BRIDGE = 4;

const toCents = (price: number) => Math.max(0.01, Math.round(price * 100) / 100);

/**
 * Geometric Brownian motion as a function of time: the same seed, symbol and time always give the
 * same price, so history, live prices and restarts agree without storing anything.
 */
export class PriceModel {
  readonly symbol: string;
  private readonly key: number;
  private readonly dailyDeviation: number;
  private readonly dailyDrift: number;
  private readonly referencePrice: number;
  private readonly averageVolume: number;
  /** Logarithm of each day's opening price since `FIRST_DAY`, relative to the first. Grows. */
  private readonly openings = [0];

  constructor(options: PriceModelOptions) {
    this.symbol = options.symbol;
    this.key = hash(options.seed, hashText(options.symbol));
    this.referencePrice = options.referencePrice;
    this.averageVolume = options.averageVolume;
    this.dailyDeviation = options.volatility / Math.sqrt(365);
    // The second term keeps the expected price at `drift`: volatility alone raises the average.
    this.dailyDrift = (options.drift - options.volatility ** 2 / 2) / 365;
  }

  priceAt(time: number): number {
    const day = dayOf(time);
    return this.priceInDay(day, time - startOfDay(day));
  }

  /** The last price before the day ended. The next day opens with a small gap. */
  closeOf(day: number): number {
    return this.priceInDay(day, DAY);
  }

  /** Shares traded since the start of the day. Never goes down. */
  volumeAt(time: number): number {
    const day = dayOf(time);
    return this.volumeInDay(day, time - startOfDay(day));
  }

  /** Candles that cover `from` to `to`, oldest first, starting at multiples of `interval`. */
  candles(from: number, to: number, interval: number): Candle[] {
    const result: Candle[] = [];
    let start = Math.max(Math.floor(from / interval) * interval, startOfDay(FIRST_DAY));
    while (start <= to) {
      const end = (Math.floor(start / interval) + 1) * interval;
      // The last candle is still forming: it ends now, at the live price.
      // It is sampled like a finished one: coarser samples would drop highs already shown.
      const step = sampleStep(end - start);
      result.push(
        end > to
          ? this.candle(start, to, this.priceAt(to), step)
          : this.candle(start, end, this.priceBefore(end), step),
      );
      start = end;
    }
    return result;
  }

  /** At midnight this is the close of the old day, not the open of the new one. */
  private priceBefore(time: number): number {
    const day = dayOf(time - 1);
    return this.priceInDay(day, time - startOfDay(day));
  }

  private candle(from: number, to: number, close: number, step: number): Candle {
    const open = this.priceAt(from);
    let high = Math.max(open, close);
    let low = Math.min(open, close);
    for (let time = (Math.floor(from / step) + 1) * step; time < to; time += step) {
      const price = this.priceAt(time);
      high = Math.max(high, price);
      low = Math.min(low, price);
    }
    return { time: from, open, high, low, close, volume: this.volumeBetween(from, to) };
  }

  private priceInDay(day: number, elapsed: number): number {
    const log =
      this.openingOf(day) - this.openingOf(REFERENCE_DAY) + this.bridge(day, elapsed / DAY);
    return toCents(this.referencePrice * Math.exp(log));
  }

  private openingOf(day: number): number {
    const index = day - FIRST_DAY;
    if (!Number.isInteger(index) || index < 0) throw new RangeError(`No prices for day ${day}`);
    while (this.openings.length <= index) {
      const previous = FIRST_DAY + this.openings.length - 1;
      const gap =
        gaussian(hash(this.key, GAP, previous)) * this.dailyDeviation * Math.sqrt(GAP_VARIANCE);
      this.openings.push((this.openings.at(-1) ?? 0) + this.returnOf(previous) + gap);
    }
    return this.openings[index] ?? 0;
  }

  /** Logarithm of close / open. */
  private returnOf(day: number): number {
    const deviation = this.dailyDeviation * Math.sqrt(1 - GAP_VARIANCE);
    return this.dailyDrift + gaussian(hash(this.key, DAY_RETURN, day)) * deviation;
  }

  /**
   * A Brownian bridge: the random path inside a day that starts at 0 and ends at the day's return.
   * Finds the point by halving the day; each middle is the average of both ends plus noise.
   */
  private bridge(day: number, position: number): number {
    const dayKey = hash(this.key, BRIDGE, day);
    const variance = this.dailyDeviation ** 2 * (1 - GAP_VARIANCE);
    let start = 0;
    let length = 1;
    let left = 0;
    let right = this.returnOf(day);
    let node = 1;
    for (let level = 0; level < BRIDGE_LEVELS; level++) {
      const noise = gaussian(hash(dayKey, node)) * Math.sqrt((variance * length) / 4);
      const middle = (left + right) / 2 + noise;
      length /= 2;
      node *= 2;
      if (position < start + length) right = middle;
      else {
        left = middle;
        start += length;
        node += 1;
      }
    }
    return left + ((right - left) * (position - start)) / length;
  }

  private volumeInDay(day: number, elapsed: number): number {
    const key = hash(this.key, VOLUME, day);
    const total = this.averageVolume * Math.exp(0.25 * gaussian(key));
    // Trading speeds up and slows down once a day, at a different hour each day.
    const phase = (hash(key, 1) / 2 ** 32) * 2 * Math.PI;
    const position = elapsed / DAY;
    const wave = Math.sin(2 * Math.PI * position + phase) - Math.sin(phase);
    return Math.round(total * (position + (0.5 * wave) / (2 * Math.PI)));
  }

  private volumeBetween(from: number, to: number): number {
    let volume = 0;
    for (let day = dayOf(from); startOfDay(day) < to; day++) {
      const start = Math.max(from - startOfDay(day), 0);
      const end = Math.min(to - startOfDay(day), DAY);
      volume += this.volumeInDay(day, end) - this.volumeInDay(day, start);
    }
    return volume;
  }
}

/** 10 to 30 samples a candle: close enough for a chart, cheap enough for 5 years. */
function sampleStep(length: number): number {
  if (length <= 5 * MINUTE) return SAMPLE_INTERVAL;
  if (length <= HOUR) return 5 * SAMPLE_INTERVAL;
  if (length <= 4 * HOUR) return 20 * SAMPLE_INTERVAL;
  return length <= DAY ? HOUR : 6 * HOUR;
}
