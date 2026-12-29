# CI/CD

Install Codefence as a development dependency in the application repository, then invoke the local binary in automation. The examples below use GitHub Actions; the same commands work in other CI systems.

## GitHub Actions

Ensure `codefence` is present in `devDependencies` and the lockfile is current, then commit a workflow such as:

```yaml
name: Codefence
on: [pull_request, push]

permissions:
  contents: read

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npx --no-install codefence scan --paths src
      - run: npx --no-install codefence scan --only deps --deps-scope tree
```

Adjust `src` to the source directories in your project. The dependency scan queries OSV and requires network access.

`--staged` is intended for local pre-commit workflows. CI runners do not normally stage the changes under test, so use explicit `--paths`, the default Git change discovery appropriate to your checkout, or `--deps-scope tree` instead.

## Failure behavior

- Exit **1** means findings were detected and fails the step, which is usually the desired CI behavior.
- Exit **2** means invalid usage or configuration and also fails the step.
- Exit **0** means no findings were detected.

Do not add `|| true` or otherwise hide scan failures unless you have a separate, deliberate process for reviewing the output.

## JSON output

Use newline-delimited JSON when another tool will consume findings:

```bash
npx --no-install codefence scan --paths src --format json > codefence-findings.ndjson
```

Findings are written to stdout; progress and summaries go to stderr. Preserve the command's exit code when uploading or processing the output.

## Local pre-commit versus CI

For local commits, [Hooks](HOOKS.md) explains `codefence install-hooks` and `codefence pre-commit`. For CI, prefer the explicit scan scopes above so the result does not depend on a developer's staging area.

See [CLI reference](cli-reference.md) for all scan options and [Troubleshooting](troubleshooting.md) for common dependency and configuration errors.
