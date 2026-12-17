import { z } from 'zod';
import { httpsUrlSchema, priceSchema, symbolSchema, timeSchema } from './primitives';

export const stockSchema = z.object({
  symbol: symbolSchema,
  name: z.string().min(1),
  exchange: z.string().min(1),
  logoUrl: httpsUrlSchema.nullable(),
});
export type Stock = z.infer<typeof stockSchema>;

/**
 * The change is not sent: clients derive it from `price` and `previousClose`. When a new trading
 * day starts, the server sends a new snapshot, because ticks do not carry `previousClose`.
 */
export const quoteSchema = z.object({
  symbol: symbolSchema,
  price: priceSchema,
  previousClose: priceSchema,
  open: priceSchema,
  high: priceSchema,
  low: priceSchema,
  /** Shares traded since the day opened, not in the last trade. */
  volume: z.int().nonnegative(),
  time: timeSchema,
});
export type Quote = z.infer<typeof quoteSchema>;

/** The part of a quote that moves, kept small because it is sent several times a second. */
export const tickSchema = quoteSchema.pick({
  symbol: true,
  price: true,
  volume: true,
  time: true,
});
export type Tick = z.infer<typeof tickSchema>;

/** One row of the stock list. */
export const stockListItemSchema = z.object({
  stock: stockSchema,
  quote: quoteSchema,
  /** Closing prices of the current day, oldest first. */
  sparkline: z.array(priceSchema),
});
export type StockListItem = z.infer<typeof stockListItemSchema>;

export const stockListResponseSchema = z.object({ items: z.array(stockListItemSchema) });
export type StockListResponse = z.infer<typeof stockListResponseSchema>;

export const stockDetailResponseSchema = stockListItemSchema.omit({ sparkline: true });
export type StockDetailResponse = z.infer<typeof stockDetailResponseSchema>;

export const RANGES = ['1D', '1W', '1M', '1Y', '5Y'] as const;
export const rangeSchema = z.enum(RANGES);
export type Range = z.infer<typeof rangeSchema>;

export const candleSchema = z
  .object({
    /** Start of the interval. */
    time: timeSchema,
    open: priceSchema,
    high: priceSchema,
    low: priceSchema,
    close: priceSchema,
    volume: z.int().nonnegative(),
  })
  .refine(
    ({ open, high, low, close }) => high >= Math.max(open, close) && low <= Math.min(open, close),
    'high and low must enclose open and close',
  );
export type Candle = z.infer<typeof candleSchema>;

export const historyRequestSchema = z.object({ symbol: symbolSchema, range: rangeSchema });
export type HistoryRequest = z.infer<typeof historyRequestSchema>;

export const historyResponseSchema = z.object({
  symbol: symbolSchema,
  range: rangeSchema,
  /** Oldest first. Empty when there is no data for the range. */
  candles: z.array(candleSchema),
});
export type HistoryResponse = z.infer<typeof historyResponseSchema>;
