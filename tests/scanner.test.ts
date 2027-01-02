import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { isIgnoredScanPath, scanFile, shouldScanFile } from "../src/scanner";

test("isIgnoredScanPath skips examples fixture trees", () => {
  const cwd = process.cwd();
  assert.ok(isIgnoredScanPath("examples/java/foo.java", cwd));
  assert.equal(isIgnoredScanPath("src/app.ts", cwd), false);
});

test("isIgnoredScanPath honors configurable prefixes", () => {
  const cwd = process.cwd();
  assert.ok(isIgnoredScanPath("fixtures/sample.ts", cwd, ["fixtures/"]));
  assert.equal(isIgnoredScanPath("examples/foo.ts", cwd, ["fixtures/"]), false);
});

test("shouldScanFile applies ignored prefixes when cwd is omitted", () => {
  assert.equal(shouldScanFile("examples/demo.ts"), false);
  assert.equal(shouldScanFile("src/app.ts"), true);
});

test("scanFile finds hardcoded secret and eval", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-"));
  const file = path.join(tempDir, "bad.ts");
  fs.writeFileSync(
    file,
    `const apiKey = "sk-live-` + `1234567890abcdef";
ev` + `al("console.log(1)");
`,
    "utf8"
  );

  const findings = await scanFile(file);
  assert.ok(findings.length >= 2);
  assert.ok(findings.some((finding) => finding.ruleId === "no-hardcoded-secret"));
  assert.ok(findings.some((finding) => finding.ruleId === "no-eval"));

  fs.rmSync(tempDir, { recursive: true, force: true });
});

test("shouldScanFile accepts C/C++ source extensions", () => {
  for (const ext of [".c", ".h", ".cpp", ".cc", ".cxx", ".hpp", ".hh", ".ipp"]) {
    assert.equal(shouldScanFile(`src/file${ext}`), true, ext);
  }
  assert.equal(shouldScanFile("src/file.md"), false);
  assert.equal(shouldScanFile("src/file.o"), false);
});

test("scanFile flags C/C++ memory-unsafe and shell-execution patterns", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-"));
  const file = path.join(tempDir, "unsafe.c");
  fs.writeFileSync(
    file,
    [
      "#include <stdio.h>",
      "int main(void) {",
      "  char buf[64];",
      "  ge" + "ts(buf);",
      "  str" + "cpy(buf, input);",
      "  spr" + "intf(buf, \"%s\", input);",
      "  sys" + "tem(\"ls -la\");",
      "  po" + "pen(\"id\", \"r\");",
      "  exe" + "clp(\"ls\", \"ls\", (char*)0);",
      "  char ok[8];",
      "  fgets(ok, sizeof ok, stdin);",
      "  strncpy(ok, input, sizeof ok);",
      "  return 0;",
      "}",
      ""
    ].join("\n"),
    "utf8"
  );

  const findings = await scanFile(file);
  const ruleIds = new Set(findings.map((finding) => finding.ruleId));
  assert.ok(ruleIds.has("no-gets"), "no-gets fires");
  assert.ok(ruleIds.has("no-unsafe-str-fn"), "no-unsafe-str-fn fires on strcpy/sprintf");
  assert.ok(ruleIds.has("no-system-popen"), "no-system-popen fires on system/popen");
  assert.ok(ruleIds.has("no-exec-family"), "no-exec-family fires on execlp");

  // Bounded alternatives must not fire.
  assert.ok(!findings.some((finding) => finding.ruleId === "no-gets" && finding.line === 11));
  assert.ok(!findings.some((finding) => finding.ruleId === "no-unsafe-str-fn" && finding.line === 12));

  fs.rmSync(tempDir, { recursive: true, force: true });
});

test("examples C fixture produces expected code findings", async () => {
  const workspace = process.cwd();
  const fixture = path.join(workspace, "examples", "code", "unsafe.c");
  const findings = await scanFile(fixture, { workspace });
  const ruleIds = new Set(findings.map((finding) => finding.ruleId));
  assert.ok(ruleIds.has("no-gets"));
  assert.ok(ruleIds.has("no-unsafe-str-fn"));
  assert.ok(ruleIds.has("no-system-popen"));
  assert.ok(ruleIds.has("no-exec-family"));
});

test("C/C++ rules are scoped to C/C++ files; shared rules still apply elsewhere", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-"));
  const file = path.join(tempDir, "script.rb");
  fs.writeFileSync(
    file,
    [
      "line = ge" + "ts", // Ruby gets is idiomatic line input, not the C gets
      "msg = spr" + "intf(\"%s\", line)", // Ruby sprintf is memory-safe
      "url = \"ht" + "tp://example.com\"",
      ""
    ].join("\n"),
    "utf8"
  );

  const findings = await scanFile(file);
  const ruleIds = new Set(findings.map((finding) => finding.ruleId));
  assert.ok(!ruleIds.has("no-gets"), "no-gets must not fire on .rb");
  assert.ok(!ruleIds.has("no-unsafe-str-fn"), "no-unsafe-str-fn must not fire on .rb");
  assert.ok(!ruleIds.has("no-system-popen"));
  assert.ok(!ruleIds.has("no-exec-family"));
  assert.ok(ruleIds.has("no-insecure-http"), "language-agnostic rules still apply to .rb");

  fs.rmSync(tempDir, { recursive: true, force: true });
});
