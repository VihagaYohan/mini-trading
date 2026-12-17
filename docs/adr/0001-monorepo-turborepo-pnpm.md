# ADR 0001: Monorepo with Turborepo and pnpm workspaces

- Status: accepted
- Date: 2026-12-17

## Context

The system has four apps (API, mobile, web, CMS) and shared packages (contracts, core, UI library, tokens). Contracts, tokens and UI components change together with the apps that use them. Reviewers receive one repository link. AI agents work best when they can see every consumer of a contract in one place.

## Decision

One repository with pnpm workspaces (`apps/*`, `packages/*`, `tools/*`) and Turborepo for task orchestration and caching. Shared packages are consumed through `workspace:*`. The UI library (`@sarwa/ui`) is still a real package with its own build, version (Changesets) and publish workflow to GitHub Packages.

## Alternatives considered

- **Polyrepo (one repo per app/package):** every contract or component change needs publish → bump → install across repos; slow for a five-day build and scatters the review story.
- **Nx:** more features (generators, graph UI) but heavier configuration; Turborepo is enough here.
- **npm/yarn workspaces:** pnpm is faster and stricter about undeclared dependencies.

## Consequences

- Atomic PRs across API, contracts and clients; CI builds only affected packages.
- Expo in a pnpm monorepo needs Metro configured for workspaces (`node-linker=hoisted` if native modules misbehave).
- Deploy targets (Cloud Run, Vercel) each point at a sub-directory.
