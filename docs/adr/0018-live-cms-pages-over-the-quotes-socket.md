# ADR 0018: Live CMS pages over the quotes socket, with revalidated cached pages

- Status: accepted
- Date: 2026-12-19

## Context

The CMS promises that a publish reaches the web and mobile apps without a release. Until now the
API never told the apps that a page changed (`layout.updated` existed only in the contract), so
an app showed a page until its query went stale. Mobile users are often on slow or flaky
networks, and the brief asks the app to keep working offline. The take-home runs one API
instance on Cloud Run, and the quotes WebSocket is already open on most screens.

## Decision

- `Pages.publish` and `Pages.rollback` report the new live version to a `PageEvents` port after
  the store commits. `InProcessPageEvents` fans it out to every open `/ws` socket as
  `layout.updated { slug, version }`.
- `GET /pages/:slug` sends `ETag` (`pageEtag` in contracts: the version and the schema version)
  and `Cache-Control: no-cache`, and answers a matching `If-None-Match` with an empty 304. A
  published version never changes, so it is a strong validator.
- `@mini/core/page-client` owns the client policy for both apps: a 10 s deadline that includes
  the body and aborts the platform request, retries only when the CMS is unreachable (network,
  429, 5xx; three, exponential with jitter), `networkMode: 'offlineFirst'`, a week of `gcTime`
  (`PAGE_CACHE_MAX_AGE`), and the cached page's tag sent as `If-None-Match`. `usePage` exposes
  `isFallback` only when the CMS is unreachable; a 404 or an unreadable page is an error, not a
  reason to keep an old page.
- `createPageSync` turns socket events into query invalidations: a newer version refetches that
  page; whenever the socket is live again after being down or closed, every cached page is
  checked, since events may have been missed meanwhile.
- A CMS screen calls `usePageListening()`, which keeps the quote socket open for publishes even
  when the page shows no stocks.
- Each app persists the `['page', …]` queries (AsyncStorage on mobile, `localStorage` on web) with
  `maxAge = PAGE_CACHE_MAX_AGE`, and wires TanStack's `onlineManager` and `focusManager` to the
  platform (NetInfo and `AppState` on mobile). Mobile does this in PR 3, web in PR 4; until
  then the fallback lasts for one session.

## Alternatives considered

- **Polling the page** (for example every 30 s): simple and stateless, but either slow to show a
  publish or wasteful of mobile data and battery. It remains the fallback, through `staleTime`
  and the refetch on focus and reconnect.
- **A separate Server-Sent Events stream**: a good fit for one-way events, but a second
  long-lived connection per app, with its own reconnect logic, beside a socket we already keep
  healthy (heartbeats, backoff, wake on foreground).
- **Push notifications (FCM/APNs) to invalidate**: reaches closed apps, but needs credentials,
  does not exist on web, and a page only matters while it is open.
- **Postgres LISTEN/NOTIFY now**: needed once the API runs several instances, not for one. The
  port lets us add it without touching the use case or the socket adapter.

## Consequences

- A publish shows in open apps within one round trip. An unchanged page costs a 304 with no body.
- Every socket gets every page event. Events are tiny and apps ignore pages they have not
  cached; per-slug subscriptions are not worth their protocol cost yet.
- With more than one API instance, an app connected elsewhere misses the event until its socket
  reconnects or the app returns to the foreground. Revisit with LISTEN/NOTIFY (or Redis pub/sub)
  as soon as Cloud Run scales beyond one instance.
- `If-None-Match` makes cross-origin page reads on web need a CORS preflight; the API caches it
  for 10 minutes (`maxAge`), so a slow link pays it once, not on every read.
