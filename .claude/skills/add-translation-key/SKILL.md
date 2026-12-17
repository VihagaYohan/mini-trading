---
name: add-translation-key
description: Add, change, rename or remove a user-facing text in English and Arabic (packages/core/src/i18n/locales). Use whenever a screen or component needs text that has no translation key yet, or when `pnpm i18n:check` fails.
---

# Add a translation key

1. **Reuse first.** Search `packages/core/src/i18n/locales/en` for the text. Reuse a key only when the meaning is the same: "Open" the price and "Open" the button are two keys, because Arabic uses different words.
2. **Name it** `namespace.area.name` after where it appears, not what it says (`markets.search.placeholder`). The namespace is the file name. Letters and digits only, no `_`. A new namespace is a new file in `en/` and `ar/`, added to both `index.ts` files.
3. **Write both languages** in `locales/en/<namespace>.ts` and `locales/ar/<namespace>.ts`:
   - Take the wording from the design (`read-design`) or `docs/features/*` when it is there.
   - Arabic: match the terms already used (watchlist is المفضلة), Western digits, Arabic punctuation (، ؟). Say in your report which Arabic you drafted yourself, so a native reader can check it.
   - Never build a sentence from pieces. Use one text with `{{placeholders}}`, the same ones in both languages.
4. **Counts are plurals.** Add every form: English `_one`, `_other`; Arabic `_zero`, `_one`, `_two`, `_few`, `_many`, `_other`. `{{count}}` is required in `_few`, `_many` and `_other`.
5. **Use it:** `t('markets.search.empty', { query })`; for plurals the key without its form, `t('watchlist.synced', { count })`. Format prices and numbers first with the helpers from `@mini/core/i18n` (`formatPrice`, `formatPercentChange`, …) and pass the result.
6. **Renaming or removing** a key drops its CMS text in older releases. Prefer changing the text and keeping the key. If you must, update every use: TypeScript finds them.
7. **Check:** `pnpm i18n:check && pnpm typecheck`. Look at the screen in Arabic if it exists.
