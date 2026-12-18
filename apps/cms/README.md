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

The first slice includes page list/create, section outline, draft save, publish, live preview, and
version rollback. Translations, route references, and richer schema-generated inspectors build on
the same contracts in subsequent CMS increments.
