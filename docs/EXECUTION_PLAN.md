# Execution plan: step by step

> Companion to `PROJECT_PLAN.md` (what and why). This file is the **order of work** (how and when).
> Times are Colombo (UTC+5:30). Deadline: Mon 21 Dec; target submit Sun 20 Dec night.
> Each step lists: what gets built, which AI pieces are used or created, and the "done" check. One PR per step (or per app inside a step).

## Should the AI workflow come first?

**Yes, but only a thin layer first, then grow it while building.**

- First ~2 hours: the minimum that makes every later step faster and consistent: `AGENTS.md`/`CLAUDE.md` with the architecture rules, the Expo plugin, the design MCP, and 3 core skills. Without this, every agent session re-guesses the folder structure, naming and testing rules.
- Don't write all 8 skills and 5 agents up front. Create each skill the **first time you need it**, use it, then fix it from what went wrong. That evolution (visible in Git history and `docs/ai-workflow.md`) is the best evidence Sarwa can see: a workflow that was actually used, not a folder of unused prompts.
- Rule of thumb: if you are about to do the same kind of task a second time, turn it into a skill first.

## Phase 0: AI workflow foundation (Thu 17 Dec, 2:30 PM to 5 PM, ~2.5 h)

**0.1 Repo hygiene (15 min)**
- Branch protection on `main` (require PR + green CI), PR template, issue template, conventional commits (commitlint + husky), `.editorconfig`, `.nvmrc` (Node 22), `pnpm` + `turbo` installed.
- Done: a test PR can't be merged without passing checks.

**0.2 Agent instructions (45 min)**
- `AGENTS.md` (Expo-standard format) at the root: product summary, monorepo map, layering rules (domain never imports frameworks; apps never import each other; UI only from `@sarwa/ui`; strings only via `t()`; colours only via tokens), commands (`pnpm dev`, `pnpm test`, `pnpm lint`), definition of done (types, tests, stories, translations EN+AR, a11y labels, RTL check).
- `CLAUDE.md` imports `AGENTS.md` and adds Claude-specific notes. Small per-package `AGENTS.md` files are added when each package is created.
- `docs/adr/0000-template.md` and ADR 0001 "Monorepo with Turborepo + pnpm".
- Done: a fresh Claude session can answer "where does a new widget go and what must ship with it?" correctly.

**0.3 Tooling for agents (30 min)**
- `.claude/settings.json`: enable the Expo plugin (Expo Skills + Expo MCP), permissions allowlist for `pnpm`, `git`, `docker`.
- `.mcp.json`: OpenPencil MCP (reads `design/*.op`). The Expo MCP comes with the Expo plugin, not `.mcp.json`. (Add shadcn / PostHog MCP later if useful.)
- Hooks: after file edits run prettier + eslint on changed files; pre-commit blocks hard-coded UI strings and raw hex colours.
- Done: `/mcp` shows the servers connected; an edit triggers the formatter.

**0.4 First 3 skills + 2 agents (60 min)**
- Skills: `write-adr`, `add-endpoint` (contract → use case → adapter → test), `create-component` (tokens → shared props → `.web.tsx` + `.native.tsx` → story → test → a11y/RTL).
- Agents: `code-reviewer` (diff vs ADRs + AGENTS.md rules), `architect` (feature idea → short spec in `docs/specs/`).
- Command: `/feature <idea>` = architect spec → you approve → build → tests → reviewer.
- Start `docs/ai-workflow.md` as a running log: date, task, which skill/agent, time taken, what you corrected.
- Done: run `/feature` on a tiny task (e.g. "health endpoint") end to end.

**0.5 CI baseline (20 min)**
- `.github/workflows/ci.yml`: install, lint, typecheck, test with Turborepo caching (empty packages pass).
- Claude Code GitHub Action that reviews PRs using the same `code-reviewer` rules.
- Done: green check on the first PR; AI review comment appears.

## Phase 1: Contracts, tokens and design import (Thu 17 Dec, 5 PM to 9 PM, ~4 h)

**1.1 Read the design (45 min)** — via OpenPencil MCP: list every frame, map each to the feature docs, note gaps (e.g. phone/tablet frames). Output: `docs/design-map.md`.
**1.2 `@sarwa/tokens` (1 h)** — extract variables from the design into `tokens.json`; Style Dictionary → CSS vars, Tailwind preset, RN theme; light/dark; Sarwa-aligned palette. New skill: `sync-tokens`.
**1.3 `packages/contracts` (1 h)** — zod schemas: stock, quote, candle, range, watchlist, auth, socket messages, page/section/widget/action, route registry, i18n bundle. ADR 0002 "zod contracts shared end to end".
**1.4 `packages/config` (30 min)** — shared tsconfig, eslint (incl. dependency-cruiser rules), vitest presets.
**1.5 i18n base (30 min)** — `packages/core/i18n` with `en.json`/`ar.json`, typed keys, missing-key check in CI. New skill: `add-translation-key`.

## Phase 2: Backend API (Fri 18 Dec, ~7 h)

