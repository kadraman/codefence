# Contributing to codefence

## Development setup

### Prerequisites

- Node.js 18.17 or newer
- Git

### Clone and install

```bash
git clone https://github.com/kadraman/codefence.git
cd codefence
npm install
```

`npm install` runs `prepare`, which compiles TypeScript to `dist/`.

### Day-to-day commands

| Command | Purpose |
| ------- | ------- |
| `npm run build` | Compile `src/` → `dist/` |
| `npm test` | Build and run unit tests |
| `npm run test:docs` | Validate documentation, links, examples, and the packed quickstart |
| `npm run lint` | Typecheck without emitting files |
| `npm run codefence` | Build, then `codefence scan --staged` (this repo) |
| `npm run install:hooks` | Install Git pre-commit + IDE hook configs in this repo |
| `npm run install:ai` | Merge AI assistant instruction templates in this repo |

During development you can also run `node dist/src/cli.js scan --staged` before linking the `codefence` binary.

### Project layout

```text
src/              TypeScript source
  scan/           Unified scan orchestrator
    aspects/      secrets and deps (security scanning aspects)
  rules/          Rule implementations (secrets and dependency vulnerability checks)
dist/             Compiled output (gitignored; included in npm tarball; `npm run clean`)
tests/            Node test runner tests
docs/             Consumer guides and reference documentation
examples/         Sample hooks and vulnerable fixtures for consumer repos
templates/ai/     AI assistant instruction templates
.cursor/          Installed Cursor rule (from templates)
.claude/          Claude Code instructions template
.github/          GitHub Copilot instructions template
hooks/            Git pre-commit + IDE background-scan scripts
scripts/          Install helpers and documentation validation
.codefence/       Local cache and debounce state (gitignored)
```

### Documentation

- Keep `README.md` as a short consumer quickstart.
- Put task-oriented consumer guides and reference material in `docs/`, indexed by `docs/README.md`.
- Keep maintainer development and release instructions in this file.
- Keep authoritative behavior proposals and shipped behavior contracts in `specs/`; do not document draft features as available.
- Distinguish the npm package version from the independent secret rule-pack version.

Run `npm run test:docs` after documentation changes. It checks relative links, documented CLI flags, YAML examples, version consistency, and a packed-package quickstart in a temporary consumer project.

### Adding a scan aspect

1. Add an id to `ASPECT_IDS` in `src/scan/types.ts`.
2. Implement `ScanAspect` in `src/scan/aspects/`.
3. Register it in `ASPECT_REGISTRY` in `src/scan/runner.ts`.
4. Document CLI/env options in `printScanHelp()` and the relevant guides in `docs/`.

### Testing changes locally in another project

**Option 1: `npm link`**

```bash
# In this repository
npm link

# In your application repo
npm link codefence
codefence scan --staged
```

**Option 2: install from a local path**

```json
"devDependencies": {
  "codefence": "file:../codefence"
}
```

**Option 3: `npx` from the repo root (while developing)**

```bash
cd /path/to/your-app
npx --package=file:/path/to/codefence codefence scan --staged
```

### Pull requests

1. Branch from `main`.
2. Run `npm test`, `npm run lint`, and `npm run codefence` before opening the PR.
3. Run `npm run test:docs` when documentation, examples, or package metadata change.
4. Update the relevant consumer guides and `CONTRIBUTING.md` if behavior, CLI flags, or maintainer processes change.
5. Keep scans local/embedded; external security CLIs belong in separate CI pipelines, not in this package.

---

## Release and publish to npm

| | |
| --- | --- |
| **npm package** | `codefence` |
| **CLI binary** | `codefence` |

### Maintainer prerequisites

- npm account with publish access to the `codefence` package
- Two-factor authentication enabled on npm (required)
- Trusted publisher configured on npmjs (see below) — no `NPM_TOKEN` is used anywhere
- Logged in locally only for the one-time first publish: `npm login`

### Versioning

