# Migration

Use this guide when upgrading Codefence in an application repository. The complete release history is in [`CHANGELOG.md`](../CHANGELOG.md).

## Upgrade the npm package

For an npm project:

```bash
npm install -D codefence@latest
npx codefence version
npx codefence scan --staged
```

To upgrade to a specific release:

```bash
npm install -D codefence@^0.3.0
```

For a global installation:

```bash
npm install -g codefence@latest
codefence version
```

Commit the updated `package.json` and lockfile after validating the scan. If you use `codefence install`, rerun it after upgrading to refresh managed AI-assistant instructions; unmanaged content outside the markers is preserved.

## Package versions versus rule-pack versions

`codefence version` reports the **npm package version**. `--secret-default-rules-version` selects the independent **built-in secret rule-pack version**. Do not use a rule-pack version as the npm dependency version.

By default, no rule-pack pin is set and Codefence uses the latest bundled pack.

## Upgrading to 0.3.0

Version 0.3.0 introduced semantic rule-pack versioning and changed generic entropy candidate selection.

### Retired date-based rule-pack pins

The pins `2026-05-25` and `2026-12-26` are rejected. No historical snapshots or aliases are provided.

Remove the old pin to use the latest pack, or select the current semantic pack explicitly:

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

The 0.3.0 package includes rule pack `1.0.0` with 22 rules.

### Generic entropy candidate precision

Generic `secret-high-entropy` detection now evaluates only token-like assignment values without whitespace. Natural-language prose, CSS declarations, math expressions, and JSX prose are no longer generic candidates.

Specific YAML rules are unchanged, including password-assignment detection for values containing spaces. If you relied on generic entropy for an unknown credential format containing whitespace, define an explicit YAML rule for that format. See [Secret rules](secret-rules.md).

### Removed `check-deps` command

`check-deps` has been removed. Use:

```bash
codefence scan --staged
```

Or select dependency scanning explicitly:

```bash
codefence scan --only deps --deps-scope tree
```

## Validate the upgrade

```bash
npx codefence version
npx codefence scan --staged
npx codefence scan --only deps --deps-scope tree
```

Review new findings before changing rules or severity settings. For errors caused by old pins or configuration, see [Troubleshooting](troubleshooting.md).
