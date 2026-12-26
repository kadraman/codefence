---
title: "SARIF output and GitHub code scanning upload"
id: 17
slug: "sarif-output-code-scanning"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/11"
area: output
related:
  - "specs/complete/004-output-formats/spec.md"
---

# Feature Specification: SARIF output and GitHub code scanning upload

## Summary

Add `--format sarif` (SARIF v2.1.0) alongside `table`/`json`, mapping the unified Finding schema and severities to SARIF, so findings can be uploaded to GitHub code scanning and shown in the repo Security tab.

## Problem Statement

Output formats are table and NDJSON only. Security tools are expected to integrate with GitHub code scanning (Security tab, PR annotations); without SARIF, codefence findings stay invisible to that workflow and every team hand-rolls a converter.

## Proposed Solution

### Behavior

1. `--format sarif` writes a SARIF v2.1.0 document to stdout (progress on stderr, like json mode).
2. Mapping:
   - `run.tool.driver.name` = `codefence`, version from `getVersion()`, `informationUri` = repo homepage
   - one `rule` per rule id with help text (from rule metadata / spec 019 explain content if present)
   - findings → `results[]` with `ruleId`, `level` (`error` for critical/high, `warning` for medium, `note` for low), `message.text`, `locations[0].physicalLocation` (uri relative to repo root, startLine/startColumn, snippet with redaction preserved)
   - suppressed findings (spec 016) → `suppressions: [{ kind: "inSource" }]` when inline, omitted with `suppressions` noted otherwise
3. `codefence scan --format sarif -o findings.sarif`? Keep stdout-only in v1; document `> findings.sarif` and the upload action flow:
   ```yaml
   - run: codefence scan --format sarif > findings.sarif
   - uses: github/code-scanning-action/upload-sarif@v3
     with: { sarif_file: findings.sarif }
   ```

### CLI Surface / Config

- `--format sarif` (extend the existing enum); `CODEFENCE_FORMAT=sarif`; `scan.format: sarif` in config.
- Exit codes unchanged (1 = findings present, including SARIF mode).

## Implementation Plan

### Areas Touched

- `src/scan/output.ts` (new sarif formatter), `src/scan/types.ts` (if rule metadata needs exposing), `src/scan/parseOptions.ts` (enum), `src/scan/repoConfig.ts` (format enum), `tests/scanOutput.test.ts`, `.github/workflows/` (dogfood job uploading SARIF on this repo's PRs)

### Step-by-Step Plan

1. SARIF document builder + severity/level mapping + tests against a fixture run
2. Wire `--format sarif` through parseOptions/config/env
3. Validate output with a SARIF validator in CI (e.g. `microsoft/sarif-vscode` or the code-scanning action itself)
4. Dogfood workflow + docs

### Backward Compatibility

Additive. `--format` validation error message updated to `table|json|sarif`.

### Security Considerations

SARIF `snippet` must keep the engine's redaction (never emit full secret values). Paths must be repo-relative (no absolute paths leaking usernames). Results contain findings only — no file contents beyond snippets.

## Testing Strategy

- Unit: SARIF structure, level mapping, redaction, suppression marking, empty-findings document
- Integration: run on `examples/`, validate with GitHub's upload action in a dogfood workflow
- `npm test`, `npm run codefence`

## Implementation Checklist

- [ ] SARIF v2.1.0 formatter in output.ts
- [ ] severity → SARIF level mapping
- [ ] `--format sarif` in CLI/env/config
- [ ] Redaction preserved in snippets
- [ ] Unit + integration tests; SARIF validated in CI
- [ ] Dogfood workflow uploads SARIF on PRs
- [ ] `npm test` and `npm run codefence` pass; docs updated

## Future Enhancements

- `codefence upload` command wrapping upload-sarif
- SARIF `baselineState` for new-vs-existing findings on PRs
- SARIF diff mode for PR annotations only

## Open Questions

1. `error` for high AND critical, or split (`error`=critical, `warning`=high)? GitHub treats error/warning/note; decide mapping and document.
2. Should SARIF include deps (OSV) findings as separate tool driver or same driver with rule ids prefixed (`deps/...`)?

## References

- SARIF v2.1.0 spec: https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html
- `github/code-scanning-action/upload-sarif`
- `src/scan/output.ts`, `specs/complete/004-output-formats/spec.md`
