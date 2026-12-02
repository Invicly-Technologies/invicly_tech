import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const FA = "https://fastapi.tiangolo.com";

const path: LearningPath = {
  slug: "fastapi-python-ai-backend",
  title: "FastAPI with Python for AI Backends",
  tagline: "From one FastAPI endpoint to a production AI service.",
  description:
    "Build a document question-and-answer service step by step: a typed async API, tenant-scoped data in PostgreSQL, a model gateway, durable ingestion, retrieval with citations, streamed answers, tests, deployment and operations. Modules 1–2 are beginner FastAPI, modules 3–6 are intermediate backend work, and modules 7–10 cover advanced testing, operations and security. You should already know Python functions, type hints and imports, basic Git, and basic HTTP and SQL; Python from Zero and SQL & PostgreSQL cover those. Everything runs locally with a fake model, so no paid API key is needed.",
  level: "Intermediate → Advanced",
  category: "Backend",
  icon: "server",
  outcomes: [
    "Build a typed async FastAPI service with stable request, response and error contracts",
    "Persist tenant-scoped data in PostgreSQL with migrations, auth and Redis quotas",
    "Wire model calls, ingestion jobs and pgvector retrieval with citations behind one gateway",
    "Stream answers to a browser over SSE and handle cancellation and slow clients",
    "Test, deploy, observe and secure the service, and recover from failures on purpose",
  ],
  tools: ["Python", "FastAPI", "Pydantic", "Uvicorn", "HTTPX", "PostgreSQL", "SQLAlchemy", "Alembic", "pgvector", "Redis", "pytest", "Docker", "OpenTelemetry"],
  modules: [
    {
      key: "fastapi-foundations",
      title: "HTTP, Python and ASGI",
      summary: "Beginner. How a request reaches your code, your first FastAPI service, and when async helps or hurts. Prerequisites: Python basics and HTTP basics.",
      links: [L("Invicly: Python from Zero", "/learn/paths/python-from-zero/"), L("FastAPI tutorial", `${FA}/tutorial/`)],
      topics: [
        { key: "http-request-lifecycle", title: "Follow an HTTP request through FastAPI", hours: 2, goal: "Trace one request from the client through TLS, proxy, ASGI server, router, dependencies and handler back to a serialised response.", subtopics: ["Read method, path, headers and body", "Place TLS termination and the reverse proxy", "Explain what the ASGI server does", "Follow routing, dependencies and the handler", "See how the response is serialised"], links: [L("FastAPI: first steps", `${FA}/tutorial/first-steps/`), L("ASGI specification", "https://asgi.readthedocs.io/en/latest/")] },
        { key: "fastapi-first-service", title: "Run a typed FastAPI service locally", hours: 2.5, goal: "Create, run and smoke-test a FastAPI service in a virtual environment with pinned packages.", subtopics: ["Create a venv and pin packages", "Write the app entry point", "Run Uvicorn with reload", "Open the OpenAPI docs", "Smoke-test with curl"], links: [L("FastAPI: first steps", `${FA}/tutorial/first-steps/`), L("Run a server manually (Uvicorn)", `${FA}/deployment/manually/`)] },
        { key: "async-event-loop", title: "Async Python and blocking work in FastAPI", hours: 3, goal: "Choose between async routes, sync routes, thread pools and workers for a given kind of work.", subtopics: ["Await network I/O in async routes", "Know when FastAPI uses a thread pool", "Spot blocking calls in async code", "Move CPU-bound work to workers", "Apply backpressure with limits"], links: [L("FastAPI: concurrency and async", `${FA}/async/`), L("Python asyncio", "https://docs.python.org/3/library/asyncio.html")] },
      ],
    },
    {
      key: "api-design",
      title: "Contracts and application wiring",
      summary: "Beginner. Pydantic models, dependency injection, lifespan and error contracts that clients can rely on.",
      links: [L("Pydantic docs", "https://pydantic.dev/docs/validation/latest/get-started/")],
      topics: [
        { key: "fastapi-schema-contracts", title: "Pydantic request and response models in FastAPI", hours: 3, goal: "Define validated request and response models with filtering and pagination that keep the API stable.", subtopics: ["Use path, query and body parameters", "Validate fields with constraints", "Filter output with response models", "Paginate list endpoints", "Keep response schemas stable"], links: [L("FastAPI: request body", `${FA}/tutorial/body/`), L("FastAPI: response model", `${FA}/tutorial/response-model/`)] },
        { key: "fastapi-dependencies", title: "Routers, dependencies, settings and lifespan", hours: 3, goal: "Wire settings, a shared HTTP client and a database pool through dependencies and the lifespan handler.", subtopics: ["Split routes with APIRouter", "Inject services with Depends", "Load settings from the environment", "Open shared clients at startup", "Close them cleanly on shutdown"], links: [L("FastAPI: dependencies", `${FA}/tutorial/dependencies/`), L("FastAPI: lifespan events", `${FA}/advanced/events/`), L("FastAPI: settings", `${FA}/advanced/settings/`)] },
        { key: "fastapi-errors", title: "HTTP error contracts clients can use", hours: 2.5, goal: "Return consistent, safe error responses with request IDs and stable operation IDs.", subtopics: ["Pick the right status codes", "Shape validation error responses", "Map exceptions to safe messages", "Add request IDs to every response", "Keep OpenAPI operation IDs stable"], links: [L("FastAPI: handling errors", `${FA}/tutorial/handling-errors/`), L("RFC 9457 problem details", "https://www.rfc-editor.org/rfc/rfc9457")] },
      ],
    },
    {
      key: "api-persistence",
      title: "Application data and access control",
      summary: "Intermediate. PostgreSQL with async sessions and migrations, authentication with tenant isolation, and Redis caching and quotas.",
      links: [L("Invicly: SQL & PostgreSQL", "/learn/paths/sql-postgresql/"), L("SQLAlchemy asyncio", "https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html")],
      topics: [
        { key: "postgres-async-unit-of-work", title: "Connect FastAPI to PostgreSQL with async sessions", hours: 4, goal: "Model users, documents, conversations and jobs in PostgreSQL with async sessions, transactions and Alembic migrations.", subtopics: ["Model the core tables", "Use one async session per request", "Commit or roll back as a unit", "Bound the connection pool", "Add indexes and Alembic migrations"], links: [L("SQLAlchemy asyncio", "https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html"), L("Alembic tutorial", "https://alembic.sqlalchemy.org/en/latest/tutorial.html")] },
        { key: "fastapi-auth-tenant-isolation", title: "Authenticate requests and isolate tenants", hours: 4, goal: "Validate tokens from an identity provider and enforce tenant ownership on every query.", subtopics: ["Validate issuer, audience and expiry", "Get the user and tenant from the token", "Enforce ownership on the server", "Separate CORS from cookies and CSRF", "Test cross-tenant access is denied"], links: [L("FastAPI: security", `${FA}/tutorial/security/`), L("OWASP API Security Top 10", "https://api-security.owasp.org/")] },
        { key: "redis-cache-quotas", title: "Redis caching and per-user usage limits", hours: 3, goal: "Cache results safely and enforce per-user quotas in Redis, with a clear plan for Redis outages.", subtopics: ["Set TTLs on cached results", "Build cache keys with tenant and versions", "Count usage with atomic increments", "Return 429 when a quota is spent", "Decide fail-open or fail-closed"], links: [L("Redis docs", "https://redis.io/docs/latest/"), L("redis-py asyncio", "https://redis.readthedocs.io/en/stable/examples/asyncio_examples.html")] },
      ],
    },
    {
      key: "model-gateway",
      title: "Inference and AI request orchestration",
      summary: "Intermediate. One interface for model calls, resilience against provider failures, and validated structured output and tool use.",
      links: [L("Invicly: AI Engineering with Python", "/learn/paths/ai-engineering-python/"), L("HTTPX async client", "https://www.python-httpx.org/async/")],
      topics: [
        { key: "model-provider-adapter", title: "One application interface for model calls", hours: 3, goal: "Put every model call behind one adapter with a fake provider for local work and clear boundaries for inputs, outputs and credentials.", subtopics: ["Define the adapter interface", "Build a deterministic fake provider", "Compare a remote SDK and a local model", "Keep credentials out of call sites", "Record model and prompt versions"], links: [L("Python typing.Protocol", "https://docs.python.org/3/library/typing.html#typing.Protocol"), L("HTTPX async client", "https://www.python-httpx.org/async/")] },
        { key: "resilient-inference", title: "Deadlines, retries and fallbacks for model calls", hours: 3, goal: "Handle slow and failing model providers with deadlines, bounded retries with jitter and honest fallbacks.", subtopics: ["Set a deadline per request", "Classify 429, 4xx and 5xx errors", "Retry with backoff and jitter", "Decide when to fall back", "Track usage and latency"], links: [L("HTTPX timeouts", "https://www.python-httpx.org/advanced/timeouts/"), L("asyncio.timeout", "https://docs.python.org/3/library/asyncio-task.html#timeouts")] },
        { key: "validated-model-output", title: "Validate structured model output and tool requests", hours: 3.5, goal: "Parse model output into schemas, handle invalid output and refusals, and run only allowlisted tools in a bounded loop.", subtopics: ["Use discriminated Pydantic unions", "Handle invalid output and refusals", "Allowlist read-only tools", "Check permissions on the server", "Bound the tool-call loop"], links: [L("Pydantic: unions", "https://pydantic.dev/docs/validation/latest/concepts/unions/"), L("OWASP Top 10 for LLM applications", "https://genai.owasp.org/llm-top-10/")] },
      ],
    },
    {
      key: "document-ingestion",
      title: "Ingest, index and retrieve",
      summary: "Intermediate. Accept uploads, run a durable ingestion worker, and retrieve tenant-filtered chunks with citations from pgvector.",
      links: [L("pgvector", "https://github.com/pgvector/pgvector")],
      topics: [
        { key: "upload-document-contract", title: "Accept a document and start an ingestion job", hours: 3, goal: "Accept validated uploads into object storage and return a job that clients can poll.", subtopics: ["Validate file size and type", "Store the file in object storage", "Create document and job IDs", "Return 202 Accepted", "Paginate job status"], links: [L("FastAPI: request files", `${FA}/tutorial/request-files/`), L("HTTP 202 Accepted", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/202")] },
        { key: "durable-ingestion-worker", title: "Run a durable ingestion pipeline", hours: 4, goal: "Process ingestion jobs in a worker that survives crashes, retries safely and parks poison messages.", subtopics: ["Split API and worker duties", "Model job states", "Make retries idempotent", "Add a dead-letter path", "Recover between DB and queue writes"], links: [L("PostgreSQL SKIP LOCKED", "https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE"), L("Transactional outbox pattern", "https://microservices.io/patterns/data/transactional-outbox.html")] },
        { key: "retrieval-with-citations", title: "Tenant-filtered retrieval with citations in pgvector", hours: 4.5, goal: "Chunk, embed and query documents per tenant and return answers with sources or an honest low-confidence reply.", subtopics: ["Extract and chunk text", "Store embeddings with versions", "Filter by tenant before top-k", "Return provenance for citations", "Handle low confidence and deletion"], links: [L("pgvector", "https://github.com/pgvector/pgvector"), L("PostgreSQL indexes", "https://www.postgresql.org/docs/current/indexes.html")] },
      ],
    },
    {
      key: "client-integration",
      title: "Connect web clients and live responses",
      summary: "Intermediate. Connect a Next.js client, stream answers over server-sent events, and handle disconnects and slow streams.",
      links: [L("Invicly: Frontend with React & Next.js", "/learn/paths/frontend-react-nextjs/"), L("MDN: server-sent events", "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events")],
      topics: [
        { key: "nextjs-fastapi-contract", title: "Connect React or Next.js to FastAPI", hours: 3, goal: "Call FastAPI from a Next.js client with the right CORS or proxy setup, typed requests and clear UI states.", subtopics: ["Choose CORS or a same-origin proxy", "Configure the API base URL", "Type requests from OpenAPI", "Send authentication safely", "Show upload and polling states"], links: [L("FastAPI: CORS", `${FA}/tutorial/cors/`), L("Next.js rewrites", "https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites")] },
        { key: "streaming-fastapi-sse", title: "Stream AI responses from FastAPI to a browser", hours: 3.5, goal: "Stream delta, citation, completion and error events from FastAPI to a browser over SSE with fetch.", subtopics: ["Frame events in SSE format", "Return a StreamingResponse", "Read the stream with fetch", "Send delta, citation and done events", "Know when WebSockets fit better"], links: [L("FastAPI: custom responses", `${FA}/advanced/custom-response/`), L("HTML spec: server-sent events", "https://html.spec.whatwg.org/multipage/server-sent-events.html")] },
        { key: "streaming-cancellation", title: "Handle disconnects and slow streams", hours: 3, goal: "Keep streams responsive through proxies and stop upstream work when the client goes away.", subtopics: ["Disable proxy buffering", "Measure time to first token", "Send heartbeats", "Propagate cancellation upstream", "Report errors after headers are sent"], links: [L("FastAPI: using the Request directly", `${FA}/advanced/using-request-directly/`), L("NGINX proxy_buffering", "https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffering")] },
      ],
    },
    {
      key: "backend-verification",
      title: "Test correctness and AI quality",
      summary: "Advanced. Route and dependency tests, retrieval and answer evaluation, and failure drills with local stubs.",
      links: [L("FastAPI: testing", `${FA}/tutorial/testing/`), L("pytest", "https://docs.pytest.org/en/stable/")],
      topics: [
        { key: "fastapi-dependency-override-tests", title: "Test FastAPI routes with dependency overrides", hours: 4, goal: "Test routes, tenant boundaries, lifespan and database integration with pytest, fakes and dependency overrides.", subtopics: ["Use TestClient or async HTTPX", "Override dependencies with fakes", "Test invalid input and tenant boundaries", "Run lifespan in tests", "Use a real database in integration tests"], links: [L("FastAPI: testing", `${FA}/tutorial/testing/`), L("FastAPI: testing dependencies", `${FA}/advanced/testing-dependencies/`), L("FastAPI: testing lifespan", `${FA}/advanced/testing-events/`)] },
        { key: "ragsvc-evaluation", title: "Evaluate retrieval and answer quality", hours: 3.5, goal: "Measure retrieval recall, citation accuracy, answer quality, latency and cost on a seeded fixture set.", subtopics: ["Build a seeded question set", "Measure retrieval recall@k", "Check citation accuracy", "Grade answer quality", "Track latency and cost per run"], links: [L("pytest parametrize", "https://docs.pytest.org/en/stable/how-to/parametrize.html")] },
        { key: "backend-failure-drills", title: "Failure drills for an AI backend", hours: 3, goal: "Simulate timeouts, invalid output, worker restarts and disconnects and prove the system degrades cleanly.", subtopics: ["Stub a slow provider", "Return invalid model output", "Kill and restart the worker", "Disconnect the browser mid-stream", "Check errors, jobs and traces"], links: [L("pytest monkeypatch", "https://docs.pytest.org/en/stable/how-to/monkeypatch.html")] },
      ],
    },
    {
      key: "ai-service-operations",
      title: "Ship and observe the backend",
      summary: "Advanced. Run the full stack in containers, trace requests end to end, and size and scale the service.",
      links: [L("Invicly: Full DevOps with Python", "/learn/paths/devops-with-python/"), L("OpenTelemetry Python", "https://opentelemetry.io/docs/languages/python/")],
      topics: [
        { key: "deploy-api-worker-stack", title: "Deploy the API, worker and database stack", hours: 4, goal: "Run the API, worker, Postgres and queue with Docker Compose and map it to one managed deployment with health checks and rollback.", subtopics: ["Write the Compose file", "Inject secrets at runtime", "Add liveness and readiness probes", "Run migrations before release", "Plan the rollback"], links: [L("FastAPI in containers", `${FA}/deployment/docker/`), L("Docker Compose", "https://docs.docker.com/compose/")] },
        { key: "observe-ai-request-path", title: "Trace an AI request end to end", hours: 3.5, goal: "Correlate browser, API, worker, retrieval and model activity with traces, privacy-aware logs and key metrics.", subtopics: ["Propagate trace and job IDs", "Write structured logs without secrets", "Record token usage", "Watch queue lag and error rate", "Read latency percentiles"], links: [L("OpenTelemetry Python", "https://opentelemetry.io/docs/languages/python/"), L("OpenTelemetry FastAPI instrumentation", "https://opentelemetry-python-contrib.readthedocs.io/en/latest/instrumentation/fastapi/fastapi.html")] },
        { key: "scaling-ai-backend", title: "Size and scale an AI backend", hours: 3.5, goal: "Size API and worker concurrency, pools and token budgets together, load-test them and write the runbook.", subtopics: ["Match pools to concurrency", "Budget tokens and cost per tenant", "Load-test a local fixture", "Roll out changes gradually", "Write an incident runbook"], links: [L("FastAPI: server workers", `${FA}/deployment/server-workers/`), L("Locust", "https://docs.locust.io/en/stable/")] },
      ],
    },
    {
      key: "backend-security",
      title: "Secure a multi-tenant AI API",
      summary: "Advanced. Treat retrieved text and model output as untrusted data, and manage secrets, retention and deletion everywhere data lives.",
      links: [L("Invicly: Cyber Security Fundamentals", "/learn/paths/cyber-security-fundamentals/"), L("OWASP Top 10 for LLM applications", "https://genai.owasp.org/llm-top-10/")],
      topics: [
        { key: "untrusted-context-boundaries", title: "Treat retrieved text and model output as untrusted", hours: 3.5, goal: "Defend against prompt injection and data leaks with tenant filters, minimisation, validated tools and human review.", subtopics: ["Filter context by tenant", "Minimise data sent to models", "Keep secrets out of logs", "Validate tool arguments", "Require review for writes"], links: [L("OWASP Top 10 for LLM applications", "https://genai.owasp.org/llm-top-10/"), L("OWASP API Security Top 10", "https://api-security.owasp.org/")] },
        { key: "secret-and-data-lifecycle", title: "Secrets, retention and deletion across the stack", hours: 3, goal: "Rotate secrets and delete a tenant's data from the API, storage, vector index, logs and providers with an audit trail.", subtopics: ["Rotate secrets without downtime", "Set retention per data store", "Delete across index, storage and logs", "Check third-party inference retention", "Record an audit trail"], links: [L("OWASP Secrets Management Cheat Sheet", "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html")] },
      ],
    },
    {
      key: "fastapi-backend-capstone",
      title: "Capstone: document Q&A service",
      summary: "Advanced. Design, build and release a multi-tenant document Q&A service with a deterministic fake model.",
      links: [L("FastAPI: bigger applications", `${FA}/tutorial/bigger-applications/`)],
      topics: [
        { key: "ai-api-capstone-design", title: "Capstone: design the document Q&A service", hours: 4, goal: "Write the architecture, API and event contracts, data model, failure paths and evaluation fixtures.", subtopics: ["Draw the request and ingestion diagrams", "Specify the HTTP and event contract", "Design the data model", "List supported failure paths", "Prepare fixtures for two tenants"] },
        { key: "ai-api-capstone-implementation", title: "Capstone: build the document Q&A service", hours: 12, goal: "Build upload, ingestion, polling, tenant-aware retrieval, streamed chat with citations and a minimal UI on a fake model.", subtopics: ["Build upload and ingestion", "Add polling and job status", "Implement tenant-aware retrieval", "Stream chat with citations", "Add a minimal UI and the fake model"] },
        { key: "ai-api-capstone-release", title: "Capstone: verify, release and hand over", hours: 5, goal: "Run tests and evals, demonstrate a failure and recovery, and deploy or document deployment with a teardown plan.", subtopics: ["Run tests and the eval set", "Demonstrate a failure and recovery", "Capture a redacted trace", "Write the migration and rollback checklist", "Deploy or document with teardown"] },
      ],
    },
  ],
};

export default path;
