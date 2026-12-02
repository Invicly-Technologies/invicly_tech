import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const OAI = "https://developers.openai.com/api/docs/guides";
const PG = "https://www.postgresql.org/docs/current";
const FA = "https://fastapi.tiangolo.com";
const PGV = "https://github.com/pgvector/pgvector";
const GCA = "https://docs.cloud.google.com/architecture/choose-agentic-ai-architecture-components";

const path: LearningPath = {
  slug: "generative-agentic-ai-rag",
  title: "Generative AI, Agentic AI and RAG",
  tagline: "Take one knowledge assistant from a model-only baseline to evaluated agentic RAG.",
  description:
    "Build one fictional internal knowledge assistant three times: a model-only baseline, fixed retrieval-augmented generation (RAG) over PostgreSQL and pgvector, and a bounded agent with typed read-only tools. Then compare all three on the same questions. The path goes deeper than the introduction in AI Engineering with Python, focusing on retrieval quality, permission-aware search, verifiable citations, agent decisions and evaluation, in plain Python before any framework. Modules 1–2 are beginner, modules 3–7 are intermediate and modules 8–11 are advanced. You should know Python functions and type hints, Git, JSON, HTTP and basic SQL; Python from Zero, SQL & PostgreSQL and AI Engineering with Python cover those. Every lab runs locally with a deterministic model stub and small synthetic documents; a hosted or local model is optional.",
  level: "Intermediate → Advanced",
  category: "Data & AI",
  icon: "brain",
  outcomes: [
    "Choose between rules, a single model call, fixed RAG and an agent for a given workflow",
    "Build a versioned ingestion and retrieval pipeline in PostgreSQL with pgvector",
    "Return answers with validated citations, or abstain with a clear reason",
    "Design a bounded agent with typed, read-only, permission-checked tools and budgets",
    "Evaluate model-only, fixed RAG and agentic RAG on the same fixture set",
    "Serve the assistant through a reproducible, authenticated FastAPI service",
  ],
  tools: ["Python", "FastAPI", "Pydantic", "PostgreSQL", "pgvector", "pytest", "Docker Compose", "Git", "Optional hosted or local model"],
  modules: [
    {
      key: "genai-foundations",
      title: "Models, tasks and a baseline",
      summary: "Beginner. Where generative models fit a workflow, how inference behaves, and a first typed model call against a deterministic stub.",
      links: [L("Invicly: Python from Zero", "/learn/paths/python-from-zero/"), L("Invicly: AI Engineering with Python", "/learn/paths/ai-engineering-python/")],
      topics: [
        { key: "genai-process-fit", title: "Where a generative AI step fits in a business workflow", hours: 2, goal: "Decide for a given workflow step whether rules, a classifier or a generative model fits best and where human review is needed.", subtopics: ["Map the workflow and its inputs", "Compare rules, classifiers and generation", "Spot steps where variation is harmful", "Place human review points"], links: [L("Google Cloud: choose agentic AI architecture components", GCA), L("OpenAI: prompt engineering", `${OAI}/prompt-engineering`)] },
        { key: "genai-text-and-multimodal", title: "Tokens, context windows and sampling across input types", hours: 2.5, goal: "Explain how text, image, audio and document inputs become tokens and how sampling, context size and latency shape the output.", subtopics: ["Map input types to generation tasks", "Count tokens and fit a context window", "Tune temperature and other sampling settings", "Measure latency and run-to-run variation"], links: [L("OpenAI: text generation", `${OAI}/text`), L("OpenAI: images and vision", `${OAI}/images-vision`)] },
        { key: "genai-model-first-call", title: "A typed first model call with a deterministic stub", hours: 3, goal: "Call a model through one typed interface that swaps between a fake, a hosted and a local model and records identity, usage and cost.", subtopics: ["Define a typed model interface", "Build a deterministic fake model", "Compare hosted and local options", "Log model ID, usage and cost assumptions"], links: [L("Python typing.Protocol", "https://docs.python.org/3/library/typing.html#typing.Protocol"), L("Ollama API", "https://docs.ollama.com/api/introduction")] },
      ],
    },
    {
      key: "genai-task-contracts",
      title: "Prompts and output guarantees",
      summary: "Beginner. Versioned prompts, schema-validated output and a measured baseline with success criteria set before retrieval or tools.",
      links: [L("OpenAI: prompt engineering", `${OAI}/prompt-engineering`)],
      topics: [
        { key: "genai-ticket-prompt", title: "A versioned prompt that triages support requests", hours: 2.5, goal: "Write a versioned prompt with few-shot examples that returns a category, summary and next step and handles missing information.", subtopics: ["Define the task and output fields", "Add few-shot examples", "Handle missing information explicitly", "Version prompts alongside code"], links: [L("OpenAI: prompt engineering", `${OAI}/prompt-engineering`)] },
        { key: "genai-schema-validation", title: "Validate model output against a schema and escalate", hours: 3, goal: "Validate model output with Pydantic and route unknown categories, refusals and malformed values to an escalation path.", subtopics: ["Model the output with Pydantic", "Reject unknown categories", "Detect refusals and malformed values", "Route ambiguous results to a person"], links: [L("OpenAI: structured outputs", `${OAI}/structured-outputs`), L("Pydantic: models", "https://pydantic.dev/docs/validation/latest/concepts/models/")] },
        { key: "genai-quality-and-cost-baseline", title: "Measure accuracy, latency and cost before adding retrieval", hours: 3, goal: "Score a labelled set for accuracy, schema validity, latency and cost and set success criteria before adding retrieval or tools.", subtopics: ["Label a small test set", "Score accuracy and schema validity", "Record latency and cost per request", "Write success criteria up front"], links: [L("OpenAI: evaluation best practices", `${OAI}/evaluation-best-practices`), L("pytest: parametrizing tests", "https://docs.pytest.org/en/stable/how-to/parametrize.html")] },
      ],
    },
    {
      key: "rag-corpus-ingestion",
      title: "Prepare, index and maintain your sources",
      summary: "Intermediate. A versioned synthetic corpus, chunking and embeddings in PostgreSQL with pgvector, and an index that stays fresh.",
      links: [L("Invicly: SQL & PostgreSQL", "/learn/paths/sql-postgresql/"), L("pgvector", PGV)],
      topics: [
        { key: "rag-support-corpus", title: "Build a versioned support corpus for retrieval", hours: 2.5, goal: "Create a small synthetic corpus with stable document and section IDs, versions, source URIs, visibility and effective dates.", subtopics: ["Write or license source documents", "Assign stable document and section IDs", "Store version, source URI and effective date", "Record visibility for each document"], links: [L("PostgreSQL: CREATE TABLE", `${PG}/sql-createtable.html`), L("PostgreSQL: JSON types", `${PG}/datatype-json.html`)] },
        { key: "rag-chunks-and-embeddings", title: "Chunking strategies and versioned embeddings in pgvector", hours: 4, goal: "Compare token-window and heading-based chunking and store versioned embeddings in pgvector that survive a model change.", subtopics: ["Chunk by token window and by heading", "Store embeddings with model and version", "Choose vector dimensions and an index", "Re-embed when the model or dimension changes"], links: [L("pgvector", PGV), L("OpenAI: embeddings", `${OAI}/embeddings`)] },
        { key: "rag-index-freshness", title: "Keep a RAG index fresh with upserts and deletions", hours: 3.5, goal: "Run repeatable ingest, re-index and delete jobs that handle failed parsing and stale versions and remove deleted sources from retrieval.", subtopics: ["Make upserts idempotent", "Record failed parses and retry", "Supersede stale versions", "Remove deleted sources from results", "Keep provenance for every chunk"], links: [L("PostgreSQL: INSERT ON CONFLICT", `${PG}/sql-insert.html`), L("PostgreSQL: transactions", `${PG}/tutorial-transactions.html`)] },
      ],
    },
    {
      key: "rag-search-and-ranking",
      title: "Find the right evidence",
      summary: "Intermediate. Lexical, vector and hybrid search, reranking within a context budget, and permission filtering at retrieval time.",
      links: [L("PostgreSQL: full text search", `${PG}/textsearch.html`)],
      topics: [
        { key: "rag-lexical-vector-hybrid", title: "Compare keyword, vector and hybrid retrieval in PostgreSQL", hours: 4, goal: "Run keyword, vector and hybrid retrieval over one question set and explain where each wins or fails.", subtopics: ["Query with PostgreSQL full text search", "Query with pgvector similarity", "Fuse results into a hybrid ranking", "Apply metadata filters", "Name common failure patterns"], links: [L("PostgreSQL: full text search", `${PG}/textsearch.html`), L("pgvector: hybrid search", `${PGV}#hybrid-search`)] },
        { key: "rag-reranking-context-budget", title: "Rerank candidates and fit evidence into a context budget", hours: 3, goal: "Rerank a candidate set and select deduplicated evidence within a token budget, with thresholds you can justify.", subtopics: ["Rerank a small candidate set", "Suppress near-duplicate chunks", "Set score thresholds", "Fit evidence to a token budget", "Weigh reranking latency"], links: [L("Sentence Transformers: cross-encoder usage", "https://sbert.net/docs/cross_encoder/usage/usage.html")] },
        { key: "rag-retrieval-auth-boundary", title: "Permission-aware retrieval for two user scopes", hours: 3.5, goal: "Filter retrieval by the caller's permissions, prove a denied document never appears, and scope caches to identity and data.", subtopics: ["Filter by caller scope in the query", "Test a denied document with two scopes", "Consider row-level security", "Include identity and data version in cache keys"], links: [L("PostgreSQL: row security policies", `${PG}/ddl-rowsecurity.html`), L("OWASP Top 10 for LLM applications", "https://genai.owasp.org/llm-top-10/")] },
      ],
    },
    {
      key: "rag-answer-generation",
      title: "Ground, cite and abstain",
      summary: "Intermediate. Answers with validated citations, handling of conflicting and outdated sources, and retrieval evaluation by failure stage.",
      topics: [
        { key: "rag-answer-citation-contract", title: "Answers with validated source IDs or a reason to abstain", hours: 3, goal: "Return an answer with source IDs that are checked against the caller's visible evidence, or an abstain or escalate reason.", subtopics: ["Define the answer and citation schema", "Check each citation against retrieved evidence", "Reject citations the caller cannot see", "Return abstain or escalate reasons"], links: [L("OpenAI: structured outputs", `${OAI}/structured-outputs`), L("Pydantic: validators", "https://pydantic.dev/docs/validation/latest/concepts/validators/")] },
        { key: "rag-conflicting-source-handling", title: "Resolve outdated and contradictory sources in RAG answers", hours: 2.5, goal: "Apply provenance and freshness rules to conflicting snippets and flag evidence that is missing or unresolved.", subtopics: ["Rank evidence by effective date and version", "Detect contradictory snippets", "Prefer authoritative sources", "Flag unresolved conflicts in the answer"], links: [L("OpenAI: retrieval", `${OAI}/retrieval`)] },
        { key: "rag-support-retrieval-evals", title: "Score recall@k, ranking and citation support separately", hours: 3.5, goal: "Measure recall@k, rank quality and citation support independently and classify each failure by pipeline stage.", subtopics: ["Label expected sources per question", "Compute recall@k and rank metrics", "Check citation support", "Classify failures by stage"], links: [L("OpenAI: evaluation best practices", `${OAI}/evaluation-best-practices`), L("pytest: fixtures", "https://docs.pytest.org/en/stable/how-to/fixtures.html")] },
      ],
    },
    {
      key: "agentic-ai-foundations",
      title: "Give agents bounded choices",
      summary: "Intermediate. When an agent beats a workflow, typed read-only tools, run state and memory, and a decision loop with hard limits.",
      links: [L("Google Cloud: choose agentic AI architecture components", GCA)],
      topics: [
        { key: "agentic-workflow-decision", title: "Fixed call, workflow, agent or delegation: choosing by evidence", hours: 2.5, goal: "Choose between a fixed model call, a deterministic workflow, a single tool-using agent and delegation using observable criteria.", subtopics: ["Describe each option's control flow", "List observable reasons to pick each", "Estimate cost and latency of each", "Default to the simplest option that works"], links: [L("Google Cloud: choose agentic AI architecture components", GCA), L("Anthropic: building effective agents", "https://www.anthropic.com/research/building-effective-agents")] },
        { key: "agentic-support-tool-design", title: "Typed read-only tools for a support agent", hours: 3.5, goal: "Define typed knowledge-search and ticket-status tools that validate input, authorise each call with trusted identity and return minimal data.", subtopics: ["Define tool schemas with Pydantic", "Validate every tool input", "Authorise with trusted identity, not model text", "Return only the fields needed"], links: [L("OpenAI: function calling", `${OAI}/function-calling`), L("MCP: tools", "https://modelcontextprotocol.io/specification/2025-06-18/server/tools")] },
        { key: "agentic-run-state-and-memory", title: "Agent run state, conversation history and long-term memory", hours: 2.5, goal: "Separate per-run state, conversation history, persisted workflow state and long-term memory with clear ownership, isolation and deletion.", subtopics: ["Define per-run state", "Store conversation history per session", "Persist workflow state", "Scope and delete long-term memory"], links: [L("OpenAI: conversation state", `${OAI}/conversation-state`)] },
        { key: "agentic-support-stop-conditions", title: "A bounded agent loop with budgets, deadlines and cancellation", hours: 4, goal: "Implement an agent loop with allowed tools, call and token budgets, a deadline and cancellation that always ends in an answer or escalation.", subtopics: ["Allowlist tools per run", "Cap tool calls and tokens", "Enforce a deadline", "Handle cancellation", "Return an answer or escalation"], links: [L("Python asyncio: timeouts", "https://docs.python.org/3/library/asyncio-task.html#timeouts"), L("OpenAI: function calling", `${OAI}/function-calling`)] },
      ],
    },
    {
      key: "rag-agent-design",
      title: "Let an agent choose how to retrieve",
      summary: "Intermediate. Routing questions, aggregating evidence across retrieval steps, and serving the agent behind a typed FastAPI endpoint.",
      links: [L("Invicly: FastAPI with Python for AI Backends", "/learn/paths/fastapi-python-ai-backend/")],
      topics: [
        { key: "rag-agent-route-and-retrieve", title: "Route questions to retrieve, clarify, reformulate or abstain", hours: 3.5, goal: "Route each question to clarification, retrieval, reference lookup, bounded reformulation or abstention and compare outcomes with fixed RAG.", subtopics: ["Define the route options", "Ask for clarification when needed", "Limit query reformulation steps", "Abstain when evidence is absent", "Compare against fixed RAG"], links: [L("Google Cloud: choose agentic AI architecture components", GCA)] },
        { key: "rag-agent-evidence-aggregation", title: "Combine evidence across multiple retrieval steps", hours: 3, goal: "Aggregate sources across retrieval steps with full lineage, no repeated searches and drafts based only on permitted evidence.", subtopics: ["Track lineage for each source", "Skip repeated searches", "Merge and deduplicate evidence", "Draft only from permitted sources"], links: [L("OpenAI: retrieval", `${OAI}/retrieval`)] },
        { key: "rag-agent-service-contract", title: "Serve the knowledge agent behind a typed FastAPI endpoint", hours: 3.5, goal: "Expose the assistant through an authenticated FastAPI endpoint with request IDs, source IDs, deadlines, cancellation and safe errors.", subtopics: ["Define request and response models", "Authenticate the caller", "Attach request IDs", "Enforce deadlines and cancellation", "Return user-safe errors"], links: [L("FastAPI tutorial", `${FA}/tutorial/`), L("FastAPI: security", `${FA}/tutorial/security/`), L("FastAPI: handling errors", `${FA}/tutorial/handling-errors/`)] },
      ],
    },
    {
      key: "agentic-architecture-and-safety",
      title: "Review tools, routing and failure modes",
      summary: "Advanced. Single versus multi-agent trade-offs, trust-boundary tests, and fallbacks when models, tools or budgets fail.",
      links: [L("OWASP Top 10 for LLM applications", "https://genai.owasp.org/llm-top-10/")],
      topics: [
        { key: "agentic-single-vs-multi-agent", title: "One agent or a specialist handoff: a controlled comparison", hours: 3, goal: "Compare one agent with one specialist handoff on the same cases and measure the latency and failures the handoff adds.", subtopics: ["Define handoff state", "Set stop conditions for each agent", "Run both designs on the same cases", "Measure added latency and failures"], links: [L("Google Cloud: choose agentic AI architecture components", GCA), L("Anthropic: building effective agents", "https://www.anthropic.com/research/building-effective-agents")] },
        { key: "agentic-trust-boundary-tests", title: "Test agent trust boundaries with untrusted text and tool data", hours: 3.5, goal: "Write tests showing access restrictions and read-only tools hold when user text, retrieved passages and tool data contain conflicting instructions.", subtopics: ["Treat all model inputs as untrusted", "Plant benign conflicting instructions", "Test denied-request cases", "Confirm tools stay read-only"], links: [L("OWASP: LLM01 prompt injection", "https://genai.owasp.org/llmrisk/llm01-prompt-injection/"), L("OpenAI: safety best practices", `${OAI}/safety-best-practices`)] },
        { key: "agentic-fallbacks-and-budgets", title: "Fallbacks for failed models, tool timeouts and spent budgets", hours: 3, goal: "Handle invalid output, unavailable models, client disconnects, tool timeouts and budget exhaustion with a chosen fallback or escalation.", subtopics: ["Retry or reject invalid output", "Fail over when a model is unavailable", "Stop work on client disconnect", "Time out slow tools", "Choose fixed RAG fallback or escalation"], links: [L("Python asyncio: timeouts", "https://docs.python.org/3/library/asyncio-task.html#timeouts"), L("OpenAI: error codes", `${OAI}/error-codes`)] },
      ],
    },
    {
      key: "agentic-rag-evaluation",
      title: "Measure answer and tool quality",
      summary: "Advanced. A versioned golden dataset, trajectory scoring for tool use, and regression baselines across all three versions.",
      topics: [
        { key: "rag-agent-golden-dataset", title: "A versioned golden dataset for a knowledge assistant", hours: 3.5, goal: "Build a versioned fixture set of answerable, unanswerable, ambiguous, outdated and unauthorised requests with expected sources and outcomes.", subtopics: ["Cover each request category", "Record expected sources and outcomes", "Version the fixture set", "Keep fixtures synthetic"], links: [L("OpenAI: evaluation best practices", `${OAI}/evaluation-best-practices`), L("pytest: parametrizing tests", "https://docs.pytest.org/en/stable/how-to/parametrize.html")] },
        { key: "rag-agent-trajectory-evaluation", title: "Score agent trajectories, tool calls and token cost", hours: 4, goal: "Score answer quality, citation support, allowed tool use, unnecessary calls, latency and cost while accepting equivalent valid trajectories.", subtopics: ["Record each run's trajectory", "Check allowed and unnecessary tool calls", "Score answer and citation support", "Accept multiple valid paths", "Report latency and token cost"], links: [L("OpenAI: evaluation best practices", `${OAI}/evaluation-best-practices`), L("Google Cloud: choose agentic AI architecture components", GCA)] },
        { key: "rag-agent-regression-baselines", title: "Compare model-only, fixed RAG and agentic RAG baselines", hours: 3.5, goal: "Run model-only, fixed RAG and agentic RAG over identical cases and set rollout thresholds from deterministic checks and calibrated grading.", subtopics: ["Run all three versions on the same cases", "Apply deterministic checks first", "Calibrate model grading against people", "Set rollout thresholds"], links: [L("OpenAI: evals", `${OAI}/evals`), L("pytest: how to use fixtures", "https://docs.pytest.org/en/stable/how-to/fixtures.html")] },
      ],
    },
    {
      key: "rag-agent-production-operations",
      title: "Deploy, observe and maintain",
      summary: "Advanced. Tracing and cost tracking without sensitive content, safe index and model releases, and reproducible deployment with recovery drills.",
      links: [L("Docker Compose", "https://docs.docker.com/compose/")],
      topics: [
        { key: "rag-agent-trace-and-cost", title: "Trace retrieval, model and tool spans without leaking content", hours: 3.5, goal: "Correlate retrieval, model and tool spans and track p50/p95 latency, abstention, failures and spend without logging sensitive content.", subtopics: ["Create spans for each step", "Track p50 and p95 latency", "Count abstentions and failure modes", "Track spend per request", "Redact sensitive content"], links: [L("OpenTelemetry: GenAI semantic conventions", "https://opentelemetry.io/docs/specs/semconv/gen-ai/"), L("OpenTelemetry Python", "https://opentelemetry.io/docs/languages/python/")] },
        { key: "rag-agent-index-release", title: "Release prompt, model and index revisions with rollback", hours: 3, goal: "Roll out compatible prompt, model and index revisions with versioned metadata, candidate traffic checks and defined rollback criteria.", subtopics: ["Version source and embedding metadata", "Build the new index beside the old one", "Send candidate traffic and compare", "Define rollback criteria"], links: [L("pgvector", PGV), L("PostgreSQL: ALTER TABLE", `${PG}/sql-altertable.html`)] },
        { key: "rag-agent-deploy-and-recover", title: "Reproducible deployment and recovery drills for a RAG agent", hours: 4, goal: "Run the API, database and fixture model reproducibly with Docker Compose and rehearse backup, restore and dependency-failure recovery.", subtopics: ["Run the stack with Docker Compose", "Document a hosted option", "Back up and restore PostgreSQL", "Drill invalid sources and unavailable dependencies"], links: [L("Docker Compose", "https://docs.docker.com/compose/"), L("PostgreSQL: backup and restore", `${PG}/backup-dump.html`), L("FastAPI: FastAPI in containers", `${FA}/deployment/docker/`)] },
      ],
    },
    {
      key: "agentic-rag-capstone",
      title: "Ship an evaluated knowledge assistant",
      summary: "Advanced. Design, build and verify a knowledge assistant over 10–20 synthetic documents in two scopes, compared across all three versions.",
      links: [
        L("Invicly: FastAPI with Python for AI Backends", "/learn/paths/fastapi-python-ai-backend/"),
        L("Invicly: Google ADK with Python agents", "/learn/paths/google-adk-python-agents/"),
        L("Invicly: n8n AI automation and voice agents", "/learn/paths/n8n-ai-automation-voice-agents/"),
      ],
      topics: [
        { key: "agentic-rag-capstone-design", title: "Agentic RAG capstone: design the assistant and its targets", hours: 5, goal: "Write a design that fixes the corpus, caller scopes, model-only baseline, schemas, allowed tools, budgets and evaluation targets.", subtopics: ["Define 10–20 versioned documents in two scopes", "Diagram ingestion and querying separately", "Specify schemas, tools and budgets", "Write a 20-case fixture plan and targets"], links: [L("Google Cloud: choose agentic AI architecture components", GCA), L("pgvector", PGV)] },
        { key: "agentic-rag-capstone-build", title: "Agentic RAG capstone: build fixed RAG and the bounded agent", hours: 12, goal: "Implement fixed RAG and bounded agentic RAG behind an authenticated endpoint with verified citations, typed mock tools and a local fixture mode.", subtopics: ["Build ingestion and hybrid retrieval", "Add citation validation and abstention", "Implement the bounded agent with mock tools", "Serve an authenticated FastAPI endpoint", "Run everything in local fixture mode"], links: [L("FastAPI tutorial", `${FA}/tutorial/`), L("pgvector", PGV), L("Docker Compose", "https://docs.docker.com/compose/")] },
        { key: "agentic-rag-capstone-verify", title: "Agentic RAG capstone: compare versions and document results", hours: 6, goal: "Compare all three versions on the fixture suite with zero cross-scope disclosures and document evidence, limitations, cost and rollback.", subtopics: ["Run the 20-case suite on all three versions", "Show missing-source and denied-document behaviour", "Report recall, support, tools, latency and cost", "Publish a redacted trace and rollback checklist"], links: [L("OpenAI: evaluation best practices", `${OAI}/evaluation-best-practices`), L("pytest docs", "https://docs.pytest.org/en/stable/")] },
      ],
    },
  ],
};

export default path;
