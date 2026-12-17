# Spec: shared sign-in, feature flags and size classes (`@mini/core`)

- **Goal:** the apps share one sign-in client, one way to read feature flags and one rule for phone, tablet and desktop layouts.
- **Tier:** T1. **Branch:** `feat/core-auth-flags-size`. **Plan:** rest of Phase 3.1 in `docs/EXECUTION_PLAN.md`.
- **Starts from** `feat/core-auth-flags`, which had a first version of sign-in and flags. Its review found five high findings, so this branch keeps its commits and changes the client. It replaces that branch.

## Scope

| Entry              | What                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------- |
| `@mini/core/auth`  | `createAuthClient`, `useSession`                                                      |
| `@mini/core/flags` | `FeatureFlags` port, `useFlag`, `isFlagOn`, `createPostHogFlags`, `createMemoryFlags` |
| `@mini/core/size`  | `sizeClassOf(width)`, `useSizeClass()`                                                |

**Out of scope:** the Google and PostHog SDKs, SecureStore and `localStorage` adapters, screens (apps, Phase 4); a watchlist client and the guest merge (with the watchlist screen); analytics events; CMS sign-in (Phase 5).

Core stays free of React Native and the DOM. Network, storage, timers and dimensions are injected.

## Sign-in

- The access token stays in memory. The refresh token is in an HttpOnly cookie on web, and in the injected storage on native.
- **State:** `unknown` (before the first answer), `guest`, `signed_in` with the user. Components follow it with `useSession`.
- `restore()` at launch and when the app returns to the foreground. No answer from the server is an error, not a guest.
- `signIn(idToken)` changes the state only after it worked. A failed attempt keeps the session that was there.
- `signOut()` takes effect on the device at once. If the server cannot be reached, a marker in storage survives a restart: the app stays signed out, and the next `restore()` or `signIn()` tells the server. If that `signIn()` cannot do it either, the old session ends when its refresh token expires.
- The last action of the person wins, also when an earlier one is still waiting or running.
- `authorized(send)` adds the access token to a request. After a 401 it refreshes and tries once more. A write never continues as another account: if the refresh belongs to someone else, it fails with `account_changed`.
- Only a 401 means that a token is too old. Device clocks are wrong too often to decide that locally.
- Refreshes are shared and all changes run one after another, each with a time limit. A refresh without an answer is sent once more: the API accepts the old token for 30 more seconds (ADR 0010).
- If storage fails, the session goes on in memory and the app is told.

## Feature flags

- Known flags and their defaults are in one typed table. Everything is off by default except `arabic-language`.
- `useFlag(key)` accepts only known flags. `isFlagOn(flags, key)` takes any text, for CMS sections, where an unknown flag is off.
- A flag that is not loaded, or a provider that throws, gives the default. Flags only change what people see: the API checks permissions itself.
- The PostHog adapter takes the client that the app created, so core does not depend on an SDK. The memory version is for tests and for running without PostHog.

## Size classes

`compact` below 600, `medium` up to 1024, `expanded` above, as in the feature docs and the page contract. `useSizeClass()` reads the window from a context and renders again only when the class changes. `sizeClassOf(width)` is for widgets, which follow their container.

## Tests

Refresh sharing and the single retry, failed and replaced sign-in, sign-out during a refresh or sign-in, offline sign-out across a restart, another account in a second tab, lost responses, time-outs, storage failures, a wrong device clock, flag defaults and changes, the exact size limits, and the hooks in a real React render.
