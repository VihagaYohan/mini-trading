# ADR 0007: hexagonal API with simulated prices

- Status: accepted
- Date: 2026-12-17

## Context

The apps need live prices for about 20 stocks and up to five years of history. Reviewers will open the app at any hour, on weekends too, without an account or API key. The backend starts without a database and gains Postgres, sign-in and the CMS in later pull requests, so the parts must be replaceable without rewriting the rest.

## Decision

**Layers.** `domain` (stocks, quotes, candles, the price model) imports nothing. `application` holds use cases and the ports they need (`StockCatalog`, `PriceFeed`, `CandleHistory`, `Clock`). Adapters connect them to Fastify, the WebSocket and the simulator, and translate to and from `@mini/contracts`. `app.ts` wires it all. dependency-cruiser enforces the direction (ADR 0003).

**Prices come from our own simulator.** They follow geometric Brownian motion, written as a function of seed, symbol and time: a seeded random return for each day, and a Brownian bridge for the path inside the day. Nothing is stored. The live feed evaluates the function every 500 ms, and the chart history evaluates it in the past.

**The socket is plain WebSocket** with the small message set in `@mini/contracts`.

## Alternatives considered

- **A third-party feed (Finnhub, Polygon, Alpha Vantage):** real prices, but free plans limit requests, symbols or history, need a key, and go quiet when the market is closed.
- **A simulator that steps from the last price:** the usual way, but history must be generated and stored first, a restart causes a jump unless state is saved, and two servers would show different prices.
- **Replaying recorded real data:** realistic, but has licence questions and ends at some point.
- **Layered Fastify app without ports:** less code today. Swapping the simulator or the catalog for Postgres would then touch the routes and use cases.
- **Socket.IO or server-sent events:** Socket.IO adds its own protocol and client to three apps. SSE is one-way, so changing subscriptions needs a second channel.

## Consequences

- The chart ends exactly at the live price, restarts are invisible, and any number of servers with the same seed agree. Scaling out needs no shared state for prices.
- The same seed always gives the same future. Fine for a demo, and the reason this must never look like real market data.
- Highs and lows of long candles are sampled, so they can miss a short spike. Today's high and low are exact for every price that was sent by this server, and to 30 s for the time before it started.
- Stocks move independently: no market-wide crash, no news, no closing hours.
- There is more structure than four endpoints need. It pays off with the next pull requests; if it does not, merge `application` into the routes.
- The API runs from TypeScript source with `tsx`. The Docker pull request decides whether to bundle.
