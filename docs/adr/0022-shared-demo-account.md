# ADR 0022: A shared demo account for reviewers of the trading apps

- Status: accepted
- Date: 2026-12-20

## Context

Google sign-in was dropped (ADR 0021), so reviewers of the trading web app could only browse as
guests and never see the watchlist sync through the API. The CMS already has a password-protected
local admin sign-in, but sharing that password would hand reviewers the CMS too.

## Decision

The API offers a second, separate account for the trading apps: `POST /auth/demo` with email and
password, configured by `DEMO_AUTH_EMAIL`, `DEMO_AUTH_PASSWORD` and `DEMO_AUTH_NAME`. Its password is
public on purpose (README, the web app's sign-in dialog through `VITE_DEMO_*`, the mobile sign-in
screen through `EXPO_PUBLIC_DEMO_*`), so:

- the account is an ordinary user. Config refuses a demo email that is in `CMS_ADMIN_EMAILS` or is
  the local admin, and CMS routes keep checking that allowlist;
- the sign-in shares the local sign-in's limit of ten wrong attempts a minute, and compares email
  and password in constant time;
- web requests need a trusted `Origin`, like the other sign-ins. Native is accepted too: the mobile app
  signs in with `platform: native` and keeps the refresh token in SecureStore.

On the web app the session uses the existing core auth client (refresh token in the httpOnly cookie).
A browser that never signed in stays a guest without calling the API, and a session that cannot be
restored reads as a guest, so the local watchlist keeps working when the API sleeps. Signing in
merges the guest stars into the account. The mobile app (20 Dec) does the same with the same
guest-first wrapper, now in `@mini/core/auth` (`createGuestFirstAuth`), and restores the session
when it comes back to the foreground.

## Alternatives considered

- Share the CMS admin password: reviewers could edit and publish the live app.
- One sign-up form: needs password storage, reset and abuse handling, far past the take-home scope.
- Several demo accounts: reviewers share one list anyway; one account keeps the setup to three
  variables.

## Consequences

Everyone using the demo account sees and changes the same watchlist, and the dialog says so. The
account can be turned off by removing `DEMO_AUTH_*`; the web app then shows only guest mode.
