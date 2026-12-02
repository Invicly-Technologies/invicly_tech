import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "fastapi-backend-capstone/ai-api-capstone-design": {
    summary:
      "Before writing code, you write down how the document Q&A service will work: the two main paths through the system, the HTTP and event contract, the data model, which failures it must handle and the fixtures you will test against. Two demo tenants, contoso and fabrikam, share one synthetic document set so every design choice can be checked for tenant isolation. A one-page design like this keeps the build focused and gives reviewers something concrete to challenge.",
    analogy:
      "It is the architect's drawing and the plumbing plan before the builders arrive: cheap to change on paper, expensive once the concrete is poured.",
    visuals: [
      {
        type: "flow",
        title: "Diagram 1: the chat request path",
        steps: [
          { label: "Browser", detail: "POST /chat with question and bearer token" },
          { label: "API", detail: "Validates body, assigns request ID" },
          { label: "Auth", detail: "Verifies token; resolves user, tenant and allowed documents" },
          { label: "Retrieval", detail: "pgvector top-k filtered by tenant_id" },
          { label: "Model", detail: "Fake model locally; adapter for a real provider later" },
          { label: "Response", detail: "SSE events: citation, delta, complete or error" },
        ],
      },
      {
        type: "flow",
        title: "Diagram 2: the ingestion path",
        steps: [
          { label: "Upload", detail: "POST /documents returns 202 with document and job IDs" },
          { label: "Object store", detail: "Original file under tenants/{tenant}/docs/{id}" },
          { label: "Job queue", detail: "Job ID enqueued after the DB commit" },
          { label: "Worker", detail: "Extracts text and splits it into chunks" },
          { label: "Embeddings and index", detail: "Chunk vectors upserted with an embedding version" },
          { label: "Status", detail: "Job marked succeeded or failed; client polls GET /jobs/{id}" },
        ],
      },
    ],
    keyPoints: [
      "The contract is POST /documents, GET /jobs/{id}, GET /documents, POST /chat, plus /healthz and /readyz.",
      "Every table that holds customer data has a tenant_id column, and every query filters on it.",
      "Write down six failure paths up front: success, cross-tenant denial, no source, retryable provider error, duplicate delivery and mid-stream cancellation.",
      "Say which component owns each piece of state: browser, API, queue, database, provider or worker.",
      "Fixtures and expected answers are designed now, so the build has a target to hit.",
    ],
    terms: [
      { term: "Contract", meaning: "The agreed shape of requests, responses, events and errors that clients rely on." },
      { term: "Job", meaning: "A database record that tracks one unit of background work and its status." },
      { term: "Fixture", meaning: "Fixed, synthetic test data loaded the same way every run." },
      { term: "Failure path", meaning: "A named way the system can go wrong, with the behaviour you promise for it." },
      { term: "State owner", meaning: "The one component that holds the source of truth for a piece of data." },
    ],
    pitfalls: [
      "Designing only the happy path, then discovering streaming errors cannot change the HTTP status once headers are sent.",
      "Returning 403 for another tenant's job, which confirms that the ID exists; 404 reveals nothing.",
      "Fixtures with only one tenant, which can never catch a cross-tenant leak.",
    ],
    check: [
      { q: "Why does POST /documents return 202 rather than 201 or 200?", a: "The document is accepted but not processed yet; ingestion runs later in a worker and the client polls the job." },
      { q: "Which component owns the job status?", a: "The database. The queue only carries job IDs, and the worker updates the job row." },
      { q: "Name the six scenarios the design must trace.", a: "Full success, cross-tenant denial, no-source answer, retryable provider error, duplicate delivery and mid-stream cancellation." },
    ],
  },

  "fastapi-backend-capstone/ai-api-capstone-implementation": {
    summary:
      "This milestone turns the design into a running service: upload and ingestion, job polling, tenant-aware retrieval, streamed chat with citations and a minimal browser page, all on a deterministic fake model. Everything runs locally with Docker Compose, so it costs nothing and gives the same answers every time. A real model provider can be plugged in later behind the same adapter.",
    visuals: [
      {
        type: "layers",
        title: "The running local stack",
        layers: [
          { label: "Minimal UI", detail: "Static page: upload form, job status, chat with citations" },
          { label: "FastAPI app", detail: "Routers for documents, jobs, chat and health" },
          { label: "Services", detail: "Retrieval, model adapter, storage adapter, auth" },
          { label: "Worker", detail: "Pulls job IDs, extracts, chunks, embeds, indexes" },
          { label: "Infrastructure", detail: "Postgres with pgvector, Redis queue, local object store" },
        ],
      },
      {
        type: "sequence",
        title: "Duplicate delivery is harmless",
        actors: ["Queue", "Worker A", "Worker B", "Postgres"],
        messages: [
          { from: 0, to: 1, label: "job j1" },
          { from: 1, to: 3, label: "Claim j1: queued to running (wins)" },
          { from: 0, to: 2, label: "job j1 again (redelivery)" },
          { from: 2, to: 3, label: "Claim j1: no row updated" },
          { from: 2, to: 0, label: "Ack and skip" },
          { from: 1, to: 3, label: "Upsert chunks; mark j1 succeeded" },
        ],
      },
    ],
    keyPoints: [
      "Build the ingestion path first; chat is useless without indexed chunks.",
      "The worker claims a job with a conditional UPDATE, so two deliveries of the same job do the work once.",
      "Retrieval always takes the tenant from the auth dependency, never from the request body.",
      "Chat streams citation events before delta events, so the UI can show sources as text arrives.",
      "The fake model and fake embedder are deterministic, so tests and evals give stable results.",
    ],
    terms: [
      { term: "Fake model", meaning: "A local class with the same interface as a real provider that returns predictable answers." },
      { term: "Hashing embedder", meaning: "A fake embedding that hashes words into a fixed-length vector, so similar texts score close." },
      { term: "Claim", meaning: "An atomic status change that gives one worker ownership of a job." },
      { term: "SSE", meaning: "Server-sent events: a text/event-stream response made of event and data lines." },
      { term: "Upsert", meaning: "Insert a row, or update it if a row with the same key already exists." },
    ],
    example: {
      lang: "python",
      code: "async def claim(db, job_id) -> bool:\n    result = await db.execute(\n        update(Job)\n        .where(Job.id == job_id, Job.status == \"queued\")\n        .values(status=\"running\", attempts=Job.attempts + 1)\n    )\n    await db.commit()\n    return result.rowcount == 1  # False: someone else has it, or it is done",
      caption: "Only one worker can move a job from queued to running.",
    },
    pitfalls: [
      "Enqueuing the job before the database commit, so a fast worker finds no row.",
      "Calling the fake model with a different interface from the real one, so swapping providers breaks routes.",
      "Forgetting to stop work when the browser disconnects, which keeps paying for tokens nobody reads.",
    ],
    check: [
      { q: "Why must the worker's claim be a conditional UPDATE?", a: "Queues can deliver a message twice; the condition on status means only one worker gets rowcount 1." },
      { q: "Where does the chat route get the tenant ID?", a: "From the authenticated user returned by the auth dependency." },
      { q: "What should the UI show while ingestion runs?", a: "The job status from polling GET /jobs/{id}, with a clear failed state and the error message." },
    ],
  },

  "fastapi-backend-capstone/ai-api-capstone-release": {
    summary:
      "The final milestone proves the service works and hands it over safely. You run the tests and the eval set, break something on purpose and show it recover, capture a redacted trace, write a migration and rollback checklist, and either deploy or document a deployment with a teardown plan. The result is a package another engineer could pick up and run without asking you questions.",
    visuals: [
      {
        type: "flow",
        title: "Release pipeline for the capstone",
        steps: [
          { label: "Tests", detail: "pytest: unit, route, tenant and failure tests" },
          { label: "Evals", detail: "Recall, citation accuracy, no-source handling, latency" },
          { label: "Failure drill", detail: "Provider 429 and worker restart, then recovery" },
          { label: "Migrate", detail: "alembic upgrade head as a release step" },
          { label: "Deploy", detail: "New image behind readiness checks" },
          { label: "Hand over", detail: "Runbook, results, rollback and teardown" },
        ],
      },
    ],
    keyPoints: [
      "Record real output from tests and evals; a claim without evidence is not a result.",
      "A failure demo shows the symptom, the signal that caught it, the recovery and the final state.",
      "Traces you share must hide user content, tokens and personal data, but keep IDs and timings.",
      "Migrations follow expand then contract, so the previous release can still run during a rollback.",
      "Every resource you create has a matching teardown step, including cloud resources that cost money.",
    ],
    terms: [
      { term: "Eval set", meaning: "A fixed list of questions with expected sources and answers, scored automatically." },
      { term: "Expand and contract", meaning: "Add new schema first, switch code, and remove old schema in a later release." },
      { term: "Readiness probe", meaning: "A check that says whether an instance can take traffic now, such as GET /readyz." },
      { term: "Redaction", meaning: "Removing or masking sensitive values before data is shared or stored." },
      { term: "Teardown", meaning: "The documented steps that delete everything the deployment created." },
    ],
    example: {
      lang: "bash",
      code: "docker compose up -d --build\ndocker compose run --rm api alembic upgrade head\ndocker compose run --rm api python -m app.seed --tenants contoso fabrikam\ndocker compose run --rm api pytest -q\ndocker compose run --rm api python -m evals.run --out evals/results.json\n# teardown: stop containers and delete volumes\ndocker compose down -v",
      caption: "The whole local verification run, from a clean start to a clean teardown.",
    },
    pitfalls: [
      "Dropping or renaming a column in the same release that stops using it, which makes rollback fail.",
      "Sharing a trace export that still contains the prompt, retrieved chunks or an Authorization header.",
      "Creating cloud resources for a demo and leaving them running with no teardown list.",
    ],
    check: [
      { q: "Why run migrations as a separate release step instead of on app startup?", a: "Several instances would race to migrate, and a failed migration should stop the release before new code serves traffic." },
      { q: "What does a good failure demo record?", a: "What was broken, what the user saw, which metric or trace showed it, how it recovered and the final state." },
      { q: "Name three things removed from a trace before sharing it.", a: "Prompt and answer text, retrieved chunk text and any tokens, keys or personal data." },
    ],
  },
};

export default explainers;
