# ADR 0010: session families with a short grace period

- Status: accepted
- Date: 2026-12-17

## Context

ADR 0008 replaced both tokens on every refresh and forgot the old ones. The review of the merged code found three problems. Tabs share one cookie, so two that refresh together signed each other out. A response lost on a bad connection did the same on mobile. And a copied refresh token stayed useful forever: whoever refreshed first kept the session, and the owner only saw a sign-in page.

## Decision

Every sign-in starts a **family**. A refresh adds a new pair to it and marks the old one as replaced. Both tokens of the old pair are kept, as digests, until they expire.

- **Within 30 seconds** a replaced refresh token still works and adds another pair. This covers other tabs and retries.
- **Later** it counts as copied. The whole family ends, for the thief and the owner.
- **A family ends after 90 days**, however often it is renewed. A single refresh token still lasts 30 days.
- **Logout ends the family.** Other devices are other families and stay signed in.

Changes to one account run one at a time, so a logout cannot miss a pair that a refresh is just adding.

## Alternatives considered

- **Locking in the browser only (Web Locks):** stops tabs from racing, but not lost responses, mobile clients or stolen tokens.
- **Returning the same new pair to a repeated request:** needs the tokens in readable form, or encrypted with a key to manage.
- **Refresh tokens that never change:** simplest and free of races. A stolen one works until it expires, and nothing reveals it.

## Consequences

- An access token now lives for its full 15 minutes after a refresh. Logout and reuse still end it at once.
- **A theft inside the grace period goes unnoticed.** If owner and thief use the same token within 30 seconds, each gets a valid pair of their own and never needs an old one again. Both end after 90 days or with a logout. Noticing this means telling a second tab from a thief, which the API cannot.
- A client that misses its answer and retries after 30 seconds must sign in again. That includes a 503 from a slow database, where the refresh may still have happened.
- An active session adds a row about every 15 minutes of use. Expired ones are deleted when the account refreshes. Accounts that never return still need a periodic cleanup.
- The migration ends all existing sessions. None exist outside development. It also adds required columns, so a server from before it cannot sign anyone in afterwards. That is acceptable only because nothing is deployed yet.
