# Review: Phase 4.2 trading web client

## Review result

No blocking correctness or layering findings in the initial web client slice.

The implementation keeps browser adapters in `apps/web`, uses TanStack Query for REST state and
Redux only for batched live quotes, and composes the existing web implementations from
`@sarwa/ui`. Expanded layouts use the shared `SplitView`; compact and medium layouts preserve
browser URLs and back navigation.

## Automated coverage

- Web component tests cover loading rows, successful list/search-empty state and retry errors.
- Web typecheck, ESLint, production Vite build and UI-rule checks pass.
- Repository-wide typecheck/lint/test and dependency checks remain required before merge.

## Remaining validation

Run the browser manually at 390, 834 and 1440 widths in light/dark themes, Arabic/RTL, keyboard
navigation, browser back/refresh, live ticks and the expanded split view. Google sign-in and
CMS-rendered pages are intentionally deferred to their planned phases.
