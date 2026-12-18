import {
  mergeWatchlistResponseSchema,
  symbolSchema,
  watchlistItemSchema,
  watchlistResponseSchema,
  type MergeWatchlistResponse,
  type WatchlistItem,
  type WatchlistResponse,
} from '@mini/contracts';
import type { QueryFunctionContext } from '@tanstack/react-query';
import type { AuthClient, AuthStorage } from '../auth';
import { ApiError, requestJson, type HttpResponse } from '../http';

type Signal = QueryFunctionContext['signal'];
export type WatchlistMethod = 'GET' | 'PUT' | 'DELETE' | 'POST';

/** The apps adapt fetch or their platform HTTP client to this small port. */
export type WatchlistRequest = (input: {
  method: WatchlistMethod;
  path: string;
  token: string;
  body?: unknown;
  signal?: Signal;
}) => Promise<HttpResponse>;

type AuthPort = Pick<AuthClient, 'authorized' | 'getState' | 'restore' | 'subscribe'>;

export interface WatchlistOptions {
  auth: AuthPort;
  /** Separate from auth storage so signing out does not erase guest stars. */
  storage: AuthStorage;
  request: WatchlistRequest;
  now?: () => number;
  onProblem?(problem: 'storage', error: unknown): void;
}

export interface WatchlistMutationResponse extends WatchlistResponse {
  /** True when the desired change was retained locally for a later flush. */
  queued: boolean;
}

export interface FlushResult {
  flushed: number;
  pending: number;
}

interface PendingChange {
  desired: boolean;
}

function sortItems(items: readonly WatchlistItem[]): WatchlistItem[] {
  return [...items].sort((a, b) => b.addedAt - a.addedAt || a.symbol.localeCompare(b.symbol));
}

function canonicalItems(items: readonly WatchlistItem[]): WatchlistItem[] {
  const bySymbol = new Map<string, WatchlistItem>();
  for (const item of items) {
    const current = bySymbol.get(item.symbol);
    if (!current || item.addedAt < current.addedAt) bySymbol.set(item.symbol, item);
  }
  return sortItems([...bySymbol.values()]);
}

export function applyWatchlistToggle(
  items: readonly WatchlistItem[],
  symbol: string,
  desired: boolean,
  addedAt: number,
): WatchlistItem[] {
  const next = items.filter((item) => item.symbol !== symbol);
  if (desired) next.push({ symbol, addedAt });
  return sortItems(next);
}

function isRetryable(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.kind === 'network' || (error.status ?? 0) >= 500 || error.status === 429)
  );
}

function isSameChange(current: PendingChange | undefined, desired: boolean) {
  return current?.desired === desired;
}

