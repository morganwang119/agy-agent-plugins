---
name: claude-review
version: 0.1.0
description: Run a read-only Claude Code review in plan mode against uncommitted work or a selected base branch from Antigravity.
---

# Claude Code review

Resolve `scripts/claude-bridge.mjs` from the parent plugin directory, or from `.agents/plugins/claude-for-agy/` / `~/.gemini/config/plugins/claude-for-agy/`.

Run:

```bash
node "$BRIDGE" review --cwd "$PWD" [--wait|--background] [--base <ref>]
```

- `--base <ref>` reviews the branch delta against that ref; otherwise review staged, unstaged, and untracked work.
- Preserve the user's explicit wait/background choice. If omitted, run foreground for a small change; ask before starting a large background review.
- This command is read-only. Never fix or apply findings.
- Return stdout verbatim without commentary or a summary.
