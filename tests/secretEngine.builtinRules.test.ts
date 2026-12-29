import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  loadBuiltinSecretRules,
  resolveBuiltinRulesBundlePath
} from "../src/scan/secret/builtinRules";
import { loadSecretRules } from "../src/scan/secret/ruleLoader";
import {
  BUILTIN_SECRET_RULES_VERSION,
  SecretScanOptions
} from "../src/scan/secret/types";

const EXPECTED_BUILTIN_RULE_IDS = [
  "secret-github-token",
  "secret-gitlab-token",
  "secret-stripe-key",
  "secret-bearer-token",
  "secret-private-key",
  "secret-password-assignment",
  "secret-uri-credentials",
  "no-hardcoded-secret",
  "secret-aws-access-key-id",
  "secret-aws-secret-access-key",
  "secret-gcp-api-key",
  "secret-gcp-oauth-client-secret",
  "secret-azure-storage-account-key",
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

function optionsForVersion(version: string | null): SecretScanOptions {
  return {
    rulePaths: [],
    defaultRules: true,
    defaultRulesVersion: version,
    rulesUpdateUrl: null,
    rulesRefresh: false,
    rulesCacheTtlMs: 1000,
    entropyThreshold: 4.2,
    minLength: 12,
    minConfidence: "low"
  };
}

test("built-in rules load from the semantic-versioned YAML bundle", () => {
  assert.equal(BUILTIN_SECRET_RULES_VERSION, "1.0.0");
  const bundlePath = resolveBuiltinRulesBundlePath();
  assert.ok(bundlePath.endsWith("builtin.yml"));
  assert.ok(fs.existsSync(bundlePath));
  assert.ok(
    fs
      .readFileSync(bundlePath, "utf8")
      .includes(`rule-pack version: ${BUILTIN_SECRET_RULES_VERSION}`)
  );

  const rules = loadBuiltinSecretRules();
  assert.equal(rules.length, EXPECTED_BUILTIN_RULE_IDS.length);
  assert.deepEqual(
    rules.map((rule) => rule.id).sort(),
    [...EXPECTED_BUILTIN_RULE_IDS].sort()
  );
  assert.ok(rules.every((rule) => rule.source === "builtin"));
  assert.ok(rules.every((rule) => rule.sourceName === `builtin@${BUILTIN_SECRET_RULES_VERSION}`));
  assert.ok(rules.every((rule) => rule.patterns.length > 0));
});

test("loadSecretRules uses YAML built-ins when default rules are enabled", async () => {
  const rules = await loadSecretRules(process.cwd(), optionsForVersion(null));
  assert.equal(rules.length, EXPECTED_BUILTIN_RULE_IDS.length);
});

test("loadSecretRules accepts the current semantic rule-pack pin", async () => {
  const rules = await loadSecretRules(
    process.cwd(),
    optionsForVersion(BUILTIN_SECRET_RULES_VERSION)
  );
  assert.equal(rules.length, EXPECTED_BUILTIN_RULE_IDS.length);
  assert.ok(rules.every((rule) => rule.sourceName === "builtin@1.0.0"));
});

test("retired date pins and unknown versions are rejected with migration guidance", async () => {
  for (const version of ["2026-05-25", "2026-12-26", "1999-01-01"]) {
    await assert.rejects(
      () => loadSecretRules(process.cwd(), optionsForVersion(version)),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.ok(error.message.includes(`Unsupported built-in secret rule version: ${version}`));
        assert.ok(error.message.includes("supported: 1.0.0"));
        assert.ok(error.message.includes("remove the version pin to use the latest rule pack"));
        return true;
      }
    );
  }
});
