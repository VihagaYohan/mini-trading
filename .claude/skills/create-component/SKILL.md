---
name: create-component
description: Create or extend a component or widget in the cross-platform UI library @sarwa/ui (packages/ui), with web and native implementations, stories and tests. Use whenever a screen needs a UI piece that the library does not have.
---

# Create a @sarwa/ui component

One API, two implementations. Read AGENTS.md rules 4–7 first.

1. **Check first:** search `packages/ui/src` for an existing component that can take a new variant instead.
2. **Look at the design:** use the `read-design` skill on the component frame (Page 1, e.g. `Button`, `StockRow`) and every screen frame that uses it. Note variants, states, sizes, spacing and which tokens are used.
3. **Folder:** `packages/ui/src/<kind>/<Name>/` where kind is `primitives` or `widgets`.
   - `<Name>.types.ts` — props shared by both platforms. Variants as string unions. Include `testID`, `accessibilityLabel` (or derive it), and `style`/`className` escape hatch only if needed.
   - `<Name>.web.tsx` — React DOM with Tailwind classes from the tokens preset; shadcn/Radix primitive underneath when one exists (Dialog, Switch, Tabs, Toast…).
   - `<Name>.native.tsx` — React Native with NativeWind classes or the RN theme from `@sarwa/tokens`.
   - `index.ts` — `export * from './<Name>.types'` and the default export resolved by the bundler (`.web` / `.native`).
4. **Rules:** tokens only (no raw colours/sizes), logical `start`/`end` spacing, no text literals (accept text as props; the app passes translated strings), prices/tickers wrapped LTR, touch target ≥ 44, visible focus on web, `prefers-reduced-motion` / `AccessibilityInfo.isReduceMotionEnabled` respected.
5. **Stories:** `<Name>.stories.tsx` covering every variant and state; include RTL and dark examples via toolbar globals.
6. **Tests:** `<Name>.test.tsx` (web, Testing Library) and `<Name>.native.test.tsx` (RNTL): renders, variants, interaction, accessibility role/label.
7. **Export** from `packages/ui/src/index.ts` and add a Changeset (`pnpm changeset`, patch for fixes, minor for new components).

Done when `pnpm --filter @sarwa/ui test`, `typecheck`, `lint` and `check:ui-rules` pass and the story renders.
