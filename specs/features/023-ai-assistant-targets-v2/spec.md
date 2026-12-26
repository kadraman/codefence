---
title: "Extend codefence install AI-assistant targets (Mistral Vibe, Windsurf, Cline, Roo Code)"
id: 23
slug: "ai-assistant-targets-v2"
status: draft
authors: ["@kadraman"]
created: "2026-12-26"
updated: "2026-12-26"
issue: "https://github.com/kadraman/codefence-ai/issues/17"
area: install
related:
  - "specs/complete/011-ai-assistant-install/spec.md"
  - "docs/AI-ASSISTANTS.md"
---

# Feature Specification: Extend `codefence install` AI-assistant targets

Extends shipped spec **011** (`ai-assistant-install`). Marker-based, non-destructive merge stays the core guarantee.

## Summary

Today `codefence install` writes guardrails into `AGENTS.md` (root), `.claude/CLAUDE.md`, `.github/copilot-instructions.md`, and `.cursor/rules/codefence-guardrails.mdc`. The root `AGENTS.md` target already covers every AGENTS.md-reading assistant — **including Mistral Vibe and OpenAI Codex** — but Vibe is not named anywhere, and assistants with dedicated rule directories (Windsurf, Cline, Roo Code) get nothing.

## Problem Statement

1. Mistral Vibe users (this repo's own agent) read the project `AGENTS.md`, so they are covered mechanically — but `docs/AI-ASSISTANTS.md` and the template don't say so, so Vibe users think they're unsupported.
2. Windsurf (`.windsurf/rules/*.md`), Cline (`.clinerules/*.md`), and Roo Code (`.roo/rules/*.md`) have first-class rule files that `codefence install` ignores.

## Proposed Solution

### Behavior

1. Keep all existing targets and marker semantics unchanged.
2. Add marker-based markdown targets, each its own file so existing user files are never touched:
   - `.windsurf/rules/codefence-guardrails.md`
   - `.clinerules/codefence-guardrails.md`
   - `.roo/rules/codefence-guardrails.md`
   Each uses the existing fragment merge (create with markers; update only between `<!-- codefence-guardrails:start/end -->`).
3. Rename/document the universal target: root `AGENTS.md` explicitly documented as covering **Mistral Vibe, OpenAI Codex, and any AGENTS.md-convention tool**; add a "Mistral Vibe" section to `docs/AI-ASSISTANTS.md` (project `AGENTS.md` is read by Vibe; user-level `~/.vibe/AGENTS.md` can carry the same block for global coverage — document, don't write to home dir).
4. `codefence install` output lists each target written/updated (already does) — extend to the new ones; `--dry-run` unchanged.
5. Templates: reuse `codefence-guardrails.fragment.md` for the new targets (same guardrail text).

### CLI Surface / Config

No new flags. `codefence install --dry-run` previews the new targets too.

## Implementation Plan

### Areas Touched

- `src/install/assistantRules.ts` (`MARKDOWN_TARGETS` list), `templates/ai/` (no new files needed if fragment reused), `tests/install.test.ts`, `tests/install.integration.test.ts`, `tests/templates.test.ts`, `docs/AI-ASSISTANTS.md`, README pointer

### Step-by-Step Plan

1. Add the three targets to `MARKDOWN_TARGETS` with fragment template
2. Update install output/help text listing targets
3. Tests: create + merge for each new target; ensure existing user files untouched
4. Docs: AI-ASSISTANTS.md gains Mistral Vibe / Codex / Windsurf / Cline / Roo sections

### Backward Compatibility

Additive. Repos that already ran install just gain the new files on re-run.

### Security Considerations

None new — same marker-merge safety as spec 011; never write outside the repo (no `~/.vibe` writes).

## Testing Strategy

- Unit/integration: fresh repo → all 7 targets created; existing files → only marker blocks updated; `.gitignore` handling unchanged
- `npm test`, `npm run codefence`

## Implementation Checklist

- [ ] 3 new MARKDOWN_TARGETS (windsurf, cline, roo)
- [ ] install help/output lists all targets
- [ ] tests for create + merge per target
- [ ] docs name Mistral Vibe/Codex via AGENTS.md + new sections
- [ ] `npm test`, `npm run codefence` pass

## Future Enhancements

- Continue.dev (`config.json` JSON merge), Aider (`CONVENTIONS.md`), Amazon Q — evaluate per demand
- `codefence uninstall` to remove marker blocks
- Vibe-specific: project `.vibe/` config awareness (skills) — out of scope, document only

## Open Questions

1. Should the new rule files use frontmatter `alwaysApply: true` like the Cursor `.mdc`? (Windsurf/Cline/Roo support `alwaysApply`/`globs` frontmatter in their rule files — yes, mirror the .mdc frontmatter.)
2. One shared fragment for all markdown targets, or per-tool wording? (Shared; wording is tool-neutral.)

## References

- `specs/complete/011-ai-assistant-install/spec.md`, `src/install/assistantRules.ts`, `templates/ai/`, `docs/AI-ASSISTANTS.md`
- Mistral Vibe: reads project `AGENTS.md` + user `~/.vibe/AGENTS.md`
- Windsurf rules: `.windsurf/rules/`; Cline: `.clinerules/`; Roo: `.roo/rules/`
