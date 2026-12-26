---
title: "Additional built-in secret detection rules"
id: 15
slug: "secret-rules-expansion"
status: in-progress
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence/issues/9"
area: secrets
related:
  - "specs/complete/007-semgrep-compatible-secret-engine/spec.md"
---

# Feature Specification: Additional built-in secret detection rules

## Summary

Expand `rules/secret/builtin.yml` (currently 8 rules) with high-signal, low-false-positive rules for the most common credential types, shipped through the existing versioned rule-bundle mechanism.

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
2. Each rule: precise regex + entropy guard where applicable + `min_confidence` calibration + fixtures under `tests/fixtures/` (fake-looking values, consistent with `examples/README.md` push-protection guidance).
3. Ship as a new versioned bundle revision (bump `BUILTIN_SECRET_RULES_VERSION`); existing `--secret-default-rules-version` pins keep old behavior available.

### CLI Surface / Config

No new flags. `secret.default_rules_version` in `codefence-config.yml` selects the bundle version.

### Non-goals

- Generic "api-key = ..." detection beyond calibrated patterns (covered by `no-hardcoded-secret` entropy rule)
- Rules requiring network calls

## Implementation Plan

### Areas Touched

- `rules/secret/builtin.yml`, `src/scan/secret/types.ts` (version constant), `tests/secretEngine.builtinRules.test.ts`, new fixtures, `docs/` rule list if documented

### Step-by-Step Plan

1. Add rules in batches (cloud providers → chat/messaging → package registries → JWT/DB URIs), each batch with fixtures + tests
2. Calibrate entropy thresholds against fixture corpus (target: zero FPs on `examples/` and `tests/fixtures/`)
3. Bump bundle version; verify `--secret-default-rules-version` pinning still serves the old bundle
4. Update docs

### Backward Compatibility

New findings may appear on existing repos (that is the point). Users can pin the old bundle version or use suppressions (spec 016). npm/CLI surface unchanged.

### Security Considerations

Rules must not log matched secret values — findings keep redaction behavior of the engine. Fixtures must stay obviously fake to avoid GitHub push-protection friction.

## Testing Strategy

- Per-rule positive fixtures (match) and negative fixtures (no match: placeholders, docs examples, test doubles)
- Full-suite run over `examples/` to catch FPs
- `npm test`, `npm run codefence`

## Implementation Checklist

- [x] Cloud provider rules (AWS/GCP/Azure) — batch 1: `secret-aws-access-key-id`, `secret-aws-secret-access-key`, `secret-gcp-api-key`, `secret-gcp-oauth-client-secret`, `secret-azure-storage-account-key`; bundle version `2026-12-26`; zero FP on repo content
- [x] Messaging rules (Slack/Discord) — batch 2: `secret-slack-token`, `secret-slack-webhook`, `secret-discord-bot-token`
- [x] Registry/mail rules (npm/PyPI/SendGrid/Twilio) — batch 2: `secret-npm-token`, `secret-pypi-token`, `secret-sendgrid-api-key`, `secret-twilio-api-key`
- [x] JWT rule — batch 2: `secret-jwt`; plus `secret-github-fine-grained-pat`
- [x] DB connection strings — already covered by existing `secret-uri-credentials` (postgres/mongodb/mysql/redis schemes with `user:pass@`); coverage asserted in tests
- [ ] Fixtures + engine tests for each rule
- [ ] Bundle version bumped; pinning verified
- [ ] Zero FPs on examples/ and tests/fixtures/
- [ ] `npm test` and `npm run codefence` pass
- [ ] Docs updated

## Future Enhancements

- Community rule bundle channel (signed, per spec 020)
- Per-rule allowlists via suppressions file (spec 016)

## Open Questions

1. Bump the default bundle version in the same release, or ship new version opt-in first?
2. Should high-FP-prone rules (DB URIs) default to `medium` confidence so `--secret-min-confidence high` filters them?

## References

- `rules/secret/builtin.yml`, `src/scan/secret/*`, `tests/secretEngine.*.test.ts`
- Semgrep secret rule conventions (YAML schema already supported)
