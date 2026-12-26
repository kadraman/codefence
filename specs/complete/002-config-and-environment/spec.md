---
title: "Config and Environment"
id: 2
slug: "config-and-environment"
status: complete
authors: ["@kadraman"]
created: "2026-12-25"
updated: "2026-12-26"
issue: _none_
area: config
---

## Summary

Load repository defaults from `codefence-config.yml` (version 1 schema), merge with `CODEFENCE_*` environment variables and CLI flags.

## Problem Statement

Teams need repo-level defaults without wrapping every CLI flag. Agents also set env vars in CI. Precedence bugs cause "works on my machine" scan drift.

## Precedence

1. CLI flags
2. Environment variables (`CODEFENCE_*`)
3. `codefence-config.yml` at repo root (cwd only)
4. Built-in defaults

## Schema (`version: 1`)

```yaml
version: 1
scan:
  aspects: [code]
  format: table          # table | json
  quiet: false
  verbose: false
paths:
  git_ignored_prefixes: []
deps:
  provider: osv
  provider_url: null
  refresh: false
  cache_ttl: 24h
  timeout: 15s
  http2: auto
  scope: changed
secret:
  rules: []
  default_rules: on
  default_rules_version: null
  rules_update_url: null
  rules_refresh: false
  rules_cache_ttl: 24h
  entropy_threshold: 4.2
  min_length: 12
  min_confidence: low
```

## Environment Variables

- `CODEFENCE_ASPECTS`, `CODEFENCE_ONLY`, `CODEFENCE_SKIP`
- `CODEFENCE_FORMAT`, `CODEFENCE_QUIET`, `CODEFENCE_VERBOSE`
- `CODEFENCE_GIT_IGNORED_PREFIXES`
- `CODEFENCE_DEPS_PROVIDER`, `CODEFENCE_DEPS_PROVIDER_URL`, `CODEFENCE_DEPS_REFRESH`
- `CODEFENCE_DEPS_CACHE_TTL`, `CODEFENCE_DEPS_TIMEOUT`, `CODEFENCE_DEPS_HTTP2`, `CODEFENCE_DEPS_SCOPE`
- `CODEFENCE_SECRET_RULES`, `CODEFENCE_SECRET_DEFAULT_RULES`, `CODEFENCE_SECRET_DEFAULT_RULES_VERSION`
- `CODEFENCE_SECRET_RULES_UPDATE_URL`, `CODEFENCE_SECRET_RULES_REFRESH`, `CODEFENCE_SECRET_RULES_CACHE_TTL`
- `CODEFENCE_SECRET_ENTROPY_THRESHOLD`, `CODEFENCE_SECRET_MIN_LENGTH`, `CODEFENCE_SECRET_MIN_CONFIDENCE`

Boolean env parsing: truthy `1|true|on|yes` (case-insensitive).

## Local State Directories

| Path | Purpose |
|------|---------|
| `.codefence/cache/code/` | Background code findings cache |
| `.codefence/cache/deps/` | OSV result cache |
| `.codefence/cache/secret-rules/` | Remote rule bundles |
| `.codefence/debounce.json` | Background scan debounce |

`codefence install` ensures `.codefence/` is gitignored.

## Implementation

- **Config loader:** `src/scan/repoConfig.ts`
- **Example:** `examples/codefence-config.yml.example`

## Testing

- `tests/repoConfig.test.ts`

## References

- `src/scan/repoConfig.ts`, `examples/codefence-config.yml.example`
