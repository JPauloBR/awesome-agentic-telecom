#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { replayTrace } from "./triage-runtime.mjs";

const input = resolve(process.argv[2] ?? "./demo-output/trace.jsonl");
const trace = (await readFile(input, "utf8"))
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));
const result = replayTrace(trace);
console.log(`Replay valid: ${result.valid}`);
console.log(`Terminal event: ${result.terminal_event}`);
console.log(`Events: ${result.event_count}`);
