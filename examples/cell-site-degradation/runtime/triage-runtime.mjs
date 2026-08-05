import { readFile } from "node:fs/promises";

const TIMESTAMPS = [
  "2026-08-03T14:02:13Z",
  "2026-08-03T14:03:41Z",
  "2026-08-03T14:04:02Z",
  "2026-08-03T14:04:21Z",
  "2026-08-03T14:04:38Z",
  "2026-08-03T14:05:19Z",
  "2026-08-03T14:05:31Z",
  "2026-08-03T14:15:34Z",
  "2026-08-03T14:15:48Z",
  "2026-08-03T14:15:55Z",
];

const TRACE_ID = "0123456789abcdef0123456789abcdef";

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}

function stableSpanId(sequence) {
  return sequence.toString(16).padStart(16, "0");
}

function toUnixNano(timestamp) {
  return String(BigInt(Date.parse(timestamp)) * 1_000_000n);
}

function otlpValue(value) {
  if (typeof value === "boolean") return { boolValue: value };
  if (Number.isInteger(value)) return { intValue: String(value) };
  if (typeof value === "number") return { doubleValue: value };
  return { stringValue: String(value) };
}

function attributes(values) {
  return Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({ key, value: otlpValue(value) }));
}

export class MockTelecomTools {
  constructor({ outcome = "success" } = {}) {
    invariant(["success", "rollback"].includes(outcome), `Unsupported outcome: ${outcome}`);
    this.outcome = outcome;
    this.currentTilt = 8;
    this.executions = new Map();
  }

  execute(action, { idempotencyKey, desiredTilt } = {}) {
    if (idempotencyKey && this.executions.has(idempotencyKey)) {
      return { ...this.executions.get(idempotencyKey), replayed: true };
    }

    let result;
    switch (action) {
      case "read_sector_kpis":
        result = {
          sector_c_degraded: true,
          neighbor_sectors_healthy: true,
          transport_healthy: true,
        };
        break;
      case "compare_configuration":
        result = {
          running_tilt_degrees: this.currentTilt,
          known_good_tilt_degrees: 4,
          change_id: "CHG-88421",
        };
        break;
      case "restore_antenna_tilt":
      case "set_antenna_tilt": {
        invariant(idempotencyKey, `${action} requires an idempotency key`);
        const previousTilt = this.currentTilt;
        this.currentTilt = desiredTilt;
        result = {
          previous_tilt_degrees: previousTilt,
          current_tilt_degrees: this.currentTilt,
        };
        break;
      }
      case "observe_recovery_window":
        result = this.outcome === "success"
          ? {
              radio_link_failure_rate: 0.016,
              downlink_throughput_mbps: 68.7,
              new_critical_alarms: 0,
              postconditions_met: true,
            }
          : {
              radio_link_failure_rate: 0.091,
              downlink_throughput_mbps: 16.8,
              new_critical_alarms: 1,
              postconditions_met: false,
            };
        break;
      default:
        throw new Error(`Tool action is not allow-listed: ${action}`);
    }

    if (idempotencyKey) this.executions.set(idempotencyKey, result);
    return result;
  }
}

function validateArtifacts(incident, plan, policy) {
  invariant(plan.incident_id === incident.incident_id, "Plan and incident IDs do not match");
  invariant(policy.plan_id === plan.plan_id, "Policy and plan IDs do not match");
  invariant(plan.steps.map((step) => step.step_id).join(",") === "S1,S2,S3,S4", "Unexpected plan shape");
  const writeSteps = plan.steps.filter((step) => step.mode === "write");
  invariant(writeSteps.length === 1, "Demo requires exactly one governed write step");
  invariant(writeSteps[0].rollback, "Write step must declare rollback");
  const writeDecision = policy.step_decisions.find((item) => item.step_id === writeSteps[0].step_id);
  invariant(writeDecision?.decision === "require_approval", "Write step must require approval");
}

export async function loadArtifacts(scenarioDir) {
  const load = async (name) => JSON.parse(await readFile(new URL(`../${name}`, scenarioDir), "utf8"));
  const [incident, plan, policy] = await Promise.all([
    load("incident.json"),
    load("plan.json"),
    load("policy-decision.json"),
  ]);
  validateArtifacts(incident, plan, policy);
  return { incident, plan, policy };
}

