---
name: read-design
description: Inspect the UI design (OpenPencil export in design/) to find frames, read their layout, text, colours, fonts and spacing, or list design tokens. Use before building or changing any screen, component or token.
---

# Read the design

The design lives in `design/design.op.fig` (Figma-format export from OpenPencil). It is decoded by `tools/design`.

1. **Refresh the extract** (only if `design/out/` is missing or the .fig changed):
   `pnpm design:extract` → writes `design/out/frames.md`, `design/out/tokens.json`, `design/out/nodes.json` (large, git-ignored).
2. **Find frames:** read `design/out/frames.md`. Names follow `<Screen> · <width> · <Theme>[ · AR]`, e.g. `Markets · 390 · Light`, `Web · Detail · 1440 · Dark`, `CMS · Pages · 1440`. Component frames are on "Page 1".
3. **Inspect a frame:**
   `node .claude/skills/read-design/inspect.mjs "Markets · 390 · Light" [--depth 4]`
   Prints the layer tree with type, size, auto-layout (direction, gap, padding), fills (hex + matching token name), font family/size/weight and text content.
4. **Tokens:** `design/out/tokens.json` has every variable with Light and Dark values. Map fills back to token names; if a colour in a frame has no token, flag it instead of hard-coding it. Font sizes off the scale (11, 13, 15, 23, 32, 40, …) are known: use the variant from the table in `docs/specs/ui-setup.md`.
5. Report what you found as a short spec (structure, states, tokens) before writing code. The design is the visual reference; AGENTS.md rules win on conflicts.
