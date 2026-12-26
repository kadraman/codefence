---
title: "codefence GitHub Action for PR and CI scans"
id: 18
slug: "github-action"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/12"
area: ci
related:
  - "specs/complete/001-cli-and-commands/spec.md"
  - "specs/features/017-sarif-output-code-scanning/spec.md"
---

# Feature Specification: codefence GitHub Action

## Summary

Ship a first-party `action.yml` (node20 or composite) that runs `codefence scan` in CI/PR workflows — on the PR diff by default — optionally uploads SARIF and posts a PR comment summary. Follows the conventions of the fixbrief-ai action already used in this repo.

## Problem Statement

The repo dogfoods fixbrief-ai for PR review but has no action for its own scanner; users must hand-write checkout + npm install + run steps in every repo that wants codefence in CI.

## Proposed Solution

### Behavior

1. Inputs (all optional): `paths`, `only`, `skip`, `format` (default table), `sarif-upload` (bool, default false), `comment` (bool, default true on PRs), `fail-on` (severity threshold, default `low` i.e. any finding fails), `install-mode` (npm package vs standalone binary from spec 014 — later).
2. On `pull_request`: scan the PR diff (`origin/<base>...<head>` semantics, fetch-depth 0 like the fixbrief-ai workflow); on push to main: full `--deps-scope tree`? Keep default `scan` scope; document.
3. PR comment: single marker-based summary comment (create or update, like fixbrief-ai's progress comment) listing findings count by severity + top findings; no inline comments in v1.
4. SARIF: when `sarif-upload: true`, write `codefence.sarif` and upload via `github/code-scanning-action/upload-sarif@v3` (spec 017).
5. Fork PRs: `if: github.event.pull_request.head.repo.full_name == github.repository` guard (same as fixbrief-ai.yaml) so no secrets are used on forks.

### CLI Surface / Config

No CLI changes; the action is a thin wrapper. Config file in the scanned repo is honored automatically.

## Implementation Plan

### Areas Touched

- `action.yml` (new, repo root), `scripts/action/` entrypoint if composite, `.github/workflows/codefence.yaml` (dogfood on this repo's PRs), `README.md` usage section, `tests/` for the comment/summary formatting logic if factored into `src/`

### Step-by-Step Plan

1. `action.yml` + entrypoint running the packaged CLI (pin action version/tag strategy: `kadraman/codefence-ai@v1` floating tag like fixbrief-ai)
2. PR comment create/update logic with HTML marker
3. SARIF upload optional path
4. Dogfood workflow in this repo
5. Docs (README "CI" section with copy-paste workflow)

### Backward Compatibility

Additive; no CLI changes.

### Security Considerations

- `permissions: contents: read, pull-requests: write, security-events: write` (only when sarif-upload), fork guard
- Never echo secrets into logs; findings snippets keep redaction
- PR comment must not leak finding snippets from private forks (fork guard covers it)

## Testing Strategy

- Unit tests for summary/comment formatting (factor into `src/` so it's testable)
- Dogfood workflow on this repo exercises the action end-to-end on PRs
- `npm test`, `npm run codefence`

## Implementation Checklist

- [ ] `action.yml` + entrypoint
- [ ] PR diff scoping, fork guard
- [ ] marker-based PR summary comment
- [ ] optional SARIF upload
- [ ] dogfood workflow `.github/workflows/codefence.yaml`
- [ ] unit tests + `npm test` + `npm run codefence` pass
- [ ] README CI docs

## Future Enhancements

- Inline PR review comments on findings (line-anchored, like fixbrief-ai)
- Standalone-binary install mode (spec 014) to skip npm install in the action
- Scheduled full-repo scans

## Open Questions

1. node20 action vs composite? (node20 simpler; composite allows calling the standalone binary later)
2. Default scan scope on PRs: PR diff only, or diff + `--deps-scope tree` when manifests changed?

## References

- `.github/workflows/fixbrief-ai.yaml` (conventions to mirror)
- fixbrief-ai `action.yml` (input/permission patterns)
- GitHub Actions metadata syntax
