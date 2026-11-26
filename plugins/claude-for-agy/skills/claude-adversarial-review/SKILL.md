---
name: claude-adversarial-review
version: 0.1.0
description: Ask Claude Code to challenge a code change with a specific review focus, without making edits.
---

# Claude Code adversarial review

Resolve `scripts/claude-bridge.mjs` from the parent plugin directory. Run:

```bash
node "$BRIDGE" adversarial-review --cwd "$PWD" [--wait|--background] [--base <ref>] "<user focus text>"
```

Require focus text. Pass it unchanged as one positional prompt after the options. The review is read-only; do not apply fixes. Return stdout verbatim.
