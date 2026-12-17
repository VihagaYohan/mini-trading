# Spec: API skeleton and price simulator (`@mini/api`)

- **Goal:** a backend that serves about 20 stocks with live, believable prices and five chart ranges over REST and WebSocket, without a database, so the apps can be built against it.
- **Tier:** T1. **Branch:** `feat/api-skeleton-simulator`. **Plan:** Phase 2.1, 2.3 (read side) and 2.4 in `docs/EXECUTION_PLAN.md`.

## Phase 2 in pull requests

1. **This one:** layers, use cases, simulator, REST, WebSocket.
2. **Postgres and watchlist:** Drizzle schema and migrations, the catalog from the database, watchlist endpoints, Testcontainers tests, `docker-compose`.
3. **Auth:** Google ID token exchange, sessions and refresh, merging the guest watchlist.
4. **Docker and Cloud Run:** image, deploy workflow, database performance pass.

**Out of scope here:** all of the above, rate limits, HTTP caching, the CMS socket messages, the CMS data sources (`topMovers`, `marketSummary`).

## Layers

| Layer               | Contents                                                                                                                    | May import             |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `domain`            | `Stock`, `Quote`, `Candle`, ranges, the price model                                                                         | itself                 |
| `application`       | Use cases: list stocks, get stock, get candles, stream quotes. Ports: `StockCatalog`, `PriceFeed`, `CandleHistory`, `Clock` | `domain`               |
| `adapters/in`       | `http` (Fastify routes, error mapping), `ws` (socket protocol)                                                              | all, `@mini/contracts` |
| `adapters/out`      | In-memory catalog, simulated feed and history, system clock                                                                 | all                    |
| `main.ts`, `app.ts` | Wiring, env, shutdown                                                                                                       | all                    |

`deps:check` gets a stricter rule: `application` may import only `domain` and itself. Until now only `adapters` was forbidden, so Fastify or Drizzle could have slipped in.

## Price model

Geometric Brownian motion, written as a function: **price = f(seed, symbol, time)**. Nothing is stored.

- Each UTC day has a random log return, from a generator seeded by `(seed, symbol, day)`. Days are summed from 1 January 2020 and shifted so that the price on 17 December 2026 matches the design (`AAPL` 189.20).
- Inside a day, a Brownian bridge connects the opening to the closing price: halve the interval, move the middle by a random amount, repeat 17 times (steps of 0.66 s).
- A small gap between one day's close and the next day's open, so "open" and "previous close" differ.
- The market runs 24/7, as the app says ("Simulated market · 24/7"). A trading day is a UTC day.

Because history and live prices come from the same function, the chart always ends at the live price, a restart continues where it was, and two servers with the same seed agree.

**Highs and lows** are sampled from the path, at least every 30 s for today's quote and less often for long ranges. A candle of a long range can miss a short spike by a small amount.

## Ranges

| Range | Candle | Count |
| ----- | ------ | ----- |
| 1D    | 5 min  | 288   |
| 1W    | 1 h    | 168   |
| 1M    | 4 h    | 180   |
| 1Y    | 1 day  | 365   |
| 5Y    | 1 week | 261   |

Ranges end now, so 1D is the last 24 hours, and there can be one more candle than listed because the first and last are partial periods. The last candle is still forming and closes at the live price. The list's sparkline is the last 24 hours too; the contract's comment said "current day", which would be nearly empty just after midnight.

## REST

| Route                                  | Response                    | Errors                                   |
| -------------------------------------- | --------------------------- | ---------------------------------------- |
| `GET /stocks`                          | `stockListResponseSchema`   |                                          |
| `GET /stocks/:symbol`                  | `stockDetailResponseSchema` | 400 `validation_failed`, 404 `not_found` |
| `GET /stocks/:symbol/candles?range=1D` | `historyResponseSchema`     | 400, 404                                 |
| `GET /health`                          | `{ status: 'ok' }`          |                                          |

Responses are parsed with the contract before they are sent. Every error uses `errorResponseSchema` with a request id; a 500 never shows its cause.

## WebSocket `/ws`

- `subscribe` → `snapshot` for the known symbols, plus an `unknown_symbol` error naming the others. Then `tick` messages with only the subscribed symbols.
- A tick is sent when the rounded price changed, or after 5 s without a change so that apps do not show the price as stale.
- New UTC day → new `snapshot`. `ping` → `pong`. Anything else → `invalid_message`; the connection stays open.
- Protection: 16 KB per message, a client that cannot keep up is disconnected, dead connections are found with protocol pings every 30 s.

## Configuration

`HOST`, `PORT`, `LOG_LEVEL`, `CORS_ORIGINS`, `SIMULATOR_SEED`, `TICK_INTERVAL_MS`, all optional, checked with zod at startup and listed in `apps/api/.env.example`.

## Tests

- **Domain:** same input gives the same price; the bridge meets both ends; measured volatility matches the setting; candles join each other and the live price; ranges.
- **Use cases** with fakes, **simulator** with a fake clock (new day, high and low never retreat).
- **HTTP** with `app.inject`, **WebSocket** with real connections, every response checked against the contracts. Shutdown closes open sockets.
