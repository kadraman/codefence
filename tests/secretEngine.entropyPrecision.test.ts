import assert from "node:assert/strict";
import test from "node:test";
import { defaultSecretScanOptions } from "../src/scan/secret/config";
import { findEntropySecrets } from "../src/scan/secret/entropy";
import { scanSecretFindings } from "../src/scan/secret/engine";

const HIGH_ENTROPY_SAMPLE = ["Q4z8vB2n", "Lp9sTw7x", "Yk3mHc6r", "Jd1f"].join("");

function entropyFindings(filePath: string, lines: string[]) {
  return findEntropySecrets(filePath, lines, defaultSecretScanOptions());
}

test("generic entropy ignores YAML prose reported in issue 22", () => {
  const findings = entropyFindings("action.yml", [
    `  description: "Comma-separated finding categories to keep (security, quality, maintainability, performance, architecture, testing, documentation, compliance), or 'all'. Style/lint nits stay out of scope."`,
    `  description: "true to upload findings.json, review-payload.json, fix-brief-targets.json, and scope.txt (they contain code excerpts — keep off unless you need them)."`
  ]);

  assert.deepEqual(findings, []);
});

test("generic entropy ignores CSS declarations reported in issue 23", () => {
  const findings = entropyFindings("styles.ts", [
    `container.style.cssText = 'flex:1 1 0;min-height:0;display:flex;flex-direction:column;overflow:hidden;';`,
    `songPageHost.style.cssText = 'flex:1 1 auto;min-height:0;display:none;overflow:auto;';`,
    `instrumentPageHost.style.cssText = 'flex:1 1 auto;min-height:0;display:none;overflow:hidden;flex-direction:column;';`
  ]);

  assert.deepEqual(findings, []);
});

test("generic entropy ignores JSX prose and math expressions reported in issue 23", () => {
  const findings = entropyFindings("sample.tsx", [
    `title="Song Volume — saved with the song (volume directive). Separate from live Master Output."`,
    'focusClip(`[data-form-index="${Math.min(index, formSections.length - 2)}"]`);'
  ]);

  assert.deepEqual(findings, []);
});

test("generic entropy still detects a token-like high-entropy assignment", () => {
  const findings = entropyFindings("sample.ts", [
    `const credentialBlob = "${HIGH_ENTROPY_SAMPLE}";`
  ]);

  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.ruleId, "secret-high-entropy");
  assert.match(findings[0]?.evidence ?? "", /^token-like string length=28 entropy=\d+\.\d{2}$/);
});

test("specific password rules still detect values containing spaces", async () => {
  const key = "pass" + "word";
  const value = "correct horse " + "battery staple";
  const findings = await scanSecretFindings({
    filePath: "sample.ts",
    content: `const ${key} = "${value}";\n`,
    workspace: process.cwd(),
    options: defaultSecretScanOptions()
  });

  assert.ok(findings.some((finding) => finding.ruleId === "secret-password-assignment"));
  assert.ok(!findings.some((finding) => finding.ruleId === "secret-high-entropy"));
});
