---
title: "Simplified CLI UX — grouped help, --json alias, config JSON Schema, codefence doctor"
id: 22
slug: "cli-ux-simplification"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/16"
area: cli
related:
  - "specs/complete/001-cli-and-commands/spec.md"
  - "specs/complete/002-config-and-environment/spec.md"
---

# Feature Specification: Simplified CLI UX

## Summary

`codefence scan` exposes 24 flags, ~20 `CODEFENCE_*` env vars, and `codefence-config.yml` — powerful but intimidating, and the 4-layer precedence (spec 002) causes "works on my machine" drift. Simplify the *experience* without removing or renaming any existing flag (backward compatible).

## Problem Statement

New users can't tell which flags matter; the same setting exists as flag + env var + config key; and there is no way to see the *effective* resolved configuration.

## Proposed Solution

### Behavior

1. **Grouped help**: `scan --help` sections — "Common" (`--staged`, `--paths`, `--only`, `--skip`, `--format`, `--quiet`, `--verbose`, `-h`), "Dependencies" (`--deps-*`), "Secrets" (`--secret-*`), plus the existing config/env reference. `--help-advanced`? Not needed if grouped; keep single help, grouped. (Decide: grouped single help.)
2. **`--json` alias** for `--format json` (both accepted everywhere format is).
3. **JSON Schema for `codefence-config.yml`**: publish `schemas/codefence-config.schema.json` in the package + `$schema` pointer in `examples/codefence-config.yml.example`; editors then validate/autocomplete.
4. **`codefence doctor`**: prints environment check (CLI on PATH, git present, node version vs engines), the effective resolved config per key with its *source* (CLI > env > config > default, per spec 002), cache locations, and rule bundle versions in use. Read-only, exit 0 unless a hard problem (missing CLI/git) → exit 2.

### CLI Surface

- New subcommand `doctor`; new alias `--json`; help text regrouped. No removals/renames.

### Config And Environment

- `$schema` key support note: config loader must ignore unknown keys gracefully (already does? verify — `$schema` should be explicitly allowed/ignored).

## Implementation Plan

### Areas Touched

- `src/scan/parseOptions.ts` (help text grouping, `--json` alias), `src/cli.ts` (doctor subcommand), new `src/doctor.ts`, `src/scan/repoConfig.ts` (track value sources for doctor; allow `$schema`), `schemas/codefence-config.schema.json` (new, shipped in `files`), `examples/codefence-config.yml.example`, `tests/scanOptions.test.ts`, new `tests/doctor.test.ts`, `tests/repoConfig.test.ts`

### Step-by-Step Plan

1. repoConfig: record source of each resolved value (no behavior change) + allow `$schema`
2. `codefence doctor` rendering (env + effective config + sources + caches)
3. `--json` alias + grouped help
4. JSON schema generation (hand-write v1, keep in sync with spec 002; later: generate from types)
5. Tests + docs

### Backward Compatibility

Fully additive. Help text changes are safe. `--format json` keeps working.

### Security Considerations

`doctor` must not print secret values from env (e.g. tokens) — mask any env var whose name contains KEY/TOKEN/SECRET. Config dump shows structure, not credential values.

## Testing Strategy

- Unit: alias parsing, source tracking, doctor masking, schema validity (validate example config against schema in a test)
- Integration: `codefence doctor` in fixture repo with flag+env+config set
- `npm test`, `npm run codefence`

## Implementation Checklist

- [ ] value-source tracking in repoConfig
- [ ] `codefence doctor` (+ masking)
- [ ] `--json` alias
- [ ] grouped `--help`
- [ ] JSON schema + `$schema` in example + schema test
- [ ] tests; `npm test`, `npm run codefence` pass; docs updated

## Future Enhancements

- Config presets (`--preset ci`)
- `codefence init` scaffolding config + hooks
- Deprecation path for rarely-used flags (never remove in v1)

## Open Questions

1. Hand-written schema vs generated from TS types? (Hand-write v1; generation is a follow-up.)
2. Should `doctor` also run a tiny self-scan as a smoke test? (Nice-to-have; keep doctor read-only in v1.)

## References

- `src/scan/parseOptions.ts`, `src/scan/repoConfig.ts`, `specs/complete/002-config-and-environment/spec.md`, `examples/codefence-config.yml.example`
