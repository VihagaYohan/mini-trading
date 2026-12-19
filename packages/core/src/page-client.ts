import { pageEtag, pageSchema, type Page } from '@mini/contracts';
import { queryOptions, useQuery, type QueryClient } from '@tanstack/react-query';
import { ApiError, requestJson, type HttpResponse } from './http';

/** The parts of an AbortSignal and AbortController that core uses. Core has no DOM types. */
export interface PageAbortSignal {
  readonly aborted: boolean;
  addEventListener(type: 'abort', listener: () => void): void;
  removeEventListener(type: 'abort', listener: () => void): void;
}
export interface PageAbortController {
  readonly signal: PageAbortSignal;
  abort(): void;
}

export interface PageRequestInit {
  /** An AbortSignal: aborted when the screen goes away or the deadline passes. */
  signal?: object;
  headers?: Record<string, string>;
}
export type PageRequest = (path: string, init: PageRequestInit) => Promise<HttpResponse>;
type Cancel = () => void;

export interface PageClientOptions {
  /** A timer. Without one, requests wait as long as the platform lets them. */
  after?(ms: number, run: () => void): Cancel;
  /** `() => new AbortController()`, so that the deadline stops the download, not only the wait. */
  abortController?(): PageAbortController;
  /** For the whole answer, body included: the body is what stalls on a weak connection. */
  timeoutMs?: number;
}

export interface PageGetOptions {
  signal?: object;
  /** The page the app already has. Its tag goes out as `If-None-Match`; a 304 returns it. */
  cached?: Page;
}

export interface PageClient {
  get(slug: string, options?: PageGetOptions): Promise<Page>;
}

export const PAGE_TIMEOUT_MS = 10_000;

/** Public page reads are deliberately separate from the CMS write client. */
export function createPageClient(
  request: PageRequest,
  { after, abortController, timeoutMs = PAGE_TIMEOUT_MS }: PageClientOptions = {},
): PageClient {
  return {
    get(slug, { signal, cached } = {}) {
      const known = cached?.slug === slug ? cached : undefined;
      const headers = known ? { 'if-none-match': pageEtag(known) } : undefined;
      let notModified = false;
      return requestJson(
        () =>
          withDeadline({ after, abortController, ms: timeoutMs, outer: signal }, (inner) =>
            request(
              `/pages/${encodeURIComponent(slug)}`,
              headers ? { signal: inner, headers } : { signal: inner },
            ).then(async (response) => {
              const text = await response.text();
              notModified = response.status === 304 && known !== undefined;
              // An empty 304 body is not JSON: stand in a valid status so `requestJson` parses.
              return { status: notModified ? 200 : response.status, text: async () => text };
            }),
          ),
        { safeParse: (value) => (notModified ? { data: known } : pageSchema.safeParse(value)) },
        signal,
      );
    },
  };
}

/**
 * Runs `send` with a signal that aborts when the caller's signal does or when `ms` pass, and
 * rejects with a network error at the deadline even if the platform ignores the abort.
 */
function withDeadline<T>(
  {
    after,
    abortController,
    ms,
    outer,
  }: Pick<PageClientOptions, 'after' | 'abortController'> & { ms: number; outer?: object },
  send: (signal?: object) => Promise<T>,
): Promise<T> {
  if (!after) return send(outer);
  const controller = abortController?.();
  const parent = outer as PageAbortSignal | undefined;
  const forward = () => controller?.abort();
  if (controller && parent) {
    if (parent.aborted) controller.abort();
    else parent.addEventListener('abort', forward);
  }
  let stop: Cancel = () => {};
  const deadline = new Promise<never>((_, reject) => {
    stop = after(ms, () => {
      controller?.abort();
      reject(new ApiError('network'));
    });
  });
  return Promise.race([send(controller?.signal ?? outer), deadline]).finally(() => {
    stop();
    parent?.removeEventListener('abort', forward);
  });
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const MAX_RETRIES = 3;

/** No answer, an overloaded API or a gateway error: the CMS is out of reach, not wrong. */
export function isUnreachable(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return error.kind === 'network' || error.status === 429 || (error.status ?? 0) >= 500;
}

/** Only what can work a moment later, three times at most. */
export function shouldRetryPage(count: number, error: Error): boolean {
  return count < MAX_RETRIES && isUnreachable(error);
}

/** 1 s, 2 s, 4 s, capped at 15 s, each spread over its upper half so apps do not retry in step. */
export function pageRetryDelay(count: number, random: () => number = Math.random): number {
  return Math.min(1000 * 2 ** count, 15_000) * (0.5 + random() / 2);
}

/** The page is not published (404): say so, and do not offer a retry that cannot work. */
export function isPageMissing(error: unknown): boolean {
  return error instanceof ApiError && error.kind === 'http' && error.status === 404;
}

export const pageQueryKey = (slug: string) => ['page', slug] as const;

/** How long a persisted page may serve as the offline fallback. Persisters use it as `maxAge`. */
export const PAGE_CACHE_MAX_AGE = 7 * DAY;

export function pageQueries(client: PageClient) {
  return {
    page: (slug: string) =>
      queryOptions({
        queryKey: pageQueryKey(slug),
        queryFn: ({ signal, client: queries, queryKey }) =>
          client.get(slug, { signal, cached: queries.getQueryData<Page>(queryKey) }),
        // Publishes arrive over the socket, so the page rarely needs a check of its own.
        staleTime: 5 * MINUTE,
        // Long enough for the app's persisted cache to show the last page after a cold start.
        gcTime: PAGE_CACHE_MAX_AGE,
        // Show the cached page at once; do not hold the first request for a missing network.
        networkMode: 'offlineFirst',
        retry: shouldRetryPage,
        retryDelay: (count) => pageRetryDelay(count),
      }),
  };
}

/**
 * The page, and `isFallback` when the CMS is out of reach and the last good copy is shown. Any
 * other error (an unpublished page, a page this app cannot read) is not a fallback: the caller
 * shows its own error or built-in screen.
 */
export function usePage(client: PageClient, slug: string) {
  const query = useQuery(pageQueries(client).page(slug));
  const isFallback = query.isError && query.data !== undefined && isUnreachable(query.error);
  return { ...query, isFallback };
}

type StreamStatus = 'idle' | 'connecting' | 'live' | 'reconnecting';

/**
 * Keeps cached pages in step with the CMS. Feed it the socket's `layout.updated` events and its
 * status. Whenever the socket comes back after it was down or closed, events may have been
 * missed, so cached pages are checked again (a 304 when nothing changed; only pages on screen
 * refetch at once, the rest when they are next shown).
 */
export function createPageSync(queries: QueryClient) {
  let seenLive = false;
  let missedSome = false;
  return {
    onLayoutUpdated({ slug, version }: { slug: string; version: number }) {
      const current = queries.getQueryData<Page>(pageQueryKey(slug));
      if (current && current.version >= version) return;
      void queries.invalidateQueries({ queryKey: pageQueryKey(slug) });
    },
    onStatus(status: StreamStatus) {
      if (status === 'live') {
        if (missedSome) void queries.invalidateQueries({ queryKey: ['page'] });
        seenLive = true;
        missedSome = false;
      } else if (seenLive) missedSome = true;
    },
  };
}
