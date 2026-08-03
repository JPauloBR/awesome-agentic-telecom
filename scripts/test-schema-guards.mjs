import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";

const loadJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const compile = (path) => new Ajv2020({ allErrors: true, strict: true }).compile(loadJson(path));

const validatePlan = compile("schemas/plan.schema.json");
const planWithoutRollback = loadJson("examples/cell-site-degradation/plan.json");
delete planWithoutRollback.steps.find((step) => step.mode === "write").rollback;
assert.equal(validatePlan(planWithoutRollback), false, "write steps without rollback must be rejected");

const validatePolicy = compile("schemas/policy-decision.schema.json");
const policyWithUnknownDecision = loadJson("examples/cell-site-degradation/policy-decision.json");
policyWithUnknownDecision.step_decisions[0].decision = "model_override";
assert.equal(validatePolicy(policyWithUnknownDecision), false, "unknown policy decisions must be rejected");

const validateTrace = compile("schemas/trace.schema.json");
const traceWithUnknownEvent = readFileSync("examples/cell-site-degradation/trace.jsonl", "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));
traceWithUnknownEvent[0].event = "tool.executed_without_policy";
assert.equal(validateTrace(traceWithUnknownEvent), false, "unknown trace events must be rejected");

const rollbackWithoutIdempotency = readFileSync("examples/cell-site-degradation/trace-rollback.jsonl", "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));
delete rollbackWithoutIdempotency.find((event) => event.event === "rollback.completed").idempotency_key;
assert.equal(validateTrace(rollbackWithoutIdempotency), false, "rollback events without idempotency keys must be rejected");

console.log("Schema guard tests passed");
