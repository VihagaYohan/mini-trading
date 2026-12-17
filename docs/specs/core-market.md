# Phase 3.1 · Shared market data

Expose a platform-neutral market entry in @mini/core. Inject HTTP GET, socket construction and
a clock. Validate inputs, responses and frames with @mini/contracts. Provide Query hooks for the
stock list, detail and candles keyed by request. Limit retries to transient failures. Keep REST
results in Query and reuse the existing i18n keys and price formatters at presentation time.

One owner sets the desired symbols. Diff and chunk changes, reconnect with capped exponential
backoff and jitter, report the connection status, reconnect at once when woken, replay current subscriptions and require matching heartbeat replies. Ignore obsolete
callbacks and discard pending work on removal or disconnect. Dispatch live snapshots immediately
and ticks in 250 ms batches to a Redux Toolkit slice. Preserve intrabatch highs and lows and
stable references for untouched symbols.

Use deterministic transport and timer tests for parsing, failures, retries, liveness, teardown,
resubscription, batching and selector identity. Run repository checks and code review before PR.
Auth, flags, platform wiring, screens and deployment remain separate.
