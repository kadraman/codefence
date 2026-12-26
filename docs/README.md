# Documentation index

| Document | Audience | Topics |
| -------- | -------- | ------ |
| [AI-ASSISTANTS.md](AI-ASSISTANTS.md) | App teams using Cursor, Claude, Copilot | `codefence install`, `codefence install-hooks`, automatic local scan loop |
| [HOOKS.md](HOOKS.md) | App teams using Git / IDE hooks | Pre-commit, background scanner, cache |
| [dependency-support.md](dependency-support.md) | All users | Package managers: trigger vs extraction; npm, Python, Go, Ruby, PHP, JVM, .NET, Rust, Swift shipped |

## Feature specifications

This project uses spec-driven development. Specifications live in [`specs/`](../specs/) as numbered folders — `specs/features/NNN-slug/` for active work, `specs/complete/NNN-slug/` for shipped behavior. The index is [specs/STATUS.md](../specs/STATUS.md); process and templates are in [specs/README.md](../specs/README.md) and [specs/_templates/spec.md](../specs/_templates/spec.md).

Active specs: [012 `mcp-server`](../specs/features/012-mcp-server/spec.md) (issue [#2](https://github.com/kadraman/codefence-ai/issues/2)), [009 `vulnerable-dependency-scanning-osv`](../specs/features/009-vulnerable-dependency-scanning-osv/spec.md) (issue [#7](https://github.com/kadraman/codefence-ai/issues/7)).

Main package reference: [README.md](../README.md) (install, `codefence scan`, Semgrep-compatible secret rules, publishing).
