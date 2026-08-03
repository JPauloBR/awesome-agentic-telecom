#!/usr/bin/env bash
set -euo pipefail

if [[ ! -d node_modules/ajv ]]; then
  printf 'AJV is not installed. Run npm ci first.\n' >&2
  exit 1
fi

while IFS= read -r -d '' file; do
  jq --exit-status 'true' "$file" >/dev/null
done < <(find examples -type f -name '*.json' -print0)

while IFS= read -r -d '' file; do
  line_number=0
  while IFS= read -r line || [[ -n "$line" ]]; do
    line_number=$((line_number + 1))
    jq --exit-status 'true' <<<"$line" >/dev/null || {
      printf 'Invalid JSON in %s at line %d\n' "$file" "$line_number" >&2
      exit 1
    }
  done < "$file"
done < <(find examples -type f -name '*.jsonl' -print0)

node scripts/validate-schemas.mjs
node scripts/test-schema-guards.mjs

jq --exit-status '
  .incident_id == "INC-2026-0803-0042" and
  .environment == "synthetic-lab" and
  (.signals | length) >= 3 and
  .context_limits.customer_identifiers_included == false
' examples/cell-site-degradation/incident.json >/dev/null

jq --exit-status '
  .incident_id == "INC-2026-0803-0042" and
  ([.steps[].step_id] == ["S1", "S2", "S3", "S4"]) and
  ([.steps[] | select(.mode == "write") | has("rollback")] | all)
' examples/cell-site-degradation/plan.json >/dev/null

jq --exit-status '
  .approval.status == "approved" and
  .approval.step_id == "S3" and
  ([.step_decisions[] | select(.step_id == "S3") | .decision] == ["require_approval"])
' examples/cell-site-degradation/policy-decision.json >/dev/null

jq --slurp --exit-status '
  ([.[].sequence] == [1, 2, 3, 4, 5, 6, 7, 8, 9]) and
  (.[-1].event == "incident.resolved") and
  (.[-1].rollback_used == false)
' examples/cell-site-degradation/trace.jsonl >/dev/null

jq --slurp --exit-status '
  ([.[].sequence] == [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) and
  (.[7].event == "observation.completed") and
  (.[7].result.postconditions_met == false) and
  (.[8].event == "rollback.completed") and
  (.[8].rollback_of_step_id == "S3") and
  (.[9].event == "incident.escalated") and
  (.[9].rollback_used == true)
' examples/cell-site-degradation/trace-rollback.jsonl >/dev/null
