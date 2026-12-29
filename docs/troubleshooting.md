# Troubleshooting

## Understand exit codes

- **0:** no findings, or a non-scan command succeeded.
- **1:** findings were detected. The scan itself completed; review the findings rather than treating this as a crash.
- **2:** usage or configuration was invalid. Correct the command or configuration and rerun.

Intentional fixtures under [`examples/`](../examples/README.md) are designed to exit 1.

## Unsupported built-in secret rule version

```text
Unsupported built-in secret rule version: <version> (supported: x.y.z); remove the version pin to use the latest rule pack
```

Remove the old CLI, environment, or repository-config pin to use the latest bundled pack, or select the supported semantic version named in the error. Replace `x.y.z` in this example with that version:

```bash
codefence scan --staged --secret-default-rules-version x.y.z
```

The date-based pins `2026-05-25` and `2026-12-26` are retired. See [Migration](migrating.md#retired-date-based-rule-pack-pins).

## No exact-version dependencies extracted

```text
[deps] SKIPPED — No exact-version dependencies extracted from changed manifests.
```

A manifest triggered dependency scanning, but no exact `(ecosystem, name, version)` coordinates were available. Common fixes:

- Include the supported lockfile in the scan scope.
- Use `--deps-scope tree` to discover manifests and lockfiles.
- Replace ranged entries with exact pins when no lockfile is available.
- Check the [Dependency support matrix](dependency-support.md) for that ecosystem's merge rules.

## No dependency extractor for a file

```text
[deps] SKIPPED — No dependency extractor for: go.sum. See docs/dependency-support.md.
```

The file is a trigger-only companion, not a source of package versions. For Go, include `go.mod`; `go.sum` does not currently provide versions to the extractor.

## Custom dependency provider is not implemented

```text
Custom dependency providers are not implemented yet. Use --deps-provider osv (default). A custom provider API will be added in a future release.
```

Use the default OSV provider. The `custom` value is reserved and currently returns an error; setting a provider URL does not enable a custom provider.

## Invalid repository config

```text
codefence-config.yml version must be 1
```

Set the top-level version to `1`:

```yaml
version: 1
```

Other invalid aspect names, formats, durations, booleans, and value types also produce configuration errors. Compare the file with [Configuration](configuration.md) and the [annotated template](../examples/codefence-config.yml.example).

## `check-deps` was removed

```text
check-deps was removed; use: codefence scan [--staged]
```

Replace the old command with `codefence scan --staged`, or use `codefence scan --only deps --deps-scope tree` for a full dependency scan.

## Remote secret rules are stale

Remote bundles are cached under `.codefence/cache/secret-rules/`. Force a refresh:

```bash
codefence scan --paths src \
  --secret-rules-update-url https://example.com/codefence-rules.yml \
  --secret-rules-refresh
```

You can also set `CODEFENCE_SECRET_RULES_REFRESH=1`. Only load bundles from trusted sources.

## JSON output contains no colored table

This is expected. `--format json` writes newline-delimited JSON findings to stdout and sends progress and summaries to stderr. Use `--verbose` if you need additional progress with JSON output.

## Still stuck

Check the [CLI reference](cli-reference.md), [Configuration](configuration.md), and [Changelog](../CHANGELOG.md). If the installed version's behavior does not match its shipped documentation, open an issue at <https://github.com/kadraman/codefence/issues> with the output of `codefence version`, the command, and the error text.
