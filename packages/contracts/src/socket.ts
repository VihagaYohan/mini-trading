import { z } from 'zod';
import { quoteSchema, tickSchema } from './market';
import { localeSchema, slugSchema, symbolSchema, timeSchema } from './primitives';

export const MAX_SYMBOLS_PER_MESSAGE = 100;

const symbolsSchema = z.array(symbolSchema).min(1).max(MAX_SYMBOLS_PER_MESSAGE);

/** Drops items that do not parse, so one bad quote does not cost the app the whole batch. */
const validItems = <T>(schema: z.ZodType<T>) =>
  z.array(z.unknown()).transform((items) =>
    items.flatMap((item) => {
      const result = schema.safeParse(item);
      return result.success ? [result.data] : [];
    }),
  );

export const clientMessageSchema = z.discriminatedUnion('type', [
  /** Answered with a `snapshot`, then `tick`s. */
  z.object({ type: z.literal('subscribe'), symbols: symbolsSchema }),
  z.object({ type: z.literal('unsubscribe'), symbols: symbolsSchema }),
  /** Answered with a `pong` carrying the same time. Browsers cannot see protocol-level pings. */
  z.object({ type: z.literal('ping'), time: timeSchema }),
]);
export type ClientMessage = z.infer<typeof clientMessageSchema>;

export const serverMessageSchema = z.discriminatedUnion('type', [
  /** After subscribing, and again when a new trading day starts. */
  z.object({ type: z.literal('snapshot'), quotes: validItems(quoteSchema) }),
  z.object({ type: z.literal('tick'), ticks: validItems(tickSchema) }),
  z.object({ type: z.literal('pong'), time: timeSchema }),
  z.object({
    type: z.literal('error'),
    code: z
      .enum(['invalid_message', 'unknown_symbol', 'too_many_symbols', 'internal'])
      .catch('internal'),
    message: z.string(),
    symbols: z.array(symbolSchema).optional(),
  }),
  /** The CMS published: fetch the page or bundle again. */
  z.object({ type: z.literal('layout.updated'), slug: slugSchema, version: z.int().positive() }),
  z.object({ type: z.literal('i18n.updated'), locale: localeSchema, version: z.int().positive() }),
]);
export type ServerMessage = z.infer<typeof serverMessageSchema>;

/** Reads a raw frame. Returns null for anything this side does not understand. */
const parseFrame = <T>(schema: z.ZodType<T>, frame: string): T | null => {
  try {
    return schema.safeParse(JSON.parse(frame)).data ?? null;
  } catch {
    return null;
  }
};

/** For the API, which answers null with an `invalid_message` error. */
export const parseClientMessage = (frame: string) => parseFrame(clientMessageSchema, frame);

/** For apps, which ignore null: it is usually a message type added after the app was built. */
export const parseServerMessage = (frame: string) => parseFrame(serverMessageSchema, frame);
