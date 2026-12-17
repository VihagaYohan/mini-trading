# ADR 0003: Enforce layering with dependency-cruiser

- Status: accepted
- Date: 2026-12-17

## Context

AGENTS.md rule 1 (apps depend on packages, never the reverse) and rule 2 (the API domain knows no framework or database) are what keep four apps and several shared packages changeable on their own. Most code here is written by AI agents, in separate sessions, in five days. A rule that exists only in prose will be broken by accident, and a reviewer can miss one import in a large diff. The check must run in CI, see type-only imports, and work before the packages it protects exist.

## Decision

Use dependency-cruiser. The rules live in `packages/config/dependency-cruiser` and run over the whole repo with `pnpm deps:check`, locally and in CI:

- apps never import apps, and packages never import apps;
- `ui` never imports `core`, and uses `contracts` for types only;
- `core` never imports React Native, Expo or `react-dom`;
- `apps/api/src/domain` imports only itself (an allowlist, so new libraries are blocked by default), and `application` imports only `domain` and itself.

Vitest runs the rules against small fixtures that break them, and against a linked and built workspace, so a rule that stops matching fails a test.

## Alternatives considered

- **`eslint-plugin-boundaries` or `import/no-restricted-paths`:** feedback in the editor, but each package has its own ESLint config, so the rules would be spread out or repeated, and cross-package resolution needs extra resolver setup.
- **`no-restricted-imports` only:** no extra dependency, but it matches import text, so a relative path into another package gets through.
- **Nx module boundaries:** a good fit for the problem, but it needs Nx, which ADR 0001 rejected.
- **Review only (human or `code-reviewer` agent):** not deterministic.

## Consequences

- A forbidden import fails CI with the rule name and the reason.
- dependency-cruiser sees imports, not globals. `window` or `document` used in `core` is caught by type-checking instead: the base tsconfig has no DOM lib.
- An import that cannot be resolved (package not installed or built) is matched by name. Type-only cannot be detected in that case, so the `contracts` types-only rule lets it pass. Run the check after `pnpm install`; packages that export `dist` must be built first for this rule to apply.
- Renaming an app or package means updating the patterns.
- We stay on dependency-cruiser 17 because 18 does not support Node 25, which is used on one development machine.
- Revisit if the rules outgrow path patterns, for example with many more packages that need tags.
