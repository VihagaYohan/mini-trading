# ADR 0004: Design tokens from the design file, built with Style Dictionary

- Status: accepted
- Date: 2026-12-17

## Context

Two web apps, one mobile app and a shared UI library need the same colours, spacing and type in light and dark. The design in OpenPencil already defines them as 62 variables. Web needs CSS variables, Tailwind needs a preset, and React Native needs plain numbers and strings. If any of these are typed by hand they drift apart, and with a five-day deadline nobody will notice until the apps look different.

## Decision

`design/design.op.fig` is the single source of truth. `tools/design` extracts its variables, and Style Dictionary turns them into three outputs in `@sarwa/tokens`: `tokens.css`, `tailwind-preset.js` and `theme.ts`.

- `pnpm tokens:sync` regenerates everything. The results are committed, and CI runs `pnpm tokens:check`, which fails if they differ from the design.
- The build fails on a variable it cannot classify, a missing theme value, or a font without a role.
- Tailwind classes point at CSS variables, so switching theme changes one attribute and no class names.
- Font roles are the one thing defined in code, because the design has no font variables.

## Alternatives considered

- **Hand-written token file that the design follows:** simpler build, but then the design and the code each claim to be right.
- **Our own script without Style Dictionary:** little more code today, since our formats are custom. Style Dictionary gives us reference resolution, name-collision errors and ready-made formats (Swift, Android) if we need them, and other developers know it.
- **Tailwind 4 `@theme` as the source:** good for web, but React Native cannot read it, and NativeWind's stable release uses Tailwind 3. A JavaScript preset compiles with both.
- **Reading the design live through the OpenPencil MCP server:** needs the desktop app running, so it cannot run in CI. We use it to cross-check.

## Consequences

- A design change is one command and a reviewable diff of values.
- Generated files add noise to pull requests that change the design.
- Class names repeat the group (`bg-bg-surface`). We accept that to keep design names searchable in code.
- The design has no variables for line height, font weight or shadows. `@sarwa/ui` will have to define them, or the design will.
- Tailwind's own colours, font sizes and radii are removed. Copied shadcn components must be moved to token classes.
- NativeWind needs one more step: it cannot read `tokens.css`, so `@sarwa/ui` must feed it each theme's values. Components that use `theme.ts` directly are not affected.
- Opacity modifiers (`bg-brand-primary/50`) work in Tailwind 4 but not in Tailwind 3, because colours are CSS variables. Use a token that carries its own opacity.
- Revisit if the product needs more brands or themes than light and dark.
