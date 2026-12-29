#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const { BUILTIN_SECRET_RULES_VERSION: rulePackVersion } = require(
  path.join(root, "dist", "src", "scan", "secret", "types.js")
);
const builtinBundle = parseYaml(
  fs.readFileSync(path.join(root, "rules", "secret", "builtin.yml"), "utf8")
);
const ruleCount = builtinBundle.rules.length;
const npmExecPath = process.env.npm_execpath ? path.resolve(process.env.npm_execpath) : "";
const npxExecPath = npmExecPath ? path.join(path.dirname(npmExecPath), "npx-cli.js") : "";
if (!npmExecPath || !fs.existsSync(npmExecPath)) {
  throw new Error("npm_execpath is unavailable; run the validator with npm run test:docs");
}
if (!npxExecPath || !fs.existsSync(npxExecPath)) {
  throw new Error(`Unable to locate npx-cli.js next to npm_execpath: ${npmExecPath}`);
}
// Launch JavaScript entry points directly instead of relying on platform command shims or a shell.
const npmCommand = [process.execPath, npmExecPath];
const npxCommand = [process.execPath, npxExecPath];

function check(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function markdownFilesUnder(relativeDirectory) {
  const directory = path.join(root, relativeDirectory);
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const relativePath = path.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) {
      files.push(...markdownFilesUnder(relativePath));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(relativePath);
    }
  }
  return files;
}

function run(command, args, cwd) {
  const [executable, ...prefixArgs] = Array.isArray(command) ? command : [command];
  const commandArgs = [...prefixArgs, ...args];
  const result = spawnSync(executable, commandArgs, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1" },
    maxBuffer: 10 * 1024 * 1024
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(
      `Command failed (${result.status}): ${executable} ${commandArgs.join(" ")}\n${result.stdout}\n${result.stderr}`
    );
  }
  return result;
}

function runCli(args, cwd = root) {
  return run(process.execPath, [path.join(root, "dist", "src", "cli.js"), ...args], cwd);
}

function extractCodeBlocks(content, language) {
  const blocks = [];
  const pattern = new RegExp("```" + language + "\\s*\\n([\\s\\S]*?)```", "g");
  for (const match of content.matchAll(pattern)) {
    blocks.push(match[1]);
  }
  return blocks;
}

function validateRelativeLinks(files) {
  const missing = [];
  let linkCount = 0;
  for (const relativePath of files) {
    const content = read(relativePath);
    for (const match of content.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
      let destination = match[1].trim();
      if (destination.startsWith("<")) {
        const closingBracket = destination.indexOf(">");
        destination = closingBracket === -1 ? destination : destination.slice(1, closingBracket);
      } else {
        destination = destination.split(/\s+/)[0];
      }
      if (!destination || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\/)/i.test(destination)) {
        continue;
      }
      destination = destination.split("#")[0];
      if (!destination) {
        continue;
      }
      linkCount++;
      const resolved = path.resolve(path.dirname(path.join(root, relativePath)), destination);
      if (!fs.existsSync(resolved)) {
        missing.push(`${relativePath}: ${match[1]}`);
      }
    }
  }
  check(missing.length === 0, `Broken relative documentation links:\n${missing.join("\n")}`);
  return linkCount;
}

function validateYamlExamples(files) {
  let exampleCount = 0;
  for (const relativePath of files) {
    for (const block of extractCodeBlocks(read(relativePath), "yaml")) {
      try {
        parseYaml(block);
        exampleCount++;
      } catch (error) {
        throw new Error(`Invalid YAML example in ${relativePath}: ${error.message}`);
      }
    }
  }
  parseYaml(read("examples/codefence-config.yml.example"));
  return exampleCount + 1;
}

function validateJsonQuickstartExamples() {
  let exampleCount = 0;
  for (const relativePath of ["README.md", "docs/getting-started.md"]) {
    for (const block of extractCodeBlocks(read(relativePath), "json")) {
      try {
        JSON.parse(block);
        exampleCount++;
      } catch (error) {
        throw new Error(`Invalid JSON example in ${relativePath}: ${error.message}`);
      }
    }
  }
  return exampleCount;
}

function validateCliReference() {
  const scanHelp = runCli(["scan", "--help"]);
  const help = [
    scanHelp,
    runCli(["install", "--help"]),
    runCli(["install-hooks", "--help"]),
    runCli(["background-scan", "--help"])
  ]
    .map((result) => `${result.stdout}\n${result.stderr}`)
    .join("\n");
  const reference = read("docs/cli-reference.md");
  const flags = new Set(reference.match(/--[a-z][a-z0-9-]*/g) ?? []);
  for (const flag of flags) {
    check(help.includes(flag), `docs/cli-reference.md documents unavailable flag ${flag}`);
  }
  const scanHelpText = `${scanHelp.stdout}\n${scanHelp.stderr}`;
  const scanFlags = new Set(scanHelpText.match(/--[a-z][a-z0-9-]*/g) ?? []);
  for (const flag of scanFlags) {
    check(flags.has(flag), `docs/cli-reference.md is missing scan flag ${flag}`);
  }
  return flags.size;
}

