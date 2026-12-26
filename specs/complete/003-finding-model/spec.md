---
title: "Finding Model and Severity"
id: 3
slug: "finding-model"
status: complete
authors: ["@kadraman"]
created: "2026-12-25"
updated: "2026-12-26"
issue: _none_
area: findings
---

## Summary

Unified `Finding` schema shared by secure-coding, secrets, and dependency aspects, including severity and confidence enums used by the library API, table rendering, and NDJSON output.

## Problem Statement

Agents and CI parsers depend on stable field names. A unified model ensures consistency across all scan aspects and output formats.

## Finding Schema

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `ruleId` | string | yes | Stable IDs (`no-eval`, `secret-github-token`, `vulnerable-dependency`) |
| `message` | string | yes | Human-readable |
| `filePath` | string | yes | Repo-relative when possible |
| `line` | int | yes | 1-based |
| `severity` | enum | yes | `critical` \| `high` \| `medium` \| `low` |
| `confidence` | enum | no | `low` \| `medium` \| `high` (secrets) |
| `evidence` | string | no | Redacted/truncated snippet |
| `remediation` | string | no | Guidance |
| `kind` | enum | no | `code` \| `secret` \| `dependency` |
| `detectionMethod` | enum | no | `rule` \| `entropy` \| `rule+entropy` |
| `packageName` | string | no | deps |
| `packageVersion` | string | no | deps |
| `advisoryId` | string | no | deps |
| `cveId` | string | no | deps |
| `fixedVersion` | string | no | deps |

### Severity Mapping

**Secrets (YAML rules):**

| Rule YAML / Semgrep | Unified |
|---------------------|---------|
| `critical` / `high` / `medium` / `low` | as-is |
| `ERROR` | `critical` |
| `WARNING` | `medium` |
| `INFO` | `low` |

**Secrets (entropy-only):**

| Condition | Severity |
|-----------|----------|
| entropy ≥ threshold + 1.0 | `critical` |
| entropy ≥ threshold + 0.6 | `high` |
| else | `medium` |

**Dependencies (OSV):**

| Source | Severity |
|--------|----------|
| Provider labels | Used when present |
| CVSS ≥ 9.0 | `critical` |
| CVSS ≥ 7.0 | `high` |
| CVSS ≥ 4.0 | `medium` |
| CVSS < 4.0 | `low` |

### Deps finding rule ID

Constant: `vulnerable-dependency` (see `DEPS_FINDING_RULE_ID` in `src/scan/deps/types.ts`).

## Implementation

- **Types:** `src/types.ts`
- **Severity helpers:** `src/severity.ts`

## Testing

- `tests/severity.test.ts`

## References

- `src/types.ts`, `src/severity.ts`
