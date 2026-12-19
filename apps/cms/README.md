# Mini Trade CMS

The CMS is the authoring surface for server-driven pages consumed by the web and React Native
clients. It is deliberately a separate Vite application: all content writes go through the API and
the app validates drafts with the shared `@mini/contracts` page schemas.

## Local development

```sh
pnpm --filter @mini/cms dev
```

Set `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID` in `.env.local`. The API must be configured with
`DATABASE_URL`, `GOOGLE_CLIENT_IDS`, and `CMS_ADMIN_EMAILS`. Google Identity Services is loaded only
when a client ID is configured; no refresh token is exposed to browser JavaScript.

Before Google OAuth is available, local development can use the explicit local-admin button. Set
`VITE_LOCAL_AUTH_ENABLED=true` in the CMS `.env.local`, then set `LOCAL_AUTH_ENABLED=true`,
`LOCAL_AUTH_EMAIL`, `LOCAL_AUTH_NAME`, and the matching `CMS_ADMIN_EMAILS` in `apps/api/.env`.
The API local mode is development-only and must not be enabled in production.

The Content Studio currently includes:

- the Pages list and custom-page creation flow;
- a three-column editor with section outline, widget library, live preview, and draft/publish/rollback;
- schema-backed Content, Data, Actions, Layout, and Visibility inspector tabs;
- English/Arabic translation review with status filtering;
- shared navigation routes and custom-page links;
- read-only activity history with page, author and action filters;
- read-only environment settings;
- responsive loading, error, validation, empty and conflict states.

The editor uses the same `@mini/contracts` widget and page schemas consumed by both clients. The
metadata screens are read-only in this slice; page content mutations continue to use the existing
validated draft and immutable release workflow.

Activity shows up to 100 recent release records and current unpublished drafts. Older releases
identify rollbacks through their stored system-generated notes. New releases record the operation
explicitly. Apply the API migrations with `pnpm --filter @mini/api db:migrate` before starting the
updated backend against an existing local database.
