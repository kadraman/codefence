import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { scanFiles } from "../src/scanner";

// Spec 015 batch 1: cloud provider rules. Fixture tokens are built by
// concatenation/repetition so no literal provider signature is committed
// (avoids GitHub push-protection friction, cf. examples/README.md).

const AWS_KEY_ID = ["AKIA", "IOSFODNN7EXAMPLE"].join(""); // AKIA + 16 chars
const AWS_SECRET = "aB3".repeat(14).slice(0, 40); // 40-char secret-shaped value
const GCP_API_KEY = "AIza" + "x9Q".repeat(12).slice(0, 35); // AIza + 35 chars
const GOCSPX_SECRET = "GOCSPX-" + "y8R".repeat(10).slice(0, 28); // GOCSPX- + 28 chars
const AZURE_ACCOUNT_KEY = "k7M".repeat(15).slice(0, 44); // 44-char base64-ish key

async function ruleIdsFor(content: string): Promise<string[]> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-cloud-rules-"));
  try {
    const file = path.join(tmpDir, "sample.ts");
    fs.writeFileSync(file, content, "utf8");
    const findings = await scanFiles([file]);
    return findings.map((f) => f.ruleId);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test("aws access key id is detected", async () => {
  const ids = await ruleIdsFor(`const keyId = "${AWS_KEY_ID}";\n`);
  assert.ok(ids.includes("secret-aws-access-key-id"), `expected aws key id finding, got ${ids}`);
});

test("aws secret access key in assignment is detected (case-insensitive)", async () => {
  const ids = await ruleIdsFor(`const cfg = { AWS_SECRET_ACCESS_KEY: "${AWS_SECRET}" };\n`);
  assert.ok(ids.includes("secret-aws-secret-access-key"), `expected aws secret finding, got ${ids}`);
});

test("aws secret access key ending in + or / is detected before quote, whitespace, and end of input", async () => {
  const secretPlus = "aB3".repeat(14).slice(0, 39) + "+"; // 40 chars, ends in +
  const secretSlash = "aB3".repeat(14).slice(0, 39) + "/"; // 40 chars, ends in /
  const beforeQuote = await ruleIdsFor(`aws_secret_access_key = "${secretPlus}"\n`);
  assert.ok(beforeQuote.includes("secret-aws-secret-access-key"), `plus before quote, got ${beforeQuote}`);
  const beforeWhitespace = await ruleIdsFor(`aws_secret_access_key = ${secretSlash} \n`);
  assert.ok(beforeWhitespace.includes("secret-aws-secret-access-key"), `slash before whitespace, got ${beforeWhitespace}`);
  const atEndOfInput = await ruleIdsFor(`aws_secret_access_key = ${secretPlus}`);
  assert.ok(atEndOfInput.includes("secret-aws-secret-access-key"), `plus at end of input, got ${atEndOfInput}`);
});

test("gcp api key is detected", async () => {
  const ids = await ruleIdsFor(`const key = "${GCP_API_KEY}";\n`);
  assert.ok(ids.includes("secret-gcp-api-key"), `expected gcp api key finding, got ${ids}`);
});

test("gcp oauth client secret is detected", async () => {
  const ids = await ruleIdsFor(`client_secret = "${GOCSPX_SECRET}";\n`);
  assert.ok(ids.includes("secret-gcp-oauth-client-secret"), `expected gocspx finding, got ${ids}`);
});

test("azure storage account key in connection string is detected", async () => {
  const conn = `DefaultEndpointsProtocol=https;AccountName=devstore;AccountKey=${AZURE_ACCOUNT_KEY};EndpointSuffix=core.windows.net`;
  const ids = await ruleIdsFor(`const connStr = "${conn}";\n`);
  assert.ok(ids.includes("secret-azure-storage-account-key"), `expected azure account key finding, got ${ids}`);
});

test("near-miss cloud credentials are not flagged by the new rules", async () => {
  const content = [
    `const shortAws = "${"AKIA" + "SHORT1"}";`, // key id too short
    `const shortGcp = "${"AIza" + "x".repeat(10)}";`, // api key too short
    `const shortOauth = "${"GOCSPX-" + "y".repeat(10)}";`, // client secret too short
    `const shortAwsSecret = 'aws_secret_access_key = "${"a".repeat(20)}"';`, // secret too short
    `const longAwsSecret = 'aws_secret_access_key = "${"a".repeat(41)}"';`, // secret too long, no partial match
    `const shortAzure = 'AccountKey=${"z".repeat(10)}';`, // account key too short
    `const region = "us-east-1";`, // ordinary string
    ""
  ].join("\n");
  const ids = await ruleIdsFor(content);
  const newRuleIds = [
    "secret-aws-access-key-id",
    "secret-aws-secret-access-key",
    "secret-gcp-api-key",
    "secret-gcp-oauth-client-secret",
    "secret-azure-storage-account-key"
  ];
  for (const id of newRuleIds) {
    assert.ok(!ids.includes(id), `did not expect ${id}, got ${ids}`);
  }
});
