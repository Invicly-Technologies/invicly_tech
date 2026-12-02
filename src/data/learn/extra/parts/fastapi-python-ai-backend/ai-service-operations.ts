import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ai-service-operations/deploy-api-worker-stack": {
    plain: [
      "Until now you probably ran the API with one command and the database somewhere else. A real deployment has several pieces that must start in the right order: the database, the queue, a step that updates the database tables, the API and the worker. Docker Compose lets you describe all of them in one file and start them with docker compose up.",
      "The API and worker can share one container image. The code is the same; only the start command differs. The API runs Uvicorn and answers HTTP requests. The worker runs a loop that takes ingestion jobs from the queue. Sharing an image means both always run the same version of your code.",
      "Passwords and API keys must not be written into the image or the Compose file. They are handed to the container when it starts, as environment variables or as files mounted into the container. Locally they come from a file that git ignores; in the cloud they come from a secret store.",
      "Each release should be easy to undo. Tag every image with the git commit, update the database in a way the old code still understands, and keep the previous tag ready. If the new version misbehaves, you redeploy the old tag and you are back in minutes.",
    ],
    deepDive: [
      {
        heading: "Writing the Compose file",
        body: "Prerequisites: Docker Engine or Docker Desktop with the Compose plugin, and the project's Dockerfile. Define five services. db uses an image with pgvector, such as pgvector/pgvector:pg16, keeps its data in a named volume and has a healthcheck running pg_isready. redis uses the official image with its own healthcheck, redis-cli ping. migrate builds your image and runs alembic upgrade head once. api builds the same image and runs fastapi run or uvicorn on port 8000. worker builds the same image and runs your worker module.\n\nUse depends_on with conditions to set the order: migrate waits for db to be service_healthy, and api and worker wait for migrate to be service_completed_successfully. Expected evidence after docker compose up -d: docker compose ps shows db and redis as healthy, migrate as exited with code 0, and api and worker as running. Cleanup: docker compose down keeps data; docker compose down -v also deletes the volumes.",
        bullets: ["One image, two commands: api and worker", "Named volume for PostgreSQL data", "depends_on conditions instead of sleep loops", "Publish only the API port to the host"],
      },
      {
        heading: "Injecting secrets at runtime",
        body: "Twelve-factor style apps read configuration from the environment, and pydantic-settings makes that typed: a Settings class with DATABASE_URL, REDIS_URL and MODEL_API_KEY fields. Locally, put values in a .env file listed in .gitignore and reference it with env_file in Compose. For anything that should not show up in docker inspect output, use Compose secrets: a top-level secrets entry pointing to a file, and a service-level secrets list. Each secret appears inside the container as a file under /run/secrets/. The official postgres image reads POSTGRES_PASSWORD_FILE for exactly this reason, and pydantic-settings can read a secrets directory too.\n\nIn a managed platform, the same settings come from its secret store, such as Azure Key Vault, AWS Secrets Manager or Google Secret Manager, referenced by the service definition. The code does not change: it still reads environment variables or files. Never copy a .env file into the image with COPY.",
        visual: {
          type: "compare",
          title: "Where configuration comes from",
          columns: [
            { title: "Local Compose", points: [".env file ignored by git", "Compose secrets as files in /run/secrets", "Placeholder values only", "Recreated with docker compose up"] },
            { title: "Managed platform", points: ["Platform secret store", "Referenced by the service definition", "Rotated without rebuilding the image", "Access controlled per service identity"] },
          ],
        },
      },
      {
        heading: "Liveness and readiness probes",
        body: "Give the API two endpoints. GET /healthz returns 200 as long as the process can answer; it checks nothing else. A platform uses it as a liveness probe and restarts the container if it stops answering. GET /readyz checks the things a request needs, such as a quick SELECT 1 on the database pool and a Redis PING, each with a short timeout, and returns 503 if one fails. A platform uses it as a readiness probe and stops sending traffic until it passes.\n\nKeeping them separate matters. If liveness checked the database, a short database outage would restart every API container, which fixes nothing and adds a burst of reconnects when the database comes back. Workers usually have no HTTP port; a common pattern is a heartbeat timestamp the worker updates every few seconds, checked by a small command or by queue lag alerts.",
      },
      {
        heading: "Migrations before release, and the rollback plan",
        body: "Run migrations once per release as their own step, before new code starts: the migrate service locally, or a one-off job or release command on a managed platform. Never let every API replica run them at startup, because replicas will race.\n\nUse expand and contract. Release 1 adds a new nullable column and code that writes both old and new. A backfill fills old rows. Release 2 switches reads to the new column. Release 3 drops the old one. At every step, the previous image still works with the current schema, so rollback is just redeploying the previous tag. Write the rollback plan before you release: the previous tag, the command to redeploy it, the signal that triggers it (for example error rate above 2 percent for 5 minutes) and who decides. Alembic downgrade exists, but avoid relying on it in production when data has already been written in the new shape.",
        bullets: ["Migrations are a separate one-off step", "Every migration must suit the old and new code", "Rollback = redeploy previous image tag", "Write the trigger and the command before release"],
        visual: {
          type: "flow",
          title: "Renaming a column with expand and contract",
          steps: [
            { label: "Expand", detail: "Add new column, write to both" },
            { label: "Backfill", detail: "Copy old values in batches" },
            { label: "Switch reads", detail: "Code reads the new column" },
            { label: "Contract", detail: "Later release drops the old column" },
          ],
        },
      },
      {
        heading: "Mapping the stack to one managed deployment",
        body: "Each Compose service maps to a managed building block. The API becomes a container service with HTTPS ingress and autoscaling, such as Azure Container Apps, Google Cloud Run or AWS App Runner or ECS. The worker becomes a second service from the same image with no public ingress, scaled by queue length where the platform supports it. PostgreSQL becomes a managed database with pgvector enabled, such as Azure Database for PostgreSQL flexible server, Cloud SQL or Amazon RDS. Redis becomes a managed cache, such as Azure Managed Redis or Memorystore. The migrate service becomes a one-off job run by the release pipeline.\n\nThese services cost money. A free trial or credits often cover a short test, but you can complete this topic design-only: write the mapping table, the secret names and the probe paths, and keep running everything locally with Compose.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Compose services and their managed equivalents",
        root: "Q&A service",
        children: [
          { label: "api", children: ["Container service with HTTPS ingress", "Readiness on /readyz"] },
          { label: "worker", children: ["Container service, no ingress", "Scale on queue length"] },
          { label: "migrate", children: ["One-off job in the release pipeline"] },
          { label: "db", children: ["Managed PostgreSQL with pgvector", "Automated backups"] },
          { label: "redis", children: ["Managed Redis", "Private network only"] },
        ],
      },
    ],
    examples: [
      {
        title: "Readiness and liveness endpoints",
        explanation: "Step 1: add /healthz that simply returns status ok and checks nothing. Step 2: add /readyz, shown below, that runs SELECT 1 and a Redis PING within a two-second overall timeout. Step 3: return 503 with the type of the error that failed the check. Drill: run docker compose stop db and call /readyz; expect 503 with db failing, while /healthz still returns 200. Then docker compose start db and watch /readyz return to 200. Cleanup: nothing to remove.",
        code: {
          lang: "python",
          code: "import asyncio\nfrom fastapi import Request\nfrom fastapi.responses import JSONResponse\nfrom sqlalchemy import text\n@app.get(\"/readyz\")\nasync def readyz(request: Request):\n    st = request.app.state  # engine and redis are set in the lifespan\n    try:\n        async with asyncio.timeout(2):\n            async with st.engine.connect() as c:\n                await c.execute(text(\"SELECT 1\"))\n            await st.redis.ping()\n    except Exception as exc:\n        return JSONResponse({\"status\": \"unavailable\", \"error\": type(exc).__name__}, status_code=503)\n    return {\"status\": \"ready\"}",
        },
      },
      {
        title: "A release and a rollback, step by step",
        explanation: "Prerequisites: the stack runs locally and images are tagged with the commit. Step 1: build qa-api:abc123 and run docker compose run --rm migrate; it adds a nullable column only. Step 2: set the image tag to abc123 and run docker compose up -d api worker. Step 3: check /readyz and send a test question. Step 4: a smoke test fails, so set the tag back to the previous one, def456, and run docker compose up -d api worker again. Expected evidence: docker compose ps shows the old tag and the smoke test passes. The added column is harmless to def456, so no database rollback is needed.",
        code: {
          lang: "bash",
          code: "export TAG=abc123\ndocker compose build\ndocker compose run --rm migrate\ndocker compose up -d api worker\ncurl -fsS localhost:8000/readyz\n# rollback\nexport TAG=def456\ndocker compose up -d api worker",
        },
      },
    ],
    cheatSheet: [
      "docker compose up -d starts the stack; docker compose ps shows health and exit codes.",
      "depends_on condition: service_healthy or service_completed_successfully sets start order.",
      "Compose secrets appear as files in the container, under /run/secrets/ with the secret name.",
      "/healthz = process alive; /readyz = dependencies reachable. Never restart on readiness.",
      "Run alembic upgrade head once per release as its own step, not in every replica.",
      "Tag images with the git commit; rollback = redeploy the previous tag.",
      "docker compose down -v deletes volumes and all local data; use it only to reset.",
    ],
    quiz: [
      {
        q: "Where should the model API key come from in a deployed container?",
        options: ["A line in the Dockerfile", "The image, copied from .env at build time", "The environment or a mounted secret file at runtime", "A constant in settings.py"],
        answer: 2,
        why: "Runtime injection keeps secrets out of images and lets you rotate them without rebuilding.",
      },
      {
        q: "The database is down for 30 seconds. What should happen to API containers?",
        options: ["Readiness fails and they get no traffic, but they keep running", "Liveness fails and they are all restarted", "They exit with an error", "Nothing; probes ignore the database"],
        answer: 0,
        why: "Readiness controls traffic; restarting via liveness would not fix the database.",
      },
      {
        q: "Which migration keeps a rollback to the previous image safe?",
        options: ["Renaming a column the old code reads", "Dropping a table the old code uses", "Making a column NOT NULL the old code never fills", "Adding a new nullable column"],
        answer: 3,
        why: "The old code ignores the new column, so it still works after the migration.",
      },
      {
        q: "Why run migrations as a separate one-off step?",
        options: ["Alembic cannot run inside containers", "Several replicas running them at once can race and fail", "Migrations need a GPU", "Compose requires it"],
        answer: 1,
        why: "One controlled run per release avoids concurrent schema changes.",
      },
      {
        q: "What does docker compose down -v do that docker compose down does not?",
        options: ["Removes named volumes, deleting the database data", "Stops containers gracefully", "Removes images", "Rebuilds the services"],
        answer: 0,
        why: "The -v flag removes volumes, which is useful for a reset and dangerous otherwise.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add a healthcheck to a redis service in Compose so other services can wait for it with service_healthy.",
        hint: "redis-cli ping prints PONG when the server is ready.",
        solution: "services:\n  redis:\n    image: redis:7\n    healthcheck:\n      test: [\"CMD\", \"redis-cli\", \"ping\"]\n      interval: 5s\n      timeout: 3s\n      retries: 5",
      },
      {
        level: "medium",
        task: "Give the api and worker services one shared build and different commands, and make both wait for the migrate service to finish successfully.",
        hint: "Use the same build: . for both and depends_on with condition service_completed_successfully.",
        solution: "services:\n  api:\n    build: .\n    command: fastapi run app/main.py --port 8000\n    ports: [\"8000:8000\"]\n    env_file: .env\n    depends_on: { migrate: { condition: service_completed_successfully } }\n  worker:\n    build: .\n    command: python -m app.worker\n    env_file: .env\n    depends_on: { migrate: { condition: service_completed_successfully } }",
      },
      {
        level: "hard",
        task: "Write a one-page rollback plan for a release that adds a summary column to documents and starts filling it in the worker.",
        hint: "Cover the migration type, the trigger, the commands, the checks and what you will not roll back.",
        solution: "Change: add documents.summary TEXT NULL (expand only); worker fills it.\nPrevious tag: def456. New tag: abc123.\nTrigger: 5xx above 2% for 5 min, or job failures above 5% for 10 min.\nRollback: set TAG=def456; docker compose up -d api worker (or redeploy def456 on the platform).\nSchema: leave summary in place; def456 ignores it. No alembic downgrade.\nChecks after rollback: /readyz 200, smoke question answered, queue lag falling.\nOwner: on-call engineer decides; note the time and reason in the incident log.\nFollow-up: fix forward in a new tag; drop the column only in a later contract release if abandoned.",
      },
    ],
    faq: [
      { q: "Should the worker run in the same container as the API?", a: "No. Separate containers from the same image let you scale, restart and limit each one on its own, and a crash in one does not take down the other." },
      { q: "Is depends_on enough to make the API wait for the database?", a: "Only with condition: service_healthy and a real healthcheck on the database. Plain depends_on just waits for the container to start, not for PostgreSQL to accept connections." },
      { q: "Do I need Kubernetes for this?", a: "No. A managed container service plus a managed database covers this stack. Kubernetes becomes useful when you run many services and need its extra control." },
      { q: "Can I run this without paying for cloud services?", a: "Yes. Everything runs locally with Docker Compose and a fake model. Treat the managed mapping as a design exercise unless you have a free trial or credits." },
    ],
  },

  "ai-service-operations/observe-ai-request-path": {
    plain: [
      "When a user says the answer was slow, you need to know where the time went. Was it the search? The model? A job stuck in the queue? Observability means collecting enough signals from the running system to answer questions like these without adding new code first.",
      "There are three main signals. A trace follows one request through every service it touches. A metric is a number tracked over time, like requests per second or error rate. A log is a written record of one event. Each answers different questions, and they work best when they share the same IDs.",
      "OpenTelemetry is an open standard and set of libraries for producing traces, metrics and logs. Its FastAPI instrumentation creates a span for every request automatically. You add your own spans for retrieval and model calls, and send everything to a backend such as Jaeger locally or a cloud monitoring service.",
      "Be careful what you record. Prompts and documents may contain personal or customer data, and logs are often kept longer and read by more people than the database. Record IDs, counts, sizes and durations instead of content. Token counts are especially useful because they drive cost.",
    ],
    deepDive: [
      {
        heading: "Propagating trace and job IDs",
        body: "Inside one process, OpenTelemetry keeps the current span in context, so child spans attach automatically. Across a network hop, the context travels in the W3C traceparent header, which instrumented HTTP clients such as HTTPX add for you. A browser can start the trace too if you add OpenTelemetry's web SDK; otherwise the trace starts at the API.\n\nQueues are where traces usually break, because a job message is not an HTTP request. Fix this by hand: when the API enqueues a job, call opentelemetry.propagate.inject on a dictionary and store it in the message as trace_context. The worker calls extract on that dictionary and starts its span with the result as context. Now the upload request and the ingestion hours later share one trace. Also put the job ID and document ID on spans and log lines, and return a request ID in the X-Request-ID response header so support staff can find the trace from a user report.",
        bullets: ["HTTP: traceparent header, added by instrumentation", "Queue: inject into the message, extract in the worker", "Add job_id, document_id and tenant_id as span attributes", "Return a request ID to the client"],
        visual: {
          type: "sequence",
          title: "Carrying the trace across the queue",
          actors: ["API", "Queue", "Worker", "Postgres"],
          messages: [
            { from: 0, to: 1, label: "Enqueue job with trace_context" },
            { from: 1, to: 2, label: "Deliver message" },
            { from: 2, to: 2, label: "extract(trace_context), start span" },
            { from: 2, to: 3, label: "Insert chunks, child span" },
            { from: 2, to: 3, label: "Job status done, span ends" },
          ],
        },
      },
      {
        heading: "Structured logs without secrets",
        body: "Write logs as JSON with fixed field names: timestamp, level, event, request_id, trace_id, span_id, tenant_id, job_id and duration_ms. The OpenTelemetry logging instrumentation can add trace and span IDs to standard Python logging records, which lets your log tool jump from a log line to its trace.\n\nDecide what never goes into logs: authorization headers, cookies, API keys, database URLs with passwords, prompts, model output and document text. Enforce it in code with a logging filter that drops or masks known keys, rather than trusting every developer to remember. Log the shape of data instead: prompt_tokens=812, chunks=5, document_bytes=48213. If you truly need content to debug a case, use a separate, short-retention store with tighter access, and note it in your data retention plan.",
        bullets: ["One event name per log line, such as chat_completed", "IDs and numbers, not content", "A filter that masks secrets by key name", "Same trace_id in logs and traces"],
      },
      {
        heading: "Recording token usage and model metrics",
        body: "Most model APIs return usage with each response: input tokens and output tokens. For streams, usage often arrives in the final event. Record it in three places. As span attributes on the model span; OpenTelemetry's generative AI semantic conventions name these gen_ai.usage.input_tokens and gen_ai.usage.output_tokens, though those conventions are still marked as in development and may change. As metrics, for example a counter of tokens labelled by model and token type. And in your own usage table keyed by tenant, because quotas and invoices need exact per-tenant numbers that metrics are not designed to give.\n\nKeep metric labels low in cardinality: model name, route and status are fine; tenant ID is fine only if you have a handful of tenants; user ID or question text never is. Also record time to first token for streams, since that is what makes a chat feel fast or slow.",
      },
      {
        heading: "Queue lag, error rate and latency percentiles",
        body: "Four metrics catch most problems. Request rate and error rate per route show whether something broke; count 5xx responses and your own error codes such as provider_timeout. Latency as a histogram, read as p50, p95 and p99: p50 is the typical request, p99 is the worst one in a hundred. Queue lag, measured as the age of the oldest waiting job, shows the worker falling behind long before users complain; queue length alone can mislead when jobs vary in size. And saturation: database pool usage, in-flight model calls and worker busy time.\n\nSet alerts on symptoms users feel, such as p95 chat latency above 8 seconds for 10 minutes or queue lag above 5 minutes, not on every internal number. When an alert fires, open an example trace from that period to see which span grew.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Traces, metrics and logs",
        columns: [
          { title: "Traces", points: ["One request end to end", "Where did time go?", "Sampled to control volume", "Span per step"] },
          { title: "Metrics", points: ["Numbers over time", "Is it getting worse?", "Cheap to keep for months", "Drive alerts"] },
          { title: "Logs", points: ["One event in detail", "What exactly happened?", "Structured JSON with IDs", "Never contain secrets or content"] },
        ],
      },
    ],
    examples: [
      {
        title: "Continuing the trace in the worker",
        explanation: "Prerequisites: opentelemetry-api and opentelemetry-sdk installed and a local Jaeger or OTLP collector running. Step 1: the API injects the current context into a dictionary and stores it in the job message. Step 2: the worker extracts it and starts its span as a child. Expected evidence: in the trace viewer, the POST /documents span and the ingest_document span appear in one trace, with chunking and embedding spans under the worker span.",
        code: {
          lang: "python",
          code: "from opentelemetry import trace\nfrom opentelemetry.propagate import inject, extract\ntracer = trace.get_tracer(\"qa.ingest\")\n# API side\ndef build_job(doc_id: str, tenant_id: str) -> dict:\n    carrier: dict[str, str] = {}\n    inject(carrier)\n    return {\"doc_id\": doc_id, \"tenant_id\": tenant_id, \"trace_context\": carrier}\n\n# Worker side\nasync def handle(job: dict):\n    ctx = extract(job[\"trace_context\"])\n    with tracer.start_as_current_span(\"ingest_document\", context=ctx) as span:\n        span.set_attribute(\"app.document_id\", job[\"doc_id\"])\n        await ingest(job)",
        },
      },
      {
        title: "Finding a slow answer from a user report",
        explanation: "A contoso user reports a slow answer and gives the request ID shown in the UI. Step 1: search logs for that request_id and read its trace_id. Step 2: open the trace: total 14.2 seconds. Step 3: the retrieve span took 40 ms and the model span 2.1 seconds, but a span waiting for a database connection took 11.8 seconds. Step 4: the pool metric shows the pool at 100 percent for that period. Conclusion: the pool is too small for current concurrency or a slow query is holding connections, not the model. Next step: the sizing checks in the scaling topic.",
      },
    ],
    cheatSheet: [
      "FastAPIInstrumentor.instrument_app(app) creates a span for every request.",
      "traceparent is the W3C header that carries trace context between services.",
      "For queues: inject(carrier) when enqueuing, extract(carrier) in the worker.",
      "Log IDs, counts and durations; never prompts, output, documents or secrets.",
      "Store tokens per tenant in your own table; metrics are for trends, not invoices.",
      "Queue lag = age of the oldest waiting job; alert on it before queue length.",
      "Read p50, p95 and p99; alert on symptoms users feel.",
      "Keep metric labels low-cardinality: no user IDs or free text.",
    ],
    quiz: [
      {
        q: "Ingestion spans show up as separate traces from the upload request. What is missing?",
        options: ["Trace context injected into the job message and extracted in the worker", "A bigger sampling rate", "A separate tracer per service", "JSON logs"],
        answer: 0,
        why: "Queues do not carry HTTP headers, so the context must travel inside the message.",
      },
      {
        q: "Which field is safe and useful to log for every chat request?",
        options: ["The full prompt", "The Authorization header", "The retrieved document text", "The input and output token counts"],
        answer: 3,
        why: "Counts help with cost and debugging without copying user data into logs.",
      },
      {
        q: "Why is user ID a poor metric label?",
        options: ["Metrics cannot store strings", "It creates a separate time series per user and overloads the metrics system", "It is not allowed by OpenTelemetry", "User IDs change every request"],
        answer: 1,
        why: "High-cardinality labels multiply series and cost; put such IDs on traces and logs instead.",
      },
      {
        q: "Queue length is steady at 20 but users wait longer and longer for ingestion. Which metric shows the problem best?",
        options: ["API request rate", "CPU of the database", "Queue lag, the age of the oldest job", "Number of log lines"],
        answer: 2,
        why: "Lag measures waiting time directly, even when the count of jobs looks stable.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a logging.Filter that replaces the value of any record attribute named authorization, api_key or password with REDACTED.",
        hint: "Loop over the names and check hasattr on the record.",
        solution: "import logging\n\nclass MaskSecrets(logging.Filter):\n    KEYS = (\"authorization\", \"api_key\", \"password\")\n    def filter(self, record: logging.LogRecord) -> bool:\n        for key in self.KEYS:\n            if hasattr(record, key):\n                setattr(record, key, \"REDACTED\")\n        return True",
      },
      {
        level: "medium",
        task: "Wrap a model call in a span named model.complete and record the model name and input and output tokens as attributes.",
        hint: "Use tracer.start_as_current_span and set attributes after the call returns.",
        solution: "from opentelemetry import trace\ntracer = trace.get_tracer(\"qa.model\")\n\nasync def complete(provider, model: str, prompt: str):\n    with tracer.start_as_current_span(\"model.complete\") as span:\n        span.set_attribute(\"gen_ai.request.model\", model)\n        result = await provider.complete(prompt)\n        span.set_attribute(\"gen_ai.usage.input_tokens\", result.input_tokens)\n        span.set_attribute(\"gen_ai.usage.output_tokens\", result.output_tokens)\n        return result",
      },
      {
        level: "hard",
        task: "Write a SQL query that reports queue lag in seconds from a jobs table with columns status and created_at, and say what alert you would set on it.",
        hint: "Lag is now minus the oldest created_at among queued jobs.",
        solution: "SELECT COALESCE(EXTRACT(EPOCH FROM now() - min(created_at)), 0) AS queue_lag_seconds\nFROM jobs\nWHERE status = 'queued';\n\n-- Export it as a gauge every 15 s.\n-- Alert: queue_lag_seconds > 300 for 10 minutes -> page on-call.\n-- Check worker health and the dead-letter queue first.",
      },
    ],
    faq: [
      { q: "Do I need a paid monitoring service to learn this?", a: "No. Run Jaeger or the OpenTelemetry Collector locally in Docker and send traces there. Cloud monitoring services are optional and usually charge by data volume." },
      { q: "Should I trace every request?", a: "Locally, yes. In production, sampling a share of requests, while keeping all errors if your setup supports it, controls cost and volume." },
      { q: "What is the difference between a request ID and a trace ID?", a: "A trace ID is created by tracing and links spans. A request ID is a value you return to the client for support. Many teams log both, or use the trace ID as the request ID." },
    ],
  },

  "ai-service-operations/scaling-ai-backend": {
    plain: [
      "Scaling means handling more users without the service falling over or the bill exploding. In an AI backend, most of a request's time is spent waiting for the model, often several seconds. That changes the maths: you need many requests in flight at once, but each one uses very little CPU while it waits.",
      "Several limits stack up. Each API process can hold a certain number of database connections. PostgreSQL accepts a limited number in total. The model provider allows a certain number of requests and tokens per minute. If you raise one limit without checking the others, the waiting just moves to a different place.",
      "Money is a limit too. Each tenant should have a token budget, checked before the model is called, so one busy customer cannot use up the shared provider quota or run up a surprise bill. When a tenant hits its budget, the API returns a clear 429 error.",
      "You find real limits with a load test. A tool such as Locust pretends to be many users. Point it at your local stack with a fake model that waits about as long as the real one, and watch latency, errors and pool usage as users increase. Then write down what to do when limits are hit in production: a runbook.",
    ],
    deepDive: [
      {
        heading: "Matching pools to concurrency",
        body: "Start from the database. PostgreSQL's max_connections defaults to 100, and a few are reserved for administrators. Every process with a SQLAlchemy engine has its own pool: pool_size connections kept open (default 5) plus up to max_overflow extra (default 10). So 4 Uvicorn workers with defaults can open 60, and adding 4 worker containers with the same settings brings it to 120, over the limit. Add every process, including migrations and admin tools, and keep headroom. If you need more, put PgBouncer in front of PostgreSQL.\n\nThe most important rule for AI routes: do not hold a database connection while waiting for the model. Load what you need, release the session, call the model, then open a new short session to save the answer. Otherwise a 10-second model call pins a connection for 10 seconds and a small pool runs dry at low traffic.",
        bullets: ["Total = processes x (pool_size + max_overflow)", "Stay well under max_connections", "Set pool_timeout so waiting fails fast with a clear error", "Release the session before the model call"],
      },
      {
        heading: "Little's law and model concurrency",
        body: "Little's law says the average number of requests in flight equals the arrival rate multiplied by the average time each spends in the system. At 10 chat requests per second and 6 seconds each, you have about 60 in flight. Async FastAPI handles that easily in one process because waiting costs little, but the provider might not: check its requests-per-minute and tokens-per-minute limits.\n\nPut an asyncio.Semaphore around provider calls in each process, sized so that processes multiplied by slots stays inside the provider limit. When all slots are busy, new requests wait briefly and then fail with 429 or 503 and a Retry-After header, which is better than letting them pile up until everything times out. Size the ingestion worker the same way: its embedding calls share the provider quota, so give it a separate, smaller budget so a big upload cannot starve live chat.",
        visual: {
          type: "compare",
          title: "API process vs ingestion worker",
          columns: [
            { title: "API process", points: ["Many short-lived requests", "Latency matters most", "Semaphore for chat calls", "Small DB pool, short sessions"] },
            { title: "Ingestion worker", points: ["Few long jobs", "Throughput matters most", "Separate embedding budget", "Concurrency set by jobs per worker"] },
          ],
        },
      },
      {
        heading: "Token budgets and cost caps per tenant",
        body: "Rate limits protect the service per second; budgets protect money per day or month. Keep a counter per tenant in Redis, such as tokens:contoso:2026-12-01, with an expiry a little longer than the period. Before a model call, estimate input tokens plus the maximum output tokens you allow and reserve them with an atomic INCRBY; if the new total exceeds the tenant's limit, undo the reservation and return 429 with a code like token_budget_exceeded. After the call, adjust by the difference between the estimate and the actual usage the provider reported.\n\nAlso set max output tokens on every model call, so one answer cannot be unexpectedly long. Keep a global daily cap as a last line of defence, and alert at 80 percent of any budget so you can talk to the customer before they hit the wall. Record final usage in your own database for billing.",
      },
      {
        heading: "Load-testing a local fixture",
        body: "Prerequisites: the Compose stack, a fake model that sleeps for a realistic, random time such as 1 to 4 seconds and streams fixed tokens, and Locust installed with pip install locust. Write a locustfile with a user class that asks questions from your eval fixtures for the two demo tenants. Run it headless, for example locust -f locustfile.py --headless -u 100 -r 10 -t 5m --host http://localhost:8000, where -u is the number of users, -r how many start per second and -t the run time.\n\nRaise users in steps and watch p95 latency, error rate, DB pool usage and in-flight model calls. The knee, where latency starts climbing steeply, is your current limit; the metric that saturates first tells you which setting to change. Expected evidence: a short table of users against p95 and errors for each step. Cleanup: stop Locust and run docker compose down.",
      },
      {
        heading: "Gradual rollout and the incident runbook",
        body: "Change pools, semaphores and models gradually. A canary sends a small share of traffic, say 5 percent, to the new version and compares its error rate and p95 with the old one before going further. Blue-green keeps two full environments and switches all traffic at once with a fast switch back. Feature flags let you turn on a new model per tenant. Most managed container platforms support traffic splitting between revisions.\n\nA runbook turns a bad night into a checklist. For each alert, write: what it means, the first three things to check with exact dashboards or queries, the safe actions in order (shed load, lower concurrency, switch to a fallback model, pause ingestion) and how to roll back. Add who to tell and where to record the timeline. Practise it during the failure drills, so the steps are known to work.",
        bullets: ["Canary: small share first, compare, then widen", "Blue-green: two environments, instant switch", "Feature flags: per-tenant model changes", "Runbook: meaning, checks, actions, rollback, comms"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The sizing loop",
        steps: [
          { label: "Set limits together", detail: "Pools, semaphores, budgets" },
          { label: "Load-test locally", detail: "Fake model, stepped users" },
          { label: "Find the first saturated part", detail: "Pool, slots, CPU or provider" },
          { label: "Change one setting", detail: "Then retest" },
          { label: "Roll out gradually", detail: "Canary and watch p95" },
        ],
      },
    ],
    examples: [
      {
        title: "Sizing the connection budget",
        explanation: "The stack runs 3 API containers with 2 Uvicorn workers each, and 2 ingestion workers. PostgreSQL allows 100 connections and you keep 15 free for admin, migrations and monitoring, leaving 85. Step 1: count processes: 3 x 2 + 2 = 8. Step 2: divide: 85 / 8 is about 10 connections per process. Step 3: set pool_size=6 and max_overflow=4. Step 4: if autoscaling may double API containers, either lower the pool or add PgBouncer. Step 5: confirm under load with SELECT count(*) FROM pg_stat_activity.",
      },
      {
        title: "A Locust user for the chat route",
        explanation: "Step 1: save the file as locustfile.py. Step 2: run locust headless at 20, 50 and 100 users for five minutes each against the local stack with the fake model. Step 3: record p95 and failures from Locust's summary, and pool usage from your metrics. Expected evidence: at 100 users p95 jumps from 4 to 12 seconds while in-flight model calls sit at the semaphore limit, so the semaphore, not the database, is the first limit.",
        code: {
          lang: "python",
          code: "import random\nfrom locust import HttpUser, task, between\n\nQUESTIONS = [\"What is the refund window?\", \"Who approves travel?\", \"How long is data kept?\"]\nTOKENS = {\"contoso\": \"Bearer <test-token-contoso>\", \"fabrikam\": \"Bearer <test-token-fabrikam>\"}\n\nclass ChatUser(HttpUser):\n    wait_time = between(1, 3)\n\n    def on_start(self):\n        self.auth = TOKENS[random.choice(list(TOKENS))]\n\n    @task\n    def ask(self):\n        self.client.post(\"/chat\", json={\"question\": random.choice(QUESTIONS)}, headers={\"Authorization\": self.auth}, name=\"/chat\")",
        },
      },
    ],
    cheatSheet: [
      "DB connections = processes x (pool_size + max_overflow); PostgreSQL default max_connections is 100.",
      "SQLAlchemy defaults: pool_size=5, max_overflow=10.",
      "Little's law: in flight = arrival rate x time in system.",
      "Release the DB session before awaiting the model.",
      "asyncio.Semaphore(n) per process caps in-flight provider calls.",
      "Reserve tokens with Redis INCRBY before the call; adjust after with real usage.",
      "locust -f locustfile.py --headless -u 100 -r 10 -t 5m --host http://localhost:8000",
      "Canary first; every alert links to a runbook with checks, actions and rollback.",
    ],
    quiz: [
      {
        q: "5 processes each use pool_size=10 and max_overflow=10. PostgreSQL allows 100 connections. What can happen at peak?",
        options: ["Nothing, pools share connections across processes", "Processes can try to open 100 connections, leaving none for admin, so some fail", "SQLAlchemy automatically lowers the pools", "PostgreSQL queues extra connections forever"],
        answer: 1,
        why: "Each process has its own pool, so the worst case is 5 x 20 = 100, with no headroom.",
      },
      {
        q: "Requests arrive at 8 per second and each takes 5 seconds. About how many are in flight?",
        options: ["1.6", "13", "8", "40"],
        answer: 3,
        why: "Little's law: 8 per second x 5 seconds = 40.",
      },
      {
        q: "Where should a tenant's token budget be checked?",
        options: ["Before the model call, by reserving the estimated tokens", "After the call, from the provider's invoice", "Only in the monthly report", "In the browser"],
        answer: 0,
        why: "Checking first stops the spend; afterwards it is already spent.",
      },
      {
        q: "Why load-test with a fake model instead of the real provider?",
        options: ["Locust cannot call HTTPS", "Fake models are more accurate", "It is free, repeatable and measures your own limits, not the provider's", "Providers forbid any testing"],
        answer: 2,
        why: "A fake with realistic delays isolates your service's limits without cost or rate limits.",
      },
      {
        q: "What does a canary release do?",
        options: ["Sends a small share of traffic to the new version and compares it before widening", "Runs the new version only at night", "Deletes the old version immediately", "Tests only the database"],
        answer: 0,
        why: "Limiting exposure first means a bad change affects few users and is easy to stop.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "You run 3 API processes and 2 workers and want at most 70 total connections. Choose pool_size and max_overflow for every process.",
        hint: "Divide 70 by the number of processes, then split between the two settings.",
        solution: "Processes: 3 + 2 = 5.\n70 / 5 = 14 connections per process.\npool_size=8, max_overflow=6 (8 + 6 = 14).\nWorst case: 5 x 14 = 70.",
      },
      {
        level: "medium",
        task: "Write reserve_tokens(redis, tenant_id, n, limit) that atomically adds n to today's counter, sets a 2-day expiry, and raises BudgetExceeded (after undoing) if the total passes limit.",
        hint: "Use INCRBY and its returned value; use DECRBY to undo.",
        solution: "import datetime\n\nclass BudgetExceeded(Exception):\n    pass\n\nasync def reserve_tokens(redis, tenant_id: str, n: int, limit: int) -> None:\n    key = f\"tokens:{tenant_id}:{datetime.date.today().isoformat()}\"\n    total = await redis.incrby(key, n)\n    await redis.expire(key, 2 * 24 * 3600)\n    if total > limit:\n        await redis.decrby(key, n)\n        raise BudgetExceeded(tenant_id)",
      },
      {
        level: "hard",
        task: "Write a short runbook entry for the alert \"p95 chat latency above 8 s for 10 minutes\".",
        hint: "Cover meaning, first checks, safe actions in order, rollback and communication.",
        solution: "Meaning: users wait too long for answers; risk of timeouts.\nCheck 1: trace of a slow request: which span grew (DB wait, retrieve, model)?\nCheck 2: in-flight model calls vs semaphore; provider 429 rate.\nCheck 3: DB pool usage and pg_stat_activity count; recent deploys.\nAct 1: if a deploy in the last hour, roll back to the previous tag.\nAct 2: if provider slow, switch to fallback model via flag; note quality change.\nAct 3: pause ingestion workers to free provider quota for chat.\nAct 4: shed load with 503 + Retry-After above the semaphore limit.\nComms: post status in the incident channel every 30 min; log timeline.\nClose: p95 under 5 s for 30 min; write follow-up actions.",
      },
    ],
    faq: [
      { q: "How many Uvicorn workers should I run?", a: "A common start is one process per CPU core, then adjust from load tests. On container platforms that scale replicas for you, many teams run one process per container and let the platform add containers." },
      { q: "Should I scale the API or the worker first?", a: "Look at the metrics. Rising chat latency with free worker capacity points at the API, model slots or database. Growing queue lag points at the workers or their provider budget." },
      { q: "What is PgBouncer and when do I need it?", a: "PgBouncer is a lightweight connection pooler that sits in front of PostgreSQL and shares a small number of server connections among many clients. Add it when the sum of your pools approaches max_connections." },
      { q: "Is Locust the only option for load testing?", a: "No. k6, JMeter and Vegeta are common too. Locust fits this course because tests are plain Python." },
    ],
  },
};

export default extra;
