import { severityFromEntropy } from "../../severity";
import { Finding } from "../../types";
import { DEFAULT_SECRET_ENTROPY_MODE, EntropyMode, SecretScanOptions } from "./types";

const GENERIC_ASSIGNMENT_REGEX =
  /\b([A-Za-z_][A-Za-z0-9_-]{1,64})\b\s*[:=]\s*["']([^"'\\\n]{1,})["']/g;
const BENIGN_ASSIGNMENT_KEYS = new Set([
  "name",
  "version",
  "path",
  "url",
  "host",
  "port",
  "image",
  "sha",
  "digest",
  "color",
  // Package-manager / lockfile metadata — high entropy but not secrets.
  "source",
  "checksum",
  "hash",
  "integrity",
  "registry",
  "resolved"
]);

/** Assignment keys that hold regex patterns — benign only inside rule-definition files. */
const RULE_DEFINITION_KEYS = new Set(["pattern", "patterns", "pattern-regex", "pattern-either"]);

/** Recognize Semgrep-style rule bundles: a YAML file with a top-level `rules:` list of `- id:` entries. */
function isRuleDefinitionFile(filePath: string, lines: string[]): boolean {
  if (!/\.(?:ya?ml)$/i.test(filePath)) {
    return false;
  }
  let hasRulesKey = false;
  for (const line of lines) {
    if (/^rules:\s*$/.test(line)) {
      hasRulesKey = true;
    } else if (hasRulesKey && /^\s*-\s+id:\s*\S/.test(line)) {
      return true;
    }
  }
  return false;
}

/** Values that are clearly public registry/URL metadata, not credentials.
 *  Require path-only URLs: no userinfo (`@`), query (`?`), or fragment (`#`). */
const BENIGN_VALUE_PATTERNS: RegExp[] = [
  /^https?:\/\/[^?#@]+$/i,
  /^registry\+https?:\/\/[^?#@]+$/i,
  /^git\+https?:\/\/[^?#@]+$/i,
  /^ssh:\/\/[^?#@]+$/i,
  // Path-only shorthand schemes (no //), e.g. github:owner/repo/path — issue #30.
  /^github:[^?#@\s]+$/i
];

function isBenignAssignmentValue(value: string): boolean {
  return BENIGN_VALUE_PATTERNS.some((pattern) => pattern.test(value));
}

/** Generic entropy targets token-like credentials, not prose or expressions. */
function isTokenLikeEntropyCandidate(value: string): boolean {
  return !/\s/.test(value);
}

function shannonEntropy(input: string): number {
  const counts = new Map<string, number>();
  for (const char of input) {
    counts.set(char, (counts.get(char) ?? 0) + 1);
  }

  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / input.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

/** Candidate charsets, tightest alphabet first (spec 024). */
export type CandidateCharset = "hex" | "base32" | "base62" | "base64" | "other";

/** Max Shannon entropy (bits/char) of each charset alphabet; mixed values score on the base64 scale. */
const CHARSET_ALPHABET_BITS: Record<CandidateCharset, number> = {
  hex: Math.log2(16),
  base32: Math.log2(32),
  base62: Math.log2(62),
  base64: Math.log2(64),
  other: Math.log2(64)
};

export function detectCharset(value: string): CandidateCharset {
  if (/^[0-9a-fA-F]+$/.test(value)) {
    return "hex";
  }
  if (/^[A-Za-z2-7=]+$/.test(value)) {
    return "base32";
  }
  if (/^[A-Za-z0-9]+$/.test(value)) {
    return "base62";
  }
  if (/^[A-Za-z0-9+/=]+$/.test(value)) {
    return "base64";
  }
  return "other";
}

/** Normalize a raw Shannon score to the base64 scale (max 6.0 bits/char) for the candidate's charset. */
export function normalizedEntropy(rawEntropy: number, charset: CandidateCharset): number {
  return (rawEntropy / CHARSET_ALPHABET_BITS[charset]) * 6.0;
}

function entropyScore(value: string, mode: EntropyMode): number {
  const raw = shannonEntropy(value);
  if (mode === "absolute") {
    return raw;
  }
  return normalizedEntropy(raw, detectCharset(value));
}

function inferEntropyConfidence(entropy: number, threshold: number): "low" | "medium" | "high" {
  if (entropy >= threshold + 0.6) {
    return "high";
  }
  if (entropy >= threshold) {
    return "medium";
  }
  return "low";
}

export function findEntropySecrets(
  filePath: string,
  lines: string[],
  options: SecretScanOptions
): Finding[] {
  const findings: Finding[] = [];
  const ruleDefinitionFile = isRuleDefinitionFile(filePath, lines);
  const entropyMode = options.entropyMode ?? DEFAULT_SECRET_ENTROPY_MODE;

  lines.forEach((line, index) => {
    for (const match of line.matchAll(GENERIC_ASSIGNMENT_REGEX)) {
      const key = match[1]?.trim().toLowerCase();
      const value = match[2]?.trim();
      if (!value || value.length < options.minLength) {
        continue;
      }
      if (key && BENIGN_ASSIGNMENT_KEYS.has(key)) {
        continue;
      }
      if (ruleDefinitionFile && key && RULE_DEFINITION_KEYS.has(key)) {
        continue;
      }
      if (isBenignAssignmentValue(value)) {
        continue;
      }
      if (!isTokenLikeEntropyCandidate(value)) {
        continue;
      }

      const score = entropyScore(value, entropyMode);
      if (score < options.entropyThreshold) {
        continue;
      }

      findings.push({
        ruleId: "secret-high-entropy",
        message: "Potential hardcoded secret detected via entropy heuristic",
        filePath,
        line: index + 1,
        severity: severityFromEntropy(score, options.entropyThreshold),
        confidence: inferEntropyConfidence(score, options.entropyThreshold),
        evidence: `token-like string length=${value.length} entropy=${score.toFixed(2)}`,
        remediation: "Move secret-like values into environment variables or a secret manager.",
        kind: "secret",
        detectionMethod: "entropy"
      });
    }
  });

  return findings;
}
