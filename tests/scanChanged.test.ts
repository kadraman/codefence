import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parseScanArgv, resolveAspects } from "../src/scan/parseOptions";
import { buildScanContext } from "../src/scan/runner";

function git(cwd: string, args: string[]): void {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
}

function write(dir: string, rel: string, content: string): void {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

/** Temp repo with staged + unstaged + untracked changes, an untracked manifest, and a space-named file. */
function makeRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-changed-"));
  git(dir, ["init", "-q"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "user.name", "Test"]);
  write(dir, "committed.ts", "export const a = 1;\n");
  git(dir, ["add", "."]);
  git(dir, ["commit", "-q", "-m", "init"]);

  write(dir, "staged.ts", "export const b = 1;\n");
  git(dir, ["add", "staged.ts"]);
  write(dir, "committed.ts", "export const a = 2;\n"); // unstaged modification
  write(dir, "untracked.ts", "export const c = 1;\n");
  write(dir, "with space.ts", "export const d = 1;\n");
  write(dir, "package.json", JSON.stringify({ name: "tmp", version: "0.0.0" }, null, 2));
  return dir;
}

test("parseScanArgv parses --changed and rejects --staged --changed together", () => {
  const parsed = parseScanArgv(["--changed"]);
  assert.ok(!("help" in parsed));
  assert.equal(parsed.changed, true);
  assert.equal(parsed.staged, false);

  const defaults = parseScanArgv([]);
  assert.ok(!("help" in defaults));
  assert.equal(defaults.changed, false);

  assert.throws(() => parseScanArgv(["--staged", "--changed"]), /cannot be used together/);
  assert.throws(() => parseScanArgv(["--changed", "--staged"]), /cannot be used together/);
});

test("buildScanContext --changed covers staged, unstaged, untracked, and space-named files", () => {
  const dir = makeRepo();
  const previous = process.cwd();
  process.chdir(dir);
  try {
    const options = parseScanArgv(["--changed"]);
    assert.ok(!("help" in options));
    const context = buildScanContext(options);
    assert.deepEqual(context.files, [
      "committed.ts",
      "package.json",
      "staged.ts",
      "untracked.ts",
      "with space.ts"
    ]);
    assert.equal(context.explicitPaths, false);
  } finally {
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--changed scope triggers the deps aspect for untracked manifests", () => {
  const dir = makeRepo();
  const previous = process.cwd();
  process.chdir(dir);
  try {
    const options = parseScanArgv(["--changed"]);
    assert.ok(!("help" in options));
    const context = buildScanContext(options);
    const aspects = resolveAspects(options, context.files);
    assert.deepEqual(aspects, ["code", "deps"]);
  } finally {
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--paths still overrides git mode selection when combined with --changed", () => {
  const dir = makeRepo();
  const previous = process.cwd();
  process.chdir(dir);
  try {
    const options = parseScanArgv(["--changed", "--paths", "untracked.ts"]);
    assert.ok(!("help" in options));
    assert.deepEqual(options.paths, ["untracked.ts"]);
    const context = buildScanContext(options);
    assert.equal(context.explicitPaths, true);
    assert.deepEqual(context.files, ["untracked.ts"]);
  } finally {
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("buildScanContext default mode keeps unstaged-only behavior", () => {
  const dir = makeRepo();
  const previous = process.cwd();
  process.chdir(dir);
  try {
    const options = parseScanArgv([]);
    assert.ok(!("help" in options));
    const context = buildScanContext(options);
    assert.deepEqual(context.files, ["committed.ts"]);
  } finally {
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("buildScanContext --changed from a nested directory discovers changes repo-wide", () => {
  const dir = makeRepo();
  fs.mkdirSync(path.join(dir, "sub"), { recursive: true });
  write(dir, "sub/inner.ts", "export const e = 1;\n");
  const previous = process.cwd();
  process.chdir(path.join(dir, "sub"));
  try {
    const options = parseScanArgv(["--changed"]);
    assert.ok(!("help" in options));
    const context = buildScanContext(options);
    assert.deepEqual(context.files, [
      "../committed.ts",
      "../package.json",
      "../staged.ts",
      "../untracked.ts",
      "../with space.ts",
      "inner.ts"
    ]);
    for (const f of context.files) {
      assert.ok(fs.existsSync(path.resolve(path.join(dir, "sub"), f)), `bad path base: ${JSON.stringify(f)}`);
    }
    assert.deepEqual(resolveAspects(options, context.files), ["code", "deps"]);
  } finally {
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
