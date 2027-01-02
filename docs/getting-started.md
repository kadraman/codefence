# Getting started

Codefence scans local source files for secure-coding issues and secrets. It can also query OSV for vulnerabilities in dependency manifests that are in scope.

## Prerequisites

- Node.js **18.17 or newer**
- Git for Git-based change discovery

A non-JavaScript project does not need its own `package.json`; it can use a global or one-off installation.

## Install for an npm project

From the application repository:

```bash
npm install -D codefence
npx codefence version
npx codefence scan --staged
```

The install command adds Codefence to `devDependencies` and updates the lockfile. Commit both files after validating the scan.

Optional npm script:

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

## Install globally

Use this for Python, Java, Go, and other projects that do not use npm:

```bash
npm install -g codefence
codefence version
codefence scan --staged
```

## Run once without installing

```bash
npx --package=codefence codefence version
npx --package=codefence codefence scan --staged
```

The examples below use `codefence` for readability. With a project-local devDependency, run the same commands through `npx codefence` or an npm script; with a global installation, use `codefence` directly.

## Choose a scan scope

Scan all task-changed files (staged, unstaged, and untracked):

```bash
codefence scan --changed
```

Scan staged Git changes:

```bash
codefence scan --staged
```

Scan the default Git change set:

```bash
codefence scan
```

Scan explicit files or directories:

```bash
codefence scan --paths src/app.ts
codefence scan --paths src config
```

Explicit paths bypass Git change discovery and also scan paths that Git-based scans ignore by default, such as `examples/`.

Run only dependency scanning across all discovered manifests:

```bash
codefence scan --only deps --deps-scope tree
```

See [CLI reference](cli-reference.md) for all scope and output options and [Dependency scanning](dependency-scanning.md) for lockfile behavior.

## Understand the result

- **Exit 0** — the scan completed with no findings.
- **Exit 1** — the scan completed and detected findings. This is a successful scan with a failing security result.
- **Exit 2** — command usage or configuration was invalid.

Table output is intended for people. `--format json` writes newline-delimited JSON findings to stdout and progress to stderr, making it suitable for automation.

Intentional fixtures in this repository's [`examples/`](../examples/README.md) directory produce findings and exit 1; do not use them as a clean baseline.

## Next steps

- Add repository defaults in [Configuration](configuration.md).
- Run Codefence in [CI/CD](ci-cd.md).
- Install [Git hooks](HOOKS.md) or [AI-assistant guardrails](AI-ASSISTANTS.md).
- Follow [Migration](migrating.md) when upgrading from an earlier release.
