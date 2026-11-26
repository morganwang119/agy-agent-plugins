# Codex for Antigravity

Delegate read-only reviews and coding tasks from Antigravity to the locally installed OpenAI Codex CLI. The plugin is dependency-free and stores background job records in the current workspace.

## Requirements

- Antigravity CLI (`agy`)
- Node.js 18.18+
- Codex CLI authenticated with `codex login`

## Install

```bash
agy plugin install https://github.com/morganwang119/agy-agent-plugins/tree/main/plugins/codex-for-agy
```

## Commands

- `/codex setup`
- `/codex-review [--wait|--background] [--base <ref>] [--model <id>]`
- `/codex-adversarial-review [--wait|--background] [--base <ref>] [--model <id>] <focus>`
- `/codex-rescue [--wait|--background] [--read-only] [--resume|--fresh] [--model <id>] [--effort <level>] <task>`
- `/codex-status [job-id] [--all]`
- `/codex-result [job-id]`
- `/codex-cancel [job-id]`

No model is hardcoded. When `--model` is omitted, Codex uses its own configured default. Foreground output is labeled with the Codex job ID; `--json` returns a structured result.

Reviews use Codex's native read-only review command. Rescue uses `--approve-for-me` for write-capable tasks and `--sandbox read-only` for fresh read-only tasks.

For a trusted local environment only, set `CODEX_FOR_AGY_BYPASS_PERMISSIONS=1` to add `--dangerously-bypass-approvals-and-sandbox`. Do not enable this in an untrusted repository.

## Development

```bash
npm test
agy plugin validate --strict .
```

Background state is stored under `.codex-for-agy/jobs/` in the current workspace.
