# Phase 2 · Postgres persistence

Build the market data portion of step 2.2 behind the API's outbound boundary.
Keep ADR 0007's startup, REST, socket and price generation unchanged. Defer
account, watchlist and CMS storage to their feature slices.

1. Provide local Postgres via Compose and an explicit migration command.
   Drizzle owns stock metadata and minute, hour and day OHLCV tables.
   Key each by stock and UTC bucket start for bounded chronological reads.
2. Seed the catalog from SEED_STOCKS and closed buckets from PriceModel
   using SIMULATOR_SEED and a reproducible UTC cutoff. Store one day of
   minutes, 30 days of hours and five simulator years of days. Batch writes
   atomically and make repeat runs safe.
3. Verify migrations, constraints, ordered range reads, simulator parity and
   reseeding on disposable Postgres via Testcontainers. Run existing gates.

These snapshots do not serve live queries. The chart intervals include 5m,
4h and 7d and the final bucket changes live. Switching those reads requires
a separate policy for partial buckets and simulator sampling.
