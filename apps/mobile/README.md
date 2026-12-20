# Mini Trade mobile

The Expo SDK 58 mobile client for Mini Trade. Routes live under `src/app` and the root layout owns the shared provider stack; feature screens are added in later mobile PRs.

## Commands

Run from the repository root:

```bash
pnpm --filter @mini/mobile start
pnpm --filter @mini/mobile storybook
pnpm --filter @mini/mobile typecheck
pnpm --filter @mini/mobile lint
pnpm --filter @mini/mobile test
```

Copy `.env.example` to `.env` to point the app at another API. A `.env.local` overrides `.env`, and Metro prints the API it uses (`[config] API …`) when it starts. Public Expo variables are validated at config load time and no credentials belong in the repository.

Native development builds are configured in `eas.json`. Use `pnpm --filter @mini/mobile android` or `pnpm --filter @mini/mobile ios` to build and install a local development client. The Storybook route is available at `/storybook` when the Storybook command is running; use it to validate shared components on an iOS or Android simulator. An EAS development build is also supported when native modules such as PostHog and SecureStore are required.
