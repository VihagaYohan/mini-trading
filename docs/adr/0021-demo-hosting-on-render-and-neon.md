# ADR 0021: Demo hosting on Render and Neon, with a password for the admin sign-in

- Status: accepted
- Date: 2026-12-20

## Context

Google sign-in is out of scope for the take-home. Without it the API only opens its database for the
development-only local sign-in, so a Cloud Run deployment (ADR 0009) would run without the CMS,
while Cloud SQL still costs money. The demo needs the CMS live, at no or little cost.

## Decision

Host the API's existing Docker image on a Render free web service, the web app and the CMS as Render
static sites (one Blueprint, `render.yaml`), and Postgres on a
Neon free project. The local admin sign-in also works in production when `LOCAL_AUTH_PASSWORD`
(16 characters or more) is set; the request must carry it, and it is compared in constant time.
The single instance runs migrations and the idempotent CMS seed at start, then the API.

## Alternatives considered

- Cloud Run and Cloud SQL as planned: about $10 a month for an unused database without sign-in.
- Render Postgres: its free database expires after 30 days.
- Fly.io or Railway: usage-based charges or small trial credits, not a lasting free plan.

## Consequences

Free Render services sleep after 15 minutes without requests or socket messages; the first request
then waits about a minute. Starting the paid plan keeps it awake. Migrating at start is safe with one
instance only; with more, go back to a separate migration step. The demo password has no rate limit,
so keep it long and random. The CMS and the API are different sites, so browsers
that block third-party cookies cannot refresh the session: one shared domain fixes that. The
Dockerfile is unchanged, so the Cloud Run route stays open.
