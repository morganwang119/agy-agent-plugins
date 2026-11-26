---
name: claude-status
version: 0.1.0
description: Show the status of background Claude Code jobs started by the claude-for-agy plugin.
---

# Claude Code status

Resolve the plugin's `scripts/claude-bridge.mjs` and run:

```bash
node "$BRIDGE" status --cwd "$PWD" [job-id] [--all]
```

Without a job ID, show the latest job. Add `--all` to list every job. Return stdout verbatim.
