# Codefence

**Security guardrails for AI-assisted coding.**

Codefence is a local CLI for secure-coding and secret scanning, with dependency vulnerability scanning through OSV. It can scan Git changes or explicit paths, run as a pre-commit hook, and install guardrail instructions for AI assistants.

## Quickstart

You need Node.js 18.17 or newer. Git is required for Git-based scans.

```bash
npm install -D codefence
npx codefence scan --staged
```

To scan explicit paths instead:

```bash
npx codefence scan --paths src
```

Add an npm script if you want a consistent local command:

```json
{
  "scripts": {
    "codefence": "codefence scan --changed"
  }
}
```

```bash
npm run codefence
```

The scan exits with **0** when no findings are detected, **1** when findings are detected, and **2** for usage or configuration errors. The `code` aspect runs by default; `deps` runs automatically when dependency manifests are in scope.

See [Getting started](docs/getting-started.md) for global and one-off installation, non-npm projects, and more first-scan examples.

## Common tasks

```bash
# Scan explicit source paths
npx codefence scan --paths src

# Audit all discovered dependency manifests
npx codefence scan --only deps --deps-scope tree

# Preview AI-assistant instruction changes
npx codefence install --dry-run

# Install the Git pre-commit hook and available IDE hooks
npx codefence install-hooks
```

## Documentation

- [Getting started](docs/getting-started.md) — installation and first scans
- [Configuration](docs/configuration.md) — repository config and environment variables
- [CLI reference](docs/cli-reference.md) — commands, flags, output, and exit codes
- [Secret rules](docs/secret-rules.md) — built-in rules, custom YAML, entropy, and rule-pack versions
- [Dependency scanning](docs/dependency-scanning.md) — scan scope, providers, and cache controls
- [Dependency support matrix](docs/dependency-support.md) — supported manifests and lockfiles
- [CI/CD](docs/ci-cd.md) — GitHub Actions and automation guidance
- [Hooks](docs/HOOKS.md) — pre-commit and background scanning
- [AI assistants](docs/AI-ASSISTANTS.md) — Cursor, Claude Code, and Copilot
- [Migration](docs/migrating.md) — upgrades and breaking changes
- [Troubleshooting](docs/troubleshooting.md) — common errors and expected exit codes
- [Documentation index](docs/README.md) — all guides by task

## Versions

```bash
npx codefence version
```

This reports the **npm package version**. Built-in secret rule packs use an independent semantic version; see [Secret rules](docs/secret-rules.md#rule-pack-versioning) before using `--secret-default-rules-version`.

## Development

- [Contributing and release process](CONTRIBUTING.md)
- [Feature specification index](specs/STATUS.md)
- [Examples and intentional test fixtures](examples/README.md)
- [Changelog](CHANGELOG.md)

Fixture scans under `examples/` intentionally produce findings and exit with code 1.

## License

See [LICENSE](LICENSE).
