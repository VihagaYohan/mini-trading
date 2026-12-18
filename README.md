# Mini Trade: Sarwa take-home

Full-stack mini trading platform for the Sarwa Frontend Engineer take-home.

> Work in progress. Scope frozen on 17 Dec 2026. Run instructions will be added as the apps land.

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

## Local market database (optional)

Install Docker with Compose. In `apps/api/.env` uncomment the two database lines and set
`POSTGRES_PASSWORD` to a local URL-safe password. Replace `REPLACE_ME` in
`DATABASE_URL` with the same password. From the repository root run

```bash
docker compose --env-file apps/api/.env up -d --wait
pnpm --filter @mini/api db:migrate
pnpm --filter @mini/api db:seed
docker compose --env-file apps/api/.env down
```

The volume retains data and the initial password across restarts. Run
`pnpm --filter @mini/api db:generate` after schema edits and commit the SQL
and metadata together. Run `pnpm --filter @mini/api test:integration` with
Docker running. It uses a disposable Postgres 16 container independent of Compose.

The [seed](docs/specs/api-persistence.md) upserts 20 stocks and 79,700 closed
candles ending just before 2026-12-17 00:00 UTC, the simulator reference day.
Rerunning replaces those buckets using the configured `SIMULATOR_SEED`.
The HTTP and WebSocket APIs still use the simulator directly.

## Planned layout

```
apps/      api (Node), mobile (Expo), web (React), cms (React)
packages/  contracts, core, ui (@sarwa/ui), tokens (@sarwa/tokens), config
design/    OpenPencil export (.op.fig) + extracted frames/tokens
tools/     design decoder
docs/      plan, features, adr, ai-workflow
```
