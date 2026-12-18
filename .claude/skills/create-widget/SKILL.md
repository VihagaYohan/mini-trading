---
name: create-widget
description: Create or extend a data-driven trading widget in @sarwa/ui (prices, stocks, charts, market or account state), such as StockRow or PriceChart. Use instead of create-component when the component shows data from the API or the socket.
---

# Create a trading widget

A widget is a component from `create-component` that shows data. Follow that skill for folders, stories, tests and the changeset, with `packages/ui/src/widgets/<Name>/`. This skill adds what data changes.

1. **Start from the contract.** Find the type in `packages/contracts/src` (`Stock`, `Quote`, `Candle`). Write the props in the widget with the same field names, and add the widget to `packages/ui/test/contracts.test.ts`, which checks that the contract type still fits. Import `@mini/contracts` only there: the published package cannot need it.
2. **No `core`, no fetching.** No store, query, socket, `t()` or formatter inside a widget (`pnpm deps:check` fails). The app passes:
   - formatted texts (`priceText="$189.20"`, from `core/i18n/format`), and the number too when the widget compares or draws it;
   - translated labels, and one sentence for screen readers (`stock.spoken.*`). If a text is missing in `core`, use the skill `add-translation-key`.
3. **Compose first.** Use `PriceText`, `ChangeBadge`, `ListItem`, `Banner`, `Skeleton` and `Stack`. When nothing platform-specific is left, write one `<Name>.tsx` for both platforms.
4. **Every data state:** loading (a skeleton of the same size, so nothing jumps), empty, error with retry, stale. An error in one widget must not take the page with it.
5. **Left to right:** prices, percentages, symbols and charts, in Arabic too. Use a numeric `Text` variant or `ltr`. On native, wrap drawn content in `direction: 'ltr'`, because React Native also swaps `left` and `right`.
6. **Up and down** have an arrow and a sign besides the colour.
7. **Live data:** prices change up to four times a second. No announcements, no layout changes, no timers that stay after the widget is gone. Test with fake timers.
8. **Stories:** one per data state, with fixed data. Add one that ticks if the widget reacts to changes.

Ask `a11y-rtl-auditor` to look at the live states in particular: announcements and values that follow the price.

Done when the checks of `create-component` and `pnpm deps:check` pass and you have looked at every state in Arabic and dark.
