---
name: claude-cancel
version: 0.1.0
description: Cancel a running background Claude Code job started by the claude-for-agy plugin.
---

# Claude Code cancel

Resolve the plugin's `scripts/claude-bridge.mjs` and run:

```bash
node "$BRIDGE" cancel --cwd "$PWD" [job-id]
```

Without a job ID, cancel the latest job. Return stdout verbatim and do not start replacement work unless the user asks.
