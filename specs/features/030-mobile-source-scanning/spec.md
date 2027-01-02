---
title: "Kotlin/Swift/Dart Source Scanning (+ Dart pubspec deps)"
id: 30
slug: "mobile-source-scanning"
status: draft
authors: ["@kadraman"]
created: "2027-01-02"
updated: "2027-01-02"
issue: "https://github.com/kadraman/codefence/issues/32"
area: scan
---

# Feature Specification: Kotlin/Swift/Dart Source Scanning (+ Dart pubspec deps)

Status values: `draft` | `specified` | `planned` | `in-progress` | `complete` | `superseded` | `wont-do` (see [specs/README.md](../../README.md)). `area` matches the `area:*` GitHub labels.

## Summary

Mobile source files (`.kt`, `.kts`, `.swift`, `.dart`) are not scannable. Kotlin deps (Gradle) and Swift deps (`Package.swift`) are already audited via OSV; Dart deps are not. This spec adds the source extensions plus mobile-specific line rules, and adds Dart `pubspec.yaml`/`pubspec.lock` extraction to the OSV `Pub` ecosystem.

## Problem Statement

- `.kt`/`.kts`/`.swift`/`.dart` files are invisible to the `code`/`secret` aspects — hardcoded API keys and insecure endpoints in mobile code go unreported.
- Dart has no dependency scanning at all: `pubspec.yaml`/`pubspec.lock` are not recognized manifests.

## Proposed Solution

### Behavior

1. Add `.kt`, `.kts`, `.swift`, `.dart` to `supportedExtensions` in `src/scanner.ts`.
2. Generic rules and the secret engine apply unchanged.
3. Candidate mobile-specific line rules (extends spec 006):

   | ID | Severity | Detection (line regex) | Message |
   |----|----------|----------------------|---------|
   | `no-process-exec` | medium | `\b(ProcessBuilder|Runtime\.getRuntime\(\)\.exec|Process\.run|NSTask|Process)\s*\(` | Review process execution for command injection |

   A single cross-language rule ID keeps the rule table small; per-language regexes can be split later if precision diverges.
4. Dart deps (new, area deps):
   - Trigger: `pubspec.yaml` / `pubspec.lock` in scope (registered in `src/manifests.ts`).
   - Extraction in `src/scan/deps/extract.ts`: `pubspec.yaml` `dependencies:`/`dev_dependencies:` entries — exact hosted versions only (`^`/`any` ranges skipped unless lockfile in scope); `pubspec.lock` `packages:` entries win when in scope (lockfile-wins merge rule per spec 013).
   - OSV query: ecosystem `Pub`, package name = pub package name, version = resolved version.
5. Findings and dep coordinates use the existing models — no output format changes.

### CLI Surface

No new flags. `deps` runs automatically when a `pubspec.yaml`/`pubspec.lock` is in scope, like other manifests; `--deps-scope tree` unchanged.

### Config And Environment

No new config keys or env vars.

### Examples

```bash
npx codefence scan --paths lib/                    # lib/main.dart with an API key now yields a secret finding
npx codefence scan --only deps --deps-scope tree   # pubspec.lock packages reported via OSV Pub
```

## Implementation Plan

### Areas Touched

- `src/scanner.ts` (`supportedExtensions`)
- `src/rules/index.ts` (new rule)
- `src/manifests.ts` (pubspec triggers), `src/scan/deps/extract.ts` (pubspec extractor), `src/scan/deps/*` as needed
- `tests/scanner.test.ts`, `tests/depsExtraction.test.ts`, rule tests
- `examples/` mobile fixture(s), `examples/deps/` Dart fixture
- `docs/dependency-support.md` (add Pub row to the ecosystem table)

### Step-by-Step Plan

1. Add source extensions; unit-test `shouldScanFile`.
2. Add the process-exec rule with positive/negative tests per language.
3. Add pubspec trigger + extractor; unit tests in `tests/depsExtraction.test.ts` mirroring the existing per-manifest tests.
4. Add fixtures under `examples/` and `examples/deps/dart/`.
5. Update `docs/dependency-support.md`.
6. Run `npm test`, `npm run lint`, `npm run codefence`.

### Backward Compatibility

New findings/audits may appear in repos with mobile sources or Dart manifests (intended). No flag/config changes; existing ecosystems untouched.

### Security Considerations

- Lockfile-wins merge must follow spec 013 exactly (warn when multiple lockfiles in scope).
- `pubspec.yaml` git/path dependencies have no PyPI-style version — skip or resolve only `pubspec.lock` pins for them.
- Deps for Kotlin (`build.gradle.kts`) and Swift (`Package.swift`) already ship via JVM/SwiftURL ecosystems — no work, but add regression fixtures.

## Testing Strategy

### Unit Tests

- `shouldScanFile` for `.kt`/`.kts`/`.swift`/`.dart`; rule tests; `depsExtraction` tests for pubspec.yaml (exact pins, ranges skipped) and pubspec.lock (lockfile wins).

### Integration Tests

- `examples/` mobile source fixture (findings, exit 1); `examples/deps/dart/` fixture (coordinates extracted).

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
- [ ] Mobile rule added in `src/rules/index.ts`
- [ ] pubspec trigger + extractor added; OSV `Pub` mapping tested
- [ ] Tests added/updated
- [ ] `npm test` passes
- [ ] `npm run lint` passes
- [ ] `npm run codefence` passes
- [ ] User-facing docs updated (`docs/dependency-support.md`)

## Future Enhancements

- Flutter `pubspec.yaml` is the same format — covered automatically.

## Open Questions

- One `no-process-exec` rule or per-language rules (`no-kotlin-processbuilder`, etc.)?
- Swift `Process`/`NSTask` are legacy APIs — include in the regex or leave to generic review?

## References

- `src/scanner.ts`, `src/rules/index.ts`, `src/manifests.ts`, `src/scan/deps/extract.ts`
- [specs/complete/008-multi-ecosystem-manifest-extraction/spec.md](../complete/008-multi-ecosystem-manifest-extraction/spec.md), [specs/complete/013-lockfile-aware-dependency-extraction/spec.md](../complete/013-lockfile-aware-dependency-extraction/spec.md)
- OSV ecosystems: https://osv.dev/docs/supported-languages/ (`Pub` = pub.dev)
- Issue: https://github.com/kadraman/codefence/issues/32
