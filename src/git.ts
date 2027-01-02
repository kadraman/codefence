import path from "node:path";
import { spawnSync } from "node:child_process";

function runGit(args: string[], cwd: string): string | null {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.status !== 0 || !result.stdout) {
    return null;
  }
  return result.stdout;
}

/** Absolute path of the repository root, or null when not inside a git repo. */
function repoRoot(): string | null {
  const out = runGit(["rev-parse", "--show-toplevel"], process.cwd());
  return out === null ? null : out.trim();
}

function hasHeadCommit(root: string): boolean {
  return runGit(["rev-parse", "--verify", "HEAD"], root) !== null;
}

/**
 * Run git at the repository root and split NUL-delimited (`-z`) name output.
 * Filenames are preserved exactly (no trimming — whitespace is significant);
 * returned paths are relative to `base` with forward slashes.
 */
function gitNameLines(args: string[], root: string, base: string): string[] {
  const out = runGit(args, root);
  if (out === null) {
    return [];
  }

  return out
    .split("\0")
    .filter((file) => file.length > 0)
    .map((file) => path.relative(base, path.join(root, file)).replace(/\\/g, "/"));
}

export function getChangedFiles(staged = false): string[] {
  const root = repoRoot();
  if (!root) {
    return [];
  }
  const base = process.cwd();
  const args = staged
    ? ["diff", "--name-only", "-z", "--cached", "--diff-filter=ACMRTUXB"]
    : ["diff", "--name-only", "-z", "--diff-filter=ACMRTUXB"];

  return [...new Set(gitNameLines(args, root, base))].sort();
}

/**
 * All task-changed paths: staged + unstaged tracked changes vs HEAD, plus untracked
 * (non-git-ignored) files. Discovery runs at the repository root so every path
 * shares one base even when invoked from a subdirectory. Falls back to the index
 * diff when the repo has no commits yet.
 */
export function getAllChangedFiles(): string[] {
  const root = repoRoot();
  if (!root) {
    return [];
  }
  const base = process.cwd();
  const diffArgs = hasHeadCommit(root)
    ? ["diff", "--name-only", "-z", "--diff-filter=ACMRTUXB", "HEAD"]
    : ["diff", "--name-only", "-z", "--cached", "--diff-filter=ACMRTUXB"];

  const tracked = gitNameLines(diffArgs, root, base);
  const untracked = gitNameLines(["ls-files", "--others", "--exclude-standard", "-z"], root, base);

  return [...new Set([...tracked, ...untracked])].sort();
}
