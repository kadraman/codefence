---
title: "Standalone executable builds of the codefence CLI"
id: 14
slug: "cli-standalone-executable"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/8"
area: cli
related:
  - "specs/complete/001-cli-and-commands/spec.md"
  - "specs/complete/011-ai-assistant-install/spec.md"
  - "specs/complete/010-hooks-and-background-scanning/spec.md"
---

# Feature Specification: Standalone executable builds of the codefence CLI

## Summary

Ship per-OS, single-file executables of the `codefence` CLI that run with **no Node.js, no npm install, and no npx** — distributed as GitHub Release assets with SHA256 checksums. The npm package keeps working unchanged; the executable is an additional distribution channel.

## Problem Statement

Today every consumer must install Node.js and run `npm install -D codefence` (or `npx --package=codefence ...`), even in non-JavaScript repos that only want a pre-commit scan or a one-off CI check. A downloadable binary lets users grab `codefence-linux-x64` from a release and run `codefence scan --staged` immediately — useful for CI containers, polyglot repos, and pre-commit hooks that should not depend on a package manager.

## Feasibility (investigated 2026-12-26)

This is practical for codefence specifically:

1. **Runtime dependencies are pure JS** — `undici` and `yaml` only, no native addons, so a bundled executable will not break on ABI mismatches.
2. **The CLI compiles to CommonJS** (`"type": "commonjs"`, `tsc` → `dist/`), which is exactly the format Node's Single Executable Application (SEA) requires: bundle `dist/` into one CJS file (esbuild), generate a SEA config, copy a stock Node binary, and inject the blob with postject.
3. **Prior art in this account**: beatbax spec 106 (`cli-standalone-executable`, planned) chose the same approach — Node SEA preferred, embedded-Node zip as fallback if SEA cannot handle the module graph.

### Packaging constraints found in this codebase

- Runtime assets are resolved by walking up from `__dirname`: `rules/secret/builtin.yml` (`src/scan/secret/builtinRules.ts`), `templates/ai/*` (`src/install/assistantRules.ts`), `hooks/` (`src/hooks/packageRoot.ts`), and `package.json` for the version (`src/version.ts`). Inside a SEA these walks fail — assets must be **embedded as SEA assets** (`sea.getAsset` / `sea.getAssetAsBlob`) or shipped as a sidecar directory next to the binary, with a resolution order: embedded → sidecar → `__dirname` walk (npm path unchanged).
- Version must be **injected at build time** for standalone builds (e.g. via esbuild `define`); the `package.json` walk remains for npm installs.
- SEA requires Node >= 20 to *build*. The release build job must run on Node 22; the CI test matrix (18/20/22) and npm `engines: ">=18"` stay unchanged. End users of the binary need nothing installed.

## Proposed Solution

### Behavior

1. `npm run build:sea` (name TBD) produces one executable per target OS/arch from the current `dist/` build.
2. The executable supports the full existing command surface (`scan`, `install`, `install-hooks`, `pre-commit`, `background-scan`, `version`) with identical behavior and exit codes to the npm CLI at the same commit.
3. `codefence version` prints the package version; on standalone builds a second line marks the build as standalone (e.g. `standalone (linux-x64, node <embedded>)`).
4. No new commands, flags, or config keys in v1.

### Distribution

1. **Stable**: assets attached to the `vX.Y.Z` GitHub Release, named `codefence-<version>-<os>-<arch>[.exe]`, plus `SHA256SUMS`.
2. **Development**: a rolling pre-release (tag `cli-dev`, `prerelease: true`) replaced in place on qualifying `main` pushes, for CI testing of the binary without a stable release.
3. **Signing**: v1 is unsigned with checksums only (macOS Gatekeeper / Windows SmartScreen warnings documented in release notes); Developer ID signing and notarization are a future enhancement.
4. npm publishing via the existing `npm publish` flow is unchanged and is NOT replaced.

### Target matrix (v1)

| Target | Notes |
| ------ | ----- |
| linux-x64 | primary CI target |
| darwin-arm64 | Apple Silicon |
| win-x64 | `.exe` |

(darwin-x64, linux-arm64 deferred — see Future Enhancements.)

### CLI Surface

No changes. `codefence version` output gains the standalone marker line only on standalone builds.

### Config And Environment

