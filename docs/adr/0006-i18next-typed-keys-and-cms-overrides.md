# ADR 0006: i18next with typed keys and CMS overrides

- Status: accepted
- Date: 2026-12-17

## Context

The mobile and web apps need the same texts in English and Arabic. Arabic has six plural forms and runs right to left around prices and tickers that do not. The CMS must be able to change any text in a running app, and a missing or broken translation must not reach users, whether it comes from a developer or from the CMS.

## Decision

`@mini/core/i18n` wraps i18next, which both apps use through `react-i18next`.

- **Texts live in TypeScript files**, one per language and namespace. Keys are flat (`markets.search.placeholder`), the same string in code, in the CMS and in the bundle. i18next's types read the English file, so an unknown key or a missing placeholder does not compile.
- **`pnpm i18n:check`** compares both languages in CI with the schema the CMS publishes with (`translationSchema`), so both follow the same rules.
- **CMS bundles go over the built-in texts.** The built-in ones always ship with the app and work offline. Each CMS text is checked on its own; a bad one falls back without affecting the rest.
- **Prices and percentages are formatted the same in both languages.** Other numbers use `Intl` with Western digits. Values placed in Arabic sentences are wrapped in Unicode isolates.
- **Device languages and storage are injected**, so core stays free of platform code (ADR 0003).

## Alternatives considered

- **JSON files (as first planned):** easier for outside translators, but TypeScript reads JSON values as `string`, so placeholders could not be checked at compile time. Translators will use the CMS.
- **FormatJS / ICU messages:** stronger syntax for nested plurals and genders. We have no such texts, and CMS editors would have to write ICU syntax.
- **Lingui:** small and typed, but it compiles messages at build time, which works against replacing them at runtime.
- **CMS as the only source of texts:** nothing to keep in sync, but the first start without a connection would have no text at all.

## Consequences

- A changed default text does not show where the CMS overrides the key. That is intended: the CMS wins until a release drops the key.
- Adding a language means new files, a new entry in `LOCALES` and plural forms in `@mini/contracts`. Both languages ship in the app, about 15 KB together before compression.
- React Native's engine may lack `Intl.PluralRules`. i18next then picks wrong plurals silently, so `createI18n` reports it. The mobile app must verify this on a device and load a polyfill if needed, and check `formatCompactNumber` there too: older engines may ignore the compact notation.
- Texts in Arabic contain invisible isolate characters around values. Tests that compare such texts must expect them.
