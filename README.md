# Mini Trade: Sarwa take-home

Full-stack mini trading platform for the Sarwa Frontend Engineer take-home.

> Work in progress. Scope frozen on 17 Dec 2026. Run instructions will be added as the apps land.

## Docs

- [Project plan](docs/PROJECT_PLAN.md): scope, architecture, decisions, schedule, cut list
- Feature specs (input for the UI design in OpenPencil):
  - [Shared foundations: design tokens, global states, widget catalogue, routes](docs/features/00-shared-foundations.md)
  - [Mobile app (Expo React Native)](docs/features/01-mobile-app.md)
  - [Web trading app (React)](docs/features/02-web-trading-app.md)
  - [CMS app (React)](docs/features/03-cms-app.md)

## Planned layout

```
apps/      api (Node), mobile (Expo), web (React), cms (React)
packages/  contracts, core, ui (@sarwa/ui), tokens (@sarwa/tokens), config
design/    OpenPencil .op files
docs/      plan, features, adr, ai-workflow
```
