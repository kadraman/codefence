---
title: "Secure-Coding Rules"
id: 6
slug: "secure-coding-rules"
status: complete
authors: ["@kadraman"]
created: "2026-12-25"
updated: "2026-12-26"
issue: _none_
area: secure-coding
---

## Summary

Built-in secure-coding line rules that run as part of the `code` aspect alongside the secret engine. Lightweight regex-based checks catch common insecure patterns introduced by AI assistants without requiring a full SAST engine.

## Problem Statement

AI assistants may introduce `eval`, `shell: true`, or insecure `http://` endpoints. These lightweight checks catch common insecure patterns early in the development workflow.

## Behavior

1. For each scannable file in the `code` aspect, scan line-by-line.
2. Emit `Finding` with `kind: "code"`.
3. Any finding fails the `code` aspect (exit 1).

### Built-in rules

| ID | Severity | Detection | Message |
|----|----------|-----------|---------|
| `no-eval` | high | `\beval\s*\(` or `\bnew\s+Function\s*\(` | Avoid eval/new Function and use safer alternatives |
| `no-shell-true` | medium | `shell\s*:\s*true` | Avoid child_process with shell enabled unless strictly necessary |
| `no-insecure-http` | medium | `http://` not followed by localhost/127.0.0.1 | Use HTTPS for remote endpoints |

Spec 026 extends this table with C/C++-scoped rules that apply only to C/C++ file extensions (via the optional `Rule.extensions` field):

| ID | Severity | Detection | Message |

|----|----------|-----------|---------|

| `no-gets` | high | `\bgets\s*\(` | Use fgets with a bounded buffer instead of gets |

| `no-unsafe-str-fn` | high | `\b(strcpy|strcat|sprintf|vsprintf)\s*\(` | Use bounded alternatives (strncpy/strlcpy, snprintf) |

| `no-system-popen` | high | `\b(system|popen)\s*\(` | Avoid shell execution; use exec* with an argument vector |

| `no-exec-family` | medium | `\b(execl|execle|execlp|execv|execve|execvp)\s*\(` | Prefer execve with a vetted environment and argument vector |

### File filtering

Uses scannable extensions and ignore logic from `src/scanner.ts` and `src/scan/ignorePaths.ts`. Skips binaries and known heavy directories.

### CLI surface

No dedicated flags; controlled via `--only code` / `--skip code` and path scoping.

## Implementation

- **Source:** `src/rules/index.ts`
- **Scanner:** `src/scanner.ts`
- **Aspect wiring:** `src/scan/aspects/code.ts`

## Testing

- Unit tests per rule with positive/negative lines
- Covered by `tests/scanner.test.ts`

## References

- `src/rules/index.ts`, `src/scanner.ts`, `src/scan/aspects/code.ts`
