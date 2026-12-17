# ADR 0005: zod contracts as the single source of truth, with versioned CMS pages

- Status: accepted
- Date: 2026-12-17

## Context

One API serves a mobile app, a web app and a CMS over REST and WebSocket. The CMS changes page layouts without a release, so a page published today is read by an app installed weeks ago. TypeScript types alone do not help: they vanish at runtime, where the mismatch happens. A crash caused by content would also be hard to fix quickly, because mobile users update when they like.

## Decision

`@mini/contracts` defines every network shape as a zod schema, and types are inferred from it. The API validates input with it, and clients validate what they receive.

CMS pages have two readers for one set of schemas:

- **Strict (`pageContentSchema`)** for publishing. Every widget, data source, action, link and translation must be valid, and unknown fields are errors, so a broken page cannot go live.
- **Tolerant (`parsePage`)** for apps. It never throws. A widget, widget version or section it does not understand is marked and skipped; an unknown action is dropped, together with its button, and the section stays.

Two version numbers keep this predictable. `schemaVersion` covers the page shape: if it is newer than the app knows, the app keeps its cached or bundled page. `version` on a section covers one widget. Adding an optional field changes neither; anything an older app would show wrongly raises one.

`visibility` is the exception: it rejects unknown rules, so an older app hides a section rather than showing it to people it was not meant for.

## Alternatives considered

- **OpenAPI with generated clients:** the right choice for clients in other languages. Here it adds a generation step, and it does not describe socket messages or widget unions well.
- **tRPC:** less code for REST, but it ties clients to the server's types and gives no help with stored pages that outlive a deploy.
- **Shared TypeScript types only:** no runtime checks, so a bad page crashes inside a component.
- **One version number for the whole page:** every new widget would make the full page unreadable for older apps.
- **`minAppVersion` per section (in the original plan):** needs the API to know which app version has which widget. The app already knows what it can render.

## Consequences

- A contract change shows up as a type error in every consumer in the same pull request.
- An older app may show fewer sections than a new one. It reports skipped sections and dropped actions so we can see how often.
- Raising a widget's version means keeping the old schema beside the new one until old apps are gone. The registry is keyed by name and version for this.
- The package exports TypeScript source without file extensions, because Metro does not map `.js` imports to `.ts` files. The API therefore needs a bundler or `tsx`, not plain `node`.
- Validating costs CPU on the client. Ticks are small and batched; if profiling shows a cost, validate snapshots fully and ticks by shape only.
- Revisit if a client in another language needs the API: zod 4 can export JSON Schema.
