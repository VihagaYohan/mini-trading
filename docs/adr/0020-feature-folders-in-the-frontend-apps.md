# ADR 0020: Feature folders in the frontend apps

- Status: accepted
- Date: 2026-12-20

## Context

The web and mobile apps kept every screen and its test in one flat folder (`src/app`, `src/screens`), with all styles in one stylesheet. Screens of 300 lines mixed data fetching, analytics, formatting and layout, and repeated blocks (the chart with its ranges, the settings sheets). Nothing stopped one screen from reaching into another's internals. The CMS already split its editor by feature ([ADR 0017](0017-cms-page-editor-feature-boundaries.md)).

## Decision

Each app has the same layout under `src/`:

```
app/         routes and the shell: read params, pick a feature, nothing else
features/    one folder per user-facing feature
  <name>/
    index.ts           the feature's public face
    <Name>Screen.tsx   composes the feature
    components/        pieces only this feature uses
    hooks/             data and side effects (queries, socket, analytics)
    utils/             pure functions, tested on their own
    constants.ts       fixed lists
    <name>.css         web only: the feature's styles
    *.test.ts(x)       beside what they test
providers/   app-wide wiring: API clients, socket, i18n, theme, query cache
```

- A screen renders; a `use<Feature>` hook owns the data, the live quotes and the analytics events.
- Code two features need moves to `@sarwa/ui`, `@mini/core` or the app's shared folders, not into a sibling feature.
- `pnpm deps:check` enforces the boundary: from outside a feature, only its `index.ts` may be imported (rule `feature-through-its-index`).

## Alternatives considered

- **Layer folders (`screens/`, `components/`, `hooks/`).** Rejected: one change touches four folders, and nothing shows what belongs together.
- **A package per feature.** Rejected: more build and release setup than seven features need. The folder boundary plus the lint rule gives the same isolation.
- **Keep one stylesheet.** Rejected for web: each feature's CSS now loads with it, and deleting a feature deletes its styles.

## Consequences

- A reviewer finds a screen, its pieces and its tests in one place.
- A feature can be moved to a package later without untangling imports.
- Moving files changed import paths only. Behaviour, routes and the published page payload are unchanged.
