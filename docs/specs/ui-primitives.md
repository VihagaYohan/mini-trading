# Spec: basic components of `@sarwa/ui`

- **Goal:** the building blocks that every screen needs, on web and native, so that the trading widgets (3.4) and the apps only compose.
- **Tier:** T1. **Branch:** `feat/ui-primitives`. **Plan:** Phase 3.3 in `docs/EXECUTION_PLAN.md`, catalogue in `docs/features/00-shared-foundations.md` section 4.1.

## Components

| Component          | Variants and states                                                                      | Source in the design                             |
| ------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `Button`           | primary, secondary, ghost, destructive; sm, md, lg; icon, disabled, loading              | `Button`                                         |
| `IconButton`       | the same variants; toggle                                                                | headers of the screens                           |
| `Card`             | flat, raised; the whole card can be pressed                                              | `Settings · 390`, `Market feedback`              |
| `Badge`            | neutral, success, warning, danger, info, outline                                         | CMS lists                                        |
| `Skeleton`         | line, circle, block                                                                      | `StockRow`, State=Loading                        |
| `Input`            | text, search, email, number; hint, error, disabled, clear button                         | `SearchInput`, `CMS · Field`                     |
| `SegmentedControl` | 2 to 6 options, disabled; scrolls when there is no room                                  | `RangeSelector`, `Period`                        |
| `List`, `ListItem` | leading, title, subtitle, meta, action; pressed, selected                                | `StockRow`, `Settings · 390`                     |
| `Dialog`           | bottom sheet below 600 px, centred from 600 px                                           | `Account sheets`, `Access and drafts`            |
| `Toast`            | success, info, error; one action                                                         | `Mobile feedback · Sync and permissions`         |
| `Banner`           | info, success, warning, danger; action, dismiss                                          | `Market feedback`, `Markets · 390 · DarkOffline` |
| `EmptyState`       | icon, title, body, actions; as a card or for a page. `ErrorState` is the same for errors | `Market feedback`, `Markets · 390 · LightEmpty`  |

Two helpers come with them: **`Icon`**, a fixed list of Lucide icons with one name per icon on both platforms, and **`Stack`**, a row or column with gaps from the tokens. With these, `Banner`, `EmptyState` and `ErrorState` need only one file for both platforms.

**Out of scope:** `Switch` and `Avatar`. They are in the catalogue but not in the plan for 3.3. Settings needs `Switch`, so it should come with 3.4.

## Rules for all of them

- **No text inside.** Labels come in as props, translated. Where a control shows no text (`IconButton`, close, clear), its label is required by the type.
- **Touch targets** are at least 44 × 44, also when the control looks smaller.
- **Links are links.** With `href`, the web renders `<a>`, so open in a new tab works; a normal click calls `onPress`, so the app's router can take it. Native uses `onPress` only.
- **No control inside a control.** `ListItem` has `meta` inside the pressable part and `action` next to it.
- **Loading** keeps the width and the focus of a button. Presses do nothing meanwhile.
- **Motion** stops when the device asks for reduced motion.

## Where the design has no variable

| Design                                    | We use                                                                                   |
| ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| Selected segment: lime in both themes     | `brand.primary` with `brand.onPrimary`: lime in dark as designed, forest green in light  |
| Selected row: the mint of `price.flashUp` | the same variable                                                                        |
| Soft badge and banner colours             | the status colour at 10 %, with the text in the same status colour (tested for contrast) |
| One shadow: 0 6 20 at 5 %                 | the same shadow, made from `bg.overlay`                                                  |
| Radius 10, 14, 20                         | nearest token: `md`, `full`, `lg`                                                        |
| Input text 14                             | 16, because Safari on iPhone zooms into smaller inputs                                   |

## Decisions

- **Dialog uses the browser's `<dialog>`**, not Radix. It brings the focus trap, Escape and the top layer, and it stays inside its `ThemeProvider`, which solves the open point of ADR 0012 for previews in the CMS.
- **Actions of a dialog have one order**, the main one first, on a phone and on a wide screen. The CMS frames show "Cancel" first; with one order, the Tab key follows what people see.
- **A toast goes away after 5 seconds**, but not when it is an error or has an action. One toast at a time. It lies below an open dialog.
- **Text that is cut off** takes the direction of its content, so English on an Arabic page loses its end and not its beginning.
- **SegmentedControl is a group of radio buttons**, so arrow keys work without code of ours.
- **Lucide is built into the package**, only the icons on the list. Native needs `react-native-svg`, which the price chart needs anyway.

## Tests

- Web and native per component: roles, names, states, presses, and that disabled or loading controls do not react.
- Every story in both themes and languages, now also through axe. Colour contrast of the tints is computed from the tokens.
- By hand: every story in Storybook, in Arabic too, and the dialog with the keyboard in a real browser.
- Not yet: native on a device. That comes with `apps/mobile` in Phase 4.

## Commits

1. `docs(ui)`: this spec. 2. `Icon`, `Stack`, `Button`, `IconButton`. 3. `Card`, `Badge`, `Skeleton`, `List`. 4. `Input`, `SegmentedControl`. 5. `Dialog`, `Toast`. 6. `Banner`, `EmptyState`, `ErrorState`. 7. docs and log.
