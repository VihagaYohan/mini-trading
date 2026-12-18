# ADR 0014: Agents on GitHub without Expo Simulators

- Status: accepted
- Date: 2026-12-18
- Amends: [ADR 0002](0002-ai-assisted-workflow.md) (AI review now runs in CI)

## Context

The reviewers look at how AI is used: skills, agents and workflows. Expo's [agentic workflows](https://docs.expo.dev/agentic-workflows/introduction/) (Agentic CI, Issue to PR, Bug triage, QA swarm) run a coding agent in the cloud that tests the app on Expo Simulators. Simulators are not part of the free Expo plan ([pricing](https://expo.dev/pricing)), which is the plan this project uses. Until now the agents (`code-reviewer`, UI reviewers) ran only on a laptop, and ADR 0002 left AI review in CI out because it needed a token.

## Decision

Run the repo's own agents on GitHub with `anthropics/claude-code-action`, authenticated with the owner's Claude subscription (`CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token`), no API key:

- `claude-review.yml`: the `/review` agents comment on every ready pull request (the Agentic CI idea, on code instead of a running app).
- `claude.yml`: an issue labelled `agent`, or `@claude` in a comment, becomes a pull request (Issue to PR).

The Expo plugin (Expo Skills and Expo MCP) stays the source of current Expo knowledge on the laptop. Details: [spec](../specs/ai-github-agents.md).

## Alternatives considered

- Expo's workflows on a paid plan (Starter, $19 a month): the agent would test the real app on an emulator. Rejected for cost.
- A free Android emulator in GitHub Actions driven by an agent: keeps app testing, but slow, flaky and about four hours of setup in a five-day take-home. Rejected for time.
- Laptop only: nothing for reviewers to see running, and every review depends on someone remembering to run it.

## Consequences

- Every pull request gets the same review, from the rules on `main` (on `pull_request` events the action restores `.claude/` and `AGENTS.md` from the base branch). Branch protection on `main`, not the agents' tool lists, keeps unreviewed code out.
- Nobody tests the app on a device in CI; screens are checked by Storybook with axe in Chromium, and by hand.
- Runs use the owner's Claude subscription limits; reviews run on open/ready, not on every push.
- If Simulators become available, Expo's Agentic CI goes into `apps/mobile/.eas/` next to these workflows.
