# ADR 0017: CMS Page Editor Feature Boundaries

- Status: accepted; the route wrappers in `src/pages` moved into `src/features` with ADR 0020
- Date: 2026-12-19

## Context

The CMS page list and page detail editor were implemented inside `App.tsx` and a flat `editor` folder. The editor entry module also owned persistence, section actions, dialogs, preview and inspector composition, while the model module combined widget metadata, defaults, sample preview data, actions and diff calculations. This made unrelated responsibilities change together and made the intended page route boundary unclear.

## Decision

Keep the global CMS shell in `App.tsx` and place route-level page wrappers under `src/pages`. Place page editor behavior under `src/features/page-editor` with explicit subfolders for components, inspector, preview, model, hooks, styles and tests.

Pure model modules do not import React, query clients or browser APIs. Route wrappers own route parameters and navigation callbacks. The page editor feature owns editor state and persistence coordination. The page API, contracts, backend release validation and shared icon primitives remain the owning layers for their existing responsibilities. The published page payload remains unchanged.

## Alternatives considered

- Keep the flat `editor` folder and rely on naming conventions. Rejected because the current modules already have multiple independent reasons to change.
- Put all page list and editor code under `src/pages`. Rejected because route components and editor behavior have different ownership and testing needs.
- Create a new shared CMS framework package. Rejected because the boundary is local to the CMS and does not yet have a second consumer.

## Consequences

- New CMS page features have a clear route and feature location.
- The global shell is smaller and page list behavior can be tested beside its model.
- The page editor can grow its inspector and preview modules without expanding `App.tsx` or a single flat directory.
- The refactor preserves the page payload and API behavior while keeping revision and release rules in the contract and backend layers.
