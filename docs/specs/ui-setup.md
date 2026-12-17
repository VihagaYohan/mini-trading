# Spec: UI library setup (`@sarwa/ui`)

- **Goal:** one package with one API per component and a web and a native implementation, proven end to end with one real component: `Text`.
- **Tier:** T1. **Branch:** `feat/ui-setup`. **Plan:** Phase 3.2 in `docs/EXECUTION_PLAN.md`.

## Scope

- `packages/ui`: build, types, tests and lint for both platforms.
- `ThemeProvider` (light or dark, English or Arabic) and `Text`, on web and native.
- Storybook for the web, with toolbars for theme, language and device width.
- Changesets and a publish workflow. Nothing is published now.
- ADR 0012, and updates to the skills `create-component` and `read-design`.

**Out of scope:** the other primitives (3.3), a public Storybook URL (3.5), loading fonts in the apps (4.x), React Native Storybook (see below).

## Text sizes

The design has 7 text sizes as variables. About half of its texts use another size that was typed in by hand. Yohan decided on 2026-12-17 to **use the 7 sizes only**, and to look at it again if something does not fit.

| Size in the design | We use | Variant   |
| ------------------ | ------ | --------- |
| 11, 12             | 12     | `caption` |
| 13, 14             | 14     | `label`   |
| 15, 16, 17         | 16     | `bodyMd`  |
| 18, 19, 20         | 18     | `bodyLg`  |
| 21 to 28           | 24     | `titleMd` |
| 30 to 38           | 36     | `titleLg` |
| 40 to 44           | 44     | `display` |

`price` is the eighth variant: 16, with digits of equal width. `check:ui-rules` rejects font sizes written as numbers in components, and Tailwind classes such as `text-[13px]`.

The design has no variables for weight and line height. They are read from its text layers and live in one file in `packages/ui`: titles in Fraunces Medium, the rest in Plus Jakarta Sans. Line height is 1.5, as in the design's paragraphs; with less, Arabic titles lose the dots under their letters.

## How one package serves two platforms

- Each component has `Name.types.ts`, `Name.web.tsx` and `Name.native.tsx`. Its `index.ts` imports `./Name`, and the build picks the file.
- tsup builds `dist/web` and `dist/native`. `exports` offers the native build under the `react-native` condition, which Metro sets, and the web build to everyone else.
- Apps use the built package, also inside the monorepo, so they need no special bundler settings. Turborepo builds it first.
- **Web:** Tailwind classes from the tokens preset, compiled into `@sarwa/ui/styles.css` together with the tokens. A consumer does not need Tailwind.
- **Native:** `StyleSheet` values from the tokens theme, through `ThemeProvider`.
- `@sarwa/tokens` is built in, so the published package does not depend on a private one.

## `Text`

Props: `variant`, `tone`, `weight`, `align` (`start`, `center`, `end`), `lines`, `heading` (1 to 4), `ltr` (prices and tickers inside Arabic), `accessibilityLabel`, `id`, `testID`. No `className` or `style`: a screen that needs something else needs a variant.

## Storybook

- **Web:** Vite, with the accessibility addon. Toolbars: Light / Dark, English / العربية, and widths 390, 820 and 1440 from the design.
- **React Native:** it runs on a device, inside an Expo app, and there is none before Phase 4. A separate app only for stories would mean a second native build to maintain. So `apps/mobile` will host it behind an environment variable. Stories are written once, without platform code, and both use them.

## Publishing

- Changesets keeps versions and the changelog.
- GitHub Packages accepts only the owner's own scope, so `@sarwa/ui` cannot be published from this account. The workflow publishes a copy named `@<owner>/sarwa-ui`. Code keeps importing `@sarwa/ui`.
- Started by hand, on `main`, after a green CI run. A dry run is the default. `private: true` stays in the manifest, so a stray `pnpm publish` does nothing.

## Tests

- Web: Testing Library. Every variant, headings, truncation, left-to-right isolation, accessible label.
- Native: React Native Testing Library under Jest, the only runner that supports React Native. The same cases.
- Every story renders in both themes and both languages.
- The built package: each condition resolves to its own platform, no import of a private package, and every class that the components use exists in `styles.css`.
- By hand: Storybook in all theme and language combinations.

## Commits

1. `docs(ui)`: this spec. 2. `feat(ui)`: package, `ThemeProvider`, `Text`, tests. 3. `feat(ui)`: Storybook. 4. `ci(ui)`: Changesets and publish workflow. 5. `docs(ai)`: ADR, skills, log.
