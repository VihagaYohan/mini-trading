---
description: Plan and build a feature end to end on its own branch (spec → approval → build → review → PR).
argument-hint: <feature idea or docs/features section>
---

Feature request: $ARGUMENTS

1. **Spec:** use the `architect` agent to write a spec in `docs/specs/` for this request. Show me the summary and **stop for my approval**.
2. **Branch:** after approval, create the branch named in the spec from an up-to-date `main` (`git switch -c <branch>`).
3. **Build** in the spec's order. Use skills where they fit (`add-endpoint`, `create-component`, `read-design`, `write-adr`). Commit in small conventional commits.
4. **Verify:** `pnpm typecheck && pnpm lint && pnpm test && pnpm check:ui-rules` for the affected packages. Fix failures.
5. **Review:** run the `code-reviewer` agent on the branch. Fix blockers and majors; list anything deliberately left.
6. **Log:** add an entry to `docs/ai-workflow.md` (date, feature, skills/agents used, time, what I corrected).
7. **PR:** push and open a PR using `.github/pull_request_template.md`; paste the review as a PR comment.
