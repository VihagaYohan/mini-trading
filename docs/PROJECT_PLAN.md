# Sarwa take-home plan v3: AI-first full-stack trading platform

Dec 17, 2026 · @Yohan

> **Status: scope frozen on 17 Dec 2026, 1:38 AM (Colombo).** Build order: Tier 1 → Tier 2 → Tier 3. Live copy: https://claude.ai/artifact/XtgAmoEAQam3Wg7ojRMh8L

Replaces v2. New since v2: Node.js backend instead of Spring Boot, three frontends (Expo mobile, React trading web, React CMS), Google sign-in, PostHog feature flags, push notifications, translations edited in the CMS, and Expo’s official AI tooling. **Due:** Mon 21 Dec at the latest; aim to submit Sun 20 Dec night.

## 0. Scope check (read this first)

You’re right that they want to see how you speed up delivery with AI: skills, agents, workflows. That argues for an ambitious build *and* a visible, repeatable AI process. But the brief also says “treat this as code a team will keep building on”. A reviewer will judge depth before breadth: one half-working feature hurts more than a missing one.

| Block | Estimate |
| --- | --- |
| Core from v2 (backend, sockets, DB, mobile, trading web, tests, CI/CD, GCP, i18n), now on Node | \~34 h |
| PostHog feature flags + analytics (mobile, web, backend) | \~3 h |
| Google sign-in (mobile, web, CMS) + backend sessions + guest→account watchlist merge | \~6 h |
| CMS app for translations + versioned publish + live reload in apps | \~7 h |
| Push notifications (price alerts) | \~5 h |
| Dev build + EAS setup (needed because of native modules) | \~2 h |
| **Total** | **\~57 h** |

Realistic time from now to Monday with your contract work is about 40–45 hours. So the plan is **tiered and built in order**, with something complete and demoable at the end of every tier:

- **Tier 1 (must ship):** the brief + your nine points + English/Arabic + PostHog flags + Google sign-in.
- **Tier 2 (should ship):** CMS for translations.
- **Tier 3 (stretch):** push price alerts. If it doesn’t make it, it’s designed in an ADR, hidden behind a PostHog flag, and listed under “next”.

**Update 17 Dec:** the design system and the cross-platform UI library with Storybook (section 2a) add about 9 hours, bringing the total to **\~66 h**. Because every screen depends on the library, it goes into **Tier 1**. Honest consequence: push (Tier 3) will very likely not make it, and the CMS (Tier 2) depends on how fast Tier 1 lands. Heavy use of the component skill and parallel agents is what keeps Tier 2 alive.

**Update 17 Dec, 1:35 AM:** with the server-driven CMS (\~14 h) and responsive/adaptive layouts (\~5 h), the full scope is now about **75 hours** against roughly 40–45 available. Recommendation: **freeze scope here.** Tier 1 alone is about 45 hours and is already a strong submission; Tier 2 and 3 happen only as far as AI parallelism gets us.

AI is how we close the gap: parallel agents on separate apps in separate git worktrees, shared contracts so agents can’t drift, and skills that turn repeated tasks (endpoint, screen, translation key) into one command.

## 1. Node.js or Spring Boot?

**Recommendation: Node.js (TypeScript). It’s an advantage for this role, not a disadvantage.**

- **One language end to end.** The same zod schemas validate REST bodies and socket messages on the server and type them in all three apps. No OpenAPI codegen step, no drift.
- **Frontend reviewers can read every line.** This is a frontend role; Java would be the one part they skim.
- **AI works faster in one TS monorepo:** one toolchain, one test runner, one lint config, agents can change contract + server + clients in a single pass.
- **Better fit for Cloud Run:** Node starts in under a second, so scale-to-zero is fine. Spring Boot would need min-instances or native images to avoid 5–10 s cold starts.
- **What you lose:** the “breadth” signal of Java. Your CV already shows Spring Boot, so you can mention it was considered (it’s in the ADR) and why TS won.
- **The real risk with Node** is that it doesn’t enforce structure. We counter that with a hexagonal layout and `dependency-cruiser` rules in CI that fail if the domain imports Fastify, Drizzle or anything outside it (the Node equivalent of ArchUnit).

