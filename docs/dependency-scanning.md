# Dependency scanning

Codefence extracts `(ecosystem, name, version)` coordinates from supported manifests and queries OSV for known vulnerabilities.

Two steps must both occur for a dependency to be checked:

1. **Trigger:** a changed file or tree scan brings a supported manifest into scope.
2. **Extraction:** the scanner obtains an exact package version from that manifest or a preferred lockfile.

See the [Dependency support matrix](dependency-support.md) for ecosystem-specific triggers, extractors, and lockfile precedence.

## Changed-manifest scanning

By default, dependency scanning considers manifests in the Git change set or explicit `--paths`. When dependency manifests are in scope, the `deps` aspect runs automatically alongside the default `code` aspect.

```bash
codefence scan --staged
codefence scan --paths package-lock.json
```

Ranges such as `^1.2.3` and `~1.2.3` are not exact versions. When a supported lockfile is in scope, Codefence prefers its resolved versions. Otherwise, use exact manifest pins.

## Full-repository scanning

Use `--deps-scope tree` to discover supported manifests under the repository or under each explicit path root:

```bash
# Audit all discovered dependency manifests
codefence scan --only deps --deps-scope tree

# Force a fresh provider query
codefence scan --only deps --deps-scope tree --deps-refresh

# Limit discovery to a subtree
codefence scan --only deps --deps-scope tree --paths packages
```

Common vendor directories such as `node_modules`, `.git`, and `.codefence` are skipped.

With tree scope and no `--only`, Codefence still runs `code` on the selected source files while `deps` examines every discovered manifest. Set `CODEFENCE_DEPS_SCOPE=tree` or `deps.scope: tree` to make tree scope the default.

## Provider and network access

The default provider is OSV. Dependency scans therefore need network access unless cached results satisfy the request.

```bash
# Override the OSV endpoint
codefence scan --only deps --deps-provider-url https://example.com/osv
```

Only the OSV provider is implemented. `--deps-provider custom` is reserved and currently returns an error; do not use it in automation.

Use `--deps-timeout 15s` to set the request timeout and `--deps-http2 auto|on|off` to control HTTP/2 behavior.

## Cache controls

Dependency results are cached. Use these commands when you need different freshness behavior:

```bash
# Ignore cached results for this scan
codefence scan --only deps --deps-scope tree --deps-refresh

# Change the cache lifetime
codefence scan --only deps --deps-cache-ttl 30m
```

Equivalent settings are `CODEFENCE_DEPS_REFRESH`, `CODEFENCE_DEPS_CACHE_TTL`, and `CODEFENCE_DEPS_TIMEOUT`; repository config keys are listed in [Configuration](configuration.md#deps).

## No coordinates extracted

A manifest can trigger dependency scanning without yielding a checkable package version. Common causes are ranged-only manifest entries, an out-of-scope lockfile, or a trigger-only file such as `go.sum`.

Include the appropriate lockfile, use `--deps-scope tree`, or add exact pins. See [Troubleshooting](troubleshooting.md) for the corresponding messages.

## Intentional fixtures

[`examples/deps/`](../examples/deps/) contains packages with known advisories for testing. Scans against these fixtures are expected to exit 1.
