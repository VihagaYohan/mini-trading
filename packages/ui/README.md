# @sarwa/ui

Components and trading widgets for Mini Trade, with one API for the web (`*.web.tsx`) and React Native (`*.native.tsx`). Rules and decisions: `docs/specs/ui-setup.md`, `docs/adr/0012-one-cross-platform-ui-package.md` and `docs/adr/0013-own-svg-charts.md`.

## Work on it

```bash
pnpm --filter @sarwa/ui storybook        # stories in the browser, with theme, language and width in the toolbar
pnpm --filter @sarwa/ui test             # Vitest (web, axe on every story) and Jest (native)
pnpm --filter @sarwa/ui storybook:build  # static Storybook in storybook-static/
pnpm --filter @sarwa/ui test:browser     # axe on every built story in Chromium, contrast included
```

`test:browser` needs the Storybook build and Chromium once: `pnpm --filter @sarwa/ui exec playwright install chromium`. New components come from the skills `create-component` and `create-widget`.

## Storybook on Vercel

`vercel.json` holds the build settings. Nothing is deployed yet. To publish it:

1. In Vercel, add a project from the GitHub repository and set **Root Directory** to `packages/ui`. Vercel then reads `vercel.json`: it installs the whole workspace, builds `@sarwa/tokens`, builds the Storybook and serves `storybook-static`.
2. Keep the Node.js version at 22, as in `.nvmrc`, and set the environment variable `ENABLE_EXPERIMENTAL_COREPACK=1`, so that Vercel uses the pnpm version of `packageManager` in the root `package.json`.
3. No other environment variables are needed: the stories use fixed data.

Every push to `main` then updates the Storybook, and each pull request gets its own preview link.
