---
name: sync-tokens
description: Regenerate @sarwa/tokens (CSS variables, Tailwind preset, React Native theme) after the OpenPencil design or its variables change, or when `pnpm tokens:check` fails in CI. Use for any change to colours, spacing, radii, font sizes, durations or font families.
---

# Sync design tokens

The design file is the only place token values change. Never edit `packages/tokens/generated/*` or `design/out/tokens.json` by hand.

1. **Get the new design.** Values are changed in OpenPencil by a person and saved to `design/design.op.fig`. If asked to change a value yourself, ask first: the design belongs to the user.
2. **Regenerate:** `pnpm tokens:sync`.
3. **Read the diff:** `git diff design/out/tokens.json packages/tokens/generated`. No diff means the design values did not change; a re-saved `.fig` changes its bytes but not its content, so do not commit it.
4. **If the build stops:**
   - _"has no token category"_: the design has a new variable group. Add it to `packages/tokens/src/design-tokens.mjs`, give it units in `formats.mjs`, and add a test.
   - _"Fonts without a role"_: add the family to `packages/tokens/src/fonts.mjs`, or tell the user if it looks like a mistake in the design.
   - _"needs a string/number in Dark"_: the variable has no value in that theme. Report it; do not invent one.
5. **Renamed or removed variables** break their users. Search `apps` and `packages` for the old CSS variable, Tailwind class and theme key, and update them in the same PR.
6. **Test:** `pnpm --filter @sarwa/tokens test`. A contrast failure is a design problem: report the pair and its ratio, and do not lower the threshold.
7. **Cross-check (optional):** with the OpenPencil app open, compare a few values with `list_variables` from the `open-pencil` MCP server. If they differ, the design has unsaved changes.
8. Commit `design/design.op.fig`, `design/out/*` and `packages/tokens/generated/*` together: `feat(tokens): …`, listing what changed visually.

If values changed, also run `pnpm changeset` for `@sarwa/ui` (patch): the published package contains the tokens.