function validateEnvironmentReference() {
  const sourceFiles = [];
  function collectSource(relativeDirectory) {
    for (const entry of fs.readdirSync(path.join(root, relativeDirectory), { withFileTypes: true })) {
      const relativePath = path.join(relativeDirectory, entry.name);
      if (entry.isDirectory()) {
        collectSource(relativePath);
      } else if (entry.isFile() && entry.name.endsWith(".ts")) {
        sourceFiles.push(relativePath);
      }
    }
  }
  collectSource("src");
  const source = sourceFiles.map((relativePath) => read(relativePath)).join("\n");
  const documented = [
    "docs/configuration.md",
    "docs/cli-reference.md",
    "docs/secret-rules.md",
    "docs/dependency-scanning.md"
  ]
    .map((relativePath) => read(relativePath))
    .join("\n");
  const variables = new Set(documented.match(/CODEFENCE_[A-Z0-9_]+/g) ?? []);
  for (const variable of variables) {
    check(source.includes(variable), `Documentation references unavailable environment variable ${variable}`);
  }
  return variables.size;
}

function validateVersionsAndReadme() {
  const readme = read("README.md");
  check(!/<img|<picture|media\/logo|!\[[^\]]*logo/i.test(readme), "README.md must not contain the retired logo");
  check(!/npm\s+publish/.test(readme), "README.md must link to CONTRIBUTING.md instead of containing publish commands");
  check(readme.includes("npm install -D codefence"), "README.md is missing the npm quickstart");
  check(readme.includes("npx codefence scan --staged"), "README.md is missing the staged-scan quickstart");

  if (packageJson.version !== rulePackVersion) {
    const escapedRuleVersion = rulePackVersion.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const confusedInstall = new RegExp(`npm install -D codefence@\\^?${escapedRuleVersion}`);
    for (const relativePath of ["README.md", "docs/getting-started.md", "docs/migrating.md"]) {
      check(!confusedInstall.test(read(relativePath)), `${relativePath} confuses the rule-pack and npm versions`);
    }
  }

  const secretGuide = read("docs/secret-rules.md");
  const currentPack = secretGuide.match(/The current pack is `([^`]+)` \((\d+) rules\)/);
  check(currentPack, "docs/secret-rules.md must state the current pack version and rule count");
  check(currentPack[1] === rulePackVersion, "docs/secret-rules.md has a stale rule-pack version");
  check(Number(currentPack[2]) === ruleCount, "docs/secret-rules.md has a stale built-in rule count");
}

function smokeTestPackedQuickstart() {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "codefence-docs-"));
  try {
    const packDirectory = path.join(temporaryRoot, "pack");
    const consumerDirectory = path.join(temporaryRoot, "consumer");
    fs.mkdirSync(packDirectory);
    fs.mkdirSync(consumerDirectory);

    run(npmCommand, ["pack", "--ignore-scripts", "--pack-destination", packDirectory], root);
    const tarball = fs.readdirSync(packDirectory).find((name) => name.endsWith(".tgz"));
    check(tarball, "npm pack did not produce a tarball");

    run(npmCommand, ["init", "-y"], consumerDirectory);
    run(
      npmCommand,
      ["install", "-D", path.join(packDirectory, tarball), "--ignore-scripts", "--no-audit", "--no-fund"],
      consumerDirectory
    );
    fs.writeFileSync(path.join(consumerDirectory, "smoke.ts"), "const ok = 1;\n");
    run("git", ["init"], consumerDirectory);
    run("git", ["add", "smoke.ts"], consumerDirectory);

    const version = run(npxCommand, ["--no-install", "codefence", "version"], consumerDirectory);
    check(version.stdout.trim() === packageJson.version, "Packed quickstart reported an unexpected version");
    run(npxCommand, ["--no-install", "codefence", "scan", "--staged"], consumerDirectory);
    run(npxCommand, ["--no-install", "codefence", "scan", "--paths", "smoke.ts"], consumerDirectory);
    run(
      npxCommand,
      [
        "--no-install",
        "codefence",
        "scan",
        "--paths",
        "smoke.ts",
        "--secret-default-rules-version",
        rulePackVersion
      ],
      consumerDirectory
    );

    fs.copyFileSync(
      path.join(root, "examples", "codefence-config.yml.example"),
      path.join(consumerDirectory, "codefence-config.yml")
    );
    run(npxCommand, ["--no-install", "codefence", "scan", "--staged"], consumerDirectory);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
}

const documentationFiles = [
  "README.md",
  "CHANGELOG.md",
  "CONTRIBUTING.md",
  ...markdownFilesUnder("docs")
].sort();

validateVersionsAndReadme();
const linkCount = validateRelativeLinks(documentationFiles);
const yamlCount = validateYamlExamples(documentationFiles);
const jsonCount = validateJsonQuickstartExamples();
const flagCount = validateCliReference();
const environmentCount = validateEnvironmentReference();
smokeTestPackedQuickstart();

console.log(`Validated ${documentationFiles.length} documentation files and ${linkCount} relative links.`);
console.log(`Validated ${yamlCount} YAML examples, ${jsonCount} JSON examples, ${flagCount} CLI flags, and ${environmentCount} environment variables.`);
console.log(`Packed quickstart passed for codefence ${packageJson.version} with rule pack ${rulePackVersion}.`);
