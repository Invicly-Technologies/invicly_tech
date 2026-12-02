import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "rag-agent-production-operations/rag-agent-trace-and-cost": {
    plain: [
      "Once the assistant is live, people will say it feels slow, or it said it did not know, or it got something wrong. To find out why, you need a record of what happened inside each request. That record is a trace. It is made of spans, and each span is one timed step: searching, calling the model, calling a tool.",
      "All the spans of one request share a trace ID, so you can line them up and see that the search took 80 milliseconds but the model took 3 seconds. Give the same ID back to the user as a request ID. When they report a problem, you can find the exact trace.",
      "From many traces you get the health numbers. Latency at p50 (the typical request) and p95 (the slow ones). How often the assistant abstains. Which failures happen: timeouts, denied tools, invalid output. And how much each request costs in model tokens.",
      "There is one big rule. Traces must not become a copy of everything people asked and every document they saw. Questions can contain personal data, and passages can be confidential. So spans store IDs, counts and timings, not the text itself.",
    ],
    deepDive: [
      {
        heading: "Span names and attributes from the GenAI conventions",
        body: "OpenTelemetry publishes semantic conventions for generative AI, now maintained in their own repository and still marked Development, so names may change. They suggest naming an inference span as the operation and model, such as chat followed by the model ID, a tool span as execute_tool followed by the tool name, and a retrieval span as retrieval. Useful attributes include gen_ai.operation.name, gen_ai.provider.name, gen_ai.request.model, gen_ai.usage.input_tokens, gen_ai.usage.output_tokens, gen_ai.tool.name and gen_ai.retrieval.top_k.\n\nUsing shared names lets tracing tools recognise your spans. Add your own attributes under an app prefix for things the conventions do not cover, such as returned source IDs, caller scope names, outcome and prompt version. Pin the conventions version you followed in your docs.",
        bullets: ["chat plus the model ID for model calls", "execute_tool plus the tool name for tools", "retrieval for search steps", "app.* for your own attributes"],
      },
      {
        heading: "Keeping sensitive content out",
        body: "In the GenAI conventions, attributes that carry content, such as gen_ai.input.messages, gen_ai.output.messages, gen_ai.tool.call.arguments, gen_ai.tool.call.result and gen_ai.retrieval.query.text, are opt-in. Keep them off in production. Record what you need to debug without the text: source IDs, hit counts, scores rounded to two decimals, token counts, finish reasons and the prompt version.\n\nAdd a second safety net in the pipeline. Many OpenTelemetry Collector setups use processors that delete or hash attributes before export. Hash user IDs with a secret salt so you can count unique users without storing who they are. Write a test that runs a fixture request containing a fake email address and asserts it appears in no exported span.",
        visual: {
          type: "compare",
          title: "Record this, not that",
          columns: [
            { title: "Record", points: ["Source IDs and hit count", "Token counts and model ID", "Outcome and failure code", "Hashed user ID"] },
            { title: "Do not record", points: ["Question text", "Retrieved passages", "Answer text", "Raw email or name"] },
          ],
        },
      },
      {
        heading: "Latency percentiles and failure modes",
        body: "Averages hide pain. If 90 requests take 1 second and 10 take 12 seconds, the mean is 2.1 seconds, which describes nobody. Percentiles are better: p50 is the median, p95 is the time 95 percent of requests beat. Compute them per route and per version, and break total time into retrieval, model and tool shares using span durations.\n\nGive every non-answer a code from a short fixed list: abstain_no_evidence, deny_scope, clarify, tool_timeout, model_unavailable, invalid_output, budget_exhausted, client_cancelled. Counting codes per hour shows drift. A jump in abstain_no_evidence after a release often means the index or filters broke, even with zero errors.",
        bullets: ["p50, p95 per route and version", "Split time by retrieval, model and tool spans", "Fixed list of outcome and failure codes", "Alert on rate changes, not just errors"],
      },
      {
        heading: "Spend per request",
        body: "Cost comes from model spans: input tokens times input price plus output tokens times output price, summed across every model call in the trace. Agents make several calls, so cost per request varies more than for fixed RAG. Keep a price table per model ID in versioned config, record the estimated cost on the root span and aggregate daily totals and p95 cost per request.\n\nSet a budget per request in the agent and a daily budget with an alert. When cost per request rises without a change in traffic, look for longer prompts, more tool loops or a model change. With the fixture model, costs are illustrative; say so on dashboards built from local runs.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "One request and its spans",
        actors: ["Client", "API", "Retriever", "Model"],
        messages: [
          { from: 0, to: 1, label: "POST /ask (request ID r-81f2)" },
          { from: 1, to: 2, label: "retrieval span: top_k 8, scope staff" },
          { from: 2, to: 1, label: "5 source IDs, 70 ms" },
          { from: 1, to: 3, label: "chat span: 1,900 input tokens" },
          { from: 3, to: 1, label: "210 output tokens, 1.8 s" },
          { from: 1, to: 0, label: "answer, citations, request ID" },
        ],
      },
    ],
    examples: [
      {
        title: "Finding a slow tail",
        explanation: "Users report the assistant is sometimes very slow. Step 1: compare p50 and p95: 1.4 s and 9.8 s. Step 2: filter traces above p95 and group spans by name. Step 3: execute_tool ticket_status takes 8 seconds in most of them and ends with status timeout. Step 4: the tool has no deadline shorter than the request deadline. Fix: give the tool a 2-second timeout and return a partial answer with a ticket_unavailable code. Step 5: after release, p95 drops to 3.6 s and the new code is visible in counts.",
      },
      {
        title: "Percentiles and cost from exported spans",
        explanation: "Step 1: export root spans from a local run to JSON Lines with duration_ms and estimated cost. Step 2: compute p50 and p95 with statistics.quantiles. Step 3: sum cost and count outcomes. This is enough for a weekly report without any hosted tool.",
        code: {
          lang: "python",
          code: "import json, statistics\nfrom collections import Counter\n\nrows = [json.loads(l) for l in open(\"spans.jsonl\")]\nroots = [r for r in rows if r[\"parent_id\"] is None]\nms = [r[\"duration_ms\"] for r in roots]\ncuts = statistics.quantiles(ms, n=100)\nprint(\"p50\", round(cuts[49]), \"p95\", round(cuts[94]))\nprint(\"spend\", round(sum(r[\"app.cost_usd\"] for r in roots), 4))\nprint(Counter(r[\"app.outcome\"] for r in roots).most_common())",
        },
      },
    ],
    cheatSheet: [
      "One trace ID per request; return it to the caller as the request ID",
      "Span names: chat + model ID, execute_tool + tool name, and retrieval",
      "Content attributes (messages, tool args, query text) are opt-in: keep them off",
      "Track p50 and p95, not the mean",
      "Fixed outcome codes: answer, abstain, deny, clarify, timeout, unavailable, invalid",
      "Cost = sum over model spans of tokens x price; record on the root span",
      "Test that a fake email in a request appears in no exported span",
    ],
    quiz: [
      {
        q: "Which attribute is safest to record on a retrieval span in production?",
        options: ["The user's question", "The returned source IDs", "The full retrieved passages", "The answer text"],
        answer: 1,
        why: "IDs let you debug which documents were found without copying their content.",
      },
      {
        q: "90 requests take 1 s and 10 take 12 s. Which number best shows the slow tail?",
        options: ["The mean, 2.1 s", "The minimum, 1 s", "The p50, 1 s", "The p95, about 12 s"],
        answer: 3,
        why: "p95 captures the slow requests that averages and medians hide.",
      },
      {
        q: "After an index release, errors stay at zero but abstain_no_evidence triples. What is most likely?",
        options: ["Retrieval is returning fewer relevant results, for example a bad filter or index", "Users are happier", "The model is cheaper", "Tracing is broken"],
        answer: 0,
        why: "Abstentions rising without errors usually means search stopped finding evidence.",
      },
      {
        q: "What status do the OpenTelemetry GenAI semantic conventions currently have?",
        options: ["Stable and frozen", "Deprecated", "Development, so names may still change", "Vendor-specific only"],
        answer: 2,
        why: "The conventions are marked Development, so pin the version you follow.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List six outcome or failure codes for the assistant and one sentence on when each is used.",
        hint: "Think about evidence, access, ambiguity and each dependency.",
        solution: "answer: grounded answer with citations\nabstain_no_evidence: no permitted source supports an answer\ndeny_scope: answer exists only outside the caller's scopes\nclarify: request has two valid readings\ntool_timeout: a tool missed its deadline\nmodel_unavailable: provider or stub could not be reached",
      },
      {
        level: "medium",
        task: "Write a function that removes any span attribute whose key is in a deny list or whose value looks like an email address.",
        hint: "Use a simple regular expression for emails and keep everything else.",
        solution: "import re\nEMAIL = re.compile(r\"[\\w.+-]+@[\\w-]+\\.[\\w.]+\")\nDENY = {\"gen_ai.input.messages\", \"gen_ai.output.messages\",\n        \"gen_ai.tool.call.arguments\", \"gen_ai.retrieval.query.text\"}\ndef scrub(attrs):\n    return {k: v for k, v in attrs.items()\n            if k not in DENY and not (isinstance(v, str) and EMAIL.search(v))}",
      },
      {
        level: "hard",
        task: "From exported spans (id, parent_id, name, duration_ms), compute for each request the share of time spent in model, retrieval and tool spans.",
        hint: "Group child spans by parent; classify by name prefix chat, retrieval or execute_tool.",
        solution: "from collections import defaultdict\ndef shares(spans):\n    roots = {s[\"id\"]: s for s in spans if s[\"parent_id\"] is None}\n    acc = defaultdict(lambda: defaultdict(float))\n    for s in spans:\n        if s[\"parent_id\"] in roots:\n            kind = s[\"name\"].split()[0]\n            acc[s[\"parent_id\"]][kind] += s[\"duration_ms\"]\n    return {rid: {k: round(v / roots[rid][\"duration_ms\"], 2) for k, v in d.items()}\n            for rid, d in acc.items()}",
      },
    ],
    faq: [
      { q: "Do I need a paid observability service?", a: "No. The OpenTelemetry SDK can export to the console or to a local collector and open-source tools such as Jaeger. Hosted services are optional and often have free tiers." },
      { q: "How can I debug a bad answer without logging the text?", a: "Use the request ID to find the trace, then replay the request in a safe environment with the same source IDs, prompt version and model. Store content only in a short-lived, access-controlled debug store if policy allows it." },
      { q: "Should I log token counts for the fixture model?", a: "Yes, so the pipeline is tested end to end, but label cost figures from the fixture as illustrative." },
    ],
  },

  "rag-agent-production-operations/rag-agent-index-release": {
    plain: [
      "The assistant depends on several moving parts: the prompt, the chat model, the embedding model that turns text into vectors, the way documents are cut into chunks, and the documents themselves. Change any one and answers can change. Some of these must change together. If you switch embedding models, every stored vector must be rebuilt, because old and new vectors cannot be compared.",
      "So treat them as one release with a version, like release r7. A small record, the manifest, lists exactly which prompt, models, chunker and document snapshot r7 uses. Every vector row is tagged with its release.",
      "You build the new index next to the old one while the old one keeps serving users. Then you test it: first with the golden dataset, then with real requests that also go to the new version but whose answers are not shown, or with a small share of users.",
      "If it passes, you flip one setting so r7 becomes active. If problems appear, you flip it back. Because the old index is still there, rolling back takes seconds instead of hours.",
    ],
    deepDive: [
      {
        heading: "What goes in the release manifest",
        body: "A manifest is a small, versioned record that answers: what exactly is serving right now? Include a release ID, the prompt version, the chat model ID, the embedding model ID and its output dimension, the chunker name and settings, the corpus snapshot ID, the creation time and the evaluation report it passed. Store it in a table, and keep the same release ID on every vector row and in every trace.\n\nThis is what makes compatibility checkable. At startup the API reads the active manifest and refuses to start if the query embedding model it is configured with does not match the manifest. In traces, the release ID lets you split latency and abstention by release, which is how you see a candidate's effect.",
        bullets: ["release_id, prompt_version, chat_model", "embedding_model and dimension", "chunker version and settings", "corpus snapshot and eval report link"],
      },
      {
        heading: "Building beside the old index in PostgreSQL",
        body: "With pgvector, a vector column has a fixed dimension, such as vector(768). If the new embedding model has a different dimension, add a new table (or a new column) rather than altering the old one. Load vectors in batches, then create the approximate index. pgvector supports HNSW and IVFFlat indexes; its documentation recommends CREATE INDEX CONCURRENTLY in production so writes are not blocked. That command cannot run inside a transaction block, so run it as its own statement.\n\npgvector can index the vector type up to 2,000 dimensions; halfvec allows more. Check this limit before choosing a large embedding model. The query code reads the active release, then queries that release's table with a query vector from that release's embedding model.",
        visual: {
          type: "layers",
          title: "Two releases side by side",
          layers: [
            { label: "active_release", detail: "One row: kb points to r6 or r7" },
            { label: "chunk_vectors_r7", detail: "Candidate: new model, vector(768), HNSW" },
            { label: "chunk_vectors_r6", detail: "Current: old model, vector(384), HNSW" },
            { label: "chunks and documents", detail: "Shared text, IDs, scopes and versions" },
          ],
        },
      },
      {
        heading: "Candidate traffic: shadow and canary",
        body: "Offline evaluation uses your golden dataset, which cannot cover every real phrasing. Candidate traffic fills the gap. In shadow mode the API serves the current release as usual and also runs the candidate in the background, recording only outcome codes, source IDs, latency and cost for comparison. Users never see the candidate's answers. In canary mode, a small, stable share of callers (for example by hashing the user ID) is served by the candidate.\n\nShadow mode doubles cost while it runs, so time-box it. For both modes, compare the same metrics: outcome mix, overlap of source IDs with the current release, abstentions, p95 latency, cost per request and any cross-scope hits. Permission filters must apply to the candidate exactly as to the current release.",
      },
      {
        heading: "Rollback criteria and the switch",
        body: "Write rollback criteria before the release and make them measurable. Typical examples: any cross-scope disclosure; abstention rate more than 5 percentage points above the current release over an hour; p95 latency above the budget for 15 minutes; golden smoke cases failing. Name who can trigger a rollback.\n\nThe switch itself is one row update in a transaction. Because the API reads the active release per request (or caches it briefly), the change takes effect quickly with no deploy. Rollback is the same update back to r6. Keep r6's table and index until a set window has passed, for example a week, then drop them in a separate change.",
        bullets: ["Any cross-scope disclosure: roll back immediately", "Abstention or latency over limit for a set period", "Smoke cases failing after the switch", "Keep the previous release until the window ends"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Which changes need a re-embed?",
        columns: [
          { title: "Prompt or chat model change", points: ["Vectors stay valid", "Re-run golden dataset", "Can use canary directly", "Rollback is a config change"] },
          { title: "Chunker change", points: ["Chunk IDs and text change", "Re-embed every chunk", "Citations shift to new sections", "Build beside the old index"] },
          { title: "Embedding model change", points: ["All vectors incompatible", "Dimension may change", "Query and index must switch together", "Build beside, then switch pointer"] },
        ],
      },
    ],
    examples: [
      {
        title: "Releasing a new embedding model",
        explanation: "Prerequisites: release r6 active, golden dataset v3, local stack running. Step 1: create manifest r7 with the new model and 768 dimensions. Step 2: create chunk_vectors_r7, embed all chunks in batches and confirm row counts match chunks. Step 3: create the HNSW index concurrently. Step 4: run the golden dataset against r7; recall improves and leaks stay at zero. Step 5: shadow traffic for a day; abstentions match r6 within one point. Step 6: switch the pointer. Evidence: traces show release_id r7. Rollback: set the pointer back to r6.",
        code: {
          lang: "sql",
          code: "INSERT INTO releases (release_id, embedding_model, dim, chunker, prompt_version)\nVALUES ('r7', 'embed-model-b', 768, 'headings-v2', 'answer-v5');\nSELECT count(*) FROM chunk_vectors_r7;  -- must equal count of chunks\nCREATE INDEX CONCURRENTLY chunk_vectors_r7_hnsw\n  ON chunk_vectors_r7 USING hnsw (embedding vector_cosine_ops);\nBEGIN;\nUPDATE active_release SET release_id = 'r7' WHERE name = 'kb';\nCOMMIT;",
        },
      },
      {
        title: "A canary rollback",
        explanation: "A prompt change ships as r8 to 10 percent of callers chosen by hashing the user ID. Step 1: after 30 minutes, the canary shows abstentions at 19 percent against 11 percent on r7, breaking the 5-point criterion. Step 2: the on-call engineer sets the canary share to zero. Step 3: traces confirm no new r8 spans. Step 4: the team adds three cases reproducing the abstentions to the golden dataset before trying again. No index rebuild was needed, because the prompt change reused r7's vectors.",
      },
    ],
    cheatSheet: [
      "Prompt, chat model, embedding model, chunker and corpus ship as one versioned release",
      "Tag every vector row and every trace with release_id",
      "Embedding model change means re-embed everything; never mix models in one search",
      "CREATE INDEX CONCURRENTLY: avoids blocking writes; cannot run inside a transaction",
      "pgvector indexes the vector type up to 2,000 dimensions; halfvec goes higher",
      "Shadow: candidate runs, answers hidden; canary: small share of users served",
      "Switch and roll back by updating one active-release row",
    ],
    quiz: [
      {
        q: "You change only the prompt. What must be rebuilt?",
        options: ["All vectors", "The HNSW index", "Nothing in the index; re-run evaluation", "The documents table"],
        answer: 2,
        why: "Prompt changes do not affect stored vectors, but answers still need re-evaluation.",
      },
      {
        q: "Why build the new index in a separate table instead of updating vectors in place?",
        options: ["Updating in place mixes old and new model vectors during the change and makes rollback slow", "PostgreSQL cannot update vectors", "Separate tables are always faster", "pgvector requires one table per model"],
        answer: 0,
        why: "Side-by-side builds keep the current release intact and make rollback a pointer change.",
      },
      {
        q: "What is shadow traffic?",
        options: ["Traffic from bots", "Requests replayed from last year", "Requests with no user ID", "Real requests also sent to the candidate, whose answers are not shown"],
        answer: 3,
        why: "Shadow mode compares behaviour on real requests with no user impact.",
      },
      {
        q: "Which is a good rollback criterion?",
        options: ["The team does not like the new prompt", "Any cross-scope disclosure on the candidate", "The candidate is new", "Cost dropped"],
        answer: 1,
        why: "Criteria must be measurable, agreed in advance and tied to real harm.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the fields of a release manifest for a release that changes only the chat model.",
        hint: "Everything else keeps the previous values.",
        solution: "release_id: r8\nprompt_version: answer-v5 (unchanged)\nchat_model: chat-model-c (new)\nembedding_model: embed-model-b, dim 768 (unchanged)\nchunker: headings-v2 (unchanged)\ncorpus_snapshot: 2026-11-30 (unchanged)\neval_report: evals/r8.json",
      },
      {
        level: "medium",
        task: "Write a startup check in Python that refuses to start when the configured embedding model or dimension differs from the active release.",
        hint: "Read the active release from the database and compare to settings.",
        solution: "def check_release(conn, settings):\n    row = conn.execute(\n        \"SELECT r.release_id, r.embedding_model, r.dim FROM releases r \"\n        \"JOIN active_release a USING (release_id) WHERE a.name = 'kb'\").fetchone()\n    if (row.embedding_model, row.dim) != (settings.embed_model, settings.embed_dim):\n        raise RuntimeError(\n            f\"release {row.release_id} uses {row.embedding_model}/{row.dim}, \"\n            f\"app configured for {settings.embed_model}/{settings.embed_dim}\")\n    return row.release_id",
      },
      {
        level: "hard",
        task: "Write a function that picks a stable canary bucket per user (0 to 99) and decides which release serves the request given a canary percentage.",
        hint: "Hash the user ID with a salt using hashlib; the same user must always land in the same bucket.",
        solution: "import hashlib\ndef pick_release(user_id, current, candidate, canary_pct, salt=\"kb-canary-1\"):\n    h = hashlib.sha256(f\"{salt}:{user_id}\".encode()).digest()\n    bucket = int.from_bytes(h[:4], \"big\") % 100\n    return candidate if bucket < canary_pct else current",
      },
    ],
    faq: [
      { q: "Can I keep two embedding models in one column?", a: "Not usefully. A vector column has one dimension, and even with the same dimension, vectors from different models are not comparable. Use a separate table or column per embedding release." },
      { q: "How long should I keep the old index?", a: "Until the rollback window you agreed on has passed with healthy metrics, often days to a week. Then drop it in a separate, reviewed change." },
      { q: "Is shadow traffic worth the extra cost?", a: "For embedding or chunker changes it usually is, because they affect every query. Time-box it and sample a share of requests if cost is a concern." },
    ],
  },

  "rag-agent-production-operations/rag-agent-deploy-and-recover": {
    plain: [
      "Reproducible means that anyone on the team can start the same assistant on their laptop and get the same results. Three parts are needed: the API, PostgreSQL with the pgvector extension, and the fixture model, a stand-in that always gives the same reply. Docker Compose starts all three from one file with one command.",
      "Things will break. The database disk fills up, a model provider has an outage, someone loads a document that cannot be parsed. Recovery is about knowing in advance what happens and how to fix it, and having tried it once when nothing was on fire.",
      "The most important drill is restoring the database. A backup file you have never restored is a hope, not a backup. So you take a dump, restore it into a fresh database, and run a few golden test cases against it to prove it works.",
      "You can also run the stack on a hosted platform. That usually costs money, so the local Compose stack stays the reference. Document the hosted option, but keep everything testable for free.",
    ],
    deepDive: [
      {
        heading: "The Compose stack, step by step",
        body: "Prerequisites: Docker with the Compose plugin, Git and the repository. The compose file defines db, api and, if the stub is a separate service, fixture-model. Pin image tags, including the pgvector image with its PostgreSQL version. Give the database a health check using pg_isready, and make the API depend on it with condition service_healthy. Put secrets in an untracked .env file and commit an .env.example with placeholders.\n\nSteps: docker compose up -d --wait starts the stack and waits for health checks. Then run migrations, load the synthetic corpus, and call GET /health and a sample POST /ask. Evidence: healthy services in docker compose ps, a JSON answer with citation IDs and a request ID. Cleanup: docker compose down stops the stack; adding -v also deletes the database volume.",
        bullets: ["docker compose up -d --wait", "docker compose ps shows healthy", "Load fixtures, then call /health and /ask", "docker compose down -v removes data too"],
      },
      {
        heading: "The API container",
        body: "FastAPI's container guide builds an image from a slim Python base, installs pinned requirements first to use the layer cache, then copies the app and starts it with the fastapi run command (or Uvicorn directly). Run one process per container and let the platform scale containers. The app reads DATABASE_URL and MODEL_MODE from environment variables, with fixture as the default so a fresh checkout never calls a paid model.\n\nExpose two checks. Liveness (is the process up) returns 200 if the app can respond at all. Readiness (can it serve) checks the database connection, the active release and the model client. Keep them separate so a model outage marks the service not ready without the platform restarting a healthy process over and over.",
      },
      {
        heading: "Backup and restore with pg_dump",
        body: "pg_dump writes a logical backup of one database; the custom format (-Fc) is compressed and lets pg_restore pick objects and run in parallel. pg_dump does not include roles or other cluster-wide settings; pg_dumpall --globals-only covers those. The dump includes the CREATE EXTENSION for pgvector, so the target server must have pgvector installed.\n\nThe drill: take a dump, create a fresh database, restore into it, then point a copy of the API at it and run smoke cases. Record the dump size, how long the restore took and whether smoke cases passed. That time is your realistic recovery time for this data size. Hosted databases usually add automated backups and point-in-time recovery; document what your chosen provider offers rather than assuming.",
        visual: {
          type: "flow",
          title: "Restore drill with evidence",
          steps: [
            { label: "pg_dump -Fc", detail: "Write kb.dump, note size" },
            { label: "createdb kb_restore", detail: "Fresh empty database" },
            { label: "pg_restore", detail: "Load dump, note duration" },
            { label: "Count rows", detail: "documents, chunks, vectors match" },
            { label: "Smoke cases", detail: "Golden subset passes" },
          ],
        },
      },
      {
        heading: "Drills for invalid sources and unavailable dependencies",
        body: "Invalid source drill: drop a malformed file into the ingest folder and run ingestion. Expected evidence: the file is recorded as failed with a reason, nothing from it reaches the index, and existing documents still answer. Unavailable model drill: stop the fixture-model service or set the model URL to a closed port. Expected: readiness fails, /ask returns a user-safe error code such as model_unavailable with the request ID (or a documented fallback), and no answer is made up. Database down drill: stop db; expected: readiness fails and the API returns a service error, never a model-only answer without citations or access checks.\n\nAfter each drill, restart the service and confirm smoke cases pass. Write the results in a short runbook: trigger, symptom, expected behaviour, recovery steps, time taken.",
        bullets: ["Bad source: logged as failed, not indexed", "Model down: safe error, readiness false", "DB down: no ungrounded answers", "Record each drill in the runbook"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Failure and expected behaviour",
        root: "Dependency failures",
        children: [
          { label: "Model unavailable", children: ["Readiness false", "model_unavailable error", "Optional fixed-RAG extract fallback"] },
          { label: "Database down", children: ["Readiness false", "Service error with request ID", "No model-only answers"] },
          { label: "Tool timeout", children: ["Partial answer or escalation", "tool_timeout code in trace"] },
          { label: "Invalid source", children: ["Ingest marks it failed", "Index unchanged"] },
        ],
      },
    ],
    examples: [
      {
        title: "Running the backup and restore drill",
        explanation: "Prerequisites: stack running with fixtures loaded. Step 1: dump the kb database from the db container to a local file. Step 2: create kb_restore and restore into it. Step 3: compare row counts between kb and kb_restore. Step 4: start the API with DATABASE_URL pointing at kb_restore and run the smoke subset. Expected evidence: equal counts and passing cases. Cleanup: drop kb_restore and delete the dump if it is not needed.",
        code: {
          lang: "bash",
          code: "docker compose exec -T db pg_dump -U app -Fc kb > kb.dump\ndocker compose exec -T db createdb -U app kb_restore\ndocker compose exec -T db pg_restore -U app -d kb_restore < kb.dump\ndocker compose exec -T db psql -U app -d kb_restore -c \"SELECT count(*) FROM chunks\"\n# point a test API at kb_restore and run smoke cases\npytest evals -k smoke\ndocker compose exec -T db dropdb -U app kb_restore",
        },
      },
      {
        title: "Unavailable model drill",
        explanation: "Step 1: docker compose stop fixture-model. Step 2: call GET /ready; expect 503 with a reason naming the model. Step 3: call POST /ask; expect an error body with code model_unavailable and the request ID, and no answer text. Step 4: check the trace shows the failed model span and the outcome code. Step 5: docker compose start fixture-model, wait for ready, and run smoke cases. Record the total time from stop to green.",
        code: {
          lang: "bash",
          code: "docker compose stop fixture-model\ncurl -s -o /dev/null -w \"%{http_code}\\n\" localhost:8000/ready   # expect 503\ncurl -s -X POST localhost:8000/ask -H \"Authorization: Bearer test-token\" \\\n  -H \"Content-Type: application/json\" -d '{\"question\": \"How many leave days?\"}'\ndocker compose start fixture-model\npytest evals -k smoke",
        },
      },
    ],
    cheatSheet: [
      "Pin image tags; never rely on latest",
      "healthcheck with pg_isready plus depends_on condition: service_healthy",
      "docker compose up -d --wait starts and waits for healthy services",
      "pg_dump -Fc for a compressed custom-format backup; restore with pg_restore",
      "pg_dump skips roles; use pg_dumpall --globals-only for those",
      "Target server needs pgvector installed before restoring a dump that uses it",
      "Separate liveness and readiness; a model outage means not ready, not restart",
      "Untested backup = no backup: restore and run smoke cases",
    ],
    quiz: [
      {
        q: "What does docker compose down -v do that docker compose down does not?",
        options: ["Removes images", "Removes named volumes, deleting database data", "Stops only the API", "Pulls new images"],
        answer: 1,
        why: "The -v flag also removes volumes, so use it only when you want a clean start.",
      },
      {
        q: "The model provider is down. What should /ask return?",
        options: ["A model-free guess from cached text", "An empty 200 response", "A user-safe error with a code and request ID, or a documented fallback", "A stack trace"],
        answer: 2,
        why: "Users get a clear status and support can find the trace; nothing is invented.",
      },
      {
        q: "Which statement about pg_dump is true?",
        options: ["It also backs up all roles", "It only works on an idle database", "It cannot restore into a different database", "It does not include roles; pg_dumpall --globals-only does"],
        answer: 3,
        why: "pg_dump covers one database's objects and data; roles are cluster-wide.",
      },
      {
        q: "Why separate liveness from readiness?",
        options: ["So a dependency outage marks the service not ready without restarting a healthy process", "Liveness is faster", "Readiness is required by PostgreSQL", "They are the same thing"],
        answer: 0,
        why: "Restarting does not fix a model outage; routing traffic away does.",
      },
      {
        q: "What proves that a backup works?",
        options: ["The file is large", "The dump command exited with 0", "A restore into a fresh database passes smoke tests", "It was taken at night"],
        answer: 2,
        why: "Only a tested restore shows the backup is complete and usable.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the .env.example file for the stack with placeholder values only.",
        hint: "Include database URL, model mode and any API token, all fake.",
        solution: "POSTGRES_USER=app\nPOSTGRES_PASSWORD=change-me\nPOSTGRES_DB=kb\nDATABASE_URL=postgresql://app:change-me@db:5432/kb\nMODEL_MODE=fixture\nMODEL_API_KEY=<optional-hosted-model-key>\nAPI_TEST_TOKEN=test-token",
      },
      {
        level: "medium",
        task: "Write a FastAPI readiness endpoint that checks the database and model client and returns 503 with reasons when either fails.",
        hint: "Collect reasons in a list; use JSONResponse for the 503.",
        solution: "from fastapi.responses import JSONResponse\n\n@app.get(\"/ready\")\nasync def ready():\n    reasons = []\n    if not await db_ping(): reasons.append(\"database\")\n    if not await model_client.ping(): reasons.append(\"model\")\n    if reasons:\n        return JSONResponse({\"ready\": False, \"failing\": reasons}, status_code=503)\n    return {\"ready\": True}",
      },
      {
        level: "hard",
        task: "Write a runbook entry for the database-down drill: trigger, expected symptoms, recovery steps, evidence and time target.",
        hint: "Cover what users see, what traces show and how you confirm recovery.",
        solution: "Trigger: docker compose stop db\nSymptoms: /ready 503 failing=[database]; /ask returns service_unavailable + request ID\nNever: answers without citations or scope checks\nTrace: db span error, outcome service_unavailable\nRecovery: docker compose start db; wait for healthy; /ready 200\nIf data lost: restore latest kb.dump into fresh db, repoint API\nEvidence: smoke cases pass; row counts match last known values\nTarget: back to green within 15 minutes for the fixture data set",
      },
    ],
    faq: [
      { q: "Do I need Kubernetes for this?", a: "No. Docker Compose is enough for local runs and small deployments. A managed container service is a reasonable hosted option; choose based on your team and budget." },
      { q: "How often should I run recovery drills?", a: "After any change to the database setup, and on a regular schedule such as once a quarter. Record the time taken so you notice when recovery gets slower." },
      { q: "Can I use a hosted model in the Compose stack?", a: "Yes, set MODEL_MODE and an API key in your local .env file. It may cost money, so keep fixture mode as the default for tests and CI." },
    ],
  },
};

export default extra;
