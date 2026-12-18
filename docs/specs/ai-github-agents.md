# Spec: agents on GitHub (review and issue to PR)

- **Goal:** the agents that run on a laptop today also run on GitHub, so every pull request gets the same AI review and a labelled issue can become a pull request without a laptop. This follows the ideas of Expo's [agentic workflows](https://docs.expo.dev/agentic-workflows/introduction/) within the free Expo plan.
- **Tier:** T1 (AI workflow). **Branch:** the branch of this PR. **Decision:** [ADR 0014](../adr/0014-agents-on-github-without-expo-simulators.md).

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

The workflows install Claude Code at an exact version through npm and invoke it through a runner-local wrapper that clears `CLAUDE_CODE_ENTRYPOINT` and `CLAUDE_CODE_ACTION` before starting the CLI. This is a temporary compatibility workaround for an upstream action/CLI failure mode where Claude initializes and then returns `is_error: true` before its first turn. The wrapper does not print or modify the credential. If the check reports a missing credential, or the action still reports `Not logged in`, refresh the repository secret with a newly generated `claude setup-token` value.

**`claude-review.yml`:** on a same-repo pull request that is opened, reopened or marked ready (not drafts, not every push, to save usage), and on a pull request comment `@claude review` from someone on the repo. Claude follows `.claude/commands/review.md`: `code-reviewer`, plus `design-system-guardian` and `a11y-rtl-auditor` when UI changed, and posts one comment. It runs with the job's read-only `GITHUB_TOKEN`, so it can comment but not push. Pull requests opened by `claude.yml` are reviewed too (`allowed_bots: claude[bot]`).

**`claude.yml`:** when an issue gets the `agent` label, or someone on the repo writes `@claude` in a comment. Claude reads `AGENTS.md`, plans in a comment first for non-trivial work, builds on a `claude/` branch with conventional commits, runs the checks and opens a pull request into `main`, which `claude-review.yml` then reviews. It pushes only to `claude/` branches and never merges.

## Safety

- **Branch protection on `main` is the real guarantee:** pull request and one approving review required, no bypass for the Claude app. The tool lists and the `deny` rules in `.claude/settings.json` are a second layer, not a boundary.
- On a public repo anyone can open an issue. Add the `agent` label only to issues you have read: the agent reads the issue body and comments, and its job can write to the repo.
- Only people with write access can start a run (checked by the action and, for comments, in the workflow's `if`). Pull requests from forks are skipped, on the comment path too (the job checks the head repository before checking out).
- On `pull_request` events the action restores `.claude/`, `AGENTS.md`, `CLAUDE.md` and `.mcp.json` from `main`, so a branch cannot change the rules its own review uses. On the `@claude review` path the workflow checks out the pull request itself, so treat that restore as unconfirmed there. The pull request's own code still runs (`pnpm install`, tests), which is why only same-repo pull requests from people with write access get here.
- `concurrency` per issue or pull request, `timeout-minutes` and `--max-turns` cap usage.

## Owner setup (once)

1. In Claude Code on the Mac: `/install-github-app` (installs the Claude GitHub App on the repo and saves `CLAUDE_CODE_OAUTH_TOKEN`). Or by hand: install <https://github.com/apps/claude>, run `claude setup-token`, save it as the repository secret `CLAUDE_CODE_OAUTH_TOKEN`.
2. Create the label: `gh label create agent --description "Claude turns this issue into a pull request"`.
3. Protect `main` in GitHub settings (Branches): require a pull request with one approval, and do not let the Claude app bypass it.

## Proof

After merge: one issue labelled `agent` becomes a pull request, and that pull request gets the review comment. Links go in `docs/ai-workflow.md`.

## Later

If an Expo plan with Simulators is added, Expo's Agentic CI goes into `apps/mobile/.eas/` (Android first) next to these workflows; the review stays.
