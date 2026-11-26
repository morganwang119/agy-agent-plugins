---
name: codex-cancel
version: 0.1.0
description: Cancel a running background OpenAI Codex job started by the codex-for-agy plugin.
---

# Codex cancel

Resolve the plugin's `scripts/codex-bridge.mjs` and run:

```bash
node "$BRIDGE" cancel --cwd "$PWD" [job-id]
```

Without a job ID, cancel the latest job. Return stdout verbatim and do not start replacement work unless the user asks.
