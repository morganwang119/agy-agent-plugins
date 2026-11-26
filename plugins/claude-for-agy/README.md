# Claude Code for Antigravity

Delegate read-only reviews and coding tasks from Antigravity to the locally installed Claude Code CLI. The plugin is dependency-free and stores background job records in the current workspace.

## Requirements

- Antigravity CLI (`agy`)
- Node.js 18.18+
- Claude Code CLI authenticated with `claude auth login`

## Install

```bash
agy plugin install https://github.com/morganwang119/agy-agent-plugins/tree/main/plugins/claude-for-agy
```

## Commands

- `/claude setup`
- `/claude-review [--wait|--background] [--base <ref>] [--model <id>]`
- `/claude-adversarial-review [--wait|--background] [--base <ref>] [--model <id>] <focus>`
- `/claude-rescue [--wait|--background] [--read-only] [--resume|--fresh] [--model <id>] [--effort <level>] <task>`
- `/claude-status [job-id] [--all]`
- `/claude-result [job-id]`
- `/claude-cancel [job-id]`

No model is hardcoded. When `--model` is omitted, Claude Code uses its own configured default. Foreground output is labeled with the Claude job ID; `--json` returns a structured result.

Reviews run in plan mode with permission prompts disabled. Rescue uses `auto` mode for write-capable tasks and `plan` mode for read-only tasks.

For a trusted local environment only, set `CLAUDE_FOR_AGY_BYPASS_PERMISSIONS=1` to add `--dangerously-skip-permissions`. Do not enable this in an untrusted repository.

## Development

```bash
npm test
agy plugin validate --strict .
```

Background state is stored under `.claude-for-agy/jobs/` in the current workspace.
