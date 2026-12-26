# Documentation index

| Document | Audience | Topics |
| -------- | -------- | ------ |
| [AI-ASSISTANTS.md](AI-ASSISTANTS.md) | App teams using Cursor, Claude, Copilot | `codefence install`, `codefence install-hooks`, automatic local scan loop |
| [HOOKS.md](HOOKS.md) | App teams using Git / IDE hooks | Pre-commit, background scanner, cache |
| [dependency-support.md](dependency-support.md) | All users | Package managers: trigger vs extraction; npm, Python, Go, Ruby, PHP, JVM, .NET, Rust, Swift shipped |

## Feature specifications

This project uses spec-driven development. All features have a spec in `docs/features/` using [FEATURE_TEMPLATE.md](features/FEATURE_TEMPLATE.md). Spec status values: `proposed` | `partial` | `implemented` | `deferred` | `rejected`.

### Proposed

| Document | Status | Topics |
| -------- | ------ | ------ |
| [mcp-server.md](features/mcp-server.md) | Proposed | MCP stdio server: `scan`, `get_findings`, `query_by_path`, `deps_lookup` tools for AI agents |

### In progress

| Document | Status | Topics |
| -------- | ------ | ------ |
| [vulnerable-dependency-scanning-osv.md](features/vulnerable-dependency-scanning-osv.md) | Partial (see checklist) | OSV provider, deps aspect, cache, HTTP/2, `--deps-scope tree` |

### Implemented

| Document | Topics |
| -------- | ------ |
| [implemented/cli-and-commands.md](features/implemented/cli-and-commands.md) | CLI commands, flags, exit codes, `version` |
| [implemented/scan-orchestrator.md](features/implemented/scan-orchestrator.md) | Aspect registry, context building, exit aggregation |
| [implemented/finding-model.md](features/implemented/finding-model.md) | Unified Finding schema, severity mapping |
| [implemented/secure-coding-rules.md](features/implemented/secure-coding-rules.md) | Built-in `code` line rules (`no-eval`, `no-shell-true`, `no-insecure-http`) |
| [implemented/semgrep-compatible-secret-engine.md](features/implemented/semgrep-compatible-secret-engine.md) | YAML secret rules, entropy, remote bundles |
| [implemented/output-formats.md](features/implemented/output-formats.md) | Table / NDJSON output, wire contract, colors |
| [implemented/config-and-environment.md](features/implemented/config-and-environment.md) | `codefence-config.yml` schema, env vars, precedence |
| [implemented/hooks-and-background-scanning.md](features/implemented/hooks-and-background-scanning.md) | Pre-commit, background-scan, debounce, cache |
| [implemented/ai-assistant-install.md](features/implemented/ai-assistant-install.md) | `codefence install`, marker-based merge, templates |
| [implemented/multi-ecosystem-manifest-extraction.md](features/implemented/multi-ecosystem-manifest-extraction.md) | Non-npm parsers (Swift, PHP/NuGet lockfiles included) |
| [implemented/lockfile-aware-dependency-extraction.md](features/implemented/lockfile-aware-dependency-extraction.md) | npm lockfile parsing, version resolution for OSV |

Main package reference: [README.md](../README.md) (install, `codefence scan`, Semgrep-compatible secret rules, publishing).
