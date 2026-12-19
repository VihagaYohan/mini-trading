# ADR 0019: CMS widget bindings in core, with the app's hooks injected

- Status: accepted
- Date: 2026-12-20

## Context

A CMS section has to become a `@sarwa/ui` widget: localised texts, the stocks of its data source,
live prices, actions. Both apps need the same answer. `ui` may not import `core`, and `core` may
not import React Native or the DOM (rules 1 and 8). Until now mobile did this itself in a
400-line `CmsHomeScreen` with its own look-alike widgets, and web would have copied it.

## Decision

- `@mini/core/page-widgets` holds one binding per widget and `createWidgetRegistry(views,
services)`, which builds the `PageRenderer` registry.
  - `views` are the `@sarwa/ui` components. They fit the binding's prop types structurally, so
    core imports no UI.
  - `services` are the app's hooks and handlers: market list, watchlist, live quote, quote
    subscription, size class, i18n, `openUrl`. Each app injects its own.
- Each section renders in its own error boundary. One that throws disappears and is reported;
  the page stays.
- Stock sections share the one market list query. Each row reads its own live quote, so a tick
  re-renders one row (rule 9).
- Mobile keeps only `['page', …]` queries between launches (AsyncStorage), for up to
  `PAGE_CACHE_MAX_AGE`, and drops them when `PAGE_SCHEMA_VERSION` changes. NetInfo drives
  TanStack's `onlineManager`, and `AppState` drives `focusManager`.

## Consequences

- Web (step 4) reuses the bindings and wires its own services; only the route and the providers
  differ.
- A new widget is a contract, a `@sarwa/ui` view and a binding. No app code changes.
- The native modules AsyncStorage and NetInfo need a new development build.
- Market data is not persisted: a saved price would be wrong on the next launch.
