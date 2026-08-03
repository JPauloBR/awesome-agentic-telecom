# Agent-assisted telecom incident triage

This reference architecture shows how an AI agent can accelerate incident triage without becoming an unbounded network operator. The model proposes structured actions; deterministic services own identity, policy, execution, audit, and rollback.

[Open the standalone architecture diagram](incident-triage-architecture.html)

```mermaid
flowchart TB
  subgraph signals[Signal and context plane]
    A[Operational signals] --> B[Normalize and correlate]
    B --> C[Bounded context]
    C --> D[(Incident evidence store)]
  end

  subgraph control[Agent control plane]
    E[Structured planner] --> F{Policy and approval gate}
    F --> G[Governed executor]
    G --> H[Evaluate]
    H -. continue .-> E
  end

  subgraph tools[Governed tool plane]
    I[Read-only diagnostics]
    J[Change APIs]
    K[Rollback and kill switch]
  end

  subgraph human[Human control]
    L[Network operator / incident commander]
  end

  C --> E
  H --> D
  G --> I
  G --> J
  G --> K
  F --> L
  L -. approve / reject / stop .-> F
```

## Control loop

1. **Normalize signals.** Alarm, telemetry, topology, change, and ticket events enter through adapters with explicit schemas and source identity.
2. **Correlate the incident.** Deterministic rules group related symptoms and assign an incident identifier before model reasoning begins.
3. **Assemble bounded context.** The context service retrieves only the topology, recent changes, runbooks, and history needed for the current incident.
4. **Create a structured plan.** The agent produces typed diagnostic steps, expected evidence, risk levels, stop conditions, and rollback requirements.
5. **Enforce policy.** Read-only diagnostics may run automatically. Mutating actions require policy checks and, above a configured risk threshold, explicit operator approval.
6. **Execute through governed tools.** An execution service applies timeouts, retries, idempotency keys, credentials, rate limits, and result validation outside the model.
7. **Evaluate and continue.** New evidence is written to the incident trace. The loop either narrows the hypothesis, resolves the incident, rolls back, or escalates.

## Trust boundaries

- The agent never receives unrestricted network credentials.
- Every tool has a typed request and response contract.
- Policy decisions are deterministic, versioned, and recorded.
- Mutating actions define preconditions, blast-radius limits, and rollback steps.
- The operator can approve, reject, modify, or stop a plan at any time.
- The evidence store is append-only for the duration of the incident.

## Failure behavior

| Condition | Required behavior |
| --- | --- |
| Missing or contradictory evidence | Stop automation and request targeted diagnostics or human review. |
| Tool timeout or transient failure | Retry only within the tool's configured budget; preserve the idempotency key. |
| Policy denial | Record the reason and re-plan without attempting to bypass the control. |
| Approval expiry | Cancel the pending action and require a fresh plan against current state. |
| Unexpected post-change state | Halt, execute the defined rollback when safe, and escalate. |
| Model or schema failure | Reject the output; no tool call is created from unvalidated text. |

## Minimum production metrics

- Mean time to acknowledge and mean time to isolate
- Automated versus operator-approved actions
- Plan rejection, policy denial, retry, and rollback rates
- Tool latency, error rate, and idempotent replay count
- Evidence coverage and hypothesis-to-resolution accuracy
- Operator override rate and time spent waiting for approval

This design is intentionally framework-independent. MCP, OpenAPI, or native SDK tools can implement the contracts; TM Forum, CAMARA, O-RAN, gNMI, and vendor APIs can supply telecom capabilities.

## Worked scenario

The [cell-site degradation scenario](../examples/cell-site-degradation/README.md) applies this control loop to a synthetic incident triggered after a configuration change. It includes the normalized incident evidence, typed plan, deterministic policy decision, approval record, tool results, rollback, and append-only JSONL trace.
