---
title: "IaC and Data-Format Scanning (Terraform, SQL, TOML, XML, Dockerfile)"
id: 31
slug: "iac-data-format-scanning"
status: draft
authors: ["@kadraman"]
created: "2027-01-02"
updated: "2027-01-02"
issue: "https://github.com/kadraman/codefence/issues/36"
area: scan
---

# Feature Specification: IaC and Data-Format Scanning (Terraform, SQL, TOML, XML, Dockerfile)

Status values: `draft` | `specified` | `planned` | `in-progress` | `complete` | `superseded` | `wont-do` (see [specs/README.md](../../README.md)). `area` matches the `area:*` GitHub labels.

## Summary

High secret-leak-density formats — Terraform (`.tf`, `.tfvars`), SQL (`.sql`), TOML (`.toml`), XML (`.xml`), properties (`.properties`, `.cfg`), and `Dockerfile` — are not in `supportedExtensions`. This spec adds them so the language-agnostic secret engine and generic rules (e.g. `no-insecure-http`) cover IaC and data files. The existing `.env` basename special-case in `src/scanner.ts` is the pattern for `Dockerfile`.

## Problem Statement

- Cloud credentials in `.tf` files, DB passwords in `.sql` dumps, and tokens in XML/TOML configs currently pass `codefence scan` silently.
- No dependency manifests exist for these formats, so this spec is code/secret scanning only.

## Proposed Solution

### Behavior

1. Add `.tf`, `.tfvars`, `.sql`, `.toml`, `.xml`, `.properties`, `.cfg` to `supportedExtensions` in `src/scanner.ts`.
2. Add a basename rule for `Dockerfile` (and `Dockerfile.*` / `*.Dockerfile` basenames) mirroring the existing `baseName === ".env"` check in `shouldScanFile`.
3. The secret engine (`rules/secret/builtin.yml`) and generic rules (`no-insecure-http`, etc.) apply unchanged — no new format-specific code rules in this spec.
4. Findings use the existing `kind: "secret"` / `kind: "code"` model — no output changes.

### CLI Surface

No new flags.

### Config And Environment

No new config keys or env vars.

### Examples

```bash
npx codefence scan --paths infra/   # infra/main.tf with a hardcoded aws_secret_access_key now yields a secret finding
```

## Implementation Plan

### Areas Touched

- `src/scanner.ts` (`supportedExtensions` + `Dockerfile` basename rule)
- `tests/scanner.test.ts`
- `examples/` fixture (e.g. `examples/terraform/` with an intentional secret)
- `docs/` if a supported-file list is added

### Step-by-Step Plan

1. Add extensions + Dockerfile basename rule; unit-test `shouldScanFile` (including `Dockerfile`, `app.Dockerfile`, `Containerfile` if agreed).
2. Add `examples/` fixture with an intentional finding; wire into the examples test harness if present.
3. Run `npm test`, `npm run lint`, `npm run codefence`.

### Backward Compatibility

New findings may appear in repos with `.tf`/`.sql`/Dockerfiles (intended — these files commonly hold real credentials). No flag/config changes.

### Security Considerations

- This spec intentionally surfaces credentials in IaC/data files; output redaction must apply unchanged.
- Binary or huge data files: the existing binary/heavy-directory skips in the scanner apply as-is.
- Deps: not applicable.

## Testing Strategy

### Unit Tests

- `shouldScanFile` true for `.tf`, `.tfvars`, `.sql`, `.toml`, `.xml`, `.properties`, `.cfg`, `Dockerfile`, `app.Dockerfile`; false for `.md`, `.png`.

### Integration Tests

- `examples/` fixture scanned; expected secret finding fires; exit 1.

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
- [ ] Extensions + Dockerfile basename rule added in `src/scanner.ts`
- [ ] Tests added/updated
- [ ] `npm test` passes
- [ ] `npm run lint` passes
- [ ] `npm run codefence` passes
- [ ] User-facing docs updated

## Future Enhancements

- Format-specific rules (e.g. Terraform `aws_secret_key = "..."` literals) if the generic secret engine proves insufficient — separate spec.
- `Containerfile` (Podman) basename alongside `Dockerfile`.

## Open Questions

- Include `Containerfile` and `*.Dockerfile` variants in this spec or later?
- Should `.json` already covers `docker-compose` — no, compose is YAML (already covered). Confirm no overlap issues.

## References

- `src/scanner.ts`, `src/scan/ignorePaths.ts`
- Issue: https://github.com/kadraman/codefence/issues/36
