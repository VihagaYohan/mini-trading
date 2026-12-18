# First run of the UI agents (Phase 3.5)

On 2026-12-18 each new agent ran once on the whole of `packages/ui/src` as it was on `main` (`dc8826b`), and the new browser test ran on every story. This page keeps what they found and what happened to it.

| Check                    | Findings                                                    | Fixed on this branch | Left |
| ------------------------ | ----------------------------------------------------------- | -------------------- | ---- |
| `design-system-guardian` | 2 major, 11 minor, 2 nits                                   | 6                    | 9    |
| `a11y-rtl-auditor`       | 3 major, 3 minor, 2 nits, 3 questions about Arabic words    | 5                    | 6    |
| `test-writer`            | tests for 5 untested behaviours; 1 bug                      | the bug              | 0    |
| Browser test (axe)       | 1 rule on 1 story, in all 4 combinations, out of 384 checks | 1, with an exception | 0    |

## Fixed

| From                   | Finding                                                                                                                                   | Fix                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| test-writer            | A price that becomes `NaN` flashes red, and so does the next real price, also when it went up.                                            | `useFlash` treats a price that is not a number as unknown. Its tests pass.  |
| browser test           | A stock row's sentence ("Apple Inc., $189.20, up 1.20%") does not contain the symbol that it shows, so voice control cannot find the row. | The sentences in `core` start with the symbol. Exception noted in the test. |
| a11y-rtl-auditor       | Closing a toast with its buttons sends the keyboard focus to the top of the page.                                                         | The toast's region takes the focus first.                                   |
| a11y-rtl-auditor       | A segmented control disabled while it works (language switching) drops the focus of the option just chosen.                               | `aria-disabled` instead of `disabled`; presses are ignored.                 |
| a11y-rtl-auditor       | VoiceOver reads "العربية" with an English voice on native.                                                                                | `accessibilityLanguage` from the option's `lang`.                           |
| a11y-rtl-auditor       | The sign-out icon points the wrong way in Arabic.                                                                                         | It turns around like `back` and `forward`.                                  |
| a11y-rtl-auditor       | The example for `StockHeader`'s `changeLabel` makes screen readers say "today" twice.                                                     | The comment asks for the sentence without the period.                       |
| design-system-guardian | Company name in the stock header at 36 instead of 28 (`titleMd`).                                                                         | `titleMd`.                                                                  |
| design-system-guardian | `ChangeBadge` one step smaller than the design in rows and the header.                                                                    | `label` regular and `bodyMd` semibold.                                      |
| design-system-guardian | `KeyStats` labels at 12 instead of 13, and no gap of 4.                                                                                   | `label`, gap 4.                                                             |
| design-system-guardian | The big price is bold; the design has semibold.                                                                                           | `display` is semibold.                                                      |
| design-system-guardian | Stock rows: gap 12 instead of 8, symbol semibold instead of bold, star 8 from the end instead of 12.                                      | As the design, for `size="lg"` only.                                        |
| design-system-guardian | `ui-rules-ignore-line` without a reason in `Switch`.                                                                                      | Reason added.                                                               |

## Left, with a decision needed

- **Control outlines are too faint (a11y, major).** `border.strong` is the only edge of an input and of a switch that is off: about 2.1:1 on the surface in light, 2.6:1 on raised surfaces in dark, under the 3:1 of WCAG 1.4.11. The fix is a darker token in the design and then `pnpm tokens:sync`, so the owner of the design decides. Contrast tests for these pairs should come with it.
- **Muted text on a hovered or pressed row (a11y, minor):** about 4.2:1. A lighter hover colour or `text.secondary` for subtitles; also a token decision.
- **Arabic words (a11y, questions for a native reader):** تجريبي reads as "trial" more than "simulated" (maybe محاكاة, as in the disclaimer); الرابحون / الخاسرون describe people (maybe الأسهم الرابحة / الأسهم الخاسرة); الأعلى / الأدنى lose "day" (maybe أعلى سعر اليوم / أدنى سعر اليوم).

## Left for later

- **Focus after a banner is dismissed (a11y, minor).** The app removes the banner, so the fix is in the screens of Phase 4, or a focusable region as in `PriceChart`.
- **Input colours (design):** the search field of the design has `bg.canvas` and a `text.secondary` placeholder; `Input` has `bg.surface` and `text.muted`. It may be a search variant rather than a change of every input.
- **`StockRowSkeleton`** is 20 from the edge where rows are 12, and its bars differ from the design's loading row.
- **Card shadow** is about 7 % where the spec says 5 %.
- **Google button label** is a plain text with weight 500, not `Text`; Google's rules decide its look, but `Text` would give the Arabic font and line height.
- **Bare numbers** that should be named: heights 48, 56 and 80 on native, the sheet's 462 and 85 %, opacities 0.5, 0.8 and 0.9, the chart's dot sizes, and the vertical padding of `Button`, which differs between web and native when a label wraps.

## What it says about the agents

- The design and accessibility agents found different things, with no overlap: one looks at the design, the other at people.
- The browser test found the one problem the agents did not, and the agents found many that axe cannot see: focus, voices, mirroring, sizes against the design.
- `test-writer` wrote 20 tests, and one of them found a real bug. It marked it as an expected failure and did not change the code, as its instructions say.
