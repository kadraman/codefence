import path from "node:path";
import { getAllChangedFiles, getChangedFiles } from "../git";
import { expandScanPaths } from "../scanner";
import { codeAspect } from "./aspects/code";
import { depsAspect } from "./aspects/deps";
import { discoverDependencyManifests } from "./deps/discoverManifests";
import { writeScanLog, writeScanStatus } from "./output";
import { resolveAspects } from "./parseOptions";
import { AspectId, AspectOutcome, ScanAspect, ScanContext, ScanOptions } from "./types";

const ASPECT_REGISTRY: Record<AspectId, ScanAspect> = {
  code: codeAspect,
  deps: depsAspect
};

function normalizeScopePath(cwd: string, filePath: string): string {
  const absolute = path.isAbsolute(filePath) ? filePath : path.resolve(cwd, filePath);
  return path.relative(cwd, absolute).replace(/\\/g, "/");
}

function filesForExplicitPaths(paths: string[], cwd: string): string[] {
  const scannable = expandScanPaths(paths, cwd).map((file) => normalizeScopePath(cwd, file));
  const manifests = discoverDependencyManifests(cwd, paths);
  return [...new Set([...scannable, ...manifests])].sort();
}

export function buildScanContext(options: ScanOptions): ScanContext {
  const cwd = process.cwd();
  const files =
    options.paths.length > 0
      ? filesForExplicitPaths(options.paths, cwd)
      : options.changed
        ? getAllChangedFiles()
        : getChangedFiles(options.staged);

  const depsManifestPaths =
    options.deps.scope === "tree"
      ? discoverDependencyManifests(cwd, options.paths.length > 0 ? options.paths : undefined)
      : null;

  return {
    cwd,
    files,
    staged: options.staged,
    explicitPaths: options.paths.length > 0,
    depsManifestPaths,
    options
  };
}

export async function runScan(options: ScanOptions): Promise<number> {
  const context = buildScanContext(options);
  const aspects = resolveAspects(options, context.files);

  if (aspects.length === 0) {
    console.error("No scan aspects selected. Use --only or adjust CODEFENCE_ASPECTS / --skip.");
    return 1;
  }
  const outcomes: AspectOutcome[] = [];
  const output = options;

  const scopeSummary =
    context.depsManifestPaths !== null
      ? `${context.files.length} file(s) in scope; ${context.depsManifestPaths.length} dependency manifest(s) for tree deps scan`
      : `${context.files.length} file(s) in scope`;
  writeScanStatus(`Running scan aspects: ${aspects.join(", ")} (${scopeSummary})`, output);

  for (const aspectId of aspects) {
    const aspect = ASPECT_REGISTRY[aspectId];
    writeScanStatus(`\n--- ${aspect.label} (${aspect.id}) ---`, output);
    const outcome = await aspect.run(context);
    outcomes.push(outcome);

    const statusLabel = outcome.status.toUpperCase();
    const detail = outcome.message ? ` — ${outcome.message}` : "";
    writeScanStatus(`[${aspect.id}] ${statusLabel}${detail}`, output);
  }

  const failed = outcomes.filter((o) => o.status === "failed");
  const exitCode = failed.reduce((max, o) => Math.max(max, o.exitCode), 0);

  if (failed.length === 0) {
    writeScanStatus("Scan completed successfully.", output);
    return exitCode;
  }

  writeScanLog(`Scan failed: ${failed.map((o) => o.aspect).join(", ")}`, output);
  return exitCode || 1;
}
