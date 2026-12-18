# Mini Trade mobile

The Expo SDK 58 mobile client for Mini Trade. Routes live under `src/app` and the root layout owns the shared provider stack; feature screens are added in later mobile PRs.

## Commands

Run from the repository root:

```bash
pnpm --filter @mini/mobile start
pnpm --filter @mini/mobile typecheck
pnpm --filter @mini/mobile lint
pnpm --filter @mini/mobile test
```

Copy `.env.example` to `.env` when connecting to a local API. Public Expo variables are validated at config load time and no credentials belong in the repository.

Native development builds are configured in `eas.json`. Use `pnpm --filter @mini/mobile android` for the Expo dev server, or an EAS development build when native modules such as PostHog and SecureStore are required.
