---
description: Run the code-reviewer agent, and the UI reviewers when UI changed, on the current branch and print a PR-ready review.
---

Use the `code-reviewer` agent to review the current branch against `origin/main`.

If `git diff --name-only --merge-base origin/main` lists files in `packages/ui/`, `packages/tokens/`, `apps/web/src/`, `apps/mobile/` or `apps/cms/src/`, or translations in `packages/core/src/i18n/`, also run `design-system-guardian` and `a11y-rtl-auditor` on the same range, in parallel with `code-reviewer`.

Print each agent's Markdown output exactly, one after the other, so it can be posted as a PR comment. If a finding says a behaviour is untested, suggest running `test-writer` for it.