export function createWatchlistClient({
  auth,
  storage,
  request,
  now = Date.now,
  onProblem,
}: WatchlistOptions) {
  let guestItems: WatchlistItem[] | undefined;
  let remoteItems: WatchlistItem[] | undefined;
  const pending = new Map<string, PendingChange>();
  let pendingOwner: string | undefined;
  const merging = new Map<string, Promise<MergeWatchlistResponse>>();
  const initialAuth = auth.getState();
  let activeUserId = initialAuth.status === 'signed_in' ? initialAuth.user?.id : undefined;
  let mergedForSession = false;
  const unsubscribe = auth.subscribe(() => {
    const current = auth.getState();
    const nextUserId = current.status === 'signed_in' ? current.user.id : undefined;
    if (nextUserId === activeUserId) return;
    activeUserId = nextUserId;
    mergedForSession = false;
    merging.clear();
    if (!nextUserId) {
      pending.clear();
      pendingOwner = undefined;
    }
  });

  async function loadGuest(): Promise<WatchlistItem[]> {
    if (guestItems) return guestItems;
    try {
      const raw = await storage.read();
      const parsed: unknown = JSON.parse(raw ?? '[]');
      const result = watchlistItemSchema.array().safeParse(parsed);
      guestItems = result.success ? canonicalItems(result.data) : [];
    } catch (error) {
      guestItems = [];
      onProblem?.('storage', error);
    }
    return guestItems;
  }

  async function saveGuest(items: WatchlistItem[]) {
    guestItems = canonicalItems(items);
    try {
      await storage.write(JSON.stringify(guestItems));
    } catch (error) {
      // The in-memory list remains usable; the next launch may lose this change.
      onProblem?.('storage', error);
    }
  }

  async function state() {
    const current = auth.getState();
    return current.status === 'unknown' ? auth.restore() : current;
  }

  async function authorizedJson<T>(
    method: WatchlistMethod,
    path: string,
    schema: { safeParse(value: unknown): { data?: T } },
    body?: unknown,
    signal?: Signal,
  ): Promise<T> {
    return requestJson(
      () =>
        auth.authorized((token) =>
          request({ method, path, token, ...(body === undefined ? {} : { body }), signal }),
        ),
      schema,
      signal,
    );
  }

  async function remoteSet(
    symbol: string,
    desired: boolean,
    signal?: Signal,
  ): Promise<WatchlistMutationResponse> {
    const result = await authorizedJson<WatchlistResponse>(
      desired ? 'PUT' : 'DELETE',
      `/watchlist/${symbol}`,
      watchlistResponseSchema,
      undefined,
      signal,
    );
    remoteItems = canonicalItems(result.items);
    pending.delete(symbol);
    return { items: remoteItems, queued: false };
  }

  async function flushOfflineQueue(signal?: Signal): Promise<FlushResult> {
    const current = await ensureState();
    if (current.status !== 'signed_in') {
      pending.clear();
      pendingOwner = undefined;
      return { flushed: 0, pending: 0 };
    }
    if (pendingOwner !== current.user.id) {
      pending.clear();
      pendingOwner = current.user.id;
    }
    let flushed = 0;
    for (const [symbol, change] of [...pending]) {
      try {
        await remoteSet(symbol, change.desired, signal);
        if (isSameChange(pending.get(symbol), change.desired)) pending.delete(symbol);
        flushed++;
      } catch (error) {
        if (isRetryable(error)) return { flushed, pending: pending.size };
        if (isSameChange(pending.get(symbol), change.desired)) pending.delete(symbol);
        throw error;
      }
    }
    return { flushed, pending: pending.size };
  }

  async function ensureState() {
    const current = await state();
    if (current.status === 'unknown') throw new ApiError('network');
    return current;
  }

  return {
    async list(signal?: Signal): Promise<WatchlistResponse> {
      const current = await ensureState();
      if (current.status === 'guest') return { items: await loadGuest() };
      if (current.status !== 'signed_in' || !current.user) throw new ApiError('signed_out');
      if (pendingOwner !== current.user.id) {
        pending.clear();
        pendingOwner = current.user.id;
      }
      const result = await authorizedJson(
        'GET',
        '/watchlist',
        watchlistResponseSchema,
        undefined,
        signal,
      );
      remoteItems = canonicalItems(result.items);
      for (const [symbol, change] of pending) {
        remoteItems = applyWatchlistToggle(remoteItems, symbol, change.desired, now());
      }
      return { items: remoteItems };
    },

    async set(
      symbol: string,
      desired: boolean,
      signal?: Signal,
    ): Promise<WatchlistMutationResponse> {
      const parsedSymbol = symbolSchema.parse(symbol);
      const current = await ensureState();
      if (current.status === 'guest') {
        const items = applyWatchlistToggle(await loadGuest(), parsedSymbol, desired, now());
        await saveGuest(items);
        return { items, queued: false };
      }
      if (current.status !== 'signed_in') throw new ApiError('signed_out');

      if (pendingOwner !== current.user.id) {
        pending.clear();
        pendingOwner = current.user.id;
      }
      try {
        return await remoteSet(parsedSymbol, desired, signal);
      } catch (error) {
        if (!isRetryable(error)) throw error;
        pending.set(parsedSymbol, { desired });
        const projected = applyWatchlistToggle(remoteItems ?? [], parsedSymbol, desired, now());
        remoteItems = projected;
        return { items: projected, queued: true };
      }
    },

    async mergeGuestWatchlist(): Promise<MergeWatchlistResponse> {
      const current = await ensureState();
      if (current.status !== 'signed_in') throw new ApiError('signed_out');
      const userId = current.user.id;
      if (activeUserId !== userId) {
        activeUserId = userId;
        mergedForSession = false;
      }
      if (pendingOwner !== userId) {
        pending.clear();
        pendingOwner = userId;
      }
      if (mergedForSession) return { items: remoteItems ?? [], added: 0 };
      const running = merging.get(userId);
      if (running) return running;

      const promise = (async () => {
        const result = await authorizedJson(
          'POST',
          '/watchlist/merge',
          mergeWatchlistResponseSchema,
          { items: await loadGuest() },
        );
        const latest = auth.getState();
        if (latest.status !== 'signed_in' || latest.user.id !== userId)
          throw new ApiError('signed_out');
        remoteItems = canonicalItems(result.items);
        mergedForSession = true;
        return { ...result, items: remoteItems };
      })();
      merging.set(userId, promise);
      try {
        return await promise;
      } finally {
        merging.delete(userId);
      }
    },

    flushOfflineQueue,
    pendingChanges: () => pending.size,
    dispose: unsubscribe,
  };
}

export type WatchlistClient = ReturnType<typeof createWatchlistClient>;
