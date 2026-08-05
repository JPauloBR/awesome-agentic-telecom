# Awesome Agentic Telecom

A curated collection of specifications, open-source projects, research, and engineering references for building dependable agentic AI systems in telecommunications.

The focus is the layer between an AI model and a production telecom environment: tool contracts, network and business APIs, orchestration, observability, governance, and human control. A resource does not need to be telecom-specific if it provides essential infrastructure for that layer, but generic AI links without a clear telecom engineering use are out of scope.

## Contents

- [Agent protocols and tool contracts](#agent-protocols-and-tool-contracts)
- [Telecom APIs and interoperability](#telecom-apis-and-interoperability)
- [Autonomous network architecture](#autonomous-network-architecture)
- [Cloud-native network automation](#cloud-native-network-automation)
- [Agent orchestration](#agent-orchestration)
- [Evaluation and observability](#evaluation-and-observability)
- [Safety and governance](#safety-and-governance)
- [Reference architectures](#reference-architectures)
- [Run the executable demo](#run-the-executable-demo)
- [Use-case map](#use-case-map)
- [Contributing](#contributing)
- [License](#license)

## Agent protocols and tool contracts

- [Model Context Protocol](https://modelcontextprotocol.io/) — open protocol for connecting AI applications to tools, data sources, and reusable prompts.
- [MCP specification](https://modelcontextprotocol.io/specification/latest) — normative requirements for MCP implementations, capabilities, transports, and security.
- [Agent2Agent Protocol](https://github.com/a2aproject/A2A) — protocol for discovery, task exchange, and collaboration between independently built agent systems.
- [OpenAPI Specification](https://spec.openapis.org/oas/latest.html) — machine-readable HTTP API contracts that can anchor generated telecom tools in explicit schemas.
- [AsyncAPI](https://www.asyncapi.com/docs/reference/specification/latest) — contracts for event-driven APIs, useful for alarms, telemetry, and asynchronous network workflows.

## Telecom APIs and interoperability

- [TM Forum Open APIs](https://www.tmforum.org/oda/open-apis/) — standardized business and operational APIs spanning service, resource, customer, and partner domains.
- [TM Forum Open Digital Architecture](https://www.tmforum.org/oda/) — composable architecture and governance model surrounding the Open API ecosystem.
- [CAMARA](https://camaraproject.org/) — Linux Foundation project defining developer-friendly APIs that expose network capabilities.
- [GSMA Open Gateway](https://www.gsma.com/solutions-and-impact/gsma-open-gateway/) — industry framework for exposing operator capabilities through common APIs built with CAMARA.
- [3GPP specifications](https://www.3gpp.org/specifications-technologies) — authoritative mobile-system specifications and service-based architecture references.
- [O-RAN Alliance specifications](https://www.o-ran.org/specifications) — open and intelligent RAN interfaces, including RIC architecture and management interfaces.
- [Broadband Forum specifications](https://www.broadband-forum.org/technical-library) — broadband access, device management, data models, and cloud-based service delivery specifications.

## Autonomous network architecture

- [TM Forum Autonomous Networks](https://www.tmforum.org/autonomous-networks/) — industry framework for intent-driven, self-operating networks and autonomy-level assessment.
- [ETSI Zero-touch network and Service Management](https://www.etsi.org/technologies/zero-touch-network-service-management) — end-to-end service-management architecture designed for closed-loop automation.
- [ETSI Experiential Networked Intelligence](https://www.etsi.org/technologies/experiential-networked-intelligence) — cognitive management architecture using context, policy, and learned operational knowledge.
- [ITU-T Focus Group on Machine Learning for Future Networks including 5G](https://www.itu.int/en/ITU-T/focusgroups/ml5g/Pages/default.aspx) — architectural and interface foundations for introducing ML into network operations.
- [O-RAN Software Community](https://o-ran-sc.org/) — open implementations of O-RAN components and interfaces for intelligent RAN experimentation.

## Cloud-native network automation

- [ONAP](https://www.onap.org/) — policy-driven orchestration and lifecycle automation platform for network services.
- [Nephio](https://nephio.org/) — Kubernetes-based intent automation for cloud-native network functions and infrastructure.
- [Open Source MANO](https://osm.etsi.org/) — ETSI-hosted NFV management and orchestration stack.
- [OpenConfig](https://www.openconfig.net/) — vendor-neutral network models and streaming telemetry interfaces.
- [gNMI specification](https://github.com/openconfig/reference/blob/master/rpc/gnmi/gnmi-specification.md) — gRPC interface for retrieving and modifying network configuration and telemetry.

## Agent orchestration

- [LangGraph](https://github.com/langchain-ai/langgraph) — stateful orchestration for long-running, controllable agent workflows.
- [Microsoft Agent Framework](https://github.com/microsoft/agent-framework) — SDK and runtime for multi-agent workflows, tools, and enterprise integration.
- [Semantic Kernel](https://github.com/microsoft/semantic-kernel) — model and tool orchestration SDK with process and agent abstractions.
- [CrewAI](https://github.com/crewAIInc/crewAI) — role-based multi-agent orchestration with flows for structured execution.
- [Pydantic AI](https://github.com/pydantic/pydantic-ai) — typed Python agent framework built around explicit dependencies and structured outputs.

## Evaluation and observability

- [OpenTelemetry](https://opentelemetry.io/) — vendor-neutral traces, metrics, and logs for instrumenting agent and network workflows.
- [OpenInference](https://github.com/Arize-ai/openinference) — semantic conventions for AI application traces on top of OpenTelemetry.
- [Arize Phoenix](https://github.com/Arize-ai/phoenix) — open-source tracing, evaluation, and experiment tooling for AI applications.
- [Langfuse](https://github.com/langfuse/langfuse) — open-source LLM engineering platform for traces, evaluation, prompt management, and metrics.
- [DeepEval](https://github.com/confident-ai/deepeval) — test and evaluation framework for model-driven applications.

## Safety and governance

- [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework) — risk vocabulary and governance lifecycle for trustworthy AI systems.
- [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/) — security risks and mitigations relevant to agents operating against privileged telecom tools.
- [MITRE ATLAS](https://atlas.mitre.org/) — knowledge base of adversary tactics and techniques targeting AI-enabled systems.
- [Cloud Security Alliance Agentic AI Red Teaming Guide](https://cloudsecurityalliance.org/artifacts/agentic-ai-red-teaming-guide) — threat-led guidance for testing autonomous agents and tool use.

## Reference architectures

- [Agent-assisted telecom incident triage](docs/incident-triage.md) — a vendor-neutral control loop for correlating operational signals, gathering bounded context, planning diagnostics, enforcing policy, executing tools, and escalating to a human operator.
  - [Worked scenario: cell-site degradation after a configuration change](examples/cell-site-degradation/README.md) — machine-readable evidence, plan, policy decision, tool results, rollback, and audit trace.
  - [Executable incident-triage runtime](examples/cell-site-degradation/runtime/README.md) — a local, API-key-free control loop with mock telecom tools, approval enforcement, idempotent writes, rollback, deterministic replay, evaluations, and OTLP/JSON telemetry.
  - [Reusable JSON Schemas](schemas/README.md) — Draft 2020-12 contracts for incident evidence, plans, policy decisions, and trace events.

## Run the executable demo

The reference scenario now runs as code. It uses the checked-in incident, plan, and policy artifacts and requires no model API or network access.

![Terminal demo showing successful recovery followed by failed-postcondition rollback and escalation](examples/cell-site-degradation/runtime/demo.gif)

```bash
npm ci
npm run demo
npm run demo:rollback
```

Each run produces an append-only JSONL audit trace, OpenTelemetry Protocol JSON, and machine-readable safety evaluation results under `demo-output/`. See the [runtime documentation](examples/cell-site-degradation/runtime/README.md) for replay and failure-path commands.

## Use-case map

These are priority areas for future additions. Entries should link to a substantive implementation, specification, dataset, evaluation method, or architecture—not a product announcement.

- Network operations, assurance, and incident triage
- Intent translation and closed-loop remediation
- RAN optimization and rApp/xApp coordination
- Service orchestration and fulfillment
- Customer care and technical troubleshooting
- Broadband gateway and home-network diagnostics
- Telecom knowledge graphs and retrieval
- Fraud, security operations, and identity workflows
- Multi-agent interoperability across operator and partner boundaries
- Human approval, rollback, and durable escalation

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Every resource must be publicly accessible, technically substantive, maintained or historically important, and directly useful to people building or operating telecom AI systems.

## Author

Curated by [JP Oliveira](https://jpaulo.io) · [LinkedIn](https://www.linkedin.com/in/jpaulobr/)

## License

Released under [CC0 1.0 Universal](LICENSE). The curation, contracts, examples, and supporting code may be reused without restriction. Attribution is appreciated but not required.
