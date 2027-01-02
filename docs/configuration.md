# Configuration

Codefence reads repository-local defaults from `codefence-config.yml` in the directory where the command runs.

## Precedence

Settings are applied in this order, from highest to lowest priority:

1. CLI flags
2. `CODEFENCE_*` environment variables
3. `codefence-config.yml`
4. Built-in defaults

For example, a CLI `--format` flag overrides `CODEFENCE_FORMAT`, which overrides `scan.format` in the repository config.

## Minimal example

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

The top-level `version` must be `1` when present.

## Configuration sections

### `scan`

- `aspects`: default aspect list, such as `[code]` or `[code, deps]`
- `format`: `table` or `json`
- `quiet`: suppress progress and human messages
- `verbose`: show progress on stderr, including with JSON output

Environment variables: `CODEFENCE_ASPECTS`, `CODEFENCE_FORMAT`, `CODEFENCE_QUIET`, and `CODEFENCE_VERBOSE`. `CODEFENCE_ONLY` and `CODEFENCE_SKIP` provide command-like aspect filtering.

### `paths`

- `git_ignored_prefixes`: prefixes omitted from Git-based scans

Environment variable: `CODEFENCE_GIT_IGNORED_PREFIXES` (comma-separated). Explicit `--paths` scans still include ignored paths.

### `deps`

- `provider`: `osv` by default and currently the only implemented provider; `custom` is reserved
- `provider_url`: OSV provider endpoint override
- `refresh`: ignore cached dependency results
- `cache_ttl`: cache lifetime, such as `24h` or `30m`
- `timeout`: provider request timeout, such as `15s`
- `http2`: `auto`, `on`, or `off`
- `scope`: `changed` or `tree`

Environment variables use the corresponding uppercase names: `CODEFENCE_DEPS_PROVIDER`, `CODEFENCE_DEPS_PROVIDER_URL`, `CODEFENCE_DEPS_REFRESH`, `CODEFENCE_DEPS_CACHE_TTL`, `CODEFENCE_DEPS_TIMEOUT`, `CODEFENCE_DEPS_HTTP2`, and `CODEFENCE_DEPS_SCOPE`.

See [Dependency scanning](dependency-scanning.md) for examples.

### `secret`

- `rules`: list of local YAML rule files or directories
- `default_rules`: `on` or `off`
- `default_rules_version`: independent built-in rule-pack version; null uses the latest
- `rules_update_url`: remote YAML bundle URL
- `rules_refresh`: refresh the remote bundle before scanning
- `rules_cache_ttl`: remote bundle cache lifetime
- `entropy_threshold`: generic entropy threshold; default `4.2`
- `entropy_mode`: `normalized` (charset-aware, default) or `absolute` (raw Shannon bits/char)
- `min_length`: minimum entropy candidate length; default `12`
- `min_confidence`: `low`, `medium`, or `high`

Environment variables: `CODEFENCE_SECRET_RULES`, `CODEFENCE_SECRET_DEFAULT_RULES`, `CODEFENCE_SECRET_DEFAULT_RULES_VERSION`, `CODEFENCE_SECRET_RULES_UPDATE_URL`, `CODEFENCE_SECRET_RULES_REFRESH`, `CODEFENCE_SECRET_RULES_CACHE_TTL`, `CODEFENCE_SECRET_ENTROPY_THRESHOLD`, `CODEFENCE_SECRET_ENTROPY_MODE`, `CODEFENCE_SECRET_MIN_LENGTH`, and `CODEFENCE_SECRET_MIN_CONFIDENCE`.

See [Secret rules](secret-rules.md) before setting a rule-pack version.

## Annotated starter template

The repository includes a complete annotated template at [`examples/codefence-config.yml.example`](../examples/codefence-config.yml.example). Copy its contents into a new `codefence-config.yml` file in your application root, then adjust the settings for that repository.

Invalid values, durations, aspect names, and config versions can cause exit code 2. See [Troubleshooting](troubleshooting.md).
