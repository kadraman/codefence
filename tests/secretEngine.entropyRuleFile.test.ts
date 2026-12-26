import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { scanFiles } from "../src/scanner";

// Rule-definition keys (pattern-regex, pattern, ...) hold regex patterns, not
// credentials: the entropy heuristic must skip those keys, while real
// credentials in the same rule file must still be detected.

const RULE_PATTERN_LINE = "    pattern-regex: 'AccountKey=[A-Za-z0-9+/=]{20,}'";

async function findingsFor(content: string) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-entropy-rulefile-"));
  try {
    const file = path.join(tmpDir, "builtin.yml");
    fs.writeFileSync(file, content, "utf8");
    return await scanFiles([file]);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test("high-entropy rule pattern values are not flagged as secrets", async () => {
  const findings = await findingsFor(["rules:", "  - id: secret-example", RULE_PATTERN_LINE, ""].join("\n"));
  const entropy = findings.filter((f) => f.ruleId === "secret-high-entropy");
  assert.deepEqual(entropy, []);
});

test("real credentials in a rule file are still detected by the entropy heuristic", async () => {
  // "session" is not a regex-rule key, so only the entropy heuristic can fire.
  // Built by concatenation so no literal high-entropy string sits in source.
  const secretValue = "Zx9Qw8" + "Er7Ty6" + "Ui5Op4" + "As3Df2" + "Gh1Jk0" + "Lz9Qw8";
  const content = ["rules:", "  - id: secret-example", RULE_PATTERN_LINE, `session = "${secretValue}"`, ""].join("\n");
  const findings = await findingsFor(content);
  assert.ok(
    findings.some((f) => f.ruleId === "secret-high-entropy"),
    `expected entropy finding, got ${findings.map((f) => f.ruleId)}`
  );
});
