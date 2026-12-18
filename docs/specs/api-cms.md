# Phase 5.1 · CMS page API

The API is the single write boundary for server-driven pages. The CMS never writes Postgres
directly, and trading clients only receive published content.

- `page` stores the current draft and the page summary. `page_version` stores immutable published
  snapshots; publishing archives the previous release and increments the page version.
- `POST /cms/pages` creates a draft. `PUT /cms/pages/:slug/draft` replaces it after validating the
  shared `pageContentSchema`, including reserved system slugs, duplicate section IDs, widget
  versions, route-symbol bindings, and action/label pairing.
- `POST /cms/pages/:slug/publish` creates the next published version in one transaction. A rollback
  also creates a new published version, preserving the audit trail instead of rewriting history.
- `GET /pages/:slug` returns only the current published page. A page without a release is not
  publicly visible.
- CMS writes and version reads require a valid session whose Google email is in `CMS_ADMIN_EMAILS`.
  Valid non-admin sessions receive 403; missing or expired sessions receive 401.
- The API boundary is shared by React web and Expo React Native through `@mini/contracts`. The
  renderer/action registry remains client-owned and is the next Phase 5 step.

The first slice intentionally keeps localized values in the validated page payload. Translation
releases and publish notifications use the existing contracts and are added before switching the
trading Home screens from their current code-built fallback.
