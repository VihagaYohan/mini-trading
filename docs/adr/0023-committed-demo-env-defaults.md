# ADR 0023: Committed demo-only env defaults so a fresh clone runs with no setup

- Status: accepted
- Date: 2026-12-20

## Context

Reviewers of this take-home should be able to clone the repo, run `pnpm install` and `pnpm dev`, and
see the apps working. Until now that needed hand-made `.env` files in several apps (API URLs for the
CMS and mobile, the local admin sign-in, the database URL, the demo account). Every manual step is a
chance for a reviewer to give up or to see a broken screen.

## Decision

Commit demo-only defaults, and only those:

- `apps/api/.env.development`: the local Docker Postgres URL and password, the one-click local CMS
  admin (`admin@example.com`), and the public reviewer account (`demo@example.com`, ADR 0022). The
  API's `dev` and `db:*` scripts load it first, then the untracked `.env`, which wins.
- `apps/cms/.env.development` and `apps/web/.env.development`: turn on the local admin sign-in and
  show the demo account. Vite reads them only in development, never in a build.
- Code defaults for local URLs in development: the web app already had them; the CMS and mobile now
  too (mobile uses `10.0.2.2` on the Android emulator).
- `compose.yaml` defaults the local Postgres password, and `pnpm db:up` starts it, migrates and
  seeds the CMS pages.

These values are not secrets: they only work on localhost against a local container, and the demo
password is public on purpose. Real values (the Neon `DATABASE_URL`, the CMS admin password on
Render) stay in Render's environment and never in git (except the review-only CMS login, see the
amendment below). Production commands (`start`, builds, EAS)
never read `.env.development`.

This is a deliberate trade-off for the take-home. In a real production app I would not commit env
files: every environment, local included, would get its values from a secret manager (for example
Doppler, 1Password, AWS Secrets Manager or GCP Secret Manager), developers would keep untracked
`.env` files, and only a `.env.example` with empty values would be in git.

## Alternatives considered

- Only `.env.example` files and README steps: the usual practice, but every reviewer repeats the
  same setup by hand.
- Defaults inside the config schemas: the API's config would then accept a database URL and an admin
  login it never asked for, also in production.
- A setup script that copies the examples: one more step, and the copies drift from the examples.

## Consequences

A fresh clone runs with no setup: prices, charts and the CMS without Docker; sign-in, watchlist sync
and CMS editing after `pnpm db:up`. Overrides go in the untracked `apps/api/.env`, or
`.env.development.local` for the Vite apps (Vite ranks `.env.development` above `.env`). Review must
keep secrets out of these files; the `.gitignore` exception names only `.env.development`.

## Amendment (2026-12-20): the live CMS login is in the README for the review

The owner decided that reviewers should open the live links and sign in without asking anyone, the CMS
included. So the README lists the live CMS admin login. The password is a throwaway demo value set as
`LOCAL_AUTH_PASSWORD` in Render, not the generated one, and it is still never in the env files or
config. It stays in git history, so after the review the password is changed in Render, which makes
the published one useless. Until then anyone with the README can edit and publish CMS pages, which
reach the open apps (ADR 0018); after rotating, re-run the seed or re-publish the demo pages if
they were changed. The Neon `DATABASE_URL` stays private.
