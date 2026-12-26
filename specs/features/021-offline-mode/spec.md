---
title: "Offline / air-gapped scanning mode"
id: 21
slug: "offline-mode"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/15"
area: deps
related:
  - "specs/features/009-vulnerable-dependency-scanning-osv/spec.md"
  - "specs/complete/002-config-and-environment/spec.md"
---

# Feature Specification: Offline / air-gapped scanning mode

## Summary

Support restricted CI environments with no outbound network: a `--offline` mode plus vendored data sources — a local OSV snapshot for deps and bundled-only secret rules — with fast, actionable errors instead of 15s timeouts.

## Problem Statement

`deps` queries api.osv.dev and secret rules may fetch a remote bundle; in air-gapped runners every scan stalls on timeouts and then fails opaquely. Regulated environments need scanning that works with zero egress.

## Proposed Solution

### Behavior

1. `--offline` flag / `CODEFENCE_OFFLINE=1` / config `scan.offline: true`:
   - deps aspect uses a local advisory source instead of OSV HTTP: either `deps.provider_url` pointing at a `file://` snapshot, or a bundled snapshot updated via `codefence deps update-snapshot <dir>` (downloads OSV ecosystem dumps on a connected machine, imports locally)
   - secret rules: bundled rules only; remote bundle refresh is skipped with a clear stderr note (unless a cached verified bundle exists, per spec 020)
2. Any required network access in offline mode fails fast (no retries, immediate actionable error naming the missing data and the command to fetch it).
3. `codefence deps snapshot` subcommands: `update` (fetch + import), `path` (print active snapshot path).

### CLI Surface / Config

- `codefence scan --offline`
- `codefence deps update-snapshot [--ecosystems npm,pypi,...] [--dir .codefence/osv-snapshot]`
- config: `deps.snapshot_dir`, `scan.offline`

## Implementation Plan

### Areas Touched

- `src/scan/deps/provider.ts` (file:// provider), new `src/scan/deps/snapshot.ts`, `src/scan/secret/remoteRules.ts` (offline skip), `src/scan/parseOptions.ts`, `src/scan/repoConfig.ts`, `src/cli.ts`, tests, docs

### Step-by-Step Plan

1. `--offline` plumbing + fail-fast in HTTP client
2. file:// OSV provider reading a snapshot directory (querybatch over local JSON)
3. `deps update-snapshot` command (runs online, writes snapshot)
4. secret rules offline behavior
5. Tests with a fixture snapshot; docs

### Backward Compatibility

Additive; default online behavior unchanged.

### Security Considerations

Snapshots are data: verify snapshot integrity with sha256 manifest written at update time and checked at load (aligns with spec 020). Offline mode must not silently skip the deps aspect — it must either answer from the snapshot or fail loudly.

## Testing Strategy

- Unit: file provider query/match, offline fail-fast, snapshot manifest check
- Integration: scan `examples/deps` fully offline with a fixture snapshot
- `npm test`, `npm run codefence`

## Implementation Checklist

- [ ] `--offline` + config/env plumbing
- [ ] fail-fast network errors in offline mode
- [ ] file:// OSV snapshot provider
- [ ] `codefence deps update-snapshot` with sha256 manifest
- [ ] secret rules offline behavior
- [ ] tests + docs; `npm test`, `npm run codefence` pass

## Future Enhancements

- Delta updates for snapshots
- Private OSV mirror as provider_url (works today via http, document it)
- Offline MCP mode (spec 012)

## Open Questions

1. Bundle a minimal snapshot in the npm package (size) vs fetch-on-demand? (Recommend fetch-on-demand; package stays small.)
2. Snapshot format: OSV's native zip dumps vs a flattened query index? (Flattened index = faster lookup; decide in spike.)

## References

- OSV API + database dumps: https://osv.dev/docs, https://google.github.io/osv.dev/api/
- `src/scan/deps/provider.ts`, `src/scan/deps/httpClient.ts`
