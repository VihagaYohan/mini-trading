# Mobile app features (Expo React Native, phone + tablet)

> Read `00-shared-foundations.md` first. Tier tags: **[T1]** must · **[T2]** should · **[T3]** stretch.
> Design frames needed: phone (390×844), tablet portrait (820×1180), tablet landscape (1180×820). Light + dark; one RTL (Arabic) pass of Markets, Detail and Home.

## 1. App shell and adaptive navigation [T1]

| Size class | Shell |
|---|---|
| Phone (compact) | Bottom tab bar: **Home, Markets, Watchlist, Settings**. Large-title header per tab. Detail is pushed on top of the tab stack. |
| Tablet portrait (medium) [T2] | Navigation rail on the start edge (icons + labels), content fills the rest. Detail pushed full-width. |
| Tablet landscape (expanded) | Sidebar (start edge) + **list–detail split view** on Markets and Watchlist: list ~38% width, detail fills the rest. Selecting a row highlights it and swaps the detail pane (no push). Empty detail pane shows "Select a stock". |

- Global elements: `ConnectionStatus` banner under the header when the socket isn't healthy; "Simulated market · 24/7" label in Markets header.
- Rotation and iPad Split View/Stage Manager must keep the selected stock (`/markets/AAPL`).
- RTL: tab order, rail and split panes mirror; chart does not.
- Splash screen and app icon (brand); status bar adapts to theme.

## 2. Onboarding and sign-in

### 2.1 First launch [T1]
- Splash → Home directly (no forced onboarding). Optional one-time tooltip on the star: "Star stocks to build your watchlist".
- Language follows the device; can be changed in Settings.

### 2.2 Sign in [T1]

**Built (20 Dec): demo account sign-in** ([ADR 0022](../adr/0022-shared-demo-account.md)). The sign-in screen (`/sign-in`, a modal) has a value line, a "Demo account" card with the public email and password and a **Use demo account** button that fills the fields, email and password fields, **Sign in** (spinner while it runs) and **Continue as guest**. Errors stay on the screen: wrong email or password (401), too many attempts (429), or sign-in unavailable (outage). On success the guest stars merge into the account, a toast says "Signed in as …" and how many stocks were added, and the screen closes. The refresh token is kept in SecureStore; the session is restored at launch and when the app returns to the foreground. Settings → Account shows the signed-in name and email with Sign out (confirm dialog, the device goes back to its guest list). The demo values come from `EXPO_PUBLIC_DEMO_EMAIL` / `EXPO_PUBLIC_DEMO_PASSWORD`.

**Not built yet: Google sign-in** (below), which needs real client IDs and the Nitro module.

- Entry points: Settings → Account, Watchlist guest banner, (T3) creating a price alert.
- Sign-in sheet: short value line ("Sync your watchlist across devices"), `GoogleSignInButton`, "Continue as guest".
- States: loading, cancelled (silent), error (toast with retry), success (toast "Signed in as …").
- On success, local watchlist merges into the account; show toast "3 stocks synced".
- Sign out from Settings with confirm sheet; local watchlist is kept.

## 3. Home / Discover [T1 code-built, T2 CMS-driven]

- **T1 fallback layout (code):** greeting, `MarketSummaryCard`, "Your watchlist" (first 5, or empty CTA), "Top movers" (gainers/losers tabs), "All stocks →" link.
- **T2 CMS layout:** rendered from the CMS page `home` using widgets: HeroBanner, PromoCard, StockCarousel, MarketMovers, WatchlistSummary, RichText, SectionHeader, Divider/Spacer. Each section loads and fails independently.
- Per size class: carousels scroll horizontally on phone, become 2-/3-column grids on tablet (as set in CMS).
- Pull to refresh re-fetches layout and data.
- Live reload: when the CMS publishes, the page updates in place with a subtle fade (flag `cms-live-reload`).
- States: skeleton of sections, section error cards, page error with retry, offline uses cached layout.

## 4. Markets (stock list) [T1]

