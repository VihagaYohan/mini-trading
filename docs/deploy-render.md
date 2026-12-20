# Deploy to Render with Neon Postgres

The demo deployment, all on free plans: the API's Docker image as a Render web service, the trading
web app and the CMS as Render static sites, Postgres on Neon, and the CMS admin sign-in protected by
a password ([ADR 0021](adr/0021-demo-hosting-on-render-and-neon.md)). One Blueprint,
[`render.yaml`](../render.yaml), creates the three services. The Cloud Run route is in
[api-deployment.md](api-deployment.md).

## 1. Database on Neon

1. Create a project at [neon.com](https://neon.com), Postgres 16 or later, region **AWS Europe
   Central 1 (Frankfurt)**, next to the Render service.
2. Open **Connect**, turn **Connection pooling** off and copy the connection string. It looks like
   `postgresql://USER:PASSWORD@ep-…eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require`.
3. Remove `&channel_binding=require`: Postgres.js would send it to the server as a setting and the
   connection fails. Keep `?sslmode=require`. Keep the string out of chat and Git.

## 2. Services on Render

1. Sign in at [render.com](https://render.com) with GitHub and give Render access to this repository.
2. **New → Blueprint**, pick the repository, branch `main`. Render reads `render.yaml` and lists
   `mini-trade-api`, `mini-trade-web` and `mini-trade-cms`. A service whose name is taken gets a
   suffix in its URL: use the URLs Render shows.
3. Fill in the values it asks for, with the URLs Render will give the three services:

   | Service        | Variable           | Value                                                                     |
   | -------------- | ------------------ | ------------------------------------------------------------------------- |
   | mini-trade-api | `DATABASE_URL`     | The Neon string from step 1                                               |
   | mini-trade-api | `LOCAL_AUTH_EMAIL` | The admin email shown in the CMS, lower case                              |
   | mini-trade-api | `CMS_ADMIN_EMAILS` | The same email                                                            |
   | mini-trade-api | `CORS_ORIGINS`     | `https://mini-trade-web.onrender.com,https://mini-trade-cms.onrender.com` |
   | mini-trade-web | `VITE_API_URL`     | `https://mini-trade-api.onrender.com`                                     |
   | mini-trade-web | `VITE_WS_URL`      | `wss://mini-trade-api.onrender.com/ws`                                    |
   | mini-trade-cms | `VITE_API_URL`     | `https://mini-trade-api.onrender.com`                                     |

   `LOCAL_AUTH_PASSWORD` is the CMS admin password. Render generates a random one when the
   Blueprint is created; read it under mini-trade-api → **Environment** (the sign-in allows ten
   wrong passwords a minute in all).

   **For the take-home review** the password is replaced by a simple throwaway value, edited by hand
   under mini-trade-api → **Environment**, and published in the README so reviewers can sign in to
   the CMS ([ADR 0023](adr/0023-committed-demo-env-defaults.md#amendment-2026-12-20-the-live-cms-login-is-in-the-readme-for-the-review)).
   **After the review, change it again** (Render's **Generate** button, then redeploy the API): the
   published value stays in git history and must stop working. If the Blueprint is ever re-created,
   Render generates a new random value, so set the README's value again while the review lasts.

   `render.yaml` also sets the shared demo account of the trading web and mobile apps, which is public on
   purpose: `DEMO_AUTH_EMAIL`, `DEMO_AUTH_PASSWORD` and `DEMO_AUTH_NAME` on mini-trade-api, and the
   same email and password as `VITE_DEMO_EMAIL` and `VITE_DEMO_PASSWORD` on mini-trade-web, which
   shows them on the sign-in dialog. The mobile preview build gets them from `apps/mobile/eas.json`.
   Never use an admin email for it: the API refuses to start.

   On a Blueprint created before these values were added, Render may not have them yet: check
   mini-trade-api and mini-trade-web → **Environment**. If `POST /auth/demo` answers "No route",
   the API is missing `DEMO_AUTH_*`; if the web Settings still says "Coming in the next mobile
   delivery", the web build is older than the demo sign-in. Add the values, then redeploy (the web
   with **Clear build cache & deploy**).

4. **Apply**. The API runs the migrations, adds the stock rows and the demo CMS pages if they are
   missing, then starts. The static sites build in a few minutes. Later pushes to `main` deploy all
   three by themselves.
5. If a URL differs from the table, correct the variable and redeploy that service. The static sites
   read their variables at build time, so they need **Manual Deploy → Clear build cache & deploy**.

## 3. Check it

With `API_URL` set to the API's URL:

```bash
curl -fsS "$API_URL/health"
pnpm --filter @mini/api exec tsx test/smoke.ts "$API_URL"
curl -fsS "$API_URL/pages/home" | head -c 200
```

The smoke test checks health, a stock, a socket snapshot and a live tick. The page request shows the
seeded Home page. Then open the CMS, sign in with the admin password, publish a change to Home, and
see the web app pick it up.

## 4. Mobile

Set `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WS_URL` and `EXPO_PUBLIC_CMS_HOME=true` in the EAS
environment, with the same values as the web app.

## Limits of the free plans

- Render sleeps the service after 15 minutes without requests or socket messages. The next request
  waits about a minute. The Starter plan keeps it awake.
- Prices come from the in-memory simulator, so they start again after each restart (same seed, same
  market).
- Neon's free plan has 1 GB of storage per project and suspends compute after 5 idle minutes; it
  resumes in under a second.
- The CMS and the API are different sites (`onrender.com` is a public suffix). Browsers that block third-party cookies, such as
  Safari, cannot refresh the session, so sign in again after 15 minutes there. One shared domain
  fixes this.
