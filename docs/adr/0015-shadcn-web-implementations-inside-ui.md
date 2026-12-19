# 15. Shadcn-backed web implementations stay inside `@sarwa/ui`

Date: 2026-12-19 · Status: accepted

## Context

The trading web app and CMS need shadcn-style web primitives, while the mobile app must keep the
existing React Native implementation and all three clients must share the `@sarwa/ui` public API.
The package also uses generated Mini Trade token utilities with a `ui:` prefix and semantic names
that generic Tailwind class merging cannot safely classify.

## Decision

Use shadcn configuration and source patterns inside `packages/ui` only. Web primitives may use
`class-variance-authority` and the local `cn` boundary, but apps do not import shadcn internals and
native implementations remain unchanged. The local class helper uses `clsx` without
`tailwind-merge` so token classes such as `ui:text-body-md` are never removed as conflicting
Tailwind utilities. Product-owned contracts remain authoritative: the native web `<dialog>`
implementation preserves its focus, browser-close, theme-scope, and scroll-lock behavior; chart
math, live data, price formatting, server-driven widgets, and Toast API behavior are unchanged.

## Consequences

- Future shadcn additions have a reproducible `components.json` and resolvable package aliases.
- Web and native consumers keep the existing `@sarwa/ui` boundary and props.
- The UI package bundles its web-only implementation helpers and has no new runtime dependency
  contract for consumers.
- Generated shadcn examples must be adapted to Mini Trade tokens and the `ui:` prefix before use.
