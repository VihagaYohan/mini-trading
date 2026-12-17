# ADR 0011: one sign-in client in core that trusts only the server

- Status: accepted
- Date: 2026-12-17

## Context

The mobile app, the trading site and later the CMS keep the same kind of session: a short access token in memory and a refresh token that changes with each use (ADR 0008, ADR 0010). The hard cases are the same everywhere: several requests that get a 401 together, signing out offline, two tabs, storage that fails, and device clocks that are wrong.

## Decision

`@mini/core/auth` holds the whole session logic once. The apps inject the network, one storage slot and a timer. The client runs one change at a time and follows three rules:

- **Only a 401 says that a token is too old.** The expiry time in the response is not compared with the device clock.
- **Only an answer from the server changes who is signed in.** Without one, the state stays as it was. Signing out is the exception: it works at once, and a marker in storage makes sure the server hears about it later.
- **A request never continues as another account.**

## Alternatives considered

- **A client in each app:** less injection, but three copies of the part that is hardest to get right.
- **Refreshing shortly before the token expires:** saves one failed request every 15 minutes. With a clock that is wrong it refreshes on every request or never, as the first version of this client showed.
- **Auth.js, Clerk or Firebase Auth:** much less code, but they bring their own sessions and user records, and none covers Expo, Vite and our API in the same way.
- **A lock between browser tabs (Web Locks):** not needed, because the API accepts a token for 30 more seconds after it was replaced.

## Consequences

- One request in about 15 minutes fails with a 401 and is sent again, so `authorized` is only for requests that are safe to repeat. A 401 comes before any change, so this holds for our API.
- A request that takes longer than 10 s is cancelled. An answer that the browser is already processing can still set the cookie, so a sign-in that looked failed can appear after the next `restore()`.
- Tabs learn about each other only through the server. A tab notices a sign-out or another account at its next refresh, so apps call `restore()` when they return to the foreground.
- The web app needs a small storage adapter too, for the sign-out marker. It never contains a token.
