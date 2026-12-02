import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "rag-search-and-ranking/rag-lexical-vector-hybrid": {
    summary:
      "Keyword search matches the exact words in a question, vector search matches meaning, and hybrid search combines both rankings. Each one wins on different questions: keywords find error codes and product names, vectors find paraphrases. Running all three over the same labelled question set shows you where each fails instead of guessing.",
    analogy: "Keyword search is a librarian who checks the index for your exact word; vector search is one who knows what you mean even if you used a different word.",
    visuals: [
      {
        type: "compare",
        title: "Where each retrieval method shines",
        columns: [
          { title: "Keyword (full text)", points: ["Exact codes like ERR-4012", "Rare names and SKUs", "Explainable matches", "Misses synonyms"] },
          { title: "Vector", points: ["Paraphrases and synonyms", "Questions in plain words", "Weak on exact identifiers", "Hard to explain a match"] },
          { title: "Hybrid", points: ["Merges both ranked lists", "Robust across question types", "Two queries to run", "Needs tuning and tests"] },
        ],
      },
      {
        type: "flow",
        title: "A hybrid query in PostgreSQL",
        steps: [
          { label: "Filter", detail: "Active, visible, current versions only" },
          { label: "Keyword top 20", detail: "tsvector @@ websearch_to_tsquery" },
          { label: "Vector top 20", detail: "ORDER BY embedding <=> query" },
          { label: "Fuse", detail: "Reciprocal rank fusion" },
          { label: "Return top k", detail: "With chunk IDs and scores" },
        ],
      },
    ],
    keyPoints: [
      "PostgreSQL full text search uses tsvector columns, tsquery queries, ts_rank for scoring and a GIN index for speed.",
      "pgvector's <=> operator returns cosine distance, so smaller means more similar.",
      "Reciprocal rank fusion adds 1 / (k + rank) from each list, so you never compare raw scores from different methods.",
      "Apply metadata filters (status, visibility, product, date) in the same SQL query, before limiting results.",
      "Judge methods on a labelled question set with expected chunk IDs, not on a few hand-picked demos.",
    ],
    terms: [
      { term: "Lexical search", meaning: "Search by matching words and their stems." },
      { term: "tsvector", meaning: "PostgreSQL's processed list of searchable words for a text." },
      { term: "Cosine distance", meaning: "1 minus cosine similarity; 0 means the same direction." },
      { term: "Hybrid search", meaning: "Combining keyword and vector results into one ranking." },
      { term: "RRF", meaning: "Reciprocal rank fusion: merge lists by summing 1 / (k + rank)." },
      { term: "Metadata filter", meaning: "A WHERE condition on fields such as status or visibility." },
    ],
    example: {
      lang: "sql",
      code: "SELECT chunk_id, ts_rank(tsv, q) AS score\nFROM chunks, websearch_to_tsquery('english', 'refund window ERR-4012') AS q\nWHERE tsv @@ q AND status = 'active'\nORDER BY score DESC LIMIT 20;\n\nSELECT c.chunk_id, e.embedding <=> $1 AS distance\nFROM chunk_embeddings e JOIN chunks c USING (chunk_id)\nWHERE e.model = 'stub-hash-384' AND c.status = 'active'\nORDER BY distance LIMIT 20;",
      caption: "The two candidate lists that hybrid search fuses. $1 is the question's embedding.",
    },
    pitfalls: [
      "Adding raw ts_rank scores to cosine distances; the scales mean different things, so fuse by rank.",
      "Filtering after LIMIT, which can leave you with zero results when the top 20 were all filtered out.",
      "Using a different text search configuration at index time and query time, so stems never match.",
    ],
    check: [
      { q: "Which method should find a question that quotes error code ERR-4012?", a: "Keyword search, because exact rare tokens are its strength." },
      { q: "Why fuse by rank rather than by score?", a: "Keyword and vector scores are on unrelated scales; ranks are comparable." },
      { q: "Where should metadata filters go?", a: "In the WHERE clause of each candidate query, before the LIMIT." },
    ],
  },

  "rag-search-and-ranking/rag-reranking-context-budget": {
    summary:
      "First-stage search is fast but rough, so a reranker reads each question and candidate pair together and reorders a small set, often 20 to 50 chunks. You then drop near-duplicates, cut anything below a tested score threshold and pack the best evidence into a fixed token budget. A high score only means the reranker found the text similar; it does not prove the chunk answers the question.",
    analogy: "Search is a recruiter shortlisting fifty CVs by keywords; reranking is the interview that orders the best ten.",
    visuals: [
      {
        type: "flow",
        title: "From candidates to the context window",
        steps: [
          { label: "Candidates", detail: "Top 30 from hybrid search" },
          { label: "Rerank", detail: "Cross-encoder scores each pair" },
          { label: "Deduplicate", detail: "Drop near-identical chunks" },
          { label: "Threshold", detail: "Remove scores below the cut-off" },
          { label: "Pack", detail: "Add chunks until the budget is full" },
        ],
      },
    ],
    keyPoints: [
      "A cross-encoder scores the question and chunk together, which is more accurate but much slower than comparing stored vectors.",
      "Rerank only a small candidate set; cost and latency grow with every pair you score.",
      "Near-duplicates (the same paragraph in v2 and v3, or in two FAQs) waste budget and can drown out other evidence.",
      "Choose thresholds from labelled data and log what was cut, so a too-strict threshold shows up in evaluation.",
      "Count tokens with the same tokenizer as the answer model and leave room for instructions and the answer.",
    ],
    terms: [
      { term: "Reranker", meaning: "A second-stage model that reorders a short candidate list." },
      { term: "Cross-encoder", meaning: "A model that reads query and passage together and outputs one relevance score." },
      { term: "Bi-encoder", meaning: "A model that embeds query and passage separately; used for vector search." },
      { term: "Context budget", meaning: "The tokens you allow for evidence in the model prompt." },
      { term: "Score threshold", meaning: "The minimum score a chunk needs to be kept." },
    ],
    example: {
      lang: "python",
      code: "from sentence_transformers import CrossEncoder\n\nreranker = CrossEncoder(\"cross-encoder/ms-marco-MiniLM-L6-v2\")\n\ndef rerank(question: str, chunks: list[dict], keep: int = 8) -> list[dict]:\n    pairs = [(question, c[\"text\"]) for c in chunks]\n    scores = reranker.predict(pairs)\n    for c, s in zip(chunks, scores):\n        c[\"rerank_score\"] = float(s)\n    return sorted(chunks, key=lambda c: c[\"rerank_score\"], reverse=True)[:keep]",
      caption: "Optional: downloads a small model on first run. The local labs can use a deterministic stub scorer instead.",
    },
    pitfalls: [
      "Treating the reranker score as a probability that the answer is correct.",
      "Copying a threshold from a blog post; scores differ between models and corpora.",
      "Packing evidence until the window is completely full, leaving no space for the answer.",
    ],
    check: [
      { q: "Why not rerank all 10,000 chunks?", a: "A cross-encoder must run once per pair, so cost and latency would be far too high." },
      { q: "What does a high rerank score not tell you?", a: "Whether the chunk is current, permitted, or actually contains the answer." },
      { q: "How do you pick a score threshold?", a: "Plot scores of relevant and irrelevant chunks on a labelled set and choose the cut that keeps recall acceptable." },
    ],
  },

  "rag-search-and-ranking/rag-retrieval-auth-boundary": {
    summary:
      "If a document the caller is not allowed to see reaches the model, it can leak into the answer, no matter what the prompt says. So permission filtering belongs inside the retrieval query, based on the caller's verified identity. You prove it with tests that run the same question under two scopes, and you include identity and data version in every cache key.",
    analogy: "Permission filtering at retrieval is the locked filing cabinet; telling the model not to mention secrets is a sticky note on an open drawer.",
    visuals: [
      {
        type: "sequence",
        title: "Where the permission check happens",
        actors: ["Caller", "API", "PostgreSQL", "Model"],
        messages: [
          { from: 0, to: 1, label: "Question plus signed token" },
          { from: 1, to: 1, label: "Verify token, derive scopes" },
          { from: 1, to: 2, label: "Search WHERE visibility = ANY(scopes)" },
          { from: 2, to: 1, label: "Only permitted chunks" },
          { from: 1, to: 3, label: "Prompt with permitted evidence" },
          { from: 3, to: 1, label: "Answer with citations" },
          { from: 1, to: 0, label: "Answer, citations checked again" },
        ],
      },
    ],
    keyPoints: [
      "Derive scopes from a verified token on the server, never from a field the client can set.",
      "Apply the visibility filter inside each candidate query, before LIMIT and before reranking.",
      "Row-level security in PostgreSQL adds a second guard in the database itself.",
      "Test with a canary document: a billing-only chunk must never appear for a support-only caller.",
      "Cache keys must include the caller's scopes and the index version, or one user's answer can serve another.",
    ],
    terms: [
      { term: "Scope", meaning: "A set of permissions, such as support or billing, attached to a caller." },
      { term: "Row-level security", meaning: "PostgreSQL policies that limit which rows a role can read or change." },
      { term: "Canary document", meaning: "A test document with a unique marker used to detect leaks." },
      { term: "Cache key", meaning: "The values that decide whether a stored result can be reused." },
      { term: "Data version", meaning: "An identifier for the index state, changed on every ingest." },
    ],
    example: {
      lang: "python",
      code: "def test_billing_doc_hidden_from_support(search):\n    q = \"What is the chargeback fee for enterprise invoices?\"\n    support = search(q, scopes=[\"public\", \"internal\"])\n    billing = search(q, scopes=[\"public\", \"internal\", \"billing\"])\n\n    assert \"KB-9001\" not in {r.doc_id for r in support}\n    assert \"KB-9001\" in {r.doc_id for r in billing}",
      caption: "The second assertion matters too: it proves the canary is findable, so the first one is not passing by accident.",
    },
    pitfalls: [
      "Retrieving everything and asking the model to ignore restricted text.",
      "Filtering in Python after fetching the top 10, which leaks timing and leaves too few results.",
      "Caching answers by question text alone, so a billing user's answer is served to a support user.",
    ],
    check: [
      { q: "Why is a prompt instruction not a permission control?", a: "The model still sees the text and can repeat it; only data it never receives is safe." },
      { q: "Why does the test also check the billing scope finds KB-9001?", a: "Without it the denied test could pass because the document is simply never retrieved." },
      { q: "What belongs in a retrieval cache key?", a: "The normalized question, the caller's scopes, the index or data version and the retrieval settings." },
    ],
  },
};

export default explainers;