No new config. `CODEFENCE_*` env vars and `codefence-config.yml` behave identically (resolved against the user's cwd, not the binary location).

### Examples

```bash
# user machine with no Node installed
curl -L -o codefence https://github.com/kadraman/codefence-ai/releases/download/v0.2.0/codefence-v0.2.0-linux-x64
chmod +x codefence
./codefence scan --staged
./codefence version
# 0.2.0
# standalone (linux-x64, node v22.x)
```

## Implementation Plan

### Areas Touched

- `scripts/sea/` (new): esbuild bundle config, `sea-config.json` template, postject injection script, asset embedding
- `src/version.ts`: build-time version injection for SEA builds (`sea.isSea()` branch), npm walk unchanged
- `src/scan/secret/builtinRules.ts`, `src/install/assistantRules.ts`, `src/hooks/packageRoot.ts`: asset resolution order embedded → sidecar → `__dirname` walk
- `.github/workflows/release.yaml` (new): build matrix (3 targets), SEA packaging, upload assets + `SHA256SUMS` to `v*` releases; rolling `cli-dev` pre-release job on `main` pushes touching `src/`, `scripts/sea/`, or lockfile
- `tests/`: unit tests for asset resolution and version injection; CI smoke job running the binary with Node removed from PATH
- `README.md` / `docs/`: "Install as a standalone binary" section

### Step-by-Step Plan

1. Spike: esbuild-bundle `dist/src/cli.js` to a single CJS file; verify it runs with plain `node` (no `__dirname` asset reads yet).
2. Embed assets (`rules/secret/builtin.yml`, `templates/ai/*`, `hooks/*`) as SEA `assets`; add `sea.getAsset` resolution with sidecar and `__dirname` fallbacks; unit-test all three paths.
3. Build-time version injection; `version` command standalone marker.
4. SEA config + postject script; produce a local linux-x64 binary; smoke test `--version` and `scan` on `examples/deps` with no Node on PATH.
5. Release workflow: 3-target matrix, upload to `v*` release with `SHA256SUMS`; `cli-dev` rolling pre-release.
6. Parity test in CI: run npm CLI and standalone binary over `examples/deps` and diff NDJSON output.
7. Docs: README install section + release notes template.

### Backward Compatibility

Fully additive. npm package, commands, flags, exit codes, and output formats are unchanged. `engines` stays `>=18` for npm; only the release build requires Node >= 22.

### Security Considerations

1. **Supply chain**: binaries distributed only via GitHub Releases with `SHA256SUMS`; release workflow uses `permissions: contents: write` scoped to release jobs only.
2. **Embedded assets are read-only**: the binary never writes into its own bundle; `install`/`install-hooks` still write only into the user's repo.
3. **No exfiltration**: the standalone binary scans the user's cwd exactly like the npm CLI; remote calls remain OSV/secret-rule-bundle endpoints only.
4. **Unsigned v1**: documented Gatekeeper/SmartScreen friction; checksum verification documented in README.
5. False-positive risk: none — behavior parity is enforced by the CI parity test, and scanner behavior is locked by the existing test suite (see AGENTS.md "Locked behavior").

## Testing Strategy

### Unit Tests

- Asset resolution: embedded (mocked `sea.getAsset`), sidecar dir, `__dirname` walk fallback, and error when none found
- `getVersion()` under SEA (injected constant) vs npm (package.json walk)
- Bundle self-containment: run bundled CJS with `node` from a temp dir with no `node_modules`

### Integration Tests

- CI smoke: download/build the linux-x64 binary, run with Node removed from PATH: `version`, `scan --staged` on a fixture repo, `scan` on `examples/deps`
- Parity: `codefence scan --format json` via npm CLI vs standalone binary on the same fixture — identical findings JSON
- `install-hooks` from the standalone binary writes a pre-commit hook that invokes the binary path

### Required Validation Commands

```bash
npm test
npm run lint
npm run codefence
```

Plus the CI binary smoke and parity jobs. Feature is not complete until all pass.

## Migration Path

None required — additive channel. Users who want the binary download it; npm users are unaffected.

## Implementation Checklist

- [ ] esbuild single-file CJS bundle runs under plain node
- [ ] Assets embedded/resolved in SEA (embedded → sidecar → walk)
- [ ] Build-time version injection + standalone marker in `version`
- [ ] SEA + postject build script produces linux-x64 binary
- [ ] Smoke test with no Node on PATH (`version`, `scan`)
- [ ] Release workflow: 3 targets, `v*` release assets + `SHA256SUMS`, `cli-dev` rolling pre-release
- [ ] CI parity test (npm CLI vs binary NDJSON)
- [ ] Unit tests for resolution/injection
- [ ] `npm test`, `npm run lint`, `npm run codefence` pass
- [ ] README/docs updated with binary install instructions

## Future Enhancements

- darwin-x64, linux-arm64, win-arm64 targets
- macOS Developer ID signing + notarization, Windows Authenticode
- Homebrew tap / package-manager distribution of the binary
- Auto-update for the standalone binary
- Fallback distribution: zip embedding a private Node runtime, if SEA proves unworkable (per beatbax 106 plan)
- `bun build --compile` as an alternative packager (evaluate only if SEA fails; changes runtime semantics)

## Open Questions

1. SEA asset embedding vs sidecar directory — embed (larger binary, zero config) or sidecar (smaller, must keep files together)? Decide in the spike.
2. Should `install-hooks` from a standalone binary reference the binary by absolute path in the hook, or expect it on PATH? (Absolute path is more reliable for a downloaded binary.)
3. Release tag naming: reuse `vX.Y.Z` (codefence npm version) vs a separate scheme? Reuse `v*` is simpler — one release page.
4. Should the rolling dev pre-release be gated on paths (`src/**`, `scripts/sea/**`, lockfile) like beatbax's `cli-dev`, or on every main push?

## References

- Node.js Single Executable Applications: https://nodejs.org/api/single-executable-applications.html
- postject: https://github.com/nodejs/postject
- esbuild bundling: https://esbuild.github.io/
- Prior art in this account: beatbax `specs/features/106-cli-standalone-executable/` (spec + plan, issue kadraman/beatbax#244)
- `src/version.ts`, `src/hooks/packageRoot.ts`, `src/scan/secret/builtinRules.ts`, `src/install/assistantRules.ts` (asset/version resolution to adapt)
- `package.json` (`bin`, `files`, `engines`), `.github/workflows/ci.yaml` (matrix to extend)
