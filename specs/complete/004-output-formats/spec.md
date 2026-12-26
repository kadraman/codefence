---
title: "Output Formats"
id: 4
slug: "output-formats"
status: complete
authors: ["@kadraman"]
created: "2026-12-25"
updated: "2026-12-26"
issue: _none_
area: output
---

## Summary

Support `table` and `json` (NDJSON) output formats with quiet/verbose controls. CLI `--format json` preserves the NDJSON wire shape for agent/CI consumers.

## Problem Statement

Humans need readable tables in terminals; agents and CI need machine-parseable streams. Mixing progress onto stdout breaks JSON consumers.

## Formats

| Format | Findings destination | Progress / status | Supplemental detail |
|--------|---------------------|-------------------|---------------------|
| `table` (default) | stdout (colored) | stdout | stdout |
| `json` | NDJSON on stdout | stderr when not quiet | stderr |

Quiet defaults on for `--format json` unless `--verbose`.

### NDJSON Wire Contract

One JSON object per finding line:

| Wire field | Type | Notes |
|------------|------|-------|
| `category` | string | `"code"` or `"dependency"` |
| `severity` | string | Finding severity |
| `package` | string \| null | Package name (deps) |
| `version` | string \| null | Package version (deps) |
| `fixed` | string \| null | `">= " + fixedVersion` when set |
| `cve` | string \| null | CVE ID (deps) |
| `filename` | string | Repo-relative path |
| `location` | object \| null | `{ "line": <int> }` when line > 0 |
| `ruleId` | string | Rule identifier |
| `advisoryId` | string \| null | Advisory ID (deps) |
| `message` | string | Human-readable message |
| `confidence` | string \| null | Confidence level (secrets) |
| `evidence` | string \| null | Evidence snippet |
| `remediation` | string \| null | Remediation guidance |
| `kind` | string \| null | `"secret"` \| `"dependency"` \| `"code"` |
| `detectionMethod` | string \| null | `"rule"` \| `"entropy"` \| `"rule+entropy"` |

### NDJSON Warning Object

| Wire field | Type | Notes |
|------------|------|-------|
| `category` | string | Always `"warning"` |
| `aspect` | string | `"code"` \| `"deps"` |
| `code` | string | Warning code |
| `message` | string | Warning message |
| `filename` | string | Repo-relative manifest path |
| `remediation` | string | Remediation guidance |

### Terminal Colors (table output)

| Element | Color |
|---------|-------|
| CRITICAL | Bold bright red |
| HIGH | Red |
| MEDIUM | Orange |
| LOW | Amber |
| Section titles | Bold yellow |
| Table headers | Yellow |
| OK status | Green |
| FAILED status | Bright red |
| SKIPPED status | Amber |

### Quiet / Verbose

| Mode | Behavior |
|------|----------|
| `--format json` | quiet progress unless `--verbose` |
| `--quiet` | suppress human progress |
| `--verbose` | force progress on stderr |

## Implementation

- **Output module:** `src/scan/output.ts`

## Testing

- `tests/scanOutput.test.ts`

## References

- `src/scan/output.ts`
