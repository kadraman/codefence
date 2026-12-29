# Changelog

## 0.3.0 - 2026-12-29

### Breaking changes

- Built-in secret rule packs now use semantic versions independent of the npm package. The current pack is `1.0.0` with 22 rules. The date-based `2026-05-25` and `2026-12-26` pins are retired and rejected; no historical snapshots or aliases are provided.
- Generic `secret-high-entropy` detection now evaluates only token-like assignment values without whitespace. Natural-language prose, CSS declarations, math expressions, and JSX prose are no longer generic entropy candidates. Specific YAML rules are unchanged, including password-assignment detection for values containing spaces.

### Migration

Remove the old rule-pack version pin to use the latest pack, or select `1.0.0` explicitly.

CLI:

```bash
codefence scan --staged --secret-default-rules-version 1.0.0
```

Environment:

```bash
CODEFENCE_SECRET_DEFAULT_RULES_VERSION=1.0.0 codefence scan --staged
```

`codefence-config.yml`:

```yaml
secret:
  default_rules_version: "1.0.0"
```

Applications that relied on generic entropy detection for an unknown credential format containing whitespace must define an explicit YAML rule for that format.

### Release hardening

- Added end-to-end rule-pack migration tests for CLI flags, environment variables, and repository config files.
- Added regression coverage for the YAML, CSS, math-expression, and JSX entropy false positives reported in issues #22 and #23, plus positive controls for token and password detection.
- Extended the release workflow to smoke-test the default pack, the explicit `1.0.0` pin, and rejection of both retired date pins from the published artifact.
