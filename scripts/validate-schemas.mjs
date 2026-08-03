import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";

const validations = [
  ["schemas/incident.schema.json", "examples/cell-site-degradation/incident.json", false],
  ["schemas/plan.schema.json", "examples/cell-site-degradation/plan.json", false],
  ["schemas/policy-decision.schema.json", "examples/cell-site-degradation/policy-decision.json", false],
  ["schemas/trace.schema.json", "examples/cell-site-degradation/trace.jsonl", true],
  ["schemas/trace.schema.json", "examples/cell-site-degradation/trace-rollback.jsonl", true],
];

const ajv = new Ajv2020({ allErrors: true, strict: true });
const compiledSchemas = new Map();

for (const [schemaPath, dataPath, isJsonLines] of validations) {
  const rawData = readFileSync(dataPath, "utf8").trim();
  const data = isJsonLines
    ? rawData.split("\n").map((line) => JSON.parse(line))
    : JSON.parse(rawData);
  let validate = compiledSchemas.get(schemaPath);
  if (!validate) {
    const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
    validate = ajv.compile(schema);
    compiledSchemas.set(schemaPath, validate);
  }

  if (!validate(data)) {
    console.error(`${dataPath} does not satisfy ${schemaPath}`);
    console.error(ajv.errorsText(validate.errors, { separator: "\n" }));
    process.exitCode = 1;
  } else {
    console.log(`${dataPath} satisfies ${schemaPath}`);
  }
}