**Backend stack:** Fastify, `@fastify/websocket`, zod, Drizzle ORM + drizzle-kit migrations on Postgres, `google-auth-library` for ID-token checks, `posthog-node`, `expo-server-sdk` for push, pino logging, Vitest + Testcontainers.

## 2. Apps and repository

Turborepo + pnpm workspaces (cached, parallel builds; CI only rebuilds what changed).

```
sarwa-trading/
  apps/
    api/          # Node + Fastify, hexagonal: domain / application / adapters
    mobile/       # Expo + Expo Router, dev build (EAS)
    web/          # React + Vite trading app, Tailwind + shadcn/ui
    cms/          # React + Vite admin: translations, publish, (flags link to PostHog)
  packages/
    contracts/    # zod schemas: REST, socket protocol, auth, i18n bundles
    core/         # api + socket clients, store, query hooks, formatters, i18n runtime, auth client, flags wrapper
    ui/           # @sarwa/ui npm package: components + widgets for web AND mobile (.web.tsx/.native.tsx), Storybook
    tokens/       # @sarwa/tokens: design tokens -> CSS variables, Tailwind preset, RN theme
    config/       # tsconfig, eslint, vitest presets
  design/         # OpenPencil .op files
  infra/          # gcloud scripts, Dockerfiles
  docs/           # adr/, architecture.md, db-performance.md, ai-workflow.md
  .claude/        # skills, agents, hooks, settings (Expo plugin enabled)
  AGENTS.md       # Expo-standard agent instructions; CLAUDE.md imports it
  .github/workflows/
```

**Hosting:** api on Cloud Run + Cloud SQL Postgres (Docker, Artifact Registry). Web and CMS on Vercel (two projects). Mobile through EAS Build (Android APK link + iOS simulator build) and EAS Update for JS changes.

## 2a. Design system and UI component library

### Design system (`@sarwa/tokens`)

- **Foundations:** colour primitives → semantic tokens (`bg.surface`, `text.muted`, `price.up`, `price.down`, `price.flash`), light and dark; type scale with a Latin + Arabic font pair; 4-pt spacing; radius; elevation; motion durations (and a reduced-motion variant); icon sizes.
- **Fintech rules:** up/down colours that pass WCAG AA and are colour-blind safe, always paired with ▲▼ and a sign; tabular numerals for prices; prices and tickers stay LTR inside Arabic text.
- **Source of truth:** one JSON token file (aligned with your OpenPencil variables), built with Style Dictionary into CSS variables (which shadcn theming uses), a Tailwind preset, and a typed RN theme object. Change a colour once, every app updates.
- **Who does what:** I draft the token set and component specs; you shape the look in OpenPencil; the OpenPencil MCP lets agents read the design file to keep code and design in sync.
- **Guardrail:** a lint rule fails CI on raw hex colours or pixel values outside `@sarwa/tokens`.

### UI library (`@sarwa/ui`), one package for web and mobile

