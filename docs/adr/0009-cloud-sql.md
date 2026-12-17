# ADR 0009: Cloud SQL sockets and a separate migration job

- Status: proposed
- Date: 2026-12-17

## Context

Phase 2.6 targets Cloud Run and Cloud SQL. Local Postgres uses TCP, while the managed connection exposes a Unix socket. Multiple service instances can start at once and an older revision can keep serving during release.

## Decision

Use the mounted Cloud SQL socket for both Postgres.js clients when an instance is configured. Run Drizzle once per release in a separate single-task job with its own identity and database role. Wait for success before deploying the same digest.

## Alternatives considered

- Migrate at API startup. Concurrent starts could race and all service instances would need DDL privileges.
- Connect directly over private IP. This needs VPC routing and separate TLS configuration for both workloads.

## Consequences

No database password reaches the runner. Local URLs still work. Socket paths have a Linux length limit and schema changes must support the previous revision. Revisit networking for private-only infrastructure or connection pooling at higher scale.
