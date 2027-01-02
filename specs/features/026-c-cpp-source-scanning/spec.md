---
title: "C/C++ Source Scanning"
id: 26
slug: "c-cpp-source-scanning"
status: in-progress
authors: ["@kadraman"]
created: "2027-01-02"
updated: "2027-01-02"
issue: "https://github.com/kadraman/codefence/issues/33"
area: scan
---

# Feature Specification: C/C++ Source Scanning

Status values: `draft` | `specified` | `planned` | `in-progress` | `complete` | `superseded` | `wont-do` (see [specs/README.md](../../README.md)). `area` matches the `area:*` GitHub labels.

## Summary

The `code` and `secret` aspects gate on `supportedExtensions` in `src/scanner.ts`, which today covers ts/tsx/js/jsx/mjs/cjs, py, java, cs, go, rb, and config formats — but not C/C++. This spec adds C/C++ source extensions to the scannable set and adds C/C++-specific secure-coding line rules, so memory-unsafe patterns (`gets`, `strcpy`, `sprintf`, `system`, `popen`, `exec*`) and hardcoded secrets in C/C++ files are reported.

## Problem Statement

- C/C++ files (`.c`, `.h`, `.cpp`, `.cc`, `.cxx`, `.hpp`, `.hh`) are never scanned: no secret detection, no secure-coding rules.
- C/C++ is the highest-risk gap for memory-unsafe patterns that a line-based scanner can catch cheaply; AI assistants routinely generate `strcpy`/`sprintf`/`system()` calls.
- Dependency scanning does not help here: OSV has no C/C++ package ecosystem, and vcpkg/Conan/CMake manifests are unsupported (deferred — see Future Enhancements).

## Proposed Solution

### Behavior

1. Add `.c`, `.h`, `.cpp`, `.cc`, `.cxx`, `.hpp`, `.hh` (and `.ipp`) to `supportedExtensions` in `src/scanner.ts`. The existing `.env` basename special-case shows the pattern for non-extension gates; C/C++ needs none.
2. Once scannable, the existing language-agnostic rules (`no-eval`, `no-shell-true`, `no-insecure-http` in `src/rules/index.ts`) and the entire secret engine (`rules/secret/builtin.yml`) apply unchanged.
3. Add C/C++-specific line rules to `src/rules/index.ts`, in the same `{ id, severity, test, message }` shape as the shipped rules (extends spec 006):

   | ID | Severity | Detection (line regex) | Message |
   |----|----------|----------------------|---------|
   | `no-gets` | high | `\bgets\s*\(` | Use fgets with a bounded buffer instead of gets |
   | `no-unsafe-str-fn` | high | `\b(strcpy|strcat|sprintf|vsprintf)\s*\(` | Use bounded alternatives (strncpy/strlcpy, snprintf) |
   | `no-system-popen` | high | `\b(system|popen)\s*\(` | Avoid shell execution; use exec* with an argument vector |
   | `no-exec-family` | medium | `\b(execl|execle|execlp|execv|execve|execvp)\s*\(` | Prefer execve with a vetted environment and argument vector |

   Exact regexes and severities are tuned during implementation against `examples/` fixtures; the locked tests in `tests/severity.test.ts`, `tests/scanner.test.ts`, `tests/scanOutput.test.ts` must keep passing unchanged.
   Each C/C++ rule sets `extensions` to the C/C++ extension set (new optional `Rule.extensions` field, enforced in `scanLegacyRules` in `src/scanner.ts`), so these rules apply only to C/C++ files — e.g. Ruby `gets`/`sprintf` must not trigger them. Language-agnostic rules (`no-eval`, `no-shell-true`, `no-insecure-http`) and the secret engine apply to every scannable file regardless.
4. Findings from C/C++ files use the existing `kind: "code"` / `kind: "secret"` model — no output format changes.

### CLI Surface

No new flags. Scanning is controlled by the existing `--paths` / `--staged` / `--only` / `--skip` surface.

