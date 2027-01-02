---
title: "Shell Script Scanning"
id: 29
slug: "shell-script-scanning"
status: draft
authors: ["@kadraman"]
created: "2027-01-02"
updated: "2027-01-02"
issue: "https://github.com/kadraman/codefence/issues/37"
area: scan
---

# Feature Specification: Shell Script Scanning

Status values: `draft` | `specified` | `planned` | `in-progress` | `complete` | `superseded` | `wont-do` (see [specs/README.md](../../README.md)). `area` matches the `area:*` GitHub labels.

## Summary

Shell scripts (`.sh`, `.bash`, `.zsh`) are not in `supportedExtensions`, so pipe-to-shell downloads (`curl ... | sh`), `eval`, overly permissive `chmod`, and hardcoded credentials in scripts go unreported. This spec adds the extensions and shell-specific line rules. The secret engine is language-agnostic and applies as soon as the gate opens.

## Problem Statement

- CI scripts, installers, and dev tooling are common homes for `curl | sh`, `eval "$VAR"`, and embedded tokens — all currently unscanned.
- No dependency manifests exist for shell, so this spec is code/secret scanning only.

## Proposed Solution

### Behavior

1. Add `.sh`, `.bash`, `.zsh` to `supportedExtensions` in `src/scanner.ts`.
2. Generic rules and the secret engine apply unchanged.
3. Candidate shell-specific line rules (extends spec 006):

   | ID | Severity | Detection (line regex) | Message |
   |----|----------|----------------------|---------|
   | `no-pipe-to-shell` | high | `\b(curl|wget)\b[^|\n]*\|\s*(sudo\s+)?(ba|z)?sh\b` | Do not pipe downloads into a shell; download, verify, then run |
   | `no-eval-shell` | medium | `\beval\s+\$` | Avoid eval on variables; use arrays/quoting instead |
   | `no-chmod-777` | medium | `\bchmod\s+(-R\s+)?0?777\b` | Avoid world-writable permissions |

4. Findings use the existing `kind: "code"` / `kind: "secret"` model — no output changes.

### CLI Surface

No new flags.

### Config And Environment

No new config keys or env vars.

### Examples

```bash
npx codefence scan --paths scripts/   # scripts/install.sh with curl ... | bash now yields a high finding
```

## Implementation Plan

### Areas Touched

- `src/scanner.ts` (`supportedExtensions`)
- `src/rules/index.ts` (new rules)
- `tests/scanner.test.ts` and rule tests
- `examples/` shell fixture
- `docs/` if a supported-file list is added

### Step-by-Step Plan

1. Add extensions; unit-test `shouldScanFile`.
2. Add rules with positive/negative tests (including commented-out lines as negatives where the regex allows).
3. Add `examples/` shell fixture with intentional findings.
4. Run `npm test`, `npm run lint`, `npm run codefence`.

### Backward Compatibility

New findings may appear in repos with shell scripts (intended). No flag/config changes.

### Security Considerations

- Commented-out `curl | sh` lines should not fire by default; if the line regex cannot distinguish, keep severity but document, or strip leading `#` comments in the rule test like the shipped rules do implicitly.
- Deps: not applicable.

## Testing Strategy

### Unit Tests

- `shouldScanFile` true for `.sh`/`.bash`/`.zsh`; per-rule positive/negative tests.

### Integration Tests

- `examples/` shell fixture scanned; expected rule IDs fire; exit 1.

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
- [ ] Extensions added in `src/scanner.ts`
- [ ] Shell rules added in `src/rules/index.ts`
- [ ] Tests added/updated
- [ ] `npm test` passes
- [ ] `npm run lint` passes
- [ ] `npm run codefence` passes
- [ ] User-facing docs updated

## Future Enhancements

- Basename/shebang detection for extensionless scripts (e.g. files starting with `#!/bin/sh`) — needs a content-based gate, separate spec.

## Open Questions

- Include `.fish`/`.ps1` (PowerShell) now or later? (Recommend a separate cross-platform shell spec.)

## References

- `src/scanner.ts`, `src/rules/index.ts`
- Issue: https://github.com/kadraman/codefence/issues/37
