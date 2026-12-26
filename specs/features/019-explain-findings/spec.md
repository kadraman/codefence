---
title: "codefence explain — show why a finding fired"
id: 19
slug: "explain-findings"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/13"
area: findings
related:
  - "specs/complete/003-finding-model/spec.md"
  - "specs/complete/007-semgrep-compatible-secret-engine/spec.md"
---

# Feature Specification: `codefence explain` — finding rationale

## Summary

Add `codefence explain <rule-id>` (and/or `scan --explain`) that prints, per rule: what it detects, the pattern, the matched span (redacted), and for secret findings the entropy/confidence breakdown — so users can judge whether a finding is real without reading source.

## Problem Statement

Secret and secure-coding findings arrive as rule id + line + redacted snippet. Users routinely can't tell whether a hit is a real credential or a fixture, which erodes trust and leads to blanket disabling.

## Proposed Solution

### Behavior

1. `codefence explain <rule-id>` prints: rule description, regex/pattern (human-readable), severity, which aspects emit it, remediation hint, and whether it's built-in or custom.
2. `codefence scan --explain` annotates each finding in table output with a one-line rationale (e.g. `entropy 5.1 > 4.2`, `matched AKIA[0-9A-Z]{16}`); in json mode adds an `explanation` field.
3. Works offline against bundled/cached rules; unknown rule id → exit 2 with a list of known ids.

### CLI Surface

- New subcommand `explain <rule-id>`; new scan flag `--explain`.
- Config: none needed.

## Implementation Plan

### Areas Touched

- `src/cli.ts` (new subcommand), new `src/explain.ts`, rule metadata exposure in `src/scan/secret/*` and `src/rules/*`, `src/scan/output.ts` (annotation), `tests/` new `tests/explain.test.ts`

### Step-by-Step Plan

1. Rule metadata registry (id → description, pattern summary, remediation) for built-in code + secret rules
2. `explain` subcommand + help
3. `--explain` annotation in table/json output
4. Tests + docs

### Backward Compatibility

Additive. json output gains an optional field only with `--explain`.

### Security Considerations

Explain output must never print the full matched secret — only the redacted span and pattern name/entropy metrics.

## Testing Strategy

- Unit: metadata registry completeness (every built-in rule explainable), redaction in explain output, unknown id behavior
- Integration: `scan --explain` over fixtures in both formats
- `npm test`, `npm run codefence`

## Implementation Checklist

- [ ] rule metadata registry
- [ ] `codefence explain <rule-id>`
- [ ] `scan --explain` in table + json
- [ ] redaction verified
- [ ] tests + docs; `npm test`, `npm run codefence` pass

## Future Enhancements

- `codefence explain <file:line>` to explain a specific finding instance
- Link to docs per rule

## Open Questions

1. Subcommand vs flag only? (Both proposed; subcommand is the primary UX.)
2. Include the raw regex in output, or a human summary only? (Regex helps power users; summary helps everyone — print both.)

## References

- `src/rules/`, `src/scan/secret/`, `src/scan/output.ts`, `specs/complete/003-finding-model/spec.md`
