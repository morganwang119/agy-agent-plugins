---
name: claude-rescue
version: 0.1.0
description: Delegate an investigation, bug fix, implementation, or follow-up coding task to the local Claude Code CLI from Antigravity.
---

# Claude Code rescue

Resolve `scripts/claude-bridge.mjs` from the parent plugin directory. Run:

```bash
node "$BRIDGE" rescue --cwd "$PWD" [--wait|--background] [--read-only] [--resume|--fresh] [--model <id>] [--effort <level>] "<task text>"
```

Rules:

- Preserve the user's task text; only remove routing flags.
- Default to a write-capable workspace run. Add `--read-only` only when the user explicitly asks for diagnosis, research, or no edits.
- Use `--resume` for explicit follow-ups such as continue/keep going; use `--fresh` for a new thread.
- Do not add a model or effort unless the user asks. Pass the requested Claude alias or full model name through unchanged.
- Foreground is the default for bounded work; recommend background for substantial multi-step work.
- Return stdout verbatim. For a background launch, tell the user its job ID and the matching status/result commands.
