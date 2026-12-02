import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "rag-agent-design/rag-agent-route-and-retrieve": {
    summary:
      "Fixed RAG runs the same retrieve-then-answer steps for every question. A routing step lets the assistant pick a better action first: ask the user to clarify, search the documents, look up a reference value, rewrite the query a limited number of times, or abstain. You only keep the router if it beats fixed RAG on the same test questions.",
    analogy: "A good help desk clerk first decides whether to ask you a question, check a binder, look up your order number or say they cannot help, instead of always reading the whole manual aloud.",
    visuals: [
      {
        type: "tree",
        title: "The five routes a question can take",
        root: "Incoming question",
        children: [
          { label: "Clarify", children: ["Question is ambiguous", "Ask one short follow-up"] },
          { label: "Retrieve documents", children: ["Policy or how-to question", "Hybrid search with caller scope"] },
          { label: "Reference lookup", children: ["Exact value such as a code or limit", "Typed read-only lookup tool"] },
          { label: "Reformulate", children: ["First search came back weak", "Rewrite query, max 2 extra tries"] },
          { label: "Abstain", children: ["No permitted evidence", "Return a reason, not a guess"] },
        ],
      },
      {
        type: "flow",
        title: "A bounded route-and-retrieve run",
        steps: [
          { label: "Classify", detail: "Router returns one route from a fixed list" },
          { label: "Validate", detail: "Reject unknown routes; default to retrieve" },
          { label: "Act", detail: "Search, look up or ask the user" },
          { label: "Check evidence", detail: "Score above threshold and visible to caller?" },
          { label: "Retry or stop", detail: "Reformulate within limit, else abstain" },
        ],
      },
    ],
    keyPoints: [
      "Routes are a closed list your code defines; the model only picks one of them.",
      "Reformulation needs a hard limit, such as two extra searches, or it can loop forever.",
      "Abstaining with a clear reason is a correct outcome when no permitted evidence exists.",
      "Compare the router with fixed RAG on identical questions before you keep it.",
      "A rule-based router is a valid baseline and often handles the easy cases cheaply.",
    ],
    terms: [
      { term: "Router", meaning: "A step that chooses which action handles a question." },
      { term: "Fixed RAG", meaning: "The same retrieve-then-generate pipeline for every question." },
      { term: "Query reformulation", meaning: "Rewriting a search query to find better evidence." },
      { term: "Abstention", meaning: "Declining to answer and saying why, instead of guessing." },
      { term: "Reference lookup", meaning: "Fetching an exact value, such as a plan limit, from structured data." },
    ],
    example: {
      lang: "python",
      code: "from enum import Enum\nfrom pydantic import BaseModel\nclass Route(str, Enum):\n    clarify = 'clarify'\n    retrieve = 'retrieve'\n    lookup = 'lookup'\n    reformulate = 'reformulate'\n    abstain = 'abstain'\n\nclass RouteDecision(BaseModel):\n    route: Route\n    reason: str\n\nraw = '{\"route\": \"lookup\", \"reason\": \"asks for a plan limit\"}'\ndecision = RouteDecision.model_validate_json(raw)",
      caption: "The router's output is validated against a closed set of routes.",
    },
    pitfalls: [
      "Letting the model invent new route names and then trying to handle them.",
      "Reformulating without a limit, so weak queries burn budget in a loop.",
      "Judging the router on a few demo questions instead of the shared test set.",
    ],
    check: [
      { q: "Why should reformulation have a fixed maximum number of attempts?", a: "Without a cap, a question with no good evidence can trigger endless searches, adding cost and latency without improving the answer." },
      { q: "When is abstaining the right result?", a: "When no evidence the caller is allowed to see supports an answer; the assistant returns a reason instead of guessing." },
      { q: "How do you know routing was worth adding?", a: "Run fixed RAG and the router on the same questions and compare correctness, abstention quality, latency and cost." },
    ],
  },

  "rag-agent-design/rag-agent-evidence-aggregation": {
    summary:
      "When an agent searches more than once, it collects evidence from several steps. Aggregation means merging those results into one clean evidence set: each source keeps a record of which step and query found it, repeated searches are skipped, duplicates are merged, and anything the caller may not see is dropped before drafting. The answer may cite only what is left in that set.",
    analogy: "Like a researcher keeping a notebook of where every quote came from, so the final report never cites a book they did not actually check out.",
    visuals: [
      {
        type: "flow",
        title: "From several searches to one permitted evidence set",
        steps: [
          { label: "Search step 1..n", detail: "Each returns chunks with scores" },
          { label: "Record lineage", detail: "Step, query and rank for each chunk" },
          { label: "Merge", detail: "One entry per chunk ID, keep best score" },
          { label: "Permission filter", detail: "Drop chunks outside caller scope" },
          { label: "Draft", detail: "Cite only IDs in the final set" },
        ],
      },
    ],
    keyPoints: [
      "Every evidence item keeps its lineage: which step, which query and which rank found it.",
      "Normalise each query and keep a set of seen queries so the agent never repeats a search.",
      "Deduplicate by stable chunk ID, keeping the highest score and all lineage records.",
      "Filter by permission again at merge time, even if retrieval already filtered.",
      "After drafting, reject any citation that is not in the permitted evidence set.",
    ],
    terms: [
      { term: "Lineage", meaning: "The record of how a piece of evidence was found." },
      { term: "Evidence set", meaning: "The final, deduplicated list of chunks the answer may use." },
      { term: "Query normalisation", meaning: "Lowercasing and trimming a query so repeats can be detected." },
      { term: "Deduplication", meaning: "Merging entries that refer to the same chunk." },
      { term: "Permitted evidence", meaning: "Evidence the current caller is allowed to see." },
    ],
    example: {
      lang: "python",
      code: "seen_queries: set[str] = set()\nevidence: dict[str, dict] = {}\n\ndef add_results(step: int, query: str, hits: list[dict]) -> bool:\n    key = ' '.join(query.lower().split())\n    if key in seen_queries:\n        return False  # skip repeated search\n    seen_queries.add(key)\n    for rank, hit in enumerate(hits, start=1):\n        item = evidence.setdefault(hit['chunk_id'], {**hit, 'lineage': []})\n        item['score'] = max(item['score'], hit['score'])\n        item['lineage'].append({'step': step, 'query': query, 'rank': rank})\n    return True",
      caption: "Results are merged by chunk ID and each hit keeps its lineage.",
    },
    pitfalls: [
      "Concatenating results from every step, so the same chunk appears three times in the prompt.",
      "Trusting that retrieval filtered permissions and skipping the check at merge time.",
      "Dropping lineage, which makes a wrong citation impossible to debug later.",
    ],
    check: [
      { q: "What should lineage record for each piece of evidence?", a: "At least the step number, the query used and the rank, plus the stable chunk and document IDs." },
      { q: "How do you stop the agent from repeating a search?", a: "Normalise each query and keep a set of seen queries; skip any query already in the set." },
      { q: "Why check permissions again after merging?", a: "A later step or tool might return data outside the caller's scope; the final filter guarantees the draft only sees permitted evidence." },
    ],
  },

  "rag-agent-design/rag-agent-service-contract": {
    summary:
      "A service contract says exactly what the API accepts, what it returns and how it fails. For the knowledge assistant that means a typed FastAPI endpoint that authenticates the caller, attaches a request ID, returns an answer or status with source IDs, enforces a deadline, stops work when cancelled and never leaks internal errors.",
    visuals: [
      {
        type: "sequence",
        title: "One request through the assistant API",
        actors: ["Client", "FastAPI endpoint", "Agent", "Retrieval"],
        messages: [
          { from: 0, to: 1, label: "POST /v1/ask with bearer token" },
          { from: 1, to: 2, label: "Verified scope, request ID, deadline" },
          { from: 2, to: 3, label: "Search within scope" },
          { from: 3, to: 2, label: "Chunks with IDs" },
          { from: 2, to: 1, label: "Answer, status, source IDs" },
          { from: 1, to: 0, label: "200 JSON with X-Request-ID" },
        ],
      },
      {
        type: "compare",
        title: "Outcomes the contract defines",
        columns: [
          { title: "Success", points: ["200 with status answered", "Answer text and source IDs", "Request ID echoed"] },
          { title: "Valid non-answer", points: ["200 with status abstained or escalated", "Reason code, no source IDs", "Not treated as an error"] },
          { title: "Error", points: ["401 bad token, 422 bad input", "504 deadline exceeded", "Safe message and request ID only"] },
        ],
      },
    ],
    keyPoints: [
      "Pydantic request and response models make the contract explicit and generate OpenAPI docs.",
      "Identity comes from a verified token, never from a field in the request body.",
      "Every response and log line carries the same request ID so support can trace it.",
      "Abstaining or escalating is a normal 200 response with a reason, not an error.",
      "Error bodies contain a code, a short safe message and the request ID; no stack traces.",
    ],
    terms: [
      { term: "Service contract", meaning: "The agreed inputs, outputs and error rules of an API." },
      { term: "Request ID", meaning: "A unique ID attached to one request for tracing." },
      { term: "Dependency", meaning: "A FastAPI function, used with Depends, that runs before the endpoint." },
      { term: "Deadline", meaning: "The latest time by which the request must finish." },
      { term: "User-safe error", meaning: "An error message that reveals nothing internal." },
    ],
    example: {
      lang: "python",
      code: "from typing import Literal\nfrom pydantic import BaseModel, Field\n\nclass AskRequest(BaseModel):\n    question: str = Field(min_length=3, max_length=2000)\n    session_id: str | None = None\n\nclass AskResponse(BaseModel):\n    request_id: str\n    status: Literal['answered', 'clarify', 'abstained', 'escalated']\n    answer: str | None = None\n    source_ids: list[str] = []\n    reason: str | None = None",
      caption: "Typed request and response models; the caller's identity is not a field.",
    },
    pitfalls: [
      "Accepting a user_id field in the body and trusting it for permission checks.",
      "Returning raw exception text, which can leak file paths, SQL or prompt contents.",
      "Letting the agent keep running after the deadline or after the client has gone.",
    ],
    check: [
      { q: "Where should the endpoint get the caller's identity and scope?", a: "From a verified credential, such as a bearer token checked in a FastAPI dependency, never from the request body." },
      { q: "Should an abstention return an HTTP error?", a: "No. It is a valid outcome, so return 200 with status abstained and a reason code." },
      { q: "What goes in a user-safe error body?", a: "A stable error code, a short generic message and the request ID; details stay in server logs." },
    ],
  },
};

export default explainers;
