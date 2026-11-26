# Security

These plugins invoke local CLI agents with access to the current workspace. Review a task before delegating it, and do not run either plugin in an untrusted repository.

The environment variables below disable the corresponding CLI's sandbox or permission controls. They are off by default and should only be enabled in a fully trusted local environment:

- `CODEX_FOR_AGY_BYPASS_PERMISSIONS=1`
- `CLAUDE_FOR_AGY_BYPASS_PERMISSIONS=1`

Report security issues privately through the repository owner's GitHub profile: <https://github.com/morganwang119>.
