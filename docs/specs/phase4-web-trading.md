# Phase 4.2: trading web client

## Scope

`apps/web` is the React/Vite trading client. It mirrors the mobile T1 flows while using web
navigation and browser adapters:

- Responsive shell: desktop sidebar, tablet rail, and compact top bar/bottom navigation.
- Markets and Watchlist lists with search, sorting, live quote updates, stale/error/loading states,
  and split-view selection on expanded layouts.
- Stock Detail with range selection, keyboard-accessible web chart, live quote overlay and key stats.
- Settings for language, theme and guest watchlist behaviour.
- Code-built Home fallback, ready to be replaced by the Phase 5 CMS renderer.

## Boundary decision

The app owns browser-only adapters for `fetch`, `WebSocket`, `localStorage`, `window.matchMedia`,
window sizing and React Router. `@mini/core` remains platform-neutral and owns query hooks, quote
stream behaviour, watchlist mutations, formatting, i18n and size-class contracts. `@sarwa/ui`
remains presentational: screens resolve data and pass formatted props to shared web widgets.

This deliberately mirrors the mobile boundary instead of sharing screen components. The web and
native implementations share contracts, client logic, translations and widget props while keeping
platform navigation and storage independently testable.

## CMS seam

The `/page/:slug` route is reserved for Phase 5. It currently falls back to the code-built Home
screen. Phase 5 will add the shared page runtime, widget registry, data-source resolver and typed
action dispatcher without moving network access into `@sarwa/ui` widgets.

## Known follow-up

Google session exchange and CMS page fetching are not part of this first web-client slice. Guest
watchlist persistence, language, theme, routing and the T1 market/detail flow are covered; session
adapters and CMS rollout remain gated by their planned phases.
