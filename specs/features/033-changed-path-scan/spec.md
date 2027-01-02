---
title: "Changed-Path Scan Mode (`--changed`) + Guardrail Template Fix"
id: 33
slug: "changed-path-scan"
status: in-progress
authors: ["@kadraman"]
created: "2027-01-02"
updated: "2027-01-02"
issue: "https://github.com/kadraman/codefence/issues/31"
area: scan
related:
  - "specs/complete/005-scan-orchestrator/spec.md"
  - "specs/complete/011-ai-assistant-install/spec.md"
---

# Feature Specification: Changed-Path Scan Mode (`--changed`)

Status values: `draft` | `specified` | `planned` | `in-progress` | `complete` | `superseded` | `wont-do` (see [specs/README.md](../../README.md)). `area` matches the `area:*` GitHub labels.

## Summary

`codefence scan --staged` covers only `git diff --cached`, and the default `codefence scan` covers only unstaged tracked changes (`git diff`); both omit untracked files. The installer-generated AI guardrails require only `--staged`, so a scan can exit 0 without ever scanning the task's unstaged or untracked changes (issue #31, severity High). This spec adds a native `--changed` scan mode that covers **every task-changed path** — staged, unstaged, and untracked — with space-safe path parsing, and updates the installed guardrail templates to require it.

## Problem Statement

From issue #31 (codefence 0.3.0):

- `--staged` selects `git diff --cached` → unstaged and untracked files omitted; unrelated staged files may be scanned instead.
- default `codefence scan` selects `git diff` → staged and untracked files omitted.
- only explicit `--paths` reads the filesystem and includes untracked files, but the generated instructions do not require it.
- The installed guardrail block (`templates/ai/AGENTS.md`, `codefence-guardrails.fragment.md`, `codefence-guardrails.mdc`) instructs agents to run only `codefence scan --staged` until exit 0, giving false assurance that task changes were reviewed.

## Proposed Solution

### 1. New CLI flag `--changed`

`codefence scan --changed` selects the union of:

1. `git diff --name-only -z --diff-filter=ACMRTUXB HEAD` — staged **and** unstaged tracked changes vs HEAD (falls back to `--cached` when the repo has no commits yet, i.e. `git rev-parse --verify HEAD` fails).
2. `git ls-files --others --exclude-standard -z` — untracked files that are not git-ignored.

Results are deduplicated and sorted. `-z` (NUL-separated) parsing makes filenames with spaces (and other special characters) safe; this also replaces the newline-splitting in the existing `getChangedFiles` so `--staged`/default modes gain the same safety.

### 2. Semantics and precedence

- `--paths` still wins when present (unchanged behavior: explicit paths are read from the filesystem and bypass git mode selection).
- `--staged` and `--changed` are **mutually exclusive** in one invocation → usage error (exit 2) with a clear message.
- Default (no flag) behavior is unchanged: unstaged tracked changes only.
- Dependency-manifest discovery gets equivalent coverage for free: the `deps` aspect and the manifest trigger (`hasDependencyFileChanges`) both consume `context.files`, which `--changed` populates with the full changed set — including untracked `package.json`-style manifests. `--deps-scope tree` is unchanged.
- `ScanOptions.changed` is **optional** (`changed?: boolean`) so existing programmatic constructions of `ScanOptions` (hooks, tests) keep compiling; `parseScanArgv` always sets it.

### 3. Installer guardrail templates

All three templates (`templates/ai/AGENTS.md`, `templates/ai/codefence-guardrails.fragment.md`, `templates/ai/codefence-guardrails.mdc`) and the repo's own installed copy (`.cursor/rules/codefence-guardrails.mdc`, kept in sync by `tests/templates.test.ts`) change the required check to:

1. Run `codefence scan --changed` (scans staged, unstaged, and untracked changes; or `npm run codefence` if that script runs the same scan).
2. Fix any findings (dependency manifests in the change set also trigger vulnerability checks).
3. Repeat until `codefence scan --changed` exits 0.
4. As an additional check, run `codefence scan --staged` and repeat until it exits 0.

The pre-commit hook (`codefence pre-commit` → `scan --staged`) is unchanged — staging is the correct gate at commit time.

### 4. CLI surface

- `codefence scan --changed` — new boolean flag, listed in `scan --help` with the mutual-exclusion note.
- No new config keys or env vars in this spec (CLI-only; repo policy requires a separate spec for config surface).
- Exit codes unchanged (0 no findings, 1 findings, 2 usage).

## Implementation Plan

### Areas touched

