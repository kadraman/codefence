import { spawnSync } from "node:child_process";

/** Run git and split NUL-delimited (`-z`) name output, safe for filenames with spaces/special chars. */
function gitNameLines(args: string[]): string[] {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.status !== 0 || !result.stdout) {
    return [];
  }

  return result.stdout
    .split("\0")
    .map((file) => file.trim())
    .filter(Boolean);
}

function hasHeadCommit(): boolean {
  return spawnSync("git", ["rev-parse", "--verify", "HEAD"], { encoding: "utf8" }).status === 0;
}

export function getChangedFiles(staged = false): string[] {
  const args = staged
    ? ["diff", "--name-only", "-z", "--cached", "--diff-filter=ACMRTUXB"]
    : ["diff", "--name-only", "-z", "--diff-filter=ACMRTUXB"];

  return [...new Set(gitNameLines(args))].sort();
}

/**
 * All task-changed paths: staged + unstaged tracked changes vs HEAD, plus untracked
 * (non-git-ignored) files. Falls back to the index diff when the repo has no commits yet.
 */
export function getAllChangedFiles(): string[] {
  const diffArgs = hasHeadCommit()
    ? ["diff", "--name-only", "-z", "--diff-filter=ACMRTUXB", "HEAD"]
    : ["diff", "--name-only", "-z", "--cached", "--diff-filter=ACMRTUXB"];

  const tracked = gitNameLines(diffArgs);
  const untracked = gitNameLines(["ls-files", "--others", "--exclude-standard", "-z"]);

  return [...new Set([...tracked, ...untracked])].sort();
}
