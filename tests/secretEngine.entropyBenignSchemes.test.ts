import assert from "node:assert/strict";

import test from "node:test";

import { defaultSecretScanOptions } from "../src/scan/secret/config";

import { findEntropySecrets } from "../src/scan/secret/entropy";

// Spec 032 (issue #30): path-only scheme shorthand values such as
// github:owner/repo/path are benign and must not be flagged by the generic
// entropy heuristic. High-entropy fixtures are built from short parts so
// this test file itself is not flagged by the staged self-scan.

const HIGH_ENTROPY_SAMPLE = ["Q4z8vB2n", "Lp9sTw7x", "Yk3mHc6r", "Jd1f"].join("");

function entropyFindings(lines: string[]) {
  return findEntropySecrets("fixture.ts", lines, defaultSecretScanOptions());
}

test("github:-scheme shorthand values are not flagged (issue 30)", () => {
  const findings = entropyFindings([
    'dmc_sample="github:kadraman/beatbax-samples/dmc/kick.dmc"',
    'other_sample="https://example.com/blocked-snare.dmc"',
    'upper_sample="GITHUB:owner/repo/path/file.dmc"'
  ]);
  assert.deepEqual(findings, []);
});

test("github: shorthand in YAML key: value form is not flagged", () => {
  const findings = entropyFindings(['sample: "github:owner/repo/path/file.dmc"']);
  assert.deepEqual(findings, []);
});

test("github: values with userinfo are still evaluated by the entropy heuristic", () => {
  // Built by concatenation so no contiguous credential-shaped assignment sits in this file.
  const line = ["endpoint = \"github:a:", HIGH_ENTROPY_SAMPLE, "@x.io/p\""].join("");
  const findings = entropyFindings([line]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.ruleId, "secret-high-entropy");
});

test("github: values with query or fragment are still evaluated by the entropy heuristic", () => {
  const queryLine = ["callback = \"github:o/r?s=", HIGH_ENTROPY_SAMPLE, "\""].join("");
  const fragmentLine = ["deeplink = \"github:o/r#", HIGH_ENTROPY_SAMPLE, "\""].join("");
  for (const line of [queryLine, fragmentLine]) {
    const findings = entropyFindings([line]);
    assert.equal(findings.length, 1, `expected entropy finding for ${line}`);
    assert.equal(findings[0]?.ruleId, "secret-high-entropy");
  }
});

test("token-like high-entropy assignments without a scheme are still flagged", () => {
  const findings = entropyFindings([`blob = "${HIGH_ENTROPY_SAMPLE}"`]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.ruleId, "secret-high-entropy");
});
