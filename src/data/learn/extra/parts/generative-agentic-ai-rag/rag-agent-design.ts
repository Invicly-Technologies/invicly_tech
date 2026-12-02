import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "rag-agent-design/rag-agent-route-and-retrieve": {
    plain: [
      "Fixed RAG treats every question the same way. It searches the documents, puts the top results into the prompt and asks the model to answer. That works well for clear policy questions, but it wastes effort on questions that are vague, that ask for one exact value, or that the documents simply cannot answer.",
      "A router adds one decision before the search. It looks at the question and picks a route from a short list your code defines: ask a clarifying question, search the documents, look up an exact value, rewrite the query and try again, or abstain. Abstain means politely declining and saying why.",
      "The router can be simple rules, a small classifier or a model call that returns one of the allowed routes. Whatever picks the route, your code checks that the choice is on the list and then runs that route. The model never gets to invent a new action.",
      "Two limits keep this safe. Query rewriting gets a small fixed number of extra tries, often one or two. And if no evidence the caller is allowed to see supports an answer, the assistant abstains instead of guessing. Finally, you test the router against fixed RAG on the same questions and keep it only if it wins.",
    ],
    deepDive: [
      {
        heading: "Designing the route list",
        body: "Start from the kinds of questions your fixture set contains, not from what sounds clever. For an internal knowledge assistant, five routes cover most cases. Clarify handles questions like \"what is the limit?\" where the user has not said which limit. Retrieve handles policy and how-to questions that need passages. Lookup handles exact facts held in structured data, such as a plan's seat limit or an office code, through a typed read-only tool. Reformulate handles a first search whose best score is under your threshold. Abstain handles questions with no permitted evidence.\n\nWrite each route as an enum value with a one-line rule for when it applies. Give the router a default for anything it cannot decide: retrieve is a safe default because the evidence check that follows will still abstain if nothing good comes back.",
        bullets: ["Routes are an enum, not free text", "Each route has a written trigger rule", "Unknown or invalid output falls back to retrieve", "Every route ends in answer, clarify or abstain"],
      },
      {
        heading: "Bounded reformulation",
        body: "Reformulation means rewriting the query to find better evidence: expanding an abbreviation, adding a product name from the conversation, or splitting a two-part question. It is useful, but each try costs a model call and a search. Without a limit, a question that has no answer in the corpus can loop until the budget runs out.\n\nSet a maximum, for example two reformulations after the first search, and make the loop count visible in the run record. Stop early when a search clears the evidence threshold. Also stop if the rewritten query is the same as one already tried after normalising case and spaces, since that search will return the same results. When the limit is reached without good evidence, the route becomes abstain with the reason no_supporting_evidence.",
        visual: {
          type: "cycle",
          title: "The reformulation loop and its exits",
          steps: [
            { label: "Search", detail: "Run the current query in caller scope" },
            { label: "Score", detail: "Best hit above threshold? Exit to answer" },
            { label: "Count", detail: "Limit reached? Exit to abstain" },
            { label: "Rewrite", detail: "New query, not seen before" },
          ],
        },
      },
      {
        heading: "Clarify and abstain are real answers",
        body: "Many teams treat clarification and abstention as failures because the user did not get a direct answer. In a knowledge assistant they are often the correct outcome. If a user asks about \"the travel limit\" and there are separate limits for domestic and international travel, guessing one gives a confident wrong answer half the time. One short question fixes that.\n\nAbstention matters even more when permissions are involved. If the only document that answers the question belongs to a scope the caller cannot see, the assistant must not hint at its content. It returns a neutral reason such as no_supporting_evidence, the same reason it would give if the document did not exist, so the response does not reveal that hidden material exists.",
        bullets: ["Ask at most one clarifying question per turn", "Offer the options you found, such as domestic or international", "Use the same abstain reason for missing and hidden evidence"],
      },
      {
        heading: "Comparing against fixed RAG",
        body: "Routing adds a decision step, which adds latency, cost and a new way to fail. It earns its place only if the overall results improve. Run fixed RAG and the routed version over the same fixture questions with the same corpus, model stub and thresholds. Record for each case the final status, whether the answer was correct, whether citations were supported, the number of model and search calls, and the time taken.\n\nLook at the results by question type. Routing usually helps on ambiguous questions, exact-value questions and unanswerable questions, and makes little difference on clear policy questions. If it hurts clear questions, for example by sending them to clarify too often, tighten the clarify rule before deciding.",
        bullets: ["Same questions, corpus, model and thresholds for both", "Compare by question type, not only the overall score", "Track calls and latency per case", "Keep the simpler design if results are equal"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Fixed RAG versus a routed assistant",
        columns: [
          { title: "Fixed RAG", points: ["One search for every question", "Predictable cost and latency", "Guesses on ambiguous questions", "Simple to test and explain"] },
          { title: "Routed assistant", points: ["Picks clarify, retrieve, lookup or abstain", "Extra decision call per question", "Handles vague and exact-value questions better", "Needs limits and its own tests"] },
        ],
      },
    ],
    examples: [
      {
        title: "Routing three questions from the fixture set",
        explanation: "Question A: \"How many days do I have to submit an expense claim?\" The router picks retrieve, the first search finds the expenses policy section with a high score, and the assistant answers with its source ID. Question B: \"What is the limit?\" The router picks clarify and asks whether the user means the expense, travel or seat limit. Question C: \"What is the parking policy at the Lisbon office?\" There is no such document. The router picks retrieve, the best score is low, two reformulations also score low, and the assistant abstains with no_supporting_evidence. Fixed RAG would have answered all three, guessing on B and C.",
      },
      {
        title: "A small router with a safe default",
        explanation: "This rule-based router is the baseline. It checks for exact-value patterns first, then for very short vague questions, and otherwise retrieves. A model-based router must beat it on the fixture set to replace it.",
        code: {
          lang: "python",
          code: "import re\n\nLOOKUP = re.compile(r'\\b(seat limit|office code|plan id)\\b', re.I)\nVAGUE = {'what is the limit?', 'how much?', 'when?'}\n\ndef route(question: str) -> str:\n    q = question.strip().lower()\n    if LOOKUP.search(q):\n        return 'lookup'\n    if q in VAGUE or len(q.split()) < 3:\n        return 'clarify'\n    return 'retrieve'  # evidence check may still abstain\n\nassert route('What is the seat limit on Team?') == 'lookup'\nassert route('What is the limit?') == 'clarify'",
        },
      },
    ],
    cheatSheet: [
      "Routes: clarify, retrieve, lookup, reformulate, abstain; a closed enum",
      "Invalid or unknown router output falls back to retrieve",
      "Cap reformulation at a small number, such as 2 extra searches",
      "Skip a rewritten query that matches one already tried after normalising",
      "Abstain with the same reason for missing and hidden evidence",
      "Compare routed and fixed RAG on identical questions, by question type",
      "A rule-based router is the baseline a model router must beat",
    ],
    quiz: [
      {
        q: "The router returns the route \"escalate_to_manager\", which is not in your enum. What should happen?",
        options: ["Run it, since the model chose it", "Add it to the enum automatically", "Treat it as invalid and fall back to the default route", "Return HTTP 500"],
        answer: 2,
        why: "The model may only pick from the closed list; anything else is invalid and takes the safe default.",
      },
      {
        q: "After two reformulations the best score is still below the threshold. What is the correct outcome?",
        options: ["Abstain with no_supporting_evidence", "Lower the threshold and answer", "Keep reformulating until a hit appears", "Answer from the model's own knowledge"],
        answer: 0,
        why: "The limit is reached without good evidence, so the assistant abstains instead of guessing.",
      },
      {
        q: "A question can only be answered by a document in a scope the caller cannot see. What should the response say?",
        options: ["That a restricted document exists", "A summary without citations", "The document title only", "The same neutral abstain reason used for missing evidence"],
        answer: 3,
        why: "Using one neutral reason avoids revealing that hidden material exists.",
      },
      {
        q: "Which question is the best fit for the lookup route?",
        options: ["How do I request parental leave?", "What is the seat limit on the Team plan?", "Can you explain our security policy?", "What is the limit?"],
        answer: 1,
        why: "Lookup fits exact values held in structured data, such as a plan's seat limit.",
      },
      {
        q: "Routed and fixed RAG score the same overall, but routing adds 400 ms per question. What should you do?",
        options: ["Keep routing because it is more advanced", "Check results by question type, and keep fixed RAG if no type improves", "Remove abstention", "Double the reformulation limit"],
        answer: 1,
        why: "Extra complexity must buy a measurable gain somewhere; otherwise the simpler design wins.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a Route enum and a Pydantic RouteDecision model, then validate the JSON {\"route\": \"teleport\"} and show that it fails.",
        hint: "Use model_validate_json and catch pydantic.ValidationError.",
        solution: "from enum import Enum\nfrom pydantic import BaseModel, ValidationError\n\nclass Route(str, Enum):\n    clarify = 'clarify'; retrieve = 'retrieve'; lookup = 'lookup'; abstain = 'abstain'\n\nclass RouteDecision(BaseModel):\n    route: Route\n\ntry:\n    RouteDecision.model_validate_json('{\"route\": \"teleport\"}')\nexcept ValidationError as e:\n    print('invalid route, fall back to retrieve:', e.error_count())",
      },
      {
        level: "medium",
        task: "Write a function retrieve_with_retries(question, search, rewrite, threshold, max_rewrites=2) that returns hits or the string 'abstain', never repeats a query and never exceeds the limit.",
        hint: "Keep a set of normalised queries and count rewrites separately from the first search.",
        solution: "def retrieve_with_retries(question, search, rewrite, threshold, max_rewrites=2):\n    seen, query = set(), question\n    for attempt in range(max_rewrites + 1):\n        seen.add(' '.join(query.lower().split()))\n        hits = search(query)\n        if hits and hits[0]['score'] >= threshold:\n            return hits\n        query = rewrite(question, query)\n        if ' '.join(query.lower().split()) in seen:\n            break\n    return 'abstain'",
      },
      {
        level: "hard",
        task: "Run fixed RAG and your routed assistant over 12 fixture questions (4 clear, 4 ambiguous, 4 unanswerable) and produce a table of status, correctness and call count per question type. Decide which design to keep.",
        hint: "Use the deterministic model stub so both runs are repeatable; count model and search calls in a shared counter.",
        solution: "1. Load the 12 cases with expected status (answered, clarify, abstained).\n2. For each design, run every case with the same stub, corpus and threshold.\n3. Record status, expected status, correct (bool), calls, elapsed ms.\n4. Group by question type and compute accuracy and mean calls.\n5. Expected evidence: routing improves ambiguous and unanswerable\n   cases, roughly equal on clear ones, with 1 extra call per case.\n6. Keep routing only if the gain outweighs the extra calls; write\n   the decision and numbers in the run notes.",
      },
    ],
    faq: [
      { q: "Is a router the same as an agent?", a: "Not quite. A router makes one choice from a fixed list and then follows a set path. An agent may make several choices in a loop. A router is often the first, safest step towards agentic behaviour." },
      { q: "Should I use a model or rules to route?", a: "Start with rules as a baseline because they are cheap and predictable. Switch to a model only if it routes your fixture questions measurably better." },
      { q: "How many reformulations are enough?", a: "Usually one or two. Measure how often a second or third try actually finds new evidence in your fixture set; if it rarely does, lower the limit." },
      { q: "Does abstaining make the assistant look worse?", a: "In testing it can lower the share of answered questions, but it removes confident wrong answers, which do far more harm in an internal knowledge tool." },
    ],
  },

  "rag-agent-design/rag-agent-evidence-aggregation": {
    plain: [
      "When the assistant searches more than once, for example after rewriting a query or splitting a two-part question, it ends up with several lists of results. Some results will repeat. Some may come from a tool rather than a search. Aggregation is the job of turning all of that into one tidy list of evidence.",
      "Each piece of evidence keeps a short history called lineage: which step found it, with which query, and at what rank. Lineage lets you answer the question \"why did the assistant cite this?\" weeks later, when a user reports a wrong answer.",
      "The assistant also keeps track of the searches it has already run. If it is about to run the same search again, it skips it. That saves time and money, and stops the agent getting stuck repeating itself.",
      "Before writing the answer, the merged list is filtered once more so only evidence the caller is allowed to see remains. The model drafts from that list only, and any citation that points outside it is rejected.",
    ],
    deepDive: [
      {
        heading: "What lineage should contain",
        body: "Lineage is metadata attached to each evidence item. Keep it small but complete enough to replay the decision. For each hit record the run ID, the step number, the tool or search that produced it, the exact query text, the rank and the score. Keep the stable chunk ID, document ID and document version from your corpus, so the citation can be traced back to the exact text that was indexed.\n\nWhen the same chunk is found by two steps, keep both lineage records under one evidence item. That tells you something useful: a chunk found by several different queries is usually strong evidence. Do not store the chunk text again in each lineage record; the chunk ID is enough to fetch it.",
        bullets: ["run_id, step, tool, query, rank, score", "chunk_id, doc_id, doc_version", "One evidence item, many lineage records", "Text stored once, referenced by ID"],
      },
      {
        heading: "Skipping repeated searches",
        body: "Agents often repeat themselves. After a weak result the model may produce a rewrite that is the same query with different capital letters, or swap two words. A seen-queries set catches these cheaply. Normalise each query before checking it: lowercase, collapse spaces, strip punctuation at the ends. You can also include the search parameters, such as filters and top-k, in the key, because the same text with a different filter is a different search.\n\nWhen a repeat is detected, do not count it as a failed search and do not call the search engine. Record a skipped step in the run log so evaluation can see that the agent tried to repeat itself. If the agent repeats more than once, that is a strong signal to stop and move to drafting or abstention.",
        visual: {
          type: "flow",
          title: "Deciding whether to run a search",
          steps: [
            { label: "Proposed query", detail: "From the model or a rewrite rule" },
            { label: "Normalise", detail: "Lowercase, collapse spaces, add filters" },
            { label: "Seen before?", detail: "Yes: log skipped and stop" },
            { label: "Run search", detail: "No: search in caller scope" },
            { label: "Record key", detail: "Add to seen set with lineage" },
          ],
        },
      },
      {
        heading: "Merging and deduplicating",
        body: "Merge by stable chunk ID first. That handles exact repeats. Then handle near duplicates: the same paragraph can appear in two versions of a document, or in a policy and its FAQ. For versions, keep the current effective version and drop superseded ones, following the freshness rules from the conflicting-sources topic. For copies across documents, keep the more authoritative source.\n\nWhen merging scores from different searches, be careful. Scores from a keyword search and a vector search are on different scales, so taking the maximum across them can be misleading. A safer approach is to keep the best rank per search and combine ranks with reciprocal rank fusion, the same method used for hybrid retrieval. Then cut the merged list to your context budget.",
        bullets: ["Exact repeats: merge by chunk_id", "Versions: keep the current effective version", "Different score scales: fuse ranks, not raw scores", "Trim to the context token budget last"],
      },
      {
        heading: "Drafting only from permitted evidence",
        body: "Retrieval should already filter by the caller's scope, but aggregation is a second gate. A reference lookup tool, a cached result or a bug in one search path could still let a restricted chunk in. Apply the same permission check to the merged set, using the caller identity from the verified request, not from anything the model said.\n\nAfter the model drafts the answer, validate citations: every cited ID must be in the final permitted set. If the draft cites something else, reject the draft and retry once with a reminder, or abstain. Never quietly drop the bad citation and keep the sentence, because the sentence may contain information from the hidden source.",
        bullets: ["Check scope on the merged set, not just at search time", "Identity comes from the request, never from model text", "Every citation must be in the final set", "Bad citation: retry once or abstain, never patch silently"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Anatomy of one evidence item",
        root: "Evidence item chunk_id 4f2a",
        children: [
          { label: "Source", children: ["doc_id expenses-policy", "doc_version 3", "visibility staff"] },
          { label: "Lineage record 1", children: ["step 1, hybrid search", "query: expense claim deadline", "rank 2"] },
          { label: "Lineage record 2", children: ["step 2, rewrite", "query: submit expenses within days", "rank 1"] },
          { label: "Merged values", children: ["best rank 1", "fused score 0.032", "permitted: yes"] },
        ],
      },
    ],
    examples: [
      {
        title: "A two-part question across two searches",
        explanation: "A user asks: \"How long do I have to file expenses, and who approves them?\" Step 1 searches \"expense claim deadline\" and finds the expenses policy section on deadlines (rank 1) and an outdated version 2 of the same section (rank 3). Step 2 searches \"expense approval\" and finds the approvals section (rank 1) and the deadlines section again (rank 4). Aggregation merges the repeated deadlines chunk into one item with two lineage records, drops version 2 as superseded, and checks both remaining chunks are visible to the caller. The draft cites exactly those two chunk IDs.",
      },
      {
        title: "Rejecting a draft with an outside citation",
        explanation: "The model's draft cites chunk c9 alongside the two permitted chunks. c9 is not in the final set, perhaps because it was filtered out as restricted. The validator below returns the bad IDs, the run retries once with a reminder to cite only the listed IDs, and if the retry still fails the assistant abstains.",
        code: {
          lang: "python",
          code: "def invalid_citations(cited: list[str], permitted: set[str]) -> list[str]:\n    return [c for c in cited if c not in permitted]\n\npermitted = {'c1', 'c4'}\nbad = invalid_citations(['c1', 'c4', 'c9'], permitted)\nif bad:\n    print('reject draft, unknown sources:', bad)  # ['c9']",
        },
      },
    ],
    cheatSheet: [
      "Lineage per hit: run_id, step, tool, query, rank, score, chunk_id, doc_version",
      "Normalise queries (case, spaces, filters) before checking the seen set",
      "A skipped repeat is logged, not sent to the search engine",
      "Merge by chunk_id; keep all lineage records under one item",
      "Fuse ranks across searches; raw scores from different methods do not compare",
      "Permission check again on the merged set, using request identity",
      "Any citation outside the final set: retry once or abstain",
    ],
    quiz: [
      {
        q: "The same chunk is found by step 1 at rank 3 and by step 2 at rank 1. How should it appear in the evidence set?",
        options: ["Twice, once per step", "Once, with both lineage records and best rank 1", "Once, keeping only the first lineage record", "It should be removed as a duplicate"],
        answer: 1,
        why: "Merge by chunk ID and keep all lineage; being found twice is useful information.",
      },
      {
        q: "The model proposes the query \"Expense  Claim Deadline\" after already searching \"expense claim deadline\". What happens?",
        options: ["The search runs again", "The query is sent with a higher top-k", "The run fails with an error", "It is detected as a repeat after normalising and skipped"],
        answer: 3,
        why: "Normalising case and spaces makes the two queries identical, so the search is skipped.",
      },
      {
        q: "Why is taking the maximum raw score across a keyword search and a vector search risky?",
        options: ["The scores use different scales, so they are not comparable", "It is too slow", "Vector scores are always higher", "Keyword scores are always negative"],
        answer: 0,
        why: "Different methods produce scores on different scales; rank fusion avoids comparing them directly.",
      },
      {
        q: "Retrieval already filters by scope. Why filter again at aggregation?",
        options: ["To improve ranking", "To reduce tokens", "Another path, such as a tool or cache, could add restricted data", "Because the model asks for it"],
        answer: 2,
        why: "A second gate on the merged set catches restricted data from any step.",
      },
      {
        q: "A draft cites a chunk that is not in the permitted set. What should you never do?",
        options: ["Retry once with a reminder", "Abstain", "Log the run for review", "Delete the citation but keep the sentence"],
        answer: 3,
        why: "The sentence may carry information from the hidden source, so patching it silently can leak data.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write normalise_query(text, filters) that returns a key you can store in a seen set, so that case, extra spaces and filter order do not matter.",
        hint: "Sort the filter items and join everything into one string or tuple.",
        solution: "def normalise_query(text: str, filters: dict[str, str]) -> tuple:\n    words = ' '.join(text.lower().strip(' ?.!').split())\n    return (words, tuple(sorted(filters.items())))\n\na = normalise_query('Expense  Claim Deadline?', {'scope': 'staff', 'lang': 'en'})\nb = normalise_query('expense claim deadline', {'lang': 'en', 'scope': 'staff'})\nassert a == b",
      },
      {
        level: "medium",
        task: "Write merge_hits(steps) where steps is a list of (step, query, hits) and each hit has chunk_id. Return one dict per chunk with best_rank and a lineage list.",
        hint: "Use dict.setdefault keyed by chunk_id and enumerate hits from 1.",
        solution: "def merge_hits(steps):\n    merged = {}\n    for step, query, hits in steps:\n        for rank, hit in enumerate(hits, start=1):\n            item = merged.setdefault(hit['chunk_id'],\n                {'chunk_id': hit['chunk_id'], 'best_rank': rank, 'lineage': []})\n            item['best_rank'] = min(item['best_rank'], rank)\n            item['lineage'].append({'step': step, 'query': query, 'rank': rank})\n    return sorted(merged.values(), key=lambda i: i['best_rank'])",
      },
      {
        level: "hard",
        task: "Build an aggregator test with two caller scopes. Plant a restricted chunk that a mock lookup tool returns. Show the merged set for a staff caller never contains it and that a draft citing it is rejected.",
        hint: "Use pytest, a fake tool that ignores scope on purpose, and assert on both the evidence set and the citation check.",
        solution: "def test_restricted_chunk_never_reaches_draft():\n    hits = [{'chunk_id': 'c1', 'visibility': 'staff'},\n            {'chunk_id': 'h7', 'visibility': 'hr'}]  # leaky fake tool\n    caller_scopes = {'staff'}\n    final = [h for h in hits if h['visibility'] in caller_scopes]\n    permitted = {h['chunk_id'] for h in final}\n    assert permitted == {'c1'}\n    draft_citations = ['c1', 'h7']\n    bad = [c for c in draft_citations if c not in permitted]\n    assert bad == ['h7']  # draft must be rejected",
      },
    ],
    faq: [
      { q: "Is lineage the same as a citation?", a: "No. A citation tells the user which source supports a sentence. Lineage is internal metadata that explains how the system found that source, used for debugging and evaluation." },
      { q: "How many searches should an agent run before drafting?", a: "Set a cap in the run budget, often three to five, and stop earlier when the evidence covers the question. Evaluation will show whether more searches ever help." },
      { q: "Can I just put every result into the prompt and let the model sort it out?", a: "You can, but duplicates waste tokens, conflicting versions confuse the model and restricted chunks could leak. Merging and filtering first gives a smaller, safer prompt." },
    ],
  },

  "rag-agent-design/rag-agent-service-contract": {
    plain: [
      "So far the assistant runs as Python functions. To let other systems use it, you put it behind an HTTP API. A service contract is the promise that API makes: what a request looks like, what a response looks like, and what happens when something goes wrong.",
      "FastAPI makes the contract concrete. You describe the request and response with Pydantic models, and FastAPI checks incoming data against them, rejects bad input with a 422 error, and publishes interactive documentation at /docs automatically.",
      "The caller proves who they are with a token in the Authorization header. The endpoint checks it and works out which documents that caller may see. Every request gets a request ID, which appears in the response and in the logs, so a support person can find exactly what happened.",
      "Two more rules finish the contract. Each request has a deadline, after which the work stops and the caller gets a clear timeout response. And error messages are safe: a code, a short message and the request ID, never a stack trace, SQL or prompt text.",
    ],
    deepDive: [
      {
        heading: "Hands-on setup: prerequisites and running it",
        body: "You need Python 3.11 or later (for asyncio.timeout), FastAPI with its standard extras, and your agent code from earlier modules running against the deterministic model stub. No paid service is needed. Install with pip install \"fastapi[standard]\" in a virtual environment, put the app in main.py and start it with fastapi dev main.py. Open http://127.0.0.1:8000/docs to see the generated OpenAPI page.\n\nThe expected evidence: /docs lists POST /v1/ask with your AskRequest and AskResponse schemas; a call without a token returns 401; a call with an empty question returns 422; a call with the test token returns 200 with a request_id and status. Cleanup is simply stopping the server with Ctrl+C and deactivating the virtual environment. Use only test tokens such as test-token-staff, never real credentials.",
        bullets: ["Python 3.11+, fastapi[standard], the model stub", "fastapi dev main.py, then open /docs", "Expect 401, 422 and 200 for the three test calls", "Test tokens only; nothing to tear down but the process"],
      },
      {
        heading: "Authentication and trusted identity",
        body: "Authentication answers \"who is calling?\" In FastAPI you write it as a dependency: a function that reads the Authorization header, verifies the token and returns a Caller object with a user ID and a set of scopes. The endpoint declares it with Depends, so it runs before any agent code. FastAPI's HTTPBearer helper reads a bearer token for you. In production you would verify a signed token from your identity provider; for the lab, a dictionary of test tokens is fine.\n\nThe key rule is that the Caller object is the only source of identity. The request body has no user_id or scope field, and nothing the model outputs can change the caller. The agent receives the Caller and passes its scopes to every retrieval and tool call.",
        bullets: ["Dependency returns a typed Caller", "Missing or bad token: 401 with WWW-Authenticate", "No identity fields in the request body", "Scopes flow from Caller to every tool call"],
      },
      {
        heading: "Request IDs and response shape",
        body: "Generate a request ID at the edge, for example a UUID4, or accept a well-formed X-Request-ID header from a trusted gateway. Put it in the response body and in an X-Request-ID response header, and include it in every log line and trace span for that request. A small middleware does this for all routes.\n\nThe response always has the same shape: request_id, status, answer, source_ids and reason. Status is one of answered, clarify, abstained or escalated. Source IDs are the validated chunk or document IDs from the permitted evidence set, so a client can show citations without seeing internal scores or lineage. Keep internal fields, such as lineage and token counts, in your logs, not in the response.",
        visual: {
          type: "layers",
          title: "What runs on each request, outside in",
          layers: [
            { label: "Request ID middleware", detail: "Assigns ID, adds response header" },
            { label: "Validation", detail: "Pydantic checks the body; 422 on failure" },
            { label: "Auth dependency", detail: "Verifies token, returns Caller; 401 on failure" },
            { label: "Endpoint", detail: "Starts the agent with a deadline" },
            { label: "Agent and tools", detail: "Use Caller scopes for every call" },
          ],
        },
      },
      {
        heading: "Deadlines and cancellation",
        body: "A deadline is a total time budget for the request, for example 20 seconds. Wrap the agent call in asyncio.timeout so that, when time runs out, Python cancels the running task and raises TimeoutError, which you map to a 504 response with the code deadline_exceeded. Pass the remaining time down to tools too, so a slow search does not use the whole budget.\n\nCancellation covers the case where the client goes away. Starlette, which FastAPI is built on, lets you check await request.is_disconnected(). A common pattern is a small watcher task that polls it and cancels the agent task when the client has gone, so you stop paying for model calls nobody will read. Agent code must let asyncio.CancelledError propagate after any cleanup rather than swallowing it.",
        bullets: ["Total deadline per request; remaining time passed to tools", "TimeoutError maps to 504 deadline_exceeded", "Watch request.is_disconnected() and cancel the agent task", "Never swallow CancelledError"],
      },
      {
        heading: "User-safe errors",
        body: "Define a small set of error codes and map every failure to one: unauthenticated (401), invalid_request (422), deadline_exceeded (504), upstream_unavailable (503) and internal_error (500). Register exception handlers so every error body has the same shape: code, message and request_id. The message is short and generic, such as \"The assistant could not finish in time.\"\n\nThe full exception, with stack trace, goes to server logs tagged with the request ID. Never put exception text in the response: it can contain file paths, SQL, environment details or parts of the prompt and retrieved documents. Also remember that abstained and escalated are not errors; they are normal 200 responses.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Mapping failures to status codes",
        root: "POST /v1/ask outcome",
        children: [
          { label: "200 OK", children: ["answered with source_ids", "clarify with a question", "abstained or escalated with reason"] },
          { label: "401", children: ["Missing or invalid token"] },
          { label: "422", children: ["Body fails Pydantic validation"] },
          { label: "503", children: ["Model or database unavailable"] },
          { label: "504", children: ["Request deadline exceeded"] },
        ],
      },
    ],
    examples: [
      {
        title: "A minimal authenticated endpoint with a deadline",
        explanation: "The dependency turns a bearer token into the caller's scopes. The endpoint runs the agent inside asyncio.timeout and maps a timeout to a safe 504. run_agent is your existing agent function; TOKENS holds test tokens only.",
        code: {
          lang: "python",
          code: "import asyncio, uuid\nfrom fastapi import Depends, FastAPI, HTTPException\nfrom fastapi.security import HTTPBearer\napp, bearer = FastAPI(), HTTPBearer()\nTOKENS = {'test-token-staff': {'staff'}}  # test tokens only\ndef caller_scopes(cred=Depends(bearer)) -> set[str]:\n    if cred.credentials not in TOKENS:\n        raise HTTPException(401, 'unauthenticated', {'WWW-Authenticate': 'Bearer'})\n    return TOKENS[cred.credentials]\n@app.post('/v1/ask', response_model=AskResponse)\nasync def ask(body: AskRequest, scopes: set[str] = Depends(caller_scopes)):\n    rid = str(uuid.uuid4())\n    try:\n        async with asyncio.timeout(20): return await run_agent(body.question, scopes, rid)\n    except TimeoutError: raise HTTPException(504, {'code': 'deadline_exceeded', 'request_id': rid})",
        },
      },
      {
        title: "Testing the contract with TestClient",
        explanation: "Contract tests check the edges, not the answer quality. With the model stub, each test is fast and deterministic. The expected evidence is three passing tests: 401 without a token, 422 for a too-short question, and 200 with a request_id and an allowed status for a valid call.",
        code: {
          lang: "python",
          code: "from fastapi.testclient import TestClient\nfrom main import app\n\nclient = TestClient(app)\nAUTH = {'Authorization': 'Bearer test-token-staff'}\n\ndef test_contract():\n    assert client.post('/v1/ask', json={'question': 'hi there'}).status_code == 401\n    assert client.post('/v1/ask', json={'question': 'x'}, headers=AUTH).status_code == 422\n    r = client.post('/v1/ask', json={'question': 'Expense deadline?'}, headers=AUTH)\n    assert r.status_code == 200\n    assert r.json()['status'] in {'answered', 'clarify', 'abstained', 'escalated'}\n    assert r.json()['request_id']",
        },
      },
    ],
    cheatSheet: [
      "pip install \"fastapi[standard]\"; run with fastapi dev main.py; docs at /docs",
      "Identity comes from a Depends() auth dependency, never from the request body",
      "Every response and log line carries the same request ID",
      "Status values: answered, clarify, abstained, escalated; all are HTTP 200",
      "async with asyncio.timeout(seconds) needs Python 3.11+; TimeoutError maps to 504",
      "await request.is_disconnected() tells you the client has gone",
      "Error body: code, short message, request_id; details only in server logs",
    ],
    quiz: [
      {
        q: "Where should the endpoint learn which document scopes the caller has?",
        options: ["A scopes field in the request body", "The verified token, via an auth dependency", "The model's routing output", "A query string parameter"],
        answer: 1,
        why: "Only a verified credential is trusted; body fields and model output can be forged or manipulated.",
      },
      {
        q: "The assistant abstains because no permitted evidence exists. Which HTTP status fits the contract?",
        options: ["404 Not Found", "500 Internal Server Error", "403 Forbidden", "200 OK with status abstained"],
        answer: 3,
        why: "Abstaining is a valid, expected outcome, not an error.",
      },
      {
        q: "What happens when the code inside async with asyncio.timeout(20) runs longer than 20 seconds?",
        options: ["The task is cancelled and TimeoutError is raised", "It keeps running in the background", "FastAPI returns 422", "The process restarts"],
        answer: 0,
        why: "asyncio.timeout cancels the inner work and raises TimeoutError, which you map to a safe 504.",
      },
      {
        q: "Which error body is user-safe?",
        options: ["The full Python traceback", "The SQL query that failed", "Code deadline_exceeded, a short message and the request ID", "The prompt and retrieved passages"],
        answer: 2,
        why: "Safe errors reveal nothing internal; the request ID lets support find details in the logs.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write AskRequest and AskResponse Pydantic models. The question must be 3 to 2000 characters, and status must be one of answered, clarify, abstained or escalated.",
        hint: "Use Field(min_length=..., max_length=...) and typing.Literal.",
        solution: "from typing import Literal\nfrom pydantic import BaseModel, Field\n\nclass AskRequest(BaseModel):\n    question: str = Field(min_length=3, max_length=2000)\n\nclass AskResponse(BaseModel):\n    request_id: str\n    status: Literal['answered', 'clarify', 'abstained', 'escalated']\n    answer: str | None = None\n    source_ids: list[str] = []\n    reason: str | None = None",
      },
      {
        level: "medium",
        task: "Add middleware that assigns a UUID4 request ID to every request, stores it on request.state and returns it in an X-Request-ID header.",
        hint: "Use the @app.middleware('http') decorator and call_next.",
        solution: "import uuid\nfrom fastapi import FastAPI, Request\n\napp = FastAPI()\n\n@app.middleware('http')\nasync def add_request_id(request: Request, call_next):\n    request.state.request_id = str(uuid.uuid4())\n    response = await call_next(request)\n    response.headers['X-Request-ID'] = request.state.request_id\n    return response",
      },
      {
        level: "hard",
        task: "Make the endpoint stop the agent when the client disconnects. Start the agent as a task, poll request.is_disconnected() every 0.5 seconds, and cancel the task if the client has gone. Show in a log line that the run was cancelled.",
        hint: "Use asyncio.create_task for the agent and a watcher loop; check task.done() so the watcher exits when the agent finishes.",
        solution: "async def run_until_disconnect(request, coro, log):\n    task = asyncio.create_task(coro)\n    while not task.done():\n        if await request.is_disconnected():\n            task.cancel()\n            log.info('run cancelled: client disconnected')\n            break\n        await asyncio.sleep(0.5)\n    return await task  # raises CancelledError if cancelled",
      },
    ],
    faq: [
      { q: "Do I need OAuth to follow this topic?", a: "No. A dictionary of test bearer tokens is enough to practise the contract locally. In production you would verify signed tokens from your identity provider in the same dependency." },
      { q: "Why not return the lineage and scores to the client?", a: "They are internal details that can change and may reveal how retrieval works. Return source IDs for citations and keep lineage in logs and traces." },
      { q: "Should I stream the answer instead?", a: "Streaming improves perceived speed, but you can only validate citations once the draft is complete. Many teams stream status updates and send the validated answer at the end." },
      { q: "What status code should a deadline timeout use?", a: "504 Gateway Timeout is a common choice when the service gave up waiting on its own work or dependencies. Whatever you choose, document it in the contract and keep it consistent." },
    ],
  },
};

export default extra;
