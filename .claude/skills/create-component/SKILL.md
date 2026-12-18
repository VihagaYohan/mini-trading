---
name: create-component
description: Create or extend a component in the cross-platform UI library @sarwa/ui (packages/ui), with web and native implementations, stories and tests. Use whenever a screen needs a UI piece that the library does not have.
---

# Create a @sarwa/ui component

One API, two implementations. Read AGENTS.md rules 4–7 first.

1. **Check first:** search `packages/ui/src` for an existing component that can take a new variant instead.
2. **Look at the design:** use the `read-design` skill on the component frame (Page 1, e.g. `Button`, `StockRow`) and every screen frame that uses it. Note variants, states, sizes, spacing and which tokens are used. Text sizes off the scale snap to a `Text` variant: see the table in `docs/specs/ui-setup.md`.
3. **Folder:** `packages/ui/src/<kind>/<Name>/` where kind is `primitives` or `widgets`.
   - `<Name>.types.ts` — props shared by both platforms. Variants as string unions. Include `testID`, `accessibilityLabel` (or derive it), and no `style`/`className`: a new look is a new variant.
   - `<Name>.web.tsx` — React DOM with Tailwind classes from the tokens preset, each with the prefix `ui:` (`ui:text-label`), written out in full; shadcn/Radix primitive underneath when one exists (Dialog, Switch, Tabs, Toast…).
   - `<Name>.native.tsx` — React Native with style objects from `useTheme()`. No NativeWind (ADR 0012).
   - `index.ts` — `export * from './<Name>.types'` and `export { <Name> } from './<Name>'`; the build adds `.web` or `.native`.
   - `src/primitives/Text` is the example to copy.
4. **Rules:** tokens only (no raw colours/sizes), logical `start`/`end` spacing, no text literals (accept text as props; the app passes translated strings), prices/tickers wrapped LTR, touch target ≥ 44, visible focus on web, `prefers-reduced-motion` / `AccessibilityInfo.isReduceMotionEnabled` respected.
5. **Stories:** `<Name>.stories.tsx` covering every variant and state; no platform code and no `.web` imports, so the native Storybook can show them too. The toolbar switches theme, language and width; `test/stories.test.tsx` renders every story in all four combinations. **Look at each one** in `pnpm --filter @sarwa/ui storybook`, in Arabic too: tests do not see a missing font or cut-off letters.
6. **Tests:** `<Name>.web.test.tsx` (web, Vitest and Testing Library) and `<Name>.native.test.tsx` (Jest and RNTL, where `render` is async): renders, variants, interaction, accessibility role/label.
7. **Export** from `packages/ui/src/index.ts` and add a Changeset (`pnpm changeset`, patch for fixes, minor for new components).

Then run the agents `design-system-guardian` and `a11y-rtl-auditor` on the component and fix their findings, and `test-writer` for behaviours without a test.

Done when `pnpm exec turbo run test --filter @sarwa/ui` (it builds first, and the tests read the build), `typecheck`, `lint` and `check:ui-rules` pass and the story renders.
