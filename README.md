# Mini Trade: Sarwa take-home

Full-stack mini trading platform for the Sarwa Frontend Engineer take-home.

**Live demo** (free hosting: after 15 idle minutes the first visit takes about a minute to wake the API)

- Trading web app: <https://mini-trade-web.onrender.com>. Browse as a guest, or sign in with the shared **demo account** to sync your watchlist through the API:
  - Email: `demo@example.com`
  - Password: `MiniTrade-Demo-2026`

  The password is public on purpose and also shown on the sign-in dialog. The demo account is an ordinary user, never a CMS admin ([ADR 0022](docs/adr/0022-shared-demo-account.md)).

- Content Studio (CMS): <https://mini-trade-cms.onrender.com>, admin password on request
- API: <https://mini-trade-api.onrender.com/health>, live prices on `wss://mini-trade-api.onrender.com/ws`

## Docs

- [Project plan](docs/PROJECT_PLAN.md): scope, architecture, decisions, cut list
- [Execution plan](docs/EXECUTION_PLAN.md): order of work, phase by phase
- [Design map](design/out/frames.md) and [design tokens](design/out/tokens.json) extracted from the OpenPencil design
- Feature specs (input for the UI design in OpenPencil):
  - [Shared foundations: design tokens, global states, widget catalogue, routes](docs/features/00-shared-foundations.md)
  - [Mobile app (Expo React Native)](docs/features/01-mobile-app.md)
  - [Web trading app (React)](docs/features/02-web-trading-app.md)
  - [CMS app (React)](docs/features/03-cms-app.md)

## How this repo works with AI

Rules for humans and agents are in [AGENTS.md](AGENTS.md) (Claude Code loads it via [CLAUDE.md](CLAUDE.md)). Skills, subagents, commands and hooks live in [.claude/](.claude). The workflow and a running log are in [docs/ai-workflow.md](docs/ai-workflow.md). Decisions are recorded as [ADRs](docs/adr).

```bash
pnpm install
pnpm design:extract   # decode design/design.op.fig into design/out/
pnpm lint && pnpm typecheck && pnpm test
```

## Set up a Mac

Needs Node 22 (`nvm install 22`), pnpm through Corepack, and for the mobile app Xcode (iOS Simulator) or Android Studio (emulator).

```bash
nvm use                  # reads .nvmrc
corepack enable          # pnpm version from package.json
pnpm install             # also installs the git hooks
```

In Claude Code, run `/mcp` once to sign in to Expo (the Expo plugin is enabled in `.claude/settings.json`) and to turn on the OpenPencil server.

## Agents on GitHub

Every ready pull request gets a review from the repo's agents, and an issue labelled `agent` becomes a pull request ([spec](docs/specs/ai-github-agents.md), [ADR 0014](docs/adr/0014-agents-on-github-without-expo-simulators.md)). Setup once: run `/install-github-app` in Claude Code (installs the Claude GitHub App and saves `CLAUDE_CODE_OAUTH_TOKEN`), then `gh label create agent`.

## Run everything locally with no setup

```bash
pnpm install
pnpm dev        # API, web app and CMS (Vite prints their URLs)
pnpm db:up      # optional, needs Docker: Postgres for sign-in, watchlist sync and CMS editing
```

No `.env` files to create, and the mobile app (`cd apps/mobile && npx expo run:ios`) also points at the local API by default. Prices, charts and live quotes work straight away from the built-in
simulator. After `pnpm db:up`, sign in to the web app with `demo@example.com` /
`MiniTrade-Demo-2026` and to the CMS as the local admin (leave the password empty). `pnpm db:down` stops
Postgres.

**Why there are committed env files.** To spare reviewers any setup, the repo commits demo-only
values in `apps/*/.env.development` (local database URL, local admin, public demo account) and
defaults the local API URLs in code. I would not do this in a real production app: there the
values would come from a secret manager and untracked `.env` files, with only empty
`.env.example` files in git. Nothing committed here is a secret: the values only work on
localhost, and the real ones (Neon database, CMS admin password) live in Render's environment.
Details and overrides: [ADR 0023](docs/adr/0023-committed-demo-env-defaults.md).

## Run the API

Needs Node 22 and pnpm. No database and no configuration: prices come from a built-in simulator.

```bash
pnpm install
pnpm --filter @mini/api dev      # http://localhost:4000, restarts on changes
```

