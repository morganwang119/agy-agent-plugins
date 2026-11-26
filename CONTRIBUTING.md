# Contributing

Keep changes small and dependency-free when possible.

Before opening a pull request:

```bash
npm --prefix plugins/codex-for-agy test
npm --prefix plugins/claude-for-agy test
agy plugin validate --strict plugins/codex-for-agy
agy plugin validate --strict plugins/claude-for-agy
```

Do not commit local job state, credentials, CLI settings, private model names, or personal paths.
