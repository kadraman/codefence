---
title: "Rust Source Scanning"
id: 27
slug: "rust-source-scanning"
status: draft
authors: ["@kadraman"]
created: "2027-01-02"
updated: "2027-01-02"
issue: "https://github.com/kadraman/codefence/issues/35"
area: scan
---

# Feature Specification: Rust Source Scanning

Status values: `draft` | `specified` | `planned` | `in-progress` | `complete` | `superseded` | `wont-do` (see [specs/README.md](../../README.md)). `area` matches the `area:*` GitHub labels.

## Summary

Rust dependency manifests (`Cargo.toml`/`Cargo.lock`) are already audited via OSV (specs 008/009), but `.rs` source files are not in `supportedExtensions` and are never scanned. This spec adds `.rs` to the scannable set and adds a small set of Rust-specific secure-coding line rules.

## Problem Statement

- `.rs` files are invisible to the `code`/`secret` aspects: hardcoded secrets, insecure HTTP URLs, and risky patterns in Rust source go unreported even though the same repo's dependencies are scanned.
- The generic rules (`no-insecure-http`, secret engine) already apply to Rust syntax once the extension gate opens.

## Proposed Solution

### Behavior

1. Add `.rs` to `supportedExtensions` in `src/scanner.ts`.
2. Existing generic rules and the secret engine apply unchanged.
3. Candidate Rust-specific line rules (extends spec 006; final set tuned against fixtures):

   | ID | Severity | Detection (line regex) | Message |
   |----|----------|----------------------|---------|
   | `no-unsafe-block` | medium | `\bunsafe\s*\{` | Review unsafe block; prefer safe abstractions |
   | `no-process-command` | medium | `\bCommand::new\s*\(` | Review process execution for injection; prefer argument arrays without a shell |

   (`eval` does not exist in Rust; `no-eval` simply never matches `.rs` files.)
4. Findings use the existing `kind: "code"` / `kind: "secret"` model — no output changes.

### CLI Surface

No new flags.

### Config And Environment

No new config keys or env vars.

### Examples

```bash
npx codefence scan --paths src/   # src/main.rs with an unsafe block / http:// URL now yields findings
```

## Implementation Plan

### Areas Touched

- `src/scanner.ts` (`supportedExtensions`)
- `src/rules/index.ts` (new rules)
- `tests/scanner.test.ts` and rule tests
- `examples/` Rust fixture
- `docs/` if a supported-file list is added

### Step-by-Step Plan

1. Add `.rs`; unit-test `shouldScanFile`.
2. Add rules with positive/negative tests.
3. Add `examples/` Rust fixture with intentional findings.
4. Run `npm test`, `npm run lint`, `npm run codefence`.

### Backward Compatibility

New findings may appear in repos with Rust sources (intended). No flag/config changes.

### Security Considerations

- `unsafe` is idiomatic Rust and often correct — the rule is review-oriented (medium), not alarmist. False positives in comments must be tolerated or the regex refined.
- Deps side is already covered: `Cargo.toml` exact pins + `Cargo.lock` via OSV `crates.io` (specs 008/009/013). No new deps work.

## Testing Strategy

### Unit Tests

- `shouldScanFile("src/main.rs")` true; per-rule positive/negative tests.

### Integration Tests

- `examples/` Rust fixture scanned; expected rule IDs fire; exit 1.

### Required Validation Commands

```bash
npm test
npm run lint
npm run codefence
```

## Migration Path

None required.

## Implementation Checklist

- [ ] Behavior is documented and unambiguous
- [ ] `.rs` added in `src/scanner.ts`
- [ ] Rust rules added in `src/rules/index.ts`
- [ ] Tests added/updated
- [ ] `npm test` passes
- [ ] `npm run lint` passes
- [ ] `npm run codefence` passes
- [ ] User-facing docs updated

## Future Enhancements

- Deeper Rust checks (e.g. `unwrap()` on auth/crypto paths) — needs more than line-regex; separate spec.

## Open Questions

- Is `no-unsafe-block` too noisy at medium severity, or should it be low/informational?

## References

- `src/scanner.ts`, `src/rules/index.ts`
- [specs/complete/008-multi-ecosystem-manifest-extraction/spec.md](../complete/008-multi-ecosystem-manifest-extraction/spec.md) (Cargo deps already shipped)
- Issue: https://github.com/kadraman/codefence/issues/35
