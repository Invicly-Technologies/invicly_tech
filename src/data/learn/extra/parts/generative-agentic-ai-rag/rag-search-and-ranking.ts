import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "rag-search-and-ranking/rag-lexical-vector-hybrid": {
    plain: [
      "Before the assistant can answer, it has to find the right chunks. There are two basic ways to search. Keyword search, also called lexical search, looks for the words in the question. Vector search looks for chunks whose meaning is close to the question, even if they use different words.",
      "Each has blind spots. Ask about error code ERR-4012 and keyword search finds it at once, while vector search may return any chunk about errors. Ask how long you have to get your money back and vector search finds the refund window, while keyword search may find nothing because no chunk says money back.",
      "Hybrid search runs both and merges the two ranked lists. A simple and popular way to merge is reciprocal rank fusion: a chunk gets points for being near the top of either list. Chunks that appear high in both lists rise to the top.",
      "You only learn which method works by testing. Write 20 or so questions, note which chunk IDs should be found for each, and run all three methods. The pattern of hits and misses tells you more than any demo.",
    ],
    deepDive: [
      {
        heading: "Full text search in PostgreSQL",
        body: "PostgreSQL turns text into a tsvector: a sorted list of normalized words, called lexemes, with stop words such as the removed and words reduced to stems, so refunds and refunded both become refund. A query becomes a tsquery, and the @@ operator tests whether they match. websearch_to_tsquery accepts search-box style input, including quoted phrases and a minus sign to exclude words.\n\nStore the tsvector in a generated column so it stays in sync, and add a GIN index so matching does not scan every row. ts_rank scores how well a chunk matches, using word frequency; ts_rank_cd also rewards matched words that sit close together. Use the same text search configuration, such as english, when building the column and the query.",
        bullets: ["tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', text)) STORED", "CREATE INDEX ON chunks USING gin (tsv)", "websearch_to_tsquery('english', 'refund -annual')", "ts_rank or ts_rank_cd for scoring"],
      },
      {
        heading: "Vector similarity and its quiet failure modes",
        body: "A vector query embeds the question with the same model as the chunks, then orders by distance, for example ORDER BY embedding <=> $1 LIMIT 20. It always returns 20 rows, even when none are relevant, because something is always nearest. That is its main quiet failure: confident-looking results for a question the corpus cannot answer.\n\nOther failures are common. Exact identifiers, part numbers and names often embed poorly. Negations such as not refundable can land next to refundable. Short questions carry little meaning to match. And with an approximate index, a WHERE filter applied after the index scan can return fewer rows than requested; pgvector 0.8 added iterative index scans to help with that, and small labs can avoid it by using an exact scan.",
      },
      {
        heading: "Fusing rankings with reciprocal rank fusion",
        body: "Keyword scores and vector distances are on unrelated scales, so adding them is meaningless. Reciprocal rank fusion ignores the raw scores. For each chunk, it adds 1 / (k + rank) for every list the chunk appears in, where rank starts at 1 and k is a constant, commonly 60, that stops the very top positions from dominating. A chunk ranked 1st by keywords and 3rd by vectors scores 1/61 + 1/63; one found only by vectors at rank 1 scores 1/61.\n\nYou can weight one list more, for example 1.5 for keywords on a corpus full of codes. Keep k and the weights in configuration and change them only with an evaluation run.",
        visual: {
          type: "sequence",
          title: "Hybrid search for one question",
          actors: ["Retriever", "Full text index", "Vector index"],
          messages: [
            { from: 0, to: 1, label: "Top 20 by ts_rank, filtered" },
            { from: 1, to: 0, label: "Ranked chunk IDs" },
            { from: 0, to: 2, label: "Top 20 by cosine distance, filtered" },
            { from: 2, to: 0, label: "Ranked chunk IDs" },
            { from: 0, to: 0, label: "Sum 1 / (60 + rank), keep top k" },
          ],
        },
      },
      {
        heading: "Metadata filters and failure patterns",
        body: "Metadata filters narrow the search to rows that are allowed and relevant: status = 'active', visibility in the caller's scopes, a product line, or an effective date range. Put them in each candidate query's WHERE clause, before LIMIT, so the top 20 are the top 20 of eligible rows.\n\nWhen a labelled question fails, name the pattern so you fix the right stage. Vocabulary mismatch: the user's words differ from the document's, so keywords miss. Identifier blur: vectors miss an exact code. Over-filtering: the right chunk exists but a filter excluded it. Stale win: an old version outranks the current one. Not in corpus: no method can succeed, so the answer should abstain.",
        bullets: ["Vocabulary mismatch: fix with vectors or synonyms", "Identifier blur: fix with keywords", "Over-filtering: check the WHERE clause", "Stale win: filter by status and date", "Not in corpus: abstain, do not guess"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Diagnosing a retrieval miss",
        root: "Expected chunk not in top k",
        children: [
          { label: "Not in the corpus", children: ["Add content or abstain"] },
          { label: "Excluded by a filter", children: ["Wrong scope or status", "Date range too narrow"] },
          { label: "Missed by keywords", children: ["Synonyms or paraphrase", "Different text search config"] },
          { label: "Missed by vectors", children: ["Exact code or name", "Negation or very short query"] },
          { label: "Found but ranked low", children: ["Fusion weights", "Duplicates crowd it out"] },
        ],
      },
    ],
    examples: [
      {
        title: "A hybrid query with reciprocal rank fusion",
        explanation: "Prerequisites: the chunks table with a tsv column and GIN index, and stub embeddings from the previous module. Step 1: get the keyword top 20 and the vector top 20 with the same filters. Step 2: give each row its rank. Step 3: full outer join on chunk_id and sum 1 / (60 + rank), treating a missing rank as 0. Expected evidence: a question quoting ERR-4012 and a paraphrased refund question both return their expected chunk in the top 5.",
        code: {
          lang: "sql",
          code: "WITH kw AS (\n  SELECT chunk_id, row_number() OVER (ORDER BY ts_rank(tsv, q) DESC) AS r\n  FROM chunks, websearch_to_tsquery('english', $1) q\n  WHERE tsv @@ q AND status = 'active' AND visibility = ANY($3)\n  ORDER BY r LIMIT 20),\nvec AS (\n  SELECT c.chunk_id, row_number() OVER (ORDER BY e.embedding <=> $2) AS r\n  FROM chunk_embeddings e JOIN chunks c USING (chunk_id)\n  WHERE e.model = 'stub-hash-384' AND c.status = 'active' AND c.visibility = ANY($3)\n  ORDER BY r LIMIT 20)\nSELECT chunk_id, COALESCE(1.0 / (60 + kw.r), 0) + COALESCE(1.0 / (60 + vec.r), 0) AS rrf\nFROM kw FULL OUTER JOIN vec USING (chunk_id)\nORDER BY rrf DESC LIMIT 8;",
        },
      },
      {
        title: "Comparing the three methods on a question set",
        explanation: "Step 1: write questions.yaml with 20 questions and the expected chunk IDs for each, including codes, paraphrases and one question the corpus cannot answer. Step 2: run keyword, vector and hybrid for every question. Step 3: record hit@5, whether any expected chunk is in the top 5. Expected evidence: keyword wins on code questions, vector on paraphrases, hybrid is best or close to best overall, and the unanswerable question still returns results from vector search, which is why later modules need abstention.",
        code: {
          lang: "python",
          code: "methods = {\"keyword\": keyword_search, \"vector\": vector_search, \"hybrid\": hybrid_search}\nfor name, search in methods.items():\n    hits = 0\n    for case in cases:\n        got = [r.chunk_id for r in search(case[\"q\"], scopes=[\"public\", \"internal\"])[:5]]\n        hits += bool(set(got) & set(case[\"expected\"]))\n    print(f\"{name:8} hit@5 = {hits}/{len(cases)}\")",
        },
      },
    ],
    cheatSheet: [
      "Keyword: tsv @@ websearch_to_tsquery('english', q), ranked by ts_rank",
      "GIN index on the tsvector column; same config at index and query time",
      "Vector: ORDER BY embedding <=> $q LIMIT n, smaller distance is closer",
      "RRF score = sum of 1 / (60 + rank) across lists",
      "Filters go in WHERE before LIMIT, in every candidate query",
      "Vector search always returns rows, even for unanswerable questions",
      "Measure hit@k per method on a labelled set before choosing",
    ],
    quiz: [
      {
        q: "A user asks about 'ERR-4012'. Which method is most likely to find the right chunk first?",
        options: ["Vector search", "Keyword search", "A random sample", "Reranking alone"],
        answer: 1,
        why: "Exact rare tokens are what lexical search matches best; embeddings often blur them.",
      },
      {
        q: "In reciprocal rank fusion with k = 60, what does a chunk ranked 1st in only one list score?",
        options: ["1/60", "1/120", "1/61", "60"],
        answer: 2,
        why: "The score is 1 / (k + rank) = 1 / (60 + 1).",
      },
      {
        q: "Why is adding ts_rank to cosine distance a bad way to combine results?",
        options: ["The values are on unrelated scales and directions", "PostgreSQL cannot add floats", "It is too slow", "It changes the embeddings"],
        answer: 0,
        why: "A higher ts_rank is better while a lower distance is better, and their ranges differ.",
      },
      {
        q: "A billing chunk is the best match, but the caller only has the internal scope. What should the result list contain?",
        options: ["The billing chunk at rank 1", "The billing chunk with its text removed", "An error", "Only chunks the caller may see, with the billing chunk excluded by the filter"],
        answer: 3,
        why: "Visibility filters belong in the query; the restricted chunk is never a candidate.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add a generated tsvector column and GIN index to your chunks table, then search for 'refund window'.",
        hint: "Use GENERATED ALWAYS AS (...) STORED and websearch_to_tsquery.",
        solution: "ALTER TABLE chunks ADD COLUMN tsv tsvector\n  GENERATED ALWAYS AS (to_tsvector('english', text)) STORED;\nCREATE INDEX chunks_tsv_idx ON chunks USING gin (tsv);\nSELECT chunk_id, ts_rank(tsv, q) AS score\nFROM chunks, websearch_to_tsquery('english', 'refund window') q\nWHERE tsv @@ q ORDER BY score DESC LIMIT 5;\n-- Expected: KB-0042:v...:refund-window:0 at or near the top",
      },
      {
        level: "medium",
        task: "Write 10 labelled questions (4 with exact codes, 4 paraphrases, 2 unanswerable) and report hit@5 for keyword and vector search.",
        hint: "For unanswerable questions, count a hit when the method returns nothing, and note that vector search never does.",
        solution: "- q: What does ERR-4012 mean?\n  expected: [KB-0300:v1:error-codes:0]\n- q: How long do I have to get my money back?\n  expected: [KB-0042:v2:refund-window:0]\n- q: Do you support carrier pigeons?\n  expected: []\n# Typical result: keyword strong on codes, weak on paraphrases;\n# vector the reverse; vector returns rows for every unanswerable question.",
      },
      {
        level: "hard",
        task: "Implement hybrid search with a configurable keyword weight and k, then find the weight that maximises hit@5 on your set without lowering any single category below its best single-method score.",
        hint: "Multiply the keyword term by a weight w and loop over a few values such as 0.5, 1, 1.5 and 2.",
        solution: "def rrf(kw: list[str], vec: list[str], w: float = 1.0, k: int = 60) -> list[str]:\n    score: dict[str, float] = {}\n    for r, cid in enumerate(kw, start=1):\n        score[cid] = score.get(cid, 0) + w / (k + r)\n    for r, cid in enumerate(vec, start=1):\n        score[cid] = score.get(cid, 0) + 1 / (k + r)\n    return sorted(score, key=score.get, reverse=True)\n\nfor w in (0.5, 1.0, 1.5, 2.0):\n    print(w, evaluate(lambda q: rrf(kw_ids(q), vec_ids(q), w)))\n# Keep the chosen w in config and record the evaluation run.",
      },
    ],
    faq: [
      { q: "Do I need a separate search engine for hybrid search?", a: "No. PostgreSQL full text search plus pgvector can do both in one database, which is enough for many internal assistants." },
      { q: "Is hybrid search always better?", a: "Often, but not always. Measure it; on a corpus of pure prose, vector search alone may score the same with one query less." },
      { q: "What value of k should I use in reciprocal rank fusion?", a: "60 is a common default. Treat it as a tuning setting and change it only when an evaluation shows a benefit." },
    ],
  },

  "rag-search-and-ranking/rag-reranking-context-budget": {
    plain: [
      "Hybrid search gives you, say, 30 candidate chunks. Some are great, some are only loosely related and some repeat each other. You can only send a limited amount of text to the model, so you need to choose carefully.",
      "A reranker helps choose. It is a second model that reads the question and one chunk together and gives a relevance score. Because it reads both at once, it notices details that plain vector search misses. It is slower, so you only use it on the short list.",
      "Next you remove near-duplicates. The same paragraph might appear in two articles, or in versions 2 and 3 of a policy. Sending both wastes space and gives the model the false impression that two sources agree.",
      "Finally you fill a context budget: a fixed number of tokens for evidence. Add the best chunks one by one until the next would not fit. Drop anything below a score threshold you chose by testing. A high score means similar, not proven correct.",
    ],
    deepDive: [
      {
        heading: "Why a cross-encoder reranks better",
        body: "Vector search uses a bi-encoder: the question and each chunk are embedded separately, and similarity is computed between the two vectors. That is fast because chunk vectors are computed once, at ingest. A cross-encoder instead feeds the question and the chunk into the model together, so every word of the question can interact with every word of the chunk. It catches things like a chunk that mentions refunds but is about a different plan.\n\nThe price is that nothing can be precomputed: each question needs one model pass per candidate. On a CPU, a small cross-encoder may take a few milliseconds to tens of milliseconds per pair, so 30 pairs is fine and 3,000 is not. Hosted rerank APIs exist and are usually paid per request; the labs use a local or stub scorer.",
        visual: {
          type: "compare",
          title: "Bi-encoder versus cross-encoder",
          columns: [
            { title: "Bi-encoder (vector search)", points: ["Embeds query and chunk separately", "Chunk vectors precomputed", "Fast over millions of rows", "Less precise ordering"] },
            { title: "Cross-encoder (reranker)", points: ["Reads query and chunk together", "Nothing precomputed", "One model pass per pair", "More precise on a short list"] },
          ],
        },
      },
      {
        heading: "Suppressing near-duplicates",
        body: "Duplicates come from copied paragraphs, overlapping windows and several versions of the same document. Start with cheap rules: keep at most one chunk per doc_id and section_id, and only the current version unless the question is about history. Then catch near-copies across documents by comparing text. Two common checks are cosine similarity between chunk embeddings above a high cut-off, such as 0.95, or word overlap (Jaccard similarity of word sets) above a cut-off.\n\nWork down the reranked list and skip any chunk too similar to one you already kept. This greedy approach keeps the higher-ranked copy. Log what was suppressed, so you can see whether the rule ever removed a chunk that held different, important detail.",
        bullets: ["One chunk per doc_id and section_id by default", "Current version only, unless history is asked for", "Skip if too similar to an already kept chunk", "Log suppressed chunk IDs for review"],
      },
      {
        heading: "Score thresholds you can defend",
        body: "A threshold removes weak evidence, which reduces noise and helps the model abstain when nothing fits. But reranker scores are not probabilities. Their range depends on the model; some output raw logits that can be negative. A score of 0.8 from one model means something different from 0.8 from another, and nothing about either says the chunk is current, permitted or actually contains the answer.\n\nSo choose a threshold from data. Score every candidate in your labelled set, mark which were relevant, and look at the two distributions. Pick a cut that keeps nearly all relevant chunks while dropping many irrelevant ones, and write the chosen value, model name and evaluation date in configuration. Re-check it whenever the model or corpus changes.",
      },
      {
        heading: "Packing a token budget and paying for latency",
        body: "The model's context window holds instructions, the question, evidence and the answer. Decide the evidence budget explicitly, for example 2,000 tokens, and count tokens with the tokenizer of the model that will answer. Add chunks in reranked order with their IDs and headings, and stop when the next chunk would not fit. Prefer whole chunks over cutting one in half, which can drop a condition.\n\nEvery stage adds latency. Measure each one separately: keyword query, vector query, fusion, reranking and packing. If reranking dominates, shrink the candidate set, use a smaller model or cache scores per question and index version. Then check on the evaluation set that quality held.",
        bullets: ["Budget: instructions + question + evidence + answer room", "Count tokens with the answer model's tokenizer", "Add whole chunks in rank order", "Time each stage separately"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "How a context window is spent",
        layers: [
          { label: "Answer room", detail: "Reserved for the model's reply, e.g. 500 tokens" },
          { label: "Evidence", detail: "Packed chunks with IDs, e.g. 2,000 tokens" },
          { label: "Question", detail: "The user's text plus any clarification" },
          { label: "Instructions", detail: "System prompt and output schema" },
        ],
      },
    ],
    examples: [
      {
        title: "Greedy packing with duplicate suppression",
        explanation: "Input: 12 reranked chunks for 'Can annual plans get a refund after 30 days?'. Step 1: walk down the list. Step 2: skip chunks below the threshold of 0.2 (a value chosen from your labelled set). Step 3: skip a chunk whose word overlap with a kept one is above 0.8; here the v2 copy of the exceptions section is skipped. Step 4: add each kept chunk until 2,000 tokens. Expected evidence: 5 chunks kept, 1 below threshold, 1 duplicate, and a log line for each skip.",
        code: {
          lang: "python",
          code: "def jaccard(a: str, b: str) -> float:\n    x, y = set(a.lower().split()), set(b.lower().split())\n    return len(x & y) / max(len(x | y), 1)\n\ndef pack(ranked: list[dict], budget=2000, threshold=0.2, dup=0.8) -> list[dict]:\n    kept, used = [], 0\n    for c in ranked:\n        if c[\"rerank_score\"] < threshold:\n            log.info(\"below threshold %s\", c[\"chunk_id\"]); continue\n        if any(jaccard(c[\"text\"], k[\"text\"]) > dup for k in kept):\n            log.info(\"duplicate %s\", c[\"chunk_id\"]); continue\n        if used + c[\"tokens\"] > budget:\n            break\n        kept.append(c); used += c[\"tokens\"]\n    return kept",
        },
      },
      {
        title: "Measuring whether reranking pays off",
        explanation: "Step 1: run your 20 labelled questions through hybrid search only and record hit@3 and the 95th percentile latency. Step 2: add the reranker on the top 30 and record the same. Step 3: try the top 10. Expected evidence, for example: hybrid only hit@3 14/20 at 40 ms; rerank top 30 hit@3 17/20 at 400 ms; rerank top 10 hit@3 16/20 at 150 ms. Pick the option that meets your success criteria from the baseline module; these numbers are illustrative.",
      },
    ],
    cheatSheet: [
      "Rerank a short list: typically 20 to 50 candidates",
      "Cross-encoder = one model pass per (question, chunk) pair",
      "Reranker scores are not probabilities; ranges differ by model",
      "Pick thresholds from labelled data; store value, model and date",
      "Dedupe: one chunk per section, then skip near-copies of kept chunks",
      "Budget evidence explicitly and leave room for the answer",
      "Time every retrieval stage separately",
    ],
    quiz: [
      {
        q: "Why not use a cross-encoder for first-stage search over the whole corpus?",
        options: ["It cannot read text", "It needs one model pass per chunk for every question, which is far too slow", "It only works with PostgreSQL", "It needs embeddings of 2,000 dimensions"],
        answer: 1,
        why: "Nothing can be precomputed, so cost grows with every candidate scored.",
      },
      {
        q: "Two chunks are the same paragraph from versions 2 and 3 of a policy. What should usually happen?",
        options: ["Keep both to show agreement", "Keep the older one", "Keep the current version and skip the other", "Drop both"],
        answer: 2,
        why: "Duplicates waste budget and fake agreement; the current version is normally the right one.",
      },
      {
        q: "A chunk has a reranker score of 0.97. What can you conclude?",
        options: ["The reranker judged it closely related to the question", "It is correct", "It is the latest version", "The caller is allowed to see it"],
        answer: 0,
        why: "The score measures judged relevance only; freshness, permission and correctness are separate checks.",
      },
      {
        q: "How should you choose a score threshold?",
        options: ["Use 0.5 because it is the middle", "Copy it from a model card", "Never use one", "Compare scores of relevant and irrelevant chunks on a labelled set"],
        answer: 3,
        why: "Scores vary by model and corpus, so the cut must come from your own data.",
      },
      {
        q: "Your model allows 8,000 tokens. Instructions take 600 and you want 700 for the answer. What is the most evidence you can pack, ignoring the question?",
        options: ["8,000", "7,400", "6,700", "7,300"],
        answer: 2,
        why: "8,000 minus 600 minus 700 leaves 6,700 tokens, before subtracting the question itself.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a stub reranker that scores a chunk by the share of question words it contains, and use it to reorder 10 hybrid results.",
        hint: "Lower-case and split both texts; score = overlapping words / question words.",
        solution: "def stub_score(question: str, text: str) -> float:\n    q = set(question.lower().split())\n    return len(q & set(text.lower().split())) / max(len(q), 1)\n\nranked = sorted(candidates, key=lambda c: stub_score(question, c[\"text\"]), reverse=True)\nfor c in ranked:\n    print(round(stub_score(question, c[\"text\"]), 2), c[\"chunk_id\"])",
      },
      {
        level: "medium",
        task: "Collect reranker scores for all candidates of your labelled questions, split them into relevant and irrelevant, and pick a threshold that keeps at least 95 percent of relevant chunks.",
        hint: "Sort the relevant scores and take the value at the 5th percentile.",
        solution: "relevant, irrelevant = [], []\nfor case in cases:\n    for c in rerank(case[\"q\"], hybrid(case[\"q\"])):\n        (relevant if c[\"chunk_id\"] in case[\"expected\"] else irrelevant).append(c[\"rerank_score\"])\nrelevant.sort()\nthreshold = relevant[int(0.05 * len(relevant))]\ndropped = sum(s < threshold for s in irrelevant) / len(irrelevant)\nprint(f\"threshold={threshold:.3f}, irrelevant dropped={dropped:.0%}\")",
      },
      {
        level: "hard",
        task: "Build the full select_evidence(question, scopes) function: hybrid top 30, rerank, dedupe, threshold, pack to 2,000 tokens, and return chunk IDs plus timing for each stage.",
        hint: "Use time.perf_counter around each stage and return a small dataclass.",
        solution: "def select_evidence(question, scopes, budget=2000):\n    t, timing = time.perf_counter(), {}\n    def mark(stage):\n        nonlocal t; now = time.perf_counter(); timing[stage] = round((now - t) * 1000, 1); t = now\n    cands = hybrid_search(question, scopes, limit=30); mark(\"hybrid_ms\")\n    ranked = rerank(question, cands, keep=30); mark(\"rerank_ms\")\n    kept = pack(ranked, budget=budget, threshold=CFG.threshold); mark(\"pack_ms\")\n    return Evidence(chunk_ids=[c[\"chunk_id\"] for c in kept], timing=timing)",
      },
    ],
    faq: [
      { q: "Do I always need a reranker?", a: "No. If hybrid search already meets your success criteria, a reranker only adds latency and cost. Add it when evaluation shows ranking errors." },
      { q: "How many chunks should go into the prompt?", a: "As many as fit the evidence budget after deduplication and thresholds, often 3 to 8. More is not better if the extra chunks are weak." },
      { q: "Is a bigger context window a replacement for ranking?", a: "Not really. Models can miss evidence buried among irrelevant text, and every extra token costs time and money." },
    ],
  },

  "rag-search-and-ranking/rag-retrieval-auth-boundary": {
    plain: [
      "A knowledge assistant often holds documents that not everyone may read. At Contoso, support agents can read public and internal articles, but only the billing team may read billing procedures. The assistant must respect that, every time.",
      "Telling the model not to reveal restricted text is not enough. If the text reaches the model, it can appear in the answer, be paraphrased, or be pulled out by a clever question. The only safe rule is that restricted text never reaches the model for a caller who may not see it.",
      "So the permission check happens inside the search. The server works out the caller's scopes from their verified login, and every search query includes a filter that keeps only chunks whose visibility is in those scopes.",
      "Then you prove it. A test runs the same question as a support agent and as a billing user and checks that a billing-only canary document appears for one and never for the other. Caches need the same care: a stored answer must only be reused for a caller with the same scopes.",
    ],
    deepDive: [
      {
        heading: "Filtering by scope inside the query",
        body: "The API verifies the caller's token, looks up their scopes on the server and passes them to the search function as a list, for example ['public', 'internal']. Each candidate query, keyword and vector, includes visibility = ANY($scopes) in its WHERE clause alongside status = 'active'. Because the filter runs before LIMIT, the top 20 are the top 20 the caller may see, and no restricted chunk is ever ranked, reranked or logged.\n\nNever accept scopes from the request body or a query string. Never filter in Python after fetching results either: it leaves you with fewer results than intended, and restricted text has already passed through your process, where logs or traces may capture it.",
        bullets: ["Scopes come from the verified identity only", "Filter in every candidate query, before LIMIT", "No restricted text in logs, traces or caches", "Re-check citations against visible evidence at answer time"],
      },
      {
        heading: "Row-level security as a second guard",
        body: "PostgreSQL row-level security (RLS) lets the database itself refuse rows. After ALTER TABLE chunks ENABLE ROW LEVEL SECURITY, a policy such as USING (visibility = ANY(string_to_array(current_setting('app.scopes', true), ','))) limits which rows a role can read. The API sets app.scopes per request with SET LOCAL inside a transaction, so the value cannot leak to the next request on a pooled connection.\n\nKnow the exceptions. Superusers and roles with BYPASSRLS skip policies, and so does the table owner unless you also run ALTER TABLE ... FORCE ROW LEVEL SECURITY. So the application should connect as a separate, non-owner role. RLS does not replace the WHERE filter; it catches the day someone writes a new query and forgets it.",
        visual: {
          type: "layers",
          title: "Defence in depth for retrieval",
          layers: [
            { label: "Answer check", detail: "Citations must be in the caller's visible evidence" },
            { label: "Query filter", detail: "visibility = ANY(scopes) before LIMIT" },
            { label: "Row-level security", detail: "Database policy for the app role" },
            { label: "Identity", detail: "Verified token mapped to scopes on the server" },
          ],
        },
      },
      {
        heading: "Testing with two scopes and a canary",
        body: "A permission test needs a positive and a negative half. Put a unique phrase, such as canary-chargeback-77, in the billing-only document KB-9001. Run several questions that should find it as a billing user and assert it is found. Run the same questions as a support user and assert that neither the doc_id nor the phrase appears in results, the prompt sent to the model stub, the answer, or the logs.\n\nWithout the positive half, the negative test could pass simply because the document is never retrieved for anyone. Run the test in CI on every change to retrieval code, prompts or schema, and include an RLS test that queries the table directly as the app role with the support scopes.",
      },
      {
        heading: "Cache keys that respect identity and data",
        body: "Caching retrieval results or answers saves time and money, but a cache is a shortcut around your permission filter. If the key is only the question text, a billing user's answer, built from billing documents, can be served to a support agent asking the same thing.\n\nBuild the key from everything that changes the result: the normalized question, the caller's sorted scopes, the index or data version, the embedding model, and the retrieval and prompt settings. Using scopes rather than user ID lets callers with identical permissions share entries. When ingest changes the data version, old entries simply stop matching. Hash the key so personal data does not sit in plain text in the cache.",
        bullets: ["Key: question + sorted scopes + data version + model + settings", "Scopes, not user ID, allow safe sharing", "New ingest run = new data version", "Hash the key; set a time to live"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Unsafe and safe permission patterns",
        columns: [
          { title: "Unsafe", points: ["Prompt says do not reveal billing text", "Filter results in Python after LIMIT", "Scopes read from the request body", "Cache keyed by question only"] },
          { title: "Safe", points: ["Restricted text never retrieved", "Filter in SQL before LIMIT, plus RLS", "Scopes derived from a verified token", "Cache keyed by scopes and data version"] },
        ],
      },
    ],
    examples: [
      {
        title: "A row-level security policy for chunks",
        explanation: "Prerequisites: a local PostgreSQL where you own the chunks table. Step 1: create a non-owner role kb_app and grant it SELECT. Step 2: enable RLS and add a policy that reads scopes from a setting. Step 3: in a transaction, SET LOCAL ROLE kb_app and SET LOCAL app.scopes. Expected evidence: with 'public,internal' the count of billing chunks is 0; with 'public,internal,billing' it is above 0. Rollback: DROP POLICY and DISABLE ROW LEVEL SECURITY.",
        code: {
          lang: "sql",
          code: "CREATE ROLE kb_app LOGIN PASSWORD 'example-only';\nGRANT SELECT ON chunks TO kb_app;\nALTER TABLE chunks ENABLE ROW LEVEL SECURITY;\nCREATE POLICY chunks_by_scope ON chunks FOR SELECT TO kb_app\n  USING (visibility = ANY (string_to_array(current_setting('app.scopes', true), ',')));\n\nBEGIN;\nSET LOCAL ROLE kb_app;\nSET LOCAL app.scopes = 'public,internal';\nSELECT count(*) FROM chunks WHERE visibility = 'billing';  -- expect 0\nCOMMIT;",
        },
      },
      {
        title: "A scope-aware cache key",
        explanation: "Two support agents ask 'What is the refund window?' and should share one cache entry. A billing user asking the same must get a separate entry. After tonight's ingest, all entries must stop matching. Step 1: normalize the question. Step 2: sort the scopes. Step 3: include the data version and settings. Step 4: hash. Expected evidence: the two support keys are equal; the billing key differs; changing data_version changes every key.",
        code: {
          lang: "python",
          code: "import hashlib, json\n\ndef cache_key(question: str, scopes: list[str], data_version: str, cfg: dict) -> str:\n    payload = {\n        \"q\": \" \".join(question.lower().split()),\n        \"scopes\": sorted(scopes),\n        \"data\": data_version,\n        \"model\": cfg[\"embedding_model\"],\n        \"settings\": cfg[\"retrieval_version\"],\n    }\n    raw = json.dumps(payload, sort_keys=True)\n    return \"rag:\" + hashlib.sha256(raw.encode()).hexdigest()",
        },
      },
    ],
    cheatSheet: [
      "Restricted text must never reach the model; prompts are not access control",
      "Scopes come from a verified token, never from the request body",
      "WHERE visibility = ANY($scopes) in every candidate query, before LIMIT",
      "RLS: ENABLE ROW LEVEL SECURITY + CREATE POLICY; owner bypasses unless FORCE",
      "Set per-request scopes with SET LOCAL inside a transaction",
      "Permission tests need a positive and a negative case with a canary",
      "Cache key = question + sorted scopes + data version + model + settings",
    ],
    quiz: [
      {
        q: "Where should the permission filter be applied?",
        options: ["In the system prompt", "Inside the retrieval query, before LIMIT", "In the browser", "After the model answers"],
        answer: 1,
        why: "Filtering in the query means restricted chunks are never candidates and never reach the model.",
      },
      {
        q: "RLS is enabled on chunks, but the app still sees billing rows. What is a likely cause?",
        options: ["The app connects as the table owner without FORCE ROW LEVEL SECURITY", "The GIN index is missing", "The embedding dimension is wrong", "ts_rank is too high"],
        answer: 0,
        why: "Table owners, superusers and BYPASSRLS roles skip policies unless the owner is forced.",
      },
      {
        q: "Why does the canary test also assert the billing user can find KB-9001?",
        options: ["To measure latency", "To test the cache", "To fill the context budget", "To prove the negative assertion is not passing just because the document is never found"],
        answer: 3,
        why: "A positive control shows the test can detect the document at all.",
      },
      {
        q: "Which cache key is safe for retrieval results?",
        options: ["The question text", "The user's email", "Question, sorted scopes, data version and settings", "The current date"],
        answer: 2,
        why: "The key must capture everything that changes what the caller may see and what the index holds.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add a scopes parameter to your keyword and vector search functions and include visibility = ANY(%s) in both queries.",
        hint: "Pass a Python list; psycopg adapts it to a PostgreSQL array.",
        solution: "def keyword_search(q: str, scopes: list[str], limit: int = 20):\n    return conn.execute(\n        \"SELECT chunk_id FROM chunks, websearch_to_tsquery('english', %s) tq\"\n        \" WHERE tsv @@ tq AND status = 'active' AND visibility = ANY(%s)\"\n        \" ORDER BY ts_rank(tsv, tq) DESC LIMIT %s\",\n        (q, scopes, limit),\n    ).fetchall()",
      },
      {
        level: "medium",
        task: "Write a pytest test that runs five billing questions under two scopes and checks the canary doc_id and phrase never appear for the support scope, in results or in the prompt sent to the model stub.",
        hint: "Make the model stub record the prompts it receives.",
        solution: "SUPPORT, BILLING = [\"public\", \"internal\"], [\"public\", \"internal\", \"billing\"]\n\n@pytest.mark.parametrize(\"q\", BILLING_QUESTIONS)\ndef test_canary_boundary(q, assistant, stub_model):\n    found = assistant.ask(q, scopes=BILLING)\n    assert \"KB-9001\" in found.retrieved_doc_ids\n    stub_model.prompts.clear()\n    denied = assistant.ask(q, scopes=SUPPORT)\n    assert \"KB-9001\" not in denied.retrieved_doc_ids\n    assert not any(\"canary-chargeback-77\" in p for p in stub_model.prompts)",
      },
      {
        level: "hard",
        task: "Add RLS as a second guard, connect the app as a non-owner role, and show that a deliberately unfiltered query still returns no billing rows for a support request.",
        hint: "Set the role and app.scopes with SET LOCAL at the start of each request transaction.",
        solution: "@contextmanager\ndef request_conn(scopes: list[str]):\n    conn = pool.getconn()  # pool logs in as kb_app, not the owner\n    with conn.transaction():\n        conn.execute(\"SELECT set_config('app.scopes', %s, true)\", (\",\".join(scopes),))\n        yield conn\n    pool.putconn(conn)\n\n# Test: a query with no WHERE on visibility\nrows = conn.execute(\"SELECT doc_id FROM chunks\").fetchall()\nassert \"KB-9001\" not in {r[0] for r in rows}\n# set_config(..., true) is the function form of SET LOCAL.",
      },
    ],
    faq: [
      { q: "Is it enough to hide restricted citations in the answer?", a: "No. The model has already read the restricted text and may paraphrase it. Filter before retrieval so the text never reaches the model." },
      { q: "Do I need row-level security if my queries already filter?", a: "It is not required, but it is a cheap second guard against a future query that forgets the filter." },
      { q: "Should cache entries be per user?", a: "Per scope set is enough and allows sharing between users with identical permissions. Add the user ID only if results depend on more than scopes." },
    ],
  },
};

export default extra;
