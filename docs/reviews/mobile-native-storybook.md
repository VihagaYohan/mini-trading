# Mobile PR 5: native Storybook validation

## Scope

This change adds the native Storybook harness to the Expo Router app. It reuses the shared `packages/ui` CSF stories and provides toolbar globals for:

- light and dark themes;
- English (LTR) and Arabic (RTL);
- native actions, backgrounds and controls.

The route is `storybook`, and the generated `storybook.requires.ts` file is committed because the native entry imports it before Metro has generated a bundle.

## Validation

| Check                             | Result                                                                                    |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| `@mini/mobile` typecheck          | Passed under Node 22                                                                      |
| `@mini/mobile` lint               | Passed                                                                                    |
| Storybook-enabled Expo web export | Passed under Node 22                                                                      |
| UI rules                          | Passed (`351` files)                                                                      |
| Native iOS build                  | Completed and installed `com.vihagayohan.minitrade` on the booted iPhone 17 Pro simulator |

The native bundle and app installation were verified. Opening `minitrade://storybook` reached the iOS confirmation prompt, but this environment has no simulator input bridge available to confirm the prompt, so the Storybook screen itself was not visually asserted here. The local command to repeat the full check is:

```bash
STORYBOOK_ENABLED=true pnpm --filter @mini/mobile ios
```

Then open `/storybook` in the installed development client and check the light/dark, English/Arabic, RTL, long text, font scaling and price-direction states.
