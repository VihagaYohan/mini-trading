# CMS Pages list and backend metadata

## Goal

Make the CMS Pages screen match the `CMS · Pages · 1440` design while keeping the
list backed by the protected CMS API. This is the first CMS-only slice of the
Content Studio feature set.

## Scope

- Replace the Pages table columns with Page, Slug, Status, Version, Last edited,
  Used in, and the row action affordance shown in the design.
- Return draft revision and editor display name in CMS page summaries.
- Track draft revisions without changing the published page payload consumed by
  the trading clients.
- Seed the five design rows: Home, Stock detail, Investing basics, Market outlook,
  and About us, including published history and draft revisions.
- Keep the existing create and editor navigation behavior.

Out of scope: translations, navigation, activity, settings, editor redesign, and
changes to the React trading or Expo clients.

## Contracts and implementation

- `packages/contracts/src/page.ts`: add optional CMS-only summary metadata.
- `apps/api`: persist `draft_version`, join the last editor name for summaries,
  increment revisions on draft saves, and publish the current draft revision.
- `apps/cms`: map the backend summary to the design table and keep presentation
  rules in a tested helper module.

## States and verification

The existing loading, error, empty, create, and authorization states remain in
place. The 1440 and 1280 design frames determine the desktop geometry. Compact
layouts retain every Pages column as labeled card metadata and use a navigation
drawer. The editor stacks its panels and the remaining CMS screens stay accessible.
Frame-only colors are named in the CMS token stylesheet because they are not bound
to shared variables in the design export.

Run the contract, API seed, and CMS unit tests, package typechecks and lint, and
the CMS production build. The Postgres integration check requires Docker and a
configured `DATABASE_URL`.

## Branch and commits

Branch: `codex/cms-pages-backend`.

Use conventional commits for the CMS contract/API slice and the Pages UI slice.