**2.1** Fastify app skeleton, hexagonal folders, pino, config, health, docker-compose (Postgres). ADR 0003 "Hexagonal backend".
**2.2** Drizzle schema + migrations: stock, candle_1m/1h/1d, app_user, refresh_token, watchlist_item, page, page_version, translation, translation_release. Seeder with deterministic 5-year history.
**2.3** Use cases + REST: stocks, quote snapshot, history by range (range → resolution), watchlist CRUD. Testcontainers tests. (`add-endpoint` skill each time.)
**2.4** Market simulator (GBM) + WebSocket protocol (subscribe/unsubscribe/snapshot/tick/ping) + in-memory candle aggregation + batched writes. ADR 0004 "Plain WebSocket protocol", 0005 "Single simulator instance + scale-out path".
**2.5** Google ID-token auth, sessions, guest→account watchlist merge. ADR 0006.
**2.6** Deploy: Dockerfile, Artifact Registry, Cloud Run + Cloud SQL, Workload Identity Federation, `deploy-api.yml`. Done: public API URL serving live ticks.
**2.7** DB performance pass: `EXPLAIN ANALYZE` on history queries → `docs/db-performance.md`.

## Phase 3: Shared frontend core + UI library (Fri night to Sat morning, ~8 h)

**3.1** `packages/core`: API client, socket client (backoff, resubscribe, heartbeat, tick batching), Redux quotes slice + selectors, TanStack Query hooks, formatters (`Intl`), auth client, `useFlag` (PostHog), `useSizeClass`. Tests for socket + selectors.
**3.2** `@sarwa/ui` setup: tsup build, Storybook (web) with theme/RTL/viewport toolbars, RN Storybook, Changesets, publish to GitHub Packages workflow. ADR 0007 "One cross-platform UI package".
**3.3** Primitives via `create-component` (run 2–3 in parallel worktrees): Text, Button, IconButton, Card, Badge, Input, SegmentedControl, Skeleton, Toast, Sheet/Dialog, Banner, EmptyState/ErrorState, ListItem.
**3.4** Trading widgets via new skill `create-widget`: PriceText, ChangeBadge, Sparkline, StockRow, PriceChart + RangeSelector, WatchlistStar, StockHeader, KeyStats, ConnectionStatus, LanguageSwitcher, GoogleSignInButton.
**3.5** New agents now that there's UI: `design-system-guardian`, `a11y-rtl-auditor`, `test-writer`. Deploy Storybook to Vercel.

## Phase 4: Apps (Sat 19 Dec, ~10 h, parallel worktrees)

**4.1 Mobile (Expo)** — dev build + EAS, Expo Router adaptive shell (tabs / rail / split view), Markets, Detail, Watchlist, Settings, Google sign-in (Nitro), PostHog, Arabic/RTL, code-built Home. New skill: `add-screen`.
**4.2 Trading web** — Vite + React Router responsive shell (bottom nav / sidebar / split view), same screens, Google Identity Services, deploy to Vercel.
**4.3** Tests: RNTL + Vitest component tests; Playwright trading flow (list → detail → star → watchlist), plus RTL run.
**Checkpoint (Sat night): Tier 1 complete and deployed.** Tag `v0.9.0`.

## Phase 5: CMS / server-driven UI (Sun 20 Dec, ~8 h, Tier 2)

**5.1** API: pages, versions, publish, rollback, translations, `layout.updated` / `i18n.updated` socket events, data-source registry.
**5.2** `PageRenderer` + widget registry + action/route handling in `packages/core`; CMS widgets in `@sarwa/ui` (HeroBanner, PromoCard, StockCarousel, MarketMovers, WatchlistSummary, RichText, SectionHeader).
**5.3** CMS app: pages list, editor (outline, live preview with real widgets, schema-generated inspector, data + actions tabs), publish dialog, translations table. Google sign-in + admin allowlist. Deploy to Vercel.
**5.4** Switch mobile + web Home to CMS (flag `cms-home`). Playwright CMS flow.
Cut order if late: see PROJECT_PLAN §9.

## Phase 6: Polish and submission (Sun night to Mon 21 Dec, ~5 h)

**6.1** Push alerts (Tier 3) only if Phase 5 is done by Sun evening.
**6.2** README: 30-second links (web, CMS, Storybook, API, Android APK), architecture diagram, how to run (`docker compose up` + `pnpm dev`), decisions (link ADRs), trade-offs, what's next.
**6.3** `docs/ai-workflow.md` final: tool map, the loop, examples where AI was corrected, time saved estimates.
**6.4** Fresh-clone test on a clean folder following only the README. Tag `v1.0.0`. Reply to Mohammed with the repo link (give reviewers access if private).

## Daily rhythm (every session)

1. Start: `/feature` or pick the next step; agents read `AGENTS.md`.
2. Build in a worktree with skills.
3. `code-reviewer` + relevant auditor agent before PR.
4. PR → CI + AI review → merge.
5. Two lines in `docs/ai-workflow.md`.