### Config And Environment

No new config keys or env vars. `codefence-config.yml` ignore prefixes continue to apply via `shouldScanFile`.

### Examples

```bash
npx codefence scan --paths src/   # src/foo.c with strcpy(...) now yields a high finding
```

## Implementation Plan

### Areas Touched

- `src/scanner.ts` (`supportedExtensions`)
- `src/rules/index.ts` (new rules)
- `tests/scanner.test.ts`, `tests/scanOutput.test.ts` (new coverage; existing assertions unchanged)
- `examples/` (C/C++ fixture with intentional findings, mirroring the existing fixture pattern)
- `docs/` (supported-file list if one is added; README/docs currently do not enumerate code-scan extensions)
- `specs/complete/006-secure-coding-rules/spec.md` (note the rule-table extension when this ships)

### Step-by-Step Plan

1. Add extensions to `supportedExtensions`; add unit tests asserting `shouldScanFile` accepts `.c`/`.cpp`/`.hpp` and still rejects e.g. `.md`.
2. Add the four rules with positive/negative line tests per rule.
3. Add an `examples/` C/C++ fixture that intentionally produces findings (exit 1), per the examples README.
4. Run `npm test`, `npm run lint`, `npm run codefence`.
5. Update spec status and move to `specs/complete/` on completion.

### Backward Compatibility

Not strictly backward compatible in findings output: repositories with C/C++ files may see new findings where `codefence scan` previously exited 0. This is the intended security improvement, not a regression; no flags or config change.

### Security Considerations

- New findings in existing repos are intended (secrets/memory-unsafe calls in C/C++ were previously invisible).
- False-positive risk: `system(`/`strcpy(` in comments or strings. Mitigation: keep rules line-based and conservative (severity medium/high only for direct call patterns), matching the shipped rule style.
- Secret redaction in output must apply unchanged to C/C++ findings.

## Testing Strategy

### Unit Tests

- `tests/scanner.test.ts`: `shouldScanFile` true for `.c`, `.h`, `.cpp`, `.cc`, `.cxx`, `.hpp`, `.hh`, `.ipp`; false for `.md`, `.o`.
- Per-rule positive/negative line tests (new `tests/rules*.test.ts` or alongside `tests/scanner.test.ts`, matching existing layout).

### Integration Tests

- `examples/` C fixture scanned via the examples test harness; assert expected rule IDs fire and exit code is 1.

### Required Validation Commands

```bash
npm test
npm run lint
npm run codefence
```

## Migration Path

None required. Users who want the old behavior can exclude paths via existing ignore prefixes.

## Implementation Checklist

- [ ] Behavior is documented and unambiguous
- [ ] Extensions added in `src/scanner.ts`
- [ ] C/C++ rules added in `src/rules/index.ts`
- [ ] Tests added/updated
- [ ] `npm test` passes
- [ ] `npm run lint` passes
- [ ] `npm run codefence` passes
- [ ] User-facing docs updated

## Future Enhancements

- C/C++ dependency scanning via vcpkg (`vcpkg.json`), Conan (`conanfile.txt`), or CMake `FetchContent` — requires a custom OSV-compatible provider (OSV has no C/C++ ecosystem): https://github.com/kadraman/codefence/issues/39
- `.ino` (Arduino) and Objective-C `.m`/`.mm` extensions: https://github.com/kadraman/codefence/issues/38

## Open Questions

- Include `.ino` / `.m` / `.mm` now or later? (Recommend later — separate spec.)
- Should `no-unsafe-str-fn` distinguish `sprintf` (high) from `strcpy` (high) or add a low-severity `\bgets\b`-in-comment tolerance?

## References

- `src/scanner.ts`, `src/rules/index.ts`, `src/scan/aspects/code.ts`
- [specs/complete/006-secure-coding-rules/spec.md](../complete/006-secure-coding-rules/spec.md)
- Issue: https://github.com/kadraman/codefence/issues/33
