# Spec: review agents for the UI

- **Goal:** now that there is a UI library, three agents check what reviews of Phases 3.2 to 3.4 found by hand: design drift, accessibility and right-to-left mistakes, and missing tests. Browser checks of every story run in CI.
- **Tier:** T1. **Branch:** `chore/ai-ui-agents`. **Plan:** Phase 3.5 in `docs/EXECUTION_PLAN.md`.

## Agents

| Agent                    | Checks                                                                                                                             | Tools                                    | Writes     |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------- |
| `design-system-guardian` | tokens only, reuse of `@sarwa/ui` before new UI, the type scale, sizes and colours against the design frames (skill `read-design`) | Read, Grep, Glob, Bash (read-only tasks) | nothing    |
| `a11y-rtl-auditor`       | roles and names, focus, touch targets, contrast, announcements, `start`/`end`, numbers left to right, Arabic plurals and bidi      | Read, Grep, Glob, Bash (read-only tasks) | nothing    |
| `test-writer`            | writes Vitest, Jest (React Native) and Testcontainers tests in the style of the repo, for behaviour, and runs them                 | Read, Grep, Glob, Bash, Edit, Write      | tests only |

Each has a checklist made from `AGENTS.md`, the tokens, `scripts/check-ui-rules.mjs` and mistakes that were found here before, so it checks what this repo gets wrong and not general advice. The two reviewers report in the table format of `code-reviewer`, so one PR comment can hold all of them.

**Where they run:** `/review` runs `code-reviewer`, and also the two UI reviewers when the diff touches `packages/ui` or an app's screens. The skills `create-component` and `create-widget` end with them, and with `test-writer` for missing cases. `CLAUDE.md` says when to use which.

**Proof:** each agent runs once on the whole of `@sarwa/ui`; its findings go to `docs/reviews/ui-agents-first-run.md`. Small, clear findings are fixed on this branch; the others are listed there.

## Browser checks in CI

The axe test in `test/stories.test.tsx` runs in happy-dom, which has no layout: it cannot check contrast, sizes or what a person can see. A Playwright test opens every story of the built Storybook in Chromium, in light and dark, English and Arabic, and runs axe with all rules, contrast included. It runs in CI after the Storybook build. Known exceptions need a reason next to them.

## Storybook on Vercel

Only the settings: `packages/ui/vercel.json` builds the Storybook and serves `storybook-static`, and the README of the package says how to connect it. Nothing is deployed and no Vercel project is created until the owner says so.

## Commits

1. `docs(ai)`: this spec. 2. `chore(ai)`: the three agents, wired into `/review`, `CLAUDE.md` and the skills. 3. `test(ui)`: browser checks of every story, in CI. 4. Fixes of the first run. 5. `chore(ui)`: Vercel settings. 6. `docs(ai)`: findings of the first run and the log.
