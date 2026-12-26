import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { scanFiles } from "../src/scanner";

// Spec 015 batch 2: messaging / registry / mail / JWT / fine-grained PAT rules.
// Fixture tokens are built by concatenation/repetition so no literal provider
// signature is committed (avoids GitHub push-protection friction).

const SLACK_TOKEN = "xox" + "b-" + "aB3".repeat(4).slice(0, 12);
const SLACK_WEBHOOK =
  "https://hooks.slack.com/services/T" + "AB12CD34" + "/B" + "EF56GH78" + "/" + "z9Y".repeat(8).slice(0, 24);
const DISCORD_TOKEN = "M" + "A1".repeat(12).slice(0, 23) + "." + "bB2".repeat(2) + "." + "cC3".repeat(9);
// Current format: longer encoded id (up to 26 chars after the prefix letter)
// and a 38-char signature segment.
const DISCORD_TOKEN_CURRENT =
  "N" + "x9Z".repeat(9).slice(0, 25) + "." + "aB_cD8".repeat(2).slice(0, 8) + "." + "eF-gH_".repeat(7).slice(0, 38);
const NPM_TOKEN = "npm_" + "a1B2".repeat(9);
const PYPI_TOKEN = "pypi-" + "aB-".repeat(14).slice(0, 42);
const SENDGRID_KEY = "SG." + "aB_".repeat(8).slice(0, 22) + "." + "cD-".repeat(15).slice(0, 43);
const TWILIO_KEY = "SK" + "a1b2c3d4".repeat(4);
const JWT = "eyJ" + "hB9".repeat(4) + "." + "pA7".repeat(4) + "." + "sG5".repeat(3);
const GH_PAT = "github_pat_" + "aB1_".repeat(6);

async function ruleIdsFor(content: string): Promise<string[]> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-provider-rules-"));
  try {
    const file = path.join(tmpDir, "sample.ts");
    fs.writeFileSync(file, content, "utf8");
    const findings = await scanFiles([file]);
    return findings.map((f) => f.ruleId);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test("slack token and webhook are detected", async () => {
  const ids = await ruleIdsFor(`const t = "${SLACK_TOKEN}";\nconst w = "${SLACK_WEBHOOK}";\n`);
  assert.ok(ids.includes("secret-slack-token"), `slack token, got ${ids}`);
  assert.ok(ids.includes("secret-slack-webhook"), `slack webhook, got ${ids}`);
});

test("discord bot token is detected", async () => {
  const ids = await ruleIdsFor(`const t = "${DISCORD_TOKEN}";\n`);
  assert.ok(ids.includes("secret-discord-bot-token"), `got ${ids}`);
});

test("discord bot token with current lengths (longer id, 38-char signature) is detected", async () => {
  const ids = await ruleIdsFor(`const t = "${DISCORD_TOKEN_CURRENT}";\n`);
  assert.ok(ids.includes("secret-discord-bot-token"), `got ${ids}`);
});

test("discord bot token whose signature ends in a non-word character is detected", async () => {
  const sigEndingInDash = "cC3".repeat(13).slice(0, 37) + "-"; // 38 chars, ends in -
  const token = "M" + "A1".repeat(12).slice(0, 23) + "." + "bB2".repeat(2) + "." + sigEndingInDash;
  const ids = await ruleIdsFor(`const t = "${token}";\n`);
  assert.ok(ids.includes("secret-discord-bot-token"), `got ${ids}`);
});

test("discord token with an over-long signature is not partially matched", async () => {
  const tooLong = DISCORD_TOKEN_CURRENT + "X"; // 39-char signature exceeds the maximum
  const ids = await ruleIdsFor(`const t = "${tooLong}";\n`);
  assert.ok(!ids.includes("secret-discord-bot-token"), `got ${ids}`);
});

test("npm and pypi tokens are detected", async () => {
  const ids = await ruleIdsFor(`const a = "${NPM_TOKEN}";\nconst b = "${PYPI_TOKEN}";\n`);
  assert.ok(ids.includes("secret-npm-token"), `npm, got ${ids}`);
  assert.ok(ids.includes("secret-pypi-token"), `pypi, got ${ids}`);
});

test("sendgrid and twilio keys are detected", async () => {
  const ids = await ruleIdsFor(`const a = "${SENDGRID_KEY}";\nconst b = "${TWILIO_KEY}";\n`);
  assert.ok(ids.includes("secret-sendgrid-api-key"), `sendgrid, got ${ids}`);
  assert.ok(ids.includes("secret-twilio-api-key"), `twilio, got ${ids}`);
});

test("jwt is detected", async () => {
  const ids = await ruleIdsFor(`const t = "${JWT}";\n`);
  assert.ok(ids.includes("secret-jwt"), `got ${ids}`);
});

test("github fine-grained PAT is detected", async () => {
  const ids = await ruleIdsFor(`const t = "${GH_PAT}";\n`);
  assert.ok(ids.includes("secret-github-fine-grained-pat"), `got ${ids}`);
});

test("database connection string credentials hit the existing uri rule", async () => {
  // spec 015: postgres/mongodb/mysql/redis URIs with embedded credentials are
  // covered by the pre-existing secret-uri-credentials rule — assert coverage.
  // built by join so no credential-shaped URI appears literally in source
  const dbUri = ["postgres:", "//svc:", "p4ss".repeat(4), "@db.internal:5432/app"].join("");
  const ids = await ruleIdsFor(`const db = "${dbUri}";\n`);
  assert.ok(ids.includes("secret-uri-credentials"), `expected uri-credentials, got ${ids}`);
});

test("near-miss provider credentials are not flagged by the new rules", async () => {
  const content = [
    `const a = "${"xox" + "b-" + "A".repeat(4)}";`, // slack token too short
    `const b = "${"npm_" + "a".repeat(10)}";`, // npm token too short
    `const c = "${"pypi-" + "a".repeat(10)}";`, // pypi token too short
    `const d = "${"SK" + "a1b2".repeat(4)}";`, // twilio key too short
    `const e = "${"eyJ" + "hB".repeat(3) + "." + "pA".repeat(3) + "." + "sG"}";`, // jwt segments too short
    `const f = "${"github_pat_" + "aB".repeat(4)}";`, // pat too short
    `const g = "https://hooks.slack.com/services/TSHORT";`, // not a webhook path
    `const h = "xoxz-not-a-real-token-shape";`, // xox with wrong prefix char set
    ""
  ].join("\n");
  const ids = await ruleIdsFor(content);
  const newRuleIds = [
    "secret-slack-token",
    "secret-slack-webhook",
    "secret-discord-bot-token",
    "secret-npm-token",
    "secret-pypi-token",
    "secret-sendgrid-api-key",
    "secret-twilio-api-key",
    "secret-jwt",
    "secret-github-fine-grained-pat"
  ];
  for (const id of newRuleIds) {
    assert.ok(!ids.includes(id), `did not expect ${id}, got ${ids}`);
  }
});
