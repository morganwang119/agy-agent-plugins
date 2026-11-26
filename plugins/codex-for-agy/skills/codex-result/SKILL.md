---
name: codex-result
version: 0.1.0
description: Retrieve the saved output of a background OpenAI Codex review or delegated task.
---

# Codex result

Resolve the plugin's `scripts/codex-bridge.mjs` and run:

```bash
node "$BRIDGE" result --cwd "$PWD" [job-id]
```

Without a job ID, fetch the latest job result. Return stdout verbatim; do not summarize or repair Codex output.
