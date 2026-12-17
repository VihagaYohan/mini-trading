import { z } from 'zod';
import { symbolSchema, timeSchema } from './primitives';

export const MAX_WATCHLIST_ITEMS = 200;

export const watchlistItemSchema = z.object({ symbol: symbolSchema, addedAt: timeSchema });
export type WatchlistItem = z.infer<typeof watchlistItemSchema>;

export const watchlistResponseSchema = z.object({ items: z.array(watchlistItemSchema) });
export type WatchlistResponse = z.infer<typeof watchlistResponseSchema>;

/** Path parameters for adding or removing one stock. */
export const watchlistItemParamsSchema = z.object({ symbol: symbolSchema });
export type WatchlistItemParams = z.infer<typeof watchlistItemParamsSchema>;

/** Sent once after sign-in to add the guest's local watchlist to the account. */
export const mergeWatchlistRequestSchema = z.object({
  items: z.array(watchlistItemSchema).max(MAX_WATCHLIST_ITEMS),
});
export type MergeWatchlistRequest = z.infer<typeof mergeWatchlistRequestSchema>;

export const mergeWatchlistResponseSchema = watchlistResponseSchema.extend({
  /** How many stocks were new to the account, for the "3 stocks synced" message. */
  added: z.int().nonnegative(),
});
export type MergeWatchlistResponse = z.infer<typeof mergeWatchlistResponseSchema>;
