# ADR 0012: one cross-platform UI package

- Status: accepted
- Date: 2026-12-17

## Context

The mobile app, the trading site and the CMS preview show the same components with the same content. Layouts come from the CMS by widget name, so a widget must exist with the same props on web and native. The web should still get real HTML (headings, focus, text selection), and native should get real native views.

## Decision

`@sarwa/ui` is one package. Each component has one props type and two implementations, `Name.web.tsx` and `Name.native.tsx`.

- tsup builds both. The `react-native` export condition, which Metro sets, selects the native build. Apps use the built package and need no special bundler settings.
- **Web:** Tailwind classes, compiled to `styles.css` together with the tokens. They have the prefix `ui:`, so they never clash with the Tailwind classes of an app.
- **Native:** plain style objects from the tokens theme, **not NativeWind**, which the plan had proposed.
- Components take no `className` or `style`. Text sizes are the 7 of the design; other sizes in the design snap to the nearest one (`docs/specs/ui-setup.md`).
- The published copy is named `@<repository owner>/sarwa-ui`, because GitHub Packages accepts only the owner's scope.

## Alternatives considered

- **React Native for Web everywhere:** one implementation, but the site would carry the React Native runtime, and we could not use Radix for dialogs and menus.
- **Two packages:** simpler builds, but nothing would keep the two APIs the same.
- **NativeWind on native:** the same class names on both sides. But it needs Tailwind 3 next to Tailwind 4, Babel and Metro settings in every app, and the theme passed in a second way (ADR 0004). Few classes would be shared, since layouts differ.
- **Apps import the source:** no build step, but each bundler, type-checker and test runner would need to know the `.web` and `.native` endings, and we would not test what we publish.

## Consequences

- Every component is written and tested twice: Vitest for web, Jest for native. The skill `create-component` keeps that routine.
- A change to the library is visible in an app after a build. `pnpm dev` rebuilds on save.
- Native tests check props and styles, not pixels. How text looks on a device is checked from Phase 4 on, when `apps/mobile` hosts the native Storybook. Check Arabic lines that start with a Latin name on Android first: it may choose the direction from the first letter.
- On the web, the outermost `ThemeProvider` also sets theme, language and direction on `<html>`, for the page around it and for other libraries. Our own `Dialog` is the browser's `<dialog>`, not Radix: it stays inside its provider, so a dialog in a CMS preview keeps the theme and direction of the preview (`docs/specs/ui-primitives.md`).
- Each app loads the fonts itself, under the family names in `@sarwa/tokens`.
