---
name: codex-setup
version: 0.1.0
description: Check whether the OpenAI Codex CLI is installed and authenticated for use from Antigravity.
---

# Codex setup

Resolve `scripts/codex-bridge.mjs` from the parent plugin directory and run:

```bash
node "$BRIDGE" setup --cwd "$PWD"
```

Return the command output verbatim. If Codex is missing, tell the user to install `@openai/codex`; if login is missing, instruct the user to run `codex login`.
