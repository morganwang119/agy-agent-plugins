---
name: claude-result
version: 0.1.0
description: Retrieve the saved output of a background Claude Code review or delegated task.
---

# Claude Code result

Resolve the plugin's `scripts/claude-bridge.mjs` and run:

```bash
node "$BRIDGE" result --cwd "$PWD" [job-id]
```

Without a job ID, fetch the latest job result. Return stdout verbatim; do not summarize or repair Claude Code output.
