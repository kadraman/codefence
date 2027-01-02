import assert from "node:assert/strict";

import test from "node:test";

import { defaultSecretScanOptions, parseEntropyMode } from "../src/scan/secret/config";

import { detectCharset, findEntropySecrets, normalizedEntropy } from "../src/scan/secret/entropy";

import { EntropyMode } from "../src/scan/secret/types";

// Spec 024 (issue #20): charset-aware normalized entropy. Secret fixtures are
// assembled from short parts so this test file itself is not flagged when the
// staged self-scan runs (same convention as the other entropy tests).

// 48-char pure-hex value with uniform distribution (each hex char 3x):
// raw Shannon 4.0, normalized to the base64 scale 6.0.
const HEX_SECRET = ["01234567", "89abcdef", "01234567", "89abcdef", "01234567", "89abcdef"].join("");
// 32-char base32 value using every base32 character once: raw 5.0, normalized 6.0.
const BASE32_SECRET = ["ABCDEFGHIJ", "KLMNOPQRST", "UVWXYZ2345", "67"].join("");
// 28-char base62 token with all-distinct chars: raw log2(28) ~ 4.81, normalized ~ 4.84.
const BASE62_TOKEN = ["Q4z8vB2n", "Lp9sTw7x", "Yk3mHc6r", "Jd1f"].join("");

function optionsWith(mode: EntropyMode) {
  return { ...defaultSecretScanOptions(), entropyMode: mode };
}

test("detectCharset classifies candidates by tightest matching alphabet", () => {
  assert.equal(detectCharset("0123456789abcdef"), "hex");
  assert.equal(detectCharset(BASE32_SECRET), "base32");
  assert.equal(detectCharset(BASE62_TOKEN), "base62");
  assert.equal(detectCharset("aB3+xY9/zQ8="), "base64");
  assert.equal(detectCharset("sk-live-1234567890abcdef"), "other");
});

test("normalizedEntropy scales raw Shannon scores to the base64 scale per charset", () => {
  assert.ok(Math.abs(normalizedEntropy(4.0, "hex") - 6.0) < 1e-9);
  assert.ok(Math.abs(normalizedEntropy(5.0, "base32") - 6.0) < 1e-9);
  assert.ok(Math.abs(normalizedEntropy(Math.log2(62), "base62") - 6.0) < 1e-9);
  // base64 and mixed values already live on the base64 scale: unchanged.
  assert.equal(normalizedEntropy(4.2, "base64"), 4.2);
  assert.equal(normalizedEntropy(4.2, "other"), 4.2);
});

test("parseEntropyMode accepts normalized/absolute and rejects other values", () => {
  assert.equal(parseEntropyMode(undefined), "normalized");
  assert.equal(parseEntropyMode("absolute"), "absolute");
  assert.equal(parseEntropyMode(" Normalized "), "normalized");
  assert.throws(() => parseEntropyMode("binary"), /Invalid entropy mode/);
});

test("default secret scan options use normalized entropy mode", () => {
  assert.equal(defaultSecretScanOptions().entropyMode, "normalized");
});

test("CODEFENCE_SECRET_ENTROPY_MODE env var selects the entropy mode", () => {
  const previous = process.env.CODEFENCE_SECRET_ENTROPY_MODE;
  process.env.CODEFENCE_SECRET_ENTROPY_MODE = "absolute";
  try {
    assert.equal(defaultSecretScanOptions().entropyMode, "absolute");
  } finally {
    if (previous === undefined) {
      delete process.env.CODEFENCE_SECRET_ENTROPY_MODE;
    } else {
      process.env.CODEFENCE_SECRET_ENTROPY_MODE = previous;
    }
  }
});

test("charset-aware entropy flags a full-entropy hex secret by default (issue 20)", () => {
  const findings = findEntropySecrets("config.ts", [`apiKey = "${HEX_SECRET}"`], defaultSecretScanOptions());
  assert.equal(findings.length, 1);
  const finding = findings[0];
  assert.equal(finding?.ruleId, "secret-high-entropy");
  // Normalized score 6.0 against threshold 4.2: critical severity, high confidence.
  assert.equal(finding?.severity, "critical");
  assert.equal(finding?.confidence, "high");
  assert.match(finding?.evidence ?? "", /^token-like string length=48 entropy=6\.00$/);
});

test("base32 secret scores normalized 6.0 and is flagged", () => {
  const findings = findEntropySecrets("config.ts", [`token = "${BASE32_SECRET}"`], defaultSecretScanOptions());
  assert.equal(findings.length, 1);
  assert.match(findings[0]?.evidence ?? "", /^token-like string length=32 entropy=6\.00$/);
});

test("base62 token-like value is still flagged under normalized scoring", () => {
  const findings = findEntropySecrets(
    "sample.ts",
    [`const credentialBlob = "${BASE62_TOKEN}";`],
    defaultSecretScanOptions()
  );
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.ruleId, "secret-high-entropy");
  assert.match(findings[0]?.evidence ?? "", /^token-like string length=28 entropy=\d+\.\d{2}$/);
});

test("absolute entropy mode preserves pre-024 raw scoring", () => {
  const lines = [`apiKey = "${HEX_SECRET}"`];
  // Raw hex entropy maxes at 4.0 < 4.2: not flagged in absolute mode (pre-024 behavior)...
  assert.deepEqual(findEntropySecrets("config.ts", lines, optionsWith("absolute")), []);
  // ...but flagged in the default normalized mode.
  assert.equal(findEntropySecrets("config.ts", lines, optionsWith("normalized")).length, 1);
});

test("values outside recognized charsets score identically in both modes", () => {
  // Built by concatenation so the userinfo-bearing line is not contiguous in this file.
  const line = ["endpoint = \"https://alice:", BASE62_TOKEN, "@example.com/api\""].join("");
  const normalized = findEntropySecrets("config.toml", [line], optionsWith("normalized"));
  const absolute = findEntropySecrets("config.toml", [line], optionsWith("absolute"));
  assert.equal(normalized.length, 1);
  assert.equal(absolute.length, 1);
  assert.equal(normalized[0]?.evidence, absolute[0]?.evidence);
});

test("minLength still applies to the raw candidate length in normalized mode", () => {
  const shortHex = ["01234567", "89"].join(""); // 10-char hex value, below minLength 12
  const findings = findEntropySecrets("config.ts", [`k = "${shortHex}"`], defaultSecretScanOptions());
  assert.deepEqual(findings, []);
});
