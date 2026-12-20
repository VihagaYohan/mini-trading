---
name: add-screen
description: Add a production Expo Router screen to Mini Trade using the shared UI, core hooks, translations, adaptive shell and focused tests.
argument-hint: Describe the mobile screen and its feature spec
---

# Add a mobile screen

Use this skill for Phase 4 screen work in `apps/mobile`. Read the root `AGENTS.md`,
`apps/mobile/AGENTS.md`, the relevant feature section in `docs/features/01-mobile-app.md`, the
mobile spec, and the exact design frame before editing code.

## Boundaries

- Put only route parameter reading, redirects and stack options in `apps/mobile/src/app/`.
- Put the screen in its feature folder, `apps/mobile/src/features/<feature>/` (screen, `components/`, `hooks/`, `utils/`, tests, and an `index.ts` that routes import). See ADR 0020.
- Compose existing `@sarwa/ui` primitives and widgets. If a shared piece is missing, add it to
  `packages/ui` with its native/web implementations, story and tests before using it here.
- Read server state through `@mini/core` hooks and keep native/browser adapters in
  `apps/mobile/src/platform/`.
- Use `useSizeClass` for compact, medium and expanded behavior. Keep the selected symbol in the
  Expo Router URL so rotation and split view do not reset the detail pane.
- Route user-facing copy through `useAppI18n().t`; add matching English and Arabic keys through the
  translation workflow. Use `start`/`end`, tokens, and accessible labels; never add raw colors or
  layout constants in the app.
- Emit `screen_viewed` through the app analytics boundary when the screen becomes active. Do not
  call PostHog directly from a screen.

## Required states

Implement and test the states named by the feature spec: loading/skeleton, success, empty, error
with retry, offline/stale data, and the Arabic pass where the screen contains market or home copy.
Respect light/dark themes, reduced motion, dynamic type, 44-point targets and each applicable size
class. For Markets and Watchlist, expanded layout uses `SplitView`; compact and medium push detail
onto the relevant stack.

## Route pattern

```text
src/app/(tabs)/markets/_layout.tsx   # Stack options only
src/app/(tabs)/markets/index.tsx     # read params, render MarketsScreen
src/app/(tabs)/markets/[symbol].tsx  # read symbol, render StockDetailScreen
src/features/markets/MarketsScreen.tsx
src/features/stock-detail/StockDetailScreen.tsx
```

Do not duplicate a screen for `/watchlist/[symbol]`; reuse the detail screen with the route's
symbol and source context. Keep route navigation in the screen boundary and business rules in core.

## Tests

Prefer focused component tests with fake core clients and accessible queries. Cover the normal path,
the feature's loading/empty/error/offline branches, retry behavior, route selection for each size
class, and Arabic rendering when applicable. Keep native modules mocked at the platform boundary;
never require a real API, device, PostHog project or Google client in unit tests.

## Delivery checklist

1. Inspect the design frame and write a short architecture decision for any new boundary.
2. Add translations and tests with the implementation.
3. Run the target test, mobile typecheck, mobile lint, `pnpm check:ui-rules`, `pnpm deps:check`,
   and the affected package checks.
4. Run `code-reviewer`, `design-system-guardian` and `a11y-rtl-auditor` before opening the PR.
5. Record the AI workflow entry and any on-device gap in `docs/reviews/`.