| Try                                                  | What                                        |
| ---------------------------------------------------- | ------------------------------------------- |
| `curl localhost:4000/stocks`                         | 20 stocks with quotes and sparklines        |
| `curl localhost:4000/stocks/AAPL`                    | One stock                                   |
| `curl "localhost:4000/stocks/AAPL/candles?range=1D"` | Chart data: `1D`, `1W`, `1M`, `1Y`, `5Y`    |
| `npx wscat -c ws://localhost:4000/ws`                | Then send the line below to see live prices |

```json
{ "type": "subscribe", "symbols": ["AAPL", "NVDA"] }
```

To change the port, the market or anything else, copy [`apps/api/.env.example`](apps/api/.env.example) to `apps/api/.env`. How it works: [spec](docs/specs/api-skeleton.md), [ADR 0007](docs/adr/0007-hexagonal-api-and-simulated-prices.md).

## Run the apps

Start the API first (above). Each app works without an `.env` file (see [above](#run-everything-locally-with-no-setup)); its `.env.example` lists what you can override. Vite prints each web URL when it starts (5173, then 5174).

| App    | Command                                                 | Notes                                                                                                                                                                                                                                    |
| ------ | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web    | `pnpm --filter @mini/web dev`                           | Uses the local API in development. `VITE_CMS_HOME=false` shows the code-built Home. To sign in, run `pnpm db:up`: the demo account is already set in `.env.development`.                                                                 |
| CMS    | `pnpm --filter @mini/cms dev`                           | Needs the database (`pnpm db:up`, which also seeds the demo pages). The local admin sign-in is on in development, with no password.                                                                                                      |
| Mobile | `cd apps/mobile && npx expo run:ios` (or `run:android`) | A development build, not Expo Go: Google Sign-In needs native code. Uses the local API in development (`10.0.2.2` on the Android emulator); set `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WS_URL` in `apps/mobile/.env` to point elsewhere. |

### Run mobile against the live backend

No local API or database needed: point the app at the Render API. Put this in `apps/mobile/.env` (git ignores it). If `apps/mobile/.env.local` exists, delete it or put the same lines there: Expo reads `.env.local` after `.env`, so its values win.

```bash
EXPO_PUBLIC_API_URL=https://mini-trade-api.onrender.com
EXPO_PUBLIC_WS_URL=wss://mini-trade-api.onrender.com/ws
EXPO_PUBLIC_CMS_HOME=true   # render Home from the CMS
```

1. Wake the API first: open <https://mini-trade-api.onrender.com/health> and wait for `{"status":"ok"}` (free plan, about a minute after 15 idle minutes). Until then the app shows its loading and offline states.
2. iOS Simulator: `cd apps/mobile && npx expo run:ios`. Android emulator: start one in Android Studio, then `npx expo run:android`. A phone over USB: add `--device`. The live URLs work everywhere, so the `10.0.2.2` swap is not needed.
3. After changing `.env`, restart Metro with `npx expo start --dev-client --clear`. `EXPO_PUBLIC_*` values are baked into the JavaScript bundle, so no native rebuild is needed. Metro's log prints `[config] API …` at start: check it shows the Render URL.
4. Publish a page in the [Content Studio](https://mini-trade-cms.onrender.com): the open app gets `layout.updated` over the socket and refetches the page within a second or two ([ADR 0018](docs/adr/0018-live-cms-pages-over-the-quotes-socket.md)). An app that was in the background checks every cached page when it comes back.

For a build that runs without Metro, use `npx expo run:ios --configuration Release` or `npx expo run:android --variant release`, or an EAS preview build with the same variables set in the EAS environment ([deploy notes](docs/deploy-render.md#4-mobile)).

Optional: Google sign-in (`GOOGLE_CLIENT_IDS` in the API, `VITE_GOOGLE_CLIENT_ID` in the CMS, `EXPO_PUBLIC_GOOGLE_*` in mobile) and PostHog flags and analytics (`VITE_POSTHOG_API_KEY`, `EXPO_PUBLIC_POSTHOG_API_KEY`). Without them the apps run as guests with safe flag defaults.

## Tests

`pnpm test` runs about 150 test files: the API (use cases, routes, socket; Postgres adapters with Testcontainers through `test:integration`), `@sarwa/ui` (web and native component tests for every component), core (stores, i18n, page renderer, widget bindings), contracts, and the three apps. `pnpm --filter @mini/web test:e2e` runs the Playwright flows. CI also runs lint, typecheck, `check:ui-rules`, `i18n:check`, `deps:check` and `tokens:check`.

## Key decisions

- One pnpm and Turborepo monorepo, with layers enforced by dependency-cruiser ([ADR 0001](docs/adr/0001-monorepo-turborepo-pnpm.md), [0003](docs/adr/0003-enforce-layering-with-dependency-cruiser.md)).
- zod contracts shared by the API and every client, with versioned CMS pages ([0005](docs/adr/0005-zod-contracts-and-page-versioning.md)).
- A hexagonal API with a built-in price simulator ([0007](docs/adr/0007-hexagonal-api-and-simulated-prices.md)).
- One cross-platform UI package with design tokens from the design file ([0004](docs/adr/0004-design-tokens-with-style-dictionary.md), [0012](docs/adr/0012-one-cross-platform-ui-package.md), [0015](docs/adr/0015-shadcn-web-implementations-inside-ui.md)), and our own SVG charts ([0013](docs/adr/0013-own-svg-charts.md)).
- Server-driven UI: widget bindings live in core, and published pages reach open apps over the quotes socket ([0018](docs/adr/0018-live-cms-pages-over-the-quotes-socket.md), [0019](docs/adr/0019-cms-widget-bindings-in-core.md)).
- Opaque sessions with refresh families ([0008](docs/adr/0008-opaque-sessions.md), [0010](docs/adr/0010-session-families.md)).

All decisions: [`docs/adr`](docs/adr).

## AI workflow

Built with Claude Code using the repo's own skills, agents and hooks (`.claude/`). Every meaningful piece of AI work, and what was corrected, is logged in [`docs/ai-workflow.md`](docs/ai-workflow.md). See also [ADR 0002](docs/adr/0002-ai-assisted-workflow.md).

## Deploy

The API, the web app and the CMS run on free Render services (one Blueprint) with Postgres on Neon, and the CMS uses a password-protected admin sign-in instead of Google ([ADR 0021](docs/adr/0021-demo-hosting-on-render-and-neon.md)). Steps, values and the app variables to set: [docs/deploy-render.md](docs/deploy-render.md). The Cloud Run and Cloud SQL route stays available ([ADR 0009](docs/adr/0009-cloud-sql.md), [runbook](docs/api-deployment.md)). Mobile builds with EAS.

## What I'd do next

- Demo sign-in in the mobile app (the API already accepts it for native), then Google sign-in on web and mobile.
- Undo on watchlist removal and per-page titles on web; error reporting to PostHog.
- Price alerts behind the Notifications setting.
- The later-phase extras: a ⌘K command palette and keyboard shortcuts on Markets.
- Deploy, with Lighthouse and device checks in CI.

## Local market database (optional)

Install Docker with Compose. `pnpm db:up` starts Postgres with the demo-only password from
`apps/api/.env.development`, migrates and seeds the CMS pages. To also load the candle history run

```bash
pnpm --filter @mini/api db:seed
pnpm db:down
```

The volume retains data and the initial password across restarts. Run
`pnpm --filter @mini/api db:generate` after schema edits and commit the SQL
and metadata together. Run `pnpm --filter @mini/api test:integration` with
Docker running. It uses a disposable Postgres 16 container independent of Compose.

The [seed](docs/specs/api-persistence.md) upserts 20 stocks and 79,700 closed
candles ending just before 2026-12-17 00:00 UTC, the simulator reference day.
Rerunning replaces those buckets using the configured `SIMULATOR_SEED`.
The HTTP and WebSocket APIs still use the simulator directly.

## Layout

```
apps/      api (Node), mobile (Expo), web (React), cms (React)
packages/  contracts, core, ui (@sarwa/ui), tokens (@sarwa/tokens), config
design/    OpenPencil export (.op.fig) + extracted frames/tokens
tools/     design decoder
docs/      plan, features, adr, ai-workflow
```

Inside each frontend app (`apps/web`, `apps/mobile`, `apps/cms`), code is grouped by feature ([ADR 0020](docs/adr/0020-feature-folders-in-the-frontend-apps.md)):

```
src/app/        routes and the shell
src/features/   markets, stock-detail, watchlist, settings, home, cms-page (each: index.ts, screen, components, hooks, utils, tests)
src/providers/  API clients, socket, i18n, theme, query cache
```

`pnpm deps:check` stops one feature importing another's internals.
