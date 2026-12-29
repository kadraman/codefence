# Specification status index

Assign the next feature id as **026** (one past the highest id below). Process: [README.md](README.md).

## Active (`specs/features/`)

- **025** `entropy-candidate-precision` (restrict generic `secret-high-entropy` detection to token-like values without whitespace; whitespace-containing prose/CSS/math/JSX values from issues #22/#23 excluded from generic entropy; specific YAML rules unchanged) — in-progress — secrets — issue: https://github.com/kadraman/codefence/issues/22 — [specs/features/025-entropy-candidate-precision/](specs/features/025-entropy-candidate-precision/)
- **024** `charset-aware-entropy` (normalize Shannon entropy by detected candidate charset to the base64 scale so hex/base32 secrets are detectable at the default threshold 4.2; `--secret-entropy-mode normalized|absolute` with `normalized` default; pattern-key exclusions scoped to recognized rule-definition files) — draft — secrets — issue: https://github.com/kadraman/codefence/issues/20 — [specs/features/024-charset-aware-entropy/](specs/features/024-charset-aware-entropy/)
- **023** `ai-assistant-targets-v2` (extend `codefence install` beyond spec 011: name Mistral Vibe/Codex via the root `AGENTS.md` target in docs, add marker-based `.windsurf/rules/`, `.clinerules/`, `.roo/rules/` targets) — draft — install — issue: https://github.com/kadraman/codefence/issues/17 — [specs/features/023-ai-assistant-targets-v2/](specs/features/023-ai-assistant-targets-v2/)
- **022** `cli-ux-simplification` (grouped `--help`, `--json` alias, JSON Schema for `codefence-config.yml`, `codefence doctor` printing effective config with sources; no flags removed) — draft — cli — issue: https://github.com/kadraman/codefence/issues/16 — [specs/features/022-cli-ux-simplification/](specs/features/022-cli-ux-simplification/)
- **021** `offline-mode` (`--offline` fail-fast mode, `file://` OSV snapshot provider, `codefence deps update-snapshot` with sha256 manifest, bundled-only secret rules) — draft — deps — issue: https://github.com/kadraman/codefence/issues/15 — [specs/features/021-offline-mode/](specs/features/021-offline-mode/)
- **020** `secret-rule-bundle-integrity` (pinned sha256 for `--secret-rules-update-url` bundles, fail closed on mismatch, warning when unpinned; signatures deferred) — draft — secrets — issue: https://github.com/kadraman/codefence/issues/14 — [specs/features/020-secret-rule-bundle-integrity/](specs/features/020-secret-rule-bundle-integrity/)
- **019** `explain-findings` (`codefence explain <rule-id>` + `scan --explain`: rule metadata, redacted matched span, entropy/confidence breakdown) — draft — findings — issue: https://github.com/kadraman/codefence/issues/13 — [specs/features/019-explain-findings/](specs/features/019-explain-findings/)
- **018** `github-action` (first-party `action.yml`: PR-diff scan, marker-based summary comment, optional SARIF upload, fork guard; dogfood workflow) — draft — ci — issue: https://github.com/kadraman/codefence/issues/12 — [specs/features/018-github-action/](specs/features/018-github-action/)
- **017** `sarif-output-code-scanning` (`--format sarif` SARIF v2.1.0, severity→level mapping, redaction preserved, code-scanning upload docs + dogfood) — draft — output — issue: https://github.com/kadraman/codefence/issues/11 — [specs/features/017-sarif-output-code-scanning/](specs/features/017-sarif-output-code-scanning/)
- **016** `finding-suppressions` (inline `codefence:ignore <rule>`, `codefence:ignore-file`, `.codefenceignore` globs; suppressed counts in table/json; `--no-suppressions`) — draft — scan — issue: https://github.com/kadraman/codefence/issues/10 — [specs/features/016-finding-suppressions/](specs/features/016-finding-suppressions/)
- **014** `cli-standalone-executable` (per-OS single-file executables of the `codefence` CLI via Node SEA — run with no Node/npm install; distributed as GitHub Release assets + SHA256SUMS; npm package unchanged; targets linux-x64, darwin-arm64, win-x64; open: SEA asset embedding vs sidecar, hooks path reference, release tag scheme) — draft — cli — issue: https://github.com/kadraman/codefence/issues/8 — [specs/features/014-cli-standalone-executable/](specs/features/014-cli-standalone-executable/)
- **012** `mcp-server` (MCP stdio server for AI agents: `scan`, `get_findings`, `query_by_path`, `deps_lookup`, `get_status`, `list_rules` tools; JSON-RPC 2.0 on stdio, stderr-only logs, scan mutex, path confinement) — draft — mcp — issue: https://github.com/kadraman/codefence/issues/2 — [specs/features/012-mcp-server/](specs/features/012-mcp-server/)
- **009** `vulnerable-dependency-scanning-osv` (OSV provider, deps aspect, cache, HTTP/2, `--deps-scope tree`, and extraction for npm, Python, Go, Ruby, PHP, JVM, .NET, Rust, Swift shipped; open work tracked as sub-issues: custom provider + auth [#3](https://github.com/kadraman/codefence/issues/3), Gradle/Maven BOM + go.sum [#4](https://github.com/kadraman/codefence/issues/4), baselines/suppressions [#5](https://github.com/kadraman/codefence/issues/5), deps cache tests + raw artifacts [#6](https://github.com/kadraman/codefence/issues/6)) — in-progress — deps — issue: https://github.com/kadraman/codefence/issues/7 — [specs/features/009-vulnerable-dependency-scanning-osv/](specs/features/009-vulnerable-dependency-scanning-osv/)

## Complete (`specs/complete/`)

- **001** `cli-and-commands` — complete — cli — issue: _none_ — [specs/complete/001-cli-and-commands/](specs/complete/001-cli-and-commands/)
- **002** `config-and-environment` — complete — config — issue: _none_ — [specs/complete/002-config-and-environment/](specs/complete/002-config-and-environment/)
- **003** `finding-model` — complete — findings — issue: _none_ — [specs/complete/003-finding-model/](specs/complete/003-finding-model/)
- **004** `output-formats` — complete — output — issue: _none_ — [specs/complete/004-output-formats/](specs/complete/004-output-formats/)
- **005** `scan-orchestrator` — complete — scan — issue: _none_ — [specs/complete/005-scan-orchestrator/](specs/complete/005-scan-orchestrator/)
- **006** `secure-coding-rules` — complete — secure-coding — issue: _none_ — [specs/complete/006-secure-coding-rules/](specs/complete/006-secure-coding-rules/)
- **007** `semgrep-compatible-secret-engine` — complete — secrets — issue: _none_ — [specs/complete/007-semgrep-compatible-secret-engine/](specs/complete/007-semgrep-compatible-secret-engine/)
- **008** `multi-ecosystem-manifest-extraction` — complete — deps — issue: _none_ — [specs/complete/008-multi-ecosystem-manifest-extraction/](specs/complete/008-multi-ecosystem-manifest-extraction/)
- **010** `hooks-and-background-scanning` — complete — hooks — issue: _none_ — [specs/complete/010-hooks-and-background-scanning/](specs/complete/010-hooks-and-background-scanning/)
- **011** `ai-assistant-install` — complete — install — issue: _none_ — [specs/complete/011-ai-assistant-install/](specs/complete/011-ai-assistant-install/)
- **013** `lockfile-aware-dependency-extraction` — complete — deps — issue: _none_ — [specs/complete/013-lockfile-aware-dependency-extraction/](specs/complete/013-lockfile-aware-dependency-extraction/)
- **015** `secret-rules-expansion` (22-rule semantic rule pack `1.0.0`; date-based pins retired and rejected) — complete — secrets — issue: https://github.com/kadraman/codefence/issues/9 — [specs/complete/015-secret-rules-expansion/](specs/complete/015-secret-rules-expansion/)

## Archive (`specs/archive/`)

None yet — superseded or wont-do specs move here.
