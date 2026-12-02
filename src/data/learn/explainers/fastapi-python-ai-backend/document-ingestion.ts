import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "document-ingestion/upload-document-contract": {
    summary:
      "An upload endpoint should do as little as possible while the client waits: check the file, store it in object storage, record a document and a job, and answer 202 Accepted. The slow work of reading, chunking and embedding happens later in a worker. The client then polls a job URL to see progress, so a large PDF never ties up a request for minutes.",
    analogy: "It is like handing a parcel in at a post office counter: you get a tracking number at once, and the sorting happens out of sight.",
    visuals: [
      {
        type: "sequence",
        title: "Upload now, process later",
        actors: ["Client", "FastAPI", "Object storage", "Database"],
        messages: [
          { from: 0, to: 1, label: "POST /documents (multipart file)" },
          { from: 1, to: 2, label: "Checked file stored under tenant/doc_id key" },
          { from: 1, to: 3, label: "Insert document and job (queued)" },
          { from: 1, to: 0, label: "202 Accepted + job_id + Location" },
          { from: 0, to: 1, label: "GET /jobs/{job_id} until done" },
        ],
      },
    ],
    keyPoints: [
      "Validate size and type on the server; the browser's content type is only a hint.",
      "Store the bytes in object storage and keep only metadata and the storage key in Postgres.",
      "Generate document and job IDs on the server and return them with 202 Accepted.",
      "Give clients a status URL to poll, and paginate any list of jobs or documents.",
      "Every record carries the tenant ID taken from the auth token, never from the request body.",
    ],
    terms: [
      { term: "Multipart form data", meaning: "The request encoding browsers use to send files; FastAPI needs python-multipart to read it." },
      { term: "UploadFile", meaning: "FastAPI's file parameter type; it spools large files to disk instead of holding them in memory." },
      { term: "Object storage", meaning: "A store for whole files addressed by key, such as S3, Azure Blob Storage, or MinIO locally." },
      { term: "202 Accepted", meaning: "HTTP status meaning the request was taken but the work is not finished yet." },
      { term: "Magic bytes", meaning: "The first bytes of a file that reveal its real format, for example %PDF for a PDF." },
    ],
    example: {
      lang: "python",
      code: "@router.post('/documents', status_code=202)\nasync def upload(file: UploadFile, user: User = Depends(current_user)):\n    if file.size is None or file.size > MAX_BYTES:\n        raise HTTPException(413, 'File too large')\n    head = await file.read(5)\n    if head != b'%PDF-':\n        raise HTTPException(415, 'Only PDF files are accepted')\n    await file.seek(0)\n    doc_id, job_id = uuid4(), uuid4()\n    key = f'{user.tenant_id}/{doc_id}.pdf'\n    await storage.put(key, file.file)\n    await repo.create_document_and_job(user.tenant_id, doc_id, job_id, key)\n    return {'document_id': doc_id, 'job_id': job_id, 'status': 'queued'}",
      caption: "Validate, store, record, answer 202. No parsing or embedding inside the request.",
    },
    pitfalls: [
      "Calling await file.read() on the whole upload and keeping it in memory, which lets one large file exhaust the server.",
      "Trusting the file name or Content-Type header from the client instead of checking the bytes.",
      "Returning 200 with the finished result for slow work, so requests time out behind proxies.",
    ],
    check: [
      { q: "Why return 202 instead of 201 from the upload endpoint?", a: "Because the document is stored but not processed yet; 202 tells the client the work continues and it should poll the job." },
      { q: "Where should the tenant ID on the new document come from?", a: "From the authenticated user or token on the server, not from a form field the client controls." },
      { q: "What does the database keep about the file?", a: "Metadata: IDs, tenant, original name, size, checksum, storage key and status. The bytes live in object storage." },
    ],
  },

  "document-ingestion/durable-ingestion-worker": {
    summary:
      "A worker is a separate process that takes ingestion jobs and runs the slow steps: download, extract, chunk, embed and index. It must survive crashes, retry without creating duplicates, and park jobs that keep failing in a dead-letter state. The hard part is keeping the database and the queue consistent when a crash hits between two writes.",
    analogy: "A good kitchen ticket system: every order is on a ticket, a cook claims one at a time, and a burnt dish goes to a shelf for the manager instead of being cooked forever.",
    visuals: [
      {
        type: "cycle",
        title: "Job states and moves between them",
        steps: [
          { label: "queued", detail: "Created by the API or released after a failure" },
          { label: "running", detail: "Claimed by one worker with a lease" },
          { label: "succeeded or failed", detail: "Success ends; a failure with retries left waits for backoff" },
          { label: "retry scheduled", detail: "attempts + 1, run_after set in the future" },
        ],
      },
      {
        type: "compare",
        title: "Who does what",
        columns: [
          { title: "API process", points: ["Validates and stores the upload", "Writes document and job rows", "Answers fast with 202", "Reads job status for polling"] },
          { title: "Worker process", points: ["Claims one job at a time", "Extracts, chunks and embeds", "Writes chunks in one transaction", "Marks success, retry or dead letter"] },
        ],
      },
    ],
    keyPoints: [
      "Keep the API and the worker as separate processes so slow jobs never block requests.",
      "Store job state in Postgres; claim work with SELECT ... FOR UPDATE SKIP LOCKED or a queue with acknowledgements.",
      "Make every step idempotent: running a job twice must leave the same result as running it once.",
      "Cap attempts and move jobs that keep failing to a dead-letter state with the last error.",
      "Use a transactional outbox so a crash between the database write and the queue publish loses nothing.",
    ],
    terms: [
      { term: "Idempotent", meaning: "Safe to repeat: the second run changes nothing extra." },
      { term: "At-least-once delivery", meaning: "Queues may hand you the same message twice, so handlers must tolerate duplicates." },
      { term: "SKIP LOCKED", meaning: "A Postgres locking option that skips rows other transactions already locked, so workers do not collide." },
      { term: "Dead letter", meaning: "Where messages or jobs go after too many failures, for a person to inspect." },
      { term: "Transactional outbox", meaning: "Write the event to an outbox table in the same transaction as the data, then publish it separately." },
      { term: "Lease", meaning: "A time limit on a claimed job; if the worker dies, the job becomes claimable again." },
    ],
    example: {
      lang: "sql",
      code: "-- Claim one job; concurrent workers skip rows already locked\nUPDATE jobs SET status = 'running', attempts = attempts + 1,\n       lease_until = now() + interval '5 minutes'\nWHERE id = (\n  SELECT id FROM jobs\n  WHERE (status = 'queued' AND run_after <= now())\n     OR (status = 'running' AND lease_until < now())\n  ORDER BY created_at\n  FOR UPDATE SKIP LOCKED\n  LIMIT 1\n)\nRETURNING id, document_id, attempts;",
      caption: "Expired leases make jobs from crashed workers claimable again.",
    },
    pitfalls: [
      "Inserting chunks with plain INSERT on retry, which doubles them; delete-then-insert or upsert by (document_id, version, chunk_index).",
      "Retrying forever on a corrupt file instead of stopping after a fixed number of attempts.",
      "Committing the job row and then publishing to the queue in a separate step with nothing to repair a crash in between.",
    ],
    check: [
      { q: "Why can the same job run twice even with a correct worker?", a: "Queues deliver at least once, and an expired lease after a crash or slow run lets another worker pick the job up." },
      { q: "What does the dead-letter state give you?", a: "A place where a job that kept failing stops retrying and keeps its last error, so a person can inspect and replay it." },
      { q: "How does the outbox pattern fix the crash between the DB write and the queue publish?", a: "The event is stored in the same transaction as the job, and a relay publishes it later, retrying until it succeeds." },
    ],
  },

  "document-ingestion/retrieval-with-citations": {
    summary:
      "Retrieval turns stored documents into small, searchable chunks with embeddings, then finds the chunks closest to a question. With pgvector the chunks, vectors and metadata live in Postgres, so you can filter by tenant in the same query as the similarity search. Each result keeps its source so the answer can cite it, and weak matches lead to an honest low-confidence reply.",
    visuals: [
      {
        type: "flow",
        title: "From file to cited answer",
        steps: [
          { label: "Extract", detail: "Text and page numbers from the file" },
          { label: "Chunk", detail: "Overlapping pieces of a few hundred tokens" },
          { label: "Embed", detail: "One vector per chunk, model version recorded" },
          { label: "Query", detail: "Tenant filter, then nearest chunks" },
          { label: "Cite", detail: "Answer with document, page and chunk IDs" },
        ],
      },
    ],
    keyPoints: [
      "Store chunk text, embedding, tenant ID, document ID, page and embedding model version together.",
      "Apply the tenant filter inside the SQL query, before choosing the top-k results.",
      "Only compare vectors made by the same embedding model and version.",
      "Return provenance (document, page, chunk) with every passage so the UI can show citations.",
      "Set a similarity threshold and say clearly when nothing relevant was found.",
    ],
    terms: [
      { term: "Embedding", meaning: "A list of numbers that represents meaning, so similar text gets nearby vectors." },
      { term: "Chunk", meaning: "A small passage of a document that is embedded and retrieved on its own." },
      { term: "pgvector", meaning: "A Postgres extension that adds a vector type, distance operators and vector indexes." },
      { term: "Top-k", meaning: "The k closest results to the query vector." },
      { term: "HNSW", meaning: "An approximate nearest-neighbour index type in pgvector; fast but can miss some matches." },
      { term: "Provenance", meaning: "Where a passage came from: document, page and chunk, used for citations." },
    ],
    example: {
      lang: "sql",
      code: "-- <=> is cosine distance in pgvector (0 = same direction)\nSELECT c.id, c.document_id, c.page, c.text,\n       1 - (c.embedding <=> $1) AS similarity\nFROM chunks c\nWHERE c.tenant_id = $2\n  AND c.embedding_model = 'embed-v3'\n  AND c.deleted_at IS NULL\nORDER BY c.embedding <=> $1\nLIMIT 5;",
      caption: "Tenant and model filters live in the same query as the vector search.",
    },
    pitfalls: [
      "Fetching the global top-k and filtering by tenant in Python, which can leak data and return too few results.",
      "Mixing vectors from two embedding models in one search, which gives meaningless distances.",
      "Deleting a document but leaving its chunks searchable.",
    ],
    check: [
      { q: "Why filter by tenant in SQL rather than after the search?", a: "So other tenants' chunks never leave the database and the top-k is chosen only from the caller's data." },
      { q: "What should the API do when the best similarity is below the threshold?", a: "Say it found no reliable source and avoid inventing an answer, rather than answering from weak matches." },
      { q: "Why store the embedding model version on each chunk?", a: "So queries only compare vectors from the same model and old chunks can be re-embedded when the model changes." },
    ],
  },
};

export default explainers;
