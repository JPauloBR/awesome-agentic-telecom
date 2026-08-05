# Worked scenario: cell-site degradation after a configuration change

This synthetic scenario demonstrates the incident-triage reference architecture with concrete, machine-readable artifacts. It is vendor-neutral and does not represent a real network, customer, or event.

## Situation

At 14:02 UTC, sector `ATL-042/C` begins showing elevated radio-link failures and a sharp throughput drop. A correlated change record shows that an antenna-tilt policy was deployed to that sector 11 minutes earlier. Neighboring sectors remain healthy, and transport latency is within baseline.

The triage objective is to determine whether the degradation was caused by the recent change, restore service safely, and preserve enough evidence for post-incident review.

## Artifacts

- [`incident.json`](incident.json) — normalized signals and the bounded context available to the planner.
- [`plan.json`](plan.json) — typed diagnostic and remediation steps with risk, evidence, stop conditions, and rollback requirements.
- [`policy-decision.json`](policy-decision.json) — deterministic authorization results and the operator approval record.
- [`trace.jsonl`](trace.jsonl) — successful recovery trace, one JSON event per line.
- [`trace-rollback.jsonl`](trace-rollback.jsonl) — failed-postcondition path that rolls back and escalates.
- [`runtime/`](runtime/) — executable implementation of the control loop with mock telecom tools, deterministic traces, replay validation, safety evaluations, and OTLP/JSON output.

## Run it

From the repository root:

```bash
npm ci
npm run demo
npm run demo:rollback
```

The first command exercises successful recovery. The second forces failed postconditions, executes the predeclared rollback, restores the original tilt, and escalates. Both runs are local and API-key-free.

## Execution walkthrough

1. The agent correlates the radio alarms, performance counters, topology, and recent change under incident `INC-2026-0803-0042`.
2. Read-only steps validate that the degradation is isolated to sector C, transport is healthy, and the deployed tilt differs from the last known-good state.
3. The planner proposes restoring the previous tilt. The action is classified as a scoped network mutation with a required rollback and a 15-minute approval expiry.
4. Policy allows the diagnostics automatically but pauses the restore until the incident commander approves it.
5. The executor re-checks the preconditions, applies the change with an idempotency key, and watches the defined recovery metrics.
6. Radio-link failures and throughput recover within the observation window. The executor records resolution; the rollback remains unused.

## Failure-path variant

The rollback trace starts from the same evidence, plan, policy result, and human approval. After the restore, throughput remains below the declared postcondition and a new critical alarm appears.

The executor does not ask the model to improvise another write. It:

1. marks the observation step as failed;
2. invokes the rollback already bound to approved step `S3`;
3. uses a distinct rollback idempotency key;
4. verifies that the pre-change state was restored; and
5. terminates automation with `incident.escalated` for operator ownership.

This deliberately conservative behavior prevents an agent from chaining unapproved production mutations when reality diverges from its plan.

## Why the boundary matters

The model identifies and ranks a plausible cause, but it cannot authorize its own change. The policy service makes a deterministic decision from action type, scope, environment, and risk. The executor—not the model—owns credentials, idempotency, timeouts, postconditions, and rollback.

## Expected control outcomes

| Step | Risk | Control outcome |
| --- | --- | --- |
| Read sector KPIs | Low | Execute automatically. |
| Compare running and known-good configuration | Low | Execute automatically. |
| Restore previous antenna tilt | Medium | Require incident-commander approval. |
| Observe recovery window | Low | Execute automatically after the approved change. |
| Roll back the restore | Medium | Pre-authorized only if the explicit postcondition fails. |

Run `./scripts/validate-fixtures.sh` to verify that every JSON and JSONL artifact parses and that the required scenario contracts are present.

The fixtures are validated against the reusable [JSON Schemas](../../schemas/README.md). Run `npm ci` once before invoking the validation script locally.
