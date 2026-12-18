# Shared foundations for all three frontends

> Audience: UI design (OpenPencil) and implementation. Read this before the per-app docs.
> Tier tags: **[T1]** must ship · **[T2]** should ship · **[T3]** stretch.
> Apps: **Mobile** = Expo React Native (phone + tablet) · **Web** = React trading app · **CMS** = React admin app.

## 1. Product in one paragraph

A small trading app: browse stocks with live prices, open a stock to see its live price and a historical chart (1D, 1W, 1M, 1Y, 5Y), and star favourites into a watchlist. Works in English and Arabic (RTL), light and dark, on phone, tablet and desktop. Guests can use everything; signing in with Google syncs the watchlist across devices. A CMS lets the team change the Home page, the stock detail section order, content, navigation and translations without an app release.

## 1a. Brand direction: aligned with Sarwa

Taken from sarwa.co on 17 Dec 2026 (computed styles on the home page). The app should feel like it belongs in Sarwa's family: calm, premium, green, lots of white space.

| Brand value | Observed on sarwa.co | Use in our tokens |
|---|---|---|
| Forest green | `#07351A` (primary buttons, headings, top bar) | `brand.primary`, header text, primary buttons |
| Near-black green | `#0A140A` (body text) | `text.primary` (light theme), base of dark theme surfaces |
| Off-white | `#F8F9F9` (page background, text on green) | `bg.canvas` (light), `brand.onPrimary` |
| White | `#FFFFFF` | `bg.surface` (cards) |
| Muted grey-green | `#848489` / `#848984` (secondary text) | `text.muted` |
| Sage tint | gradient `#CFDACD → #F5F9F3` | section backgrounds, empty states, hero cards |
| Lime accent | `#C5FF94` (soft glow in hero gradient) | sparing highlight: selected chips, focus glow, promo cards |
| Button shape | 8 px radius, solid green, off-white label | `radius.md` = 8 for buttons and inputs |
| Typography | Serif display headings (PP Fragment Serif) + geometric sans body (Soleil) | see 2.2 |
| Imagery | Soft 3D illustrations, phone mockups, plenty of white space | empty states and promo widgets |

**Price colours vs brand green.** Because the brand itself is green, `price.up` must not be the brand green, or "this is a button" and "this stock went up" look the same. Use a brighter, clearly different gain green (around `#1E9E52` light / `#3DDC84` dark) and a clear red for losses (around `#D93B3B` light / `#FF6B6B` dark), always with ▲/▼. Check AA contrast in OpenPencil.

**Dark theme:** derive from the forest green (surfaces around `#0A140A` → `#10241A`), not neutral grey, so dark mode still feels like Sarwa.

**Logo and name: please read.** The repo and the deployed web apps will be visible to people outside Sarwa, so the app must not look like an official Sarwa product. Recommendation:
- Use Sarwa's **colours, type feel and style**, but **not** the Sarwa logo or the name "Sarwa" as the product name.
- Use our own simple wordmark, e.g. **"Mini Trade"** with a small leaf/coin mark in forest green, and a subtitle line in the README and About screen: "Take-home project for Sarwa. Not an official Sarwa product. Prices are simulated."
- Package scope `@sarwa/*` is fine inside the private repo; it signals who it's for without branding the UI.

## 2. Design system foundations (`@sarwa/tokens`)

Design these as OpenPencil variables so they map 1:1 to code tokens.

### 2.1 Colour (semantic tokens, light + dark)

| Token | Use |
|---|---|
| `bg.canvas`, `bg.surface`, `bg.surfaceRaised`, `bg.overlay` | Page, cards, sheets/popovers, modal scrim |
| `text.primary`, `text.secondary`, `text.muted`, `text.inverse` | Text hierarchy |
| `border.subtle`, `border.strong`, `border.focus` | Dividers, inputs, focus ring |
| `brand.primary`, `brand.primaryPressed`, `brand.onPrimary` | Primary actions |
| `price.up`, `price.down`, `price.neutral` | Gains, losses, unchanged |
| `price.flashUp`, `price.flashDown` | Short background flash on a live tick |
| `status.success`, `status.warning`, `status.danger`, `status.info` | Banners, toasts |
| `chart.line`, `chart.areaTop`, `chart.areaBottom`, `chart.grid`, `chart.crosshair` | Price chart |
| `star.active`, `star.inactive` | Watchlist star |

