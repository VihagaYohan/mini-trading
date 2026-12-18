# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, Expo agents) and for humans. Read this before changing anything.

## Product

**Mini Trade**: a small trading platform built as a take-home for Sarwa. Users browse stocks with live prices, open a stock to see a live price and a historical chart (1D, 1W, 1M, 1Y, 5Y), and star stocks into a watchlist. English and Arabic (RTL), light and dark, phone, tablet and desktop. A CMS changes layouts, content, navigation and translations of the apps without a release (server-driven UI). Prices come from our own simulator; it is not an official Sarwa product.

Source of truth for scope: `docs/PROJECT_PLAN.md` (what/why), `docs/EXECUTION_PLAN.md` (order of work), `docs/features/*` (screen-level specs), `design/out/frames.md` (design map).

## Monorepo map

| Path                 | What                                                                                           | Stack                                          |
| -------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `apps/api`           | Backend: REST + WebSocket, simulator, CMS API                                                  | Node 22, Fastify, zod, Drizzle, Postgres       |
| `apps/mobile`        | Mobile app (phone + tablet)                                                                    | Expo, Expo Router, React Native                |
| `apps/web`           | Trading web app                                                                                | React, Vite, React Router, Tailwind, shadcn/ui |
| `apps/cms`           | Content Studio (server-driven UI editor)                                                       | React, Vite, Tailwind, shadcn/ui               |
| `packages/contracts` | zod schemas shared by API and clients (REST, socket, pages/widgets, routes)                    | TypeScript, zod                                |
| `packages/core`      | Client logic: API + socket clients, store, query hooks, i18n, auth, flags, PageRenderer        | TypeScript, Redux Toolkit, TanStack Query      |
| `packages/ui`        | `@sarwa/ui`: components + widgets for web and native (`*.web.tsx` / `*.native.tsx`), Storybook | React, React Native                            |
| `packages/tokens`    | `@sarwa/tokens`: design tokens → CSS vars, Tailwind preset, RN theme                           | Style Dictionary                               |
| `packages/config`    | Shared tsconfig, eslint, test presets                                                          | —                                              |
| `tools/design`       | Decodes `design/*.op.fig` into `design/out/` (frames, tokens)                                  | Node                                           |

Packages appear as phases land; do not create an app or package outside its phase without a spec.

## Architecture rules (enforced by review and, where possible, tooling)

1. **Dependency direction.** `apps/* → packages/*`, never the reverse; apps never import each other. `ui` may import `tokens` and `contracts` types only, never `core`. `core` never imports React Native or DOM APIs directly (inject them).
2. **Backend is hexagonal.** `apps/api/src/domain` has no framework or DB imports. `application` holds use cases and ports (interfaces). `adapters/in` (REST, WebSocket) and `adapters/out` (Postgres, simulator, Google, PostHog) implement them. Wiring happens in `app.ts`; `main.ts` starts and stops it.
3. **Contracts first.** Any data crossing the network is defined once in `packages/contracts` (zod) and inferred as types. No hand-written duplicate types.
4. **UI comes from `@sarwa/ui`.** Screens compose library components; no one-off styled components in apps. Missing piece → add it to the library (skill `create-component`, or `create-widget` for stocks, prices and charts).
5. **Tokens only.** No raw colours, font sizes or spacing values in apps or `packages/ui`. Use `@sarwa/tokens`. (`pnpm check:ui-rules` fails otherwise.)
6. **Every user-facing string is translated.** `t('namespace.key')` with entries in both `en` and `ar` (skill `add-translation-key`). No hard-coded text in JSX.
7. **RTL-safe layout.** Use `start`/`end` (and Tailwind `ms-/me-/ps-/pe-`), never `left`/`right`. Charts, tickers and prices stay LTR.
8. **State split.** Server state → TanStack Query. High-frequency live quotes and UI prefs → Redux Toolkit. No server data copied into Redux.
9. **Live data is batched.** Socket ticks are buffered and flushed (~250 ms) into the store; components select per symbol.
10. **Feature flags** go through the `FeatureFlags` port (`useFlag`) with a safe default; never call PostHog directly from screens.
11. **No secrets in code.** Config through env vars validated with zod; `.env.example` lists them.

