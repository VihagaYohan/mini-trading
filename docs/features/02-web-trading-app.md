# Web trading app features (React + Vite + Tailwind + shadcn/ui)

> Read `00-shared-foundations.md` first. Tier tags: **[T1]** must · **[T2]** should · **[T3]** stretch.
> Design frames needed: mobile web (390), tablet (834), desktop (1440). Light + dark; one RTL pass of Markets, Detail and Home. Hosted on Vercel.

## 1. App shell and responsive layout [T1]

| Width | Shell |
|---|---|
| < 600 | Top bar (logo, search icon, account) + bottom nav (Home, Markets, Watchlist, Settings) |
| 600–1024 | Collapsible sidebar (icons only by default) + top bar |
| > 1024 | Full sidebar (logo, nav items, language + theme at bottom, account) + **list–detail split view** on Markets and Watchlist |

- Top bar (desktop): global search with ⌘K / Ctrl+K command palette [T2] listing stocks and pages.
- `ConnectionStatus` banner below the top bar when the socket isn't healthy.
- Real URLs for everything (`/markets/AAPL`), shareable and refresh-safe; browser back works with the split view.
- RTL: sidebar moves to the right, split view mirrors, chart does not.
- `<title>` and meta per page (e.g. "AAPL 189.20 ▲1.2% · Mini Trade").

## 2. Sign-in [T1]

- **Built:** the dialog signs in with the shared demo account (a "Demo account" card with **Use demo account**, email and password, errors for 401/429/outage), as on mobile ([ADR 0022](../adr/0022-shared-demo-account.md)). Google sign-in is still to come.
- "Sign in" button in the top bar / sidebar opens a dialog with `GoogleSignInButton` and a short value line.
- Signed in: `AccountMenu` (avatar, name, email, Settings, Sign out).
- Session: httpOnly refresh cookie; silent refresh; expired session shows a toast and keeps guest mode.
- Local watchlist merges on sign-in with a toast.

## 3. Home / Discover [T1 code-built, T2 CMS-driven]

- Same content model as mobile (see mobile doc §3) using the web versions of the widgets.
- Desktop layout: CMS sections flow in a 12-column grid; widgets decide their own width (full, half, third) per size class as configured in the CMS.
- Live reload on CMS publish without a page refresh [T2].

## 4. Markets [T1]

- Desktop: data-table style list with columns Symbol/Name, Sparkline, Price, Change, % Change, Star; sortable headers; sticky header.
- Mobile web: `StockRow` list like the app.
- Search box filters as you type; empty result state.
- Keyboard: ↑/↓ moves selection, Enter opens detail (split view on desktop), `s` toggles star on the selected row [T2].
- Live tick flash per cell; stale prices greyed.
- States: skeleton table, error with retry, reconnecting banner.

## 5. Stock detail [T1]

- Same sections as mobile (StockHeader, PriceChart + RangeSelector, KeyStats, About [T2], Promo [T2], alert button [T3]).
- Desktop: chart large (≈ 60% width) with KeyStats beside it on wide screens; hover shows crosshair + tooltip (no press needed); keyboard ←/→ moves the crosshair.
- Split view: detail pane on the end side; "Open full page" button.
- Per-range loading, error and empty states; 1D live tail.
- Accessible chart summary text and a visually hidden data table option [T2].

## 6. Watchlist [T1]

- Same as Markets list, filtered to starred stocks; remove with undo toast.
- Guest banner with Sign in; empty state with "Browse markets".
- Desktop split view.

## 7. Settings [T1]

- Language (EN / العربية, switches instantly with `dir` change, no reload), Theme (Light/Dark/System), Account, About (prices simulated, version).
- Developer panel in preview deployments [T2]: flags, socket status, CMS layout version.

## 8. CMS-driven behaviour [T2]

- `/page/:slug` renders any CMS page.
- CMS actions: navigate (client-side routing), open page, open URL (new tab, allowlisted), toggle watchlist, track.
- Unknown widgets skipped; broken routes stay put and log.

## 9. Non-functional

- Lighthouse targets on desktop: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95.
- Code-split per route; chart loaded lazily.
- Keyboard-only usable; visible focus rings; skip-to-content link.
- Works in latest Chrome, Safari, Firefox, Edge; mobile Safari and Chrome.
- Error boundary per route with retry; PostHog captures errors (no personal data).