Follow [Semantic Versioning](https://semver.org/):

- **PATCH** — bug fixes, rule tweaks, docs
- **MINOR** — new rules or backward-compatible CLI options
- **MAJOR** — breaking CLI or config changes

Bump `version` in `package.json` before each release.

### Pre-release checklist

```bash
npm ci
npm test
npm run lint
npm run test:docs
npm pack --dry-run
```

Confirm the tarball contains `dist/`, `rules/`, `hooks/`, `templates/`, `README.md`, `CHANGELOG.md`, and `LICENSE`. `prepack` runs `npm run build` so `dist/` is current.

Optional smoke test:

```bash
npm pack
mkdir -p /tmp/codefence-test
cd /tmp/codefence-test
npm init -y
npm install /path/to/codefence/codefence-*.tgz
npx codefence scan --help
```

The wildcard must expand to exactly one tarball. Remove older tarballs first or pass the exact filename; `npm pack` names the artifact `codefence-<package-version>.tgz`.

### Publish to npmjs.com

`publishConfig.access` is set to `public` in `package.json`.

**First publish** (one-time; already done for `v0.1.0`) — from a logged-in CLI with 2FA:

```bash
npm login
npm publish --access public
```

**Subsequent releases — automated via tag push**

Update `CHANGELOG.md` and choose the appropriate version command: `patch` for compatible fixes, `minor` for features and breaking changes while on 0.x, or `major` for breaking changes after 1.0.0.

```bash
npm version minor        # features / breaking changes while on 0.x; creates commit + tag
# npm version patch      # compatible fixes
# npm version major      # breaking changes after 1.0.0
git push origin main --tags   # the tag push triggers .github/workflows/release.yaml
```

`.github/workflows/release.yaml` runs lint + tests, verifies the tag matches `package.json`, then publishes with `npm publish --provenance --access public` using **npm trusted publishing (OIDC)** — no `NPM_TOKEN` secret. It smoke-tests the published package from the registry, including the default rule pack, an explicit semantic rule-pack pin, and rejection of both retired date pins with migration guidance. Registry `ETARGET` responses are retried up to 20 times with a fresh npm cache per attempt; other installation errors fail immediately. The workflow then creates the GitHub Release with `SHA256SUMS`. Provenance attestations are generated automatically with trusted publishing.

**Dogfooding rule:** this repo keeps `codefence` itself in `devDependencies` so CI installs the published package. The pin must always point at an **already-published** version — the release workflow runs `npm ci` before publishing — so bump it to the just-released version in a follow-up PR *after* the release, never inside the release commit.

### Trusted publisher setup (one-time — do interactively with 2FA)

2FA-bypass tokens are being deprecated (sensitive account ops ~Aug 2026, direct publish ~Jan 2027 — see the [GitHub Changelog](https://blog.github.com/changelog/2026-07-08-npm-install-time-security-and-gat-bypass2fa-deprecation/)), so configure this by hand now:

1. Go to <https://www.npmjs.com/package/codefence/settings> → **Trusted publishing** tab → *Add trusted publisher* → **GitHub Actions**:
   - Organization/user: `kadraman`
   - Repository: `codefence`
   - Workflow filename: `release.yaml` (i.e. `.github/workflows/release.yaml`)
   - Environment: `release`
   - Allowed action: **`publish`** — configs created after 2026-09-03 default to "stage publish" only, so tick direct `npm publish` explicitly
2. Recommended: `npm access set mfa=publish` on the package, disabling access-token publishing so only OIDC (or interactive 2FA) can publish.
3. CLI alternative (npm ≥ v11): `npm trust github --allow-publish` from this repo.

### After publish

- Verify at <https://www.npmjs.com/package/codefence> (provenance badge on the version)
- `npm view codefence versions` and `npm audit signatures codefence`
- The workflow creates the GitHub Release for the tag with `SHA256SUMS`; edit the notes using `CHANGELOG.md` so breaking changes and migration steps are prominent
- Consumers should pin the newly published npm package version in `devDependencies`.

### Consumer install

```bash
npm install -D codefence
codefence scan --staged

npm install -g codefence
npx --package=codefence codefence scan --staged
```

GitHub installs (`github:kadraman/codefence`) remain supported for forks and pre-release testing. Note for npm v12+: git dependencies and dependency lifecycle scripts are opt-in there — install with `npm install --allow-git` and approve the `prepare` build script (`npm approve-scripts codefence`).
