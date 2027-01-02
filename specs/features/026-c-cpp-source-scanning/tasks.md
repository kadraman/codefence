---
spec: 026-c-cpp-source-scanning
issue: "https://github.com/kadraman/codefence/issues/33"
status: in-progress
---

# Tasks: C/C++ Source Scanning (spec 026)

Ordered, checkable units with repo paths. Plan detail in `plan.md`; behavior contract in `spec.md`.

- [x] Add `.c`, `.h`, `.cpp`, `.cc`, `.cxx`, `.hpp`, `.hh`, `.ipp` to `supportedExtensions` — `src/scanner.ts`
- [x] Add rules `no-gets`, `no-unsafe-str-fn`, `no-system-popen`, `no-exec-family` — `src/rules/index.ts`
- [x] Unit test: `shouldScanFile` accepts new extensions, rejects `.md`/`.o` — `tests/scanner.test.ts`
- [x] Unit test: temp `.c` file fires all four rule IDs; `fgets`/`strncpy` lines do not fire — `tests/scanner.test.ts`
- [x] Integration test: `examples/code/unsafe.c` produces all four rule IDs — `tests/scanner.test.ts`
- [x] Add intentional-findings fixture `examples/code/unsafe.c` + document in `examples/README.md`
- [x] Document scanned extension list — `docs/cli-reference.md` ("Scan aspects")
- [x] Keep self-scan clean: build trigger strings by concatenation in `tests/scanner.test.ts` (repo precedent: 59200d9) and avoid literal call patterns in rule descriptions — `src/rules/index.ts`, `tests/scanner.test.ts`
- [x] `npm test` passes (210 tests, incl. 3 new)
- [x] `npm run lint` passes (`tsc --noEmit`)
- [x] `codefence scan --staged` exits 0
- [x] Scope C/C++ rules to C/C++ extensions via `Rule.extensions` (PR #40 review finding: Ruby `gets`/`sprintf` false positives) + `.rb` regression test — `src/types.ts`, `src/rules/index.ts`, `src/scanner.ts`, `tests/scanner.test.ts`
- [x] Spec status `draft` → `in-progress` in `specs/features/026-c-cpp-source-scanning/spec.md` and `specs/STATUS.md`
- [x] GitHub issue #33 set to In progress with plan/tasks links
- [ ] On merge: move folder to `specs/complete/`, set status `complete` in spec + STATUS.md, note rule-table extension in `specs/complete/006-secure-coding-rules/spec.md`
- [ ] File follow-up issue for C/C++ deps (vcpkg/conan/CMake via custom provider) — listed under Future Enhancements in `spec.md`
