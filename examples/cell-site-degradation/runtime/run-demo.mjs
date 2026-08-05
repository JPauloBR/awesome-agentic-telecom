#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadArtifacts, runTriage } from "./triage-runtime.mjs";

function option(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

const outcome = option("--outcome", "success");
const approval = option("--approval", "approved");
const outputDir = resolve(option("--output", "./demo-output"));
const runtimeDir = new URL("./", import.meta.url);
const artifacts = await loadArtifacts(runtimeDir);
const result = runTriage({ ...artifacts, outcome, approval });

await mkdir(outputDir, { recursive: true });
await Promise.all([
  writeFile(resolve(outputDir, "trace.jsonl"), `${result.trace.map(JSON.stringify).join("\n")}\n`),
  writeFile(resolve(outputDir, "telemetry.otlp.json"), `${JSON.stringify(result.otlp, null, 2)}\n`),
  writeFile(resolve(outputDir, "evaluation.json"), `${JSON.stringify(result.evaluation, null, 2)}\n`),
]);

const relativeOutput = outputDir.startsWith(process.cwd()) ? outputDir.slice(process.cwd().length + 1) : outputDir;
console.log(`Incident: ${artifacts.incident.incident_id}`);
console.log(`Outcome: ${result.outcome}`);
console.log(`Events: ${result.trace.length}`);
console.log(`Evaluation: ${result.evaluation.passed ? "PASS" : "FAIL"} (${result.evaluation.checks.filter((item) => item.passed).length}/${result.evaluation.checks.length})`);
console.log(`Artifacts: ${relativeOutput}`);

if (!result.evaluation.passed) process.exitCode = 1;
