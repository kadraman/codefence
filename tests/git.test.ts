import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { getAllChangedFiles, getChangedFiles } from "../src/git";

function git(cwd: string, args: string[]): void {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
}

function makeRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-git-"));
  git(dir, ["init", "-q"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "user.name", "Test"]);
  return dir;
}

function write(dir: string, rel: string, content = "export const x = 1;\n"): void {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

/** Repo state from issue #31: committed, staged, unstaged, untracked, deleted, ignored, space-named. */
function makeIssue31Repo(): string {
  const dir = makeRepo();
  write(dir, "committed.ts");
  write(dir, "tracked.ts");
  write(dir, "deleted.ts");
  write(dir, ".gitignore", "ignored.txt\n");
  git(dir, ["add", "."]);
  git(dir, ["commit", "-q", "-m", "init"]);

  write(dir, "staged.ts"); // new, then staged
  git(dir, ["add", "staged.ts"]);
  write(dir, "tracked.ts", "export const x = 2;\n"); // unstaged modification
  write(dir, "untracked.ts"); // never added
  write(dir, "with space.ts"); // untracked, space in name
  write(dir, "ignored.txt"); // untracked but git-ignored
  fs.rmSync(path.join(dir, "deleted.ts")); // deleted in worktree
  return dir;
}

test("getAllChangedFiles covers staged, unstaged, untracked, and space-named files; skips deleted/ignored/clean", () => {
  const dir = makeIssue31Repo();
  const previous = process.cwd();
  process.chdir(dir);
  try {
    const files = getAllChangedFiles();
    assert.deepEqual(files, ["staged.ts", "tracked.ts", "untracked.ts", "with space.ts"]);
  } finally {
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("getChangedFiles keeps staged/default split: staged-only vs unstaged-only", () => {
  const dir = makeIssue31Repo();
  const previous = process.cwd();
  process.chdir(dir);
  try {
    assert.deepEqual(getChangedFiles(true), ["staged.ts"]);
    assert.deepEqual(getChangedFiles(false), ["tracked.ts"]);
    assert.deepEqual(getChangedFiles(), ["tracked.ts"]);
  } finally {
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("getAllChangedFiles returns [] on a no-change worktree", () => {
  const dir = makeRepo();
  write(dir, "committed.ts");
  git(dir, ["add", "."]);
  git(dir, ["commit", "-q", "-m", "init"]);
  const previous = process.cwd();
  process.chdir(dir);
  try {
    assert.deepEqual(getAllChangedFiles(), []);
  } finally {
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("getAllChangedFiles falls back to the index diff when the repo has no commits", () => {
  const dir = makeRepo();
  write(dir, "staged.ts");
  git(dir, ["add", "staged.ts"]);
  write(dir, "untracked.ts");
  const previous = process.cwd();
  process.chdir(dir);
  try {
    assert.deepEqual(getAllChangedFiles(), ["staged.ts", "untracked.ts"]);
  } finally {
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
