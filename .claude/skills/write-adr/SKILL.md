---
name: write-adr
description: Record an architectural decision as an ADR in docs/adr. Use when a change picks between real alternatives (library, pattern, data model, protocol, hosting) or when asked "why did we…".
---

# Write an ADR

1. List `docs/adr/` and take the next number (4 digits, e.g. `0007`). Never renumber existing ADRs.
2. Copy the structure of `docs/adr/0000-template.md`. File name: `NNNN-short-kebab-title.md`.
3. Fill it in:
   - **Context:** the forces, in 3–6 sentences. Mention constraints from the brief (5-day deadline, reviewers are frontend engineers, team-grade code) when relevant.
   - **Decision:** one clear statement, then specifics.
   - **Alternatives considered:** at least two, each with the concrete reason it lost. No straw men.
   - **Consequences:** positive, negative, and what would make us revisit it (e.g. "at 100× traffic").
4. If it replaces an earlier ADR, set the old one's status to `superseded by ADR NNNN`.
5. Keep it under ~60 lines. Link it from the PR description.
6. Add a line to `docs/ai-workflow.md` only if AI meaningfully shaped the decision.