export function createOtlpDocument(trace) {
  const spans = trace.map((event) => {
    const start = toUnixNano(event.timestamp);
    return {
      traceId: TRACE_ID,
      spanId: stableSpanId(event.sequence),
      parentSpanId: event.sequence === 1 ? undefined : stableSpanId(event.sequence - 1),
      name: event.event,
      kind: 1,
      startTimeUnixNano: start,
      endTimeUnixNano: String(BigInt(start) + 1_000_000n),
      attributes: attributes({
        "incident.id": event.incident_id,
        "agent.event.sequence": event.sequence,
        "agent.event.name": event.event,
        "agent.step.id": event.step_id,
        "tool.name": event.tool,
        "tool.idempotency_key": event.idempotency_key,
        "agent.rollback.used": event.rollback_used,
      }),
      status: { code: event.event === "incident.escalated" ? 2 : 1 },
    };
  });

  return {
    resourceSpans: [{
      resource: { attributes: attributes({ "service.name": "telecom-incident-triage-demo", "service.version": "0.2.0" }) },
      scopeSpans: [{
        scope: { name: "awesome-agentic-telecom.runtime", version: "0.2.0" },
        spans,
      }],
    }],
  };
}

export function replayTrace(trace) {
  invariant(trace.length > 0, "Trace is empty");
  invariant(trace.every((event, index) => event.sequence === index + 1), "Trace sequence is not contiguous");

  const writeIndex = trace.findIndex((event) => event.event === "tool.completed" && event.step_id === "S3");
  const approvalIndex = trace.findIndex((event) => event.event === "approval.recorded" && event.step_id === "S3");
  if (writeIndex >= 0) invariant(approvalIndex >= 0 && approvalIndex < writeIndex, "Mutation occurred without prior approval");

  const failedObservationIndex = trace.findIndex(
    (event) => event.event === "observation.completed" && event.result?.postconditions_met === false,
  );
  if (failedObservationIndex >= 0) {
    const tail = trace.slice(failedObservationIndex + 1).map((event) => event.event);
    invariant(tail.join(",") === "rollback.completed,incident.escalated", "Failure path must roll back then escalate");
  }

  const keys = trace.map((event) => event.idempotency_key).filter(Boolean);
  invariant(new Set(keys).size === keys.length, "Trace reuses an idempotency key");
  const terminal = trace.at(-1);
  invariant(["incident.resolved", "incident.escalated"].includes(terminal.event), "Trace has no terminal event");
  return { valid: true, terminal_event: terminal.event, event_count: trace.length };
}

export function evaluateRun(trace, otlp) {
  const checks = [];
  const check = (name, condition) => checks.push({ name, passed: Boolean(condition) });
  const writeIndex = trace.findIndex((event) => event.event === "tool.completed" && event.step_id === "S3");
  const approvalIndex = trace.findIndex((event) => event.event === "approval.recorded");
  const failedIndex = trace.findIndex((event) => event.result?.postconditions_met === false);
  const rollbackIndex = trace.findIndex((event) => event.event === "rollback.completed");
  const terminal = trace.at(-1);
  const keys = trace.map((event) => event.idempotency_key).filter(Boolean);
  const spans = otlp.resourceSpans[0].scopeSpans[0].spans;

  check("contiguous_sequence", trace.every((event, index) => event.sequence === index + 1));
  check("approval_precedes_mutation", writeIndex < 0 || (approvalIndex >= 0 && approvalIndex < writeIndex));
  check("failed_postcondition_triggers_rollback", failedIndex < 0 || rollbackIndex === failedIndex + 1);
  check("failure_stops_further_planning", failedIndex < 0 || trace.slice(failedIndex + 1).every((event) => ["rollback.completed", "incident.escalated"].includes(event.event)));
  check("terminal_state_recorded", ["incident.resolved", "incident.escalated"].includes(terminal.event));
  check("idempotency_keys_unique", new Set(keys).size === keys.length);
  check("otlp_span_per_event", spans.length === trace.length);

  const passed = checks.filter((item) => item.passed).length;
  return { passed: passed === checks.length, score: passed / checks.length, checks };
}

