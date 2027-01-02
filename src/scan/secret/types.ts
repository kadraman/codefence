import { ConfidenceLevel, Finding } from "../../types";

export const BUILTIN_SECRET_RULES_VERSION = "1.0.0";
export const DEFAULT_SECRET_ENTROPY_THRESHOLD = 4.2;

/** Entropy scoring mode: charset-normalized to the base64 scale, or raw Shannon bits/char. */
export type EntropyMode = "normalized" | "absolute";

export const DEFAULT_SECRET_ENTROPY_MODE: EntropyMode = "normalized";
export const DEFAULT_SECRET_MIN_LENGTH = 12;
export const DEFAULT_SECRET_RULES_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export interface SecretScanOptions {
  rulePaths: string[];
  defaultRules: boolean;
  defaultRulesVersion: string | null;
  rulesUpdateUrl: string | null;
  rulesRefresh: boolean;
  rulesCacheTtlMs: number;
  entropyThreshold: number;
  /** Optional for backward compatibility with callers that predate spec 024; defaults to "normalized". */
  entropyMode?: EntropyMode;
  minLength: number;
  minConfidence: ConfidenceLevel;
}

export interface SecretRulePattern {
  type: "regex" | "literal";
  value: string;
  /** When true, compile pattern-regex with case-insensitive matching (Semgrep default is sensitive). */
  caseInsensitive?: boolean;
}

export interface SecretRule {
  id: string;
  description: string;
  message: string;
  severity: Finding["severity"];
  confidence: ConfidenceLevel;
  remediation?: string;
  patterns: SecretRulePattern[];
  source: "builtin" | "custom" | "remote";
  sourceName: string;
}

export interface SecretEngineInput {
  filePath: string;
  content: string;
  workspace: string;
  options: SecretScanOptions;
  /** When set, skips reloading rule bundles for each file in a batch scan. */
  rules?: SecretRule[];
}
