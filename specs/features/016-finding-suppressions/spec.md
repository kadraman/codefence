---
title: "Suppressions for code and secret findings"
id: 16
slug: "finding-suppressions"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/10"
area: scan
related:
  - "specs/complete/003-finding-model/spec.md"
  - "specs/features/009-vulnerable-dependency-scanning-osv/spec.md"
---

# Feature Specification: Suppressions for code and secret findings

## Summary

Add first-class suppression mechanisms for `code` and `secret` aspect findings: inline `// codefence:ignore <rule-id>` comments and a `.codefenceignore` file. Dependency baselines are tracked separately (issue #5).

## Problem Statement

Broadening secret rules (spec 015) and secure-coding rules increases false positives. Today there is no way to say "this one is a test fixture / docs example / accepted" for code and secret findings, so users either disable whole aspects or ignore output.

## Proposed Solution

### Behavior

1. **Inline suppression**: a line comment containing `codefence:ignore <rule-id>` (optionally comma-separated ids, or `codefence:ignore` for all rules on that line) suppresses matching findings on that line. Works for `//`, `#`, `<!-- -->` comment styles per file type.
2. **File-level suppression**: `// codefence:ignore-file <rule-id>` at the top of a file suppresses that rule for the whole file.
3. **`.codefenceignore`** at repo root: gitignore-style path globs, each line optionally `path-glob  rule-id` (whitespace-separated) to scope to specific rules; bare glob suppresses all findings in matching files.
4. **Visibility**: suppressed findings are not silently dropped — scan output reports a suppressed count (table: dim line; json: `suppressed` array or count field; SARIF per spec 017 marks `suppressions`).
5. Precedence: inline > `.codefenceignore` > none. A finding suppressed by both reports once.

### CLI Surface / Config

- `--no-suppressions` flag to disable for debugging; `scan.suppressions: off` in `codefence-config.yml`.
- No change to default behavior other than honoring the new files/comments.

### Examples

```ts
// codefence:ignore no-hardcoded-secret
const EXAMPLE_KEY = "AKIAIOSFODNN7EXAMPLE"; // docs fixture
```

## Implementation Plan

### Areas Touched

- `src/scan/runner.ts` (post-filter pipeline), new `src/scan/suppressions.ts` (parser for comments + `.codefenceignore`), `src/scan/types.ts` (Finding gains optional `suppressed` handling), `src/scan/output.ts` (suppressed counts), comment-syntax map (new small module), `src/scan/repoConfig.ts` (config key)
- `tests/scanOutput.test.ts`, `tests/scanner.test.ts`, new `tests/suppressions.test.ts`

### Step-by-Step Plan

1. `.codefenceignore` parser + glob matching + tests
2. Inline comment detection per file type + tests
3. Wire into runner as a post-aspect filter; emit suppressed count in both output formats
4. Config key + `--no-suppressions`
5. Docs

### Backward Compatibility

Existing repos without ignore comments/files are unaffected. Repos that *contain* the literal `codefence:ignore` text will start suppressing — acceptable, documented.

### Security Considerations

Suppressions must not be usable to hide findings from CI while showing clean locally: suppression files are repo-committed and visible in output counts; audit via `--format json` `suppressed` field. Document that `.codefenceignore` is a review surface.

## Testing Strategy

- Unit: glob parsing, per-language comment detection, precedence, counts
- Integration: fixture repo with inline + file suppressions, table and json output
- `npm test`, `npm run codefence`

## Implementation Checklist

- [ ] `.codefenceignore` parsing + matching
- [ ] Inline `codefence:ignore` / `codefence:ignore-file` per comment style
- [ ] Runner post-filter + suppressed counts in table/json
- [ ] `--no-suppressions` + config key
- [ ] Tests (unit + integration fixtures)
- [ ] `npm test` and `npm run codefence` pass
- [ ] Docs updated (`docs/`, README)

## Future Enhancements

- Expiry dates on suppressions (`codefence:ignore <rule> until 2027-01-01`)
- Required justification string
- Auto-generate `.codefenceignore` entries via `codefence suppress <finding>`

## Open Questions

1. Should inline suppressions require the exact rule id (strict) or allow bare `codefence:ignore`? (Spec says both; strict is safer — decide.)
2. Should SARIF emit suppressed results with `suppressions` or omit them?

## References

- `src/scan/runner.ts`, `src/scan/output.ts`, `specs/complete/003-finding-model/spec.md`
- gitignore glob semantics (minimatch-style)
