# CMS Content Studio parity

## Status

Approved implementation plan for the take-home assessment. This document records the
smallest end-to-end slice that makes the CMS design credible as a production-oriented
Content Studio without changing the existing page schema or authentication model.

## Goal

Content editors can inspect and manage the same page model consumed by the React web and
React Native clients. The CMS exposes the page outline, widget configuration, localized
content, actions, visibility, release history, translations, navigation, activity, and
read-only environment settings. Published content remains the only content served to
clients.

## Decisions

- The existing `pageContentSchema` remains the source of truth for page and widget data.
  CMS forms edit validated sections instead of introducing a second CMS-specific format.
- Page mutations remain optimistic-concurrency protected by `draftUpdatedAt`. Conflicts
  return the existing conflict error and the editor presents a recoverable conflict state.
- CMS-only metadata does not leak into client page payloads. In this take-home slice,
  translations, activity, navigation, and settings are exposed as protected read-only
  projections over the validated page/configuration model; persistent translation editing and
  a standalone audit-event store remain a deliberate follow-up rather than a second content
  system hidden behind the UI.
- Translation publishing uses the existing strict placeholder rules from
  `packages/contracts/src/i18n.ts`; a mismatch blocks release with an actionable error.
- Preview uses the shared widget registry and sample data. It is a deterministic rendering
  surface, not a second client implementation.
- The desktop editor is guarded below 768px, matching the design artifact. The mobile
  trading client is not replaced by the CMS editor.
- All API endpoints require the existing CMS admin authorization. Public page and published
  translation endpoints remain read-only and continue to serve published versions only.

## Delivery slices

1. Contracts and API: metadata, translations, activity, settings, preview, and conflict
   response shapes; protected routes over the existing page store and configuration.
2. CMS shell and screens: 1440px layout, 1280px responsive layout, navigation, pages list,
   editor tabs, widget library, translations, navigation, activity, settings, loading,
   error, empty, and conflict states.
3. Client refresh: published page and translation updates continue through the existing
   page renderer, query cache, and socket contracts without duplicating widget logic.

## Verification

- Contract and application tests cover authorization, invalid input, placeholder validation,
  optimistic conflicts, publish/rollback, and public-vs-draft visibility.
- API and CMS typecheck, lint, unit tests, and production builds pass.
- A Docker-backed manual check signs in locally, loads seeded CMS pages, edits a draft,
  publishes, rolls back, and verifies the client consumes the published page.
