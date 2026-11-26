---
name: claude-setup
version: 0.1.0
description: Check whether the Claude Code CLI is installed and authenticated for use from Antigravity.
---

# Claude Code setup

Resolve `scripts/claude-bridge.mjs` from the parent plugin directory and run:

```bash
node "$BRIDGE" setup --cwd "$PWD"
```

Return the command output verbatim. If Claude Code is missing, tell the user to install it using Anthropic's documented Claude Code installer; if login is missing, instruct the user to run `claude auth login`.
