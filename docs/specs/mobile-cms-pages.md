# Spec: CMS-driven pages on mobile (and web)

- **Goal:** the apps hold no page layouts of their own. Home, `/page/:slug` and the order of the
  stock detail sections come from the CMS, render with `@sarwa/ui` widgets, update live on
  publish, and keep working on slow and missing networks. Markets and Watchlist stay in code.
- **Asked by:** Yohan, 19 Dec. Decisions: an unreachable CMS shows the last cached page; an
  unknown widget is skipped without a placeholder.
- **Design:** `Home · 390/820/1180`, `CMS · Investing basics`, `Markets · 390 · DarkOffline`,
  `Markets · 390 · LightLoading`. **Features:** `docs/features/01-mobile-app.md` §3, §5, §9.

## Layers

| Layer                      | Owns                                                                                                                                                                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@mini/contracts`          | Page, section and data-source schemas; `pageEtag`; `parseRichText` (the one parser of CMS markdown, so web and native show the same thing).                                                                                                                                                      |
| `@sarwa/ui`                | Presentational CMS widgets, web and native. Props are translated, formatted values and callbacks, never a section. Every data widget has `loading`, `error` (with retry) and `empty` states of its own size.                                                                                     |
| `@mini/core/page-widgets`  | One binding per widget: a hook that turns a section plus its data source into the widget's props (localised texts, queries, formatting, actions). `createWidgetRegistry(views, services)` builds the `PageRenderer` registry; each section renders inside its own error boundary and `Suspense`. |
| `@mini/core/page-client`   | Page query, deadline, retries, ETag revalidation, live sync (ADR 0018).                                                                                                                                                                                                                          |
| App (`apps/mobile`, `web`) | Route files, the registry wiring (`name → lazy @sarwa/ui view`), platform adapters (fetch, NetInfo, AppState, storage persister). No widget code.                                                                                                                                                |

`ui` never imports `core`; `core` never imports `ui`. The registry is typed by the binding's props
type, so the app cannot pass a view whose props do not fit (structural typing, no import).

## Where the widgets differ from the design

- **HeroBanner** is a `raised` card. The design fills it with a gradient (`#cfdacd` to `#f5f9f3`) that has no token; it moves to the gradient when one exists.
- **Stock card price** is `price` (16). The design has Semi Bold 20, and the numeric scale has no step between 16 and 24.
- **PromoCard on the brand card** has no separate button: an `action` becomes the card's call to action, because no button variant stands out on the green card in the dark theme.
- **Focus after Retry** is the page binding's job (PR 3): when a section's error clears, it moves the focus to the section's heading. The widget keeps the button with a spinner (`retrying`) while the retry runs.

## Data and actions

- A section declares its data source in the CMS; the binding fetches only that, through the
  existing market and watchlist queries, so two sections on one page share one request.
- Live quotes subscribe only for symbols a visible section shows.
- Actions go through `executePageAction` and the typed route registry (`buildPath`); `page/:slug`
  opens another CMS page. An unknown route stays on the page and is tracked.

Stock lists and cards take `symbols` and `renderItem(symbol)`, not an array of formatted rows: the binding renders each row from a component that reads its own live quote, so a tick re-renders one row (rule 9).

## States

- Page: skeleton of sections on the first load; the cached page at once on later loads; an
  offline banner (`ConnectionStatus`) over a fallback page; a page error with retry only when no
  copy exists. Pull to refresh refetches the page and its data.
- Section: its own skeleton, error card with retry and empty state. One failing section never
  takes the page down. Unknown widget or version: skipped, logged to analytics.

## Slow and missing networks

- ADR 0018 for the page. Data queries keep `retry` for network, 429 and 5xx only.
- Mobile wires TanStack's `onlineManager` to NetInfo and `focusManager` to `AppState`.
- The page queries persist (AsyncStorage on mobile, `localStorage` on web), only `['page', …]`,
  with `maxAge = PAGE_CACHE_MAX_AGE`, and a buster tied to `PAGE_SCHEMA_VERSION`.
- Images in CMS widgets load lazily with a fixed aspect ratio, so nothing jumps on a slow link.

## Lean bundles

- CMS views are `React.lazy` imports in the registry: on web, Vite splits them off the first
  load; on native, Expo Router's lazy routes keep screens out of the startup path.
- Each binding imports only the core modules it needs.

## PRs

| #   | PR                                                       | Done when                                                                                                                      |
| --- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `feat(api,core)`: live pages (ADR 0018)                  | merged as PR 45                                                                                                                |
| 2   | `feat(ui)`: CMS widgets, `parseRichText`                 | web + native, stories per state, tests, light/dark, EN/AR, matches the frames above                                            |
| 3   | `feat(core,mobile)`: bindings, registry, CMS page screen | Home and `/page/[slug]` from the CMS, persisted cache, NetInfo, offline banner, tests per state; widget code gone from the app |
| 4   | `feat(web)`: same path on web                            | the web `CmsHomeScreen` replaced by the shared registry; persisted cache in `localStorage`                                     |
