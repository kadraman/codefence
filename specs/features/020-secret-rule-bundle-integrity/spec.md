---
title: "Integrity verification for remote secret rule bundles"
id: 20
slug: "secret-rule-bundle-integrity"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/14"
area: secrets
related:
  - "specs/complete/007-semgrep-compatible-secret-engine/spec.md"
  - "specs/complete/002-config-and-environment/spec.md"
---

# Feature Specification: Integrity verification for remote secret rule bundles

## Summary

`--secret-rules-update-url` / `secret.rules_update_url` downloads a YAML rule bundle over HTTPS with no integrity check. Add pinned-hash and/or signature verification so a compromised or MITM'd bundle cannot inject scanning rules into every consumer.

## Problem Statement

A security scanner that downloads its own detection rules without verification is a supply-chain target: a tampered bundle could exfiltrate matched secrets via permissive rules, or silently disable detection.

## Proposed Solution

### Behavior (v1: pinned hash)

1. New config/CLI: `secret.rules_update_sha256: "<hex>"` / `--secret-rules-update-sha256 <hex>` — when set, the downloaded bundle must hash to this value or the scan fails (exit 2) without loading any rule from it.
2. Bundle server should publish a `SHA256SUMS`-style manifest; `codefence` can fetch `<url>.sha256` automatically when no pin is configured? No — v1 requires explicit pin OR signature; unauthenticated download stays allowed only with a loud warning (backward compat), documented as insecure.

### v2 (future): signatures

- minisign/cosign signature over the bundle (`rules_update_sig_url` + pinned public key in config). Verify before parse.

### CLI Surface / Config

- `--secret-rules-update-sha256 <hex>`, `CODEFENCE_SECRET_RULES_UPDATE_SHA256`, `secret.rules_update_sha256` in `codefence-config.yml`
- Error message must name the expected vs actual hash (actual hash of the *received* bundle, never of secrets)

## Implementation Plan

### Areas Touched

- `src/scan/secret/remoteRules.ts`, `src/scan/secret/rulesCache.ts`, `src/scan/repoConfig.ts`, `src/scan/parseOptions.ts`, `tests/secretEngine.remoteRules.test.ts`, `tests/repoConfig.test.ts`

### Step-by-Step Plan

1. Hash verification in remote bundle load path + config plumbing
2. Warning when remote URL configured without pin/signature
3. Tests: match, mismatch, missing pin
4. Docs (security page section)

### Backward Compatibility

Default unchanged (warn only); pinning is opt-in per repo. A future major may require pins.

### Security Considerations

This IS the security feature: fail closed on mismatch; never cache an unverified bundle; hashes logged, secrets never.

## Testing Strategy

- Unit: sha256 match/mismatch, env/config/CLI precedence, cache poisoning attempt (unverified bundle never cached)
- `npm test`, `npm run codefence`

## Implementation Checklist

- [ ] sha256 pin plumbing (CLI/env/config)
- [ ] verify-before-parse in remoteRules; fail closed
- [ ] warning when unpinned remote URL used
- [ ] tests
- [ ] `npm test`, `npm run codefence` pass; docs updated

## Future Enhancements

- minisign/cosign signatures + pinned keys
- Signed built-in bundle attestation
- Key rotation docs

## Open Questions

1. Auto-fetch `<url>.sha256` sidecar (TOFU) vs explicit pin only? (Recommend explicit pin only in v1.)
2. Should unpinned remote bundles become an error in a future major? (Recommend yes, documented.)

## References

- `src/scan/secret/remoteRules.ts`, `rulesCache.ts`, `specs/complete/002-config-and-environment/spec.md`
