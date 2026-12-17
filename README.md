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

## Planned layout

```
apps/      api (Node), mobile (Expo), web (React), cms (React)
packages/  contracts, core, ui (@sarwa/ui), tokens (@sarwa/tokens), config
design/    OpenPencil export (.op.fig) + extracted frames/tokens
tools/     design decoder
docs/      plan, features, adr, ai-workflow
```
