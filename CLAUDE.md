# CLAUDE.md

@AGENTS.md

## Claude Code specifics

- Skills live in `.claude/skills/`, subagents in `.claude/agents/`, commands in `.claude/commands/`. Prefer a skill over ad-hoc work when one fits; if you do the same kind of task twice, propose a new skill.
- Start non-trivial work with `/feature <idea>`: the `architect` agent writes a short spec, the human approves, then build.
- Before opening a PR, run the `code-reviewer` agent on the diff and fix or explain each finding.
- Hooks run Prettier on edited files and `check:ui-rules` on UI files; fix what they report instead of bypassing them.
- Keep context small: read `design/out/frames.md` and the relevant `docs/features/*` section, not the whole plan.
