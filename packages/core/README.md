# `@mini/core`

Client logic shared by the mobile and web apps. Nothing here imports React Native or uses the DOM: each app passes in what its platform offers.

| Entry                  | What                                                     | The app provides                                                    |
| ---------------------- | -------------------------------------------------------- | ------------------------------------------------------------------- |
| `@mini/core/i18n`      | Texts, number formats, text direction                    | Device languages, storage                                           |
| `@mini/core/market`    | REST queries, live quotes, the Redux slice for them      | `get`, a WebSocket, timers                                          |
| `@mini/core/auth`      | `createAuthClient`, `useSession`                         | `post`, storage (SecureStore or `localStorage`), timers             |
| `@mini/core/watchlist` | Guest persistence, signed-in sync, merge and query hooks | `auth`, a storage port, an HTTP request adapter                     |
| `@mini/core/analytics` | Typed `Analytics` port and memory implementation         | PostHog adapter in the app                                          |
| `@mini/core/flags`     | `useFlag`, `isFlagOn`, `createPostHogFlags`              | A PostHog client in `FeatureFlagsContext`, or `createMemoryFlags()` |
| `@mini/core/page`      | `PageRenderer`, widget registry, data bindings, actions  | Widget views, data wrappers, navigator and URL opener               |
| `@mini/core/size`      | `useSizeClass`, `sizeClassOf`                            | The window width in `WindowSizeContext`                             |

## What an app has to do

- **Return to the foreground or back online:** call `wake()` on the quote stream and `restore()` on the auth client.
- **Launch:** `restore()`. If it fails, the server was not reached: show the app and try again later. It does not mean that the person is a guest.
- **Account requests:** `auth.authorized((token) => fetch(…))`. Only for requests that are safe to repeat: a 503 can also come after the change was made.
- **`post`:** send JSON, pass `credentials` on, and return the status and text for every answer. `cancel` aborts the request (`AbortController`). Never log the body: it contains tokens.
- **Another account** (`account_changed`, or another `user.id` in the state): drop cached account data.
- **Context values** must be stable: create them once, outside the component.
