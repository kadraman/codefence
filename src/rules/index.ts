import { Rule } from "../types";

const cFamilyExtensions = [".c", ".h", ".cpp", ".cc", ".cxx", ".hpp", ".hh", ".ipp"] as const;

const baseRules: Rule[] = [
  {
    id: "no-eval",
    description: "Disallow dynamic code execution",
    severity: "high",
    test: (line) => /\beval\s*\(/.test(line) || /\bnew\s+Function\s*\(/.test(line),
    message: "Avoid eval/new Function and use safer alternatives"
  },
  {
    id: "no-shell-true",
    description: "Avoid shell execution in child_process",
    severity: "medium",
    test: (line) => /shell\s*:\s*true/.test(line),
    message: "Avoid child_process with shell enabled unless strictly necessary"
  },
  {
    id: "no-insecure-http",
    description: "Disallow insecure HTTP endpoints",
    severity: "medium",
    test: (line) => /http:\/\/(?!localhost|127\.0\.0\.1)/i.test(line),
    message: "Use HTTPS for remote endpoints"
  },
  {
    id: "no-gets",
    description: "Disallow gets in C/C++",
    severity: "high",
    test: (line) => /\bgets\s*\(/.test(line),
    message: "Use fgets with a bounded buffer instead of gets",
    extensions: cFamilyExtensions
  },
  {
    id: "no-unsafe-str-fn",
    description: "Disallow unbounded string functions in C/C++",
    severity: "high",
    test: (line) => /\b(strcpy|strcat|sprintf|vsprintf)\s*\(/.test(line),
    message: "Use bounded alternatives (strncpy/strlcpy, snprintf)",
    extensions: cFamilyExtensions
  },
  {
    id: "no-system-popen",
    description: "Disallow system/popen shell execution",
    severity: "high",
    test: (line) => /\b(system|popen)\s*\(/.test(line),
    message: "Avoid shell execution; use exec* with an argument vector",
    extensions: cFamilyExtensions
  },
  {
    id: "no-exec-family",
    description: "Review exec* family calls in C/C++",
    severity: "medium",
    test: (line) => /\b(execl|execle|execlp|execv|execve|execvp)\s*\(/.test(line),
    message: "Prefer execve with a vetted environment and argument vector",
    extensions: cFamilyExtensions
  }
];

export const rules: Rule[] = [...baseRules];
