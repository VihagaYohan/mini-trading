# Spec: mobile app (`apps/mobile`, Expo)

- **Goal:** the Expo app for phone and tablet with the T1 screens (code-built Home, Markets, Detail, Watchlist, Settings), Google sign-in, PostHog, Arabic with right-to-left layout, light and dark, on a development build that reviewers can install.
- **Tier:** T1 (tablet-portrait rail and CMS pages are T2). **Plan:** Phase 4.1 in `docs/EXECUTION_PLAN.md`. **Features:** `docs/features/01-mobile-app.md`. **Design:** `Mobile · Expo` frames in `design/out/frames.md`.
- **Branches:** one per PR below, `feat/mobile-<thing>`. This spec: `claude/project-thread-tk4pzm`.

## Versions (checked 18 Dec 2026 on npm and expo.dev, not from memory)

| Package                            | Version              | Note                                                                                                                       |
| ---------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `expo`                             | 58.1.x (SDK 58)      | React Native **0.88.2**, React **19.3.0**: the same React Native as `@sarwa/ui`. SDK 59 (RN 0.89) is beta until January.   |
| `expo-router`                      | ~58.1.1              | Other Expo modules through `npx expo install`, which picks the SDK's versions.                                             |
| `react-native-nitro-google-signin` | 2.3.x                | With `react-native-nitro-modules` ^0.37. Needs a development build. Its compatibility page lists RN up to 0.87: see risks. |
| `posthog-react-native`             | 5.4.x                | With its Expo peers (`expo-file-system`, `expo-application`, `expo-device`, `expo-localization`) and the config plugin.    |
| `@storybook/react-native`          | 11.0.x               | Same major as the web Storybook (11).                                                                                      |
| `eas-cli`                          | 28.x                 | Global or `npx`.                                                                                                           |
| Node                               | 22.13+ (`.nvmrc` 22) | SDK 58 does not support odd releases (23, 25).                                                                             |

React must be one copy in the workspace. Target: `react` peer `^19.0.0` in `@sarwa/ui` and `@mini/core`, and their dev dependency pinned to `19.3.0`, Expo's version (today they use `^19.3.1`). The root gets a pnpm override only if `pnpm why react` still shows two.

## Creating `apps/mobile` in the monorepo

