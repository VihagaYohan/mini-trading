# Local database commands

The API can run the market simulator without a database. Use the following commands when you
need the local Postgres database for account routes, CMS pages, or database-backed integration
tests.

From the repository root, create the local API environment file once:

```bash
cp apps/api/.env.example apps/api/.env
```

In `apps/api/.env`, set a local Postgres password and use the same password in `DATABASE_URL`:

```dotenv
POSTGRES_PASSWORD=mini-local-password
DATABASE_URL=postgres://mini:mini-local-password@127.0.0.1:5432/mini
```

Start Postgres with Docker Desktop running:

```bash
docker compose --env-file apps/api/.env up -d postgres
```

Apply migrations and seed the database:

```bash
pnpm --filter @mini/api db:migrate
pnpm --filter @mini/api db:seed
```

To add the demo CMS pages, run:

```bash
pnpm --filter @mini/api db:seed-cms
```

The CMS seed is idempotent and skips slugs that already exist. It creates the Home, Stock Detail,
and Investing Basics pages. The local `.env` file is ignored by Git and must not be committed.

## Development-only local CMS login

Google OAuth is the normal CMS authentication path. To inspect the seeded pages before a Google
client ID is available, enable the guarded local admin login in `apps/api/.env`. A deployment also sets `LOCAL_AUTH_PASSWORD`, which the CMS then asks for ([deploy guide](../../docs/deploy-render.md)):

```dotenv
NODE_ENV=development
LOCAL_AUTH_ENABLED=true
LOCAL_AUTH_EMAIL=you@example.com
LOCAL_AUTH_NAME=Local CMS Admin
CMS_ADMIN_EMAILS=you@example.com
```

Enable the matching CMS UI flag in `apps/cms/.env.local`:

```dotenv
VITE_API_URL=http://localhost:4000
VITE_LOCAL_AUTH_ENABLED=true
VITE_GOOGLE_CLIENT_ID=
```

Restart both the API and CMS, then choose **Continue as local admin**. This mode uses the same
database-backed session, refresh, logout, and CMS authorization flow. With
`NODE_ENV=production` it is rejected unless `LOCAL_AUTH_PASSWORD` is set (16 characters or more),
as on the demo deployment ([deploy guide](../../docs/deploy-render.md)).

# Account routes

The simulator works with no database. To enable accounts, set DATABASE_URL,
run `pnpm --filter @mini/api db:migrate` and `pnpm --filter @mini/api db:seed`,
then set GOOGLE_CLIENT_IDS to the comma-separated OAuth client IDs accepted as
Google ID token audiences. No client secret is required. Set CORS_ORIGINS to
exact trusted web origins in deployment. Use HTTPS and credentialed browser
requests. Prefer same-site hosting to avoid third-party cookie blocking.

To populate the local CMS with published demo pages without overwriting existing pages, run
`pnpm --filter @mini/api db:seed-cms` after migrations. The seed adds Home, Stock Detail,
Investing Basics, Market Outlook, and About Us; it is idempotent and skips any slug that
already exists, preserving its draft, release history, and editor attribution.

Use the [auth contracts](../../packages/contracts/src/auth.ts) for JSON bodies.

- POST /auth/google exchanges an ID token and platform for a session.
- POST /auth/local creates a development-only web session when local authentication is enabled.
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

- GET `/pages/:slug` returns the latest published page and is available to trading clients. It sends
  `ETag: "v<version>"` and answers a matching `If-None-Match` with an empty 304.
- Publishing or rolling back a page sends `layout.updated { slug, version }` to every open `/ws`
  socket, so open apps fetch the page again (ADR 0018).
- GET `/cms/pages` lists page summaries.
- POST `/cms/pages` creates a draft page.
- GET `/cms/pages/:slug` returns draft, published content, and version history.
- PUT `/cms/pages/:slug/draft` saves a draft.
- POST `/cms/pages/:slug/publish` publishes the current draft as the next immutable version.
- GET `/cms/pages/:slug/versions` lists versions newest first.
- POST `/cms/pages/:slug/rollback` publishes a selected historical version as a new version.
- GET `/cms/pages/:slug/preview?source=draft|published` returns the selected preview payload.
- GET `/cms/widgets` returns the shared widget registry used by the editor.
- GET `/cms/translations` returns the page-localized strings and placeholder status.
- GET `/cms/navigation` returns system routes and published custom pages.
- GET `/cms/activity` returns recent draft, publish, and rollback activity.
- GET `/cms/settings` returns read-only environment, admin, domain, and service configuration.

Configure optional Settings destinations in `apps/api/.env` using `CMS_POSTHOG_URL` (dashboard),
`CMS_WEB_PREVIEW_URL` (web build), and `CMS_MOBILE_PREVIEW_URL` (mobile build). Use shareable
HTTP(S) links without credentials or secret tokens; production requires HTTPS. Links that are
not supplied appear as unconfigured in Content Studio.

All page bodies use the shared schemas in [page.ts](../../packages/contracts/src/page.ts). The API
validates the complete widget/action shape before storing drafts, so web, mobile, and the CMS use
the same contract. CMS metadata routes are admin-protected and never change the public published
page response.
