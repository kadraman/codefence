---
title: "PHP Source Scanning"
id: 28
slug: "php-source-scanning"
status: draft
authors: ["@kadraman"]
created: "2027-01-02"
updated: "2027-01-02"
issue: "https://github.com/kadraman/codefence/issues/34"
area: scan
---

# Feature Specification: PHP Source Scanning

Status values: `draft` | `specified` | `planned` | `in-progress` | `complete` | `superseded` | `wont-do` (see [specs/README.md](../../README.md)). `area` matches the `area:*` GitHub labels.

## Summary

Composer dependencies (`composer.json`/`composer.lock`) are already audited via OSV (Packagist), but `.php` source files are not scannable. This spec adds `.php` to the scannable set and adds PHP-specific secure-coding line rules for command execution, dynamic include, and deserialization.

## Problem Statement

- `.php` files are invisible to the `code`/`secret` aspects: `eval`, `shell_exec`, `exec`, `system`, `passthru`, `unserialize`, and variable `include`/`require` go unreported, as do hardcoded credentials.
- The existing generic `no-eval` rule already matches PHP `eval(...)` once files are scannable; `no-insecure-http` covers `http://` URLs.

## Proposed Solution

### Behavior

1. Add `.php` to `supportedExtensions` in `src/scanner.ts`.
2. Generic rules and the secret engine apply unchanged.
3. Candidate PHP-specific line rules (extends spec 006):

   | ID | Severity | Detection (line regex) | Message |
   |----|----------|----------------------|---------|
   | `no-php-shell` | high | `\b(shell_exec|passthru|proc_open|popen|system|exec)\s*\(` | Avoid shell/process execution with user input |
   | `no-unserialize` | medium | `\bunserialize\s*\(` | Avoid unserialize on user input; prefer JSON |
   | `no-dynamic-include` | medium | `\b(include|require)(_once)?\s*\(?\s*\$` | Avoid dynamic include/require paths |

4. Findings use the existing `kind: "code"` / `kind: "secret"` model — no output changes.

### CLI Surface

No new flags.

### Config And Environment

No new config keys or env vars.

### Examples

```bash
npx codefence scan --paths web/   # web/config.php with eval($x) / hardcoded DB password now yields findings
```

## Implementation Plan

### Areas Touched

- `src/scanner.ts` (`supportedExtensions`)
- `src/rules/index.ts` (new rules)
- `tests/scanner.test.ts` and rule tests
- `examples/` PHP fixture
- `docs/` if a supported-file list is added

### Step-by-Step Plan

1. Add `.php`; unit-test `shouldScanFile`.
2. Add rules with positive/negative tests.
3. Add `examples/` PHP fixture with intentional findings.
4. Run `npm test`, `npm run lint`, `npm run codefence`.

### Backward Compatibility

New findings may appear in repos with PHP sources (intended). No flag/config changes.

### Security Considerations

- `exec(`/`system(` occur in comments and strings; keep rules conservative and line-based.
- Deps side already shipped: `composer.json` exact `require` pins + `composer.lock` via OSV Packagist (specs 008/009/013). No new deps work.

## Testing Strategy

### Unit Tests

- `shouldScanFile("index.php")` true; per-rule positive/negative tests.

### Integration Tests

- `examples/` PHP fixture scanned; expected rule IDs fire; exit 1.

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
- [ ] `.php` added in `src/scanner.ts`
- [ ] PHP rules added in `src/rules/index.ts`
- [ ] Tests added/updated
- [ ] `npm test` passes
- [ ] `npm run lint` passes
- [ ] `npm run codefence` passes
- [ ] User-facing docs updated

## Future Enhancements

- `md5(`/`sha1(` for password hashing (weak-hash rule) — candidate for a cross-language spec.

## Open Questions

- Severity of `no-php-shell`: high for `shell_exec`/`system`/`exec`, medium for `popen`/`proc_open`?

## References

- `src/scanner.ts`, `src/rules/index.ts`
- [specs/complete/008-multi-ecosystem-manifest-extraction/spec.md](../complete/008-multi-ecosystem-manifest-extraction/spec.md) (composer deps already shipped)
- Issue: https://github.com/kadraman/codefence/issues/34
