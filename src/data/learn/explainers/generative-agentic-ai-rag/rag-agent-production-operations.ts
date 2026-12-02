import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "rag-agent-production-operations/rag-agent-trace-and-cost": {
    summary:
      "A trace follows one request through the assistant as a tree of spans: the API request, retrieval, each model call and each tool call, all sharing one trace ID. From those spans you derive the numbers that matter in production: p50 and p95 latency, abstention rate, failure modes and spend per request. The hard part is doing this without copying questions, passages or answers into logs, so traces record IDs, counts and timings instead of content.",
    analogy: "A trace is a parcel tracking page: it shows every depot and timestamp, not what is inside the box.",
    visuals: [
      {
        type: "tree",
        title: "Spans in one request",
        root: "POST /ask (trace root)",
        children: [
          { label: "retrieval", children: ["top_k, scope filter", "returned source IDs and count", "duration"] },
          { label: "chat (model ID)", children: ["input and output tokens", "finish reason", "duration"] },
          { label: "execute_tool ticket_status", children: ["status: ok, timeout or denied", "duration"] },
          { label: "result", children: ["outcome: answer, abstain or deny", "estimated cost"] },
        ],
      },
    ],
    keyPoints: [
      "One trace ID per request ties retrieval, model and tool spans together; return the request ID to the caller.",
      "The OpenTelemetry GenAI conventions name spans as chat plus the model ID, execute_tool plus the tool name, and retrieval; they are still marked Development.",
      "Message content, tool arguments and retrieved documents are opt-in attributes in those conventions; leave them off by default.",
      "Track p50 and p95 latency, not averages: the slow tail is what users complain about.",
      "Count outcomes (answer, abstain, deny, error) and cost per request so you notice drift, not just outages.",
    ],
    terms: [
      { term: "Span", meaning: "One timed operation inside a trace, with a name, start, duration and attributes." },
      { term: "Trace ID", meaning: "An identifier shared by every span of one request." },
      { term: "p95 latency", meaning: "The time under which 95 percent of requests finish." },
      { term: "Abstention rate", meaning: "Share of requests where the assistant declined to answer for lack of evidence." },
      { term: "Redaction", meaning: "Removing or replacing sensitive values before they are stored or exported." },
    ],
    example: {
      lang: "python",
      code: "from opentelemetry import trace\ntracer = trace.get_tracer(\"kb-assistant\")\n\ndef retrieve(query, caller):\n    with tracer.start_as_current_span(\"retrieval\") as span:\n        span.set_attribute(\"gen_ai.operation.name\", \"retrieval\")\n        span.set_attribute(\"gen_ai.retrieval.top_k\", 8)\n        hits = search(query, scopes=caller.scopes)\n        span.set_attribute(\"app.source_ids\", [h.id for h in hits])\n        span.set_attribute(\"app.hit_count\", len(hits))\n        return hits  # the query text itself is never recorded",
      caption: "Record IDs and counts on the span; leave the query and passages out.",
    },
    pitfalls: [
      "Turning on full prompt and response capture in production because it was handy while debugging.",
      "Reporting average latency, which hides a slow tail caused by one tool timing out.",
      "Counting only errors and missing a steady rise in abstentions after an index change.",
    ],
    check: [
      { q: "What should a model span record instead of the prompt text?", a: "Model ID, input and output token counts, finish reason, duration and the prompt version." },
      { q: "Why watch the abstention rate?", a: "A sudden rise often means retrieval broke, for example a bad index or filter, even though no errors are thrown." },
      { q: "How do you compute spend per request?", a: "Sum tokens times price over every model span in the trace, plus any priced tool calls." },
    ],
  },

  "rag-agent-production-operations/rag-agent-index-release": {
    summary:
      "Prompts, models, embedding models and the index are one release unit: an embedding model change makes old vectors incomparable with new query vectors, and a prompt may depend on how chunks are shaped. A safe release builds the new index beside the old one with versioned metadata, sends candidate traffic through it, compares results against defined criteria and switches with a single pointer change. Rollback is the same pointer change in reverse.",
    analogy: "Build the new bridge next to the old one, test it with a few cars, then move the signs; if it wobbles, move the signs back.",
    visuals: [
      {
        type: "flow",
        title: "Side-by-side index release",
        steps: [
          { label: "Version metadata", detail: "Release ID, embedding model, dimension, chunker, prompt" },
          { label: "Build beside", detail: "New table or column, index created concurrently" },
          { label: "Offline eval", detail: "Golden dataset against the candidate" },
          { label: "Candidate traffic", detail: "Shadow or small share, compared to current" },
          { label: "Switch pointer", detail: "Active release ID changes in one transaction" },
          { label: "Keep old", detail: "Until the rollback window closes" },
        ],
      },
    ],
    keyPoints: [
      "Store the embedding model ID, dimension, chunker version and corpus snapshot with every vector.",
      "Never mix vectors from two embedding models in one search; the query must use the same model as the index.",
      "Build the new index next to the old one and create pgvector indexes with CREATE INDEX CONCURRENTLY to avoid blocking writes.",
      "Write rollback criteria before the release: leaks, recall drop, abstention spike, latency or cost ceilings.",
      "Switch and roll back by changing which release is active, not by rebuilding.",
    ],
    terms: [
      { term: "Release manifest", meaning: "A record of the prompt, model, embedding model, chunker and corpus versions that ship together." },
      { term: "Shadow traffic", meaning: "Real requests also sent to the candidate, whose answers are logged but not shown." },
      { term: "Canary", meaning: "A small share of live traffic served by the candidate." },
      { term: "Active pointer", meaning: "A single setting or row that says which release serves requests." },
      { term: "Rollback criteria", meaning: "Measured conditions that trigger switching back to the previous release." },
    ],
    example: {
      lang: "sql",
      code: "CREATE TABLE chunk_vectors_r7 (\n  chunk_id   text PRIMARY KEY REFERENCES chunks(id),\n  release_id text NOT NULL DEFAULT 'r7',\n  embedding  vector(768) NOT NULL\n);\n-- after loading vectors:\nCREATE INDEX CONCURRENTLY chunk_vectors_r7_hnsw\n  ON chunk_vectors_r7 USING hnsw (embedding vector_cosine_ops);\n-- switch (and roll back) by changing one row:\nUPDATE active_release SET release_id = 'r7' WHERE name = 'kb';",
      caption: "A new table per embedding release keeps dimensions and indexes separate.",
    },
    pitfalls: [
      "Re-embedding rows in place, so for hours half the index uses the old model and half the new one.",
      "Changing the prompt and embedding model in separate deployments that can drift out of step.",
      "Dropping the old index right after the switch, which turns a rollback into a long rebuild.",
    ],
    check: [
      { q: "Why can you not query a new-model index with an old-model query vector?", a: "The two models place text in different vector spaces, and often with different dimensions, so distances are meaningless." },
      { q: "What does shadow traffic give you that offline evaluation does not?", a: "Real query wording and load, without exposing users to the candidate's answers." },
      { q: "Name two rollback criteria.", a: "Any cross-scope disclosure, or for example abstention rate or p95 latency above an agreed limit for a set period." },
    ],
  },

  "rag-agent-production-operations/rag-agent-deploy-and-recover": {
    summary:
      "A reproducible deployment means anyone can start the same API, PostgreSQL with pgvector and fixture model from one Compose file and get the same results. Recovery means you have practised restoring the database from a backup and know what the assistant does when a source is invalid or a dependency is down. Both are rehearsed locally first, and a hosted option is documented without being required.",
    visuals: [
      {
        type: "layers",
        title: "The local stack",
        layers: [
          { label: "api", detail: "FastAPI app, health and readiness endpoints" },
          { label: "fixture-model", detail: "Deterministic stub with the model interface" },
          { label: "db", detail: "PostgreSQL with pgvector, health checked" },
          { label: "Volumes", detail: "Database data and backup folder" },
        ],
      },
      {
        type: "cycle",
        title: "Recovery drill",
        steps: [
          { label: "Back up", detail: "pg_dump custom format" },
          { label: "Break something", detail: "Stop a dependency or load a bad source" },
          { label: "Observe", detail: "Errors are user-safe; health reports it" },
          { label: "Restore", detail: "pg_restore into a fresh database" },
          { label: "Verify", detail: "Golden smoke cases pass again" },
        ],
      },
    ],
    keyPoints: [
      "Pin image tags (for example a pgvector image with a fixed PostgreSQL version) so every run uses the same software.",
      "Use Compose health checks and depends_on with service_healthy so the API starts only after the database is ready.",
      "A backup counts only after you have restored it and run smoke tests against the restored copy.",
      "When the model or database is down, return a clear, user-safe error or a documented fallback, never a guessed answer.",
      "Hosted deployment is optional; describe it, but keep the local fixture mode as the reference.",
    ],
    terms: [
      { term: "Docker Compose", meaning: "A tool that starts several containers from one YAML file." },
      { term: "Health check", meaning: "A command the container runtime runs to decide whether a service is ready." },
      { term: "pg_dump / pg_restore", meaning: "PostgreSQL tools that write a logical backup and load it back." },
      { term: "Fixture model", meaning: "A deterministic stand-in for a real model, used for repeatable runs." },
      { term: "Recovery drill", meaning: "A planned rehearsal of a failure and its fix, with recorded evidence." },
    ],
    example: {
      lang: "yaml",
      code: "services:\n  db:\n    image: pgvector/pgvector:0.8.7-pg18\n    environment: {POSTGRES_USER: app, POSTGRES_PASSWORD: change-me, POSTGRES_DB: kb}\n    healthcheck: {test: [\"CMD-SHELL\", \"pg_isready -U app -d kb\"], interval: 5s, retries: 10}\n    volumes: [dbdata:/var/lib/postgresql]\n  api:\n    build: .\n    environment: {DATABASE_URL: \"postgresql://app:change-me@db:5432/kb\", MODEL_MODE: fixture}\n    depends_on: {db: {condition: service_healthy}}\n    ports: [\"8000:8000\"]\nvolumes: {dbdata: {}}",
      caption: "Placeholder password; put real secrets in an untracked .env file.",
    },
    pitfalls: [
      "Using latest image tags, so the stack silently changes between runs.",
      "Taking backups that are never restored, then discovering at the worst moment that they are incomplete.",
      "Letting the API answer from the model alone when the database is down, which removes citations and access control.",
    ],
    check: [
      { q: "What does depends_on with condition service_healthy do?", a: "Compose waits until the database's health check passes before starting the API." },
      { q: "How do you prove a backup works?", a: "Restore it into a fresh database and run smoke cases against it." },
      { q: "What should the API do if the model provider is unavailable?", a: "Return a user-safe error or escalation status with the request ID, or a documented fallback, and mark readiness accordingly." },
    ],
  },
};

export default explainers;