## Commands

```bash
pnpm install            # once
pnpm dev                # all apps in watch mode (turbo)
pnpm --filter <pkg> dev # one app, e.g. @mini/web
pnpm lint               # eslint everywhere
pnpm typecheck          # tsc --noEmit everywhere
pnpm test               # unit/component tests
pnpm format             # prettier
pnpm check:ui-rules     # raw colours / sizes / hard-coded text guard
pnpm i18n:check         # fails when English and Arabic texts do not match
pnpm --filter @sarwa/ui storybook # the UI library in the browser
pnpm changeset          # with every change to packages/ui
pnpm deps:check         # layering rules 1 and 2 (dependency-cruiser)
pnpm design:extract     # regenerate design/out/ from design/design.op.fig
pnpm tokens:sync        # design → @sarwa/tokens (skill `sync-tokens`)
pnpm tokens:check       # fails when generated tokens differ from the design
```

## Definition of done (every change)

- Types, lint, tests and `check:ui-rules` pass locally and in CI.
- New behaviour has tests (unit for logic, component tests for UI, Testcontainers for API adapters).
- UI: story in Storybook, EN + AR strings, checked in RTL, light/dark, phone/tablet/desktop where relevant, accessibility labels.
- Architectural decision → ADR in `docs/adr/` (skill `write-adr`).
- One line in `docs/ai-workflow.md` if AI did meaningful work (what, which skill/agent, what you corrected).

## Git workflow

- Never commit to `main`. Branch per change: `feat/<scope>-<thing>`, `fix/…`, `chore/…`, `docs/…`; `claude/…` for branches that agents on GitHub create.
- Conventional commits (`feat(web): add markets table`), enforced by commitlint.
- Plan first: post the plan (PR description or `docs/specs/`) before writing code for anything non-trivial.
- Open a PR into `main`; run the `code-reviewer` agent and address findings before merge.

## Working with the design

- Run `pnpm design:extract`, then read `design/out/frames.md` to find frames by name (e.g. `Markets · 390 · Light`) and `design/out/tokens.json` for variables (Light/Dark).
- Use the skill `read-design` to inspect a specific frame's layout, text and colours from `design/out/nodes.json`.
- Live design access: the `open-pencil` MCP server (`.mcp.json`) reads and edits the document open in the OpenPencil desktop app, so the app must be running with its MCP server on (Settings → MCP); do not edit the design through it unless asked.
- The design is the visual reference; architecture rules above win if they conflict.

## Expo specifics

- Use the Expo plugin skills (`expo-router`, `expo-data-fetching`, `expo-design-system`, `expo-dev-client`, `eas-update`, `eas-workflows`) and the Expo MCP server for up-to-date Expo APIs instead of guessing from memory.
- The plugin (`expo@claude-plugins-official`, enabled in `.claude/settings.json`) registers the Expo MCP server itself; do not add it to `.mcp.json`. Sign in once with `/mcp` in Claude Code.
- Read the Expo docs for the SDK in `apps/mobile/package.json`: <https://docs.expo.dev/llms.txt> (index of every page). React Native: <https://reactnative.dev/docs/getting-started>.
- `apps/mobile/AGENTS.md` (written by `create-expo-app` when the app is created) adds the Expo app's own rules; this file wins where they differ.
- The mobile app uses a development build (Google Sign-In via Nitro is not available in Expo Go). Install native packages with `npx expo install`, check with `npx expo doctor`.

## Agents on GitHub

- `.github/workflows/claude-review.yml`: the `/review` agents comment on every ready pull request.
- `.github/workflows/claude.yml`: an issue labelled `agent`, or `@claude` in a comment, becomes a pull request on a `claude/` branch. The same rules apply: plan first, conventional commits, checks pass, never merge or push to `main`.
- They do nothing until the owner setup is done (secret, `agent` label, branch protection on `main`): see [the spec](docs/specs/ai-github-agents.md#owner-setup-once).
- Why not Expo's agentic workflows with Simulators: [ADR 0014](docs/adr/0014-agents-on-github-without-expo-simulators.md).
