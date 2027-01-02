# Secret rules

Codefence combines bundled YAML rules, optional custom Semgrep-style YAML rules, and generic entropy detection. Findings are deduplicated and include confidence and evidence summaries.

## Built-in rules

The bundled pack is [`rules/secret/builtin.yml`](../rules/secret/builtin.yml). It covers common provider tokens, private keys, password-like assignments, and URI credentials. It is enabled by default; use `--secret-default-rules off` to disable the bundled YAML rules. Generic entropy and custom rules are configured separately.

The current pack is `1.0.0` (22 rules).

## Rule-pack versioning

Built-in rule-pack versions are independent of the npm package version reported by `codefence version`.

- **Major:** breaking rule removals/renames or detection/severity contract changes
- **Minor:** new rules or non-breaking detection additions
- **Patch:** regex, false-positive, metadata, or documentation fixes

By default, `default_rules_version` is null and Codefence uses the latest bundled pack. To select a pack explicitly:

```bash
codefence scan --staged --secret-default-rules-version 1.0.0
```

```bash
CODEFENCE_SECRET_DEFAULT_RULES_VERSION=1.0.0 codefence scan --staged
```

```yaml
secret:
  default_rules_version: "1.0.0"
```

The date-based pins `2026-05-25` and `2026-12-26` are retired and rejected. No historical snapshots or aliases are provided. Remove those pins or select a supported semantic version; see [Migration](migrating.md).

## Custom YAML rules

Codefence loads a Semgrep-style YAML subset from local files or directories. It does not implement every Semgrep feature.

```yaml
rules:
  - id: example-ci-deploy-token
    description: Example rule for CI deploy tokens
    message: Potential CI deploy token detected
    severity: ERROR
    metadata:
      confidence: high
      remediation: Store deploy tokens in your CI secret store.
    pattern-regex: '\bdeploy_[A-Za-z0-9]{20,}\b'
```

Load a rule file or a directory containing rule files:

```bash
codefence scan --paths src --secret-rules .codefence/rules/secrets
```

Rule `severity` accepts `critical`, `high`, `medium`, or `low`; Semgrep-style `ERROR`, `WARNING`, and `INFO` map to critical, medium, and low. Metadata can supply `confidence` and `remediation`.

The complete runnable example is in [`examples/rules/extra-secrets-bundle.yml`](../examples/rules/extra-secrets-bundle.yml), with instructions in [`examples/rules/README.md`](../examples/rules/README.md).

## Remote rule bundles

Download and cache a YAML bundle before scanning:

```bash
codefence scan --paths src \
  --secret-rules-update-url https://example.com/codefence-rules.yml \
  --secret-rules-refresh
```

Remote bundles are cached under `.codefence/cache/secret-rules/`. Use `--secret-rules-refresh` or `CODEFENCE_SECRET_RULES_REFRESH=1` to force a new download. `CODEFENCE_SECRET_RULES_CACHE_TTL` and `--secret-rules-cache-ttl` control the cache lifetime.

Only load rule bundles from sources you trust. A local demonstration using `http://127.0.0.1:8765` is available in [`examples/rules/README.md`](../examples/rules/README.md).

## Generic entropy detection

Generic `secret-high-entropy` detection supplements YAML rules for unknown credential formats. Defaults are:

- Entropy threshold: `4.2`
- Entropy mode: `normalized`
- Minimum candidate length: `12`
- Minimum confidence: `low`

Tune these with `--secret-entropy-threshold`, `--secret-entropy-mode`, `--secret-min-length`, and `--secret-min-confidence`, or their configuration equivalents.

In the default `normalized` mode, a candidate's Shannon entropy is normalized by its detected charset (hex, base32, base62, base64, or mixed) to the base64 scale (max 6.0 bits/char), so a full-entropy hex key scores 6.0 just like a full-entropy base64 token and is caught at the default `4.2` threshold. Raw Shannon entropy maxes at 4.0 for hex, which is why `--secret-entropy-mode absolute` (the previous behavior, kept for backward compatibility) cannot detect pure-hex secrets.

Generic entropy evaluates only token-like assignment values without whitespace. Natural-language prose, CSS declarations, math expressions, and JSX prose are not generic candidates. Specific YAML rules are unchanged, including password-assignment detection for values containing spaces.

Values that are clearly public metadata are skipped: URLs (`https://`, `ssh://`, `git+https://`, `registry+https://`) and path-only shorthand schemes such as `github:owner/repo/path`. These exclusions reject userinfo (`@`), query (`?`), and fragment (`#`), so credential-bearing URLs are still scanned.

If an unknown credential format containing whitespace must be detected, define an explicit YAML rule for that format rather than relying on generic entropy.

## Examples and expected findings

[`examples/secrets/`](../examples/secrets/) contains intentional fake credentials for testing rules. These commands are expected to exit 1:

```bash
codefence scan --paths examples/secrets
codefence scan --paths examples/secrets/fake-secrets.ts
```

Do not use intentional fixtures as a clean scan baseline.
