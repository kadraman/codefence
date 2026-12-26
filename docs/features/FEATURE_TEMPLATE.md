---
title: "<feature-name>"
status: proposed
owners: ["<github-handle>"]
created: <YYYY-MM-DD>
updated: <YYYY-MM-DD>
issue: "<link-to-issue-or-pr>"
scope: "<tag>[|<tag>...]"
---

`scope` is an **open**, pipe-separated tagging field for filtering specs — **not** a closed enum. Prefer existing tags when they fit; introduce a new lowercase tag when none do.

Common tags used in this project (non-exhaustive):

`product` · `process` · `architecture` · `testing` · `cli` · `scan` · `rules` · `deps` · `output` · `config` · `hooks` · `install` · `mcp` · `agents` · `docs`

Examples: `scan|deps`, `mcp|agents`, `cli|config`, `hooks|install`.

Status values: `proposed` | `partial` | `implemented` | `deferred` | `rejected`.

## Summary

Describe the feature in 2-4 sentences for users of Codefence.

## Problem Statement

What user pain does this solve? Include current behavior and why it is insufficient.

## Proposed Solution

### Behavior

List expected behavior in concrete terms.

### CLI Surface

Document command changes, if any:

- `codefence scan`
- `codefence mcp`
- `codefence install`
- `codefence install-hooks`
- `codefence pre-commit`
- `codefence background-scan`
- `codefence version`

Include flags, defaults, and error behavior.

### Config And Environment

Document any new/changed environment variables or `codefence-config.yml` inputs.

### Examples

Provide before/after examples, including command lines and sample output when relevant.

## Implementation Plan

### Areas Touched

Identify expected files/modules, for example:

- `src/cli.ts`
- `src/scan/*`
- `src/hooks/*`
- `src/install/*`
- `tests/*`

### Step-by-Step Plan

Break implementation into small, reviewable steps.

### Backward Compatibility

State whether this is backward compatible with prior releases.

### Security Considerations

Describe security impact, false positive/false negative risk, and mitigation.

## Testing Strategy

### Unit Tests

List test files to add or update.

### Integration Tests

List end-to-end scenarios.

### Required Validation Commands

```bash
npm test
npm run lint
npm run codefence
```

Feature is not complete until required commands pass.

## Migration Path

If existing users are impacted, provide exact upgrade steps.

## Implementation Checklist

- [ ] Behavior is documented and unambiguous
- [ ] Code implemented in planned areas
- [ ] Tests added/updated
- [ ] `npm test` passes
- [ ] `npm run lint` passes
- [ ] User-facing docs updated

## Future Enhancements

Optional follow-ups explicitly out of scope for this feature.

## Open Questions

List unresolved decisions that need maintainer input. Must be resolved or explicitly deferred before marking `implemented`.

## References

Link to relevant specs, PRs, issues, or external references.