1. `npx create-expo-app@latest apps/mobile --template default@sdk-58 --no-install`, then rename to `@mini/mobile` and `pnpm install` from the root.
2. Keep the `AGENTS.md` that the template writes as `apps/mobile/AGENTS.md`, cut to what applies, with a link to the root `AGENTS.md`, which wins on conflicts. Delete the template's demo screens and components.
3. **Metro:** SDK 58 configures monorepos by itself (`expo/metro-config`, pnpm's isolated layout supported since SDK 54). `metro.config.js` only wraps the default config for PostHog (`getPostHogExpoConfig`) and Storybook (`withStorybook`), nothing else. `nodeLinker: hoisted` in `pnpm-workspace.yaml` only if a native module fails to link, and then with an ADR.
4. **Workspace packages:** `@sarwa/ui` (built: Metro picks `dist/native` through the `react-native` condition, ADR 0012), `@sarwa/tokens` (theme and font names), `@mini/core` and `@mini/contracts` (TypeScript source, which Metro compiles). `react-native-svg` from `npx expo install`, for the charts.
5. Turborepo: `build` of `@sarwa/ui` runs before `dev`, `typecheck` and `test` of the app. `dependency-cruiser` gets `apps/mobile` in its rules (apps never import each other; no deep imports into `packages/*/src`).
6. Config through `app.config.ts` and zod: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WS_URL`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME`, `EXPO_PUBLIC_POSTHOG_API_KEY`, `EXPO_PUBLIC_POSTHOG_HOST`, `STORYBOOK_ENABLED`. `.env.example` lists them; no real value is committed. Without a PostHog key the app uses `createMemoryFlags` and a no-op analytics client.
7. App identity (decided by Yohan on 18 Dec): name "Mini Trade", scheme `minitrade` (deep links `minitrade://markets/AAPL`; `sarwa://` would brand the app as Sarwa's), bundle id and package `com.vihagayohan.minitrade`, icon and splash from the `Splash · 390` frame.

## Expo Router layout

```
app/
  _layout.tsx               providers: Query, Redux, ThemeProvider, i18n, FeatureFlags, PostHog, session, socket
  (tabs)/_layout.tsx        the adaptive shell
  (tabs)/index.tsx          /            code-built Home
  (tabs)/markets/_layout.tsx  Stack on compact and medium; split view on expanded
  (tabs)/markets/index.tsx  /markets
  (tabs)/markets/[symbol].tsx /markets/AAPL
  (tabs)/watchlist/_layout.tsx  same pattern as markets
  (tabs)/watchlist/index.tsx /watchlist
  (tabs)/watchlist/[symbol].tsx /watchlist/AAPL: the same detail screen as /markets/AAPL
  (tabs)/settings.tsx       /settings
  sign-in.tsx               modal: demo account sign-in (Google sign-in still to come)
  +not-found.tsx
src/
  platform/                 adapters that import native modules (see core section)
  shell/                    AdaptiveShell, SplitView: composition of @sarwa/ui pieces, no own styling
  screens/                  one component per screen; route files only read params and render a screen
```

- **Shell by size class** (`useSizeClass` from core, fed by `useWindowDimensions`):
  - compact (< 600): bottom tab bar, Home, Markets, Watchlist, Settings (`Settings · 390`: 84 high, selected tab tinted). Detail is pushed on the tab's stack.
  - medium (600–1024): **T1** keeps the tab bar and pushes detail. **T2**: navigation rail on the start edge (`Markets · 820`, 104 wide).
  - expanded (> 1024): sidebar on the start edge (`Markets · 1180`, 190 wide) and a list–detail split on Markets and Watchlist (list 390, detail fills the rest). The selected symbol stays in the URL (`/markets/AAPL`), so rotation, Split View and Stage Manager keep it; selecting a row replaces the detail, it does not push. Empty detail: "Select a stock".
- **Detail from the watchlist** has its own route, `/watchlist/[symbol]`, that renders the same screen as `/markets/[symbol]`. On compact and medium it is pushed on the Watchlist stack, so Back returns to the watchlist and the Watchlist tab stays selected. On expanded the split view of Watchlist uses this route for its detail pane, like Markets uses `/markets/[symbol]`. Shared links and CMS actions use `/markets/AAPL`, the one public address of a stock.
- The custom tab bar, rail and sidebar replace the default tab bar through the `tabBar` prop of the router's `Tabs`, so routes stay the same in every shell.
- `ConnectionStatus` under the header when the socket is not healthy; "Simulated market · 24/7" in the Markets header.
- RTL: the router and the pieces use `start`/`end`; tab order, rail, sidebar and panes mirror; charts and prices do not.

## What must exist first

**`@sarwa/ui`** (skills `create-component` and `create-widget`, web and native, stories and tests):

| Piece                          | Notes                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `ThemeSwitcher`                | Light / Dark / System, a `SegmentedControl` with labels from props.                                                 |
| `AccountMenu`                  | signed out (sign-in action) and signed in (avatar, name, email, sign out).                                          |
| `MarketSummaryCard`            | index-like summary, up/down, loading.                                                                               |
| `TabBar`, `NavRail`, `Sidebar` | one item list (icon, label, selected, badge-free); the app passes routes and `onSelect`. `NavRail` can wait for T2. |
| `SplitView`                    | two panes, start pane fixed width from the layout tokens, end pane empty state.                                     |

The design tints the selected tab with `price.flashUp`. A navigation item is not a price, so the pieces get a token of their own, **`nav.selected`** (decided by Yohan on 18 Dec), added to the design's variables and synced with `sync-tokens` in PR 2. Same values as `price.flashUp` today, so nothing looks different; no alpha on `brand` at runtime.

**Built in PR 1 (18 Dec), and what is left open:**

- `MarketSummaryCard` sits on `Card variant="brand"` (texts in the tone `onBrandSurface` since PR 2) and shows the value in a new numeric `Text` variant, `priceXl`: 36, the design's 32 on the type scale. At 44 (`display`) the line did not fit next to the value on a 390 phone. The line hides when the card is narrower than value plus line.
- The change on the card has no price colour: up and down colours are too faint on the brand colour (2.4:1 in light). It keeps the arrow and the sign, and `changeLabel` (required) says the direction in words. The design's lime change and pale subtitle have no tokens; they are left out.
- ~~Open, for Yohan~~ Decided 18 Dec ("Dark green, as designed"): the card stays dark green with white text in both themes, with the design variables `brand.surface` and `brand.onSurface` (PR 2). ~~The skeleton keeps `border.subtle`~~ Changed on 19 Dec: it glared on the green, so the card's loading shapes use `brand.onSurface` at 20% (see PR 2 below).
- The card's icon is `chart`; the design draws Lucide's `activity`, which `Icon` does not have yet.
- `AccountMenu` uses rows of 56 (`ListItem` `md`); the design's account row is 71. `ListItem` got `busy`: the row keeps the focus and says that it works, where `disabled` would drop the focus. Sign out is a neutral row, as in the design.

**Built in PR 2 (18 Dec), with the review fixes of 19 Dec:**

- `TabBar`, `Sidebar` (`full` and `rail`, so no separate `NavRail`) and `SplitView`, web and native. They share one item type, `NavItem` (key, label, icon, optional `href`). Web: a `nav` landmark with `aria-current="page"` on the open place (links where there is an `href`); native: `tablist` and `tab` roles with the selected state. `SplitView` names its two panes on web (`markets.pane.list`, `markets.pane.detail`) and shows `EmptyState` until a stock is open.
- Yohan added the three variables through the OpenPencil MCP session and saved the file. OpenPencil's MCP refuses dots in new names, so they are `nav/selected`, `brand/surface` and `brand/onSurface`; `@sarwa/tokens` reads `/` as `.`. Renaming them with dots in OpenPencil changes nothing in the code. The build fails if both spellings of one name exist. `design/out/tokens.json` keeps the slash names, so search it for `nav/selected`.
- The `brand` card now uses `brand.surface` and the new tone `onBrandSurface`; pressing it dims it (an outline hardly shows on the green, and `brand.primaryPressed` is lime in dark mode). Its loading shapes are `brand.onSurface` at 20% (`Skeleton onBrandSurface`), and the sidebar's mark is `brand.surface` too, as in the dark design frames.
- The full sidebar stacks the 52 mark above "Mini Trade", matching the 190px mobile layout and keeping the app name on one line at `titleMd`; the rail shows only the centered mark.
- Without `onPress`, the card is read in four stops (title, value, change, subtitle). One sentence for the static card would need a labelled group in `Stack`; left for PR 8 (Home) if VoiceOver shows it is needed.
- `TabBar` takes `bottomInset` on native (the shell passes `useSafeAreaInsets().bottom`); on web it adds `env(safe-area-inset-bottom)`, which is 0 until `apps/web/index.html` sets `viewport-fit=cover` (left for the web shell, as the rest of the page would then need its own insets). Screens inside the shell take the safe-area edges `SCREEN_EDGES` (top, left, right): the shell owns the bottom one, below the tab bar on phones and below the content next to the sidebar.

**`@mini/core`** keeps only ports and logic; anything that imports a native module lives in `apps/mobile/src/platform` (AGENTS.md rule 1; `core-auth-flags-size.md` already left the adapters to the apps):

- `@mini/core/watchlist`: Query hooks for `GET`, `PUT`, `DELETE /watchlist` through `authorized`, optimistic toggles with rollback and an undo, and a guest store on an injected key-value port (same shape as `AuthStorage`). After `signIn` it sends `POST /watchlist/merge` once and returns `added` for the "3 stocks synced" toast; the guest list stays on the device after sign-out. A queue for offline changes when signed in.
- `@mini/core/analytics`: an `Analytics` port (`track(event, props)`, `screen(name)`), typed events from `00-shared-foundations.md` §6, a memory version for tests. PostHog stays behind it and behind the existing `createPostHogFlags`.
- **In the app** (`src/platform`): `secureStorage` (SecureStore, for the refresh token and the sign-out marker), `guestStorage` (SecureStore too: small, no extra dependency), `googleIdToken()` (Nitro: `GoogleOneTapSignIn.signIn`, then `createAccount`, then `presentExplicitSignIn`; returns the `idToken` or `cancelled`), the PostHog client and its adapters, `AppState` → `restore()` and socket wake-up.

## Fonts

`expo-font` config plugin embeds the files at build time (no loading spinner): Fraunces 500/600, Plus Jakarta Sans 400–700, IBM Plex Sans Arabic 400–700, Amiri 400/700, Inter 400/600 (chart), under the family names of `@sarwa/tokens`. `@sarwa/ui` native sets a family plus a numeric weight; Android needs each weight registered under the same family (the plugin's per-weight font definitions). If that does not work on the device, `@sarwa/ui` maps family and weight to one file name per weight; this is the first thing the on-device check below confirms. Text must scale to 200% without clipping.

## Arabic and right-to-left

- Language at launch: the saved choice, else the device (`expo-localization`), else English; `arabic-language` flag off hides Arabic.
- Direction needs a restart on native: on a change, `I18nManager.allowRTL(true)` and `forceRTL(isArabic)`, show the notice from the feature doc ("The app will restart…"), then `Updates.reloadAsync()` (`expo-updates`, also used for EAS Update). In development without updates, `DevSettings.reload()`.
- The `expo-localization` config plugin with `supportsRTL: true` and `supportedLocales: ['en', 'ar']` (native build settings), so the first launch on an Arabic device is already right-to-left.
- Numbers with `ar-AE-u-nu-latn`; prices and tickers stay LTR through `Text ltr`.

## Development build and EAS (free plan)

- `eas login`, `eas init` (owner), then `eas.json`:
  - `development`: `developmentClient: true`, `distribution: internal`, Android `buildType: apk`.
  - `development-simulator`: extends `development`, `ios.simulator: true` (no Apple Developer account needed).
  - `preview`: `distribution: internal`, Android `apk`, iOS simulator, `channel: preview` for EAS Update.
  - Node pinned to the `.nvmrc` version in every profile.
- **Build choice (decided by Yohan on 18 Dec):** development builds are local, `npx expo run:android` and `npx expo run:ios` on the Mac, with no build credits. EAS builds only the `preview` profile: the Android APK link for reviewers (and the iOS simulator build if credits allow).
- EAS Update: `eas update --channel preview` after a JS-only change. Expo's agentic workflows and Simulators are out (ADR 0014).

## React Native Storybook (ADR 0012)

- `@storybook/react-native` 11 inside `apps/mobile`, stories read from `packages/ui/src/**/*.stories.tsx` (the same files as the web Storybook).
- `metro.config.js` wraps with `withStorybook`; `STORYBOOK_ENABLED=true` swaps the entry point (`pnpm --filter @mini/mobile storybook`). Without it the wrapper does nothing and no Storybook code is bundled.
- Story decorators: theme, language and direction, like the web toolbars.

## Tests

- Jest with `jest-expo` and React Native Testing Library, matching the native tests of `@sarwa/ui`. **No shared Jest preset in `packages/config`:** the app uses `jest-expo` and `@sarwa/ui` the React Native preset with its own Babel transform, so the two configs share only a line or two.
- Units: shell choice per size class, split view selection from the URL, language switch (calls `forceRTL` and reload), sign-in flow states (cancelled is silent, error toast, merge toast), platform adapters with the native modules mocked.
- Screens: each state of the feature doc (loading skeleton, empty, error with retry, offline banner, stale) with fake core clients; Arabic render of Markets, Detail and Home.
- Core additions: Vitest, like the rest of core (merge once, rollback, offline queue, storage failure).
- CI runs `typecheck`, `lint`, `test` for the app; no device in CI (ADR 0014).

## On-device check (ADR 0012)

Before the screens PRs merge, on the Android development build and the iOS simulator, with the native Storybook: every text variant in both fonts and weights; Arabic in Amiri and IBM Plex Sans Arabic with dots not cut; **an Arabic line that starts with a Latin name (for example "AAPL ارتفع")**, on Android first, where the direction may follow the first letter; prices LTR inside Arabic; font scale 200%; light and dark. Screenshots go into the PR and findings into `docs/reviews/`.

## New skill: `add-screen`

`.claude/skills/add-screen/SKILL.md`: route file in `app/` that only reads params, screen in its feature folder `src/features/<feature>/` composed from `@sarwa/ui` only, data from core hooks, every state of the feature doc, keys through `add-translation-key`, analytics `screen_viewed`, tests for each state, a check in Arabic and on each size class, and the web counterpart noted for 4.2.

## PR breakdown

| #   | PR                                                                 | Done when                                                                                                                                                                                                                               |
| --- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `feat(ui)`: ThemeSwitcher, AccountMenu, MarketSummaryCard          | web + native, stories, tests, both themes and languages; `/review` clean.                                                                                                                                                               |
| 2   | `feat(ui)`: TabBar, Sidebar, SplitView, token `nav.selected`       | same as 1, and `tokens:check` passes with `nav.selected`; `NavRail` may follow in T2.                                                                                                                                                   |
| 3   | `feat(core)`: watchlist client, guest store, merge, analytics port | Vitest for merge once, rollback, offline queue, storage failure; no React Native import (`deps:check`).                                                                                                                                 |
| 4   | `feat(mobile)`: scaffold                                           | app in the workspace, providers, config with zod, fonts embedded, empty tabs; one React (`19.3.0`; peer `^19.0.0` in `ui` and `core`, dev pin `19.3.0`); `typecheck`, `lint`, `test` in CI; local Android dev build installs and opens. |
| 5   | `feat(mobile)`: native Storybook + on-device check                 | stories run on Android and the iOS simulator; the check above done with screenshots; fixes in `@sarwa/ui` if needed.                                                                                                                    |
| 6   | `feat(mobile)`: adaptive shell + `add-screen` skill                | tab bar on phone, sidebar and split view on tablet landscape, URL keeps the selection on rotation; Back from `/watchlist/AAPL` returns to the watchlist; tests per size class.                                                          |
| 7   | `feat(mobile)`: Markets and Detail                                 | live prices batched, search and sort, chart ranges, every state; Arabic check.                                                                                                                                                          |
| 8   | `feat(mobile)`: Watchlist and code-built Home                      | guest list, undo, empty state, Home sections; Arabic check.                                                                                                                                                                             |
| 9   | `feat(mobile)`: Settings, Google sign-in, PostHog, Arabic restart  | sign-in and merge toast on a device with real client IDs, sign-out keeps the guest list, events visible in PostHog, language switch restarts into RTL.                                                                                  |
| 10  | `ci(mobile)`: EAS profiles and preview build                       | APK link (and the iOS simulator build if credits allow) from the EAS `preview` profile, EAS Update on channel `preview`; links in the README.                                                                                           |

PRs 1–3 can run in parallel worktrees; 4 can start beside them; 6–9 need 1–5.

## What the owner provides

- Google Cloud OAuth clients in one project: **Web** client ID (the `idToken` audience, also added to the API's `GOOGLE_CLIENT_IDS`), **iOS** client ID (its reversed form is the URL scheme), **Android** client with package `com.vihagayohan.minitrade` and the SHA-1 of the EAS development keystore (and later of the preview keystore).
- PostHog project API key and host (US or EU).
- `eas login` and `eas init` on the Mac (writes the project ID into the config).
- Node 22 on the Mac (`nvm install 22`): only Node 25 is installed, which SDK 58 does not support.

## Risks and decisions

- **Nitro and RN 0.88:** the package's compatibility page lists RN up to 0.87 for its 2.0 line; the current 2.3.1 declares `react-native >= 0.76`. PR 4 builds it first. If it fails, fall back to `@react-native-google-signin/google-signin` with an ADR.
- **Android font weights** and **the Arabic first-letter direction:** answered by PR 5 before the screens.
- **Expo SDK 59** comes in January: stay on 58 for the take-home.
- **A guest watchlist on a shared device:** it stays on the device after sign-out (feature doc), and the next person who signs in there merges it into their account. Accepted for the take-home; the sign-in toast says how many stocks were added, and they can be removed.
- New ADRs: only if the Google library changes or `nodeLinker: hoisted` is needed. The `minitrade` scheme, the `nav.selected` token and the build choice are recorded in this spec.
