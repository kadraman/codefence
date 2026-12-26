---
title: "Scan Orchestrator"
id: 5
slug: "scan-orchestrator"
status: complete
authors: ["@kadraman"]
created: "2026-12-25"
updated: "2026-12-26"
issue: _none_
area: scan
---

## Summary

The scan orchestrator builds a `ScanContext`, resolves aspects (`code`, `deps`), runs them sequentially, aggregates exit codes, and emits status messages. It is the central coordination point for all scan operations.

## Problem Statement

Without a single orchestrator, CLI, hooks, and future MCP would diverge on file scoping, aspect auto-enable, and exit semantics — breaking agent guardrails that assume `codefence scan --staged` meaning.

## Behavior

1. Resolve working directory (`cwd`).
2. Build file list:
   - If `--paths` provided: expand directories to files; set `explicitPaths=true`.
   - Else: git changed files (`--staged` → staged; otherwise unstaged/working tree).
3. Apply `git_ignored_prefixes` from config for git-based scans (not for explicit `--paths`).
4. If `--deps-scope tree`: discover all manifests under repo or `--paths` roots.
5. Resolve aspects:
   - Start from `--only` or env/config/`defaultAspects` (default `[code]`).
   - Apply `--skip` filter.
   - **Auto-add `deps`** when dependency manifests are in scope, **unless** `--only` was specified or `--skip deps` was set.
6. Run aspects **sequentially** in registry order (`code` then `deps`).
7. Aggregate: any aspect `failed` → process exit `1`.

### Aspect registry

| Aspect ID | Label | Source |
|-----------|-------|--------|
| `code` | Local secure-coding rules | `src/scan/aspects/code.ts` |
| `deps` | Dependency vulnerability checks | `src/scan/aspects/deps.ts` |

### Types

```typescript
type AspectId = "code" | "deps";
type AspectStatus = "ok" | "skipped" | "failed";

interface ScanContext {
  cwd: string;
  files: string[];
  staged: boolean;
  explicitPaths: boolean;
  depsManifestPaths: string[] | null;
  options: ScanOptions;
}

interface AspectOutcome {
  aspect: AspectId;
  status: AspectStatus;
  exitCode: number;
  message?: string;
}
```

## Implementation

- **Runner:** `src/scan/runner.ts`
- **Types:** `src/scan/types.ts`
- **Aspect resolution:** `src/scan/parseOptions.ts` (`resolveAspects`)
- **Git integration:** `src/git.ts`

## Testing

- Aspect resolution matrix tests in `tests/scanOptions.test.ts`
- Runner integration in `tests/scanner.test.ts`

## References

- `src/scan/runner.ts`, `src/scan/types.ts`, `src/scan/parseOptions.ts`, `src/git.ts`
