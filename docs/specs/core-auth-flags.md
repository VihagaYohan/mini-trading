# Phase 3.1 shared auth and flags

- Extract market HTTP decoding while preserving public errors and cancellation.
- Exchange Google ID tokens, restore and rotate sessions, and log out through injected POST.
  Validate both directions with contracts. Keep access tokens in memory, use cookies on web
  and injected secure storage on native. Serialize mutations and share concurrent refreshes.
- Retry a protected operation once on 401. Prevent retries across logout or account changes.
- Provide a reactive FeatureFlags port and useFlag with offline defaults. Keep Arabic available
  and disable experimental features until enabled.
- Test platform isolation, rotation, rejection, logout races, retry limits and flag fallbacks.
  Verify through repository CI. Document adapters without SDK, UI or deployment changes.
