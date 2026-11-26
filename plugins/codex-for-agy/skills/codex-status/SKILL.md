---
name: codex-status
version: 0.1.0
description: Show the status of background OpenAI Codex jobs started by the codex-for-agy plugin.
---

# Codex status

Resolve the plugin's `scripts/codex-bridge.mjs` and run:

```bash
node "$BRIDGE" status --cwd "$PWD" [job-id] [--all]
```

Without a job ID, show the latest job. Add `--all` to list every job. Return stdout verbatim.
