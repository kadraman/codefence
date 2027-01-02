# Changelog

## 0.4.0 - 2027-01-02

### Added

- C/C++ source scanning: `.c`, `.h`, `.cpp`, `.cc`, `.cxx`, `.hpp`, `.hh`, and `.ipp` files are now scanned by the `code` aspect, with new C/C++-scoped secure-coding rules `no-gets`, `no-unsafe-str-fn`, `no-system-popen`, and `no-exec-family` (issue #33, spec 026). Repositories with C/C++ files may report new findings where `codefence scan` previously exited 0 — intended.
- New `codefence scan --changed` mode scans every task-changed path — staged, unstaged, and untracked files — with NUL-safe path parsing (whitespace in filenames preserved) and discovery anchored at the repository root, so it works from any subdirectory; it cannot be combined with `--staged`, and `--paths` still overrides Git change discovery. The installed AI guardrail templates now require `codefence scan --changed` (with `codefence scan --staged` as an additional check), so a scan that exits 0 can no longer have missed unstaged or untracked task changes (issue #31, spec 033).

### Changed

- Generic `secret-high-entropy` detection now scores candidates with charset-aware normalized entropy by default: the Shannon entropy of a token-like value is normalized by its detected charset (hex, base32, base62, base64, or mixed) to the base64 scale (max 6.0 bits/char), so pure-hex secrets (raw entropy maxes at 4.0) are detectable at the default `4.2` threshold (issue #20, spec 024). `--secret-entropy-mode absolute` (also `CODEFENCE_SECRET_ENTROPY_MODE` or `secret.entropy_mode` in `codefence-config.yml`) restores the previous raw bits/char scoring.
- Generic entropy no longer flags path-only shorthand scheme values such as `github:owner/repo/path`; values containing userinfo (`@`), query (`?`), or fragment (`#`) are still evaluated (issue #30, spec 032).

## 0.3.0 - 2026-12-29

### Breaking changes

- Built-in secret rule packs now use semantic versions independent of the npm package. The current pack is `1.0.0` with 22 rules. The date-based `2026-05-25` and `2026-12-26` pins are retired and rejected; no historical snapshots or aliases are provided.
- Generic `secret-high-entropy` detection now evaluates only token-like assignment values without whitespace. Natural-language prose, CSS declarations, math expressions, and JSX prose are no longer generic entropy candidates. Specific YAML rules are unchanged, including password-assignment detection for values containing spaces.

### Migration

Remove the old rule-pack version pin to use the latest pack, or select `1.0.0` explicitly.

CLI:

```bash
codefence scan --staged --secret-default-rules-version 1.0.0
```

Environment:

```bash
CODEFENCE_SECRET_DEFAULT_RULES_VERSION=1.0.0 codefence scan --staged
```

`codefence-config.yml`:

```yaml
secret:
  default_rules_version: "1.0.0"
```

Applications that relied on generic entropy detection for an unknown credential format containing whitespace must define an explicit YAML rule for that format.

### Release hardening

- Added end-to-end rule-pack migration tests for CLI flags, environment variables, and repository config files.
- Added regression coverage for the YAML, CSS, math-expression, and JSX entropy false positives reported in issues #22 and #23, plus positive controls for token and password detection.
- Extended the release workflow to smoke-test the default pack, the explicit `1.0.0` pin, and rejection of both retired date pins from the published artifact.
