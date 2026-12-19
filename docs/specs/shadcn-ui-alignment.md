# Shadcn web implementation alignment

The web implementations in `@sarwa/ui` should use shadcn-backed primitives while keeping the
existing cross-platform component API. React Native implementations remain native and continue
to use the shared token theme.

## In scope

- Add shadcn-backed web implementations inside `packages/ui`.
- Keep `apps/web` and `apps/cms` consuming `@sarwa/ui`, not shadcn internals directly.
- Preserve the existing component props, accessibility behavior, token naming, RTL behavior, and
  Storybook/test coverage.
- Keep trading widgets in `@sarwa/ui`; use the shadcn-backed primitives underneath where useful.
- Migrate the complete web primitive surface, rather than selecting only one behavior-heavy slice.

## Settled decisions

- The public UI boundary remains `@sarwa/ui`.
- Shadcn is a web implementation source, not a second cross-platform package.
- Native `.native.tsx` implementations are unchanged by this plan.
- The generated `@sarwa/tokens` values remain the source of truth for colors, spacing, type, and
  radii.
- ADR 0015 records the package boundary, semantic-token class helper, and preserved product-owned
  web contracts.
- The CMS continues to render the same widget registry and page contracts.
- The migration will be delivered as one complete UI package PR.
- “Full migration” currently means replacing every existing web implementation, including
  primitive and widget `.web.tsx` files.
- Financial algorithms and data behavior remain unchanged while the web composition and markup are
  rewritten.
- The existing `ToastProvider` and `useToast` API remain unchanged; the web implementation may use
  shadcn-style structure internally, but must preserve timers, actions, translated close labels,
  live-region behavior, and focus restoration.

## Current findings

- `packages/ui` currently contains custom web and native implementations with Tailwind token
  classes on web and React Native style objects on native.
- There is no `components.json` and no direct shadcn or Radix dependency in the current UI
  package source.
- The project plan describes shadcn for web/CMS, while ADR 0012 documents the later decision to
  keep one custom cross-platform package.
- The shadcn alignment must therefore be additive and compatibility-preserving rather than a
  wholesale app-level rewrite.
- The current web build already uses Tailwind v4 with a `ui:` prefix and generated token CSS,
  so a shadcn CLI setup must be scoped to `packages/ui` and must not replace the token preset.
- Shadcn's CLI configuration is optional when components are copied manually, but a scoped
  `components.json` would make future additions reproducible for this package.
- The strongest benefit is in behavior-heavy primitives such as Dialog, Tabs, Select, and Switch;
  Card, Badge, Text, and trading widgets are primarily token and domain implementations.
- The current package build already resolves `.web.tsx` and `.native.tsx` through tsup, so the
  migration can stay inside the existing platform split without changing app bundler behavior.

## Proposed technical boundary

- Add shadcn source and web-only class/variant tooling to `packages/ui`; retain native behavior
  dependencies outside this boundary.
- Keep the existing shared props and web export paths, replacing internals behind those APIs.
- Map shadcn utility output to the existing `ui:` prefix and `@sarwa/tokens` variables instead of
  introducing a second color or spacing system.
- Keep the CMS and trading web apps unaware of the migration; their imports remain `@sarwa/ui`.
- Verify each migrated primitive in web Storybook, web tests, RTL, keyboard interaction, and the
  existing CMS flow before moving to the next slice.
- Use shadcn's generated source selectively: keep the existing public props and token classes,
  adapt generated internals to the package's `ui:` prefix, and avoid introducing a second app-level
  component tree.

## Full migration interpretation

The full web migration reviews and replaces every existing web implementation in one PR. Shadcn
and its behavior primitives provide the foundation for generic UI structure; financial rendering,
chart mathematics, price formatting, and server-driven widget contracts still need product-owned
code because shadcn does not provide those capabilities.

- Generic primitives such as `Button`, `Card`, `Input`, `Badge`, `Avatar`, `Skeleton`, `Switch`,
  selectors, dialogs, navigation, typography, and layout will be replaced with shadcn-backed web
  implementations while preserving the existing `@sarwa/ui` props.
- Trading widgets will also be rewritten to compose the migrated primitives, while their domain
  behavior remains product-owned: financial semantics, chart rendering, price formatting, RTL/LTR
  isolation, live data, and server-driven widget contracts.
- Native implementations will remain unchanged.
- Use a scoped `components.json` to document the shadcn source configuration, but adapt generated
  source manually inside `packages/ui` so the existing token stylesheet and `ui:` prefix are not
  overwritten by default theme generation.

## Product-owned web boundaries reviewed

These web files were reviewed as part of the full surface migration and intentionally retain
product-owned behavior rather than adopting a generic shadcn component:

- `ThemeProvider.web.tsx` owns nested theme/language scope and document direction.
- `ToastHost.web.tsx` owns the existing timer, live-region, action, and focus-restoration contract.
- `StatusRegion.web.tsx`, `RowParts.web.tsx`, and `useAnnounce.web.ts` are accessibility/layout
  infrastructure with no equivalent shadcn primitive.
- `ChartCanvas.web.tsx`, `Sparkline.web.tsx`, `KeyStats.web.tsx`, and `WatchlistStar.web.tsx`
  preserve financial rendering, live data, and domain-specific widget semantics while composing
  migrated primitives where appropriate.
- `SplitView.web.tsx` preserves the trading desktop/tablet layout contract and composes the migrated
  `EmptyState` surface.

## Implementation plan

1. Establish the package-level shadcn boundary: add scoped configuration and web-only dependencies,
   define the token bridge, and add a local class/variant utility without changing the package
   exports or native dependencies.
2. Rewrite all web primitives behind their existing props: typography and layout, buttons and
   cards, form controls, selectors, navigation, overlays, feedback, and loading states. Keep the
   existing semantic roles, focus behavior, RTL rules, and 44px interaction targets.
3. Rewrite every web trading widget to compose the migrated primitives while preserving chart
   algorithms, price formatting, live quote subscriptions, financial semantics, and contracts.
4. Keep the CMS and trading web apps unchanged at their import boundaries, then verify the CMS
   preview and trading screens against the existing 1440px, 1280px, light/dark, and Arabic/RTL
   designs.
5. Run the complete package and repository gates, including web/native typechecks, lint, unit and
   accessibility tests, Storybook build, UI rules, app builds, and the existing CMS flow.

## Definition of done

- Every existing `.web.tsx` implementation in `packages/ui` has been reviewed and either rewritten
  with shadcn-backed composition or explicitly documented where product-owned behavior is required.
- Every `.native.tsx` implementation is unchanged in behavior and still builds through the native
  export condition.
- `apps/web` and `apps/cms` import only `@sarwa/ui`; no app imports shadcn internals.
- Existing public props, tests, stories, accessibility labels, RTL/LTR behavior, and token-only
  styling remain compatible.
- The full verification suite passes and visual checks show no regression in trading or CMS flows.
