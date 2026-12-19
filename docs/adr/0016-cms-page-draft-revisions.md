# ADR 0016: Keep CMS draft revisions separate from published versions

- Status: accepted
- Date: 2026-12-19

## Context

The Content Studio design shows a page revision even when the current draft has
not been published. The existing `published_version` column cannot represent
that state: a non-null value says what clients consume, but not how many draft
changes an editor has made.

## Decision

Store a `draft_version` on the CMS page row. Draft saves increment it, publishing
sets `published_version` and `draft_version` to the published revision, and
rollback creates the next immutable published revision. The CMS summary exposes
the draft revision and last editor name as optional CMS metadata. Public page
responses and the shared page renderer remain unchanged.

## Alternatives considered

- **Infer the draft revision from the latest page version:** loses unpublished
  edits because the version table only contains published revisions.
- **Put CMS metadata in the client page payload:** couples trading clients to
  editor concerns and makes the server-driven page contract harder to evolve.
- **Keep the number visual-only in the CMS:** looks correct but cannot explain or
  preserve the editor state after a refresh.

## Consequences

The list can accurately distinguish published pages from draft changes and can
show a stable revision after reload. Existing rows are backfilled from their
published version during migration. The metadata fields are optional in the
shared schema so older CMS responses remain readable during rolling deployment.
