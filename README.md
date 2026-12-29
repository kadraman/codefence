
<p align="center"><img src="./media/logo.png" alt="Codefence" width="720"/></p>

# Codefence

**CodeFence** is a security scanning tool that provides guardrails for AI-assisted coding. Available as a CLI through the installation of an [`npm`](https://www.npmjs.com/package/codefence) package, it provides security scanning on git-changed or explicit paths. It currently supports secret scanning and dependency vulnerabilities to prevent the exposure of secrets (through context pasting or session persistence), vulnerable recommendations, or hallucinated packages. Integrations are available for Cursor, Claude Code, and GitHub Copilot, as well as a cross-platform Git pre-commit hook and optional IDE background scanning (`codefence install-hooks`).

## Prerequisites

To install and run **CodeFence** you will need:

- [Node.js](https://nodejs.org/) 18+

## Install (consumers)

```bash
npm install -D codefence
```

```json
{
  "scripts": {
    "codefence": "codefence scan --staged"
  }
}
```

```bash
npm run codefence
```

Global or one-off:

```bash
npm install -g codefence
codefence scan --staged

npx --package=codefence codefence scan --staged
```

### From GitHub

```json
"devDependencies": {
  "codefence": "github:kadraman/codefence"
}
```

## Setup (this repository)

```bash
npm install
npm run build
npm run codefence
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for development and npm publish.

## Using codefence in another project

### Recommended: npm package

```json
{
  "devDependencies": {
    "codefence": "^1.0.0"
  },
  "scripts": {
    "codefence": "codefence scan --staged"
  }
}
```

After `npm install`, the `codefence` binary is linked from `node_modules/.bin/`. The CLI uses your application repo as the working directory.

### Non-JavaScript / non-npm projects

You need Node.js and Git; the app repo does not need its own `package.json`.

```bash
npm install -g codefence
codefence scan --staged
```

Or without global install:

```bash
npx --package=codefence codefence scan --staged
```

Pre-commit: `codefence install-hooks`.

### Other install options

| Approach | When to use |
| -------- | ----------- |
| **npm devDependency** | Node apps |
| **Global `codefence`** | Python, Java, Go, etc. |
| **`npx`** | Hooks without global install |
| **`npm link`** | Local development — [CONTRIBUTING.md](CONTRIBUTING.md) |

## The `scan` command

```bash
codefence scan --staged
codefence scan --paths src/app.ts
codefence scan --help
```

| Option | Description |
| ------ | ----------- |
| `--staged` | Scan staged git files instead of unstaged changes |
| `--paths <files…>` | Scan explicit paths (bypasses git-changed discovery) |
| `--only code,deps` | Run only listed aspects (default: `code`; `deps` auto-runs when dependency manifests are in scope) |
| `--skip code,deps` | Skip selected aspects |
| `--format <table\|json>` | Output findings as a table (default) or NDJSON (one JSON object per line on stdout) |
| `--quiet` | Suppress progress and human messages (default with `--format json`) |
| `--verbose` | Show progress on stderr even with `--format json` |
| `--deps-provider <osv\|custom>` | Select dependency vulnerability provider (default: `osv`) |
| `--deps-provider-url <url>` | Override dependency provider API endpoint |
| `--deps-refresh` | Ignore dependency cache and query provider again |
| `--deps-cache-ttl <duration>` | Set dependency result cache TTL |
| `--deps-timeout <duration>` | Set dependency provider request timeout |
| `--deps-http2 <auto\|on\|off>` | HTTP/2 for deps API (`auto`: Node default fetch; `on`/`off`: undici) |
| `--deps-scope <changed\|tree>` | Dependency manifest scope: `changed` (git/`--paths`, default) or `tree` (discover all manifests under repo or `--paths` roots) |
| `--secret-rules <path…>` | Load Semgrep-style YAML secret rules from files or directories |
| `--secret-default-rules <on\|off>` | Enable or disable bundled secret rules |
| `--secret-rules-update-url <url>` | Download and cache a remote YAML rule bundle |
| `--secret-rules-refresh` | Force remote rule refresh before scanning |
| `--secret-entropy-threshold <number>` | Tune entropy-based secret detection sensitivity |
| `--secret-min-length <number>` | Ignore short candidates during entropy analysis |
| `--secret-min-confidence <low\|medium\|high>` | Filter lower-confidence secret findings |

Git-based scans skip fixture trees such as `examples/` (see `codefence scan --help`). Explicit `--paths` still scans those files.

Dependency extraction prefers resolved versions from lockfiles when they are in scope (npm: `package-lock.json` / `yarn.lock` / `pnpm-lock.yaml`; Ruby: `Gemfile.lock`; Python: `Pipfile.lock` / `poetry.lock` / `uv.lock`; Rust: `Cargo.lock`). Manifest-only pins work for exact versions in `package.json`, `Gemfile`, `composer.json`, `Cargo.toml` (`=1.2.3`), `pom.xml`, Gradle, `*.csproj` / `packages.config`, and other supported formats — see [dependency-support.md](docs/dependency-support.md).

For which package managers and manifest types are supported today (vs trigger-only), see **[docs/dependency-support.md](docs/dependency-support.md)**.

### Repository config (`codefence-config.yml`)

Define repository-local defaults in `codefence-config.yml` (repo root).
Starter template: [`examples/codefence-config.yml.example`](examples/codefence-config.yml.example).

Precedence order:

1. CLI flags
2. `CODEFENCE_*` environment variables
3. `codefence-config.yml`
4. Built-in defaults

Example:

```yaml
version: 1
scan:
  aspects: [code]
  format: table
paths:
  git_ignored_prefixes:
    - examples/
deps:
  scope: changed
secret:
  min_confidence: low
```

### Full-repository dependency scan (`--deps-scope tree`)

By default, dependency scanning only considers manifests that appear in the **git change set** or in explicit `--paths`. That matches pre-commit and PR workflows but skips unchanged lockfiles and does not walk `yarn.lock` when you only pass `--paths .` (code scans use source extensions, not all manifest types).

Use **`--deps-scope tree`** to discover every dependency manifest under the repository (or under each `--paths` directory), including npm, Python, Go, Ruby, PHP, JVM, and .NET files (see [dependency-support.md](docs/dependency-support.md)). Common vendor directories (`node_modules`, `.git`, `.codefence`, etc.) are skipped.

```bash
# Audit all npm manifests in the repo (deps aspect only)
codefence scan --only deps --deps-scope tree

# Same, force a fresh OSV lookup
codefence scan --only deps --deps-scope tree --deps-refresh

# Limit tree walk to a subtree
codefence scan --only deps --deps-scope tree --paths examples/deps
```

With `--deps-scope tree` and no `--only`, CodeFence still runs **code** on git-changed files and **deps** on every discovered manifest. Set `CODEFENCE_DEPS_SCOPE=tree` to make tree scope the default for deps.

### Finding severity

All aspects emit findings with one of four severity levels: `critical`, `high`, `medium`, `low` (table output and `--format json`).

| Source | How severity is chosen |
| ------ | ---------------------- |
| **Dependencies (OSV)** | Provider labels when present; otherwise CVSS base score: ≥9 critical, ≥7 high, ≥4 medium, &lt;4 low |
| **Secrets (YAML rules)** | Rule `severity: critical\|high\|medium\|low`, or Semgrep `ERROR` → critical, `WARNING` → medium, `INFO` → low |
| **Secrets (entropy)** | Relative to `--secret-entropy-threshold`: +1.0 → critical, +0.6 → high, else medium |
| **Code rules** | Per rule in `src/rules/index.ts` (typically `high` or `medium`) |

### Terminal colors (table output)

ANSI colors apply when `--format table` (the default). They make severity and scan structure easier to scan in a terminal. `--format json` writes plain NDJSON on stdout; progress and summaries on stderr are uncolored. For scripts and log files that must not contain escape codes, use `--format json` (or default json with `--quiet`).

| Element | Color | When |
| ------- | ----- | ---- |
| **CRITICAL** | Bold bright red | Severity column and labels |
| **HIGH** | Red | Severity column |
| **MEDIUM** | Orange | Severity column |
| **LOW** | Amber | Severity column (lowest band; warm end of the gradient) |
| Section titles | Bold yellow | Lines like `--- Local secure-coding rules (code) ---` |
| Finding count banners | Bold yellow | Lines like `[deps] 2 finding(s):` |
| Table column headers | Yellow | `Severity`, `Package`, `Filename`, … |
| Table header underline | Dim | Separator row under headers |
| Aspect **OK** | Green | `[code] OK`, successful completion |
| Aspect **FAILED** | Bright red | Failed aspect |
| Aspect **SKIPPED** | Amber | Skipped aspect (e.g. no files in scope) |
| Scan progress | Dim | `Running scan aspects: …` |
| Scan failure | Bold bright red | `Scan failed: …` |
| Success footer | Green | `Scan completed successfully.` |

Findings tables are sorted by severity (critical first). JSON output uses lowercase severity strings (`critical`, `high`, `medium`, `low`) with no color codes.

Built-in secret scanning now combines:

- a bundled Semgrep-style YAML pack at `rules/secret/builtin.yml` (rule-pack version `1.0.0`) for common tokens and provider keys (GitHub, GitLab, Stripe, AWS, GCP, Azure, Slack, Discord, npm, PyPI, SendGrid, Twilio, JWT), private keys, password-like assignments, and URI credentials
- Semgrep-style YAML rule loading from local files or directories
- entropy-based detection for unknown secret formats
- deduplicated findings with confidence and evidence summaries

Generic `secret-high-entropy` detection evaluates only token-like assignment values without whitespace. Natural-language prose, CSS declarations, math expressions, and similar values are not generic entropy candidates. Specific YAML rules are unchanged, including password-assignment detection for values containing spaces.

Built-in rule packs use semantic versions independent of the npm package version:

- **Major:** breaking rule removals/renames or detection/severity contract changes
- **Minor:** new rules or non-breaking detection additions
- **Patch:** regex, false-positive, metadata, or documentation fixes

The current pack is `1.0.0` (22 rules). Date-based pins `2026-05-25` and `2026-12-26` are retired and rejected. Remove the version pin to use the latest pack, or select the current semantic version explicitly:

```bash
codefence scan --staged --secret-default-rules-version 1.0.0
```

Sample fixtures and a downloadable example rule bundle are in [`examples/`](examples/README.md).

```bash
codefence scan --staged --secret-rules .codefence/rules/secrets
codefence scan --paths examples/secrets
codefence scan --paths src config --secret-entropy-threshold 4.2 --secret-min-confidence medium
codefence scan --paths examples/secrets --secret-rules-update-url http://127.0.0.1:8765/extra-secrets-bundle.yml --secret-rules-refresh
```

Serve the example remote bundle locally (`examples/rules/README.md`):

```bash
npx --yes serve examples/rules -l 8765
```

Remote rule bundles are cached under `.codefence/cache/secret-rules/` for offline and low-latency scans. Use `--secret-rules-refresh` or `CODEFENCE_SECRET_RULES_REFRESH=1` to force a re-download before scanning.

**Environment:** `CODEFENCE_ASPECTS`, `CODEFENCE_ONLY`, `CODEFENCE_SKIP`, `CODEFENCE_FORMAT`, `CODEFENCE_GIT_IGNORED_PREFIXES`, `CODEFENCE_DEPS_PROVIDER`, `CODEFENCE_DEPS_PROVIDER_URL`, `CODEFENCE_DEPS_REFRESH`, `CODEFENCE_DEPS_CACHE_TTL`, `CODEFENCE_DEPS_TIMEOUT`, `CODEFENCE_DEPS_HTTP2`, `CODEFENCE_DEPS_SCOPE`, `CODEFENCE_SECRET_RULES`, `CODEFENCE_SECRET_DEFAULT_RULES`, `CODEFENCE_SECRET_DEFAULT_RULES_VERSION`, `CODEFENCE_SECRET_RULES_UPDATE_URL`, `CODEFENCE_SECRET_RULES_REFRESH`, `CODEFENCE_SECRET_RULES_CACHE_TTL`, `CODEFENCE_SECRET_ENTROPY_THRESHOLD`, `CODEFENCE_SECRET_MIN_LENGTH`, `CODEFENCE_SECRET_MIN_CONFIDENCE`.

## Git pre-commit and background scanning

```bash
codefence install-hooks
```

See **[docs/HOOKS.md](docs/HOOKS.md)** for testing (`codefence pre-commit`, `codefence background-scan`, cache, bypass).

| Command | Purpose |
| ------- | ------- |
| `codefence install-hooks` | Install Node-based `.git/hooks/pre-commit` + IDE `hooks.json` (if missing) |
| `codefence pre-commit` | Run the same check as Git (without committing) |
| `codefence background-scan --file path` | Queue debounced local scan (IDE / manual) |

## AI assistant integrations (Cursor, Claude, Copilot)

In **each application repo**, run:

```bash
codefence install
```

This merges secrets guardrail instructions **without overwriting** your existing `AGENTS.md`, Claude/Copilot files, or other Cursor rules. It adds `.cursor/rules/codefence-guardrails.mdc` as a separate rule file and appends `.codefence/` to `.gitignore` when needed.

```bash
codefence install --dry-run   # preview
```

**Setup guide:** [docs/AI-ASSISTANTS.md](docs/AI-ASSISTANTS.md)

## CLI commands (summary)

| Command | Purpose |
| ------- | ------- |
| `codefence scan` | Run local security aspects (secrets and dependency vulnerabilities) |
| `codefence pre-commit` | Same checks as the Git pre-commit hook |
| `codefence install-hooks` | Install `.git/hooks/pre-commit` + optional IDE background scan config |
| `codefence install` | Merge AI assistant instructions (non-destructive) |
| `codefence background-scan` | Queue a debounced background scan (IDE / manual) |

Hook details: [docs/HOOKS.md](docs/HOOKS.md).

## Documentation

| Document | Contents |
| -------- | -------- |
| [README.md](README.md) | Install, `codefence scan`, release |
| [docs/AI-ASSISTANTS.md](docs/AI-ASSISTANTS.md) | Cursor, Claude, Copilot, `codefence install` |
| [docs/HOOKS.md](docs/HOOKS.md) | Git pre-commit, background scanner, cache |
| [docs/dependency-support.md](docs/dependency-support.md) | Dependency ecosystems: npm, Python, Go, Ruby, PHP, JVM, .NET, and Rust shipped; Swift planned |
| [docs/README.md](docs/README.md) | Documentation index |
| [specs/STATUS.md](specs/STATUS.md) | Feature spec index (spec-driven development) |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Development, tests, npm publish |

## Development and release

| Topic | Document |
| ----- | -------- |
| Local setup, `npm link`, PRs | [CONTRIBUTING.md](CONTRIBUTING.md#development-setup) |
| `npm publish`, tags, CI | [CONTRIBUTING.md](CONTRIBUTING.md#release-and-publish-to-npm) |

```bash
npm ci && npm test
npm version patch
git push origin main --tags
npm publish --access public
```

## License

See [LICENSE](LICENSE).