- `src/git.ts` — NUL-safe `gitOutputLines` helper; `getChangedFiles(staged)` reuses it with `-z`; new `getAllChangedFiles()` (diff vs HEAD + `ls-files --others --exclude-standard`, dedupe + sort, no-HEAD fallback).
- `src/scan/types.ts` — `ScanOptions.changed?: boolean`.
- `src/scan/parseOptions.ts` — parse `--changed`, reject `--staged --changed` together, help text + example.
- `src/scan/runner.ts` — `buildScanContext`: paths > `changed` (`getAllChangedFiles()`) > `staged`/default (`getChangedFiles`).
- `templates/ai/AGENTS.md`, `templates/ai/codefence-guardrails.fragment.md`, `templates/ai/codefence-guardrails.mdc`, `.cursor/rules/codefence-guardrails.mdc` — guardrail block requires `--changed` (+ `--staged` additional check).
- `docs/cli-reference.md`, `docs/AI-ASSISTANTS.md`, `docs/getting-started.md`, `README.md` — document `--changed`; npm-script examples for agents use `codefence scan --changed`.
- `CHANGELOG.md` — Unreleased entry (issue #31, spec 033).
- Tests: `tests/git.test.ts` (new), `tests/scanOptions.test.ts` (flag parsing + mutual exclusion), `tests/scanChanged.test.ts` (new; `buildScanContext` coverage end-to-end in a temp git repo), template sync already covered by `tests/templates.test.ts`.

### Testing

- Temp git repo with: one staged file, one unstaged tracked modification, one untracked file, one file with a space in the name, one deleted file, one git-ignored untracked file, and a clean-worktree case.
  - `getAllChangedFiles()` returns staged + unstaged + untracked (incl. space filename); excludes deleted and ignored; empty array on a no-change worktree.
  - `getChangedFiles(true)` / `getChangedFiles(false)` unchanged in meaning (staged-only / unstaged-only).
  - `buildScanContext({ ...parseScanArgv(["--changed"]) })` in that repo yields the full set; `resolveAspects` auto-includes `deps` when an untracked manifest (e.g. `package.json`) is in the changed set.
- `parseScanArgv(["--changed"]).changed === true`; `parseScanArgv(["--staged", "--changed"])` throws.
- `npm test`, `npm run lint`, `npm run test:docs`, `codefence scan --staged` (and `codefence scan --changed`) exit 0.

## Security considerations

- `--changed` widens the scanned set (more findings possible in existing repos) — intended; document in CHANGELOG.
- Untracked enumeration honors `.gitignore` (`--exclude-standard`), so `node_modules/`/`dist/` stay out; git-scan ignored prefixes still apply in the `code` aspect.
- NUL-delimited parsing avoids shell-splitting and path-quoting bugs on filenames with spaces/special characters.

## Out of scope (future specs)

- `CODEFENCE_CHANGED` env var / `scan.changed` config key.
- Distinguishing "task-changed" from unrelated staged files (not mechanically possible; `--changed` intentionally over-includes, which is the safe direction).
- Changing the pre-commit hook or background scanner modes.

## Implementation checklist

- [x] `src/git.ts`: `-z` parsing (whitespace/backslashes in filenames preserved — no trimming, backslash normalization only on Windows) + `getAllChangedFiles()` with no-HEAD fallback; all git discovery runs at the repository root (root path stripped of only git's line ending) and returns paths relative to the caller's cwd (PR #45 review findings 1–4)
- [x] `src/scan/types.ts` + `src/scan/parseOptions.ts`: optional `changed`, mutual exclusion, help text
- [x] `src/scan/runner.ts`: `buildScanContext` precedence paths > changed > staged/default
- [x] Templates + `.cursor/rules/codefence-guardrails.mdc` updated to require `--changed`
- [x] Docs (`docs/cli-reference.md`, `docs/AI-ASSISTANTS.md`, `docs/getting-started.md`, `README.md`) + `CHANGELOG.md`
- [x] Tests: `tests/git.test.ts`, `tests/scanChanged.test.ts`, `tests/scanOptions.test.ts` additions
- [x] `npm test`, `npm run lint`, `npm run test:docs`, `codefence scan --staged` pass
- [x] Issue #31 updated (spec link comment, In progress); on merge: status `complete`, move to `specs/complete/`

## References

- Issue: https://github.com/kadraman/codefence/issues/31
- `src/git.ts`, `src/scan/runner.ts`, `src/scan/parseOptions.ts`, `src/scan/types.ts`
- `templates/ai/`, `src/install/assistantRules.ts`
- [specs/complete/005-scan-orchestrator/spec.md](../../complete/005-scan-orchestrator/spec.md), [specs/complete/011-ai-assistant-install/spec.md](../../complete/011-ai-assistant-install/spec.md)
