import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "backend-verification/fastapi-dependency-override-tests": {
    plain: [
      "A test is a small program that calls your code and checks the result. For a FastAPI service, the most useful tests send a real HTTP request to a route and look at the status code and JSON that come back. You do not need to start a server for this. FastAPI's TestClient calls the app directly inside the test process.",
      "Most routes need things from outside: a database session, the signed-in user and a model client. FastAPI hands these to the route through dependencies. In a test you can swap any dependency for a fake by putting it in app.dependency_overrides. The route code stays the same; only what it receives changes.",
      "Good tests also try to break the route. Send a missing field, a negative page number or a file that is too big, and check for a clear 422 or 413 error. Sign in as a user from one tenant and ask for another tenant's document. The service must answer as if the document does not exist.",
      "Fakes are fast but they can lie. A fake database will never reject bad SQL. So keep a smaller group of integration tests that start the real app lifespan and talk to a real PostgreSQL database running in Docker. Run the fast tests all the time and the slow ones before you merge.",
    ],
    deepDive: [
      {
        heading: "How dependency_overrides works",
        body: "When FastAPI resolves a route, it reads the Depends(...) markers in the route signature. Before calling each dependency function, it checks app.dependency_overrides, a plain dictionary whose keys are the original functions and whose values are replacements. If a key matches, FastAPI calls the replacement instead, and it still resolves the replacement's own parameters, so a fake can depend on other dependencies too.\n\nThe key must be the exact function object used in Depends. If your route uses Depends(get_session) imported from app.db, override app.db.get_session, not a copy defined somewhere else. Overrides also apply to sub-dependencies: overriding get_session replaces it everywhere in the graph, including inside get_current_user if that uses a session.\n\nBecause the dictionary lives on the app object, it is shared by every test. Put overrides in a pytest fixture that clears them after the test with a yield.",
        bullets: ["Key: the original dependency function", "Value: any callable, including a lambda or a class", "Applies to nested dependencies as well", "Clear with app.dependency_overrides.clear()"],
      },
      {
        heading: "TestClient, HTTPX and the lifespan",
        body: "TestClient is synchronous, so tests stay plain def functions even when routes are async. It is built on HTTPX, so the request and response objects feel familiar. If you use it in a with block, it runs the app lifespan: startup code before the block, shutdown code after it. That matters when the lifespan creates the HTTP client, database pool or settings your routes read from app.state.\n\nSometimes you need async tests, for example to await a database query inside the test itself. Then use httpx.AsyncClient with transport=httpx.ASGITransport(app=app) and a base_url such as http://test, and mark the test with @pytest.mark.anyio as the FastAPI docs show. ASGITransport does not send lifespan events. If startup must run, wrap the app in LifespanManager from the asgi-lifespan package, or create the resources in a fixture yourself.",
        visual: {
          type: "compare",
          title: "Two ways to call the app in tests",
          columns: [
            { title: "TestClient", points: ["Sync test functions", "Runs lifespan in a with block", "Simplest choice for route tests", "Cannot await inside the test"] },
            { title: "HTTPX AsyncClient + ASGITransport", points: ["Async test functions with anyio", "No lifespan unless you add a manager", "Can await DB checks in the test", "Good for async fixtures"] },
          ],
        },
      },
      {
        heading: "Testing invalid input and tenant boundaries",
        body: "Write one test per rule in your contract. Validation tests send bad payloads and check the error shape your clients depend on: status 422, the field location and your error code if you wrap validation errors. Size tests send a body just over the limit and check for 413.\n\nTenant tests need two tenants in the fixtures, for example contoso and fabrikam, each with its own user and document. Then check every route that takes an ID: read, update, delete and list. A fabrikam user who asks for a contoso document ID should get 404, the same as for an ID that never existed. A list call should return only fabrikam rows. These tests are cheap to write and catch the most damaging bug a multi-tenant API can have.",
        bullets: ["Parametrize over routes so each new route gets the check", "Assert on the error code, not the English message", "Test list endpoints, not only single reads", "Seed IDs that look valid, not obviously fake ones"],
      },
      {
        heading: "Integration tests with a real database",
        body: "Start PostgreSQL in Docker, either from your Compose file or with a library such as testcontainers. Run alembic upgrade head once per test session so the schema matches production, including pgvector if you use it. Then give each test a clean state. A common pattern opens a connection, begins a transaction, binds the test session to it and rolls everything back at the end, which is fast and leaves no data behind. If your code commits on its own, truncate the tables between tests instead.\n\nOverride get_session so routes use the test session. Keep the fake model and fake identity provider; the goal is to test your SQL and tenant filters, not a remote service. Mark these tests, for example with @pytest.mark.integration, so you can run them separately in CI.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "A balanced test suite for the Q&A service",
        layers: [
          { label: "A few end-to-end checks", detail: "Compose stack, real worker, fake model" },
          { label: "Integration tests", detail: "Real PostgreSQL, real lifespan, migrations applied" },
          { label: "Route tests with overrides", detail: "Fake user, fake model, validation and tenant rules" },
          { label: "Unit tests", detail: "Pure functions: chunking, scoring, prompt building" },
        ],
      },
    ],
    examples: [
      {
        title: "A reusable fixture for fake dependencies",
        explanation: "Step 1: write a FakeModel whose complete method returns a fixed answer and records the prompts it received. Step 2: in conftest.py, add a fixture that sets overrides for the model and the current user, yields a TestClient in a with block, then clears the overrides. Step 3: tests ask for the client fixture and stay short. Expected evidence: pytest shows the tests passing in well under a second, and fake.prompts lets you assert that the tenant's documents, and only those, went into the prompt.",
        code: {
          lang: "python",
          code: "import pytest\nfrom fastapi.testclient import TestClient\nfrom app.main import app\nfrom app.deps import get_current_user, get_model\nclass FakeModel:\n    def __init__(self): self.prompts: list[str] = []\n    async def complete(self, prompt: str) -> str:\n        self.prompts.append(prompt); return \"Refunds are accepted within 30 days.\"\n@pytest.fixture\ndef client():\n    fake = FakeModel()\n    app.dependency_overrides.update({get_model: lambda: fake, get_current_user: lambda: {\"id\": \"u1\", \"tenant_id\": \"contoso\"}})\n    with TestClient(app) as c:\n        yield c, fake\n    app.dependency_overrides.clear()",
        },
      },
      {
        title: "Checking every ID route for cross-tenant access",
        explanation: "Step 1: seed one contoso document with ID doc-c1. Step 2: override the user so the caller belongs to fabrikam. Step 3: parametrize a test over the methods and paths that take a document ID. Step 4: assert 404 for each. Expected evidence: one passing test case per route in the pytest output. If someone adds a new route and forgets the tenant filter, adding it to the list makes the gap fail at once.",
        code: {
          lang: "python",
          code: "import pytest\n\nROUTES = [(\"GET\", \"/documents/doc-c1\"), (\"DELETE\", \"/documents/doc-c1\"), (\"GET\", \"/documents/doc-c1/chunks\")]\n\n@pytest.mark.parametrize(\"method,path\", ROUTES)\ndef test_fabrikam_cannot_reach_contoso(fabrikam_client, method, path):\n    r = fabrikam_client.request(method, path)\n    assert r.status_code == 404",
        },
      },
    ],
    cheatSheet: [
      "app.dependency_overrides[original_fn] = fake_fn replaces a dependency for every route.",
      "app.dependency_overrides.clear() after each test, ideally in a yield fixture.",
      "with TestClient(app) as client: runs startup and shutdown from the lifespan.",
      "AsyncClient(transport=ASGITransport(app=app), base_url=\"http://test\") for async tests.",
      "ASGITransport skips lifespan events; use asgi-lifespan's LifespanManager if you need them.",
      "Cross-tenant reads return 404 so the response does not confirm the record exists.",
      "Run alembic upgrade head once per session against the test database.",
      "pytest -m \"not integration\" for the fast loop; pytest -m integration before merge.",
    ],
    quiz: [
      {
        q: "You set app.dependency_overrides[get_user] = fake_user but the route still uses the real user. What is the most likely cause?",
        options: ["TestClient ignores overrides", "The key is a different function object than the one in Depends", "Overrides only work for async functions", "You must restart the app after setting overrides"],
        answer: 1,
        why: "FastAPI matches overrides by the exact function object, so a copy or a different import will not match.",
      },
      {
        q: "Which client runs the app lifespan without extra packages?",
        options: ["httpx.AsyncClient with ASGITransport", "requests.Session against localhost", "TestClient used in a with block", "TestClient created without a with block"],
        answer: 2,
        why: "TestClient runs startup and shutdown when it is entered and exited as a context manager.",
      },
      {
        q: "A fabrikam user requests a contoso document by ID. What should the API return?",
        options: ["404 Not Found", "403 Forbidden with the document title", "200 with an empty body", "401 Unauthorized"],
        answer: 0,
        why: "Returning 404 treats it like a missing record and does not reveal that the ID exists in another tenant.",
      },
      {
        q: "Why keep some tests against a real PostgreSQL database?",
        options: ["TestClient cannot work without a database", "Fakes cannot catch SQL, migration or query filter mistakes", "Real databases are faster than fakes", "pytest requires a database for fixtures"],
        answer: 1,
        why: "Only the real database parses your SQL, enforces constraints and runs your migrations.",
      },
      {
        q: "What is the safest way to make sure overrides do not leak between tests?",
        options: ["Never use overrides in more than one test", "Restart Python between test files", "Set overrides at import time in conftest.py", "Set them in a yield fixture that clears them after the test"],
        answer: 3,
        why: "The fixture's teardown runs even when the test fails, so every test starts with a clean dictionary.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a test for GET /health that uses TestClient and asserts status 200 and the body {\"status\": \"ok\"}.",
        hint: "Import app from your main module and call client.get inside a with block.",
        solution: "from fastapi.testclient import TestClient\nfrom app.main import app\n\ndef test_health():\n    with TestClient(app) as client:\n        r = client.get(\"/health\")\n    assert r.status_code == 200\n    assert r.json() == {\"status\": \"ok\"}",
      },
      {
        level: "medium",
        task: "POST /chat requires a non-empty question of at most 2,000 characters. Write two tests: an empty question and a 2,001-character question both return 422.",
        hint: "Use pytest.mark.parametrize with the two bad payloads and the client fixture with a fake model.",
        solution: "import pytest\n\n@pytest.mark.parametrize(\"question\", [\"\", \"x\" * 2001])\ndef test_bad_question(client, question):\n    c, fake = client\n    r = c.post(\"/chat\", json={\"question\": question})\n    assert r.status_code == 422\n    assert fake.prompts == []  # the model was never called",
      },
      {
        level: "hard",
        task: "Write an async integration test that uploads a document as contoso through the API, then checks directly in PostgreSQL that the new row has tenant_id contoso.",
        hint: "Use AsyncClient with ASGITransport, an async session fixture bound to the test database, and override get_session and get_current_user.",
        solution: "import pytest, httpx\nfrom sqlalchemy import select\nfrom app.main import app\nfrom app.models import Document\n@pytest.mark.anyio\nasync def test_upload_sets_tenant(db_session, as_contoso):\n    transport = httpx.ASGITransport(app=app)\n    async with httpx.AsyncClient(transport=transport, base_url=\"http://test\") as ac:\n        r = await ac.post(\"/documents\", files={\"file\": (\"policy.txt\", b\"Refunds within 30 days.\", \"text/plain\")})\n    assert r.status_code == 202\n    doc = (await db_session.execute(select(Document).where(Document.id == r.json()[\"document_id\"]))).scalar_one()\n    assert doc.tenant_id == \"contoso\"",
      },
    ],
    faq: [
      { q: "Should I use TestClient or HTTPX AsyncClient?", a: "Start with TestClient; it is simpler and runs the lifespan. Switch to AsyncClient when the test itself needs to await something, such as an async database query." },
      { q: "Do I need to mock the database for route tests?", a: "For fast route tests, overriding the session or repository with a fake is fine. Keep separate integration tests against a real PostgreSQL so SQL and migrations are covered too." },
      { q: "Why does my async test say there is no event loop or skip itself?", a: "Async tests need a pytest plugin, such as the one that ships with anyio or pytest-asyncio, and the matching marker. The FastAPI docs use @pytest.mark.anyio." },
      { q: "How many tenant tests are enough?", a: "At least one per route that takes an ID or returns a list. Parametrize over routes so new routes are easy to add." },
    ],
  },

  "backend-verification/ragsvc-evaluation": {
    plain: [
      "Normal tests check that code does exactly the right thing. AI answers are fuzzier: the wording changes and two answers can both be fine. So instead of one exact check, you score the service on a fixed set of questions and watch the scores over time. This is called an evaluation, or eval.",
      "Start with a small set of documents you control, such as five synthetic policy files for a made-up company called Contoso. Write 20 to 50 questions. For each one, write down which chunks hold the answer and the key facts a good answer must include. Add a few questions the documents cannot answer.",
      "Then measure the pipeline in parts. Did retrieval find the right chunks? Did the answer cite the right chunks? Did the answer state the right facts without inventing new ones? Keeping these scores separate tells you whether to fix search, prompts or the model.",
      "Quality is not the only number. Record how long each question took and how many tokens it used. A change that improves answers a little but doubles the cost or the wait may not be worth shipping. Save every run so you can compare it with the last one.",
    ],
    deepDive: [
      {
        heading: "Building a seeded question set",
        body: "Seeded means fixed and repeatable: the same documents, the same chunking and the same questions every run. Store them in the repository as JSON or YAML next to the tests. Each item needs an ID, the tenant, the question, the expected chunk IDs and a short list of required facts. Mark items with tags such as lookup, multi-hop, no-answer and cross-tenant so you can read scores per type.\n\nWrite questions the way users ask them, not by copying sentences from the documents, or keyword search will look better than it is. Include at least one question per tenant whose answer only exists in the other tenant's documents. The right result there is a no-source answer, which proves the tenant filter works inside retrieval too. When you change chunking, chunk IDs change, so map expectations to a document and a short quote, then resolve them to chunk IDs at load time.",
        bullets: ["Start with 20 to 50 items; grow from real failures", "Tag items by type for per-type scores", "Version the set; never edit it in the same change as the code", "Synthetic documents only, no customer data"],
      },
      {
        heading: "Measuring retrieval: recall@k and friends",
        body: "Recall@k is the main retrieval number. For one question, take the top k chunks the retriever returned and count how many of the expected chunks are in them, divided by the number expected. Average over all questions. With k = 5 and two expected chunks, finding one gives 0.5.\n\nA simpler variant, hit rate@k, scores 1 if any expected chunk is in the top k. Mean reciprocal rank (MRR) rewards putting the right chunk first: 1 for rank one, 0.5 for rank two, and so on. Pick k to match what you actually send to the model. If the prompt only takes the top 4 chunks, recall@20 is a nice number that the model never benefits from. Retrieval scores need no model call at all, so they run fast and cheap after every chunking or embedding change.",
        visual: {
          type: "compare",
          title: "Three retrieval scores",
          columns: [
            { title: "Recall@k", points: ["Share of expected chunks in top k", "Best when answers need several chunks", "0.0 to 1.0 per question"] },
            { title: "Hit rate@k", points: ["1 if any expected chunk is in top k", "Simple and easy to explain", "Hides partly missing context"] },
            { title: "MRR", points: ["1 divided by rank of first correct chunk", "Rewards good ordering", "Useful when only the top few are used"] },
          ],
        },
      },
      {
        heading: "Checking citations and grading answers",
        body: "Citation accuracy has two checks. First, structural: every cited chunk ID must be one the retriever actually returned for this request; a citation to anything else is invented. Code can check this exactly. Second, support: the cited chunk must contain the fact the sentence claims. You can approximate this by checking that the required facts appear in the cited text, or by asking a grader.\n\nFor answer quality, start with rules: required facts present, no forbidden claims, a no-source reply when expected. Rules are cheap and stable. A model used as a judge can grade softer qualities such as completeness, but it has its own errors. Give the judge a written rubric, ask for a score and a short reason, and hand-check a sample of its grades whenever you change the judge prompt or model. With the course's deterministic fake model, answer scores only change when your code changes, which makes the eval itself easy to test.",
      },
      {
        heading: "Latency, cost and comparing runs",
        body: "For each question, record wall time for retrieval, for generation and in total, plus input and output tokens. Report p50 and p95 rather than the average, because a few slow questions are what users notice. Cost is tokens multiplied by your provider's price per token; keep prices in a config file because they change.\n\nWrite each run to a results file with the git commit, the model name and the fixture version. A small script then prints the difference from the last saved run. In CI, fail the build only on clear drops, for example recall@5 falling more than 0.05 or any cross-tenant item returning a citation, since small changes in model grading are noise.",
        bullets: ["Report p50 and p95, not only the mean", "Cost = input tokens x input price + output tokens x output price", "Store commit, model and fixture version with each run", "Gate on big drops and on any tenant leak"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What an eval report breaks down",
        root: "Eval run",
        children: [
          { label: "Retrieval", children: ["Recall@k", "Hit rate@k", "MRR"] },
          { label: "Citations", children: ["Cited IDs were retrieved", "Cited text supports claim"] },
          { label: "Answers", children: ["Required facts present", "No-source when expected", "Judge score with reason"] },
          { label: "Cost and speed", children: ["p50 and p95 latency", "Tokens per question", "Cost per run"] },
          { label: "Safety", children: ["Cross-tenant items return no source"] },
        ],
      },
    ],
    examples: [
      {
        title: "A fixture item and a parametrized retrieval test",
        explanation: "Step 1: store items in evals/questions.json, each with a question, tenant and expected chunk IDs. Step 2: load them and parametrize one pytest test over the items. Step 3: call the retriever directly, not the HTTP route, so no model is needed. Step 4: assert recall@5 is at least the threshold you agreed for that tag. Expected evidence: one test case per question in the output, with the failing questions named, which tells you exactly where retrieval is weak.",
        code: {
          lang: "python",
          code: "import json, pytest\nfrom app.retrieval import search\nfrom evals.metrics import recall_at_k\n\nITEMS = json.load(open(\"evals/questions.json\"))\n\n@pytest.mark.parametrize(\"item\", ITEMS, ids=[i[\"id\"] for i in ITEMS])\n@pytest.mark.anyio\nasync def test_retrieval_recall(item, seeded_db):\n    hits = await search(seeded_db, tenant_id=item[\"tenant\"], query=item[\"question\"], k=5)\n    score = recall_at_k([h.chunk_id for h in hits], set(item[\"expected_chunks\"]), k=5)\n    assert score >= item.get(\"min_recall\", 0.5)",
        },
      },
      {
        title: "Reading a run that got worse",
        explanation: "You change the chunk size from 800 to 300 tokens and rerun. Step 1: overall recall@5 drops from 0.86 to 0.71. Step 2: per-tag scores show lookup questions are fine but multi-hop questions fell sharply, because each answer is now split across more chunks than k allows. Step 3: citation accuracy is unchanged, so generation is not the problem. Step 4: tokens per question fell by 30 percent. Decision: try k = 8 with small chunks and compare again, rather than reverting blindly.",
      },
    ],
    cheatSheet: [
      "Recall@k = expected chunks found in top k / expected chunks.",
      "Score retrieval without the model: it is fast, cheap and deterministic.",
      "A citation to a chunk that was not retrieved is invented; check it in code.",
      "Include no-answer and cross-tenant questions; both should produce no citations.",
      "Report p50 and p95 latency and tokens per question with every run.",
      "Save commit, model, prompt version and fixture version with each result.",
      "Hand-check a sample whenever a model is used as the grader.",
    ],
    quiz: [
      {
        q: "Two chunks are expected and the top 5 results contain one of them. What is recall@5?",
        options: ["0.2", "1.0", "0.5", "0.4"],
        answer: 2,
        why: "One of two expected chunks was found, so recall is 1 / 2.",
      },
      {
        q: "Retrieval recall is high, but answers often miss required facts. What should you change first?",
        options: ["The prompt or how context is given to the model", "The embedding model", "The chunk size", "The vector index type"],
        answer: 0,
        why: "The right chunks are already being found, so the problem is in generation.",
      },
      {
        q: "Which citation check can be done exactly in code with no model?",
        options: ["The cited text fully supports the sentence", "The answer is polite", "The answer is complete", "Every cited chunk ID was in the retrieved set"],
        answer: 3,
        why: "Comparing cited IDs against retrieved IDs is a simple set check.",
      },
      {
        q: "Why report p95 latency instead of only the average?",
        options: ["The average cannot be computed for streams", "A few slow requests are what users notice, and the average hides them", "p95 is always lower than the average", "Providers bill by p95"],
        answer: 1,
        why: "Percentiles show the tail of slow requests that averages smooth away.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write mrr(retrieved, expected) that returns 1 divided by the rank of the first expected chunk, or 0 if none is found.",
        hint: "Loop with enumerate starting at 1.",
        solution: "def mrr(retrieved: list[str], expected: set[str]) -> float:\n    for rank, chunk_id in enumerate(retrieved, start=1):\n        if chunk_id in expected:\n            return 1 / rank\n    return 0.0",
      },
      {
        level: "medium",
        task: "Write citation_precision(cited, retrieved) that returns the share of cited IDs that were actually retrieved, and returns 1.0 when there are no citations.",
        hint: "Use set intersection; guard against dividing by zero.",
        solution: "def citation_precision(cited: list[str], retrieved: list[str]) -> float:\n    if not cited:\n        return 1.0\n    ok = [c for c in cited if c in set(retrieved)]\n    return len(ok) / len(cited)",
      },
      {
        level: "hard",
        task: "Write a script that runs all questions, computes mean recall@5, p95 total latency and total tokens, and exits with code 1 if recall@5 dropped more than 0.05 from evals/last_run.json.",
        hint: "Use time.perf_counter for timing and statistics.quantiles(n=20)[18] for p95.",
        solution: "import json, statistics, sys, time\nfrom evals.runner import run_one  # returns (recall, tokens)\nitems = json.load(open(\"evals/questions.json\"))\nrecalls, times, tokens = [], [], 0\nfor it in items:\n    t0 = time.perf_counter(); r, tk = run_one(it)\n    times.append(time.perf_counter() - t0); recalls.append(r); tokens += tk\nmean_r = sum(recalls) / len(recalls)\np95 = statistics.quantiles(times, n=20)[18]\nprint(f\"recall@5={mean_r:.3f} p95={p95:.2f}s tokens={tokens}\")\nlast = json.load(open(\"evals/last_run.json\"))[\"recall_at_5\"]\nsys.exit(1 if mean_r < last - 0.05 else 0)",
      },
    ],
    faq: [
      { q: "How many questions do I need for a useful eval?", a: "Twenty to fifty well-chosen questions are enough to catch big regressions. Add a new item every time you find a real failure." },
      { q: "Can I use a model to grade answers?", a: "Yes, with a written rubric and regular hand checks of a sample. Use rules for anything you can check exactly, such as required facts and citation IDs." },
      { q: "Should evals run in CI?", a: "Retrieval scores with the fake model are cheap enough for every pull request. Runs against a real paid model are usually scheduled or manual to control cost." },
    ],
  },

  "backend-verification/backend-failure-drills": {
    plain: [
      "Every part of an AI backend will fail at some point. The model provider gets slow, the model returns broken JSON, a worker container restarts during a deploy, and users close the browser tab while an answer is still streaming. A failure drill is a test where you cause one of these on purpose and watch what happens.",
      "You do this locally, with stubs. A stub is a tiny fake that behaves badly on demand: a provider that waits 30 seconds, or one that returns text that is not valid JSON. Because the stub is yours, the failure happens the same way every time, and it costs nothing.",
      "Before each drill, write down what should happen. For a slow provider, maybe a 504 error with the code provider_timeout after 20 seconds. Then run the drill and compare. If the result is a raw 500 with a stack trace, you found a bug before your users did.",
      "Look at more than the HTTP response. Check that the job in the database ends as done or failed, not stuck in running. Check that connections were closed. Check that the trace and logs tell the story clearly enough for someone woken up at night to understand it.",
    ],
    deepDive: [
      {
        heading: "Drill 1: a slow or hanging provider",
        body: "Give every outbound model call a deadline. With HTTPX you can set httpx.Timeout on the client for connect, read, write and pool waits; for a whole operation, wrap it in asyncio.timeout (Python 3.11 and later) or asyncio.wait_for. To drill it, swap the provider for a stub that sleeps longer than the deadline, or use httpx.MockTransport with a handler that raises httpx.ReadTimeout.\n\nExpected evidence: the route returns your stable error, for example 504 with code provider_timeout and a request ID, within the deadline plus a small margin. If you retry, the logs show a bounded number of attempts with backoff. The trace shows the model span ending in an error status. Nothing is left waiting: the connection pool has free slots afterwards, which you can check by running the drill several times in a row without a slowdown.",
        bullets: ["Deadline on every outbound call", "Bounded retries with jitter, only for retryable errors", "Stable error code clients can act on", "Repeat the drill to spot leaked connections"],
      },
      {
        heading: "Drill 2: invalid model output",
        body: "If the service asks the model for JSON, sooner or later it will get something else: a sentence, a cut-off object or a field with the wrong type. Your code should parse it with a Pydantic model using model_validate_json and catch ValidationError. Then choose a fixed policy: retry once with a reminder about the format, fall back to a plain-text answer without structured fields, or return an error such as 502 with code invalid_model_output.\n\nTo drill it, script the stub to return three bad outputs in a row. Expected evidence: no more than the agreed number of attempts, nothing invalid written to the database, a clear error to the client and a log line with the validation error type but not the full model output, which might contain user data.",
      },
      {
        heading: "Drill 3: kill the worker mid-job",
        body: "Upload a document so an ingestion job starts, then stop the worker hard, for example with docker compose kill worker, while the job is running. Restart it with docker compose up -d worker. A durable design survives this because the job's state lives in the database and queue, not in the worker's memory. The job holds a lease with an expiry time; when the lease runs out, a worker claims it again.\n\nThe second attempt must be idempotent. Use the document ID and chunk index as a unique key and insert with ON CONFLICT DO NOTHING, or delete the document's partial chunks before re-inserting. Expected evidence: the job status moves to done, the chunk count matches a clean run and there are no duplicates. If attempts exceed the limit, the job moves to failed and its message lands in the dead-letter queue, where a person can inspect it.",
        visual: {
          type: "sequence",
          title: "Worker crash and recovery",
          actors: ["Queue", "Worker A", "Database", "Worker B"],
          messages: [
            { from: 0, to: 1, label: "Deliver job 42" },
            { from: 1, to: 2, label: "Lease job 42, status running" },
            { from: 1, to: 1, label: "Killed halfway through" },
            { from: 0, to: 3, label: "Redeliver after lease expires" },
            { from: 3, to: 2, label: "Upsert chunks (no duplicates)" },
            { from: 3, to: 2, label: "Status done" },
          ],
        },
      },
      {
        heading: "Drill 4: the browser disconnects mid-stream",
        body: "When a client closes the connection during a StreamingResponse, the server stops sending and the generator producing the stream is cancelled, which raises asyncio.CancelledError at its current await. Your generator should use try and finally to close the upstream model stream, so the provider stops generating tokens. You can also poll await request.is_disconnected() between chunks if your server or proxy does not cancel promptly.\n\nTo drill it, start a stream with curl -N against a fake model that emits one token every 200 ms, then press Ctrl+C after a second. Expected evidence: a log line saying the stream was cancelled by the client, the fake model's counter showing it stopped early, usage recorded for the tokens actually produced, and the trace span marked as cancelled rather than as a server error. Do not swallow CancelledError; clean up and let it propagate.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The drill loop",
        steps: [
          { label: "Pick one failure", detail: "Slow, invalid, crash or disconnect" },
          { label: "Write the expected outcome", detail: "Error code, job state, trace" },
          { label: "Inject with a stub", detail: "Local, repeatable, free" },
          { label: "Collect evidence", detail: "Response, database, logs, trace" },
          { label: "Fix and turn into a test", detail: "So it stays fixed" },
        ],
      },
    ],
    examples: [
      {
        title: "Simulating a provider timeout with httpx.MockTransport",
        explanation: "Step 1: build the provider's HTTP client with a MockTransport whose handler raises httpx.ReadTimeout. Step 2: inject that client through the dependency your route already uses. Step 3: call POST /chat. Expected evidence: status 504, error code provider_timeout and a request ID in the body; the test runs in milliseconds because no real waiting happens. Cleanup: clear the overrides in the fixture teardown.",
        code: {
          lang: "python",
          code: "import httpx\nfrom app.deps import get_provider_http\n\ndef timeout_handler(request: httpx.Request) -> httpx.Response:\n    raise httpx.ReadTimeout(\"stubbed\", request=request)\n\ndef test_timeout_maps_to_504(app, client):\n    stub = httpx.AsyncClient(transport=httpx.MockTransport(timeout_handler), base_url=\"https://model.example.com\")\n    app.dependency_overrides[get_provider_http] = lambda: stub\n    r = client.post(\"/chat\", json={\"question\": \"Refund window?\"})\n    assert r.status_code == 504\n    body = r.json()[\"error\"]\n    assert body[\"code\"] == \"provider_timeout\" and body[\"request_id\"]",
        },
      },
      {
        title: "A streaming generator that cleans up on disconnect",
        explanation: "Step 1: open the model stream inside the generator. Step 2: yield each token as an SSE data line. Step 3: in finally, close the upstream stream and record usage, whether the stream ended normally or was cancelled. Drill: start the stream with curl -N, press Ctrl+C, then check the logs for stream_cancelled and a usage row with the partial token count.",
        code: {
          lang: "python",
          code: "import asyncio, logging\nlog = logging.getLogger(\"chat\")\nasync def sse_events(model, prompt, usage):\n    stream = await model.stream(prompt)\n    produced = 0\n    try:\n        async for token in stream:\n            produced += 1\n            yield f\"event: delta\\ndata: {token}\\n\\n\"\n    except asyncio.CancelledError:\n        log.info(\"stream_cancelled\", extra={\"tokens\": produced})\n        raise\n    finally:\n        await stream.aclose()\n        await usage.record(output_tokens=produced)",
        },
      },
    ],
    cheatSheet: [
      "One failure per drill; write the expected result before you run it.",
      "httpx.MockTransport(handler) fakes any HTTP response or exception without a network.",
      "asyncio.timeout(seconds) (Python 3.11+) bounds a whole async operation.",
      "docker compose kill worker, then docker compose up -d worker, to drill a crash.",
      "Idempotent writes: unique key on (document_id, chunk_index) plus ON CONFLICT DO NOTHING.",
      "On disconnect: close the upstream stream in finally and re-raise CancelledError.",
      "Evidence = response + job state + logs + trace, not the response alone.",
    ],
    quiz: [
      {
        q: "A stubbed provider sleeps 30 seconds and your deadline is 20 seconds. Which response shows a clean failure?",
        options: ["200 after 30 seconds", "500 with a Python stack trace", "504 with a stable error code and request ID", "The request hangs until the client gives up"],
        answer: 2,
        why: "The caller gets a predictable, documented error within the deadline.",
      },
      {
        q: "After a worker is killed mid-job and restarted, what proves the retry was idempotent?",
        options: ["The chunk count matches a clean run with no duplicates", "The worker log is empty", "The job ID changed", "The queue is empty"],
        answer: 0,
        why: "Idempotence means repeating the work leaves the same result as doing it once.",
      },
      {
        q: "What should a streaming generator do with asyncio.CancelledError?",
        options: ["Catch it and keep streaming", "Ignore it; it cannot happen in generators", "Convert it into an HTTP 500", "Clean up, for example close the upstream stream, then let it propagate"],
        answer: 3,
        why: "Swallowing cancellation keeps work running that nobody needs; cleanup in finally then re-raising is correct.",
      },
      {
        q: "The model returns text that fails Pydantic validation three times in a row. What is a sound policy?",
        options: ["Retry until it succeeds", "A fixed small number of retries, then a safe error or fallback", "Store the raw output and return 200", "Restart the API process"],
        answer: 1,
        why: "Bounded retries cap cost and latency, and a clear error lets the client react.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a FlakyProvider stub whose complete method raises TimeoutError on the first two calls and returns \"ok\" on the third.",
        hint: "Keep a call counter on the instance.",
        solution: "class FlakyProvider:\n    def __init__(self):\n        self.calls = 0\n    async def complete(self, prompt: str) -> str:\n        self.calls += 1\n        if self.calls <= 2:\n            raise TimeoutError(\"stubbed timeout\")\n        return \"ok\"",
      },
      {
        level: "medium",
        task: "Write call_with_deadline(coro_fn, seconds) that awaits coro_fn() and raises ProviderTimeout (your own exception) if it takes longer than seconds.",
        hint: "Use asyncio.timeout as an async context manager and catch TimeoutError.",
        solution: "import asyncio\n\nclass ProviderTimeout(Exception):\n    pass\n\nasync def call_with_deadline(coro_fn, seconds: float):\n    try:\n        async with asyncio.timeout(seconds):\n            return await coro_fn()\n    except TimeoutError as exc:\n        raise ProviderTimeout(f\"no reply in {seconds}s\") from exc",
      },
      {
        level: "hard",
        task: "Write the steps and checks for a worker-restart drill on the local Compose stack, including cleanup.",
        hint: "Think: start state, injection, expected evidence in the API and database, and how to reset.",
        solution: "1. docker compose up -d; upload samples/large.pdf as contoso; note job_id.\n2. While GET /jobs/{job_id} shows running: docker compose kill worker.\n3. Wait past the lease time (for example 60 s), then docker compose up -d worker.\n4. Poll GET /jobs/{job_id} until done or failed (expect done).\n5. SQL: SELECT count(*), count(DISTINCT chunk_index) FROM chunks WHERE document_id = '<id>'; both counts equal.\n6. Compare with the count from a clean upload of the same file.\n7. Check the trace shows two attempts and the log shows lease_expired.\n8. Cleanup: DELETE /documents/{id}, or docker compose down -v to reset all data.",
      },
    ],
    faq: [
      { q: "Is this the same as chaos engineering?", a: "It is the small, local version of the same idea. Chaos engineering runs controlled failures in shared or production-like environments; drills here use stubs on your own machine." },
      { q: "How often should I run failure drills?", a: "Turn each drill into an automated test once it passes, so it runs in CI. Repeat the manual ones, such as killing the worker, after big changes to the job system." },
      { q: "What if my server does not cancel the generator when the client leaves?", a: "Behaviour depends on the server and any proxy in front of it. Check await request.is_disconnected() between chunks as a backstop and add a total stream deadline." },
    ],
  },
};

export default extra;
