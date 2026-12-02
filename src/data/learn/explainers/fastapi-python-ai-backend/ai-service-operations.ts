import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ai-service-operations/deploy-api-worker-stack": {
    summary:
      "The Q&A service is really four processes: the FastAPI API, the ingestion worker, PostgreSQL and a queue such as Redis. Docker Compose runs all four locally from one file, with health checks, secrets injected at runtime and a one-off migration step before the API starts. The same shape then maps to one managed deployment, where the release plan also says how to roll back.",
    analogy:
      "The Compose file is the seating plan for a dinner: who sits where, who must arrive first and who brings which key.",
    visuals: [
      {
        type: "layers",
        title: "The local stack in Docker Compose",
        layers: [
          { label: "api", detail: "FastAPI behind Uvicorn, port 8000, /healthz and /readyz" },
          { label: "worker", detail: "Same image, different command; pulls ingestion jobs" },
          { label: "migrate", detail: "One-off job: alembic upgrade head, then exits" },
          { label: "redis", detail: "Queue and quota counters" },
          { label: "db", detail: "PostgreSQL with pgvector, data in a named volume" },
        ],
      },
      {
        type: "flow",
        title: "A safe release",
        steps: [
          { label: "Build image", detail: "Tagged with the git commit, not latest" },
          { label: "Run migrations", detail: "Backward-compatible change only" },
          { label: "Start new version", detail: "Readiness must pass before traffic" },
          { label: "Watch", detail: "Error rate and latency for 15 minutes" },
          { label: "Keep or roll back", detail: "Redeploy the previous tag if needed" },
        ],
      },
    ],
    keyPoints: [
      "Build one image for the API and worker and choose the role with the start command.",
      "Secrets come from the environment or mounted files at runtime; they are never baked into the image.",
      "Liveness asks whether the process is alive; readiness asks whether it can serve requests right now.",
      "Run migrations as a separate step before the new code, and keep them compatible with the old code.",
      "Rollback means redeploying the previous image tag, which only works if the schema still suits it.",
    ],
    terms: [
      { term: "Docker Compose", meaning: "A tool that runs several containers from one YAML file." },
      { term: "Liveness probe", meaning: "A check that restarts a container whose process is stuck or dead." },
      { term: "Readiness probe", meaning: "A check that keeps traffic away until dependencies such as the database answer." },
      { term: "Expand and contract", meaning: "Change a schema in two releases: add new things first, remove old ones later." },
      { term: "Image tag", meaning: "A label for one built image, such as the git commit hash." },
      { term: "Named volume", meaning: "Docker-managed storage that keeps data when a container is replaced." },
    ],
    example: {
      lang: "yaml",
      code: "services:\n  db:\n    image: pgvector/pgvector:pg16\n    environment: { POSTGRES_PASSWORD_FILE: /run/secrets/db_password }\n    secrets: [db_password]\n    healthcheck: { test: [\"CMD-SHELL\", \"pg_isready -U postgres\"], interval: 5s }\n  migrate:\n    build: .\n    command: alembic upgrade head\n    depends_on: { db: { condition: service_healthy } }\n  api:\n    build: .\n    depends_on: { migrate: { condition: service_completed_successfully } }\nsecrets:\n  db_password: { file: ./secrets/db_password.txt }",
      caption: "Excerpt: the API waits for migrations, which wait for a healthy database.",
    },
    pitfalls: [
      "Using the same endpoint for liveness and readiness, so a database blip restarts every API container.",
      "Running alembic upgrade head inside every API replica at startup, so replicas race each other.",
      "Dropping a column in the same release that stops using it, which makes rollback impossible.",
    ],
    check: [
      { q: "Why should a liveness check not call the database?", a: "If the database is down, restarting healthy API containers does not help and can make the outage worse." },
      { q: "What makes a rollback safe after a migration?", a: "The migration only added things, so the previous image still works with the new schema." },
    ],
  },

  "ai-service-operations/observe-ai-request-path": {
    summary:
      "One question to the Q&A service touches the browser, the API, sometimes a queued job and worker, the retrieval query and a model call. Tracing gives every step the same trace ID so you can see the whole path, how long each part took and where it failed. Structured logs without secrets and a few key metrics, such as token usage, queue lag, error rate and latency percentiles, complete the picture.",
    analogy:
      "A trace is a parcel tracking number: every depot scans it, so you can see where the parcel waited and where it got lost.",
    visuals: [
      {
        type: "sequence",
        title: "One chat request, one trace ID",
        actors: ["Browser", "API", "Postgres", "Model"],
        messages: [
          { from: 0, to: 1, label: "POST /chat with traceparent header" },
          { from: 1, to: 2, label: "Span: tenant-filtered vector search" },
          { from: 2, to: 1, label: "Top 5 chunks, 38 ms" },
          { from: 1, to: 3, label: "Span: model call, same trace ID" },
          { from: 3, to: 1, label: "Tokens streamed, usage counted" },
          { from: 1, to: 0, label: "Stream ends; X-Request-ID returned" },
        ],
      },
    ],
    keyPoints: [
      "Traces show one request's path; metrics show trends across all requests; logs give detail at one moment.",
      "Copy the trace context into every job message so worker spans join the request that created them.",
      "Log IDs, counts and durations, not prompts, document text, tokens or passwords.",
      "Record input and output tokens per request with tenant and model, because tokens are your main cost.",
      "Watch p95 and p99 latency, error rate and queue lag; averages hide the slow requests users notice.",
    ],
    terms: [
      { term: "Trace", meaning: "The full tree of work done for one request, made of spans." },
      { term: "Span", meaning: "One timed operation in a trace, such as a SQL query or a model call." },
      { term: "traceparent", meaning: "The W3C Trace Context header that carries the trace ID between services." },
      { term: "Structured log", meaning: "A log line written as key-value fields, usually JSON, so tools can filter it." },
      { term: "Queue lag", meaning: "How long the oldest waiting job has been in the queue." },
      { term: "p95 latency", meaning: "The time under which 95 percent of requests finish." },
    ],
    example: {
      lang: "python",
      code: "from fastapi import FastAPI\nfrom opentelemetry import trace\nfrom opentelemetry.instrumentation.fastapi import FastAPIInstrumentor\n\napp = FastAPI()\nFastAPIInstrumentor.instrument_app(app)\ntracer = trace.get_tracer(\"qa.chat\")\n\nasync def answer(question: str, tenant_id: str):\n    with tracer.start_as_current_span(\"retrieve\") as span:\n        span.set_attribute(\"app.tenant_id\", tenant_id)\n        chunks = await search(tenant_id, question, k=5)\n        span.set_attribute(\"app.chunks_found\", len(chunks))\n    return chunks",
      caption: "Automatic spans for each route plus one manual span for retrieval.",
    },
    pitfalls: [
      "Logging the full prompt or retrieved text, which copies customer data into a system with different access rules and retention.",
      "Starting a new trace in the worker instead of continuing the one from the API, which breaks the story in two.",
      "Putting user IDs or free text into metric labels, which creates millions of time series.",
    ],
    check: [
      { q: "How does a worker span join the trace of the upload request?", a: "The API injects the trace context into the job message and the worker extracts it before starting its span." },
      { q: "Why record tokens per tenant and model?", a: "Tokens drive cost and quota, so you need them per tenant for budgets and per model to compare prices." },
    ],
  },

  "ai-service-operations/scaling-ai-backend": {
    summary:
      "API processes, worker concurrency, database pool sizes and model rate limits are linked: raising one without the others just moves the queue somewhere else. Sizing them together, enforcing token budgets per tenant and load-testing against a local fake model shows where the real limit is. Gradual rollouts and a written runbook keep changes and incidents under control.",
    analogy:
      "Scaling one part alone is like adding checkout lanes when the bottleneck is the car park exit.",
    visuals: [
      {
        type: "flow",
        title: "Where a chat request can queue",
        steps: [
          { label: "API processes", detail: "Uvicorn workers x concurrent requests each" },
          { label: "DB pool", detail: "pool_size + max_overflow per process" },
          { label: "Model semaphore", detail: "Max in-flight provider calls per process" },
          { label: "Provider limits", detail: "Requests and tokens per minute" },
          { label: "Tenant budget", detail: "Daily token cap checked before the call" },
        ],
      },
    ],
    keyPoints: [
      "Total database connections = processes x (pool_size + max_overflow); keep it under PostgreSQL's max_connections with headroom.",
      "Little's law: requests in flight = arrival rate x time per request, so slow model calls need many concurrent slots.",
      "Cap in-flight model calls with a semaphore and check a per-tenant token budget before every call.",
      "Load-test with a fake model that has realistic delays, so you find your own limits without paying a provider.",
      "Roll out changes to a small share of traffic first, and keep a runbook with the checks and the rollback.",
    ],
    terms: [
      { term: "Concurrency", meaning: "How many requests are being handled at the same moment." },
      { term: "Connection pool", meaning: "A reusable set of open database connections shared by requests in one process." },
      { term: "Token budget", meaning: "A limit on how many model tokens a tenant may use in a period." },
      { term: "Load test", meaning: "A test that sends many simulated users to measure throughput and latency." },
      { term: "Canary release", meaning: "Sending a small share of traffic to a new version before all of it." },
      { term: "Runbook", meaning: "Step-by-step instructions for spotting, handling and recovering from an incident." },
    ],
    example: {
      lang: "python",
      code: "import asyncio\nfrom sqlalchemy.ext.asyncio import create_async_engine\n\n# 4 processes x (5 + 5) = 40 connections, under max_connections=100\nengine = create_async_engine(DB_URL, pool_size=5, max_overflow=5, pool_timeout=5)\n\nMODEL_SLOTS = asyncio.Semaphore(16)  # per process\n\nasync def call_model(provider, prompt: str, tenant_id: str):\n    await budgets.reserve(tenant_id, estimate_tokens(prompt))  # raises if over budget\n    async with MODEL_SLOTS:\n        return await provider.complete(prompt)",
      caption: "Pool, model concurrency and the tenant budget set in one place.",
    },
    pitfalls: [
      "Doubling API processes without lowering the per-process pool, then hitting too many clients errors in PostgreSQL.",
      "Load-testing against the real provider, which costs money and measures their limits instead of yours.",
      "Holding a database connection open while waiting for a 20-second model call.",
    ],
    check: [
      { q: "You run 6 API processes with pool_size 10 and max_overflow 10. How many connections can they open?", a: "Up to 120, which already exceeds PostgreSQL's default max_connections of 100." },
      { q: "Why check the tenant's token budget before the model call?", a: "So one tenant cannot run up cost or starve others; checking afterwards is too late to stop the spend." },
    ],
  },
};

export default explainers;
