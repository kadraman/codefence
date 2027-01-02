---
title: "Benign Scheme Shorthand Values"
id: 32
slug: "benign-scheme-shorthand"
status: in-progress
authors: ["@kadraman"]
created: "2027-01-02"
updated: "2027-01-02"
issue: "https://github.com/kadraman/codefence/issues/30"
area: secrets
related:
  - "specs/complete/025-entropy-candidate-precision/spec.md"
  - "specs/features/024-charset-aware-entropy/spec.md"
---

# Feature Specification: Benign Scheme Shorthand Values

Status values: `draft` | `specified` | `planned` | `in-progress` | `complete` | `superseded` | `wont-do` (see [specs/README.md](../../README.md)). `area` matches the `area:*` GitHub labels.

## Summary

The generic `secret-high-entropy` heuristic skips benign URL values, but `BENIGN_VALUE_PATTERNS` in `src/scan/secret/entropy.ts` only recognizes schemes written with `//` (`https?://`, `git+https?://`, `registry+https?://`, `ssh://`). Path-only shorthand schemes such as `github:owner/repo/path` are whitespace-free and high-entropy, so they are flagged as `secret-high-entropy` (issue #30). This spec extends the benign-value patterns with path-only shorthand schemes.

## Problem Statement

Issue #30 reproduction (codefence 0.3.0): two adjacent lines in a TypeScript fixture —

```ts
dmc_sample="github:kadraman/beatbax-samples/dmc/kick.dmc"   // flagged: secret-high-entropy, length=44 entropy=4.20
dmc_sample="https://example.com/blocked-snare.dmc"          // correctly ignored (benign pattern)
```

The `https://` value is skipped by the existing patterns; the `github:` shorthand falls through to the entropy check. `github:` remote-import shorthand is first-class syntax in downstream tools, so this false positive recurs in test fixtures and user-authored files. The global knobs (`entropyThreshold`, `minLength`, `minConfidence`) cannot fix this without weakening real secret detection.

## Proposed Behavior

1. Add `/^github:[^?#@\s]+$/i` to `BENIGN_VALUE_PATTERNS` in `src/scan/secret/entropy.ts`, mirroring the existing patterns' constraints: path-only shorthand, no userinfo (`@`), query (`?`), fragment (`#`), or whitespace.
2. The exclusion applies only to generic `secret-high-entropy` candidate values. Specific YAML rules are unchanged.
3. A `github:` value that does contain `@`, `?`, `#`, or whitespace is **not** benign and still goes through the entropy check.
4. No new CLI flags, config keys, or env vars. Severity, confidence, evidence, and all other exclusions (benign keys, rule-definition files, token-like guard) are unchanged.

### Examples

- `dmc_sample = "github:kadraman/beatbax-samples/dmc/kick.dmc"` — not flagged.
- `callback = "github:owner/repo?ref=abc123"` — flagged if it clears the entropy threshold (query present).
- `endpoint = "github:alice:TOKEN@example.com/x"` — flagged if it clears the entropy threshold (userinfo present).

## Implementation Plan

1. Add the `github:` shorthand pattern to `BENIGN_VALUE_PATTERNS` in `src/scan/secret/entropy.ts`.
2. Add `tests/secretEngine.entropyBenignSchemes.test.ts` with the issue #30 reproduction, YAML `key: "value"` form, userinfo/query/fragment negative controls, and a positive control that other high-entropy tokens are still flagged.
3. Run `npm run lint`, `npm test`, `npm run test:docs`, and `codefence scan --staged`.

## Testing

- The issue #30 two-line reproduction produces no `secret-high-entropy` finding under default options.
- `github:` values with `@`, `?`, or `#` are still evaluated by the entropy heuristic.
- A token-like high-entropy assignment with no scheme prefix is still flagged.
- Existing benign URL patterns (`https://`, `ssh://`, `git+https://`, `registry+https://`) and their userinfo/query/fragment controls in `tests/secretEngine.entropyLockfile.test.ts` still pass.

## Implementation Checklist

- [x] `github:` path-only shorthand added to `BENIGN_VALUE_PATTERNS`
- [x] Regression tests for issue #30 in `tests/secretEngine.entropyBenignSchemes.test.ts` (positive and negative controls)
- [ ] `npm run lint`, `npm test`, `npm run test:docs`, and `codefence scan --staged` pass
- [x] Docs mention the shorthand-scheme exclusion in `docs/secret-rules.md`

## References

- Issue: https://github.com/kadraman/codefence/issues/30
- `src/scan/secret/entropy.ts` (`BENIGN_VALUE_PATTERNS`)
- `tests/secretEngine.entropyLockfile.test.ts` (existing benign-URL controls)
