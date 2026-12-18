# Phase 4 PR 6: adaptive mobile shell

## Goal and tier

Give the Expo app one navigation composition that adapts at the three contract size classes: a
bottom tab bar on compact phones, a labelled rail on medium tablets, and a full sidebar on
expanded tablets. Add the `add-screen` workflow so later screen PRs preserve the route, UI and test
boundaries. This is T1 for compact and expanded; the medium rail is the planned T2 surface.

## Scope

- Add the native window-size provider and keep the existing Expo Router tab routes as the source of
  navigation state.
- Render `TabBar`, `Sidebar(rail)` or `Sidebar(full)` from `@sarwa/ui` without duplicating their
  styling in the app.
- Keep the selected route in the router URL while the window changes size; do not introduce a
  second navigation state or a screen-specific data dependency.
- Translate navigation labels and the current placeholder route copy in English and Arabic.
- Add pure core tests for the compact/medium/expanded decisions.
- Add `.claude/skills/add-screen/SKILL.md` for the next screen PRs.

## Out of scope

Markets, detail, watchlist and Settings feature states; data fetching; authentication; split-pane
content composition; native device validation; and changes to the shared navigation components.
The existing `SplitView` remains the composition primitive for PRs 7 and 8.

## Architecture and files

- `packages/core/src/shell.ts`: framework-free mapping from `SizeClass` to navigation surface.
- `apps/mobile/src/providers/window-size.tsx`: the injected `Dimensions` window-size port.
- `apps/mobile/src/shell/AdaptiveShell.tsx`: app composition using router pathname and UI primitives.
- `apps/mobile/src/shell/navigation.ts`: route keys, translated items and route selection mapping.
- `apps/mobile/src/app/(tabs)/_layout.tsx`: hides the native bottom-tab bar and delegates layout to
  `AdaptiveShell`.
- `.claude/skills/add-screen/SKILL.md`: repeatable screen implementation contract.

## Tests and checks

Core unit tests cover all three width boundaries and navigation surfaces. Mobile typecheck and lint
cover the provider, router composition and translated labels; `check:ui-rules` and dependency
cruiser protect the app boundary.

## Branch and commits

`codex/phase4-pr6-adaptive-shell`; use conventional commits for the core shell contract, mobile
composition, and workflow documentation.
