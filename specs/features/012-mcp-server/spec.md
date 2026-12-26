---
title: "MCP Server for AI Agent Queries"
id: 12
slug: "mcp-server"
status: draft
authors: ["@kadraman"]
created: "2026-12-25"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/2"
area: mcp
---

## Summary

Add `codefence mcp`: a **Model Context Protocol** server (stdio transport) that exposes security-scan tools so AI agents can invoke structured operations (`scan`, `get_findings`, `query_by_path`, `deps_lookup`, and supporting tools) without shelling out to the CLI for every query. The server reuses the same scan library as the CLI.

## Problem Statement

Agent loops that repeatedly spawn `codefence scan` pay Node.js process startup cost on every invocation and must parse human/NDJSON text from a shell. MCP provides discoverable tools with JSON schemas, long-lived process reuse (amortizes startup), and safer structured results for tool-calling models.

## Proposed Solution

### Transport (v1)

1. **Primary:** MCP **stdio** — newline-delimited JSON-RPC 2.0 on stdin/stdout; logs on **stderr only**.
2. **Not in v1:** Streamable HTTP (may be a later feature spec).
3. Protocol alignment: MCP specification revisions **2024-11-05** minimum; prefer compatibility with **2025-06-18** tools shape (`name`, `description`, `inputSchema`, optional `outputSchema` / annotations).
4. On `initialize`, declare capability: `{ "tools": {} }`.

### Process model

```text
Agent host  --spawns-->  codefence mcp --cwd <repo>
                stdin/stdout JSON-RPC
                stderr logs
```

1. Working directory defaults to cwd; `--cwd` overrides repo root for all tools.
2. Config load uses same precedence as CLI relative to that cwd.
3. Compiled secret rules and HTTP clients persist for the process lifetime.
4. In-memory **last scan result** store powers `get_findings` / `query_by_path` as **read-only** views. Only `scan` runs a scan and replaces the store.

### Tools (v1 required)

#### 1. `scan`

Run a full guardrail scan (same semantics as `codefence scan`).

**Input schema:**
```json
{
  "type": "object",
  "properties": {
    "staged": { "type": "boolean", "default": false },
    "paths": { "type": "array", "items": { "type": "string" } },
    "only": { "type": "array", "items": { "type": "string", "enum": ["code", "deps"] } },
    "skip": { "type": "array", "items": { "type": "string", "enum": ["code", "deps"] } },
    "depsScope": { "type": "string", "enum": ["changed", "tree"] },
    "secretMinConfidence": { "type": "string", "enum": ["low", "medium", "high"] },
    "refreshDeps": { "type": "boolean", "default": false }
  },
  "additionalProperties": false
}
```

**Result:**
```json
{
  "ok": true,
  "exitCode": 0,
  "aspects": [{ "aspect": "code", "status": "ok", "exitCode": 0 }],
  "findings": [],
  "findingCount": 0,
  "durationMs": 42
}
```

#### 2. `get_findings`

Return findings from the last scan store (filtered). Does **not** run a scan.

**Input schema:**
```json
{
  "type": "object",
  "properties": {
    "kind": { "type": "string", "enum": ["code", "secret", "dependency"] },
    "severityMin": { "type": "string", "enum": ["critical", "high", "medium", "low"] },
    "ruleId": { "type": "string" },
    "limit": { "type": "integer", "minimum": 1, "maximum": 500, "default": 100 },
    "offset": { "type": "integer", "minimum": 0, "default": 0 }
  }
}
```

#### 3. `query_by_path`

Filter findings for one path or prefix from the last scan store. Does **not** run a scan.

**Input schema:**
```json
{
  "type": "object",
  "required": ["path"],
  "properties": {
    "path": { "type": "string", "description": "Repo-relative file or directory prefix" },
    "includeChildren": { "type": "boolean", "default": true }
  }
}
```

#### 4. `deps_lookup`

Query vulnerability info for explicit package coordinates (uses OSV client + cache; does not require a prior full scan).

**Input schema:**
```json
{
  "type": "object",
  "required": ["packages"],
  "properties": {
    "packages": {
      "type": "array",
      "minItems": 1,
      "maxItems": 100,
      "items": {
        "type": "object",
        "required": ["ecosystem", "name", "version"],
        "properties": {
          "ecosystem": { "type": "string" },
          "name": { "type": "string" },
          "version": { "type": "string" }
        }
      }
    },
    "refresh": { "type": "boolean", "default": false }
  }
}
```

#### 5. `get_status` (supporting)

Return server health: version, cwd, config loaded, last scan timestamp, aspect defaults.

#### 6. `list_rules` (supporting)

