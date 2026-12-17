# Phase 2.5 · Google sessions

Enable account routes only with DATABASE_URL and GOOGLE_CLIENT_IDS (comma-separated
trusted audiences). Migrate and seed first. Public simulator routes stay independent.

- POST /auth/google accepts GoogleSignInRequest. Verify with google-auth-library,
  require verified email and stable subject, upsert by subject and preserve ownership.
  Return SessionResponse with opaque 15-minute bearer access and 30-day refresh.
- POST /auth/refresh takes RefreshRequest and issues a new pair.
  A replaced refresh token works for 30 more seconds, then counts as copied (ADR 0010).
  POST /auth/logout takes the same request and ends every pair from that sign-in (idempotent 204).
  Keep only digests. Bind refresh to platform. Web uses a Secure HttpOnly cookie
  and exact allowed Origin. Native uses JSON for SecureStore. Never cache sessions.
- Reject malformed requests with 400 and invalid credentials with 401. Resolve
  watchlist ownership through a live session joined to its account. Clients POST
  local stars to /watchlist/merge after login. Logout preserves saved stars.
- Exercise fake Google failures, expiry, concurrent rotation, logout, platform
  separation and cross-account isolation through Fastify and disposable Postgres.
  No client changes or CMS privileges.
