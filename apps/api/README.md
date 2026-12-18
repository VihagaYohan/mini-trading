# Account routes

The simulator works with no database. To enable accounts, set DATABASE_URL,
run `pnpm --filter @mini/api db:migrate` and `pnpm --filter @mini/api db:seed`,
then set GOOGLE_CLIENT_IDS to the comma-separated OAuth client IDs accepted as
Google ID token audiences. No client secret is required. Set CORS_ORIGINS to
exact trusted web origins in deployment. Use HTTPS and credentialed browser
requests. Prefer same-site hosting to avoid third-party cookie blocking.

To populate the local CMS with published demo pages without overwriting existing pages, run
`pnpm --filter @mini/api db:seed-cms` after migrations. The seed adds Home, Stock Detail, and an
Investing Basics page; it is idempotent and skips any slug that already exists.

Use the [auth contracts](../../packages/contracts/src/auth.ts) for JSON bodies.

- POST /auth/google exchanges an ID token and platform for a session.
- POST /auth/refresh returns a new pair. The old refresh token works for 30 more seconds, for other tabs and retries.
- POST /auth/logout uses the refresh request and returns 204. Clear local credentials.

Access lasts 15 minutes. Refresh lasts 30 days from issue or rotation, and at most 90 days
from sign-in. Web
requests require Origin and use a Secure HttpOnly cookie. Native clients
send the refresh token from secure storage in JSON.

Send `Authorization: Bearer <accessToken>` for [watchlist operations](../../docs/specs/api-watchlist.md).
After sign-in, POST guest items to /watchlist/merge. Signing out leaves stars intact.

See the [deployment runbook](../../docs/api-deployment.md) for local image checks and the manual release process.

## CMS pages

Set `CMS_ADMIN_EMAILS` to the comma-separated, lower-case email allowlist used by the CMS. CMS
routes require a valid bearer access token issued by the API and an email in that allowlist.

- GET `/pages/:slug` returns the latest published page and is available to trading clients.
- GET `/cms/pages` lists page summaries.
- POST `/cms/pages` creates a draft page.
- GET `/cms/pages/:slug` returns draft, published content, and version history.
- PUT `/cms/pages/:slug/draft` saves a draft.
- POST `/cms/pages/:slug/publish` publishes the current draft as the next immutable version.
- GET `/cms/pages/:slug/versions` lists versions newest first.
- POST `/cms/pages/:slug/rollback` publishes a selected historical version as a new version.

All page bodies use the shared schemas in [page.ts](../../packages/contracts/src/page.ts). The API
validates the complete widget/action shape before storing drafts, so web, mobile, and the CMS use
the same contract.
