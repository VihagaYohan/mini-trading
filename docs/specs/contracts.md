# Spec: shared contracts (`@mini/contracts`)

- **Goal:** define every shape that crosses the network once, as zod schemas, so the API, the apps and the CMS cannot disagree, and an installed app survives content made for a newer one.
- **Tier:** T1 (market, watchlist, auth, socket, errors, translations), T2 (pages and widgets). **Branch:** `feat/contracts`. **Plan:** Phase 1.3.

## Scope

`packages/contracts`: schemas, inferred types, the route registry, and `parsePage`, the tolerant reader for CMS pages. Only runtime dependency: zod. No DOM or Node APIs.

**Out of scope:** endpoints and use cases (Phase 2); drafts, publish and rollback requests, the URL allowlist, the `track` action (the plan lists it; every CMS action already sends `cms_action_triggered`, so it waits until someone needs a custom event name), and responses for `topMovers` and `marketSummary` (Phase 5); price alerts (T3). Running actions, choosing visible sections and fetching data belong to `packages/core`.

## Files in `src/`

| File             | Contents                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| `primitives.ts`  | Symbol, slug, price, time (epoch milliseconds), locale                                                 |
| `market.ts`      | Stock, quote, tick, range (`1D 1W 1M 1Y 5Y`), candle, list and history responses                       |
| `watchlist.ts`   | Watchlist, guest merge request                                                                         |
| `auth.ts`        | Google sign-in, refresh, session, user                                                                 |
| `error.ts`       | REST error body                                                                                        |
| `socket.ts`      | Client and server messages, each a union on `type`                                                     |
| `routes.ts`      | Route registry, `buildPath`, `matchPath`                                                               |
| `actions.ts`     | `navigate`, `openStock`, `toggleWatchlist`, `openUrl`                                                  |
| `data-source.ts` | `stockQuote`, `stockHistory`, `topMovers`, `marketSummary`, `featuredStocks`, `watchlist`              |
| `rich-text.ts`   | The Markdown subset the CMS may use, and `linksOf`                                                     |
| `widgets.ts`     | One section schema per widget: props, data source, events                                              |
| `page.ts`        | Strict `pageContentSchema` (what the API accepts on publish) and tolerant `parsePage` (what apps read) |
| `i18n.ts`        | Translation entry (en + ar) and the bundle an app downloads                                            |

## Decisions

- **Change is derived, not sent.** A quote has `price` and `previousClose`; clients compute the change, so the two can never disagree on screen. Ticks carry only symbol, price, volume and time.
- **Socket:** the client sends `subscribe`, `unsubscribe`, `ping`; the server sends `snapshot`, `tick` (batched), `pong`, `error`, plus `layout.updated` and `i18n.updated` from the plan. `pong` exists because browsers cannot see protocol-level pings. Clients ignore message types they do not know.
- **Refresh token:** returned in the body for native only; web gets an httpOnly cookie. The client says which with `platform`.
- **Stock route is `/markets/:symbol`**, as in the feature docs (the plan also mentions `stock/:symbol`).
- **Bindings:** item events may use `$item.symbol`. On the stock detail page, data sources may use `$route.symbol`. Anywhere else they are rejected.
- **Day rollover:** ticks do not carry `previousClose`, so the server sends a new `snapshot` when a trading day starts. `volume` is the day's total.
- **Rich text** is Markdown with paragraphs, bold and https links only. `linksOf` gives the API the targets to check against the allowlist.
- **Plurals:** a translation is one text per language, or one per plural form (English 2, Arabic 6). `toMessages` turns them into i18next keys such as `auth.synced_few`.
- **"Open CMS page"** is `navigate` to the `page` route, not a fifth action.

## Widgets

| Widget             | Data source                                | Events                       |
| ------------------ | ------------------------------------------ | ---------------------------- |
| `heroBanner`       | none                                       | `onCtaPress`                 |
| `promoCard`        | none                                       | `onPress`, `onCtaPress`      |
| `richText`         | none                                       | none                         |
| `sectionHeader`    | none                                       | `onCtaPress`                 |
| `divider`,`spacer` | none                                       | none                         |
| `stockCarousel`    | `topMovers`, `featuredStocks`, `watchlist` | `onItemPress`,`onPricePress` |
| `marketMovers`     | `topMovers`                                | `onItemPress`,`onPricePress` |
| `watchlistSummary` | `watchlist`                                | `onItemPress`,`onPricePress` |
| `marketSummary`    | `marketSummary`                            | `onPress`                    |
| `stockHeader`      | `stockQuote`                               | none                         |
| `keyStats`         | `stockQuote`                               | none                         |
| `priceChart`       | `stockHistory` (range is the starting tab) | none                         |

## Versioning

- `schemaVersion` on the page covers its overall shape. A higher number than the app knows means: keep the cached or bundled page.
- `version` on each section covers that widget. New optional props keep the version; anything an older app would get wrong raises it.
- Enums the server may extend (role, error codes) read unknown values as the safest known one.
- Length limits and unknown-field checks run on publish only, so older apps keep accepting content when a limit changes.
- `parsePage` never throws. An unknown widget, unknown version or invalid section becomes a placeholder entry the app skips. A bad action is dropped and its section stays. Both are reported so the app can log them.
- `visibility` rejects unknown keys, so an old app hides a section whose rule it cannot understand instead of showing it to everyone.

## Tests (Vitest)

Valid and invalid fixtures per schema; JSON round trip of a page that uses every widget; route build and match are inverses; every fallback above; types inferred, not written by hand.

## Commits

1. `docs(contracts)`: this spec. 2. `feat(contracts)`: market, watchlist, auth, errors. 3. socket. 4. routes, actions, widgets, pages. 5. translations. 6. `docs(ai)`: ADR 0005, log, skill.
