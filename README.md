# AGY Agent Plugins

Two Antigravity plugins that delegate reviews and coding tasks to the CLIs already installed on your machine:

- [`codex-for-agy`](plugins/codex-for-agy) uses the local `codex` CLI.
- [`claude-for-agy`](plugins/claude-for-agy) uses the local `claude` CLI.

The plugins keep Antigravity as the coordinator, preserve each CLI's normal model configuration, and label returned output with the agent and job ID.

## Requirements

- Antigravity CLI (`agy`)
- Node.js 18.18 or newer
- Codex CLI authenticated with `codex login` and/or Claude Code CLI authenticated with `claude auth login`

## Install

Install either plugin directly from its GitHub subdirectory:

```bash
agy plugin install https://github.com/morganwang119/agy-agent-plugins/tree/main/plugins/codex-for-agy
agy plugin install https://github.com/morganwang119/agy-agent-plugins/tree/main/plugins/claude-for-agy
```

Or clone the repository and install a local directory:

```bash
git clone https://github.com/morganwang119/agy-agent-plugins.git
agy plugin install ./agy-agent-plugins/plugins/codex-for-agy
agy plugin install ./agy-agent-plugins/plugins/claude-for-agy
```

## Usage

```text
/codex setup
/codex-review --wait
/codex-rescue --wait "fix the failing test"
/codex-result <job-id>

/claude setup
/claude-review --wait
/claude-rescue --wait "fix the failing test"
/claude-result <job-id>
```

Use `--background` for long tasks, then `/codex-status <job-id>` or `/claude-status <job-id>` and `/codex-result <job-id>` or `/claude-result <job-id>`.

## Defaults and security

- No model is hardcoded. The installed CLI configuration chooses the model unless `--model <id>` is supplied.
- Reviews stay read-only.
- Rescue runs with the CLI's normal approval and sandbox controls.

For a trusted local environment only, bypass controls can be enabled explicitly:

```bash
export CODEX_FOR_AGY_BYPASS_PERMISSIONS=1
export CLAUDE_FOR_AGY_BYPASS_PERMISSIONS=1
```

Do not enable bypass mode in an untrusted repository.

## Validate

```bash
npm --prefix plugins/codex-for-agy test
npm --prefix plugins/claude-for-agy test
agy plugin validate --strict plugins/codex-for-agy
agy plugin validate --strict plugins/claude-for-agy
```

## License

MIT. See [LICENSE](LICENSE).
