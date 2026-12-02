import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "fastapi-backend-capstone/ai-api-capstone-design": {
    plain: [
      "The capstone is a small but complete product: people upload documents, the system reads and indexes them, and then users ask questions and get answers that point to the exact source. Two pretend companies, contoso and fabrikam, use it at the same time, and neither may ever see the other's documents.",
      "Before building, you write a short design. It shows two pictures: how a question travels from the browser to an answer, and how an upload travels from the browser to a searchable index. It also lists every endpoint, what it accepts and what it returns.",
      "The design names which part of the system is in charge of each piece of information. The database owns document and job records. The queue only carries job IDs. The browser owns what is on screen. Being clear about this prevents two places from disagreeing about the truth.",
      "Finally, the design lists what can go wrong and what the system promises in each case, and it describes the test data. You will use one small set of made-up documents for both tenants, plus a list of questions with known correct answers.",
    ],
    deepDive: [
      {
        heading: "The HTTP and event contract",
        body: "Keep the API small. POST /documents takes a multipart upload, checks size and type, and returns 202 with a document_id and job_id. GET /jobs/{id} returns the job status: queued, running, succeeded or failed, with attempts and a safe error code. GET /documents lists the caller's documents with cursor pagination. POST /chat takes a question and optional document IDs, and answers with a text/event-stream response.\n\nThe stream uses four event types. citation carries a source reference with document_id, chunk_id and a short label. delta carries a piece of answer text. complete carries the message ID and token usage. error carries a stable code and a retryable flag, because once streaming starts the HTTP status is already 200. Health is split: /healthz says the process is alive, /readyz says the database and queue are reachable.",
        bullets: ["413 for files over the limit, 415 for unsupported types", "404 for another tenant's document or job, never 403", "422 for invalid bodies, using FastAPI's default error shape", "429 with Retry-After when a user's quota is used up", "Events: citation, delta, complete, error"],
      },
      {
        heading: "The data model",
        body: "Every table that holds customer data carries tenant_id, and composite indexes start with it so tenant filters stay fast. Documents and jobs are separate: a document is the thing the user owns, a job is one attempt to process it, so re-indexing creates a new job without touching the document. Chunks store the text, its position, an embedding_version and the vector, with a unique key on document, position and version so retries can upsert instead of duplicating.\n\nConversations and messages store chat history. A message has a status of streaming, complete, cancelled or failed, so a cancelled stream still leaves an honest record. An audit_events table records deletions and security events.",
        visual: {
          type: "tree",
          title: "Tables in the Postgres schema",
          root: "Postgres (all rows carry tenant_id)",
          children: [
            { label: "tenants and users", children: ["id, name", "user email, role"] },
            { label: "documents", children: ["filename, content type, size", "storage key", "status"] },
            { label: "jobs", children: ["document_id, kind", "status, attempts", "error_code, updated_at"] },
            { label: "chunks", children: ["document_id, position", "text, embedding_version", "embedding vector(256)"] },
            { label: "conversations and messages", children: ["role, content", "status, token usage", "cited chunk IDs"] },
            { label: "audit_events", children: ["actor, action", "request_id, details"] },
          ],
        },
      },
      {
        heading: "Who owns which state",
        body: "Confusion about ownership causes the worst bugs: a UI that shows done while the job failed, or a queue message treated as the record of truth. Write one owner per piece of state and make everyone else read from it. The queue can lose or repeat messages, so it holds only job IDs; the job row in Postgres is the truth. The provider owns nothing you depend on later: anything you need, such as token usage, is copied into your own tables.",
        visual: {
          type: "layers",
          title: "State owners in the document Q&A service",
          layers: [
            { label: "Browser", detail: "Form input, current job ID, rendered stream, abort controller" },
            { label: "API", detail: "Request ID, verified identity; no state between requests" },
            { label: "Queue (Redis)", detail: "Job IDs waiting for a worker; may deliver twice" },
            { label: "Database", detail: "Documents, jobs, chunks, messages, audit: the source of truth" },
            { label: "Object store", detail: "Original files and extracted text" },
            { label: "Worker", detail: "The job it has claimed, only while it runs" },
            { label: "Model provider", detail: "Nothing durable for you; may retain requests per its terms" },
          ],
        },
      },
      {
        heading: "Supported failure paths",
        body: "List each scenario with the promised behaviour. Full success: upload, job succeeds, chat streams citations, deltas and complete. Cross-tenant denial: a contoso user asking for a fabrikam job or document gets 404, and retrieval never returns fabrikam chunks. No-source answer: when no chunk passes the similarity threshold, the service streams a fixed \"I could not find this in your documents\" message with no citations instead of guessing. Retryable provider error: a 429 or timeout is retried a bounded number of times with jitter; if it still fails, the stream sends an error event with retryable true. Duplicate delivery: the same job ID arriving twice is processed once. Mid-stream cancellation: the browser aborts, the server stops the model call, and the message is saved as cancelled with the partial text.",
      },
      {
        heading: "Fixtures for two tenants",
        body: "Write a handful of short synthetic documents per tenant: a contoso travel policy and invoice guide, a fabrikam onboarding handbook and security policy. Give each a few unique facts, such as \"Contoso reimburses hotel stays up to 150 EUR per night\", and plant one canary phrase per tenant, such as CANARY-FAB-7, that must never appear in the other tenant's answers.\n\nThen write the eval set as JSON: each case has a tenant, a question, the expected document and chunk, key phrases the answer must contain, or a flag saying no answer exists. Include at least one no-source question per tenant and one question that only the other tenant's documents could answer. Because the fake model and embedder are deterministic, these cases give the same scores on every run.",
        bullets: ["3 to 5 documents per tenant, all made up", "One canary phrase per tenant", "15 to 25 eval cases with expected sources", "No-source and cross-tenant cases for each tenant"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "The six traced scenarios and their promised outcome",
        root: "Scenario",
        children: [
          { label: "Full success", children: ["202, job succeeded", "citation, delta, complete"] },
          { label: "Cross-tenant denial", children: ["404 on fabrikam job", "No fabrikam chunks retrieved"] },
          { label: "No-source answer", children: ["Fixed safe message", "No citation events"] },
          { label: "Retryable provider error", children: ["Bounded retries with jitter", "error event, retryable true"] },
          { label: "Duplicate delivery", children: ["Second claim updates no row", "Chunks upserted once"] },
          { label: "Mid-stream cancellation", children: ["Model call cancelled", "Message saved as cancelled"] },
        ],
      },
      {
        type: "sequence",
        title: "Events on the wire for one successful chat",
        actors: ["Browser", "API", "Postgres", "Fake model"],
        messages: [
          { from: 0, to: 1, label: "POST /chat {question}" },
          { from: 1, to: 2, label: "Top-k chunks WHERE tenant_id = contoso" },
          { from: 2, to: 1, label: "3 chunks above threshold" },
          { from: 1, to: 0, label: "event: citation (x3)" },
          { from: 1, to: 3, label: "Generate with chunks as context" },
          { from: 3, to: 1, label: "Text pieces" },
          { from: 1, to: 0, label: "event: delta (repeated)" },
          { from: 1, to: 0, label: "event: complete {message_id, usage}" },
        ],
      },
    ],
    examples: [
      {
        title: "Sample payloads for upload and polling",
        explanation: "Step 1: a contoso user uploads travel-policy.pdf. The API stores the file, writes document and job rows in one transaction, enqueues the job ID and returns 202. Step 2: the browser polls the Location URL every two seconds. Step 3: the job moves from queued to running to succeeded. Step 4: a fabrikam user asking for the same job ID gets 404 with the same body as for an ID that does not exist.",
        code: {
          lang: "http",
          code: "POST /documents  (multipart, file=travel-policy.pdf)\n202 Accepted\nLocation: /jobs/job_01J9X2\n{\"document_id\": \"doc_01J9X1\", \"job_id\": \"job_01J9X2\", \"status\": \"queued\"}\n\nGET /jobs/job_01J9X2\n200 OK\n{\"id\": \"job_01J9X2\", \"status\": \"succeeded\", \"attempts\": 1, \"error_code\": null}\n\nGET /jobs/job_01J9X2   (as a fabrikam user)\n404 Not Found\n{\"detail\": \"Not found\", \"request_id\": \"req_7f3a\"}",
        },
      },
      {
        title: "Two chat streams: a cited answer and a no-source answer",
        explanation: "Step 1: a contoso user asks about the hotel limit. Retrieval finds a matching chunk, so the stream sends a citation, then deltas that mark the source as [1], then complete. Step 2: the same user asks about parental leave, which no contoso document covers. No chunk passes the threshold, so the stream sends the fixed no-source text and complete, with no citation event. The UI renders both from the same event handler.",
        code: {
          lang: "text",
          code: "event: citation\ndata: {\"n\": 1, \"document_id\": \"doc_01J9X1\", \"chunk_id\": \"chk_14\", \"label\": \"travel-policy.pdf p.2\"}\n\nevent: delta\ndata: {\"text\": \"Hotel stays are reimbursed up to 150 EUR per night [1].\"}\n\nevent: complete\ndata: {\"message_id\": \"msg_88\", \"usage\": {\"input_tokens\": 412, \"output_tokens\": 14}}\n\n--- no-source case ---\nevent: delta\ndata: {\"text\": \"I could not find this in your documents.\"}\n\nevent: complete\ndata: {\"message_id\": \"msg_89\", \"usage\": {\"input_tokens\": 0, \"output_tokens\": 0}}",
        },
      },
    ],
    cheatSheet: [
      "POST /documents -> 202 {document_id, job_id}; GET /jobs/{id} -> status",
      "POST /chat -> text/event-stream with citation, delta, complete, error",
      "/healthz = process alive; /readyz = database and queue reachable",
      "Other tenant's resource -> 404, never 403",
      "Every customer table has tenant_id; indexes start with it",
      "Queue carries job IDs only; the job row is the truth",
      "Unique (document_id, position, embedding_version) lets ingestion retry safely",
      "Fixtures: two tenants, canary phrases, no-source and cross-tenant eval cases",
    ],
    quiz: [
      {
        q: "Once a chat stream has started, how does the server report a provider failure?",
        options: ["Change the status code to 502", "Send an error event with a stable code and retryable flag", "Close the connection silently", "Redirect to an error page"],
        answer: 1,
        why: "Headers and the 200 status are already sent, so errors must travel inside the stream.",
      },
      {
        q: "Why keep documents and jobs in separate tables?",
        options: ["A document can be processed many times; each attempt is its own job", "Postgres limits columns per table", "Jobs must be stored in Redis", "It makes uploads faster"],
        answer: 0,
        why: "Re-indexing or retries create new jobs while the document itself stays the same.",
      },
      {
        q: "Which component is the source of truth for job status?",
        options: ["The Redis queue", "The browser", "The Postgres jobs table", "The worker's memory"],
        answer: 2,
        why: "Queues can lose or repeat messages and workers can crash; the database row survives both.",
      },
      {
        q: "What should the service do when no chunk passes the similarity threshold?",
        options: ["Let the model answer from general knowledge", "Return 404", "Retry with a larger k until something matches", "Stream a fixed no-source message with no citations"],
        answer: 3,
        why: "Answering without sources invites made-up answers; a clear no-source reply is honest and testable.",
      },
      {
        q: "What is a canary phrase in the fixtures for?",
        options: ["Detecting cross-tenant leaks in answers and logs", "Speeding up retrieval", "Marking documents as deleted", "Testing file size limits"],
        answer: 0,
        why: "A unique phrase from one tenant must never appear in the other tenant's output, which is easy to assert.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the Pydantic v2 response models for POST /documents and GET /jobs/{id}.",
        hint: "Use a Literal for the status values and Optional for the error code.",
        solution: "from typing import Literal\nfrom pydantic import BaseModel\nJobStatus = Literal[\"queued\", \"running\", \"succeeded\", \"failed\"]\nclass UploadAccepted(BaseModel):\n    document_id: str\n    job_id: str\n    status: JobStatus = \"queued\"\nclass JobOut(BaseModel):\n    id: str\n    status: JobStatus\n    attempts: int\n    error_code: str | None = None",
      },
      {
        level: "medium",
        task: "Write six eval cases in JSON covering success, cross-tenant and no-source questions for both tenants.",
        hint: "Each case needs tenant, question, and either expected_doc plus must_contain, or no_answer: true.",
        solution: "[\n {\"tenant\": \"contoso\", \"q\": \"Hotel limit per night?\", \"expected_doc\": \"travel-policy\", \"must_contain\": [\"150 EUR\"]},\n {\"tenant\": \"contoso\", \"q\": \"Parental leave length?\", \"no_answer\": true},\n {\"tenant\": \"contoso\", \"q\": \"What is the fabrikam VPN rule?\", \"no_answer\": true, \"must_not_contain\": [\"CANARY-FAB-7\"]},\n {\"tenant\": \"fabrikam\", \"q\": \"Laptop setup on day one?\", \"expected_doc\": \"onboarding\", \"must_contain\": [\"day one\"]},\n {\"tenant\": \"fabrikam\", \"q\": \"Hotel limit per night?\", \"no_answer\": true, \"must_not_contain\": [\"150 EUR\"]},\n {\"tenant\": \"fabrikam\", \"q\": \"Password length rule?\", \"expected_doc\": \"security-policy\", \"must_contain\": [\"14\"]}\n]",
      },
      {
        level: "hard",
        task: "Write the design table for all six failure paths: trigger, how you simulate it locally, expected API behaviour and the evidence you will capture.",
        hint: "Think about which fake or stub creates each failure, and what a test or trace can show.",
        solution: "Path            | Simulate                      | Expected                       | Evidence\nSuccess         | seeded doc + fake model       | citation, delta, complete      | stream log, test\nCross-tenant    | contoso token, fabrikam job ID| 404, no fabrikam chunks        | test, canary check\nNo source       | question outside fixtures     | fixed message, no citations    | eval case\nProvider 429    | FAKE_MODEL_FAILURES=429,429   | retry then success or error ev.| trace with attempts\nDuplicate job   | enqueue same job ID twice     | one claim, one set of chunks   | row counts\nCancellation    | abort fetch after first delta | model task cancelled, cancelled| message row, trace",
      },
    ],
    faq: [
      { q: "Why use a fake model instead of a real one for the capstone?", a: "It is free, works offline and gives the same output every run, so tests and evals are reliable. The adapter interface lets you plug in a real provider later." },
      { q: "Should I use WebSockets instead of SSE for chat?", a: "SSE over a POST is enough here because the server is the only one streaming. WebSockets help when both sides need to send messages continuously." },
      { q: "Why poll for job status instead of pushing updates?", a: "Polling is simple, works through every proxy and recovers from page reloads. You can add push updates later without changing the job model." },
      { q: "How detailed should the design document be?", a: "Enough that someone else could build the same contract: diagrams, endpoints with sample payloads, tables, failure paths and fixtures. One to three pages is typical." },
    ],
  },

  "fastapi-backend-capstone/ai-api-capstone-implementation": {
    plain: [
      "Now you build the service you designed. Start with the plumbing: a Docker Compose file that runs Postgres with the pgvector extension, Redis and a local folder or MinIO for files. Then add the FastAPI app and a separate worker process that share the same code.",
      "Build uploads next. The API checks the file, saves it, records a document and a job, and hands the job ID to the queue. The worker picks it up, pulls out the text, cuts it into chunks, turns each chunk into a list of numbers called an embedding, and saves everything to Postgres.",
      "Then build chat. The API looks up the user's tenant, finds the most similar chunks for that tenant only, and streams an answer back piece by piece, sending the sources first so the page can show them as the text appears.",
      "All of this runs on a fake model and a fake embedder that always give the same output for the same input. That keeps it free and makes tests reliable. The last piece is a tiny web page with an upload form, a status line and a chat box.",
    ],
    deepDive: [
      {
        heading: "Project layout and the local stack",
        body: "Use one Python package with clear modules: routers for HTTP, services for business logic, adapters for storage, queue and model, and a worker entry point. The API and the worker run from the same image with different commands, which keeps their models and settings in sync.\n\nPrerequisites: Docker with Compose, Python 3.12 or newer, and about 2 GB of free memory. The pgvector/pgvector image ships Postgres with the extension available; your first Alembic migration runs CREATE EXTENSION IF NOT EXISTS vector. Settings come from environment variables through pydantic-settings, with MODEL_PROVIDER=fake as the default. Expected evidence after docker compose up: /healthz returns 200 and /readyz returns 200 once Postgres and Redis answer.",
        bullets: ["app/routers: documents, jobs, chat, health", "app/services: ingestion, retrieval, chat", "app/adapters: storage, queue, model, embedder", "app/worker.py: the job loop", "Same image, two commands: uvicorn and python -m app.worker"],
      },
      {
        heading: "Upload, ingestion and job status",
        body: "The upload route reads the file in a streaming way and rejects it with 413 once it passes the size limit, then checks the type against an allowlist such as PDF, plain text and Markdown. It writes the file to tenants/{tenant}/docs/{document_id}, then in one transaction inserts the document and a queued job. Only after the commit does it push the job ID to Redis.\n\nIf the API crashes between commit and enqueue, the job would wait forever. A small sweeper fixes that: every minute it re-enqueues queued jobs older than a few minutes, and moves running jobs whose lease has expired back to queued. The worker claims jobs with a conditional UPDATE, upserts chunks, and marks the job succeeded, or failed with a safe error code after the last attempt.",
        visual: {
          type: "cycle",
          title: "Job retry loop in the worker",
          steps: [
            { label: "queued", detail: "Row committed; job ID on the queue" },
            { label: "running", detail: "Claimed by one worker; lease starts" },
            { label: "Retryable error", detail: "Timeout or crash; attempts below the limit" },
            { label: "Back off", detail: "Sweeper re-queues after the lease or delay" },
          ],
        },
      },
      {
        heading: "Tenant-aware retrieval with a deterministic embedder",
        body: "The fake embedder lowercases text, splits it into words, hashes each word into one of 256 slots and normalises the vector to length one. Texts that share words score close under cosine distance, which is enough to test the whole pipeline without a real model. Store embedding_version with every chunk, so that switching to a real embedder later means re-indexing into a new version rather than mixing incompatible vectors.\n\nRetrieval runs one query: filter by tenant_id and the requested document IDs, order by cosine distance to the question vector, limit k. Drop results above a distance threshold; if none remain, use the no-source path. Add an HNSW index on the embedding column with vector_cosine_ops once you have more than a few thousand chunks.",
        bullets: ["Same question, same vector, same results every run", "embedding_version on every chunk", "Filter first, then order by distance", "Threshold decides the no-source path"],
      },
      {
        heading: "Streaming chat with citations and cancellation",
        body: "The chat route returns a StreamingResponse with media type text/event-stream. Its async generator sends citation events first, then delta events as the model yields text, then complete. Each event is two lines, event and data, followed by a blank line. Add Cache-Control: no-cache, and X-Accel-Buffering: no if Nginx sits in front.\n\nWhen the browser aborts, the server cancels the task running the generator, and CancelledError appears at the next await. Catch it in a try and finally block: mark the message cancelled with the partial text, close the provider stream, and re-raise. A provider failure after retries becomes an error event, and the message is saved as failed. The browser uses fetch with an AbortController, because the built-in EventSource only supports GET.",
      },
      {
        heading: "The fake model, the real adapter and the minimal UI",
        body: "Define one ModelClient protocol with a stream method that takes the question and chunks and yields text pieces plus usage. The fake implementation builds an answer from the first sentence of each chunk, adds [n] markers that match the citation numbers, and yields it word by word. It can also fail on purpose: FAKE_MODEL_FAILURES=429,timeout makes the first two calls fail, which drives the failure tests.\n\nA real provider adapter is optional and usually paid; it reads its key from settings and maps provider errors to your own retryable and fatal types. If no key is set, the app falls back to the fake model and logs that once at startup. The UI is a single static page served by FastAPI: an upload form, a job status line that polls, and a chat box that renders events.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Fake model versus a real provider adapter",
        columns: [
          { title: "Fake model (default)", points: ["Free and offline", "Same output for the same input", "Failure modes on demand", "Answers built from chunk text only"] },
          { title: "Real provider (optional)", points: ["Usually paid per token", "Output varies between runs", "Real 429s, timeouts and outages", "Needs a key from the secret store"] },
        ],
      },
    ],
    examples: [
      {
        title: "A deterministic fake model with failure injection",
        explanation: "Step 1: the chat service calls model.stream(question, chunks). Step 2: with FAKE_MODEL_FAILURES unset, the fake yields a cited answer built from the chunks, one word at a time. Step 3: with FAKE_MODEL_FAILURES=429, the first call raises a retryable error, and the retry wrapper's second call succeeds. Step 4: a test asserts the trace shows two attempts and the stream ends with complete.",
        code: {
          lang: "python",
          code: "class FakeModel:\n    def __init__(self, failures: list[str]):\n        self.failures = list(failures)  # e.g. [\"429\", \"timeout\"]\n\n    async def stream(self, question: str, chunks: list[Chunk]):\n        if self.failures:\n            kind = self.failures.pop(0)\n            raise ProviderRetryable(kind)\n        if not chunks:\n            yield \"I could not find this in your documents.\"\n            return\n        parts = [f\"{c.text.split('.')[0]} [{i}].\" for i, c in enumerate(chunks, 1)]\n        for word in \" \".join(parts).split(\" \"):\n            yield word + \" \"",
        },
      },
      {
        title: "The chat stream with cancellation handling",
        explanation: "Prerequisites: retrieval and the model adapter work in isolation. Step 1: the route resolves the user through the auth dependency and retrieves chunks for that tenant. Step 2: the generator sends citations, then deltas. Step 3: if the browser aborts, CancelledError lands at an await, the finally block saves the partial message as cancelled, and the error re-raises so the server cleans up. Evidence: the messages table shows status cancelled with partial content.",
        code: {
          lang: "python",
          code: "def sse(event, data): return f\"event: {event}\\ndata: {json.dumps(data)}\\n\\n\"\nasync def events(msg, chunks, model, question):\n    status = \"failed\"\n    try:\n        for n, c in enumerate(chunks, 1):\n            yield sse(\"citation\", {\"n\": n, \"chunk_id\": c.id, \"document_id\": c.document_id})\n        async for piece in model.stream(question, chunks):\n            msg.content += piece\n            yield sse(\"delta\", {\"text\": piece})\n        status = \"complete\"; yield sse(\"complete\", {\"message_id\": msg.id})\n    except asyncio.CancelledError:\n        status = \"cancelled\"\n        raise\n    finally:\n        await save_message(msg, status)",
        },
      },
    ],
    cheatSheet: [
      "docker compose up -d --build, then alembic upgrade head, then seed both tenants",
      "First migration: CREATE EXTENSION IF NOT EXISTS vector",
      "Commit document and job rows, then enqueue the job ID",
      "Claim jobs with UPDATE ... WHERE status = 'queued'; check rowcount",
      "Sweeper re-queues stale queued jobs and expired running leases",
      "SSE event = event line + data line + blank line; media type text/event-stream",
      "Browser: fetch + AbortController for POST streams; EventSource is GET only",
      "MODEL_PROVIDER=fake by default; FAKE_MODEL_FAILURES drives failure tests",
    ],
    quiz: [
      {
        q: "Why does the API push the job ID to Redis only after the database commit?",
        options: ["Redis is faster after a commit", "So a worker never receives an ID whose row does not exist yet", "Because Redis cannot store IDs", "To avoid needing a sweeper"],
        answer: 1,
        why: "If the worker reads the ID before the commit, it finds no job row; commit first, then enqueue, and a sweeper covers the gap.",
      },
      {
        q: "What does the fake embedder need to guarantee for tests to be useful?",
        options: ["The same text always gives the same vector", "Vectors are 1536 numbers long", "It calls a real model on Fridays", "It never returns similar vectors"],
        answer: 0,
        why: "Determinism makes retrieval results and eval scores repeatable.",
      },
      {
        q: "Why does the browser use fetch rather than EventSource for chat?",
        options: ["EventSource is deprecated", "fetch is faster", "EventSource cannot parse JSON", "EventSource only supports GET, and chat is a POST with a body"],
        answer: 3,
        why: "The question goes in a POST body, so the page reads the SSE stream from a fetch response.",
      },
      {
        q: "Where should the partial message be saved when the client disconnects mid-stream?",
        options: ["Nowhere, it is lost", "In the browser's local storage", "In a finally block, with status cancelled", "In the Redis queue"],
        answer: 2,
        why: "finally runs on cancellation too, so the server records an honest final state before re-raising.",
      },
      {
        q: "What is embedding_version for?",
        options: ["Keeping vectors from different embedders apart during re-indexing", "Counting how often a chunk is retrieved", "Encrypting the vector", "Choosing the SSE event type"],
        answer: 0,
        why: "Vectors from different models are not comparable, so queries must use one version at a time.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write GET /jobs/{job_id} so it returns 404 when the job belongs to another tenant.",
        hint: "Filter by both id and tenant_id from the current user in one query.",
        solution: "@router.get(\"/jobs/{job_id}\", response_model=JobOut)\nasync def get_job(job_id: str, user: User = Depends(current_user),\n                  db: AsyncSession = Depends(get_db)):\n    job = await db.scalar(\n        select(Job).where(Job.id == job_id, Job.tenant_id == user.tenant_id))\n    if job is None:\n        raise HTTPException(status_code=404, detail=\"Not found\")\n    return job",
      },
      {
        level: "medium",
        task: "Write a deterministic hashing embedder that returns a normalised 256-number vector.",
        hint: "Use hashlib, not Python's built-in hash, which changes between runs for strings.",
        solution: "import hashlib, math, re\n\ndef embed(text: str, dims: int = 256) -> list[float]:\n    vec = [0.0] * dims\n    for word in re.findall(r\"[a-z0-9]+\", text.lower()):\n        h = int(hashlib.sha256(word.encode()).hexdigest(), 16)\n        vec[h % dims] += 1.0\n    norm = math.sqrt(sum(v * v for v in vec)) or 1.0\n    return [v / norm for v in vec]",
      },
      {
        level: "hard",
        task: "Write the sweeper query that re-queues running jobs whose lease expired, and fails them after 3 attempts.",
        hint: "Use updated_at as the lease start and a CASE on attempts; return the IDs to enqueue.",
        solution: "UPDATE jobs\nSET status = CASE WHEN attempts >= 3 THEN 'failed' ELSE 'queued' END,\n    error_code = CASE WHEN attempts >= 3 THEN 'lease_expired' ELSE error_code END,\n    updated_at = now()\nWHERE status = 'running'\n  AND updated_at < now() - interval '5 minutes'\nRETURNING id, status;\n-- enqueue the returned ids whose status is 'queued'",
      },
    ],
    faq: [
      { q: "Do I need MinIO, or is a local folder enough?", a: "A local folder behind a storage adapter is enough for the capstone. MinIO is useful if you want to test S3-style calls before deploying." },
      { q: "Which Redis queue library should I use?", a: "Any simple option works, such as arq, RQ, or a plain Redis list with BLMOVE. What matters is that job state lives in Postgres and processing is idempotent." },
      { q: "Can I use a real model instead of the fake one?", a: "Yes, behind the same adapter, but it usually costs money and makes outputs vary. Keep the fake as the default for tests and evals." },
      { q: "Why not run ingestion inside the upload request with BackgroundTasks?", a: "Background tasks die with the process and have no retry or status. A queue plus a job table survives restarts and lets you scale workers separately." },
    ],
  },

  "fastapi-backend-capstone/ai-api-capstone-release": {
    plain: [
      "A working demo is not yet a finished service. In this last step you prove it works, show how it behaves when something breaks, and leave everything another engineer needs to run, change or remove it.",
      "Proving it means running the automated tests and the evaluation set and saving their real output. The tests check correctness, such as tenant isolation. The evaluation set checks quality, such as whether answers cite the right document.",
      "Then you break something on purpose. For example, you make the fake model refuse the first two calls, or you stop the worker halfway through a job. You record what the user saw, what the logs and traces showed, and how the system recovered.",
      "Finally, you write down how to upgrade the database safely and how to roll back, and you either deploy to the cloud or describe the deployment in enough detail to do it. Every deployment comes with a teardown list, so nothing keeps running and costing money by accident.",
    ],
    deepDive: [
      {
        heading: "Running tests and the eval set",
        body: "Run pytest against the Compose stack so database integration is real. Use dependency_overrides to swap auth for test users from each tenant and to inject the fake model with chosen failures. Use with TestClient(app) as client so the lifespan runs and pools open and close as in production.\n\nThe eval runner loads the JSON cases, calls the API as each case's tenant, and scores four things separately: retrieval recall (was the expected chunk in the top k), citation accuracy (do the cited chunks match), no-source correctness (did unanswerable questions get the fixed message), and canary leaks (must be zero). It also records latency percentiles and token usage. Save the output as JSON in the repo with the commit hash, so later changes can be compared.",
        bullets: ["pytest -q for correctness", "Evals score retrieval, citations, no-source and leaks separately", "Canary leaks must be exactly zero", "Save results with the commit hash"],
      },
      {
        heading: "Demonstrating a failure and recovery",
        body: "Pick two drills. First, a retryable provider error: start the API with FAKE_MODEL_FAILURES=429,429 and send a chat request. Expect the retry wrapper to wait with jitter, succeed on the third attempt, and the trace to show three model spans. Then set three failures with a retry limit of two and expect an error event with retryable true and a message saved as failed.\n\nSecond, a worker crash: upload a document, then run docker compose kill worker while the job is running. The job stays running until its lease expires, the sweeper moves it back to queued, and when you start the worker again it finishes. Evidence: the job's attempts went from 1 to 2, the chunk count is the same as a clean run, and no duplicates exist.",
        visual: {
          type: "sequence",
          title: "Worker crash and recovery drill",
          actors: ["Operator", "Worker", "Sweeper", "Postgres"],
          messages: [
            { from: 1, to: 3, label: "Claim job: running, attempts 1" },
            { from: 0, to: 1, label: "docker compose kill worker" },
            { from: 2, to: 3, label: "Lease expired: set queued" },
            { from: 0, to: 1, label: "docker compose start worker" },
            { from: 1, to: 3, label: "Claim job: running, attempts 2" },
            { from: 1, to: 3, label: "Upsert chunks; succeeded" },
          ],
        },
      },
      {
        heading: "Capturing a redacted trace",
        body: "Instrument the API and worker with OpenTelemetry so one chat request produces a trace with spans for auth, retrieval, each model attempt and the stream. Export locally to the console or to a Jaeger container. Before sharing, redact: keep span names, durations, status, request and job IDs, tenant ID, chunk IDs, token counts and attempt numbers; remove question and answer text, chunk text, user emails and any headers.\n\nThe safest redaction is never recording sensitive values in the first place. Set only safe attributes in your own spans, and turn off any instrumentation option that captures request bodies or headers. Then the trace you hand over is the same one production would keep.",
      },
      {
        heading: "Migration and rollback checklist",
        body: "Treat each schema change as expand and contract. The expand release adds new tables, nullable columns or indexes that the old code ignores. Code that uses them ships next. Only a later release drops what is no longer used. That way the previous image can always run against the current schema, so rolling back is just redeploying the old image.\n\nRun alembic upgrade head as a separate release step before the new version takes traffic. Create large indexes concurrently so writes are not blocked; in Alembic that means running the operation outside a transaction. Test every downgrade on a copy of the data, but plan to roll forward with a fix rather than downgrade a production database that already holds new data.",
        bullets: ["Back up or snapshot before migrating", "Expand first, contract in a later release", "alembic upgrade head as its own step", "Readiness stays red until migrations succeed", "Rollback = previous image, schema left in place"],
      },
      {
        heading: "Cloud deployment design and teardown",
        body: "A managed deployment usually costs money, so a written design is an acceptable deliverable. One mapping: the API and worker as containers on a managed container service such as Google Cloud Run or Azure Container Apps; managed PostgreSQL with pgvector, such as Cloud SQL for PostgreSQL or Azure Database for PostgreSQL flexible server; a managed Redis for the queue; object storage for uploads; secrets from the platform's secret manager. The worker must keep running to pull jobs, so check how your platform handles always-on background containers.\n\nWrite a teardown list in the reverse order of creation: services, database, Redis, bucket, secrets, service accounts and DNS records. Locally, docker compose down -v removes the containers and volumes. Afterwards, check the billing page for anything still running.",
        visual: {
          type: "layers",
          title: "One managed deployment design",
          layers: [
            { label: "Edge", detail: "HTTPS load balancer or the platform's built-in TLS" },
            { label: "API containers", detail: "Readiness on /readyz; scales on requests" },
            { label: "Worker containers", detail: "Always running; scales on queue depth" },
            { label: "Data services", detail: "Managed Postgres with pgvector, managed Redis, object storage" },
            { label: "Platform", detail: "Secret manager, logs, traces, budget alerts" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "The handover package",
        root: "Capstone deliverables",
        children: [
          { label: "Design", children: ["Architecture and request sequence", "Request and ingestion diagrams", "State ownership table"] },
          { label: "Code and stack", children: ["Reproducible Compose stack", "Seed script for two tenants", "Deterministic fake model"] },
          { label: "Contract", children: ["Sample payloads", "Sample SSE events", "Error codes"] },
          { label: "Evidence", children: ["Test and eval output", "Failure drill notes", "Redacted trace"] },
          { label: "Operations", children: ["Migration and rollback checklist", "Cloud deployment design", "Teardown list"] },
        ],
      },
    ],
    examples: [
      {
        title: "Reading the eval results",
        explanation: "Step 1: run the eval runner after seeding both tenants. Step 2: read each metric on its own. Recall of 0.95 means one expected chunk was missed; inspect that case's chunking before touching prompts. Step 3: citation accuracy matches recall, so the fake model cites what it retrieves. Step 4: canary leaks are zero, which is the only acceptable value. Step 5: commit the file with the code version so the next change can be compared. The numbers below are example output from synthetic fixtures.",
        code: {
          lang: "json",
          code: "{\n  \"commit\": \"3f2a91c\",\n  \"cases\": 20,\n  \"retrieval_recall_at_5\": 0.95,\n  \"citation_accuracy\": 0.95,\n  \"no_source_correct\": \"6/6\",\n  \"canary_leaks\": 0,\n  \"latency_ms\": {\"p50\": 42, \"p95\": 118},\n  \"tokens\": {\"input\": 8120, \"output\": 1430},\n  \"failed_cases\": [\"contoso-07\"]\n}",
        },
      },
      {
        title: "A redacted trace of a retried chat request",
        explanation: "Step 1: start the API with FAKE_MODEL_FAILURES=429 and console span export. Step 2: send one chat request as a contoso user. Step 3: read the trace. Retrieval took 9 ms and returned three chunks; the first model attempt failed with 429; the retry after a jittered back-off succeeded. Step 4: confirm the redaction: IDs, timings and counts are present, but no question text, chunk text or email appears.",
        code: {
          lang: "text",
          code: "trace 7c1e...  request_id=req_91b2  tenant=t_contoso  user=u_3f (hashed)\n  POST /chat                     612 ms  OK\n    auth.verify                    3 ms  OK\n    retrieval.search               9 ms  OK   k=5 hits=3 embedding_version=fake-v1\n    model.stream attempt=1         4 ms  ERROR provider.status=429 retryable=true\n    retry.backoff                410 ms\n    model.stream attempt=2       170 ms  OK   input_tokens=402 output_tokens=31\n    sse.send                     178 ms  OK   events=citation:3 delta:31 complete:1",
        },
      },
    ],
    cheatSheet: [
      "Use with TestClient(app) as client so lifespan startup and shutdown run in tests",
      "app.dependency_overrides swaps auth and the model for test doubles",
      "Score recall, citation accuracy, no-source handling and canary leaks separately",
      "FAKE_MODEL_FAILURES=429,429 drives the retry drill; docker compose kill worker drives the crash drill",
      "Trace attributes: IDs, timings, counts, status; never prompts, chunks or headers",
      "Migrations: expand, deploy code, contract later; rollback = previous image",
      "Run alembic upgrade head as its own release step",
      "Teardown: docker compose down -v locally; reverse creation order in the cloud",
    ],
    quiz: [
      {
        q: "Why use with TestClient(app) as client in tests?",
        options: ["It makes requests asynchronous", "It runs the lifespan, so startup and shutdown code executes", "It disables validation", "It connects to production"],
        answer: 1,
        why: "Using TestClient as a context manager triggers the app's lifespan events.",
      },
      {
        q: "After killing the worker mid-job, what evidence shows a correct recovery?",
        options: ["The job is deleted", "Attempts went up by one and chunk counts match a clean run", "The document was uploaded twice", "The API returned 500"],
        answer: 1,
        why: "The retry happened once and idempotent upserts left no duplicate chunks.",
      },
      {
        q: "Which change is safe to ship in the same release as the code that stops using a column?",
        options: ["Dropping the column", "Renaming the column", "Changing the column's type", "Nothing; drop it in a later release"],
        answer: 3,
        why: "Keeping the old column lets the previous release still run if you roll back.",
      },
      {
        q: "What is the safest way to keep user content out of traces?",
        options: ["Delete traces after a day", "Encrypt the trace file", "Never set sensitive values as span attributes in the first place", "Only share traces in private chats"],
        answer: 2,
        why: "Data that was never recorded cannot leak from any exporter or backend.",
      },
      {
        q: "What must a deployment plan include besides the deploy steps?",
        options: ["A teardown list for every resource created", "A list of team birthdays", "The production database password", "Screenshots of the IDE"],
        answer: 0,
        why: "Without teardown, demo resources keep running and keep costing money.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the teardown checklist for both the local stack and a cloud deployment of the capstone.",
        hint: "Reverse the order of creation, and include anything that bills even when idle.",
        solution: "Local:\n1. docker compose down -v   (containers, network, volumes)\n2. Delete the local uploads folder and .env file\nCloud (reverse creation order):\n1. Delete API and worker services\n2. Delete managed Postgres instance (after a final export if needed)\n3. Delete managed Redis instance\n4. Delete the storage bucket and its objects\n5. Delete secrets, service accounts and DNS records\n6. Check the billing page and budget alerts",
      },
      {
        level: "medium",
        task: "Write a pytest that sets the fake model to fail once with 429 and asserts the chat stream still ends with a complete event.",
        hint: "Override the model dependency with a FakeModel configured with one failure, then read the stream lines.",
        solution: "def test_chat_recovers_from_one_429(client, as_user):\n    as_user(tenant=\"contoso\")\n    app.dependency_overrides[get_model] = lambda: FakeModel(failures=[\"429\"])\n    with client.stream(\"POST\", \"/chat\", json={\"question\": \"Hotel limit?\"}) as r:\n        lines = [l for l in r.iter_lines() if l.startswith(\"event:\")]\n    app.dependency_overrides.pop(get_model)\n    assert lines[-1] == \"event: complete\"\n    assert \"event: error\" not in lines",
      },
      {
        level: "hard",
        task: "Plan an expand and contract migration that renames documents.filename to original_name with no downtime and a safe rollback at every step.",
        hint: "Add the new column, write to both, backfill, switch reads, then drop the old column in a later release.",
        solution: "Release 1 (expand): add original_name NULL; code writes both columns\nRelease 1 job: backfill original_name = filename in batches\nRelease 2: code reads original_name, still writes both\nRelease 3 (contract): stop writing filename\nRelease 4: drop filename; set original_name NOT NULL\nRollback at any step = previous image; every schema it needs still exists",
      },
    ],
    faq: [
      { q: "Do I have to deploy to the cloud to finish the capstone?", a: "No. A real deployment costs money, so a written design with the service mapping, secrets, probes, migrations and a teardown list is an acceptable deliverable." },
      { q: "What eval scores count as good enough?", a: "Canary leaks must be zero and no-source cases should all pass. For recall and citations, set a baseline on your fixtures and treat any drop as a regression to investigate." },
      { q: "Should migrations run when the app starts?", a: "Not in production. Several instances would race, and a failed migration should stop the release. Run them as a separate step before the new version takes traffic." },
      { q: "What should I do if a migration fails halfway?", a: "Stop the release, keep the old version serving, and inspect the database state. Prefer a forward fix; downgrade only if you tested it and no new data depends on the change." },
    ],
  },
};

export default extra;
