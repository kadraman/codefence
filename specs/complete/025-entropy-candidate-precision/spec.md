---
title: "Entropy Candidate Precision"
id: 25
slug: "entropy-candidate-precision"
status: complete
authors: ["@kadraman"]
created: "2026-12-29"
updated: "2026-12-29"
issue: "https://github.com/kadraman/codefence/issues/22"
area: secrets
related:
  - "specs/complete/007-semgrep-compatible-secret-engine/spec.md"
  - "specs/features/024-charset-aware-entropy/spec.md"
---

# Feature Specification: Entropy Candidate Precision

## Summary

Reduce false positives from the generic `secret-high-entropy` heuristic by scoring only token-like assignment values. Prose, CSS declarations, math expressions, and similar whitespace-containing values will no longer be candidates for generic entropy detection. Specific YAML rule detection remains unchanged.

## Approved Behavior

Approved on 2026-12-29: generic entropy skips every candidate containing whitespace. Passwords or passphrases containing spaces can still be detected by specific rules such as `secret-password-assignment`, but are intentionally outside the generic entropy heuristic’s scope.

## Problem Statement

Issue #22 reports natural-language YAML descriptions flagged as secrets. Issue #23 reports CSS `cssText`, math expressions, and JSX prose flagged by the same heuristic. These values clear the raw Shannon entropy threshold because diverse natural language can have high entropy; entropy alone does not establish that a value is credential-shaped.

The current generic assignment regex can also capture an arbitrary prefix when a value contains embedded quotes, making the result dependent on incidental punctuation rather than secret-like content.

Issue #23 additionally notes that whole-changed-file scanning amplifies pre-existing findings. Diff-scoped scanning and baselines are separate behavior changes and are out of scope for this spec.

## Proposed Behavior

1. Before calculating Shannon entropy, reject a generic assignment candidate if its trimmed value contains any whitespace character.
2. Apply this guard only to `secret-high-entropy` generic assignment detection. Do not change YAML rule matching, provider rules, URI-credential detection, private-key detection, or password-assignment rules.
3. Preserve all existing benign-key, benign-URL, and rule-definition-file exclusions.
4. Keep minimum length, entropy threshold, severity, confidence, evidence, and remediation behavior unchanged for eligible token-like candidates.
5. Do not add key-specific allowlist entries for `description`, `title`, `cssText`, or similar keys. The candidate-shape guard is the general mechanism.
6. Do not change file scope, diff scope, or whole-changed-file scanning in this spec.

### Compatibility and Migration

This is an intentional detection behavior change. Generic entropy findings for whitespace-containing values will disappear. Users who need detection for a specific whitespace-containing credential format must use an explicit YAML rule; existing specific rules continue to apply, including `secret-password-assignment` for password-like assignments.

The npm 0.3.0 release notes must document this change alongside the rule-pack pin migration. Rule-pack version `1.0.0` remains unchanged because no YAML rule content changes.

## Non-goals

- Charset-normalized entropy or hex/base32 detection (spec 024)
- Inline suppressions, `.codefenceignore`, or dependency baselines (spec 016 and issue #5)
- Diff-scoped scanning or changed-line-only findings
- A general parser for every quoted-string language
- New CLI flags or configuration keys

## Implementation Plan

1. Add a small candidate-eligibility helper in `src/scan/secret/entropy.ts` and invoke it before entropy calculation.
2. Add `tests/secretEngine.entropyPrecision.test.ts` with the reported YAML, CSS, math-expression, and JSX reproductions.
3. Add positive controls proving a high-entropy token is still reported and a whitespace-containing password is still detected by `secret-password-assignment` rather than generic entropy.
4. Run the existing secret-engine suite unchanged. If any locked test fails, stop and request a maintainer policy decision rather than weakening the test.
5. Update README behavior documentation and the npm 0.3.0 release notes.

## Testing Strategy

- YAML prose from issue #22 produces no `secret-high-entropy` finding.
- CSS `cssText`, the math expression, and JSX prose from issue #23 produce no generic entropy finding.
- A token-like high-entropy assignment still produces a finding with unchanged severity/evidence behavior.
- Existing URL userinfo/query/fragment controls in `tests/secretEngine.entropyLockfile.test.ts` still pass.
- A password-like value containing spaces is still detected by `secret-password-assignment`, with no generic entropy finding required.
- `npm test`, `npm run lint`, and `npm run codefence` pass.

## Implementation Checklist

- [x] Token-only candidate guard implemented only for generic `secret-high-entropy` detection
- [x] YAML, CSS, math-expression, and JSX regressions from issues #22/#23 added in `tests/secretEngine.entropyPrecision.test.ts`
- [x] Positive controls verify token-like entropy detection and specific password-rule detection for values containing spaces
- [x] Existing tests remain unchanged; 207 tests, lint, self-scan, and explicit changed-file scans pass on 2026-12-29
- [x] README behavior documentation and `CHANGELOG.md` npm 0.3.0 migration notes updated
- [x] CLI/environment/config migration tests and published-artifact release smoke coverage added

## References

- Issue: https://github.com/kadraman/codefence/issues/22
- Related issue: https://github.com/kadraman/codefence/issues/23
- `src/scan/secret/entropy.ts`
- `tests/secretEngine.entropyLockfile.test.ts`
- `rules/secret/builtin.yml`
