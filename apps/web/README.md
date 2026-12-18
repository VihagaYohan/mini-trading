# Mini Trade web client

The React/Vite trading client for Mini Trade. It shares contracts, query/socket logic, translations
and UI widgets with the Expo client while keeping browser adapters in this app.

## Run locally

From the repository root:

```bash
pnpm --filter @mini/web dev
```

Run the browser flow and Arabic/RTL checks with:

```bash
pnpm --filter @mini/web exec playwright install chromium
pnpm --filter @mini/web test:e2e
```

Copy `.env.example` to `.env.local` and set `VITE_API_URL` and `VITE_WS_URL` when running against
the API. Without those values the app still boots, but market queries show their normal error
state.

The Vercel rewrite keeps browser refreshes working for React Router paths such as
`/markets/AAPL` and `/watchlist`.

## Phase boundary

This is the Phase 4 code-built trading client. Guest watchlist, responsive navigation, market/detail
flows, language and theme preferences are included. Google session wiring and CMS-rendered pages are
planned follow-ups; `/page/:slug` currently uses the Home fallback until the Phase 5 page runtime is
introduced.
