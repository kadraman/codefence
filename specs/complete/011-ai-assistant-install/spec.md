---
title: "AI Assistant Install"
id: 11
slug: "ai-assistant-install"
status: complete
authors: ["@kadraman"]
created: "2026-12-25"
updated: "2026-12-26"
issue: _none_
area: install
---

## Summary

`codefence install` merges non-destructive AI guardrail instructions for Cursor, Claude Code, and GitHub Copilot. Marker-based merge preserves existing user content.

## Problem Statement

AI assistants must automatically run local scans. Overwriting user instructions is unacceptable; marker-based merge is required.

## Behavior

| Target | If missing | If exists |
|--------|-----------|-----------|
| `AGENTS.md` | Create with guardrails section | Update only between `<!-- codefence-guardrails:start -->` and `<!-- codefence-guardrails:end -->` |
| `.claude/CLAUDE.md` | Same | Same |
| `.github/copilot-instructions.md` | Same | Same |
| `.cursor/rules/codefence-guardrails.mdc` | Write rule file | Update only this file |
| `.gitignore` | Add `.codefence/` | Append if missing |

Support `--dry-run`.

## Guardrail Instructions

Templates instruct agents to:

1. Run `codefence scan --staged` before completing tasks that changed code.
2. Fix findings and re-run until exit 0.
3. Not tell users to run scans unless the CLI is missing.

## Implementation

- **Install logic:** `src/install/assistantRules.ts`
- **Markers:** `src/install/markers.ts`
- **Templates:** `templates/ai/`

## Testing

- `tests/install.test.ts`, `tests/install.integration.test.ts`, `tests/templates.test.ts`

## References

- `docs/AI-ASSISTANTS.md`, `src/install/*`, `templates/ai/*`
