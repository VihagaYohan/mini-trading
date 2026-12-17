# Phase 2 · Account watchlists

Steps 2.2–2.3 cover storage and operations. Step 2.5 owns Google verification,
account creation and sessions. Guests keep stars locally. No session verifier
exists yet, so leave production routes unregistered. Once available, app.ts
must supply a verifier that checks access token validity, expiry and account
binding, plus the migrated and seeded Postgres store and clock. Only the
verified account UUID selects an owner. Never create users from requests.

- Add a minimal app_user UUID key for ownership. Key watchlist_item by user
  and stock with foreign keys and store addedAt in UTC epoch milliseconds.
- GET /watchlist returns items newest first, then symbol ascending.
  PUT and DELETE /watchlist/:symbol return the resulting list. Both are
  idempotent. PUT uses server time for new entries.
- POST /watchlist/merge takes the shared guest contract and returns items
  and added. Keep existing timestamps, take the earliest guest timestamp
  per new symbol, but never a future one, and count only new symbols. Empty and repeated merges work.
- Reject invalid sessions (401), malformed inputs (400), unknown stocks
  (404) and unions over MAX_WATCHLIST_ITEMS (409). Serialize mutations
  per account and reject the entire change on failure.
- Verify with fake ports, Fastify injection including spoofed identity,
  and disposable Postgres including concurrency, isolation and constraints.