Rules: up/down colours must meet WCAG AA on `bg.surface` in both themes and be distinguishable with common colour-blindness; **never colour alone** (always ▲/▼ and a +/− sign).

### 2.2 Typography

- Match Sarwa's pairing of a **serif display** with a **geometric sans body**. Their fonts (PP Fragment Serif, Soleil) are paid licences, so use free look-alikes:
  - Display (screen titles, big balance/price headings): **Fraunces** or **Instrument Serif**.
  - Body and UI: **Outfit** or **Plus Jakarta Sans** (geometric, close to Soleil).
  - Arabic: **IBM Plex Sans Arabic** for body, **Noto Naskh Arabic** or **Amiri** for serif display.
  - Numbers (prices): the body sans with tabular figures, never the serif.
- Scale: `display` (big price on detail), `title.lg`, `title.md`, `body.lg`, `body.md`, `label`, `caption`, `mono.price` (tabular numerals).
- Prices and percentages always use tabular figures so digits don't jump on each tick.
- Arabic text: Western digits by default (`ar-AE-u-nu-latn`), tickers and prices stay LTR inside RTL text.
- Support system font scaling up to 200% without clipping.

### 2.3 Space, shape, elevation, motion

- Spacing on a 4-pt grid: 0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Radius: `sm` 6, `md` 8 (buttons, inputs, like sarwa.co), `lg` 16 (cards, sheets), `full`.
- Elevation: `0` flat, `1` card, `2` sticky header / popover, `3` sheet / modal.
- Motion: `fast` 120 ms (price flash, press), `base` 200 ms (tabs, toggles), `slow` 320 ms (sheets, split-view). All motion has a reduced-motion variant (fade or none).
- Touch targets ≥ 44×44 pt; focus ring visible on web and with a keyboard on tablet.

### 2.4 Size classes and grids

| Class | Width | Mobile navigation | Web navigation | Content grid |
|---|---|---|---|---|
| compact | < 600 | Bottom tab bar | Bottom nav bar | 4 columns, 16 margin |
| medium | 600–1024 | Navigation rail (start edge) | Collapsible sidebar | 8 columns, 24 margin |
| expanded | > 1024 | Sidebar + list–detail split view | Sidebar + list–detail split view | 12 columns, 32 margin |

Widgets adapt to their **container**, not the screen, so the same widget works in a narrow split pane.

### 2.5 Iconography

Single outline icon set (e.g. Lucide on web, its RN port on mobile). Directional icons (back, chevrons, arrows in lists) mirror in RTL; ▲▼ trend icons and chart axes do **not** mirror.

## 3. Global states every screen must design

| State | Design |
|---|---|
| Loading (first load) | Skeletons shaped like the real content, no spinners on full pages |
| Refreshing | Subtle inline indicator, content stays visible |
| Empty | Illustration or icon, one-line explanation, one primary action |
| Error (section) | Inline card: message + Retry; rest of the page keeps working |
| Error (page) | Full-page message + Retry + link Home |
| Offline / socket disconnected | `ConnectionStatus` banner: "Reconnecting…" then "Prices may be delayed" with last-updated time |
| Stale price | Price text in `text.muted` + clock icon when older than ~30 s |
| Market closed (cosmetic) | Small "Simulated market · 24/7" label in header so reviewers understand prices always move |
| Signed out vs signed in | Guest banner on watchlist: "Sign in to sync your watchlist" |
| Feature flag off | Hidden entirely, never a disabled shell |
| Unknown CMS widget | Skipped silently in production; dashed placeholder in CMS preview |

## 4. Shared component and widget catalogue (`@sarwa/ui`)

Each item exists on **web** (shadcn/Tailwind) and **native** (React Native with token style objects, not NativeWind: ADR 0012) with the same props. Design each with its variants and states in light/dark, LTR/RTL.

### 4.1 Primitives [T1]

| Component | Variants / states |
|---|---|
| Text | All type scale styles, colour tokens, truncate 1/2 lines |
| Button | primary, secondary, ghost, destructive · sm/md/lg · default, pressed/hover, focus, disabled, loading |
| IconButton | same as Button, plus toggle on/off |
| Card | flat, raised, interactive (hover/press) |
| Badge | neutral, success, danger, info, outline |
| Input / SearchInput | default, focus, filled, error, disabled, with clear button |
| Switch | on/off/disabled |
| SegmentedControl / Tabs | 2–6 segments, selected, focus, disabled; scrollable on compact |
| Skeleton | line, circle, block, chart |
| Toast | success, error, info; with action |
| Sheet (mobile) / Dialog (web) | title, body, actions; bottom sheet on compact, centered dialog on expanded |
| Avatar | image, initials, signed-out placeholder |
| Banner | info, warning, danger, success; dismissible |
| EmptyState / ErrorState | icon, title, body, action |
| ListItem | leading, title, subtitle, trailing; pressed; selected (for split view) |

