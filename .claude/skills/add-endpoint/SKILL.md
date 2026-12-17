---
name: add-endpoint
description: Add or change a backend REST endpoint or WebSocket message end to end (contract → use case → adapter → test → client hook). Use for any change in apps/api that clients consume.
---

# Add an endpoint (contract first)

Follow the hexagonal rules in AGENTS.md. Work in this order and do not skip steps.

1. **Contract** — `packages/contracts/src/<area>.ts`: zod schemas for params, query, body, response (and socket message if any). Export inferred types, and the file from `src/index.ts`. Installed apps outlive the API: add optional fields freely, but never rename, remove or narrow one (ADR 0005). Add a unit test for edge cases (invalid input rejected).
2. **Domain** — `apps/api/src/domain/<area>/`: pure types and functions only. Imports nothing outside `src/domain` (`pnpm deps:check` enforces this), including `@mini/contracts` and `node:*`: map contract types in the adapters.
3. **Port** — `apps/api/src/application/ports/`: an interface for anything external (repository, feed, clock).
4. **Use case** — `apps/api/src/application/<area>/<verb-noun>.ts`: a function or class that takes ports in its constructor. Unit test it with in-memory fakes.
5. **Out adapter** (if needed) — `apps/api/src/adapters/out/postgres/…`: implement the port with Drizzle. Integration test with Testcontainers Postgres. Check the query uses an index (`EXPLAIN`) for anything on a large table.
6. **In adapter** — `apps/api/src/adapters/in/http/<area>.routes.ts` (or `ws/`): validate with the contract schema, call the use case, map errors to HTTP codes (400 validation, 404 not found, 409 conflict, 500 unexpected). Route test with `app.inject`.
7. **Wire** in `apps/api/src/main.ts` (composition root).
8. **Client** — `packages/core/src/api/<area>.ts` function + TanStack Query hook with a stable query key (`queryKeys.<area>.*`). Test the hook with a mocked fetch.
9. **Docs** — if the endpoint is public API, note it in `apps/api/README.md`.

Checklist before finishing: `pnpm --filter @mini/api test`, `pnpm --filter @mini/contracts test`, `pnpm typecheck`.
