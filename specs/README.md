# Spec-Driven Development (Codefence)

Engineering behavior is specified in this tree. User-facing docs stay under [`docs/`](../docs/). Do not invent behavior that is not specified here.

This is a Codefence-owned process. It is **not** GitHub Spec Kit and does not use the Specify CLI.

## When to open which GitHub issue

- **Feature** (`.github/ISSUE_TEMPLATE/feature.yml`): product idea or improvement. Labeled `enhancement` and `needs triage`. When a spec folder is created for it, comment the path on the issue and add the `needs-spec` label.
- **Specification** (`.github/ISSUE_TEMPLATE/spec.yml`): the change is already an engineering spec (scanner behavior, CLI contract, output format). Labeled `spec` and `needs-spec`.
- **Bug** (`.github/ISSUE_TEMPLATE/bug.yml`): defect. Labeled `bug` and `needs triage`. If the fix changes specified behavior, update the linked spec or add a new spec folder.

## Required artifacts

Every in-flight feature lives in `specs/features/NNN-slug/` and **always** has:

| File | Role |
|------|------|
| `spec.md` | WHAT and WHY, plus the implementation plan and checklist. |

As work starts, split the plan into `plan.md` and the checklist into `tasks.md` (ordered, checkable units with repo paths), copying from [`_templates/`](_templates/).

## Status lifecycle

`draft` → `specified` → `planned` → `in-progress` → `complete` | `superseded` | `wont-do`

- `draft`: `spec.md` is being written (proposed feature).
- `specified`: `spec.md` is reviewable.
- `planned`: implementation plan is agreed.
- `in-progress`: tasks are underway (partially shipped).
- On `complete`, move the folder to [`complete/`](complete/) and update [STATUS.md](STATUS.md).
- On `superseded` or `wont-do`, move to [`archive/`](archive/).

## Numbering and branches

1. Assign the next integer `NNN` from [STATUS.md](STATUS.md) (one past the highest id in use).
2. Folder and branch: `specs/features/NNN-slug/` and `feat/NNN-slug` (fixes: `fix/NNN-slug` when a spec exists).
3. Put the GitHub issue URL in `spec.md` frontmatter (`issue:`) **before** implementation PRs.

## Areas

`area` in the frontmatter matches the GitHub labels: `area:cli` · `area:config` · `area:findings` · `area:output` · `area:scan` · `area:secrets` · `area:secure-coding` · `area:deps` · `area:hooks` · `area:install` · `area:mcp` · `area:docs` · `area:testing`, plus `ci` for CI/workflow work.

## Traceability

Implementation PRs for `enhancement` / `spec` issues MUST link `spec.md` (and the issue). Trivial docs/chores that do not change scanner or user-visible behavior may skip this with a one-line justification.

## What agents must read

1. [AGENTS.md](../AGENTS.md) (repo-level agent instructions)
2. The **active** feature folders in `specs/features/` (do not load all of `complete/` by default)
3. [STATUS.md](STATUS.md) to find related shipped specs, then open only those paths

Shipped specs under `specs/complete/` remain authoritative for implemented behavior. Use [STATUS.md](STATUS.md) to find them — do not load the entire complete tree by default.
