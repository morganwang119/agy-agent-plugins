---
name: codex
version: 0.1.0
description: Use OpenAI Codex from Antigravity for setup, read-only code review, adversarial review, delegated tasks, and background job management.
---

# Codex for agy

Use this as the main Codex entry point. Interpret the user's first word as a subcommand:

- `setup`: check the local Codex CLI and login.
- `review`: run a native read-only Codex review.
- `adversarial-review`: review with the user's focus text.
- `rescue`: investigate, fix, or continue a delegated coding task.
- `status`, `result`, `cancel`: inspect background jobs.

Resolve the bridge script from the directory of this `SKILL.md`, two levels up, at `scripts/codex-bridge.mjs`. If needed, also check `.agents/plugins/codex-for-agy/scripts/codex-bridge.mjs` and `~/.gemini/config/plugins/codex-for-agy/scripts/codex-bridge.mjs`.

Run one `node "$BRIDGE" <subcommand> ...` command. Preserve the user's raw task and review focus text. Add `--cwd "$PWD"` so Codex operates on the current agy workspace.

For review or rescue, use `--wait` when the user says wait/foreground, and `--background` when the user says background. If unspecified, choose foreground for a small bounded request and ask before a long background run.

Return command stdout verbatim. Do not perform the task yourself after Codex fails.