### 4.2 Trading widgets [T1 unless noted]

| Widget | Purpose | States / variants |
|---|---|---|
| **PriceText** | Live price with tick flash | up flash, down flash, unchanged, stale, loading; sizes `display`, `lg`, `md` |
| **ChangeBadge** | Abs + % change with ▲▼ | up, down, flat; pill and plain |
| **StockRow** | Symbol, name, logo/initials, sparkline, price, change, star | default, pressed, selected (split view), loading skeleton, stale |
| **Sparkline** | Mini 1D line | up/down colouring, no-data |
| **PriceChart** | Line/area chart with range tabs and scrubbing | loading per range, error per range, empty, scrubbing (crosshair + tooltip with price/time), live tail on 1D |
| **RangeSelector** | 1D 1W 1M 1Y 5Y | selected, disabled while loading |
| **WatchlistStar** | Toggle favourite | off, on, pressed, animating, signed-out (still works locally) |
| **StockHeader** | Logo, name, symbol, big PriceText, ChangeBadge, star | compact and expanded layout |
| **KeyStats** | Open, high, low, prev close, day range bar, volume | 2-col compact, 3–4-col expanded |
| **ConnectionStatus** | Socket state | connected (hidden), reconnecting, offline, stale |
| **LanguageSwitcher** | EN / العربية | current, switching (mobile needs reload notice) |
| **ThemeSwitcher** | Light / Dark / System | — |
| **GoogleSignInButton** | Google brand-compliant button | default, loading, error |
| **AccountMenu** | Avatar + name + sign out | signed in, signed out |
| **MarketSummaryCard** | Index-like summary (simulated) | up/down, loading |
| **StockCarousel** [T2] | Horizontal list of stock cards (CMS) | scroll on compact; grid 2/3 cols on medium/expanded |
| **MarketMovers** [T2] | Top gainers / losers tabs (CMS) | tabs, loading, empty |
| **WatchlistSummary** [T2] | First N watchlist items (CMS) | empty with CTA, signed-out |
| **HeroBanner** [T2] | Image, title, body, CTA (CMS) | with/without image, LTR/RTL |
| **PromoCard** [T2] | Smaller promo with CTA (CMS) | variants by tone |
| **RichText** [T2] | Paragraphs, bold, links (CMS) | — |
| **SectionHeader** [T2] | Title + optional "See all" action (CMS) | — |
| **Divider / Spacer** [T2] | Layout helpers (CMS) | sizes |
| **PriceAlertForm** [T3] | Set above/below price alert | valid, invalid, saving, saved |

## 5. Navigation map (route registry, shared by mobile and web)

| Route | Screen | Notes |
|---|---|---|
| `/` (`home`) | Home / Discover | CMS-driven [T2]; T1 fallback is a code-built Home |
| `/markets` | Stock list | Live prices, search, sort |
| `/markets/:symbol` | Stock detail | In split view on expanded |
| `/watchlist` | Watchlist | Local for guests, synced when signed in |
| `/settings` | Settings | Language, theme, account, about |
| `/page/:slug` [T2] | Any CMS page | New pages without release |
| `/alerts` [T3] | Price alerts | Behind `price-alerts` flag |

Same paths are web URLs and mobile deep links (`minitrade://markets/AAPL`; not `sarwa://`, which would brand the app as Sarwa's). CMS actions can target any of these.

## 6. Cross-cutting behaviour

- **i18n**: every string from translation keys; Arabic flips layout; numbers via `Intl`.
- **Accessibility**: screen-reader labels like "Apple, 189.20 US dollars, up 1.2 percent"; live ticks are **not** announced; star toggle announces "Added to watchlist".
- **Analytics (PostHog)**: `screen_viewed`, `stock_viewed`, `range_changed`, `watchlist_toggled`, `signed_in`, `language_changed`, `cms_action_triggered`. No personal data.
- **Feature flags**: `chart-scrubbing`, `arabic-language`, `cms-home`, `cms-live-reload`, `price-alerts`. Each has a safe default.
