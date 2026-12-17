# Phase 2.6 API deployment preparation

- Build a non-root Node 22 image from the frozen workspace with contracts and Drizzle migrations. Exercise health, stocks and subscribed live ticks through a mapped port.
- Verify the database connection path locally with disposable Postgres and repeat migrations. Keep seeding explicit and continuous candle persistence out of scope.
- Add main-only manual dispatch with protected environment and keyless federation. Publish one immutable artifact, wait for a single Cloud Run migration job against Cloud SQL, then release that image.
- Document configuration, permissions, recovery and verification. Check vendor guidance, workflow syntax and CI commands and review the diff.
- No cloud changes during preparation. Public URL and live tick acceptance remain pending authorization and configuration.