Summarize active secret rule IDs + builtin secure-coding rule IDs (no full regex bodies by default).

### Tool annotations

| Tool | readOnlyHint | destructiveHint | idempotentHint |
| ---- | ------------ | --------------- | -------------- |
| `scan` | false | false | false |
| `get_findings` | true | false | true |
| `query_by_path` | true | false | true |
| `deps_lookup` | true | false | true |
| `get_status` | true | false | true |
| `list_rules` | true | false | true |

### CLI surface

```bash
codefence mcp
codefence mcp --cwd /repo
codefence mcp --log-level debug
```

### Security

1. Tools operate only on `--cwd` filesystem; reject absolute paths that escape cwd.
2. Do not return full file contents — findings evidence only.
3. Scan mutex: max 1 concurrent scan; reject overlapping `scan` with clear error.
4. `deps_lookup` sends only coordinates to OSV, never source file bodies.

### Host integration example

```json
{
  "mcpServers": {
    "codefence": {
      "command": "codefence",
      "args": ["mcp", "--cwd", "/path/to/repo"]
    }
  }
}
```

## Implementation Plan

### Areas Touched

- `src/mcp/` — new module: stdio JSON-RPC loop, tool registry, handlers
- `src/cli.ts` — add `mcp` command dispatch
- `src/scan/runner.ts` — expose scan API for MCP tool handlers
- `src/index.ts` — export MCP server factory for library consumers
- `templates/ai/*` — update guardrail templates to mention MCP
- `tests/mcp*.test.ts` — unit + integration tests
- `docs/AI-ASSISTANTS.md` — document MCP setup

### Step-by-Step Plan

1. Create `src/mcp/` module with stdio JSON-RPC 2.0 loop (newline-delimited).
2. Implement tool registry with JSON Schema validation.
3. Implement `scan` tool handler calling existing `runScan`.
4. Implement in-memory last-scan result store.
5. Implement `get_findings`, `query_by_path` read-only query tools.
6. Implement `deps_lookup` using existing OSV client.
7. Implement `get_status`, `list_rules` supporting tools.
8. Add scan mutex to prevent concurrent scans.
9. Add path confinement validation.
10. Wire `mcp` command into `cli.ts`.
11. Write unit + integration tests with scripted JSON-RPC sequences.
12. Update AI assistant templates and docs.

### Backward Compatibility

Fully additive. No changes to existing CLI commands, flags, or output formats. MCP is a new opt-in command.

### Security Considerations

1. **Path confinement:** Reject paths escaping `--cwd` after resolve.
2. **No content exfiltration:** Tools return finding evidence snippets only, never full file contents.
3. **Scan mutex:** Prevent resource exhaustion from concurrent scan requests.
4. **Stderr-only logging:** Never write non-MCP bytes to stdout.

## Testing Strategy

### Unit Tests

1. Path escape rejection.
2. Finding filters for `get_findings` / `query_by_path`.
3. Mutex rejects concurrent scans.
4. JSON Schema validation for tool inputs.

### Integration Tests

1. Full `initialize` → `tools/list` → `tools/call` scripted sequence.
2. `get_findings` returns prior scan without second git walk when cached.
3. `deps_lookup` against mock OSV server.
4. stdout contains only valid MCP messages.

### Required Validation Commands

```bash
npm test
npm run codefence
```

## Migration Path

N/A — new opt-in command. Existing CLI workflows unchanged.

## Implementation Checklist

- [ ] `codefence mcp` stdio server
- [ ] Tools: `scan`, `get_findings`, `query_by_path`, `deps_lookup`, `get_status`, `list_rules`
- [ ] JSON Schema inputs validated
- [ ] Path confinement to cwd
- [ ] Scan mutex
- [ ] In-memory last-scan store
- [ ] Integration JSON-RPC tests
- [ ] Templates mention MCP
- [ ] `npm test` passes
- [ ] User-facing docs updated

## Future Enhancements

1. Streamable HTTP transport for remote agents.
2. MCP resources for last NDJSON report.
3. Progress notifications during long OSV queries.
4. Optional allowlist management tools.

## Open Questions

1. Exact MCP protocol version string to negotiate first — resolve during implementation against target hosts (Cursor/Claude).
2. Empty git file set: document fallback to empty findings + warning on stderr.
3. Which MCP SDK to use vs hand-rolled JSON-RPC — evaluate bundle size impact.

## References

- https://modelcontextprotocol.io/specification/2025-06-18/server/tools
- https://modelcontextprotocol.io/specification/2025-03-26/basic/transports
- `src/cli.ts`, `src/scan/runner.ts`, `src/scan/types.ts`
