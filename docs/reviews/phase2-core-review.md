# Review of the merged Phase 2 and market core

- Range: `caaf335..bc50559`, pull requests #7 to #12
- Date: 2026-12-17
- Reviewer: the `code-reviewer` agent, one run for the API and one for `packages/core`
- Fixes: branch `fix/review-phase2-core`

The review found no way around sign-in, no access to another account and no SQL injection. Pull request #7 was merged before its review, because the usage limit ended that run. It is covered here.

## API, deployment and CI

| Severity | Finding                                                                                                      | Result                                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| High     | Open sockets could use every request slot on Cloud Run and block REST, sign-in and health                    | **Fixed.** 500 concurrent requests per instance, at most 400 of them sockets (`MAX_SOCKETS`). 400 subscribed sockets on one laptop core: list p99 2 ms |
| Medium   | High and low of the newest candle shrank while it formed                                                     | **Fixed.** A forming candle is sampled like a finished one                                                                                             |
| Medium   | The stock list and long charts cost 6 to 9 ms of CPU per request                                             | **Fixed.** Finished candles are reused; both now take about 1 ms                                                                                       |
| Medium   | A failed query wrote its parameters to the log: emails, names, token digests                                 | **Fixed.** Only the query text, the error code, the table and the constraint are logged                                                                |
| Medium   | A database that accepts connections but does not answer blocked requests for 30 s, and shutdown for longer   | **Fixed.** 5 s to connect, 5 s per statement, 3 s to close. A network that goes silent in the middle of a query still waits for TCP: deferred          |
| Medium   | A Google outage looked like a wrong login                                                                    | **Fixed.** 503, so clients can try again                                                                                                               |
| Medium   | A reused refresh token was not noticed                                                                       | **Fixed.** Session families, [ADR 0010](../adr/0010-session-families.md)                                                                               |
| Medium   | Tabs that share a cookie signed each other out                                                               | **Fixed** by the grace period in ADR 0010                                                                                                              |
| Medium   | The CMS would share the trading app's cookie                                                                 | **Deferred** to the CMS sign-in in Phase 5: it needs its own cookie name                                                                               |
| Medium   | A new stock could be shown but not starred until someone ran the seeder                                      | **Fixed.** The migration job also updates the stock rows                                                                                               |
| Medium   | Deployment did not check CI or test the image                                                                | **Fixed.** The workflow needs a green run for the commit and runs both smoke tests. Not tried on GitHub yet                                            |
| Low      | A new subscriber could see a price that was off for up to 5 s                                                | **Fixed.** Reading a quote makes the feed send the next tick                                                                                           |
| Low      | A device clock ahead of time pinned a merged star to the top                                                 | **Fixed.** Server time is the upper limit                                                                                                              |
| Low      | A trailing slash in `CORS_ORIGINS`, or only one of the two account settings, broke sign-in without a message | **Fixed.** The first stops the server, the second logs a warning                                                                                       |
| Low      | No tests for outages, slow clients and heartbeats                                                            | **Fixed** for a silent database, Google and slow clients. Heartbeat timeout: deferred                                                                  |

## `packages/core` market

| Severity | Finding                                                                             | Result                                                                                  |
| -------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| High     | The UI could not learn that live prices were disconnected                           | **Fixed.** `onStatus`: `idle`, `connecting`, `live`, `reconnecting`                     |
| Medium   | Back online or in the foreground, prices stayed frozen for up to 30 s               | **Fixed.** `wake()` reconnects at once and checks an open socket. The apps must call it |
| Medium   | Charts were fetched again on every tab change, and never while one stayed open      | **Fixed.** Each range has its own freshness and refresh interval                        |
| Low      | After a deploy, all clients reconnected at the same moment                          | **Fixed.** Jitter over half of the delay                                                |
| Low      | Missing tests for a new day, a symbol removed and added again, and a failing `send` | **Fixed**                                                                               |
| Low      | A removed symbol keeps its old quote until the next snapshot                        | **Deferred** to the first screens: they need a selector for the newer of REST and live  |
| Low      | One bad symbol rejects a whole subscription                                         | **Deferred.** Routes validate the symbol before it gets here                            |
| Low      | Two owners of the symbol set would unsubscribe each other                           | **Deferred** to the app shells, which decide how many owners there are                  |

## Still open before public access

- A rate limit per client for REST, sign-in and sockets. One client can take all 400 sockets of an instance today.
- Step 2.6: no deployment, so no public URL.
- Step 2.7: no `docs/db-performance.md`. The stored candles are not read by any route yet.
- Step 2.2: no tables for pages and translations. Phase 5 needs them.
