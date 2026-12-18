# ADR 0002: AI-assisted development workflow

- Status: accepted
- Date: 2026-12-17

## Context

The brief prefers AI use and asks us to commit the AI setup. We also need team-grade quality in five days. Unstructured prompting produces inconsistent code and is hard for reviewers to evaluate.

## Decision

- **Shared instructions:** `AGENTS.md` (tool-neutral, Expo format) is the single source of rules; `CLAUDE.md` imports it.
- **Ready-made capabilities first:** Expo plugin (Expo Skills + Expo MCP) for current Expo APIs.
- **Own skills for repeated tasks**, created the first time a task repeats and refined after use: `write-adr`, `add-endpoint`, `create-component`, `read-design` to start.
- **Subagents with narrow roles:** `architect` (spec before code), `code-reviewer` (checks diffs against AGENTS.md and ADRs). More (test-writer, design-system guardian, a11y/RTL auditor) as the UI lands.
- **Deterministic guardrails over trust:** types, ESLint, tests, `check:ui-rules`, commitlint, hooks. AI output must pass the same gates as human code.
- **Spec → build → review loop** per feature on its own branch, with the review posted on the PR.
- **Evidence:** `docs/ai-workflow.md` logs what AI did, which skill/agent, time taken and what the human corrected.

## Alternatives considered

- Single long prompt / no committed setup: not reproducible, nothing for reviewers to inspect.
- Writing every skill and agent up front: unused, untested prompts; skills are better when shaped by real use.

## Consequences

- Each new session behaves consistently because rules live in the repo, not in chat history.
- Skills and agents evolve in Git history, which itself documents the workflow.
- AI review in CI is optional (needs a token); the `code-reviewer` agent runs locally and posts to the PR. Amended by [ADR 0014](0014-agents-on-github-without-expo-simulators.md): the review agents now run on every ready PR with the owner's Claude subscription token.
