# Spec: trading widgets of `@sarwa/ui`

- **Goal:** everything that shows a stock, a price or the market, ready for the Markets, Stock detail, Watchlist and Settings screens on web and native.
- **Tier:** T1. **Branch:** `feat/ui-trading-widgets`. **Plan:** Phase 3.4 in `docs/EXECUTION_PLAN.md`, catalogue in `docs/features/00-shared-foundations.md` section 4.2.

## Components

| Component            | What it shows                                               | States                                                | Source in the design                                  |
| -------------------- | ----------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------- |
| `PriceText`          | a price that flashes when it changes; `md`, `lg`, `display` | flash up and down, stale, loading                     | `StockRow`, `Stock detail`                            |
| `ChangeBadge`        | arrow and change; plain or as a pill                        | up, down, flat                                        | `StockRow`, `Stock detail`                            |
| `Sparkline`          | line of the last 24 hours                                   | up, down, flat, no data                               | `StockRow`                                            |
| `PriceChart`         | line and area, with a crosshair                             | loading, error, empty, scrubbing, live                | `Intraday chart`, `Chart · Range states`, `Live data` |
| `RangeSelector`      | 1D to 5Y                                                    | selected, disabled                                    | `RangeSelector`                                       |
| `WatchlistStar`      | saved or not                                                | off, on, pressed, disabled                            | `WatchlistStar`                                       |
| `StockRow`           | logo, symbol, name, sparkline, price, change, star          | default, pressed, selected, stale; `StockRowSkeleton` | `StockRow`                                            |
| `StockHeader`        | the top of the stock page                                   | stale, loading                                        | `Stock detail`                                        |
| `KeyStats`           | label and value pairs, bar of the day range                 | loading                                               | `Stock detail`                                        |
| `ConnectionStatus`   | that prices are late or the device is offline               | connected (nothing), reconnecting, offline, stale     | `Markets · 390 · DarkOffline`, `Live data`            |
| `LanguageSwitcher`   | English and Arabic, each in its own language                | selected, switching                                   | `Settings`                                            |
| `GoogleSignInButton` | Google's own button                                         | default, loading, disabled                            | `Search and account`                                  |
| `Switch` (primitive) | on or off                                                   | disabled                                              | `Switch`                                              |
| `Avatar` (primitive) | image, initials or a person icon                            | image fails to load                                   | `StockRow`, `Account and preview`                     |

**Not here:** `ThemeSwitcher` is a `SegmentedControl` in the settings screen. `AccountMenu` and `MarketSummaryCard` come with the screens that need them. The T2 widgets for the CMS come in Phase 5.

## Rules for widgets

- **No data access.** `ui` does not import `core`: no store, queries or socket. The app selects the quote and passes props.
- **Texts arrive ready.** The formatters and translations are in `core`, so a widget gets `"$189.20"` and not only `189.2`. It gets the number too where it needs one: to know which way a price moved, or to draw. Nothing is rounded or signed twice.
- **Types are our own, and checked against the contracts.** The published package cannot depend on the private `@mini/contracts`, so the props are written here. A test fails when a `Stock` or a `Candle` no longer fits them.
- **Prices, symbols and charts are left to right** in Arabic too. The layout around them turns around.
- **Colour is never alone:** a change has an arrow and a sign.
- **Screen readers hear a sentence** from the app ("Apple, $189.20, up 1.20%"), and live prices are never announced by themselves.
- **One price may change four times a second.** A flash is two short renders of one `Text`, and rows are safe to wrap in `memo`.

## Decisions

- **Own SVG charts, no chart library:** ADR 0013.
- **The chart is a slider for the keyboard and for screen readers.** Arrow keys (or a swipe in VoiceOver) go from point to point and read price and time. A summary is its name. What it reads does not follow the live price, or every tick would be spoken.
- **`RangeSelector` stays usable while a range loads.** The catalogue says disabled, but then the focus is lost and a wrong press cannot be corrected.
- **The flash is a background colour that appears at once and fades.** It is no movement, so it stays with reduced motion; only the fading stops.
- **Colours of the Google button are Google's**, from its branding guidelines, in one file that is marked for the colour check.
- **The star uses `star.active` for fill and border.** The lighter fill in the design has no variable.

- **A narrow row drops its sparkline**, not its symbol. The design has 390 for the whole row; in a card on a small phone there is less. The drawing hides when it does not fit next to 64 px of text.
- **A selected row has half of the selected colour**, because the falling red on the full colour has a contrast of only 3.96.

- **A flash is 120 ms, then it fades** on the web. The API sends prices every 500 ms, and a longer one would never end for a busy stock.

## Tests

- Web and native for each widget: texts, roles, names, presses, states.
- The geometry of the charts by itself: scale, flat line, one point, nearest point.
- Every story in both themes and languages with axe. The chart by hand in a browser: mouse, touch, keys, Arabic.

## Commits

1. `docs(ui)`: this spec and ADR 0013. 2. `chore(ai)`: skill `create-widget`. 3. `Switch`, `Avatar`. 4. `PriceText`, `ChangeBadge`, `WatchlistStar`. 5. `Sparkline`, `PriceChart`, `RangeSelector`. 6. `StockRow`, `StockHeader`, `KeyStats`. 7. `ConnectionStatus`, `LanguageSwitcher`, `GoogleSignInButton`. 8. docs and log.
