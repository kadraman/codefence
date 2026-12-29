# Documentation index

Use the guide that matches what you want to accomplish. Consumer documentation describes shipped behavior; feature proposals remain in [`specs/`](../specs/STATUS.md) until implemented and released.

## Start here

- [Getting started](getting-started.md) — install Codefence and run your first scan with npm, globally, or through `npx`.
- [Configuration](configuration.md) — set repository defaults with `codefence-config.yml` and `CODEFENCE_*` variables.

## Scan and automate

- [CLI reference](cli-reference.md) — commands, scan flags, output formats, and exit codes.
- [Secret rules](secret-rules.md) — built-in and custom YAML rules, entropy detection, remote bundles, and rule-pack versions.
- [Dependency scanning](dependency-scanning.md) — changed-file and full-tree scans, OSV, lockfiles, and cache controls.
- [Dependency support matrix](dependency-support.md) — supported manifests, exact-pin behavior, and lockfile precedence by ecosystem.
- [CI/CD](ci-cd.md) — run Codefence in GitHub Actions and other automation.

## Integrate with local workflows

- [Git hooks and background scanning](HOOKS.md) — pre-commit, IDE hooks, cache, and bypass behavior.
- [AI assistants](AI-ASSISTANTS.md) — Cursor, Claude Code, Copilot, and `codefence install`.

## Upgrade and resolve problems

- [Migration](migrating.md) — upgrade commands, breaking changes, and rule-pack migration.
- [Troubleshooting](troubleshooting.md) — common errors, dependency extraction messages, and expected fixture failures.
- [Changelog](../CHANGELOG.md) — release notes and breaking changes.

## Contribute

- [Contributing and release process](../CONTRIBUTING.md) — local setup, tests, documentation checks, and publishing.
- [Specification index](../specs/STATUS.md) — active, complete, and archived feature specifications.
- [Examples](../examples/README.md) — intentional fixtures and runnable examples.