- **How one package serves both:** each component has one shared props type and two implementations. `Button.web.tsx` uses shadcn/Radix + Tailwind; `Button.native.tsx` uses React Native with plain style objects from the tokens theme (**changed 17 Dec, ADR 0012:** not NativeWind). Vite and Metro pick the right file automatically. Same API everywhere, best-native result on each platform. This is the same idea as your Dialog UI kit.
- **Primitives:** Text, Button, IconButton, Card, Badge, Input, Switch, SegmentedControl/Tabs, Skeleton, Toast, Sheet/Dialog, Avatar, Banner, EmptyState, ErrorState.
- **Widgets (trading-specific):** PriceText (tick flash, tabular digits), ChangeBadge, StockRow, Sparkline, PriceChart with scrubbing (chart maths shared, SVG rendering per platform), RangeSelector, WatchlistStar, ConnectionStatus, LanguageSwitcher, GoogleSignInButton.
- **Every component ships with:** stories, unit tests, accessibility props (roles, labels), RTL support, light/dark, and token-only styling.
- **Storybook:** Storybook for web (Vite), deployed to Vercel as a public URL for reviewers, with Foundations pages (colours, type, spacing) and a11y + RTL + theme toolbar. The native flavours run in React Native Storybook on a device, hosted inside `apps/mobile` behind an environment variable, not in a separate app (ADR 0012).
- **A real npm package:** built with tsup, versioned with Changesets, published to GitHub Packages from CI on release (as `@vihagayohan/sarwa-ui`, because GitHub Packages only accepts the owner's scope; code still imports `@sarwa/ui`). Inside the monorepo the apps use the workspace version, so development stays fast. Visual regression (Chromatic or Playwright screenshots) if time allows.
- **Cost:** about 9 hours, much of it automated by the `create-component` skill below.

## 3. Features and how each is designed

### 3.1 Trading core (from v2, unchanged in spirit)

Live prices over WebSocket from our own simulator behind a `PriceFeed` port; history from per-resolution candle tables; watchlist; batching ticks on the client; reconnect with backoff; full loading, error and empty states; English/Arabic with RTL.

### 3.2 Google sign-in

- **Mobile:** `react-native-nitro-google-signin` with its Expo config plugin. It doesn’t run in Expo Go, so the mobile app moves to a dev build (`expo-dev-client`) and reviewers get an EAS install link instead of an Expo Go QR.
- **Web and CMS:** Google Identity Services.
- **Backend:** verifies the Google ID token, upserts the user, and issues its own short-lived access token plus a rotating refresh token (httpOnly cookie on web, SecureStore on mobile). Apps never trust Google tokens directly beyond sign-in.
- **Guest first.** Reviewers can use everything without signing in; the watchlist lives locally and **merges into the account** on sign-in. Sign-in adds sync across devices and price alerts.
- **CMS access:** admin role from an email allowlist (env var).
- **Watch out:** the Google OAuth consent screen must be published (basic scopes need no Google review), or only listed test users can sign in.

### 3.3 PostHog feature flags and analytics

- `posthog-react-native` (Expo-supported), `posthog-js` on web/CMS, `posthog-node` on the API, all behind one `useFlag()` / `FeatureFlags` port in `packages/core` so the vendor can be swapped.
- **Flags we’ll actually use:** `price-alerts` (gates Tier 3), `chart-scrubbing`, `arabic-language`, `cms-live-reload`. Each has a safe default when PostHog is unreachable, and the README shows a kill-switch demo.
- **Events:** `stock_viewed`, `range_changed`, `watchlist_toggled`, `signed_in`. No personal data in events; PostHog EU region.

### 3.4 CMS: server-driven layouts, content and translations

**Purpose (17 Dec):** the CMS changes page layouts, page content and translations in **both** the mobile and web apps without a release, like an over-the-air update but for structure and content. It’s server-driven UI, the same model as your Dialog work.

- **What’s server-driven, what isn’t:** the **Home/Discover** page is fully composed in the CMS; the **stock detail** page’s section order and optional sections (key stats, about, promo) come from the CMS; the **stock list and watchlist** stay in code because they’re performance-critical live views. The ADR explains this line.
- **Page schema (in `packages/contracts`):** a page is a list of sections, each `{ id, widget, version, props, actions, visibility }`. `widget` names an entry in the widget registry; `props` are validated by that widget’s own zod schema; `actions` are declarative (`navigate`, `openStock`, `toggleWatchlist`, `openUrl`); `visibility` can depend on locale, signed-in state or a PostHog flag.
- **Server sends structure, not live data.** A section says `{ widget: "stockCarousel", props: { source: "topMovers", limit: 5 } }`; the app fills it with live prices through the same hooks and socket. Layouts stay small and cacheable, prices stay real-time.
- **Widget registry:** the same widget names map to `@sarwa/ui` components on web and on mobile. Widgets: HeroBanner, PromoCard, StockCarousel, MarketMovers, WatchlistSummary, RichText, SectionHeader, KeyStats, Divider/Spacer.
- **Safe evolution:** each widget has a `version` and a `minAppVersion`. An app that doesn’t know a widget or version skips it (or shows a neutral placeholder) instead of crashing. Every layout falls back to the last good cached copy, then to a bundled default.
- **Localised content:** text props are `{ en, ar }`; UI strings (buttons, labels) are managed in the same CMS as translation keys with draft → publish.
- **CMS app (React + shadcn):** pages list; section list with drag-to-reorder (dnd-kit); add a section from the registry; a props form **generated from the widget’s zod schema**; English/Arabic fields side by side; **live preview** using the real `@sarwa/ui` web widgets in phone and desktop frames, LTR and RTL; draft → publish with versions and one-click rollback; audit (who, when).
- **Delivery:** `/pages/:slug?locale=` with ETag caching. On publish, the API sends `layout.updated` / `i18n.updated` over the existing WebSocket, and open apps re-render instantly, with no store release and no EAS Update.
- **Tables:** `page`, `page_version (page_id, version, schema_json, status, published_by, published_at)`, `translation`, `translation_release`. JSONB for the layout, validated on write.
- **Interview angle:** EAS Update ships new *code* over the air; the CMS ships new *layout and content* without any update. Know when to use which.
- **Cost:** about 11 hours (up from 7 for translations only). It stays Tier 2, so trading features come first.

**Data loading driven by the page (17 Dec)**

- Each widget in the registry declares its **data source**: an id from a server-side catalogue (`topMovers`, `watchlist`, `stockQuote`, `stockHistory`, `marketSummary`, `featuredStocks`) plus typed params, e.g. `{ source: "topMovers", params: { limit: 5 } }`.
- When a page loads, a `PageRenderer` in `packages/core` walks its sections, collects every data requirement, and fetches **only what that page needs**, in parallel, through TanStack Query (shared cache, de-duplicated if two widgets need the same data). Socket subscriptions are opened only for the symbols on that page.
- Each section loads and fails on its own: skeleton while loading, a section-level error with retry, and the rest of the page keeps working.
- The backend exposes the data sources as normal REST endpoints. A source can’t be invented by the CMS: the CMS only picks from the registered list, and the API validates params. That keeps the CMS from becoming a way to call arbitrary APIs.
- Optional optimisation (ADR): a `/pages/:slug/resolve` endpoint that returns layout + initial data in one round trip for faster first paint; live updates still come over the socket.

**Navigation controlled by the CMS**

- Every interactive part of a widget exposes named **events** (`onPress`, `onPricePress`, `onCtaPress`, `onItemPress`). In the CMS you attach an **action** to each event: `navigate` to a route, `openPage` (another CMS page by slug), `openUrl` (external, allowlisted domains), `toggleWatchlist`, `track` (PostHog event).
- Routes come from a typed **route registry** shared by both apps (`home`, `stock/:symbol`, `watchlist`, `settings`, `page/:slug`). The CMS shows these as a dropdown with parameter fields, and params can bind to item data (e.g. `{ symbol: "$item.symbol" }`).
- One URL format for both platforms: the same path works as a web URL and as a mobile deep link (`minitrade://markets/AAPL`), so a CMS action means the same thing everywhere.
- `page/:slug` lets the CMS create **new pages and link to them** without any release.
- Safety: unknown routes or missing params fall back to a safe default (stay on page + log to PostHog); actions are validated on publish so a broken link can’t be published.
- Cost: about +3 hours on top of the CMS estimate (\~14 h total). Still Tier 2.

### 3.5 Push notifications (Tier 3)

- **Feature:** price alerts. “Notify me when AAPL goes above 200.”
- `expo-notifications` registers an Expo push token per device, stored against the user. The API checks alerts on each tick batch (indexed by symbol in memory) and sends through the Expo Push Service, de-duplicated so one alert fires once.
- Tapping a notification deep-links to `stock/[symbol]`.
- **Limits:** Android works with Firebase credentials via EAS. iOS push needs a paid Apple Developer account. If you don’t have one, we ship Android only and say so in the README.
- Gated by the `price-alerts` flag.

### 3.6 Responsive widgets and adaptive layouts

- **Size classes in `@sarwa/tokens`:** compact (< 600 px), medium (600–1024), expanded (> 1024). One `useSizeClass()` hook in `packages/core` (window size on RN, `matchMedia` on web) that reacts to rotation, iPad Split View/Stage Manager, Android multi-window and foldables.
- **Mobile app, adaptive navigation:**
  - *Phone (compact):* bottom tab bar (Home, Markets, Watchlist, Settings); tapping a stock pushes the detail screen.
  - *Tablet portrait / foldable (medium):* navigation rail on the start edge (icons + labels).
  - *Tablet landscape (expanded):* side navigation + **list–detail split view**: stock list on one side, live detail on the other; selecting a stock updates the pane instead of pushing a screen.
  - Built with Expo Router: the root layout swaps Tabs for a rail/sidebar layout by size class; the selected stock lives in the route (`/markets/AAPL`), so rotating or resizing keeps your place and the same deep link works in both layouts.
  - The rail and the split view flip sides in Arabic (RTL).
- **Web trading app:** same pattern: bottom nav on small screens, sidebar + split view on desktop, plus keyboard navigation (arrow keys through the list, Enter to open).
- **Responsive widgets:** every `@sarwa/ui` widget adapts to **its container**, not the screen (Tailwind container queries on web, `onLayout` on RN), so the same widget works full-width on a phone and inside a narrow split pane on a tablet.
- **CMS control per size class:** a section can set layout per size class (e.g. StockCarousel = horizontal scroll on compact, 2-column grid on medium, 3-column on expanded) and can be shown or hidden per size class. CMS preview shows phone, tablet and desktop frames side by side.
- **Quality:** Storybook viewport presets for all three classes; component tests render at each class; Playwright runs at phone, tablet and desktop widths. Expo config: `supportsTablet`, rotation allowed, Android resizable activity.
- **Cost:** \~5 hours. Tier 1 = phone + tablet-landscape split view and container-responsive widgets (cheap if built in from the start). Tier 2 = the medium-size navigation rail and per-size-class CMS layouts.

## 4. Database

Tables: `stock`, `candle_1m`/`candle_1h`/`candle_1d` (PK `stock_id, bucket_start`), `app_user`, `refresh_token`, `watchlist_item (user_id, stock_id)`, `price_alert`, `push_token`, `translation`, `translation_release`. Performance measures stay as in v2: range-to-resolution mapping, composite keys matching the only query shape, batched candle writes, response caching with ETags, `EXPLAIN ANALYZE` evidence, partitioning and retention in the scaling ADR.

## 5. Testing

- **API:** Vitest unit tests for domain and use cases; Testcontainers Postgres for repositories, REST and auth; socket tests for subscribe, ticks and `i18n.updated`; dependency-cruiser layering check.
- **Core:** socket reconnect and batching, i18n loader fallback, flag defaults, watchlist merge.
- **Mobile:** Jest + RNTL for list row, star, range switch, RTL render.
- **Web and CMS:** Vitest + RTL; Playwright for one trading flow and one CMS flow (edit Arabic string → publish → web app updates).

## 6. AI workflow (the part they asked to see)

The goal: a reviewer opens `.claude/` and `docs/ai-workflow.md` and sees a **repeatable system**, not a chat log. Three layers: ready-made tools, our own skills and agents, and workflows that tie them to Git and CI. Deterministic guardrails (types, lint, tests, layering rules) check whatever the AI produces.

**Ready-made (installed, not written by us)**

- **Expo plugin:** Expo Skills (`expo-router`, `expo-data-fetching`, `expo-design-system`, `expo-dev-client`, `eas-update`, `eas-workflows`, …) plus the Expo MCP server, enabled in `.claude/settings.json`; `AGENTS.md` in Expo’s standard format, imported by `CLAUDE.md`.
- **MCP servers:** Expo, OpenPencil (design file). Candidates to confirm during setup: shadcn’s MCP (component registry), Storybook’s MCP addon, PostHog’s MCP (flags).

**Our skills (`.claude/skills/`)**

- `create-component`: tokens → shared props → `.web` + `.native` → stories → tests → a11y/RTL check.
- `create-widget`: same, for trading widgets wired to `packages/core` hooks.
- `add-endpoint`: zod contract → use case → adapter → Testcontainers test.
- `add-screen`: core hook → mobile screen → web page → translation keys → tests.
- `add-translation-key`, `add-feature-flag`, `write-adr`, `release-ui-package` (Changesets).

**Our agents (`.claude/agents/`)**

- `architect` (read-only): turns a feature request into a short spec in `docs/specs/` and an ADR if needed.
- `code-reviewer`: checks diffs against ADRs, layering rules and conventions.
- `test-writer`: fills coverage gaps for changed code.
- `design-system-guardian`: flags raw colours, spacing or one-off components that belong in `@sarwa/ui`.
- `a11y-rtl-auditor`: labels, contrast, focus, hard-coded strings, RTL-unsafe styles.

**Commands and hooks**

- `/feature <idea>`: architect spec → you approve → build in a worktree → reviewer → PR.
- `/review`, `/release`.
- Hooks: format, lint and typecheck after edits; block commits with hard-coded UI strings or raw colours.

**Workflows**

- **Spec-driven loop** for every feature: spec → build → tests → reviewer agent → your review → merge. Specs are committed, so the history shows the thinking.
- **Parallel agents:** one per app or package, each in its own git worktree, merged via PRs.
- **AI review in CI:** Claude Code GitHub Action comments on every PR using the same reviewer rules.
- **Agents on GitHub** instead of Expo's agentic CI, which needs Expo Simulators that the free plan lacks: the `/review` agents comment on every PR and an `agent` issue becomes a PR (ADR 0014).
- **`docs/ai-workflow.md`:** the loop, the tool map, timings for a few tasks, and honest examples where you overrode the AI.

## 7. CI/CD

- `ci.yml`: Turborepo lint, typecheck, unit tests for affected packages; Testcontainers API tests; Playwright; dependency-cruiser.
- `deploy-api.yml`: Docker build → Artifact Registry → Cloud Run, migrations as a Cloud Run job, keyless GCP auth (Workload Identity Federation).
- Vercel Git integration for web and CMS (a preview URL per PR).
- EAS: build on tag, `eas update` to a preview channel on `main`.

## 8. Schedule (Colombo time)

- **Thu 17 Dec:** monorepo, Turborepo, AGENTS.md/CLAUDE.md, Expo plugin, skills and agents; contracts; API skeleton, DB schema, seeder, REST + tests; docker-compose. *You:* OpenPencil design.
- **Fri 18 Dec:** simulator, WebSocket, candle writes; Google auth on the API; first Cloud Run + Cloud SQL deploy; `packages/core`. *You:* finish design by night.
- **Sat 19 Dec:** mobile app (dev build, sign-in, list, detail, watchlist, i18n/RTL, flags) and trading web app in parallel worktrees.
- **Sun 20 Dec:** Tier 1 polish + tests; CMS translations (Tier 2); Playwright; README and ADRs.
- **Mon 21 Dec:** push alerts if time (Tier 3), final fresh-clone check, `ai-workflow.md`, submit by evening.

## 9. Cut list, in order

1. Push notifications (keep ADR + flag).
2. Expo agentic CI. (**Decided 18 Dec, ADR 0014:** Expo Simulators are not in the free plan; agents review PRs and turn issues into PRs on GitHub instead.)
3. CMS extras (drag-to-reorder, rollback UI, audit view, desktop preview frame); keep: schema, registry, Home page from CMS, props form, publish, live reload.
4. Chart scrubbing.
5. Hourly/daily roll-ups (seed them instead).
6. Playwright CMS flow.

Never cut: tests on the core paths, i18n/RTL foundations, README + ADRs, the AI setup.

## 10. Things to check on your side

- Do you have a paid Apple Developer account? (Decides iOS push and real-device iOS builds.)
- GCP project with billing or trial credits; Google Cloud OAuth client IDs (web, Android, iOS).
- PostHog account (free tier), Expo account (free), Vercel account.
