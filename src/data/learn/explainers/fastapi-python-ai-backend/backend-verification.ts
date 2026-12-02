import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "backend-verification/fastapi-dependency-override-tests": {
    summary:
      "FastAPI routes get their database sessions, current user and model client through dependencies, so tests can swap any of them for a fake with app.dependency_overrides. Fast unit-style tests use fakes and TestClient; slower integration tests run the real lifespan against a real PostgreSQL database. Together they prove the contract, the validation and the tenant boundary without calling a paid model.",
    analogy:
      "Dependency overrides are like a stunt double: the scene, script and camera stay the same, only the risky part is played by someone safe.",
    visuals: [
      {
        type: "flow",
        title: "One route test with an overridden dependency",
        steps: [
          { label: "Set override", detail: "app.dependency_overrides[get_model] = fake" },
          { label: "Send request", detail: "TestClient or HTTPX AsyncClient" },
          { label: "Route runs", detail: "Validation, auth, handler, serializer" },
          { label: "Assert", detail: "Status code, JSON body, calls on the fake" },
          { label: "Clear override", detail: "Reset so the next test starts clean" },
        ],
      },
      {
        type: "compare",
        title: "Unit-style route tests vs integration tests",
        columns: [
          { title: "Route tests with fakes", points: ["Milliseconds per test", "Fake model, fake user, in-memory store", "Cover validation and status codes", "Run on every save"] },
          { title: "Integration tests", points: ["Seconds per test", "Real PostgreSQL and real lifespan", "Cover SQL, migrations and tenant filters", "Run before merge and in CI"] },
        ],
      },
    ],
    keyPoints: [
      "Override the dependency function itself, using the same function object the route declared with Depends.",
      "Use TestClient as a context manager, or an explicit lifespan manager with HTTPX, when startup code must run.",
      "Test unhappy paths on purpose: missing fields, wrong types, oversized input and another tenant's IDs.",
      "A cross-tenant read should return 404, not 403, so the response does not reveal that the record exists.",
      "Keep at least a few tests against real PostgreSQL; fakes cannot catch SQL or migration bugs.",
    ],
    terms: [
      { term: "Dependency override", meaning: "An entry in app.dependency_overrides that replaces one dependency during tests." },
      { term: "TestClient", meaning: "FastAPI's synchronous test client, built on HTTPX, that calls the app in process." },
      { term: "ASGITransport", meaning: "An HTTPX transport that sends requests straight into an ASGI app without a network." },
      { term: "Fixture", meaning: "A pytest function that builds and tears down something tests need." },
      { term: "Fake", meaning: "A small working stand-in with predictable behaviour, such as a model that echoes its input." },
      { term: "Tenant boundary", meaning: "The rule that one customer's data is never visible to another customer." },
    ],
    example: {
      lang: "python",
      code: "from fastapi.testclient import TestClient\nfrom app.main import app\nfrom app.deps import get_current_user\n\ndef as_user(tenant: str):\n    return lambda: {\"id\": \"u1\", \"tenant_id\": tenant}\n\ndef test_other_tenant_gets_404():\n    app.dependency_overrides[get_current_user] = as_user(\"fabrikam\")\n    with TestClient(app) as client:\n        r = client.get(\"/documents/doc-contoso-1\")\n    app.dependency_overrides.clear()\n    assert r.status_code == 404",
      caption: "A user from fabrikam asks for a contoso document and must not see it.",
    },
    pitfalls: [
      "Forgetting to clear dependency_overrides, so a fake leaks into later tests and hides real failures.",
      "Overriding a different function than the one passed to Depends, so the override silently does nothing.",
      "Using an HTTPX AsyncClient and expecting the lifespan to run; it does not unless you start it yourself.",
    ],
    check: [
      { q: "How do you make a route use a fake model client in a test?", a: "Set app.dependency_overrides[get_model_client] to a function that returns the fake, then clear it after the test." },
      { q: "Why should some tests use a real PostgreSQL database?", a: "Fakes cannot catch SQL errors, missing indexes, migration mistakes or a tenant filter that is wrong in the query." },
      { q: "What runs the lifespan when you use TestClient?", a: "Entering the client as a context manager with a with block." },
    ],
  },

  "backend-verification/ragsvc-evaluation": {
    summary:
      "An AI answer can fail in three separate places: retrieval missed the right chunk, the answer cited the wrong source, or the wording was wrong. A seeded evaluation set of questions with known answers and known source chunks lets you measure each of these on its own, along with latency and cost. Running the same set after every change shows whether quality went up or down.",
    analogy:
      "An evaluation set is a practice exam with a marking scheme: the same questions every time, so you can compare scores between attempts.",
    visuals: [
      {
        type: "flow",
        title: "One evaluation run",
        steps: [
          { label: "Load fixtures", detail: "Seeded documents and questions with expected chunks" },
          { label: "Retrieve", detail: "Top k chunks per question" },
          { label: "Score retrieval", detail: "Recall@k against expected chunks" },
          { label: "Generate", detail: "Answer with citations" },
          { label: "Score answer", detail: "Citation accuracy and rubric grade" },
          { label: "Report", detail: "Scores, p95 latency, tokens and cost" },
        ],
      },
    ],
    keyPoints: [
      "Score retrieval and generation separately, or you cannot tell which part to fix.",
      "Recall@k asks: of the chunks that should have been found, how many appeared in the top k?",
      "A citation is accurate only if it points to a retrieved chunk that actually supports the claim.",
      "Include questions with no answer in the documents; the correct result is a clear no-source reply.",
      "Record latency percentiles and tokens per run, because a better answer that costs three times more is a trade-off.",
    ],
    terms: [
      { term: "Evaluation set", meaning: "A fixed list of questions with expected sources and expected answer facts." },
      { term: "Recall@k", meaning: "Share of expected chunks found in the top k retrieved results." },
      { term: "Citation accuracy", meaning: "Share of citations that point to a real, supporting source." },
      { term: "Rubric", meaning: "Written grading rules, such as must mention the 30-day limit." },
      { term: "Golden answer", meaning: "The reference answer or facts a grader compares against." },
      { term: "Regression", meaning: "A score that drops after a change compared with the previous run." },
    ],
    example: {
      lang: "python",
      code: "def recall_at_k(retrieved: list[str], expected: set[str], k: int) -> float:\n    if not expected:\n        return 1.0\n    top = set(retrieved[:k])\n    return len(top & expected) / len(expected)\n\nassert recall_at_k([\"c7\", \"c2\", \"c9\"], {\"c2\", \"c4\"}, k=3) == 0.5",
      caption: "Recall@k for one question: one of two expected chunks was found.",
    },
    pitfalls: [
      "Writing questions that copy sentences from the documents, so keyword search scores perfectly and the test means little.",
      "Using a model as the only grader without spot-checking its grades by hand.",
      "Changing the fixture set and the code at the same time, so you cannot compare runs.",
    ],
    check: [
      { q: "Retrieval recall is high but answers are wrong. Where do you look first?", a: "At generation: the prompt, the context format or the model, since the right chunks were found." },
      { q: "What should the service return for a question the documents cannot answer?", a: "A clear no-source answer with no citations, rather than a guess." },
    ],
  },

  "backend-verification/backend-failure-drills": {
    summary:
      "A failure drill breaks one dependency on purpose, such as a slow model, bad JSON from the model, a crashed worker or a browser that leaves mid-stream, and checks that the system fails cleanly. Local stubs make each drill repeatable and free. The evidence you look for is a stable error response, a job that finishes or retries, released resources and a trace that explains what happened.",
    analogy:
      "A failure drill is a fire drill for software: you ring the alarm on a quiet day so that the real one is boring.",
    visuals: [
      {
        type: "tree",
        title: "Four drills and what each must prove",
        root: "Failure drills",
        children: [
          { label: "Slow provider", children: ["Deadline fires", "504 or retryable error code", "No stuck connections"] },
          { label: "Invalid model output", children: ["Schema validation fails", "Bounded retry or safe error", "No bad data stored"] },
          { label: "Worker restart", children: ["Job is not lost", "Retry is idempotent", "Status ends done or failed"] },
          { label: "Browser disconnect", children: ["Stream stops", "Upstream call cancelled", "Usage still recorded"] },
        ],
      },
    ],
    keyPoints: [
      "Change one thing per drill and write down the expected outcome before you run it.",
      "Stubs such as httpx.MockTransport or a fake provider with a delay make timeouts repeatable in tests.",
      "A killed worker must not lose the job: it should be picked up again and processed only once in effect.",
      "When the client disconnects, cancel the model call so you stop paying for tokens nobody reads.",
      "Every drill should leave a trace and a log line that a person on call could follow.",
    ],
    terms: [
      { term: "Stub", meaning: "A stand-in that returns a fixed or scripted response, including errors and delays." },
      { term: "Deadline", meaning: "The latest time a call may finish before the caller gives up." },
      { term: "Idempotent", meaning: "Safe to run more than once with the same end result." },
      { term: "Lease", meaning: "A time-limited claim a worker holds on a job; if it expires, another worker may take the job." },
      { term: "CancelledError", meaning: "The asyncio exception raised inside a task when it is cancelled." },
    ],
    example: {
      lang: "python",
      code: "import asyncio\n\nclass SlowProvider:\n    async def complete(self, prompt: str) -> str:\n        await asyncio.sleep(30)  # simulate a stuck upstream\n        return \"too late\"\n\ndef test_slow_provider_returns_504(client_with):\n    client = client_with(provider=SlowProvider(), timeout_s=0.2)\n    r = client.post(\"/chat\", json={\"question\": \"What is the refund window?\"})\n    assert r.status_code == 504\n    assert r.json()[\"error\"][\"code\"] == \"provider_timeout\"",
      caption: "client_with is a project fixture that builds a TestClient with overrides.",
    },
    pitfalls: [
      "Only testing the happy path, then learning in production that a timeout returns a raw 500 with a stack trace.",
      "Retrying invalid model output forever instead of a small fixed number of times.",
      "Running drills against shared or production systems instead of a local stack you can reset.",
    ],
    check: [
      { q: "What should happen to an ingestion job if the worker is killed halfway?", a: "Its lease expires, another worker picks it up, and the idempotent steps finish it without duplicate rows." },
      { q: "Why cancel the model call when the browser disconnects?", a: "Nobody will read the rest of the answer, so continuing wastes tokens, money and a connection slot." },
    ],
  },
};

export default explainers;
