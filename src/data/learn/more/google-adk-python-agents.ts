import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const ADK = "https://adk.dev";

const path: LearningPath = {
  slug: "google-adk-python-agents",
  title: "Google ADK with Python for AI Agents",
  tagline: "Build, test and ship a bounded support agent with Google's Agent Development Kit.",
  description:
    "Build a bounded support assistant with Google's Agent Development Kit (ADK) in Python: it answers from public product docs and reads synthetic ticket status through typed, read-only tools. Along the way you learn when a direct model call, a deterministic workflow, a single agent or several agents fits the job. The path pins one stable ADK 2.x release, uses the matching docs and labels preview features. Modules 1–2 are beginner ADK, modules 3–6 are intermediate agent building, and modules 7–10 cover advanced evaluation, deployment and architecture. You should know Python functions, type hints and packages, HTTP and JSON, Git, and have made at least one model API call; Python from Zero and AI Engineering with Python cover those. Every exercise has a local mock-model or fixture path, so a paid Gemini or Google Cloud account is optional, and the managed runtime topic can be done as a design-only comparison.",
  level: "Intermediate → Advanced",
  category: "Data & AI",
  icon: "brain",
  outcomes: [
    "Build, run and debug an ADK agent locally with the CLI, web UI and event traces",
    "Design typed, read-only tools and per-user session boundaries with clear retention",
    "Choose between a model call, a workflow, a single agent and delegation for a given requirement",
    "Evaluate answers and tool trajectories with fixtures, live-model checks and CI gates",
    "Serve an authenticated, observable agent endpoint on Cloud Run with a rollback plan",
  ],
  tools: ["Python", "Google ADK", "Gemini", "pytest", "Cloud Run", "Agent Runtime (optional)", "MCP (optional)", "A2A (optional)"],
  modules: [
    {
      key: "adk-foundations",
      title: "Agents, workflows and the local development loop",
      summary: "Beginner. When an agent is the right tool, a pinned ADK setup, and the first traced request. Prerequisites: Python packages, HTTP and JSON, and one model API call.",
      links: [L("Invicly: Python from Zero", "/learn/paths/python-from-zero/"), L("Invicly: AI Engineering with Python", "/learn/paths/ai-engineering-python/"), L("Agent Development Kit docs", `${ADK}/`)],
      topics: [
        { key: "adk-agent-or-workflow", title: "Model call, workflow or ADK agent: choosing the right shape", hours: 2, goal: "Choose between a single model call, a deterministic workflow and a tool-using agent for a requirement and justify it on reliability, cost and latency.", subtopics: ["Compare the three shapes on one task", "Weigh reliability against autonomy", "Estimate cost and latency per shape", "Spot when autonomy is unnecessary", "Write a one-line shape decision"], links: [L("ADK: about", `${ADK}/get-started/about/`), L("ADK: workflow patterns", `${ADK}/workflows/patterns/`)] },
        { key: "adk-python-setup", title: "Install a pinned Google ADK release and run a first agent", hours: 2.5, goal: "Install a pinned ADK version in a virtual environment, keep model credentials out of source and run a small agent with adk run and adk web.", subtopics: ["Pin google-adk in a virtual environment", "Load credentials from a .env outside Git", "Lay out the agent package", "Run the agent with adk run and adk web", "Note names that changed from older examples"], links: [L("ADK Python quickstart", `${ADK}/get-started/python/`), L("ADK installation", `${ADK}/get-started/installation/`), L("ADK Python releases", "https://github.com/google/adk-python/releases")] },
        { key: "adk-first-interaction", title: "Trace your first ADK request from prompt to response", hours: 2, goal: "Follow one request through instructions, runtime, model call, events and final response, and read it in the local debug trace.", subtopics: ["Write clear agent instructions", "Follow the request through the runtime", "Read events in the web UI trace", "Find the final response event", "Swap in a mock model for repeatable runs"], links: [L("ADK: LLM agents", `${ADK}/agents/llm-agents/`), L("ADK: web interface", `${ADK}/runtime/web-interface/`)] },
      ],
    },
    {
      key: "adk-runtime-state",
      title: "Runners, events and session lifecycle",
      summary: "Beginner. How the runner drives an agent, what sessions, state and memory hold, and how to keep users apart.",
      links: [L("ADK: runtime", `${ADK}/runtime/`), L("ADK: sessions", `${ADK}/sessions/`)],
      topics: [
        { key: "adk-runner-events", title: "How the ADK runner, apps and events fit together", hours: 2.5, goal: "Explain the roles of app, agent, runner and event in the pinned release and point to where execution starts, where the session enters and how final output is chosen.", subtopics: ["Name the app, agent and runner roles", "Start a run with a user and session ID", "Read the event stream", "Pick out the final response", "Compare this with older Runner examples"], links: [L("ADK: event loop", `${ADK}/runtime/event-loop/`), L("ADK: events", `${ADK}/events/`), L("ADK: apps", `${ADK}/apps/`)] },
        { key: "adk-session-state", title: "ADK sessions, state, memory and artifacts compared", hours: 3, goal: "Put each piece of agent data in the right place: session history, temporary context, state, long-term memory or artifacts, and choose in-memory or persistent services.", subtopics: ["Separate history from state", "Use state key prefixes and scopes", "Know when memory is needed", "Store files as artifacts", "Compare in-memory and database session services"], links: [L("ADK: session state", `${ADK}/sessions/state/`), L("ADK: memory", `${ADK}/sessions/memory/`), L("ADK: artifacts", `${ADK}/artifacts/`)] },
        { key: "adk-isolation-and-retention", title: "Per-user session isolation and retention in ADK", hours: 2.5, goal: "Derive the user ID from authentication, scope sessions per user, apply retention and deletion, and prove isolation with two synthetic users.", subtopics: ["Take the user ID from the auth layer", "Scope sessions per user", "Set retention and delete sessions", "Test isolation with two synthetic users", "Record what the check proved"], links: [L("ADK: sessions", `${ADK}/sessions/session/`), L("ADK: session state", `${ADK}/sessions/state/`)] },
      ],
    },
    {
      key: "adk-tools",
      title: "Structured tools and grounded behavior",
      summary: "Intermediate. Typed read-only function tools, contract tests outside the model, and grounded lookups with source IDs.",
      links: [L("ADK: custom tools", `${ADK}/tools-custom/`)],
      topics: [
        { key: "adk-python-function-tools", title: "Write typed read-only function tools for an ADK agent", hours: 3, goal: "Define a typed, read-only ticket-status tool with a clear docstring, structured input and output, and predictable errors over local records.", subtopics: ["Type parameters and return values", "Write a docstring the model can use", "Return structured results", "Report errors as data", "Read from local synthetic tickets"], links: [L("ADK: function tools", `${ADK}/tools-custom/function-tools/`), L("ADK: tool limitations", `${ADK}/tools/limitations/`)] },
        { key: "adk-tool-contract-tests", title: "Contract tests for ADK tools with pytest and fakes", hours: 3, goal: "Validate arguments and authorisation in code, not in the prompt, and test tools with timeouts, deterministic fakes, typed errors and call budgets.", subtopics: ["Validate arguments in the tool", "Check authorisation from session state", "Add timeouts and call budgets", "Fake dependencies in pytest", "Log each tool call"], links: [L("ADK: function tools", `${ADK}/tools-custom/function-tools/`), L("ADK: callbacks", `${ADK}/callbacks/`), L("pytest fixtures", "https://docs.pytest.org/en/stable/how-to/fixtures.html")] },
        { key: "adk-retrieval-and-provenance", title: "Grounded doc lookup with source IDs in ADK", hours: 3, goal: "Add a small grounded knowledge lookup that returns source IDs, says when it does not know, and keeps tool data inside the app's trust boundary.", subtopics: ["Index a small public doc set", "Return source IDs with each passage", "Answer unknown when nothing matches", "Keep retrieved text inside the app", "Show citations in the reply"], links: [L("ADK: grounding", `${ADK}/grounding/`), L("ADK: tool performance", `${ADK}/tools-custom/performance/`)] },
      ],
    },
    {
      key: "adk-orchestration",
      title: "Predictable workflows and agent coordination",
      summary: "Intermediate. Fixed workflows, delegation to specialised agents, and hard limits on steps, time and tool calls.",
      links: [L("ADK: workflows", `${ADK}/workflows/`)],
      topics: [
        { key: "adk-explicit-workflow", title: "Sequential, parallel and loop workflows in ADK", hours: 3.5, goal: "Build fixed routing and data handoffs with the workflow primitives in the pinned release, including sequential, parallel and bounded loop steps.", subtopics: ["Chain steps with a sequential workflow", "Fan out with a parallel workflow", "Bound a loop with max iterations", "Pass data between steps through state", "Use graph routes where supported"], links: [L("ADK: workflow agents", `${ADK}/agents/workflow-agents/`), L("ADK: graph workflows", `${ADK}/graphs/`), L("ADK: graph routes", `${ADK}/graphs/routes/`)] },
        { key: "adk-delegation-patterns", title: "Routing, sub-agents or direct tools: delegation in ADK", hours: 3, goal: "Compare routing, specialised sub-agents and direct tool calls, show when delegation adds cost, and keep handoff context narrow.", subtopics: ["Route with a coordinator agent", "Wrap an agent as a tool", "Compare with one agent and more tools", "Keep handoff context narrow", "Count the extra model calls"], links: [L("ADK: agent routing", `${ADK}/agents/routing/`), L("ADK: agent collaboration", `${ADK}/workflows/collaboration/`)] },
        { key: "adk-bounded-execution", title: "Cap ADK agent steps, time and tool calls", hours: 2.5, goal: "Limit steps, elapsed time and tool calls per run, and show a fallback and human handoff using synthetic timeouts and empty results.", subtopics: ["Set a maximum number of calls", "Add a deadline per run", "Stop on repeated tool failures", "Fall back to a safe reply", "Hand off to a human with context"], links: [L("ADK: run config", `${ADK}/runtime/runconfig/`), L("ADK: retries and timeouts", `${ADK}/graphs/retry/`), L("ADK: cancel a run", `${ADK}/runtime/cancel/`)] },
      ],
    },
    {
      key: "adk-integration",
      title: "API, streaming, MCP and A2A",
      summary: "Intermediate. Serve the agent over HTTP with streamed events, connect an MCP server, and see where A2A fits.",
      links: [L("Invicly: FastAPI with Python for AI Backends", "/learn/paths/fastapi-python-ai-backend/"), L("Model Context Protocol", "https://modelcontextprotocol.io/")],
      topics: [
        { key: "adk-serve-and-stream", title: "Serve and stream an ADK agent over HTTP", hours: 3.5, goal: "Expose the agent through the ADK API server or a small FastAPI wrapper with authenticated session creation, streamed events, errors and disconnect handling.", subtopics: ["Start the ADK API server", "Wrap the runner in FastAPI", "Create sessions for the signed-in user", "Stream events to a client", "Handle errors and disconnects"], links: [L("ADK: API server", `${ADK}/runtime/api-server/`), L("FastAPI: custom responses", "https://fastapi.tiangolo.com/advanced/custom-response/")] },
        { key: "adk-mcp-integration", title: "Connect a read-only MCP server to an ADK agent", hours: 3, goal: "Connect a local read-only MCP server, restrict which tools are exposed, and replace it with a mock in tests.", subtopics: ["Run a local MCP server", "Attach it with an MCP toolset", "Filter the exposed tools", "Keep permissions read-only", "Mock the server in tests"], links: [L("ADK: MCP tools", `${ADK}/tools-custom/mcp-tools/`), L("MCP: architecture overview", "https://modelcontextprotocol.io/docs/learn/architecture")] },
        { key: "adk-a2a-overview", title: "Agent-to-agent (A2A) with ADK: concepts and a demo peer", hours: 2, goal: "Explain A2A concepts, contrast them with app-to-tool connections, and optionally call a fixed, trusted demo peer.", subtopics: ["Read an agent card", "Compare A2A with MCP", "Expose an agent over A2A", "Consume a trusted demo peer", "Decide when A2A is worth it"], links: [L("ADK: A2A introduction", `${ADK}/a2a/intro/`), L("ADK: consuming a remote agent", `${ADK}/a2a/quickstart-consuming/`)] },
      ],
    },
    {
      key: "adk-safety-and-data",
      title: "Bound application actions",
      summary: "Intermediate. Keep untrusted text from changing what the agent may do, require approval for writes, and trace without leaking data.",
      links: [L("ADK: safety and security", `${ADK}/safety/`), L("OWASP Top 10 for LLM applications", "https://genai.owasp.org/llm-top-10/")],
      topics: [
        { key: "adk-untrusted-data-handling", title: "Keep ADK tools scoped when inputs are untrusted", hours: 3, goal: "Separate developer instructions from user input, tool data and retrieved text, and prove with benign conflict fixtures that tools and data access stay scoped.", subtopics: ["Label each source of text", "Keep scope checks in code", "Screen inputs with callbacks", "Write benign conflict fixtures", "Prove tool access did not widen"], links: [L("ADK: safety and security", `${ADK}/safety/`), L("ADK: callback patterns", `${ADK}/callbacks/design-patterns-and-best-practices/`)] },
        { key: "adk-human-approval", title: "Human approval and dry-run actions in ADK", hours: 3, goal: "Require human confirmation for external actions by returning dry-run proposals with audit evidence and keeping execution rights separate.", subtopics: ["Model writes as dry-run proposals", "Ask for confirmation on the tool", "Record who approved what", "Keep execution rights separate", "Resume after approval"], links: [L("ADK: tool confirmation", `${ADK}/tools-custom/confirmation/`), L("ADK: human input in workflows", `${ADK}/graphs/human-input/`)] },
        { key: "adk-observability-boundaries", title: "Trace ADK model and tool calls with redaction", hours: 2.5, goal: "Trace model and tool calls with execution IDs, tool latency, errors and cost while redacting private content.", subtopics: ["Turn on ADK traces", "Tag spans with execution IDs", "Measure tool latency and errors", "Record token use and cost", "Redact private content"], links: [L("ADK: observability", `${ADK}/observability/`), L("ADK: traces", `${ADK}/observability/traces/`), L("ADK: logging", `${ADK}/observability/logging/`)] },
      ],
    },
    {
      key: "adk-evaluation",
      title: "Verify outputs and trajectories",
      summary: "Advanced. Evaluation datasets, tool-trajectory scoring and CI gates that separate fixtures from live-model checks.",
      links: [L("ADK: evaluation", `${ADK}/evaluate/`)],
      topics: [
        { key: "adk-eval-datasets", title: "Build an evaluation dataset for an ADK agent", hours: 3, goal: "Write representative cases for answer correctness, grounding, escalation, denied tools, state isolation and fallback.", subtopics: ["Cover the main user intents", "Add grounding and citation cases", "Add escalation and denied-tool cases", "Add isolation and fallback cases", "Store cases as eval sets"], links: [L("ADK: evaluation", `${ADK}/evaluate/`), L("ADK: user simulation", `${ADK}/evaluate/user-sim/`)] },
        { key: "adk-trajectory-assessment", title: "Score ADK tool trajectories and final answers", hours: 3, goal: "Measure tool choice, arguments, step limits, answer quality, latency and token use, accepting more than one valid trajectory where it makes sense.", subtopics: ["Score tool selection and arguments", "Allow several valid trajectories", "Check step limits were respected", "Grade the final answer", "Track latency and tokens"], links: [L("ADK: evaluation criteria", `${ADK}/evaluate/criteria/`), L("ADK: custom metrics", `${ADK}/evaluate/custom_metrics/`)] },
        { key: "adk-regression-gates", title: "Regression gates for agents: fixtures vs live models", hours: 2.5, goal: "Split fast deterministic tests from optional live-model checks, set thresholds for variable results and triage regressions with CI evidence.", subtopics: ["Run fixture tests on every commit", "Schedule live-model checks", "Set thresholds for variability", "Triage a failing case", "Keep CI evidence"], links: [L("ADK: evaluation", `${ADK}/evaluate/`), L("pytest parametrize", "https://docs.pytest.org/en/stable/how-to/parametrize.html")] },
      ],
    },
    {
      key: "adk-deployment",
      title: "From a local agent to a maintained service",
      summary: "Advanced. Deploy one authenticated Cloud Run service, compare the managed agent runtime, and plan for failures.",
      links: [L("Invicly: Google Cloud Engineering", "/learn/paths/google-cloud-engineering/"), L("ADK: deployment", `${ADK}/deploy/`)],
      topics: [
        { key: "adk-cloud-run-deployment", title: "Deploy an authenticated ADK agent to Cloud Run", hours: 4, goal: "Deploy the agent as one authenticated Cloud Run service with its own service identity, managed credentials, health checks, persistent sessions and rollback.", subtopics: ["Build and deploy the service", "Require authenticated invocations", "Run as a dedicated service account", "Store sessions outside the container", "Roll back to a previous revision"], links: [L("ADK: deploy to Cloud Run", `${ADK}/deploy/cloud-run/`), L("Cloud Run ADK quickstart", "https://docs.cloud.google.com/run/docs/quickstarts/build-and-deploy/deploy-python-adk-service")] },
        { key: "adk-managed-runtime-choice", title: "Local, Cloud Run or Agent Runtime for ADK agents", hours: 2.5, goal: "Compare local hosting, Cloud Run and Google's managed Agent Runtime on regions, pricing, state features and prerequisites, and record a choice.", subtopics: ["List what each option manages", "Check regional availability", "Compare pricing and quotas", "Compare session and memory features", "Record the choice and its limits"], links: [L("ADK: deploy to Agent Runtime", `${ADK}/deploy/agent-runtime/`), L("Google Cloud ADK documentation", "https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/adk")] },
        { key: "adk-production-reliability", title: "Run an ADK agent in production: limits and incident drills", hours: 3, goal: "Plan budgets, rate limits, timeouts, streaming troubleshooting, version rollout and retention, and run an incident drill for tool and model failures.", subtopics: ["Set budgets and rate limits", "Tune timeouts end to end", "Troubleshoot broken streams", "Roll out a new version gradually", "Drill a tool and model outage"], links: [L("Cloud Run: rollbacks and gradual rollouts", "https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration"), L("ADK: run config", `${ADK}/runtime/runconfig/`)] },
      ],
    },
    {
      key: "adk-architecture-decisions",
      title: "Review real design trade-offs",
      summary: "Advanced. State topology across instances and the cost and latency of routing, tools and retrieval, argued from traces.",
      links: [L("Invicly: System Design", "/learn/paths/system-design/")],
      topics: [
        { key: "adk-state-topology", title: "ADK state across instances: concurrency and duplicates", hours: 3, goal: "Compare single- and multi-instance execution, handle concurrency and duplicate requests, choose durable state and record the decision.", subtopics: ["Compare one instance with many", "Handle concurrent turns in a session", "Make duplicate requests safe", "Pick a durable session store", "Write a decision record"], links: [L("ADK: sessions", `${ADK}/sessions/session/`), L("ADK: resume a run", `${ADK}/runtime/resume/`)] },
        { key: "adk-agent-performance", title: "Cost and latency of ADK routing, tools and retrieval", hours: 3, goal: "Analyse example traces to compare the cost and latency of routing, sequential or parallel tools, retrieval depth and cache boundaries.", subtopics: ["Read cost and latency from traces", "Compare sequential and parallel tools", "Tune retrieval depth", "Use context caching", "Remove a routing hop"], links: [L("ADK: context caching", `${ADK}/context/caching/`), L("ADK: tool performance", `${ADK}/tools-custom/performance/`)] },
      ],
    },
    {
      key: "adk-assistant-capstone",
      title: "Support assistant with evaluated behavior",
      summary: "Advanced. Define, build and release a read-only support assistant with mock tickets, an evaluation matrix and a rollback guide.",
      links: [L("ADK Python source", "https://github.com/google/adk-python")],
      topics: [
        { key: "adk-capstone-contract", title: "ADK capstone: write the support assistant contract", hours: 4, goal: "Define the allowed tools, session rules, response schema, escalation rules, budget and evaluation targets for the support assistant.", subtopics: ["List allowed read-only tools", "Define session and user scope", "Write the response schema", "Set escalation and stop rules", "Set budget and evaluation targets"], links: [L("ADK: LLM agents", `${ADK}/agents/llm-agents/`), L("ADK: evaluation criteria", `${ADK}/evaluate/criteria/`)] },
        { key: "adk-capstone-build", title: "ADK capstone: build the doc and ticket support agent", hours: 10, goal: "Wire a public-doc lookup, a read-only mock ticket lookup, per-user state and an authenticated API with structured events, plus local stubs and a mock model.", subtopics: ["Build the doc lookup with source IDs", "Build the mock ticket tool", "Scope state per user", "Serve an authenticated streaming API", "Add a mock model and local stubs", "Build a workflow alternative to compare"], links: [L("ADK: function tools", `${ADK}/tools-custom/function-tools/`), L("ADK: API server", `${ADK}/runtime/api-server/`)] },
        { key: "adk-capstone-release", title: "ADK capstone: evaluate, release and document rollback", hours: 6, goal: "Run fixture and regression tests, demonstrate denial and fallback, publish redacted traces and write the deployment and rollback guide.", subtopics: ["Run the evaluation matrix", "Demonstrate denial and fallback", "Publish redacted traces", "Draw the request and isolation diagrams", "Write the deployment and rollback guide"], links: [L("ADK: evaluation", `${ADK}/evaluate/`), L("ADK: deploy to Cloud Run", `${ADK}/deploy/cloud-run/`)] },
      ],
    },
  ],
};

export default path;
