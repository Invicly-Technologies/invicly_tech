import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "document-ingestion/upload-document-contract": {
    plain: [
      "When someone uploads a document to an AI app, the app has a lot to do: read the file, pull out the text, cut it into pieces and turn each piece into numbers for search. That can take seconds or minutes. If the web request waited for all of it, the browser would sit there and proxies would often cut the connection.",
      "So the upload endpoint does only the quick, safe part. It checks that the file is not too big and really is the type you allow. It saves the file in object storage, which is a service built for storing whole files. It writes two rows in the database: one for the document and one for a job that says the document still needs processing.",
      "Then it answers straight away with status 202 Accepted. That code means: I have your request, but the work is not done. The reply includes a job ID and a link where the client can check progress.",
      "The browser then polls, which means it asks the status link every few seconds. The answer moves from queued to running to succeeded or failed. A separate worker program does the slow work in the background. This split keeps the API fast and lets you retry processing without asking the user to upload again.",
    ],
    deepDive: [
      {
        heading: "Validating size and type without trusting the client",
        body: "FastAPI reads files with UploadFile, which needs the python-multipart package installed. UploadFile spools data to a temporary file once it passes about 1 MB, so it does not hold a big upload in memory. You still need a hard limit. Check file.size against your maximum and return 413 Content Too Large when it is over. Also limit the request body at the proxy (for example client_max_body_size in NGINX), because by the time your code runs the bytes have already arrived.\n\nThe file name and the Content-Type header come from the client and can say anything. Read the first few bytes and compare them to the real signature: %PDF- for PDF, PK for ZIP-based formats such as DOCX. Return 415 Unsupported Media Type for anything else. Never use the original file name as a storage path; it may contain ../ or odd characters. Keep it only as display metadata.",
        visual: {
          type: "tree",
          title: "Checks before a file is accepted",
          root: "Incoming upload",
          children: [
            { label: "Size", children: ["Proxy body limit", "file.size against maximum", "413 when too large"] },
            { label: "Type", children: ["Magic bytes, not the header", "Allowlist of formats", "415 when not allowed"] },
            { label: "Caller", children: ["Authenticated user", "Tenant from the token", "Quota not exceeded"] },
            { label: "Name", children: ["Kept only as metadata", "Never used as a path"] },
          ],
        },
      },
      {
        heading: "Object storage and what goes in the database",
        body: "Large binary files do not belong in Postgres rows. Put the bytes in object storage under a key you build yourself, such as tenant_id/document_id.pdf. Locally you can run MinIO, an S3-compatible server, or simply write to a folder behind the same small storage interface; in the cloud the same interface can wrap Amazon S3 or Azure Blob Storage. Object storage is a paid cloud service, but the local options cost nothing.\n\nThe database row for the document stores the IDs, the tenant, the original name, the size, a SHA-256 checksum, the storage key and a status. The checksum lets you spot the same file uploaded twice. Create the document row and the job row in one transaction so you never have a document with no job or a job with no document.",
        bullets: ["Bytes: object storage", "Facts about the bytes: Postgres", "Server-generated UUIDs for document and job", "Checksum for duplicate detection"],
      },
      {
        heading: "The 202 response and the status contract",
        body: "A good 202 body gives the client everything it needs to continue: the document ID, the job ID, the current status and the URL to poll. Many APIs also set a Location header pointing at GET /jobs/{job_id}. Adding a Retry-After header suggests how many seconds to wait before polling.\n\nThe job resource should have a small, fixed set of status values that clients can switch on: queued, running, succeeded and failed. Include timestamps, the number of attempts and, on failure, a safe error code and message that do not leak internal details. Keep the shape stable so the frontend can show a progress state without guessing.",
      },
      {
        heading: "Paginating jobs and documents",
        body: "A tenant may upload thousands of documents, so GET /documents and GET /jobs must never return everything. Offset pagination (limit and offset) is simple but gets slow on deep pages and can skip or repeat rows when new rows arrive. Cursor pagination is steadier: sort by a unique key such as (created_at, id), return the last value as an opaque cursor, and on the next call ask for rows after it.\n\nAlways cap the page size on the server, for example at 100, whatever the client asks for. Filter by tenant before paging, and put an index on (tenant_id, created_at, id) so each page is a fast index range scan.",
        visual: {
          type: "compare",
          title: "Offset versus cursor pagination",
          columns: [
            { title: "Offset", points: ["?limit=20&offset=40", "Easy to jump to page 3", "Slow on deep pages", "Rows can shift between calls"] },
            { title: "Cursor", points: ["?limit=20&after=opaque-token", "Next and previous only", "Same speed on every page", "Stable while new rows arrive"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Where each piece of upload state lives",
        layers: [
          { label: "Browser", detail: "Selected file, upload progress, job ID to poll" },
          { label: "FastAPI", detail: "Validation and the 202 contract; keeps no state between requests" },
          { label: "Object storage", detail: "The original file bytes under tenant/doc key" },
          { label: "Postgres", detail: "Document and job rows, status, checksum, attempts" },
          { label: "Worker", detail: "Picks up queued jobs and updates their status" },
        ],
      },
    ],
    examples: [
      {
        title: "A user uploads a 3 MB PDF",
        explanation: "Step 1: the browser sends POST /documents as multipart form data with a bearer token. Step 2: FastAPI resolves the user and tenant from the token. Step 3: file.size is 3 MB, under the 20 MB limit, and the first bytes are %PDF-. Step 4: the file is written to tenant-a/7f3c.pdf in MinIO. Step 5: one transaction inserts the document row and a job row with status queued. Step 6: the API answers 202 with the IDs and a Location header. The whole request takes well under a second.",
        code: {
          lang: "bash",
          code: "curl -i -X POST http://localhost:8000/documents \\\n  -H 'Authorization: Bearer <demo-token>' \\\n  -F 'file=@./samples/handbook.pdf;type=application/pdf'\n\n# HTTP/1.1 202 Accepted\n# location: /jobs/2b1e...\n# {\"document_id\":\"7f3c...\",\"job_id\":\"2b1e...\",\"status\":\"queued\"}",
        },
      },
      {
        title: "Polling the job with a cursor-paginated list",
        explanation: "The UI polls GET /jobs/{job_id} every two seconds and stops at succeeded or failed. The documents page lists the tenant's uploads 20 at a time. The server returns next_cursor, built from the last row's created_at and id. The client sends it back as after= to load the next page. If a request asks for limit=500, the server quietly caps it at 100.",
        code: {
          lang: "python",
          code: "@router.get('/documents')\nasync def list_documents(limit: int = Query(20, le=100), after: str | None = None,\n                         user: User = Depends(current_user)):\n    cursor = decode_cursor(after) if after else None\n    rows = await repo.list_documents(user.tenant_id, limit + 1, cursor)\n    page, more = rows[:limit], len(rows) > limit\n    nxt = encode_cursor(page[-1].created_at, page[-1].id) if more else None\n    return {'items': page, 'next_cursor': nxt}",
        },
      },
    ],
    cheatSheet: [
      "pip install python-multipart before using UploadFile or Form in FastAPI.",
      "413 = too large, 415 = unsupported type, 202 = accepted, work continues.",
      "Check magic bytes: %PDF- for PDF, PK for DOCX and other ZIP-based files.",
      "Storage key = tenant_id/document_id.ext; never the client's file name.",
      "Insert the document and job rows in one transaction.",
      "Return job_id plus a Location header pointing at GET /jobs/{id}.",
      "Cap page size on the server and index (tenant_id, created_at, id).",
    ],
    quiz: [
      {
        q: "Why should the upload endpoint not extract and embed the document before replying?",
        options: ["FastAPI cannot read PDFs", "Slow work would hold the request open and risk timeouts", "Embeddings must be created in the browser", "202 responses cannot carry a body"],
        answer: 1,
        why: "Extraction and embedding can take minutes, so they belong in a background worker while the API answers fast.",
      },
      {
        q: "A client sends a file named report.pdf with Content-Type application/pdf, but its first bytes are MZ. What should happen?",
        options: ["Accept it because the header says PDF", "Rename it to report.exe and store it", "Reject it with 415 because the bytes are not a PDF", "Accept it and let the worker decide"],
        answer: 2,
        why: "The name and header are client claims; the magic bytes show it is not a PDF.",
      },
      {
        q: "Where should the tenant ID for a new document come from?",
        options: ["The authenticated user resolved on the server", "A tenant_id form field", "The file name", "A query string parameter"],
        answer: 0,
        why: "Anything the client sends can be changed, so tenancy must come from the verified identity.",
      },
      {
        q: "What is the main advantage of cursor pagination over offset pagination?",
        options: ["It lets users jump to any page number", "It needs no index", "It returns all rows at once", "It stays fast and stable as rows are added"],
        answer: 3,
        why: "A cursor continues after a known key, so deep pages stay fast and new rows do not shift results.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the JSON body and headers your POST /documents endpoint returns, and list the four job status values a client may see.",
        hint: "Think about what the client needs to keep going without another lookup.",
        solution: "Status: 202 Accepted\nLocation: /jobs/2b1e...\nRetry-After: 2\n{\"document_id\": \"7f3c...\", \"job_id\": \"2b1e...\", \"status\": \"queued\"}\nJob statuses: queued, running, succeeded, failed",
      },
      {
        level: "medium",
        task: "Add a size check and a magic-byte check to an UploadFile endpoint that allows PDF and DOCX up to 20 MB. Test it with a real PDF and a renamed text file.",
        hint: "Read a few bytes, compare, then seek back to 0 before storing.",
        solution: "MAX = 20 * 1024 * 1024\nSIGS = {b'%PDF-': 'pdf', b'PK\\x03\\x04': 'docx'}\nif file.size is None or file.size > MAX:\n    raise HTTPException(413, 'File too large')\nhead = await file.read(5)\nkind = next((k for sig, k in SIGS.items() if head.startswith(sig)), None)\nif kind is None:\n    raise HTTPException(415, 'Only PDF or DOCX')\nawait file.seek(0)\n# Evidence: the PDF gets 202; notes.txt renamed to notes.pdf gets 415",
      },
      {
        level: "hard",
        task: "Make uploads safe to retry: if the same tenant uploads a file with the same SHA-256 checksum, return the existing document and job instead of creating new ones.",
        hint: "A unique index on (tenant_id, sha256) plus ON CONFLICT handles races between two parallel uploads.",
        solution: "CREATE UNIQUE INDEX documents_tenant_sha ON documents (tenant_id, sha256);\n\nINSERT INTO documents (id, tenant_id, sha256, storage_key, name)\nVALUES ($1, $2, $3, $4, $5)\nON CONFLICT (tenant_id, sha256) DO NOTHING\nRETURNING id;\n-- No row returned: SELECT the existing document and its latest job,\n-- delete the object you just stored, and return 202 with the old IDs.",
      },
    ],
    faq: [
      { q: "Should I use 201 Created or 202 Accepted for uploads?", a: "Use 201 when the resource is complete when you reply. If processing continues in the background, 202 is clearer because it tells the client to check back." },
      { q: "Can I store uploaded files directly in Postgres?", a: "Postgres can hold binary data in a bytea column, but large files bloat backups and slow queries. Object storage is cheaper and built for it; keep the key in Postgres." },
      { q: "How often should the client poll the job?", a: "Every one to five seconds is typical for interactive uploads, with a growing delay for long jobs. Honour a Retry-After header if the server sends one." },
      { q: "Do I need S3 or Azure to follow along?", a: "No. Run MinIO in Docker, or write to a local folder behind the same storage interface, and swap in a cloud store later." },
    ],
  },

  "document-ingestion/durable-ingestion-worker": {
    plain: [
      "After the upload, someone still has to do the real work: read the file, pull out the text, split it into chunks and create embeddings. That job goes to a worker, a separate program that runs in the background and takes jobs one at a time.",
      "Things go wrong. The worker can crash halfway. The embedding service can be down. A file can be broken. A durable worker is one that copes with all of this. It records what state every job is in, so after a restart it knows what to pick up again.",
      "Retries are normal, so the work must be idempotent. That word means doing it twice gives the same result as doing it once. If a job saves chunks and then crashes, the retry must not save a second copy of every chunk.",
      "Some jobs will never succeed, such as a corrupt PDF. Retrying them forever wastes money and blocks other work. After a fixed number of attempts, the job moves to a dead-letter state, a parking place where a person can look at the error and decide what to do.",
    ],
    deepDive: [
      {
        heading: "A queue in Postgres or a separate broker",
        body: "You can build the queue on the jobs table itself. Workers claim a row with SELECT ... FOR UPDATE SKIP LOCKED, which locks the row for this transaction and makes other workers skip it instead of waiting. This needs nothing beyond Postgres, keeps job state and data in one place and is plenty for many thousands of jobs per hour.\n\nA separate broker such as RabbitMQ, Redis Streams, Amazon SQS or Azure Service Bus adds higher throughput, routing and built-in dead-letter queues. The cost is a second system whose state must be kept in step with the database. Whichever you pick, delivery is at least once: a message can arrive twice, so the handler must be idempotent.",
        bullets: ["Postgres queue: one system, transactional, simple", "Broker: more throughput and features, one more thing to run", "Both: at-least-once delivery", "Both: need leases or visibility timeouts"],
      },
      {
        heading: "Making each step idempotent",
        body: "Write the pipeline so every step can run again safely. Derive IDs from stable inputs: a chunk's key is (document_id, embedding_version, chunk_index), not a random UUID per attempt. Replace instead of append: in one transaction, delete the chunks for this document and version, then insert the new set. Or upsert with INSERT ... ON CONFLICT DO UPDATE.\n\nCheck before expensive calls. If chunks for this checksum and embedding version already exist, skip the embedding call and just mark the job done. Store the result of each stage (extracted text, chunk list) so a retry can resume from the last finished stage instead of starting over.",
        visual: {
          type: "flow",
          title: "Pipeline with safe checkpoints",
          steps: [
            { label: "Claim job", detail: "Lease for five minutes" },
            { label: "Extract text", detail: "Skip if text for this checksum exists" },
            { label: "Chunk", detail: "Stable chunk_index for each piece" },
            { label: "Embed", detail: "Batch calls; retry 429 and 5xx with backoff" },
            { label: "Replace chunks", detail: "Delete and insert in one transaction" },
            { label: "Mark succeeded", detail: "Same transaction as the chunks" },
          ],
        },
      },
      {
        heading: "Retries, backoff and the dead-letter path",
        body: "Classify failures. Temporary ones, such as a timeout or a 503 from the embedding provider, are worth retrying. Permanent ones, such as a password-protected PDF, are not. For temporary failures, set run_after to now plus an exponential delay with random jitter (for example 10 s, 40 s, 160 s, each plus up to 50 percent) so retries do not all arrive together.\n\nWhen attempts reach the maximum, or the error is permanent, set status to dead_letter and save the error code and a short message. Expose these jobs in an admin view or a metric. A replay action resets attempts and status to queued after someone fixes the cause.",
      },
      {
        heading: "Crashes between the database and the queue",
        body: "With a separate broker, the API must both insert the job row and publish a message. If it commits the row and crashes before publishing, the job is never processed. If it publishes first and the commit fails, the worker gets a job that does not exist.\n\nThe transactional outbox fixes this. In the same transaction as the document and job rows, insert a row into an outbox table. A small relay process reads unsent outbox rows, publishes them and marks them sent. If the relay crashes after publishing but before marking, the message goes out twice, which is fine because consumers are idempotent. A periodic sweeper that requeues jobs stuck in queued or with expired leases is a useful second safety net.",
        visual: {
          type: "sequence",
          title: "Transactional outbox",
          actors: ["API", "Postgres", "Outbox relay", "Queue"],
          messages: [
            { from: 0, to: 1, label: "BEGIN; insert document, job, outbox row; COMMIT" },
            { from: 2, to: 1, label: "Read unsent outbox rows" },
            { from: 2, to: 3, label: "Publish job message" },
            { from: 2, to: 1, label: "Mark outbox row sent" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "How to treat each failure",
        root: "Job failed",
        children: [
          { label: "Temporary", children: ["Timeout", "429 rate limit", "503 from provider"] },
          { label: "Permanent", children: ["Corrupt or encrypted file", "Unsupported format", "Document deleted"] },
          { label: "Worker crash", children: ["Lease expires", "Another worker reclaims"] },
          { label: "Out of attempts", children: ["Status dead_letter", "Alert and manual replay"] },
        ],
      },
    ],
    examples: [
      {
        title: "A worker crashes in the middle of embedding",
        explanation: "Step 1: worker A claims job 42 with a five-minute lease and attempts = 1. Step 2: it extracts text and has embedded half the chunks when the container is killed. Nothing was committed, because chunks are written in one transaction at the end. Step 3: five minutes later the lease expires. Step 4: worker B claims job 42, attempts = 2. Step 5: B finds extracted text for this checksum and reuses it, embeds all chunks, replaces them in one transaction and marks the job succeeded. The tenant sees one copy of each chunk.",
      },
      {
        title: "A minimal worker loop with a dead-letter path",
        explanation: "The loop claims one job, runs it and records the outcome. Temporary errors schedule a retry with backoff and jitter. Permanent errors or too many attempts go to dead_letter. The sleep when idle keeps the loop from hammering the database.",
        code: {
          lang: "python",
          code: "async def run_worker():  # MAX_ATTEMPTS = 5 in settings\n    while True:\n        job = await repo.claim_next_job()\n        if job is None:\n            await asyncio.sleep(1); continue\n        try:\n            await ingest(job)          # idempotent pipeline\n            await repo.mark_succeeded(job.id)\n        except TemporaryError as e:\n            if job.attempts >= MAX_ATTEMPTS:\n                await repo.mark_dead_letter(job.id, str(e))\n            else:\n                await repo.schedule_retry(job.id, backoff_with_jitter(job.attempts))\n        except PermanentError as e:\n            await repo.mark_dead_letter(job.id, str(e))",
        },
      },
    ],
    cheatSheet: [
      "Claim jobs with SELECT ... FOR UPDATE SKIP LOCKED LIMIT 1.",
      "Use a lease (lease_until) so jobs from crashed workers are reclaimed.",
      "Chunk key = (document_id, embedding_version, chunk_index), not a random UUID.",
      "Write chunks and mark the job succeeded in the same transaction.",
      "Backoff with jitter: base * 4^attempt plus a random extra.",
      "Permanent error or max attempts reached: status dead_letter, keep the error.",
      "Outbox: write the event with the data; a relay publishes it later.",
    ],
    quiz: [
      {
        q: "What does SKIP LOCKED do when two workers claim jobs at the same time?",
        options: ["Both get the same job", "The second worker waits until the first finishes", "The second worker skips the locked row and takes the next one", "Postgres raises a deadlock error"],
        answer: 2,
        why: "SKIP LOCKED ignores rows already locked by another transaction instead of blocking on them.",
      },
      {
        q: "Your worker inserts chunks with a new random UUID on each attempt. What goes wrong on a retry?",
        options: ["Nothing, UUIDs are unique", "Duplicate chunks appear in search results", "The retry is skipped", "The job moves to dead letter"],
        answer: 1,
        why: "Without a stable key or replace step, each attempt adds another copy of every chunk.",
      },
      {
        q: "Which failure should go straight to the dead-letter state?",
        options: ["A password-protected PDF the extractor cannot open", "A 429 from the embedding provider", "A network timeout", "A worker restart during deployment"],
        answer: 0,
        why: "A permanent problem will fail the same way every time, so retrying only wastes resources.",
      },
      {
        q: "What problem does the transactional outbox solve?",
        options: ["Slow vector search", "Uploads larger than the limit", "Choosing the embedding model", "Losing a queue message when the process crashes after the database commit"],
        answer: 3,
        why: "The message is saved with the data in one transaction and published later, so a crash cannot lose it.",
      },
      {
        q: "Why add random jitter to retry delays?",
        options: ["To make logs harder to read", "So many failed jobs do not all retry at the same moment", "Because Postgres requires it", "To skip the dead-letter path"],
        answer: 1,
        why: "Spreading retries out avoids a burst that hits a recovering provider all at once.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Draw the job states for your pipeline and list which status change each component (API, worker, sweeper, admin) is allowed to make.",
        hint: "Only one component should create jobs; only workers should mark them done.",
        solution: "API: creates job as queued\nWorker: queued -> running; running -> succeeded | queued (retry) | dead_letter\nSweeper: running with expired lease -> queued\nAdmin: dead_letter -> queued (replay, attempts reset)",
      },
      {
        level: "medium",
        task: "Run two worker processes against the same Postgres jobs table with 20 queued jobs. Prove that no job is processed twice and every job finishes.",
        hint: "Log the worker name and job ID; afterwards count rows per job in the log and query the statuses.",
        solution: "# terminal 1 and 2\nWORKER=a python -m app.worker\nWORKER=b python -m app.worker\n# evidence\nSELECT status, count(*) FROM jobs GROUP BY status;  -- succeeded | 20\ngrep claimed worker-*.log | awk '{print $NF}' | sort | uniq -d  # prints nothing\n# cleanup: stop both workers, TRUNCATE jobs, chunks",
      },
      {
        level: "hard",
        task: "Simulate a crash between committing the job row and publishing to a queue, then add an outbox table and relay so the job is still processed.",
        hint: "Raise an exception right after commit to simulate the crash; then move the publish into a relay loop.",
        solution: "CREATE TABLE outbox (id bigserial PRIMARY KEY, topic text NOT NULL,\n  payload jsonb NOT NULL, sent_at timestamptz);\n-- API transaction: insert document, job and outbox(topic='ingest', payload={job_id})\n-- relay loop:\nSELECT id, payload FROM outbox WHERE sent_at IS NULL\n  ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 50;\n-- publish each, then UPDATE outbox SET sent_at = now() WHERE id = ANY($1);\n-- Evidence: after the simulated crash, the relay still publishes the job\n-- and the worker processes it once.",
      },
    ],
    faq: [
      { q: "Do I need Celery, RabbitMQ or Kafka for this?", a: "Not to start. A Postgres jobs table with SKIP LOCKED is durable and transactional. Move to a broker when throughput or routing needs outgrow it." },
      { q: "Can I use FastAPI BackgroundTasks instead of a worker?", a: "BackgroundTasks run in the same process after the response, so a restart loses them and they share the API's CPU. They suit small chores like sending an email, not durable ingestion." },
      { q: "What is the difference between a lease and a lock?", a: "A row lock lasts only while the transaction is open. A lease is a timestamp column, so a job can stay claimed across several short transactions and still be reclaimed if the worker dies." },
      { q: "How many retries are reasonable?", a: "Three to five attempts with exponential backoff covers most temporary outages. After that, a person should look at the dead-letter job." },
    ],
  },

  "document-ingestion/retrieval-with-citations": {
    plain: [
      "Retrieval is how an AI app finds the parts of your documents that answer a question. Instead of sending a whole manual to the model, you send only the few passages that matter. The model then answers from those passages and says where each fact came from.",
      "To make this work, documents are cut into chunks, short passages of a few hundred words or less. Each chunk goes through an embedding model, which turns text into a long list of numbers. Texts with similar meaning get similar lists. A question gets an embedding too, and you look for the chunks whose numbers are closest.",
      "pgvector is a Postgres extension that stores these number lists and finds the nearest ones quickly. Because everything sits in Postgres, one query can say: only chunks from this tenant, only from documents that still exist, and closest to this question.",
      "Each chunk remembers where it came from: which document, which page, which position. That is its provenance. The answer can then show citations a person can check. When even the best match is a poor fit, the honest reply is that the documents do not cover the question.",
    ],
    deepDive: [
      {
        heading: "Extracting and chunking text",
        body: "Extraction pulls plain text out of a file. For PDFs, libraries such as pypdf return text per page, so record the page number as you go. Scanned PDFs contain only images and need OCR, which is a separate, slower step. Clean up repeated headers, footers and broken hyphenation before chunking.\n\nChunking decides what a search result looks like. Chunks that are too large blur several topics into one vector; chunks that are too small lose context. A common start is 300 to 800 tokens with 10 to 20 percent overlap, splitting on headings and paragraphs where possible. Keep the chunk's heading path, such as Handbook > Leave > Parental, as metadata. Treat these numbers as a starting point and measure retrieval quality on your own questions.",
        visual: {
          type: "compare",
          title: "Three ways to chunk",
          columns: [
            { title: "Fixed size", points: ["Every N tokens with overlap", "Simple and predictable", "May cut sentences in half", "Good first baseline"] },
            { title: "Structure aware", points: ["Split on headings and paragraphs", "Keeps ideas together", "Chunk sizes vary", "Needs clean extraction"] },
            { title: "Page based", points: ["One or two chunks per page", "Easy page citations", "Pages mix topics", "Fine for short forms"] },
          ],
        },
      },
      {
        heading: "Storing embeddings with versions",
        body: "Create the extension once with CREATE EXTENSION vector, then add a column such as embedding vector(1024), where the number matches your embedding model's dimensions. Store the model name and a version beside it. Vectors from different models live in different spaces, so comparing them gives nonsense.\n\nWhen you change models, do not overwrite in place. Write new chunks under the new embedding_version, backfill in the worker, switch queries to the new version, then delete the old rows. For speed on larger tables, add an HNSW index with the operator class that matches your distance, for example vector_cosine_ops for the <=> operator. Without an index pgvector does an exact scan, which is accurate and fine for small tenants.",
        bullets: ["<-> L2 distance, <=> cosine distance, <#> negative inner product", "HNSW: fast approximate search, ef_search tunes recall", "Exact scan: no index, perfect recall, slower", "One embedding_version per query"],
      },
      {
        heading: "Filter by tenant before top-k",
        body: "Put the tenant filter in the WHERE clause of the same query that orders by distance. Never fetch the global top 5 and drop other tenants' rows in Python: that can return other tenants' text into your process and often leaves you with zero results.\n\nApproximate indexes add a twist. An HNSW scan finds a candidate set first and Postgres applies the WHERE filter afterwards, so a small tenant may get fewer than k rows. Options include raising hnsw.ef_search, turning on iterative index scans (pgvector 0.8.0 and later, hnsw.iterative_scan), a partial index per large tenant, or partitioning the chunks table by tenant. Small tenants are often best served by an exact scan using a B-tree index on tenant_id.",
      },
      {
        heading: "Provenance, low confidence and deletion",
        body: "Return each passage with its chunk ID, document ID, title, page and similarity score. Number the passages in the prompt and ask the model to cite those numbers; then map the numbers back to provenance on the server and drop any citation that does not match a passage you sent.\n\nDecide what low confidence means. If the best similarity is under a threshold you tuned on test questions, skip the model call or ask it to say the documents do not cover the topic. Optional reranking, a second model that scores each question and passage pair, can improve ordering before you cut to the final few passages.\n\nDeletion must be real. Mark the document deleted, exclude it in every query at once, then remove its chunks and stored file in the worker.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "A chat question answered with citations",
        actors: ["Client", "FastAPI", "Postgres + pgvector", "Model"],
        messages: [
          { from: 0, to: 1, label: "POST /chat with question" },
          { from: 1, to: 3, label: "Embed the question" },
          { from: 1, to: 2, label: "Top 5 chunks WHERE tenant_id = caller" },
          { from: 2, to: 1, label: "Chunks with doc, page, similarity" },
          { from: 1, to: 3, label: "Prompt with numbered passages" },
          { from: 3, to: 1, label: "Answer citing [1] and [3]" },
          { from: 1, to: 0, label: "Answer plus citation list" },
        ],
      },
    ],
    examples: [
      {
        title: "Setting up a chunks table in pgvector",
        explanation: "This schema keeps tenant, provenance and model version next to each vector. The HNSW index speeds up cosine search, and the B-tree index supports exact scans and deletes for one tenant or document. pgvector is free and runs in the pgvector/pgvector Docker image for local work.",
        code: {
          lang: "sql",
          code: "CREATE EXTENSION IF NOT EXISTS vector;\nCREATE TABLE chunks (\n  id bigserial PRIMARY KEY,\n  tenant_id uuid NOT NULL,\n  document_id uuid NOT NULL,\n  embedding_version text NOT NULL,\n  chunk_index int NOT NULL,\n  page int,\n  text text NOT NULL,\n  embedding vector(1024) NOT NULL,\n  UNIQUE (document_id, embedding_version, chunk_index)\n);\nCREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);\nCREATE INDEX ON chunks (tenant_id, document_id);",
        },
      },
      {
        title: "Answering or declining with a threshold",
        explanation: "Tenant A asks about parental leave. The search returns five chunks; the best similarity is 0.82, above the 0.55 threshold tuned on test questions, so the passages go to the model with numbers. Later tenant A asks about the office car park, which no document covers. The best similarity is 0.31, so the API returns a no-source reply without calling the model. Tenant B's car park policy is never considered, because the query only sees tenant A's rows.",
        code: {
          lang: "python",
          code: "hits = await repo.search(tenant_id, query_vec, version=EMBED_VERSION, k=5)\nif not hits or hits[0].similarity < MIN_SIMILARITY:\n    return ChatAnswer(text='I could not find this in your documents.',\n                      citations=[], confidence='low')\npassages = [f'[{i}] {h.text}' for i, h in enumerate(hits, start=1)]\nanswer = await model.answer(question, passages)\ncited = [hits[n - 1] for n in answer.cited if 1 <= n <= len(hits)]\nreturn ChatAnswer(text=answer.text, citations=[c.provenance() for c in cited])",
        },
      },
    ],
    cheatSheet: [
      "CREATE EXTENSION vector; then a column such as embedding vector(1024).",
      "Operators: <-> L2, <=> cosine distance, <#> negative inner product.",
      "Index: USING hnsw (embedding vector_cosine_ops) to match <=>.",
      "Start chunks at 300 to 800 tokens with 10 to 20 percent overlap, then measure.",
      "WHERE tenant_id = $caller goes in the same query as ORDER BY distance.",
      "Store embedding_version and never compare vectors across versions.",
      "Return chunk ID, document ID, page and score for each citation.",
      "Below the similarity threshold: say no source was found.",
    ],
    quiz: [
      {
        q: "In pgvector, which operator matches an HNSW index built with vector_cosine_ops?",
        options: ["<->", "<#>", "<=>", "@>"],
        answer: 2,
        why: "<=> is cosine distance, and the index operator class must match the operator used in ORDER BY.",
      },
      {
        q: "Why is fetching the global top 5 and filtering by tenant in Python a bad idea?",
        options: ["Python is slower than SQL at sorting", "It can pull other tenants' text into your process and return too few results", "pgvector forbids LIMIT without WHERE", "It breaks the embedding model"],
        answer: 1,
        why: "Tenant isolation and a full top-k both need the filter inside the query.",
      },
      {
        q: "You switch to a new embedding model. What is the safe approach?",
        options: ["Write new chunks under a new embedding_version, backfill, then switch queries", "Overwrite the embedding column in place while queries run", "Keep both and search across them together", "Only embed new documents with the new model"],
        answer: 0,
        why: "Versioned rows let you backfill and switch over without mixing incompatible vectors.",
      },
      {
        q: "The best match for a question has a low similarity score. What should the API do?",
        options: ["Pick a random chunk", "Answer from the model's general knowledge without saying so", "Return HTTP 500", "Reply that the documents do not cover the question"],
        answer: 3,
        why: "An honest low-confidence reply is better than an answer built on irrelevant passages.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a chunk record for one passage of a synthetic handbook with every field you need for tenant filtering, citations and re-embedding.",
        hint: "Think: who owns it, where it came from, which model made the vector.",
        solution: "{\n  \"tenant_id\": \"tenant-a\",\n  \"document_id\": \"7f3c...\",\n  \"title\": \"Contoso staff handbook\",\n  \"page\": 12,\n  \"chunk_index\": 34,\n  \"heading_path\": \"Leave > Parental\",\n  \"embedding_version\": \"embed-v3\",\n  \"text\": \"Staff may take up to ...\"\n}",
      },
      {
        level: "medium",
        task: "Load the same synthetic document for two tenants, then show that a query for tenant A never returns tenant B's chunks, even with a question that matches B's text best.",
        hint: "Give tenant B a unique phrase and search for it as tenant A.",
        solution: "-- run in the pgvector/pgvector Docker image with a fake embedder\nSELECT tenant_id, text FROM chunks\nWHERE tenant_id = 'tenant-a' AND embedding_version = 'fake-v1'\nORDER BY embedding <=> :query_vec LIMIT 5;\n-- Evidence: every row shows tenant-a; B's unique phrase never appears\n-- Cleanup: DELETE FROM chunks WHERE tenant_id IN ('tenant-a','tenant-b');",
      },
      {
        level: "hard",
        task: "Implement document deletion so search results stop including the document immediately and its chunks and file are removed by the worker afterwards.",
        hint: "Use a soft delete flag that every query checks, then a cleanup job.",
        solution: "-- 1. API: mark deleted and queue cleanup in one transaction\nUPDATE documents SET deleted_at = now() WHERE id = $1 AND tenant_id = $2;\nINSERT INTO jobs (kind, document_id, status) VALUES ('delete', $1, 'queued');\n-- 2. Search joins documents and checks d.deleted_at IS NULL\n-- 3. Worker: DELETE FROM chunks WHERE document_id = $1;\n--    storage.delete(key); DELETE FROM documents WHERE id = $1;\n-- Evidence: search excludes it at once; chunk count reaches 0 after the job",
      },
    ],
    faq: [
      { q: "Do I need a separate vector database?", a: "Not for most apps. pgvector keeps vectors next to your relational data, so tenant filters and deletes are ordinary SQL. Dedicated vector stores help mainly at very large scale." },
      { q: "How many chunks should I send to the model?", a: "Three to eight is a common range. More passages cost tokens and can distract the model; measure answer quality with your own test questions." },
      { q: "What similarity threshold should I use?", a: "There is no universal number; it depends on the embedding model and your content. Collect questions with known answers and pick the score that separates relevant from irrelevant matches." },
      { q: "Is reranking required?", a: "No. It is an optional second pass that often improves the final ordering, at the cost of extra latency and another model call." },
    ],
  },
};

export default extra;
