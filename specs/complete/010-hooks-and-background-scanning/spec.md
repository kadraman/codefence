---
title: "Hooks and Background Scanning"
id: 10
slug: "hooks-and-background-scanning"
status: complete
authors: ["@kadraman"]
created: "2026-12-25"
updated: "2026-12-26"
issue: _none_
area: hooks
---

## Summary

Git pre-commit and IDE background scanning flows. Cache findings under `.codefence/cache/code/` with debounce behavior.

## Problem Statement

Hooks must block bad commits and warm caches during development without requiring manual scan invocation.

## Commands

| Command | Role |
|---------|------|
| `codefence pre-commit` | Run `scan --staged`; exit non-zero blocks commit |
| `codefence background-scan` | Accept file path via flag, stdin JSON, or env; debounce; spawn worker |
| `codefence scan-worker` | Perform scan and write code cache |
| `codefence install-hooks` | Install Git hook + IDE hooks.json (Cursor, Kiro) |

## Install Artifacts

| Path | Purpose |
|------|---------|
| `.git/hooks/pre-commit` | Node hook → `codefence pre-commit` |
| `.git/hooks/codefence-run-hook.cjs` | Shared resolver (copied with pre-commit) |
| `.cursor/hooks.json` | `afterFileEdit` → background-scan (create if missing) |
| `.kiro/hooks.json` | Same (create if missing) |

## Debounce Behavior

1. First save of a file: scan immediately.
2. Further saves within debounce window (default **2s**): reset timer; one follow-up after edits stop.
3. Do not re-queue the same target immediately after a scan just ran.
4. Persist debounce state in `.codefence/debounce.json`.

## Cache

1. Worker writes per-file findings to `.codefence/cache/code/`.
2. Pre-commit reports cache hit rate; full staged scan still runs.

## Bypass

```bash
git commit --no-verify              # Skip pre-commit hook
CODEFENCE_HOOK_FAIL_OPEN=1         # Allow commit on hook error
CODEFENCE_HOOK_DEBUG=1             # Debug output
```

## Implementation

- **Hook source:** `src/hooks/`
- **Hook scripts:** `hooks/`
- **Install logic:** `src/hooks/installHooks.ts`

## Testing

- `tests/hooks.test.ts`

## References

- `docs/HOOKS.md`, `src/hooks/*`, `hooks/**`
