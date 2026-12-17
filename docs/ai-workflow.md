# AI workflow

How this project is built with AI, kept as a running log. The setup itself is committed (`AGENTS.md`, `CLAUDE.md`, `.claude/`), so anyone cloning the repo gets the same agent behaviour.

## Tools

| Tool                                                 | Used for                                                                                                    |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Claude Code (Opus)                                   | Planning, implementation, reviews, docs                                                                     |
| Expo plugin for Claude Code (Expo Skills + Expo MCP) | Current Expo / EAS / Expo Router APIs instead of model memory                                               |
| OpenPencil                                           | UI design, generated from `docs/features/*`                                                                 |
| `open-pencil` MCP server (`.mcp.json`)               | Reads (and, only when asked, edits) the design open in the OpenPencil desktop app; saving files is disabled |
| `tools/design` + `read-design` skill                 | Decodes the design export so agents read real frames, sizes, fonts and tokens                               |
| GitHub Actions                                       | Deterministic gates that AI output must pass                                                                |

## The loop

1. **Plan** — `/feature <idea>` → `architect` agent writes a spec in `docs/specs/` → human approves or edits.
2. **Branch** — one feature branch per change; `main` only via PR.
3. **Build** — agent implements using skills (`add-endpoint`, `create-component`, `add-translation-key`, `read-design`, `write-adr`). Hooks format every edit and block raw colours / hard-coded strings.
4. **Verify** — typecheck, lint, tests, UI rules; same commands locally and in CI.
5. **Review** — `code-reviewer` agent checks the diff against `AGENTS.md` and ADRs; its report is posted on the PR; human reviews and merges.
6. **Log** — one entry below: what AI did, what the human corrected.

## Guardrails (why AI output can be trusted)

- Rules live in `AGENTS.md`, not in chat history, so every session starts from the same constraints.
- Contracts are zod schemas shared by server and clients: an agent cannot silently drift an API shape.
- `scripts/check-ui-rules.mjs`, ESLint, TypeScript strict mode, tests and commitlint run on every commit and PR.
- Skills are created only when a task repeats, then refined from real use (see Git history of `.claude/skills/`).

## Log

| Date       | Task                                                         | AI used                                                                                                                                                                           | Human decisions / corrections                                                                                                                                                         |
| ---------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-16 | Read brief, CV and job post; drafted plan v1 → v3            | Claude (planning)                                                                                                                                                                 | Changed backend from Spring Boot to Node (one language end to end); added CMS for server-driven UI, adaptive tablet layouts, Google sign-in, PostHog; froze scope at ~75 h with tiers |
| 2026-12-17 | Feature specs for 3 frontends; brand alignment with sarwa.co | Claude + browser to read computed styles                                                                                                                                          | Chose not to use Sarwa's logo/name in the UI; own "Mini Trade" wordmark                                                                                                               |
| 2026-12-17 | UI design                                                    | OpenPencil, prompted with `docs/features/*` in order (foundations → mobile → web → CMS)                                                                                           | Reviewed and adjusted frames; 62 variables in Light/Dark                                                                                                                              |
| 2026-12-17 | Design export unreadable as `.fig`                           | Claude wrote `tools/design` (kiwi decoder)                                                                                                                                        | Kept the export committed; extract is git-ignored except `frames.md` and `tokens.json`                                                                                                |
| 2026-12-17 | Phase 0: AI workflow foundation                              | Claude: AGENTS.md, skills (`write-adr`, `add-endpoint`, `create-component`, `read-design`), agents (`architect`, `code-reviewer`), `/feature`, hooks, CI                          | Opted out of CI AI review (no API key); `code-reviewer` runs locally and posts on the PR instead                                                                                      |
| 2026-12-17 | Phase 0: OpenPencil MCP check                                | Claude: added `open-pencil` to `.mcp.json`, probed it over stdio, read the `.fig` with OpenPencil's headless CLI                                                                  | Bridge starts, but the desktop app was not connected at the time; `tools/design` stays the default reader                                                                             |
| 2026-12-17 | Phase 1.4: `@mini/config` presets and layering rules         | Claude: tsconfig, ESLint and dependency-cruiser presets, fixture tests, ADR 0003 (`write-adr`), `code-reviewer`                                                                   | Tests exposed a gap in Claude's first version: excluding `dist/` switched the rules off for built packages; fixed and covered by a test                                               |
| 2026-12-17 | Phase 1.2: `@sarwa/tokens` from the design                   | Claude: spec, Style Dictionary package, `sync-tokens` skill, ADR 0004 (`write-adr`), all 62 values checked against the live design through the `open-pencil` MCP, `code-reviewer` | Found that our own design decoder dropped opacity (the modal backdrop and chart gradient came out solid); fixed at the source                                                         |
| 2026-12-17 | Phase 1.3: `@mini/contracts`                                 | Claude: spec from the feature docs, zod schemas, tolerant page reader, ADR 0005 (`write-adr`), `code-reviewer`                                                                    | Spec settled gaps between the plan and the feature docs (stock path, detail-page widgets, refresh token only in the native response)                                                  |
| 2026-12-17 | Phase 1.5: translations base (`@mini/core/i18n`)             | Claude: spec, i18next setup, first Arabic draft, `i18n:check`, `add-translation-key` skill, ADR 0006 (`write-adr`), `code-reviewer`                                               | Followed the design over `Intl` for prices (`$189.20` in Arabic too); Arabic beyond the design texts still needs a native reader                                                      |
| 2026-12-17 | Phase 2, PR 1: API skeleton and price simulator              | Claude: spec, hexagonal layers, price model, REST and WebSocket, ADR 0007 (`write-adr`), `code-reviewer`                                                                          | Made the price a function of time, so history, live prices and restarts agree without a database; tightened the layering rule so use cases cannot import libraries                    |
| 2026-12-17 | Phase 2 market persistence                                   | Codex wrote the spec, Compose setup, Drizzle migration, seed and tests. Verified Compose and Testcontainers on Postgres 16 with Node 24. Node 22 pending CI.                      | User scoped persistence only. Codex required a host and database after review and commented optional settings after the defaults test failed.                                         |
| 2026-12-17 | Phase 2 account watchlists                                   | Codex used `add-endpoint` for the spec, migration, store, use cases and REST adapter. Node 24 passed repo checks, 75 API tests and both Postgres 16 Testcontainers tests.         | Codex fixed the missing-header fixture and added a Bearer challenge after `code-reviewer` feedback. Production wiring awaits verified sessions in step 2.5.                           |
| 2026-12-17 | Phase 2.5 Google sessions                                    | Codex used `add-endpoint` and `write-adr` for auth, persistence, watchlist wiring and tests. Node 24 passed repo checks, 83 API tests and three Postgres 16 tests.                | Fixed URL disclosure found by `code-reviewer`. Expired rows need cleanup. Faked Google. Live OAuth, browser cookies and native storage unverified.                                    |