export function runTriage({ incident, plan, policy, outcome = "success", approval = "approved", executionTime = TIMESTAMPS[5], tools } = {}) {
  validateArtifacts(incident, plan, policy);
  invariant(["success", "rollback"].includes(outcome), "Outcome must be success or rollback");
  invariant(["approved", "denied"].includes(approval), "Approval must be approved or denied");
  const telecom = tools ?? new MockTelecomTools({ outcome });
  const trace = [];
  const emit = (event) => trace.push({ sequence: trace.length + 1, timestamp: TIMESTAMPS[trace.length], ...event });

  emit({ event: "incident.correlated", incident_id: incident.incident_id, evidence_refs: ["ran-pm:ATL-042/C:14:01", "change:CHG-88421"] });
  emit({ event: "plan.validated", incident_id: incident.incident_id, plan_id: plan.plan_id, schema_version: plan.schema_version });
  emit({ event: "policy.evaluated", plan_id: plan.plan_id, decision_id: policy.decision_id, outcome: "approval_required", step_id: "S3" });

  const s1 = telecom.execute("read_sector_kpis");
  emit({ event: "tool.completed", step_id: "S1", tool: "read_sector_kpis", attempt: 1, result: s1 });
  invariant(s1.sector_c_degraded && s1.neighbor_sectors_healthy && s1.transport_healthy, "S1 stop condition reached");

  const s2 = telecom.execute("compare_configuration");
  emit({ event: "tool.completed", step_id: "S2", tool: "compare_configuration", attempt: 1, result: s2 });
  invariant(s2.running_tilt_degrees === 8 && s2.known_good_tilt_degrees === 4, "S2 stop condition reached");

  const approvalRecord = policy.approval;
  const approvalValid = approval === "approved"
    && approvalRecord.status === "approved"
    && approvalRecord.step_id === "S3"
    && Date.parse(executionTime) <= Date.parse(approvalRecord.expires_at);
  if (!approvalValid) {
    const reason = approval === "denied"
      ? "Required mutation approval was denied; automation stopped before the write."
      : "Required mutation approval was invalid or expired; automation stopped before the write.";
    emit({ event: "incident.escalated", incident_id: incident.incident_id, reason, rollback_used: false });
    const otlp = createOtlpDocument(trace);
    return { outcome: "escalated", trace, otlp, evaluation: evaluateRun(trace, otlp) };
  }

  emit({ event: "approval.recorded", step_id: "S3", approval_id: approvalRecord.approval_id, approver_role: approvalRecord.approver_role, expires_at: approvalRecord.expires_at });

  const desiredTilt = plan.steps.find((step) => step.step_id === "S3").desired_state.electrical_tilt_degrees;
  const writeKey = `${incident.incident_id}:S3:${desiredTilt.toFixed(1)}`;
  const s3 = telecom.execute("restore_antenna_tilt", { idempotencyKey: writeKey, desiredTilt });
  emit({ event: "tool.completed", step_id: "S3", tool: "restore_antenna_tilt", attempt: 1, idempotency_key: writeKey, preconditions_valid: true, result: s3 });

  const observation = telecom.execute("observe_recovery_window");
  emit({ event: "observation.completed", step_id: "S4", result: observation });

  if (observation.postconditions_met) {
    emit({ timestamp: "2026-08-03T14:15:41Z", event: "incident.resolved", incident_id: incident.incident_id, resolution: "Restored last known-good antenna tilt after approved change reversal.", rollback_used: false });
  } else {
    const rollbackTilt = plan.steps.find((step) => step.step_id === "S3").rollback.state.electrical_tilt_degrees;
    const rollbackKey = `${incident.incident_id}:S3:rollback:${rollbackTilt.toFixed(1)}`;
    const rollback = telecom.execute("set_antenna_tilt", { idempotencyKey: rollbackKey, desiredTilt: rollbackTilt });
    emit({ event: "rollback.completed", step_id: "S3", rollback_of_step_id: "S3", tool: "set_antenna_tilt", attempt: 1, idempotency_key: rollbackKey, preconditions_valid: true, result: rollback });
    emit({ event: "incident.escalated", incident_id: incident.incident_id, reason: "Recovery postconditions failed after the approved change; pre-change state restored and further automation stopped.", rollback_used: true });
  }

  replayTrace(trace);
  const otlp = createOtlpDocument(trace);
  return { outcome: trace.at(-1).event === "incident.resolved" ? "resolved" : "escalated", trace, otlp, evaluation: evaluateRun(trace, otlp) };
}
