---
title: "Charset-Aware Secret Entropy"
id: 24
slug: "charset-aware-entropy"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence/issues/20"
area: secrets
---

# Feature Specification: Charset-Aware Secret Entropy

Status values: `draft` | `specified` | `planned` | `in-progress` | `complete` | `superseded` | `wont-do` (see [specs/README.md](../../README.md)). `area` matches the `area:*` GitHub labels.

## Summary

The entropy-based secret detector currently compares raw Shannon entropy (bits/char) against a single absolute threshold (default 4.2). Shannon entropy is bounded by the candidate's alphabet size — hex maxes at log2(16) = 4.0, base32 at ~5.0, base64 at ~6.0 — so pure-hex secrets (32/40/64-char hex keys, MD5/SHA-style tokens) can never reach 4.2 and are only detected when a regex rule happens to match. This spec makes entropy detection charset-aware so the threshold means the same thing for every alphabet.

## Problem Statement

- `src/scan/secret/entropy.ts` flags a quoted assignment value only when `shannonEntropy(value) >= options.entropyThreshold` (default 4.2).
- A 40-char random hex string has maximum entropy 4.0 < 4.2 — it is **never** flagged by entropy, regardless of length.
- Base32 secrets (~5.0 max) sit barely above the default threshold and are flaky.
- Users cannot fix this by raising/lowering `--secret-entropy-threshold`: lowering it floods base64 detection with false positives; raising it misses hex entirely.

## Proposed Solution

Detect the candidate value's charset and score entropy **normalized to the base64 scale** (max 6.0 bits/char):

```
normalized = shannonEntropy(value) / log2(alphabetSize(value)) * 6.0
```

Flag when `normalized >= entropyThreshold`. The existing `--secret-entropy-threshold` (default 4.2) keeps its meaning on the normalized scale, so a full-entropy hex string scores 6.0 and a full-entropy base64 string also scores 6.0.

### Behavior

- Charset detection on the candidate value (longest-match alphabet wins):
  - `hex`: `^[0-9a-fA-F]+$` → alphabet 16 (log2 = 4.0)
  - `base32`: `^[A-Z2-7=]+$` (case-insensitive) → alphabet 32 (log2 = 5.0)
  - `base64`: `^[A-Za-z0-9+/=]+$` → alphabet 64 (log2 = 6.0)
  - `base62`/alnum: `^[A-Za-z0-9]+$` → alphabet 62 (log2 ≈ 5.95)
  - otherwise: treat as base64-scale (current behavior) so mixed punctuation strings are unchanged.
- `minLength` (default 12) applies to the raw candidate length, unchanged.
- Severity mapping stays relative to the threshold: +1.0 → critical, +0.6 → high, else medium — now computed from the normalized score.
- Evidence string reports both raw and normalized entropy plus detected charset, e.g. `token-like string length=40 entropy=4.00 normalized=6.00 charset=hex`.
- Backward compatibility: `--secret-entropy-mode <normalized|absolute>` (default `normalized`), `CODEFENCE_SECRET_ENTROPY_MODE`, and `secret.entropy_mode` in `codefence-config.yml`. `absolute` reproduces today's behavior exactly.

### CLI Surface

- `codefence scan --secret-entropy-mode normalized|absolute` (default `normalized`)
- Existing `--secret-entropy-threshold`, `--secret-min-length`, `--secret-min-confidence` unchanged in name; threshold now interpreted on the normalized scale unless mode is `absolute`.

### Config And Environment

- `secret.entropy_mode: normalized|absolute` in `codefence-config.yml`
- `CODEFENCE_SECRET_ENTROPY_MODE`
- Precedence unchanged: CLI flags > env vars > config file > built-in defaults.

### Examples

```bash
# hex API key in a config file is now caught by entropy, not just by rules
codefence scan --paths config
# reproduce pre-024 behavior
codefence scan --paths config --secret-entropy-mode absolute
```

## Implementation Plan

### Areas Touched

- `src/scan/secret/entropy.ts` — add `detectCharset` + `normalizedEntropy`, new `entropyMode` option, rule-definition scoping (see below)
- `src/scan/secret/types.ts` — `SecretScanOptions.entropyMode`, new default constant
- `src/scan/secret/config.ts` — parse `entropy_mode` from env/config
- `src/cli.ts` — `--secret-entropy-mode` flag and help text
- `tests/secretEngine.entropy*.test.ts` — hex/base32/base64 candidates at known entropy levels; mode flag; evidence format
- `README.md`, `examples/codefence-config.yml.example` — document the flag, env var, config key, and the normalized default

### Rule-Definition Scoping (from PR #19 review)

Pattern-definition keys (`pattern`, `patterns`, `pattern-regex`, `pattern-either`) are benign **only inside recognized rule-definition files** — a YAML file with a top-level `rules:` list containing `- id:` entries — not in arbitrary application code or config. Implemented in `entropy.ts` via a per-file structural check; covered by regression tests.

### Out of Scope (future specs)

- Keyword-proximity boosting (lower threshold near `secret`/`token`/`apikey` keywords)
- Sliding-window entropy for secrets embedded in long strings
- Per-rule entropy stanzas in YAML rule definitions
- Audited inline suppressions (covered by spec 016)

## Testing

- Unit: charset detection for hex/base32/base64/base62/mixed; normalized scores at known entropy levels (e.g. 40-char all-distinct hex → normalized 6.0; 40-char with 20 distinct hex chars → normalized 5.0).
- Integration: `examples/secrets`-style fixture with a hex secret flagged under default mode, not flagged under `--secret-entropy-mode absolute` (pre-024 behavior).
- Regression: high-entropy `pattern` literal outside a rule file is detected; inside a rule bundle it is not.
- `npm test`, `npm run lint`, and `codefence scan --staged` must pass.

## References

- `src/scan/secret/entropy.ts`, `src/scan/secret/engine.ts`
- Issue: https://github.com/kadraman/codefence/issues/20
- Related: spec 007 (secret engine), spec 015 (rule bundle expansion), spec 016 (suppressions), spec 019 (explain findings — entropy breakdown display)
