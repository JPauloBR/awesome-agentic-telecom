# Executable incident-triage runtime

This directory turns the cell-site degradation artifacts into a deterministic, locally runnable control loop. It demonstrates the production controls around model reasoning rather than pretending a model should own network authority.

The runtime is synthetic, vendor-neutral, API-key-free, and built only with Node.js standard-library modules.

![Terminal demo showing successful recovery followed by failed-postcondition rollback and escalation](demo.gif)

## What it proves

- The checked-in incident, plan, and policy artifacts agree before execution starts.
- Read-only diagnostic tools may run automatically inside the declared scope.
- The antenna-tilt mutation cannot run without recorded, unexpired incident-commander approval.
- Mutations use explicit idempotency keys and the mock tool returns the original result on replay.
- Failed postconditions trigger only the predeclared rollback; no new plan or write is improvised.
- Automation stops in a terminal human-escalation state after rollback.
- Every audit event becomes a correlated OTLP/JSON span.
- Deterministic replay rejects unsafe event ordering and reused idempotency keys.

## Commands

Install the locked validation dependency once:

```bash
npm ci
```

Run successful recovery:

```bash
npm run demo
```

Force failed postconditions, rollback, and escalation:

```bash
npm run demo:rollback
```

Exercise the approval boundary:

```bash
npm run demo -- --approval denied --output demo-output/denied
```

Replay and validate a generated trace:

```bash
npm run replay:rollback
```

Run the behavioral tests:

```bash
npm run test:runtime
```

## Generated artifacts

Each demo output directory contains:

- `trace.jsonl` — append-only control and tool events suitable for deterministic replay.
- `telemetry.otlp.json` — OTLP/JSON-shaped resource spans with one correlated span per audit event.
- `evaluation.json` — machine-readable checks for approval ordering, rollback behavior, terminal state, idempotency, and telemetry coverage.

The fixed timestamps and trace identifiers make local runs reproducible. A production adapter would replace the deterministic clock, the mock tools, and file outputs while retaining the same control boundaries.

## Code map

- [`triage-runtime.mjs`](triage-runtime.mjs) — orchestration, mock tools, policy enforcement, rollback, replay, evaluation, and OTLP conversion.
- [`run-demo.mjs`](run-demo.mjs) — command-line runner and artifact writer.
- [`replay-trace.mjs`](replay-trace.mjs) — standalone audit-trace replay validator.
- [`triage-runtime.test.mjs`](triage-runtime.test.mjs) — behavioral and negative safety tests.
- [`demo.tape`](demo.tape) — reproducible [VHS](https://github.com/charmbracelet/vhs) source for the terminal recording.
