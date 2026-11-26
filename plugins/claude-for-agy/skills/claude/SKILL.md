---
name: claude
version: 0.1.0
description: Use Claude Code from Antigravity for setup, read-only code review, adversarial review, delegated tasks, and background job management.
---

# Claude Code for agy

Use this as the main Claude Code entry point. Interpret the user's first word as a subcommand:

- `setup`: check the local Claude Code CLI and login.
- `review`: run a read-only Claude Code review in plan mode.
- `adversarial-review`: review with the user's focus text.
- `rescue`: investigate, fix, or continue a delegated coding task.
- `status`, `result`, `cancel`: inspect background jobs.

Resolve the bridge script from the directory of this `SKILL.md`, two levels up, at `scripts/claude-bridge.mjs`. If needed, also check `.agents/plugins/claude-for-agy/scripts/claude-bridge.mjs` and `~/.gemini/config/plugins/claude-for-agy/scripts/claude-bridge.mjs`.

Run one `node "$BRIDGE" <subcommand> ...` command. Preserve the user's raw task and review focus text. Add `--cwd "$PWD"` so Claude Code operates on the current agy workspace.

For review or rescue, use `--wait` when the user says wait/foreground, and `--background` when the user says background. If unspecified, choose foreground for a small bounded request and ask before a long background run.

Return command stdout verbatim. Do not perform the task yourself after Claude Code fails.