- Header: title, `SearchInput` (filter by symbol or name), sort menu (Name, Price, % change, Watchlist first).
- List of `StockRow`: logo/initials, symbol, name (1 line), `Sparkline` (1D), `PriceText` with tick flash, `ChangeBadge`, `WatchlistStar`.
- Live updates only for visible rows; flashing is subtle and respects reduced motion.
- Interactions: tap row → detail; tap star → toggle (haptic); long-press row → quick actions sheet (Add to watchlist, Share) [T2].
- States: skeleton rows, empty search result ("No stocks match 'xyz'"), list error with retry, reconnecting banner, stale prices greyed.
- Tablet landscape: list on start side, detail on end side; selected row highlighted.

## 5. Stock detail [T1]

Section order can be set by the CMS [T2]; T1 default order:

1. **StockHeader**: logo, name, symbol, exchange label, large live `PriceText`, `ChangeBadge` (today), `WatchlistStar`, share button [T2].
2. **PriceChart** with **RangeSelector** (1D, 1W, 1M, 1Y, 5Y):
   - Area/line chart coloured by range performance (up/down).
   - 1D tail moves with live ticks.
   - Scrub (press and drag): crosshair + floating label with price and date/time; header price shows the scrubbed value while dragging; haptic tick at each point [flag `chart-scrubbing`].
   - Per-range loading skeleton, error with retry, empty ("No data for this range").
3. **KeyStats**: open, high, low, previous close, day range bar, volume (simulated).
4. **About** (short description) [T2, CMS content].
5. **PromoCard** slot [T2, CMS].
6. **Set price alert** button [T3, flag `price-alerts`].

- Phone: scrollable page, sticky compact header with symbol + price once the big header scrolls away.
- Tablet split view: same content in the detail pane; chart taller.
- Accessibility: chart has a text summary ("1 week: up 3.4%, from 182.10 to 188.30") and the range selector is a labelled tab list.

## 6. Watchlist [T1]

- List of starred stocks using `StockRow` (same live behaviour as Markets).
- Reorder by drag [T2]; swipe to remove with undo toast [T1: remove via star + undo toast].
- Guest banner: "Saved on this device. Sign in to sync." with sign-in button.
- Empty state: star illustration, "No stocks yet", button "Browse markets".
- Tablet landscape: list–detail split view, like Markets.
- Sync states (signed in): syncing indicator, offline queue ("Will sync when online"), conflict-free merge on sign-in.

## 7. Settings [T1]

- Account: signed out → Google sign-in; signed in → avatar, name, email, Sign out.
- Language: English / العربية (switching to/from Arabic shows "The app will restart to apply right-to-left layout").
- Theme: Light / Dark / System.
- Notifications [T3]: permission status, toggle price alerts.
- About: version, build, "Take-home project for Sarwa. Not an official Sarwa product. Prices are simulated.", links to privacy/terms (placeholder), open-source licences.
- Developer section (only in preview builds) [T2]: current feature flags, socket status, CMS layout version, force refresh.

## 8. Price alerts and push notifications [T3, flag `price-alerts`]

- Create alert sheet from detail: above/below toggle, price input with current price hint, validation (must differ from current price).
- Alerts list (`/alerts`): symbol, condition, status (active, triggered), delete.
- Permission flow: pre-permission sheet explaining why → system prompt → denied state with "Open settings".
- Push notification: "AAPL is above 200.00 (now 200.45)"; tap deep-links to the stock detail.
- Android first; iOS only if an Apple Developer account is available.

## 9. CMS-driven behaviour on mobile [T2]

- Any route `/page/:slug` renders a CMS page with the same widget set.
- Widget events (tap price, tap CTA, tap item) run CMS-configured actions: navigate, open page, open URL (allowlisted, in-app browser), toggle watchlist, track event.
- Unknown widgets or versions are skipped; unknown routes stay on the page and log to PostHog.

## 10. Non-functional

- Performance: list scrolls at 60 fps while ticking; cold start < 2 s on a mid-range Android.
- Offline: last data and layout cached; clear offline banner.
- Accessibility: VoiceOver/TalkBack labels, dynamic type, reduced motion, 44-pt targets, contrast AA.
- Distribution: EAS development/preview build (APK link + iOS simulator build); EAS Update channel `preview`.
