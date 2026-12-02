import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "rag-corpus-ingestion/rag-support-corpus": {
    summary:
      "A RAG system can only be as good as the documents it searches, so the first job is a small, well-labelled corpus. Every document gets a stable ID, stable section IDs, a version number, a source URI, a visibility label and an effective date. Those fields later let you cite sources, filter by permission, pick the newest rule and delete cleanly.",
    analogy: "A corpus without IDs and versions is like a library with no catalogue: the books are there, but nobody can say which edition you quoted.",
    visuals: [
      {
        type: "tree",
        title: "What one corpus record carries",
        root: "Document KB-0042 v3",
        children: [
          { label: "Identity", children: ["doc_id: KB-0042", "version: 3", "content_hash"] },
          { label: "Provenance", children: ["source_uri", "owner team", "licence or 'synthetic'"] },
          { label: "Access", children: ["visibility: internal", "allowed scopes"] },
          { label: "Time", children: ["effective_from", "effective_to (nullable)"] },
          { label: "Sections", children: ["KB-0042#refund-window", "KB-0042#exceptions"] },
        ],
      },
    ],
    keyPoints: [
      "Use synthetic or properly licensed text only; never copy real customer data into a lab corpus.",
      "IDs must not change when the text changes; the version number changes instead.",
      "Section IDs derived from a slug of the heading give citations that point to a specific passage.",
      "Visibility and effective dates are data, stored next to the text, not rules hidden in code.",
      "A content hash tells you whether a new upload really changed anything.",
    ],
    terms: [
      { term: "Corpus", meaning: "The full set of documents the assistant is allowed to search." },
      { term: "Stable ID", meaning: "An identifier that stays the same across edits, such as KB-0042." },
      { term: "Source URI", meaning: "Where the original lives, for example a file path or wiki URL." },
      { term: "Visibility", meaning: "A label saying which callers may see the document." },
      { term: "Effective date", meaning: "The date from which the document's content applies." },
      { term: "Content hash", meaning: "A fingerprint (for example SHA-256) of the text, used to detect changes." },
    ],
    example: {
      lang: "sql",
      code: "CREATE TABLE documents (\n  doc_id         text NOT NULL,\n  version        int  NOT NULL CHECK (version > 0),\n  title          text NOT NULL,\n  source_uri     text NOT NULL,\n  visibility     text NOT NULL CHECK (visibility IN ('public','internal','billing')),\n  effective_from date NOT NULL,\n  effective_to   date,\n  status         text NOT NULL DEFAULT 'active',\n  content_hash   text NOT NULL,\n  metadata       jsonb NOT NULL DEFAULT '{}',\n  PRIMARY KEY (doc_id, version)\n);",
      caption: "One row per document version. Old versions stay for audit; status marks the current one.",
    },
    pitfalls: [
      "Using the file name or database row number as the ID, so a rename or reload breaks every saved citation.",
      "Overwriting a document in place, which loses the version a past answer was based on.",
      "Leaving visibility out of the first schema and trying to add permissions after retrieval is built.",
    ],
    check: [
      { q: "Why keep version separate from doc_id?", a: "So citations and links stay valid across edits while you can still tell which text an answer used." },
      { q: "What is the effective date used for?", a: "To prefer the rule that applies on the date in question and to spot outdated sources." },
      { q: "Why store visibility on each document?", a: "So retrieval can filter by the caller's scope before any text reaches the model." },
    ],
  },

  "rag-corpus-ingestion/rag-chunks-and-embeddings": {
    summary:
      "Documents are split into chunks small enough to retrieve and quote, then each chunk is turned into an embedding: a list of numbers that places similar meanings close together. Token-window chunking cuts fixed-size pieces with overlap; heading-based chunking follows the document's own structure. Storing the model name and dimension with every embedding lets you change models without mixing incompatible vectors.",
    analogy: "Chunking is cutting a manual into index cards; embedding is pinning each card on a map where cards about similar things sit near each other.",
    visuals: [
      {
        type: "compare",
        title: "Two ways to chunk the same document",
        columns: [
          { title: "Token window", points: ["Fixed size, such as 300 tokens", "Overlap of 10 to 20 percent", "Ignores headings", "Simple and predictable size"] },
          { title: "Heading-based", points: ["One chunk per section", "Keeps a rule and its context together", "Sizes vary a lot", "Long sections need a fallback split"] },
        ],
      },
      {
        type: "flow",
        title: "From section to stored vector",
        steps: [
          { label: "Section", detail: "KB-0042#refund-window, version 3" },
          { label: "Chunk", detail: "Split and count tokens" },
          { label: "Embed", detail: "Model returns N numbers" },
          { label: "Store", detail: "Vector plus model name and dimension" },
          { label: "Index", detail: "HNSW index per model" },
        ],
      },
    ],
    keyPoints: [
      "Chunk IDs should be derived from doc_id, version and section, so the same input always gives the same IDs.",
      "Put the document title and section heading into the chunk text you embed; it adds context a bare paragraph lacks.",
      "Vectors from different models live in different spaces and must never be compared with each other.",
      "In pgvector, HNSW and IVFFlat indexes on the vector type support up to 2,000 dimensions.",
      "Changing the model or dimension means re-embedding every chunk and building a new index before switching reads.",
    ],
    terms: [
      { term: "Chunk", meaning: "A retrievable piece of a document, usually a few hundred tokens." },
      { term: "Token", meaning: "The unit a model counts text in, often part of a word." },
      { term: "Embedding", meaning: "A fixed-length vector of numbers that represents the meaning of text." },
      { term: "Dimension", meaning: "How many numbers each embedding has, fixed by the model." },
      { term: "Overlap", meaning: "Tokens repeated between neighbouring chunks so a sentence is not cut off." },
      { term: "HNSW", meaning: "A graph-based approximate nearest neighbour index offered by pgvector." },
    ],
    example: {
      lang: "sql",
      code: "CREATE EXTENSION IF NOT EXISTS vector;\n\nCREATE TABLE chunk_embeddings (\n  chunk_id  text NOT NULL REFERENCES chunks(chunk_id) ON DELETE CASCADE,\n  model     text NOT NULL,          -- e.g. 'stub-hash-384' or a hosted model name\n  dim       int  NOT NULL,\n  embedding vector(384) NOT NULL,\n  PRIMARY KEY (chunk_id, model)\n);\n\nCREATE INDEX ON chunk_embeddings USING hnsw (embedding vector_cosine_ops);",
      caption: "The dimension is part of the column type, so a 768-dimension model needs a new column or table.",
    },
    pitfalls: [
      "Querying with a vector from a new model against vectors from the old model; results look plausible but are noise.",
      "Chunks so large that the one relevant sentence is diluted, or so small that the rule loses its condition.",
      "Forgetting that heading-based chunks can exceed the embedding model's input limit.",
    ],
    check: [
      { q: "When does heading-based chunking beat a token window?", a: "When documents have clear sections and a rule needs its heading and surrounding sentences to make sense." },
      { q: "Why store the model name with each embedding?", a: "So queries only compare vectors made by the same model, and a migration can run side by side." },
      { q: "What must happen when you switch to a model with a different dimension?", a: "Re-embed all chunks into a new column or table, build its index, test, then switch queries over." },
    ],
  },

  "rag-corpus-ingestion/rag-index-freshness": {
    summary:
      "A RAG index goes stale the moment a source changes, so ingestion must be a repeatable job, not a one-off script. Idempotent upserts mean running the job twice leaves the same result. The job also records parse failures, marks old versions as superseded and makes deleted sources disappear from search while keeping provenance for audit.",
    analogy: "Keeping an index fresh is like restocking a shop shelf: add the new stock, pull expired items and keep the delivery notes.",
    visuals: [
      {
        type: "cycle",
        title: "The ingest loop",
        steps: [
          { label: "Scan sources", detail: "List files with hash and modified time" },
          { label: "Diff", detail: "New, changed, unchanged or deleted" },
          { label: "Parse and chunk", detail: "Failures go to a retry table" },
          { label: "Upsert in a transaction", detail: "New version active, old superseded" },
          { label: "Verify", detail: "Counts, orphans and a sample query" },
        ],
      },
    ],
    keyPoints: [
      "Compare content hashes first; unchanged documents should cost nothing to re-run.",
      "Write a new version, its chunks and embeddings in one transaction, then flip the old version to superseded.",
      "A parse failure must never delete the last good version; record it and keep serving the old one.",
      "Deletion means the source is gone: mark it deleted so retrieval excludes it, and keep a tombstone row.",
      "Every chunk keeps doc_id, version, source URI and ingest run ID, so any answer can be traced back.",
    ],
    terms: [
      { term: "Idempotent", meaning: "Running the same operation again gives the same end state." },
      { term: "Upsert", meaning: "Insert a row, or update it if it already exists (INSERT ... ON CONFLICT)." },
      { term: "Superseded", meaning: "An older version replaced by a newer one; kept but not retrieved." },
      { term: "Tombstone", meaning: "A record that a source was deleted, kept for audit." },
      { term: "Provenance", meaning: "Where a chunk came from: document, version, source and ingest run." },
    ],
    example: {
      lang: "sql",
      code: "INSERT INTO documents (doc_id, version, title, source_uri, visibility,\n                       effective_from, content_hash, status)\nVALUES ($1, $2, $3, $4, $5, $6, $7, 'active')\nON CONFLICT (doc_id, version) DO UPDATE\n  SET content_hash = EXCLUDED.content_hash,\n      status       = 'active'\n  WHERE documents.content_hash IS DISTINCT FROM EXCLUDED.content_hash\n     OR documents.status <> 'active';\n\nUPDATE documents SET status = 'superseded'\n WHERE doc_id = $1 AND version < $2 AND status = 'active';",
      caption: "Run inside one transaction with the chunk writes. A second run with the same input changes nothing.",
    },
    pitfalls: [
      "Deleting old chunks before the new ones are written, leaving a window where the document cannot be found.",
      "Treating a missing file as deleted when the scan itself failed, which wipes the index after a network blip.",
      "Filtering deleted documents in the application only, so a second code path still returns them.",
    ],
    check: [
      { q: "How do you prove an ingest job is idempotent?", a: "Run it twice on the same input and compare row counts and content hashes; nothing should change the second time." },
      { q: "What should happen when a new version fails to parse?", a: "Record the failure with the error and keep the previous good version active." },
      { q: "Why keep a tombstone instead of hard-deleting everything?", a: "So audits can show when and why a source left the index, while retrieval still excludes it." },
    ],
  },
};

export default explainers;
