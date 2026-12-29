---
title: "Additional built-in secret detection rules"
id: 15
slug: "secret-rules-expansion"
status: complete
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-29"
issue: "https://github.com/kadraman/codefence/issues/9"
area: secrets
related:
  - "specs/complete/007-semgrep-compatible-secret-engine/spec.md"
---

# Feature Specification: Additional built-in secret detection rules

## Summary

Expand `rules/secret/builtin.yml` from 8 to 22 rules with high-signal, low-false-positive rules for the most common credential types, shipped through semantic rule-pack versioning.

**Implementation status (2026-12-29):** complete. The current `1.0.0` rule pack contains 22 rules and is the only accepted built-in version. The date-based `2026-05-25` and `2026-12-26` pins are retired and rejected with migration guidance; no historical snapshots or aliases are shipped. This semantic-version and retired-pin policy is introduced after v0.2.0 for npm 0.3.0.

## Problem Statement

The built-in bundle covers only GitHub/GitLab/Stripe tokens, bearer tokens, private keys, password assignments, URI credentials, and a generic entropy rule. Real repos leak AWS/GCP/Azure keys, Slack/Discord webhooks, npm/PyPI tokens, JWTs, and database connection strings — none of which are caught today.

## Proposed Solution

### Behavior

1. Add rules to `rules/secret/builtin.yml` for (priority order):
   - AWS access key ID (`AKIA...`) + secret access key pattern
   - GCP API key (`AIza...`), Azure client secret
   - Slack tokens (`xoxb-`, `xoxp-`) and webhooks (`hooks.slack.com/services/T.../B...`)
   - Discord tokens/webhooks, Twilio (`SK...`), SendGrid (`SG....`), npm (`npm_...`), PyPI (`pypi-...`)
   - JWTs (`eyJ...` header-payload-signature)
   - Database connection strings with embedded credentials (`postgres://user:pass@...`, `mongodb+srv://...`, `mysql://...`, `redis://...`)
2. Each rule: precise regex + entropy guard where applicable + `min_confidence` calibration + fake-looking fixtures generated in `tests/secretEngine.*.test.ts` so literal provider tokens are not committed.
3. Assign an independent semantic rule-pack version through `BUILTIN_SECRET_RULES_VERSION`; retired date-based pins are rejected rather than preserved as selectable behavior.

### CLI Surface / Config

No new flags. `secret.default_rules_version` in `codefence-config.yml` and `--secret-default-rules-version` accept the current semantic pin, `1.0.0`. An unset version selects the latest pack. Both date-based pins and unknown versions fail with the supported version and instructions to remove the pin.

### Rule-Pack Versioning

Rule-pack versions are independent of the npm package version and use `major.minor.patch`:

- **Major:** breaking rule removals/renames or detection/severity contract changes.
- **Minor:** new rules or non-breaking detection additions.
- **Patch:** regex, false-positive, metadata, or documentation fixes.

The first semantic rule-pack release is `1.0.0`, containing the current 22 rules. Date-based versions are not mapped into this sequence and are not accepted as aliases.

### Non-goals

- Generic "api-key = ..." detection beyond calibrated patterns (covered by `no-hardcoded-secret` entropy rule)
- Rules requiring network calls
- Backward compatibility for retired date-based rule packs

## Implementation Plan

### Areas Touched

- `rules/secret/builtin.yml`, `src/scan/secret/types.ts`, `src/scan/secret/builtinRules.ts`, `src/scan/secret/ruleLoader.ts`, `tests/secretEngine.builtinRules.test.ts`, provider-rule tests, and user-facing docs

### Step-by-Step Plan

1. Add rules in batches (cloud providers → chat/messaging → package registries → JWT/DB URIs), each batch with fixtures + tests
2. Calibrate entropy thresholds against fixture corpus (target: zero FPs on `examples/` and `tests/fixtures/`)
3. Assign a semantic rule-pack version and reject retired date pins with migration guidance
4. Update docs

### Compatibility and Migration

New findings may appear on existing repos when using the default latest bundle (that is the point). Retired date-based packs are intentionally unsupported: users with `2026-05-25` or `2026-12-26` pins must remove the pin to use the latest pack or select `1.0.0`. No historical bundle snapshots or date-based aliases are provided. Granular false-positive handling is tracked separately in spec 016.

### Security Considerations

Rules must not log matched secret values — findings keep redaction behavior of the engine. Fixtures must stay obviously fake to avoid GitHub push-protection friction. Retiring the limited eight-rule pack avoids offering a selectable configuration with substantially weaker credential coverage.

## Testing Strategy

- Per-rule positive fixtures (match) and negative fixtures (no match: placeholders, docs examples, test doubles)
- Full-suite run over `examples/` to catch FPs
- `npm test`, `npm run codefence`

## Implementation Checklist

- [x] Cloud provider rules (AWS/GCP/Azure) — batch 1: `secret-aws-access-key-id`, `secret-aws-secret-access-key`, `secret-gcp-api-key`, `secret-gcp-oauth-client-secret`, `secret-azure-storage-account-key`; rule-pack version `1.0.0`; zero FP on repo content
- [x] Messaging rules (Slack/Discord) — batch 2: `secret-slack-token`, `secret-slack-webhook`, `secret-discord-bot-token`
- [x] Registry/mail rules (npm/PyPI/SendGrid/Twilio) — batch 2: `secret-npm-token`, `secret-pypi-token`, `secret-sendgrid-api-key`, `secret-twilio-api-key`
- [x] JWT rule — batch 2: `secret-jwt`; plus `secret-github-fine-grained-pat`
- [x] DB connection strings — already covered by existing `secret-uri-credentials` (postgres/mongodb/mysql/redis schemes with `user:pass@`); coverage asserted in tests
- [x] Fixtures + engine tests for each rule — runtime-generated positive and near-miss fixtures in `tests/secretEngine.builtinCloudRules.test.ts` and `tests/secretEngine.builtinProviderRules.test.ts`
- [x] Semantic version assigned; retired pins rejected — `1.0.0` is the only accepted built-in version, with tests for the default, explicit semantic pin, both retired dates, and unknown versions
- [x] Zero FPs on examples/ and tests/fixtures/ — explicit 2026-12-29 scan found zero findings from the 14 new provider rules across `examples/` and `tests/`
- [x] `npm test` and `npm run codefence` pass — 207 tests, lint, and self-scan passed on 2026-12-29
- [x] Docs updated — `README.md` and `examples/codefence-config.yml.example` document semantic versioning, the current pin, and retired date pins

## Future Enhancements

- Community rule bundle channel (signed, per spec 020)
- Per-rule allowlists via suppressions file (spec 016)

## Resolved Questions

1. **Default bundle timing and compatibility:** the 22-rule bundle became the default in v0.2.0 under a date-based pin. The final policy uses semantic version `1.0.0` only and intentionally provides no backward compatibility for either date-based pin.
2. **Should the limited eight-rule pack remain selectable?** No. Its substantially weaker coverage creates false-confidence risk; granular suppressions are the preferred false-positive escape hatch.
3. **DB URI confidence:** existing `secret-uri-credentials` behavior remains unchanged because this spec adds no new DB URI rule. Any confidence tuning requires separate specified behavior work.

## References

- `rules/secret/builtin.yml`, `src/scan/secret/*`, `tests/secretEngine.*.test.ts`
- Semgrep secret rule conventions (YAML schema already supported)
