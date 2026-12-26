---
title: "CLI and Commands"
id: 1
slug: "cli-and-commands"
status: complete
authors: ["@kadraman"]
created: "2026-12-25"
updated: "2026-12-26"
issue: _none_
area: cli
---

## Summary

The `codefence` CLI provides commands for scanning, hooks, AI assistant installation, and version reporting.

## Commands

| Command | Behavior | Source |
|---------|----------|--------|
| `scan` | Run guardrail aspects | `src/cli.ts`, `src/scan/parseOptions.ts` |
| `pre-commit` | Equivalent to `scan --staged` for Git hook | `src/hooks/preCommit.ts` |
| `background-scan` | Debounced IDE on-save queue | `src/hooks/backgroundScanner.ts` |
| `scan-worker` | Internal detached worker | `src/hooks/scanWorker.ts` |
| `install` | Merge AI guardrail files (`--dry-run`) | `src/install/assistantRules.ts` |
| `install-hooks` | Install Git + IDE hooks (`--dry-run`) | `src/hooks/installHooks.ts` |
| `version` | Print version | `src/version.ts` |

## Exit Codes

| Code | Meaning |
|------|---------|
| `0` | Success (no findings) |
| `1` | Scan findings detected |
| `2` | Usage or configuration error |

## Global Flags

- `-h` / `--help` on root and subcommands
- `--version` / `-v` / `version` to print version
- Unknown command → usage + exit `2`

## `scan` Flags

```
--staged
--paths <files...>
--only <aspects>          # comma-separated: code,deps
--skip <aspects>
--format <table|json>
--quiet
--verbose
--deps-provider <osv|custom>
--deps-provider-url <url>
--deps-refresh
--deps-cache-ttl <dur>
--deps-timeout <dur>
--deps-http2 <auto|on|off>
--deps-scope <changed|tree>
--secret-rules <path...>
--secret-default-rules <on|off>
--secret-default-rules-version <v>
--secret-rules-update-url <url>
--secret-rules-refresh
--secret-rules-cache-ttl <dur>
--secret-entropy-threshold <n>
--secret-min-length <n>
--secret-min-confidence <low|medium|high>
```

Duration parsing: accepts forms like `24h`, `30m`, `15s`.

## Precedence

**CLI flags > `CODEFENCE_*` env > `codefence-config.yml` > builtins**

## Implementation

- **Entry point:** `src/cli.ts`
- **Command name:** `src/cliName.ts`
- **Version:** `src/version.ts`
- **Scan parsing:** `src/scan/parseOptions.ts`

## Testing

- `tests/cliStrings.test.ts`, `tests/scanOptions.test.ts`

## References

- `src/cli.ts`, `src/scan/parseOptions.ts`, `src/version.ts`
