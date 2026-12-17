# Shared client integration

Create one `createAuthClient` from `@mini/core/auth` per application session. Inject a POST
adapter resolving paths against the trusted API origin. JSON encode the body, set Content-Type
to application/json, forward the credentials argument and return status and text even on errors.
Use a bounded timeout. Never log tokens or replay a rotating refresh automatically.

- Web uses credentials include and an allowlisted browser origin. Only the API manages the
  HttpOnly cookie. Native uses omit and a RefreshStorage adapter backed by SecureStore.
- Call refresh on launch. A 401 means guest. Retry transient failures explicitly. Pass the
  platform Google SDK ID token to signIn. Read current() for the in-memory session.
- For replayable protected operations call authorized with a callback that sets the Bearer
  header and returns a raw response. It retries one 401. Handle the final status in the caller.
  Scope query caches to the account and cancel old operations when changing accounts.
- Await logout before navigation. It invalidates local access immediately. Surface failures
  and retry revocation where possible. A failed web logout may leave a cookie on reload.
  Native clears local credentials even if the server cannot be reached.

Provide a stable FeatureFlagsContext.Provider value from `@mini/core/flags`. Map PostHog
boolean decisions to read and change notifications to subscribe with unsubscribe cleanup.
Return undefined until ready. Call useFlag(key) in React. Offline and server snapshots keep
arabic-language on and default chart-scrubbing, cms-home, cms-live-reload, price-alerts and
unknown keys off. Flags control presentation only. The API enforces authorization.
