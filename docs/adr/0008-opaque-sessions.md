# ADR 0008: Opaque sessions backed by Postgres

- Status: proposed
- Date: 2026-12-17
- Amended by: [ADR 0010](0010-session-families.md), which changes rotation and logout

## Context

Trading clients sign in with Google and sync private watchlists. The API already
needs Postgres to resolve ownership. Web scripts must never receive a refresh
token in JSON, while mobile clients need one for SecureStore.

## Decision

Verify Google ID tokens at sign-in and identify accounts by Google subject.
Keep the existing UUID for watchlist ownership. Legacy rows without a subject
cannot authenticate. Issue two independent 256-bit random values per session
and store only SHA-256 digests. Check access against a live account on each
request. A conditional update replaces both digests on refresh. Logout deletes
the current pair. Other devices retain independent sessions.

Use a host-only Secure HttpOnly cookie with SameSite=None across web and API
sites. Require an exact trusted Origin for web operations and bind the refresh
transport to the stored platform.

## Alternatives considered

- Self-contained access JWTs would require another revocation mechanism for immediate logout.
- Using the Google ID token for API calls would give Google control of access lifetime and prevent local session rotation.

## Consequences

Logout and rotation invalidate old access immediately. Each authorization costs
an indexed lookup. Clients must serialize refresh attempts. Lost refresh responses
can require another sign-in. Expired rows stop working but need periodic cleanup
as sign-in volume grows. Browsers that block third-party cookies may require
same-site hosting.
