# Spec: agents on GitHub (review and issue to PR)

- **Goal:** the agents that run on a laptop today also run on GitHub, so every pull request gets the same AI review and a labelled issue can become a pull request without a laptop. This follows the ideas of Expo's [agentic workflows](https://docs.expo.dev/agentic-workflows/introduction/) within the free Expo plan.
- **Tier:** T1 (AI workflow). **Branch:** `claude/project-thread-ke32ax`. **Decision:** [ADR 0014](../adr/0014-agents-on-github-without-expo-simulators.md).

## Why not Expo's workflows as they are

Expo's four workflows (Agentic CI, Issue to PR, Bug triage, QA swarm) test the app on Expo Simulators, cloud emulators that the free Expo plan does not include ([pricing](https://expo.dev/pricing)). The owner chose the light version: agents read code, open pull requests and review them; they do not drive the app on an emulator.

| Expo workflow | Here                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------- |
| Agentic CI    | `claude-review.yml`: the `/review` agents on every ready pull request (code, not the app) |
| Issue to PR   | `claude.yml`: the `agent` label on an issue, or `@claude` in a comment                    |
| Bug triage    | `@claude` on a bug issue asks for a cause and a failing test, not a recording             |
| QA swarm      | Not done; it needs an emulator                                                            |

## Workflows

Both use [`anthropics/claude-code-action@v1`](https://github.com/anthropics/claude-code-action) with the secret `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`, the owner's Claude subscription; no API key). Both install the workspace first so agents can run `pnpm typecheck`, `pnpm lint` and `pnpm test`.

**`claude-review.yml`:** on a pull request that is opened, reopened or marked ready (not drafts, not every push, to save usage). Claude follows `.claude/commands/review.md`: `code-reviewer`, plus `design-system-guardian` and `a11y-rtl-auditor` when UI changed, and posts one comment. It may read, run the checks and comment; it may not push. A new run on later pushes: comment `@claude review`.

**`claude.yml`:** when an issue gets the `agent` label, or a comment says `@claude`. Claude reads `AGENTS.md`, plans in a comment first for non-trivial work, builds on a `claude/` branch with conventional commits, runs the checks and opens a pull request into `main`, which `claude-review.yml` then reviews. It never merges and never pushes to `main`.

## Safety

- Only people with write access can start a run (checked by the action). Pull requests from forks are skipped and get no secrets.
- On pull requests the action restores `.claude/`, `AGENTS.md`, `CLAUDE.md` and `.mcp.json` from `main`, so a branch cannot change the rules its own review uses.
- Least permissions per job; `concurrency` so one issue or pull request has one run at a time; `timeout-minutes` caps usage.
- The `deny` rules in `.claude/settings.json` still apply (no force push, no push to `main`, no `.env`).

## Owner setup (once)

1. In Claude Code on the Mac: `/install-github-app` (installs the Claude GitHub App on the repo and saves `CLAUDE_CODE_OAUTH_TOKEN`). Or by hand: install <https://github.com/apps/claude>, run `claude setup-token`, save it as the repository secret `CLAUDE_CODE_OAUTH_TOKEN`.
2. Create the label: `gh label create agent --description "Claude turns this issue into a pull request"`.

## Proof

After merge: one issue labelled `agent` becomes a pull request, and that pull request gets the review comment. Links go in `docs/ai-workflow.md`.

## Later

If an Expo plan with Simulators is added, Expo's Agentic CI goes into `apps/mobile/.eas/` (Android first) next to these workflows; the review stays.
