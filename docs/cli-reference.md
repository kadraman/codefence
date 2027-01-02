# CLI reference

## Commands

| Command | Purpose |
| ------- | ------- |
| `codefence scan [options]` | Run secure-coding, secret, and dependency scan aspects |
| `codefence pre-commit` | Run the same staged scan as the Git pre-commit hook |
| `codefence install [--dry-run]` | Merge AI-assistant guardrail instructions without overwriting unmanaged content |
| `codefence install-hooks [--dry-run]` | Install the Git pre-commit hook and available IDE hook configuration |
| `codefence background-scan [options]` | Queue a debounced background scan for an IDE or manual invocation |
| `codefence version` | Print the npm package version |

`background-scan` accepts `--file <path>`, `--workspace <dir>`, and `--check-pending`. See [Hooks](HOOKS.md) before invoking it directly.

## Exit codes

| Code | Meaning |
| ---- | ------- |
| `0` | Scan completed with no findings, or a non-scan command succeeded |
| `1` | Scan completed with findings |
| `2` | Usage or configuration error |

An exit code of 1 is an intentional security result, not a crashed scan.

## Scan aspects

- `code` runs local secure-coding and secret rules. It is the default aspect.
- `deps` queries dependency vulnerabilities for manifests in scope. It runs automatically when dependency manifests are in scope unless aspect selection excludes it.

Use `--only code,deps` to select aspects explicitly or `--skip deps` to exclude one. `--skip` is applied after `--only`.

The `code` aspect scans source and config files by extension: `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.py`, `.java`, `.cs`, `.go`, `.rb`, `.c`, `.h`, `.cpp`, `.cc`, `.cxx`, `.hpp`, `.hh`, `.ipp`, `.json`, `.yaml`, `.yml`, `.env`, `.ini`, `.conf` (plus any file named `.env`).

## Scan options

| Option | Description |
| ------ | ----------- |
| `--staged` | Scan staged Git files instead of the default Git change set |
| `--changed` | Scan all task-changed files (staged + unstaged + untracked); cannot be combined with `--staged` |
| `--paths <files...>` | Scan explicit files or directories, bypassing Git change discovery (overrides `--staged`/`--changed`) |
| `--only <aspects>` | Run only comma-separated aspects: `code`, `deps`, or `code,deps` |
| `--skip <aspects>` | Skip comma-separated aspects after aspect selection |
| `--format <table\|json>` | Write a human table or newline-delimited JSON findings to stdout |
| `--quiet` | Suppress progress and human messages; default with `--format json` |
| `--verbose` | Show progress on stderr even with `--format json` |
| `--deps-provider <osv\|custom>` | Select the dependency provider; only `osv` is implemented, while `custom` is reserved |
| `--deps-provider-url <url>` | Override the OSV provider endpoint |
| `--deps-refresh` | Ignore cached dependency results and query the provider |
| `--deps-cache-ttl <duration>` | Set dependency cache lifetime, such as `24h` or `30m` |
| `--deps-timeout <duration>` | Set the provider request timeout, such as `15s` |
| `--deps-http2 <auto\|on\|off>` | Control HTTP/2 for dependency API requests |
| `--deps-scope <changed\|tree>` | Scan changed manifests or discover all manifests under the repository/path roots |
| `--secret-rules <path...>` | Load Semgrep-style YAML rules from files or directories |
| `--secret-default-rules <on\|off>` | Enable or disable the bundled YAML secret rules |
| `--secret-default-rules-version <version>` | Select an independent built-in rule-pack version |
| `--secret-rules-update-url <url>` | Download and cache a remote YAML rule bundle |
| `--secret-rules-refresh` | Refresh a remote rule bundle before scanning |
| `--secret-rules-cache-ttl <duration>` | Set the remote rule-bundle cache lifetime |
| `--secret-entropy-threshold <number>` | Set the generic entropy threshold; default `4.2` |
| `--secret-entropy-mode <mode>` | Set the entropy scoring mode: `normalized` (charset-aware, default) or `absolute` (raw Shannon bits/char) |
| `--secret-min-length <number>` | Set the minimum entropy candidate length; default `12` |
| `--secret-min-confidence <low\|medium\|high>` | Filter findings below the selected confidence |
| `-h, --help` | Show scan help |

Run `codefence scan --help` for the authoritative output from the installed version.

Git-based scans skip fixture and vendor prefixes such as `examples/` by default. Explicit `--paths` scans include those paths. Configure additional prefixes with `paths.git_ignored_prefixes` or `CODEFENCE_GIT_IGNORED_PREFIXES`.

## Output and severity

`--format table` produces ANSI-colored human output. `--format json` produces one JSON finding per line on stdout, with progress and summaries on stderr. JSON severity values are lowercase: `critical`, `high`, `medium`, and `low`. Table findings are sorted with critical findings first.

Severity is assigned as follows:

- Dependency findings use provider labels when available, then CVSS bands: 9.0+ critical, 7.0+ high, 4.0+ medium, and below 4.0 low.
- YAML secret rules accept `critical`, `high`, `medium`, or `low`. Semgrep-style `ERROR`, `WARNING`, and `INFO` map to critical, medium, and low respectively.
- Entropy findings are relative to the configured threshold: +1.0 is critical, +0.6 is high, and other detections are medium.
- Secure-coding rules define their own severity.

See [Configuration](configuration.md) for environment variables and repository defaults.
