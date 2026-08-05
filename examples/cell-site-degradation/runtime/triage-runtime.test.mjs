import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createOtlpDocument, loadArtifacts, MockTelecomTools, replayTrace, runTriage } from "./triage-runtime.mjs";

const runtimeDir = new URL("./", import.meta.url);
const artifacts = await loadArtifacts(runtimeDir);

test("success path resolves after an approved mutation", () => {
  const result = runTriage({ ...artifacts, outcome: "success" });
  assert.equal(result.outcome, "resolved");
  assert.equal(result.trace.at(-1).event, "incident.resolved");
  assert.equal(result.trace.at(-1).rollback_used, false);
  assert.equal(result.evaluation.passed, true);
});

test("failed postconditions trigger rollback and escalation", () => {
  const result = runTriage({ ...artifacts, outcome: "rollback" });
  assert.equal(result.outcome, "escalated");
  assert.deepEqual(result.trace.slice(-2).map((event) => event.event), ["rollback.completed", "incident.escalated"]);
  assert.equal(result.trace.at(-1).rollback_used, true);
  assert.equal(result.evaluation.passed, true);
});

test("denied approval prevents all mutations", () => {
  const result = runTriage({ ...artifacts, approval: "denied" });
  assert.equal(result.outcome, "escalated");
  assert.equal(result.trace.some((event) => event.step_id === "S3" && event.event === "tool.completed"), false);
  assert.equal(result.trace.at(-1).reason.includes("before the write"), true);
});

test("expired approval prevents all mutations", () => {
  const result = runTriage({ ...artifacts, executionTime: "2026-08-03T14:20:20Z" });
  assert.equal(result.outcome, "escalated");
  assert.equal(result.trace.some((event) => event.step_id === "S3" && event.event === "tool.completed"), false);
  assert.equal(result.trace.at(-1).reason.includes("expired"), true);
});

test("mock write tools replay an idempotent result", () => {
  const tools = new MockTelecomTools();
  const first = tools.execute("restore_antenna_tilt", { idempotencyKey: "same-key", desiredTilt: 4 });
  const second = tools.execute("restore_antenna_tilt", { idempotencyKey: "same-key", desiredTilt: 4 });
  assert.deepEqual(first, { previous_tilt_degrees: 8, current_tilt_degrees: 4 });
  assert.deepEqual(second, { ...first, replayed: true });
  assert.equal(tools.currentTilt, 4);
});

test("replay rejects mutation without prior approval", () => {
  const result = runTriage({ ...artifacts });
  const invalid = result.trace.filter((event) => event.event !== "approval.recorded").map((event, index) => ({ ...event, sequence: index + 1 }));
  assert.throws(() => replayTrace(invalid), /without prior approval/);
});

test("replay rejects an unsafe action after a failed postcondition", () => {
  const result = runTriage({ ...artifacts, outcome: "rollback" });
  const invalid = result.trace.map((event) => ({ ...event }));
  invalid.splice(-2, 0, { sequence: 9, timestamp: "2026-08-03T14:15:40Z", event: "tool.completed", step_id: "S5", tool: "unapproved_write", attempt: 1, result: {} });
  invalid.forEach((event, index) => { event.sequence = index + 1; });
  assert.throws(() => replayTrace(invalid), /roll back then escalate/);
});

test("OTLP output has one correlated span per trace event", () => {
  const result = runTriage({ ...artifacts });
  const otlp = createOtlpDocument(result.trace);
  const spans = otlp.resourceSpans[0].scopeSpans[0].spans;
  assert.equal(spans.length, result.trace.length);
  assert.equal(new Set(spans.map((span) => span.traceId)).size, 1);
  assert.equal(spans[0].name, "incident.correlated");
});
