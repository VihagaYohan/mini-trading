# Spec: design tokens (`@sarwa/tokens`)

- **Goal:** one package that turns the design's variables into tokens for web, Tailwind and React Native, so a colour changed in OpenPencil reaches every app through one command.
- **Tier:** T1. **Branch:** `feat/tokens-from-design`. **Plan:** Phase 1.2 in `docs/EXECUTION_PLAN.md`.

## Scope

- `packages/tokens`, built with Style Dictionary from `design/out/tokens.json` (62 variables, Light and Dark).
- Fix `tools/design`: it drops opacity, so `bg.overlay` (60%), `chart.areaTop` (40% / 33%) and `chart.areaBottom` (0%) come out solid.
- Skill `sync-tokens`, a CI drift check, ADR 0004.

**Out of scope:** NativeWind (dropped by ADR 0012: native components use the style objects of `theme.ts`), loading font files (apps), shadcn variable mapping and shadows (`@sarwa/ui`), text styles with line height and weight (the design has no variables for them), publishing to npm.

## Pipeline

`design.op.fig` → `pnpm design:extract` → `design/out/tokens.json` → `pnpm --filter @sarwa/tokens build` → `packages/tokens/generated/*`

Generated files are committed: apps need no build step, and a pull request shows exactly which values changed. `pnpm tokens:check` runs the pipeline and fails if the result differs from what is committed.

## Naming

Design names stay recognisable, so a name read in the design can be typed in code.

| Design               | CSS variable                   | Tailwind               | React Native                  |
| -------------------- | ------------------------------ | ---------------------- | ----------------------------- |
| `bg.surfaceRaised`   | `--mt-color-bg-surface-raised` | `bg-bg-surface-raised` | `theme.color.bgSurfaceRaised` |
| `space.16`           | `--mt-space-16`                | `p-4`                  | `theme.space[16]`             |
| `radius.md`          | `--mt-radius-md`               | `rounded-md`           | `theme.radius.md`             |
| `title.lg` (a size)  | `--mt-font-size-title-lg`      | `text-title-lg`        | `theme.fontSize.titleLg`      |
| `motion.fast`        | `--mt-motion-fast`             | `duration-fast`        | `theme.motion.fast`           |
| `elevation.2`        | `--mt-elevation-2`             | —                      | `theme.elevation[2]`          |
| font role (see next) | `--mt-font-body`               | `font-body`            | `theme.fontFamily.body`       |

- The `--mt-` prefix avoids clashes with the variables Tailwind v4 and shadcn define.
- Tailwind spacing keeps its usual keys (`p-4` is 16 px), because the design grid is the same 4-pt grid. Only the values point at our variables.
- Font sizes are `rem` on the web so browser text scaling works. Other sizes are `px`.

## Fonts

The design has no font variables, so roles are defined in `packages/tokens/src/fonts.mjs`:

| Role            | Family               | Used for                         |
| --------------- | -------------------- | -------------------------------- |
| `display`       | Fraunces             | Titles                           |
| `displayArabic` | Amiri                | Arabic titles                    |
| `body`          | Plus Jakarta Sans    | Text, buttons, prices            |
| `bodyArabic`    | IBM Plex Sans Arabic | Arabic text                      |
| `chart`         | Inter                | Chart axis labels and small data |

On the web, the Arabic family follows the Latin one in the same stack, so the browser picks per character. React Native has no fallback stacks and needs the separate roles. The extractor lists the families the design uses, and the build fails if one has no role.

## Outputs

1. `tokens.css`: light on `:root` and `[data-theme='light']`, dark on `[data-theme='dark']` (nestable, for CMS previews, as long as components use token classes and not `dark:`). Durations drop to `motion.reduced` when the user prefers reduced motion.
2. `tailwind-preset.js`: a JavaScript preset for Tailwind 4 (`@config`), used by the web side of `@sarwa/ui` and the web apps. It also loads in Tailwind 3, which only NativeWind would have needed (out per ADR 0012). Replaces colours, font sizes, families and radii so only tokens exist; extends spacing and durations.
3. `theme.ts`: `lightTheme`, `darkTheme` and the `Theme` type. Plain numbers and strings, no React Native import.

## Tests (Vitest)

- Every design variable reaches CSS and the RN theme in both modes, with the right value; opacity survives.
- The build rejects an unknown variable group, a missing mode, and a font with no role.
- Every CSS variable the preset uses exists in `tokens.css`.
- Tailwind 3 and Tailwind 4 compile real classes with the preset.
- Text and price colours meet WCAG AA (4.5:1) in both themes.
- Once, by hand: compare all variables with the live design through the `open-pencil` MCP server.

## Risks and decisions

- ADR 0004: Style Dictionary, and the design file as the single source of truth.
- Hand edits to generated files would be lost; the drift check catches them.

## Commits

1. `docs(tokens)`: this spec. 2. `fix(design)`: keep opacity, list fonts. 3. `feat(tokens)`: package, outputs, tests. 4. `ci`: drift check. 5. `docs(ai)`: skill, ADR, log.
