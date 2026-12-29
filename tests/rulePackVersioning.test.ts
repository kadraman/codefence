import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const cliJs = path.resolve(__dirname, "..", "src", "cli.js");
const RETIRED_VERSIONS = ["2026-05-25", "2026-12-26"];

function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.startsWith("CODEFENCE_")) {
      delete env[key];
    }
  }
  return env;
}

function runCli(workspace: string, args: string[], env: NodeJS.ProcessEnv) {
  const result = spawnSync(
    process.execPath,
    [cliJs, "scan", "--paths", "sample.ts", "--quiet", "--format", "json", ...args],
    { cwd: workspace, env, encoding: "utf8", timeout: 15_000 }
  );
  assert.equal(result.error, undefined);
  return result;
}

function output(result: ReturnType<typeof runCli>): string {
  return `${result.stdout}\n${result.stderr}`;
}

function assertAccepted(result: ReturnType<typeof runCli>): void {
  assert.equal(result.status, 0, output(result));
}

function assertRejected(result: ReturnType<typeof runCli>, version: string): void {
  assert.notEqual(result.status, 0, `retired version ${version} was accepted`);
  const text = output(result);
  assert.ok(text.includes(`Unsupported built-in secret rule version: ${version}`), text);
  assert.ok(text.includes("supported: 1.0.0"), text);
  assert.ok(text.includes("remove the version pin to use the latest rule pack"), text);
}

function withWorkspace(run: (workspace: string) => void): void {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-rule-pack-version-"));
  try {
    fs.writeFileSync(path.join(workspace, "sample.ts"), "export const ok = 1;\n", "utf8");
    run(workspace);
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
}

test("CLI rule-pack pins accept 1.0.0 and reject retired dates", () => {
  withWorkspace((workspace) => {
    assertAccepted(runCli(workspace, [], cleanEnv()));
    assertAccepted(
      runCli(workspace, ["--secret-default-rules-version", "1.0.0"], cleanEnv())
    );
    for (const version of RETIRED_VERSIONS) {
      assertRejected(
        runCli(workspace, ["--secret-default-rules-version", version], cleanEnv()),
        version
      );
    }
  });
});

test("environment rule-pack pins accept 1.0.0 and reject retired dates", () => {
  withWorkspace((workspace) => {
    const acceptedEnv = { ...cleanEnv(), CODEFENCE_SECRET_DEFAULT_RULES_VERSION: "1.0.0" };
    assertAccepted(runCli(workspace, [], acceptedEnv));

    for (const version of RETIRED_VERSIONS) {
      const env = { ...cleanEnv(), CODEFENCE_SECRET_DEFAULT_RULES_VERSION: version };
      assertRejected(runCli(workspace, [], env), version);
    }
  });
});

test("config-file rule-pack pins accept 1.0.0 and reject retired dates", () => {
  withWorkspace((workspace) => {
    const configPath = path.join(workspace, "codefence-config.yml");
    for (const version of ["1.0.0", ...RETIRED_VERSIONS]) {
      fs.writeFileSync(
        configPath,
        `version: 1\nsecret:\n  default_rules_version: "${version}"\n`,
        "utf8"
      );
      const result = runCli(workspace, [], cleanEnv());
      if (version === "1.0.0") {
        assertAccepted(result);
      } else {
        assertRejected(result, version);
      }
    }
  });
});
