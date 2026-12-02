import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "rag-corpus-ingestion/rag-support-corpus": {
    plain: [
      "Retrieval-augmented generation, or RAG, means the assistant looks up relevant documents first and then answers using them. The set of documents it may look in is called the corpus. If the corpus is messy, out of date or unlabelled, no clever search or prompt can fix the answers that come out.",
      "For this path you build a small corpus for a fictional company, Contoso, whose support team answers questions about refunds, invoices and accounts. You write 10 to 20 short documents yourself, so there are no copyright or privacy problems. Real customer emails or tickets never go into a lab corpus.",
      "Each document gets an ID that never changes, such as KB-0042. When someone edits it, the ID stays and the version number goes up. Each heading inside it gets a section ID, such as KB-0042#refund-window. Later, an answer can cite exactly that section, and you can always find which version it came from.",
      "Two more labels matter. Visibility says who may read the document, for example public, internal or billing. The effective date says from when the content applies. A refund rule that changed on 1 March should not be quoted for a question about February, and a billing-only page should never reach a support agent.",
    ],
    deepDive: [
      {
        heading: "Writing a synthetic corpus that tests something",
        body: "A useful lab corpus is small but tricky on purpose. Write documents that overlap, so retrieval has to choose. Include two versions of the same policy with different effective dates, so you can test freshness. Add one billing-only document with a unique phrase, so you can test that permissions hold. Add a page full of error codes, which keyword search should find and vector search may miss.\n\nKeep the source files in Git as Markdown with a small front matter block at the top. Git then gives you history and review for free, and the ingest job reads the same files on every machine. If you use licensed text instead, record the licence in the metadata and check that it allows storing and quoting.",
        bullets: ["10 to 20 documents, 2 to 6 sections each", "At least one document with two dated versions", "At least one billing-only canary document", "One page of exact codes and product names", "Licence field: synthetic, or the real licence name"],
      },
      {
        heading: "Choosing IDs that survive edits",
        body: "Document IDs should be assigned once by a person or a counter and written into the file, not computed from the title or file name. Titles change and files move; the ID must not. Section IDs can be derived from a slug of the heading, such as refund-window, because a heading change usually means the meaning changed too. If you need sections to survive heading edits, store an explicit anchor in the source.\n\nThe full address of a passage is then doc_id, version and section_id. Chunk IDs built later extend that, for example KB-0042:v3:refund-window:0. Because every part is deterministic, re-running ingestion on the same files produces the same IDs, which is what makes upserts and citation checks possible.",
        visual: {
          type: "layers",
          title: "Address of a quotable passage",
          layers: [
            { label: "Chunk", detail: "KB-0042:v3:refund-window:0" },
            { label: "Section", detail: "refund-window (slug of the heading)" },
            { label: "Version", detail: "3, increases on every content change" },
            { label: "Document", detail: "KB-0042, assigned once, never reused" },
          ],
        },
      },
      {
        heading: "Modelling the tables",
        body: "Store one row per document version in a documents table with a composite primary key of doc_id and version. Keep title, source URI, visibility, effective_from, an optional effective_to, a status (active, superseded or deleted) and a SHA-256 content hash. Put flexible extras such as owner team or product line in a jsonb metadata column, but keep anything you filter on often as a real column with a CHECK constraint.\n\nA sections table holds doc_id, version, section_id, heading, ordinal and body, with a foreign key to documents. Later modules add chunks and embeddings that point to sections. Copy visibility and status onto chunks too, so the retrieval query can filter without extra joins, and keep them in sync inside the ingest transaction.",
        bullets: ["documents: PRIMARY KEY (doc_id, version)", "sections: PRIMARY KEY (doc_id, version, section_id)", "CHECK constraints on visibility and status", "jsonb for optional metadata only"],
      },
      {
        heading: "Effective dates and visibility as data",
        body: "Effective dates answer the question: which rule applied on a given day? effective_from is required; effective_to is empty while the rule is current. When version 4 starts on 1 March, version 3 gets effective_to set to 28 February. A query about a date picks the version whose range contains that date, and a query about today picks the one with no end date.\n\nVisibility is deliberately coarse in this path: public, internal and billing. A caller's scopes come from their verified identity, and retrieval keeps only rows whose visibility is in that list. Keeping the label as a column, rather than as logic in code, means the database, tests and audits all read the same truth.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "From a Markdown file to corpus rows",
        steps: [
          { label: "Read file", detail: "kb/refunds.md in Git" },
          { label: "Parse front matter", detail: "doc_id, version, visibility, dates" },
          { label: "Split by heading", detail: "One section per H2" },
          { label: "Hash content", detail: "SHA-256 of the body" },
          { label: "Insert rows", detail: "documents and sections tables" },
        ],
      },
    ],
    examples: [
      {
        title: "A source file with front matter",
        explanation: "Contoso's refund policy changed on 1 March 2026. Step 1: copy the old file to keep history in Git, or simply edit it and let Git track the change. Step 2: bump version from 3 to 4 and set effective_from to 2026-03-01. Step 3: keep doc_id KB-0042 unchanged. Step 4: commit. The ingest job will see a new hash and a new version, add version 4 and end version 3 the day before.",
        code: {
          lang: "markdown",
          code: "---\ndoc_id: KB-0042\nversion: 4\ntitle: Refund policy\nsource_uri: kb/refunds.md\nvisibility: internal\neffective_from: 2026-03-01\nlicence: synthetic\n---\n\n## Refund window\nCustomers can request a refund within 30 days of purchase.\n\n## Exceptions\nAnnual plans are refunded pro rata after 30 days.",
        },
      },
      {
        title: "Parsing it into rows in Python",
        explanation: "Prerequisites: Python 3.12 and the PyYAML package. Step 1: split the file at the front matter markers. Step 2: load the YAML into a dictionary. Step 3: split the body on level-two headings and slugify each heading into a section ID. Step 4: hash the body. Expected evidence: printing the result shows KB-0042, version 4 and two section IDs, refund-window and exceptions. Running it twice prints identical output.",
        code: {
          lang: "python",
          code: "import hashlib, re, yaml\n\ndef parse(text: str) -> dict:\n    _, front, body = text.split(\"---\\n\", 2)\n    meta = yaml.safe_load(front)\n    parts = re.split(r\"^## (.+)$\", body, flags=re.M)[1:]\n    sections = [\n        {\"section_id\": re.sub(r\"[^a-z0-9]+\", \"-\", h.lower()).strip(\"-\"),\n         \"heading\": h, \"body\": b.strip()}\n        for h, b in zip(parts[0::2], parts[1::2])\n    ]\n    meta[\"content_hash\"] = hashlib.sha256(body.encode()).hexdigest()\n    return {**meta, \"sections\": sections}",
        },
      },
    ],
    cheatSheet: [
      "Document address: doc_id + version + section_id; chunk IDs extend it",
      "Never derive doc_id from a title or file name; assign it once",
      "Bump version on every content change; keep old versions for audit",
      "effective_to stays NULL while a version is current",
      "Visibility values in this path: public, internal, billing",
      "SHA-256 content hash detects real changes cheaply",
      "Synthetic text only in labs; record the licence for anything else",
    ],
    quiz: [
      {
        q: "A writer renames refunds.md to refund-policy.md without changing the text. What should change in the corpus?",
        options: ["The doc_id", "The version number", "Only the source_uri", "Every section ID"],
        answer: 2,
        why: "The content and identity are the same; only the location moved.",
      },
      {
        q: "Which field lets the assistant prefer the refund rule that applied on 15 February?",
        options: ["visibility", "effective_from and effective_to", "content_hash", "source_uri"],
        answer: 1,
        why: "The effective date range says when each version's content applied.",
      },
      {
        q: "Why include one billing-only canary document in a lab corpus?",
        options: ["To test that permission filtering really hides it", "To make the corpus larger", "To test chunk sizes", "To speed up embeddings"],
        answer: 0,
        why: "A unique, restricted document gives a clear signal if it ever leaks to the wrong scope.",
      },
      {
        q: "What is the main job of the content hash?",
        options: ["Encrypting the document", "Choosing the visibility", "Ranking search results", "Detecting whether the text actually changed"],
        answer: 3,
        why: "Comparing hashes lets ingestion skip unchanged documents and spot real edits.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write three synthetic Contoso documents in Markdown with front matter: one public, one internal, one billing-only. Give each a stable doc_id and two sections.",
        hint: "Use the front matter fields from the worked example and level-two headings for sections.",
        solution: "kb/getting-started.md  doc_id KB-0001  visibility public\nkb/refunds.md          doc_id KB-0042  visibility internal\nkb/chargebacks.md      doc_id KB-9001  visibility billing\nEach file: version 1, effective_from 2026-01-01,\nlicence synthetic, two '## ' sections.\nPut a unique phrase such as 'canary-chargeback-77' in KB-9001.",
      },
      {
        level: "medium",
        task: "Create the documents and sections tables in a local PostgreSQL database with constraints that reject an unknown visibility and a duplicate section.",
        hint: "Use a composite primary key and a CHECK constraint. Run PostgreSQL in Docker if you do not have it installed.",
        solution: "docker run -d --name kb-db -e POSTGRES_PASSWORD=example -p 5432:5432 pgvector/pgvector:pg17\n-- in psql: create documents as in the explainer, then:\nCREATE TABLE sections (\n  doc_id text, version int, section_id text,\n  heading text NOT NULL, ordinal int NOT NULL, body text NOT NULL,\n  PRIMARY KEY (doc_id, version, section_id),\n  FOREIGN KEY (doc_id, version) REFERENCES documents\n);\n-- Evidence: inserting visibility 'secret' fails the CHECK.\n-- Cleanup: docker rm -f kb-db",
      },
      {
        level: "hard",
        task: "Add version 2 of KB-0042 starting 2026-03-01 and write a query that returns the version in force on any given date.",
        hint: "Set effective_to on version 1 in the same transaction, and use a date range condition.",
        solution: "BEGIN;\nUPDATE documents SET effective_to = DATE '2026-02-28', status = 'superseded'\n WHERE doc_id = 'KB-0042' AND version = 1;\nINSERT INTO documents (doc_id, version, title, source_uri, visibility,\n  effective_from, content_hash)\nVALUES ('KB-0042', 2, 'Refund policy', 'kb/refunds.md', 'internal',\n  DATE '2026-03-01', 'sha256-of-new-body');\nCOMMIT;\nSELECT version FROM documents WHERE doc_id = 'KB-0042'\n  AND effective_from <= $1 AND (effective_to IS NULL OR effective_to >= $1);",
      },
    ],
    faq: [
      { q: "Can I use real company documents for practice?", a: "Only if you are allowed to store and process them and they contain no personal data. Synthetic documents are safer and let you design the tricky cases you want to test." },
      { q: "Why not store everything in one jsonb column?", a: "You can, but fields you filter on, such as visibility and status, are easier to constrain, index and audit as real columns." },
      { q: "How many documents does a useful lab corpus need?", a: "Ten to twenty short documents are enough if they include overlapping topics, dated versions and a restricted canary." },
    ],
  },

  "rag-corpus-ingestion/rag-chunks-and-embeddings": {
    plain: [
      "A whole document is usually too long to hand to a model, and most of it is irrelevant to any one question. So we cut documents into chunks: pieces of a few hundred tokens. A token is the unit models count text in, roughly three quarters of an English word on average.",
      "There are two common ways to cut. A token window takes a fixed number of tokens, then starts the next chunk a little before the end of the last one, so no sentence is lost at the edge. Heading-based chunking makes one chunk per section, following the document's own structure.",
      "Each chunk is then turned into an embedding. An embedding model reads the text and returns a list of numbers, for example 384 or 1536 of them. Texts with similar meaning get similar lists. Search then becomes finding the stored lists closest to the question's list.",
      "Every embedding model makes its own kind of list. Numbers from one model cannot be compared with numbers from another, even if the lengths match. That is why each stored embedding records which model made it, and why switching models means re-embedding everything.",
    ],
    deepDive: [
      {
        heading: "Token window versus heading-based chunks",
        body: "Token-window chunking is simple: count tokens, cut every N, overlap by 10 to 20 percent. Every chunk is a similar size, which makes the context budget predictable. The cost is that a cut can separate a rule from its condition, such as a refund limit from the sentence saying it only applies to annual plans.\n\nHeading-based chunking respects the author's structure, so a section like Exceptions stays whole. Support articles often have short, focused sections, which suits this well. The weak spots are very short sections that lack context and very long ones that exceed the embedding model's input limit. A practical hybrid is: chunk by heading, then split any section over the limit with a token window, and prefix every chunk with its document title and heading.",
        bullets: ["Typical window: 200 to 500 tokens with 10 to 20 percent overlap", "Prefix chunks with title and heading before embedding", "Split oversize sections with a token window", "Measure both strategies on the same question set"],
      },
      {
        heading: "Storing vectors in pgvector",
        body: "pgvector adds a vector type to PostgreSQL. A column declared vector(384) only accepts 384 numbers, which protects you from mixing dimensions by accident. Distance operators compare vectors: <-> is Euclidean distance, <=> is cosine distance and <#> is negative inner product. Many embedding models return vectors normalized to length 1, and for those all three give the same ordering.\n\nWithout an index, a query compares the question with every row, which is exact and fine for a few thousand chunks. For more, add an approximate index. HNSW builds a graph and usually gives better speed and recall; IVFFlat builds faster and uses less memory. The index must use the operator class that matches your query operator, such as vector_cosine_ops for <=>.",
        bullets: ["vector type: up to 16,000 dimensions stored", "HNSW and IVFFlat on vector: up to 2,000 dimensions", "halfvec can index up to 4,000 dimensions", "Exact scan is fine for a small lab corpus"],
      },
      {
        heading: "Versioning embeddings so a model change is safe",
        body: "Treat an embedding as derived data with its own version: chunk_id, model name and dimension. When you change model, nothing about the source documents changed, but every vector is now incompatible. The safe migration runs side by side. Create a new column or table for the new model, fill it in the background, build its index, run your retrieval evaluation on both, and only then switch the query to the new model. Keep the old vectors until the switch has proven itself, then drop them.\n\npgvector also lets one untyped vector column hold several dimensions, with a partial expression index per model that casts to the right size. That keeps one table but needs care in every query to filter by model.",
        visual: {
          type: "flow",
          title: "Switching embedding models without downtime",
          steps: [
            { label: "Add store", detail: "New table or column for model B" },
            { label: "Backfill", detail: "Embed all chunks with model B" },
            { label: "Index", detail: "Build HNSW for model B" },
            { label: "Evaluate", detail: "Compare recall@k for A and B" },
            { label: "Switch reads", detail: "Queries use model B" },
            { label: "Retire A", detail: "Drop old vectors later" },
          ],
        },
      },
      {
        heading: "A deterministic stub for local labs",
        body: "Hosted embedding APIs cost money per token and need an account, and local models need a download and some memory. For the labs, a stub embedder is enough: hash each word into one of 384 buckets, count, and normalize the vector. It is not smart, so synonyms will not match, but it is fully deterministic, free and fast, which makes tests repeatable.\n\nThe stub is also a good teacher. Because it only knows words, it shows exactly where real semantic embeddings add value. When you later plug in a real model, optional and possibly paid, only the embed function and the model name change; the tables, IDs and migration steps stay the same.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Chunk size trade-offs",
        root: "Chunk size",
        children: [
          { label: "Too small (under 100 tokens)", children: ["Loses conditions and context", "More rows and vectors", "Answers need many chunks"] },
          { label: "Balanced (200 to 500 tokens)", children: ["One idea per chunk", "Predictable budget"] },
          { label: "Too large (over 1,000 tokens)", children: ["Relevant sentence diluted", "Fewer chunks fit the budget", "May exceed model input limit"] },
        ],
      },
    ],
    examples: [
      {
        title: "A deterministic stub embedder",
        explanation: "Step 1: lower-case the text and split it into words. Step 2: hash each word with SHA-256 so the result does not change between runs (Python's built-in hash does change). Step 3: add one to the bucket the hash picks. Step 4: divide by the vector length so it has length 1. Expected evidence: embedding the same text twice gives identical lists, and two texts sharing many words get a cosine similarity close to 1.",
        code: {
          lang: "python",
          code: "import hashlib, math, re\n\nDIM = 384\n\ndef embed(text: str) -> list[float]:\n    vec = [0.0] * DIM\n    for word in re.findall(r\"[a-z0-9-]+\", text.lower()):\n        h = int(hashlib.sha256(word.encode()).hexdigest(), 16)\n        vec[h % DIM] += 1.0\n    norm = math.sqrt(sum(v * v for v in vec)) or 1.0\n    return [v / norm for v in vec]",
        },
      },
      {
        title: "Heading-first chunking with a size fallback",
        explanation: "Contoso's Exceptions section is 900 tokens, over the 500 limit. Step 1: create one chunk per section. Step 2: any section longer than the limit is split into windows of 400 with 60 overlap. Step 3: each chunk gets the title and heading as a prefix and an ID ending in a sequence number. For simplicity, words stand in for tokens here; use the answer model's tokenizer in real code.",
        code: {
          lang: "python",
          code: "def chunk_section(doc: dict, sec: dict, limit=500, size=400, overlap=60):\n    words = sec[\"body\"].split()\n    if len(words) <= limit:\n        windows = [words]\n    else:\n        step = size - overlap\n        windows = [words[i:i + size] for i in range(0, len(words), step)]\n    prefix = f\"{doc['title']} > {sec['heading']}\\n\"\n    for n, w in enumerate(windows):\n        yield {\n            \"chunk_id\": f\"{doc['doc_id']}:v{doc['version']}:{sec['section_id']}:{n}\",\n            \"text\": prefix + \" \".join(w),\n        }",
        },
      },
    ],
    cheatSheet: [
      "Chunk ID = doc_id:vVERSION:section_id:n, deterministic on every run",
      "Typical chunk: 200 to 500 tokens, 10 to 20 percent overlap",
      "pgvector operators: <-> L2, <=> cosine distance, <#> negative inner product",
      "Index opclass must match the operator, e.g. vector_cosine_ops for <=>",
      "HNSW/IVFFlat index on vector: max 2,000 dimensions; halfvec: 4,000",
      "Never compare vectors from two different embedding models",
      "New model: backfill, index, evaluate, then switch reads",
    ],
    quiz: [
      {
        q: "You switch from a 384-dimension model to a 768-dimension model. What must happen to existing chunks?",
        options: ["Nothing; pgvector converts them", "Pad the old vectors with zeros", "Re-embed every chunk with the new model", "Only re-embed new documents"],
        answer: 2,
        why: "Vectors from different models live in different spaces, so all chunks need new embeddings.",
      },
      {
        q: "Which pgvector operator returns cosine distance?",
        options: ["<=>", "<->", "<#>", "@@"],
        answer: 0,
        why: "<=> is cosine distance; <-> is Euclidean and <#> is negative inner product. @@ is full text search.",
      },
      {
        q: "What is the main risk of a plain token window with no overlap?",
        options: ["Chunks become too large", "A sentence or condition can be cut in half at a boundary", "Embeddings get more dimensions", "Headings are duplicated"],
        answer: 1,
        why: "Fixed cuts ignore sentence and section boundaries, so overlap reduces lost context.",
      },
      {
        q: "Why prefix each chunk with the document title and heading before embedding?",
        options: ["To make chunks unique for the primary key", "To meet a pgvector requirement", "To reduce token count", "To give a short paragraph the context it lacks on its own"],
        answer: 3,
        why: "A paragraph like 'This applies after 30 days' means little without knowing it is about refunds.",
      },
      {
        q: "For a lab with 300 chunks, what index do you need for correct results?",
        options: ["HNSW is required", "IVFFlat is required", "None; an exact scan is fast enough and exact", "A GIN index"],
        answer: 2,
        why: "Approximate indexes trade some recall for speed; at a few hundred rows a full scan is quick and exact.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Chunk your three Contoso documents both ways, by 100-word windows with 20-word overlap and by heading, and print the chunk count and largest chunk for each strategy.",
        hint: "Reuse the chunk_section idea; for the window version ignore headings and treat the whole body as one section.",
        solution: "for strategy in (\"window\", \"heading\"):\n    chunks = list(run(strategy, docs))\n    sizes = [len(c[\"text\"].split()) for c in chunks]\n    print(strategy, len(chunks), max(sizes))\n# Expected: window gives more, evenly sized chunks;\n# heading gives fewer chunks with uneven sizes.",
      },
      {
        level: "medium",
        task: "Store stub embeddings in pgvector and run a nearest neighbour query for 'how long do I have to ask for my money back'.",
        hint: "Pass the vector as a string like '[0.1,0.2,...]' and cast it with ::vector, or use the pgvector Python package to register the type.",
        solution: "import psycopg\nfrom pgvector.psycopg import register_vector\nimport numpy as np\nconn = psycopg.connect(\"postgresql://postgres:example@localhost/postgres\")\nregister_vector(conn)\nfor c in chunks:\n    conn.execute(\"INSERT INTO chunk_embeddings VALUES (%s, 'stub-hash-384', 384, %s)\",\n                 (c[\"chunk_id\"], np.array(embed(c[\"text\"]))))\nq = np.array(embed(\"how long do I have to ask for my money back\"))\nprint(conn.execute(\"SELECT chunk_id, embedding <=> %s AS d FROM chunk_embeddings\"\n                   \" ORDER BY d LIMIT 3\", (q,)).fetchall())",
      },
      {
        level: "hard",
        task: "Simulate a model change: add a 'stub-hash-768' model in a second table, backfill it, and switch queries with a single configuration value. Show that querying the 768 table with a 384 vector fails loudly.",
        hint: "Make DIM a parameter of embed, and pick the table and model from one settings object.",
        solution: "CREATE TABLE chunk_embeddings_768 (\n  chunk_id text REFERENCES chunks ON DELETE CASCADE,\n  model text NOT NULL, embedding vector(768) NOT NULL,\n  PRIMARY KEY (chunk_id, model));\n# Python\nACTIVE = {\"table\": \"chunk_embeddings_768\", \"model\": \"stub-hash-768\", \"dim\": 768}\n# backfill with embed(text, dim=768), then CREATE INDEX ... hnsw\n# Evidence: a 384-number query vector raises\n# 'different vector dimensions 768 and 384'.\n# Rollback: point ACTIVE back at the 384 table.",
      },
    ],
    faq: [
      { q: "What chunk size should I use?", a: "Start around 300 tokens with some overlap or one chunk per section, then measure recall on your own question set. There is no universal best size." },
      { q: "Do I need a paid embedding API?", a: "No. The labs use a free deterministic stub. Hosted APIs (paid per token) or local open models are optional upgrades that change only the embed function." },
      { q: "Should I use HNSW or IVFFlat?", a: "HNSW is the usual default for query speed and recall. IVFFlat builds faster and uses less memory, but should be created after the table has data. For small corpora, no index is fine." },
      { q: "Can one column store vectors of different sizes?", a: "Yes, with an untyped vector column, but you then need a filtered expression index per model and must filter by model in every query." },
    ],
  },

  "rag-corpus-ingestion/rag-index-freshness": {
    plain: [
      "Documents change. Policies get updated, pages get deleted and new articles appear. If the search index still holds the old text, the assistant will confidently quote a rule that no longer applies. Keeping the index fresh is a regular job, not a one-time import.",
      "The job should be idempotent. That word means running it twice gives the same result as running it once. If the job crashes halfway and you run it again, you should not end up with duplicate chunks or missing documents. Databases help with this through upserts and transactions.",
      "Things go wrong. A file might be badly formatted and fail to parse. The job should write down the failure, keep serving the last good version and try again later. It should never throw away good data because new data was broken.",
      "When a source is deleted, it must stop appearing in answers. But you still want to know it existed and when it left, for audits and for explaining old answers. So the job marks it as deleted, which hides it from search, and keeps a small record called a tombstone.",
    ],
    deepDive: [
      {
        heading: "Diffing sources before doing any work",
        body: "Each run starts by listing every source with its doc_id, version and content hash, then compares that list with the database. Four outcomes are possible. New: the doc_id is unknown, so ingest it. Changed: the hash or version differs, so add a new version. Unchanged: skip it, which keeps runs cheap. Missing: the doc_id is in the database but not in the sources, so it may be deleted.\n\nBe careful with missing. If the scan failed, for example because a network share was unavailable, every document looks missing. Guard against this: require the scan to succeed, and refuse to delete more than a set fraction of the corpus in one run without a manual override.",
        bullets: ["New: insert version 1", "Changed: insert the next version, supersede the old one", "Unchanged: skip, no embedding cost", "Missing: delete only if the scan succeeded", "Cap deletions per run, for example 10 percent"],
      },
      {
        heading: "Idempotent upserts in one transaction",
        body: "PostgreSQL's INSERT ... ON CONFLICT DO UPDATE writes a row or updates the existing one in a single atomic statement. Combine it with a WHERE on the update so unchanged rows are left alone. Because chunk IDs are deterministic, upserting chunks twice gives the same rows.\n\nWrap one document's work in a transaction: insert the new document version, its sections, chunks and embeddings, then mark older versions superseded. Readers see either the old version or the new one, never a half-written mix. If anything fails, ROLLBACK leaves the previous state in place. Compute embeddings before opening the transaction, so a slow model call does not hold locks.",
        visual: {
          type: "sequence",
          title: "One document update",
          actors: ["Ingest job", "Embedder", "PostgreSQL"],
          messages: [
            { from: 0, to: 1, label: "Embed new chunks (outside transaction)" },
            { from: 1, to: 0, label: "Vectors with model name" },
            { from: 0, to: 2, label: "BEGIN" },
            { from: 0, to: 2, label: "Upsert version, sections, chunks, vectors" },
            { from: 0, to: 2, label: "Mark old version superseded" },
            { from: 0, to: 2, label: "COMMIT" },
          ],
        },
      },
      {
        heading: "Failed parses, retries and the last good version",
        body: "Record every failure in an ingest_errors table with the doc_id, source URI, run ID, error message, attempt count and time. The next run retries those first, with a limit so a permanently broken file does not retry forever. After the limit, the error stays visible on a report for a person to fix.\n\nThe key rule is that failure never removes what already works. If version 5 cannot be parsed, version 4 stays active and searchable. Decide and document one exception: if the source was deliberately removed and the file that remains is junk, a person can mark the document deleted by hand.",
        bullets: ["ingest_errors: doc_id, run_id, error, attempts, last_tried", "Retry with a limit, for example 3 attempts", "Old version stays active on failure", "Report unresolved errors after every run"],
      },
      {
        heading: "Deletion, tombstones and provenance",
        body: "To delete a source, set every version's status to deleted in one transaction, delete or deactivate its chunks so they leave retrieval, and record a tombstone with the time, run ID and reason. If your retrieval query joins on status = 'active', deleted chunks vanish at once even before cleanup runs. Physically removing rows and vectors can happen later in a separate job.\n\nProvenance means every chunk can be traced to its doc_id, version, section, source URI and the ingest run that wrote it. Keep an ingest_runs table with start and end times, counts of new, changed, skipped, failed and deleted documents, and the embedding model used. When someone asks why the assistant said something last Tuesday, provenance is how you answer.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Unsafe versus safe re-indexing",
        columns: [
          { title: "Unsafe", points: ["Delete all chunks, then reload", "Search empty during reload", "Parse error loses the document", "Second run duplicates rows"] },
          { title: "Safe", points: ["Diff by hash, touch only changes", "One transaction per document", "Last good version kept on error", "Deterministic IDs make reruns no-ops"] },
        ],
      },
    ],
    examples: [
      {
        title: "Proving the job is idempotent",
        explanation: "Prerequisites: the local database with your three documents ingested. Step 1: run the ingest job and save row counts and a checksum of chunk IDs. Step 2: run it again with no source changes. Expected evidence: the second run reports 0 new, 0 changed, 3 skipped, and the counts and checksum match exactly. Step 3: edit one sentence in KB-0042 and run again. Expect 1 changed, version 2 active, version 1 superseded.",
        code: {
          lang: "sql",
          code: "SELECT status, count(*) FROM documents GROUP BY status;\n\nSELECT md5(string_agg(chunk_id, ',' ORDER BY chunk_id)) AS chunk_checksum,\n       count(*) AS chunks\nFROM chunks WHERE status = 'active';\n\nSELECT run_id, new, changed, skipped, failed, deleted\nFROM ingest_runs ORDER BY started_at DESC LIMIT 2;",
        },
      },
      {
        title: "Removing a deleted source from retrieval",
        explanation: "Contoso retires its old fax-support page, KB-0107. Step 1: delete the file from Git. Step 2: the next run sees KB-0107 as missing and checks that the scan succeeded and deletions are under the cap. Step 3: in one transaction it marks all versions deleted, deactivates the chunks and writes a tombstone. Expected evidence: a search for 'fax' no longer returns KB-0107, while the tombstone row shows when and why it left. Rollback: restore the file and re-run.",
        code: {
          lang: "sql",
          code: "BEGIN;\nUPDATE documents SET status = 'deleted' WHERE doc_id = 'KB-0107';\nUPDATE chunks    SET status = 'deleted' WHERE doc_id = 'KB-0107';\nINSERT INTO tombstones (doc_id, deleted_at, run_id, reason)\nVALUES ('KB-0107', now(), $1, 'source file removed');\nCOMMIT;",
        },
      },
    ],
    cheatSheet: [
      "Diff by content hash first; unchanged documents cost nothing",
      "INSERT ... ON CONFLICT (key) DO UPDATE ... WHERE changed = idempotent upsert",
      "Embed outside the transaction; write rows inside it",
      "On parse failure, log to ingest_errors and keep the last good version active",
      "Never delete when the source scan failed; cap deletions per run",
      "Deleted = status change plus tombstone; physical cleanup can come later",
      "Every chunk: doc_id, version, section_id, source_uri, run_id",
    ],
    quiz: [
      {
        q: "The ingest job crashes halfway and you run it again. What property makes this safe?",
        options: ["Idempotency", "Low latency", "High recall", "Vector normalization"],
        answer: 0,
        why: "An idempotent job reaches the same end state no matter how many times it runs.",
      },
      {
        q: "Version 5 of a document fails to parse. What should search return for that document?",
        options: ["Nothing until the file is fixed", "Version 4, the last good version", "Both versions", "The raw unparsed file"],
        answer: 1,
        why: "A failure must not remove working data; the error is logged and retried.",
      },
      {
        q: "A run finds that all 18 documents are missing from the source folder. What is the safest action?",
        options: ["Delete all 18", "Delete the oldest half", "Re-embed everything", "Stop, treat it as a failed scan and alert someone"],
        answer: 3,
        why: "A mass disappearance usually means the scan failed; a deletion cap prevents wiping the index.",
      },
      {
        q: "Why compute embeddings before opening the database transaction?",
        options: ["Embeddings must be computed in Python", "PostgreSQL forbids vectors in transactions", "A slow model call would hold locks and keep the transaction open", "It makes vectors smaller"],
        answer: 2,
        why: "Long transactions block other writers and can hold back cleanup; keep them short.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Run your ingest job twice with no changes and record the evidence that the second run did nothing.",
        hint: "Compare row counts and a checksum of chunk IDs before and after.",
        solution: "python ingest.py && psql -c \"SELECT count(*) FROM chunks\" > run1.txt\npython ingest.py && psql -c \"SELECT count(*) FROM chunks\" > run2.txt\ndiff run1.txt run2.txt   # no output means identical\n# ingest_runs for the second run: new 0, changed 0, skipped 3",
      },
      {
        level: "medium",
        task: "Break the front matter of one file on purpose and show that the job logs the error, keeps the old version searchable and succeeds after you fix it.",
        hint: "Wrap parse() in try/except per document and insert into ingest_errors on failure.",
        solution: "for src in sources:\n    try:\n        doc = parse(src.read_text())\n    except Exception as exc:\n        db.execute(\"INSERT INTO ingest_errors (doc_id, run_id, error, attempts)\"\n                   \" VALUES (%s, %s, %s, 1) ON CONFLICT (doc_id) DO UPDATE\"\n                   \" SET attempts = ingest_errors.attempts + 1, error = EXCLUDED.error\",\n                   (src.stem, run_id, str(exc)))\n        continue\n    upsert_document(doc)\n# Evidence: search still returns the old version; error row exists.\n# After the fix: error row cleared, new version active.",
      },
      {
        level: "hard",
        task: "Implement deletion with a safety cap: refuse to delete more than 10 percent of active documents in one run unless --allow-mass-delete is passed, and write tombstones for what is deleted.",
        hint: "Compute the missing set first, compare its size to the active count, then delete in one transaction.",
        solution: "missing = active_ids - source_ids\nif not scan_ok:\n    raise SystemExit(\"scan failed; no deletions\")\nif len(missing) > 0.10 * len(active_ids) and not args.allow_mass_delete:\n    raise SystemExit(f\"refusing to delete {len(missing)} documents\")\nwith conn.transaction():\n    for doc_id in missing:\n        conn.execute(\"UPDATE documents SET status='deleted' WHERE doc_id=%s\", (doc_id,))\n        conn.execute(\"UPDATE chunks SET status='deleted' WHERE doc_id=%s\", (doc_id,))\n        conn.execute(\"INSERT INTO tombstones VALUES (%s, now(), %s, 'source removed')\",\n                     (doc_id, run_id))",
      },
    ],
    faq: [
      { q: "How often should the ingest job run?", a: "As often as your sources change and your users need. A nightly run is common; a webhook or file watcher can trigger it sooner for urgent changes." },
      { q: "Should I hard-delete old versions?", a: "Keep them while past answers may need explaining. Remove them later with a retention job once your audit period has passed." },
      { q: "What is the difference between superseded and deleted?", a: "Superseded means a newer version replaced it; deleted means the source itself is gone. Neither is retrieved, but they mean different things in an audit." },
    ],
  },
};

export default extra;
