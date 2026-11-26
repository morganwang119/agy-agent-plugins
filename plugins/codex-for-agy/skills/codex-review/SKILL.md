---
name: codex-review
version: 0.1.0
description: Run the OpenAI Codex native read-only review against uncommitted work or a selected base branch from Antigravity.
---

# Codex review

Resolve `scripts/codex-bridge.mjs` from the parent plugin directory, or from `.agents/plugins/codex-for-agy/` / `~/.gemini/config/plugins/codex-for-agy/`.

Run:

```bash
node "$BRIDGE" review --cwd "$PWD" [--wait|--background] [--base <ref>]
```

- `--base <ref>` reviews the branch delta against that ref; otherwise review staged, unstaged, and untracked work.
- Preserve the user's explicit wait/background choice. If omitted, run foreground for a small change; ask before starting a large background review.
- This command is read-only. Never fix or apply findings.
- Return stdout verbatim without commentary or a summary.
