# Scenario contracts

These [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12) contracts define the portable boundaries used by the worked incident scenarios.

- [`incident.schema.json`](incident.schema.json) — normalized service impact, signals, topology, recent changes, and context limits.
- [`plan.schema.json`](plan.schema.json) — hypotheses and typed steps; write actions must declare desired state, preconditions, postconditions, and rollback.
- [`policy-decision.schema.json`](policy-decision.schema.json) — deterministic per-step authorization and bounded human approval.
- [`trace.schema.json`](trace.schema.json) — ordered, append-only incident execution events.

The schemas intentionally describe orchestration contracts rather than vendor payloads. Adapters can map TM Forum, O-RAN, gNMI, or proprietary API data into these boundaries.

Run the complete validation suite with:

```bash
npm ci
npm run validate
```

JSON Schema validates each artifact independently. The validation script also uses `jq` for cross-artifact and sequence invariants, such as requiring the plan and policy decision to reference the same incident flow.
