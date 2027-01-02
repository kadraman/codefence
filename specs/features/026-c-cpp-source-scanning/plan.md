---
spec: 026-c-cpp-source-scanning
issue: "https://github.com/kadraman/codefence/issues/33"
status: in-progress
---

# Implementation Plan: C/C++ Source Scanning (spec 026)

Split out from `spec.md` as work starts (see [specs/README.md](../../README.md)). Ordered checkable units live in `tasks.md`.

## Areas Touched

- `src/scanner.ts` — `supportedExtensions` gains `.c`, `.h`, `.cpp`, `.cc`, `.cxx`, `.hpp`, `.hh`, `.ipp`
- `src/rules/index.ts` — four new line rules: `no-gets`, `no-unsafe-str-fn`, `no-system-popen`, `no-exec-family`
- `tests/scanner.test.ts` — `shouldScanFile` extension coverage; rule positive/negative tests via a temp `.c` file; integration test against the examples fixture
- `examples/code/unsafe.c` + `examples/README.md` — intentional-findings fixture (exit 1)
- `docs/cli-reference.md` — scanned file extension list under "Scan aspects"
- `specs/STATUS.md`, `specs/features/026-c-cpp-source-scanning/spec.md` — status transitions
- GitHub issue [#33](https://github.com/kadraman/codefence/issues/33) — status + progress comments

## Step-by-Step Plan

1. Add the eight C/C++ extensions to `supportedExtensions` in `src/scanner.ts` (after `.rb`, keeping language grouping). No basename rule needed.
2. Add the four rules to `src/rules/index.ts` in the shipped `{ id, description, severity, test, message }` shape, with the spec's regexes and severities.
3. Unit tests in `tests/scanner.test.ts`: `shouldScanFile` accepts each new extension and still rejects `.md`/`.o`; a temp `unsafe.c` fires all four rule IDs while bounded alternatives (`fgets`, `strncpy`) on known lines do not.
4. Add `examples/code/unsafe.c` fixture and document it in `examples/README.md`; integration test asserts the four rule IDs fire on the fixture.
5. Document the scanned extension list in `docs/cli-reference.md` ("Scan aspects").
6. Run `npm test`, `npm run lint`, `codefence scan --staged` (exit 0 required).
7. Move spec status `draft` → `in-progress`, update `specs/STATUS.md`, set issue #33 to In progress with a comment linking `spec.md`/`plan.md`/`tasks.md`.
8. On merge: status `complete`, move folder to `specs/complete/`, update STATUS.md, and note the rule-table extension in `specs/complete/006-secure-coding-rules/spec.md`.

## Backward Compatibility

No flag or config changes. Repositories with C/C++ files may see new findings where `codefence scan` previously exited 0 — intended security improvement, documented in the spec. Locked tests (`tests/severity.test.ts`, `tests/scanner.test.ts`, `tests/scanOutput.test.ts`, `tests/secretEngine.*.test.ts`, `tests/depsExtraction.test.ts`) must pass unchanged.

## Security Considerations

- False-positive risk on `system(`/`strcpy(` in comments/strings: rules stay line-based and conservative, matching shipped rule style; negatives covered in tests (`fgets`/`strncpy` must not match).
- Secret redaction in output applies unchanged to C/C++ findings (secret engine is untouched).
- Fixture values are fake; `examples/` remains in the default git-scan ignore prefixes, so the self-scan (`codefence scan --staged`) is unaffected.
