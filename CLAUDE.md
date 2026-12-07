# Working on MicroVTT with Claude Code

[CONTRIBUTING.md](CONTRIBUTING.md) applies in full; this file adds what an agent needs on top.

## Independent review

A feature, a breaking change, security-sensitive code (file parsing, STYLE handling, the Content
Security Policy, workflows, release scripts) or a large refactor is reviewed by an independent
agent before its pull request merges. Spawn a fresh agent that hasn't seen the work. Give it the
diff against `main`, the goal in a few lines, and these rules, and ask it to be read-only and to
back each finding with a failing scenario, marked reproduced or read only. Check each finding
yourself before acting on it. Fix it, or answer it in the pull request with the reason it stays.
Fill in the template's **Independent review** section. If the fixes are themselves large, review
again. Run it before asking for the merge, not after.

## Checks

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm build:single` from the root.
- End-to-end, in `apps/web`: `PW_CHROMIUM_PATH=<chromium> CI= pnpm e2e --project=chromium`.
  CI also runs Firefox and WebKit.

## Rules

- Never commit `tests/private-fixtures/`, caption files or media that aren't ours, or style
  guides supplied for reference.
- Open a pull request only when asked. Commit as the repository's owner with their noreply
  address, and keep model names out of commits, pull requests and code.
- Releases follow CONTRIBUTING.md, "Releasing". Tags and the Release workflow are run by the
  owner.
