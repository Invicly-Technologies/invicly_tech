import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "adk-architecture-decisions/adk-state-topology": {
    plain: [
      "When you build an agent on your laptop, there is one copy of the program. Every message goes to that copy, and the session lives in its memory. That is why InMemorySessionService feels so easy: nothing to install, nothing to configure.",
      "In production you usually run more than one copy, called instances, so the service can handle more users and survive a crash. A load balancer sends each request to whichever instance is free. If sessions live only in one instance's memory, the next message may land on an instance that has never heard of that conversation.",
      "The fix is to keep sessions in a shared, durable store, such as a PostgreSQL database through DatabaseSessionService, or a managed store. Now any instance can load the session, add events and save it again. But sharing brings two new questions: what if two messages for the same session arrive at the same time, and what if the same message arrives twice?",
      "Both questions have simple answers. Allow only one run per session at a time, and give every message a unique request ID so a repeat can be spotted and answered from the stored result. Write these rules in a short decision record so everyone knows why the system behaves this way.",
    ],
    deepDive: [
      {
        heading: "What changes when you add a second instance",
        body: "With one instance, process memory is the single source of truth. Restarts wipe it, but nothing disagrees with it. With two or more instances, there is no shared memory, so anything kept in Python variables, module-level caches or InMemorySessionService becomes a per-instance copy. A user's second turn may reach an instance that has no session, and ADK raises a session-not-found error or, with auto_create_session, silently starts a fresh, empty session. That second case is worse because it hides the bug. Before scaling out, list every place the agent keeps data between requests: sessions, artifacts, memory, rate-limit counters and caches. Each must either move to a shared service or be safe to lose. Cloud Run makes this concrete: instances start and stop on their own, so even a service with a maximum of one instance loses in-memory sessions on every new revision.",
        bullets: ["Sessions: DatabaseSessionService or a managed session service", "Artifacts: a bucket-backed artifact service, not memory", "Counters and locks: the database or a shared cache", "Per-instance caches: fine only if losing them is harmless"],
      },
      {
        heading: "Concurrent turns in one session",
        body: "Two turns in the same session can arrive together when a user double-clicks, opens two tabs or a client retries too early. Each run loads the session, calls the model and appends events. Recent ADK releases protect the storage itself: DatabaseSessionService serialises append_event per session inside one process and uses SELECT ... FOR UPDATE row locks on PostgreSQL, MySQL and MariaDB across replicas. A writer that loaded an older copy of the session gets a stale-session error (StaleSessionError, a ValueError subclass) instead of overwriting newer data. That keeps the database consistent, but it does not make the conversation sensible: two interleaved runs still confuse history and state. So add an application rule above ADK. The simplest is one active run per session: take a lock keyed by the session ID before calling run_async and release it when the final event arrives. If the lock is held, return HTTP 409 with a short message, or queue the turn.",
        visual: {
          type: "flow",
          title: "One active run per session",
          steps: [
            { label: "Turn arrives", detail: "user_id from auth, session_id from path" },
            { label: "Try session lock", detail: "Postgres advisory lock or a lock row" },
            { label: "Lock held?", detail: "Return 409 busy, or queue the turn" },
            { label: "Run the agent", detail: "run_async appends events" },
            { label: "Release lock", detail: "Also on error, timeout or disconnect" },
          ],
        },
      },
      {
        heading: "Making duplicate requests safe",
        body: "Networks drop replies, so clients retry. If the retry is treated as a new turn, the agent runs again, calls tools again and bills you again. The standard fix is an idempotency key: the client sends a request ID with each turn, and the server stores the ID together with its status and final response. On a repeat, the server returns the stored response, or a still-running status, without starting a new run. Store the key in the same database as the session, scoped by user so one user cannot read another's result. ADK has a related feature: a resumable App lets you continue an interrupted run by passing its invocation_id to run_async. The docs warn that tools run at least once and may run again on resume, so tools must be idempotent too. For this path that is easy: every tool is read-only, and any write is only a dry-run proposal.",
        bullets: ["Key: user_id plus request_id", "Status: in_progress, done or failed", "Keep keys for a short retention window, such as 24 hours", "Read-only tools make repeats harmless"],
      },
      {
        heading: "Choosing a durable session store",
        body: "Pick the store by the questions you need answered, not by habit. DatabaseSessionService works with any SQLAlchemy database that has an async driver: sqlite+aiosqlite for local work, postgresql+asyncpg for production. You own backups, retention jobs and schema upgrades; the Python schema changed in 1.22.0, so plan a migration when you upgrade across it. A managed session service on Google's Agent Runtime (formerly Vertex AI Agent Engine) removes the database work but ties sessions to that platform and its regions. Whichever you pick, test three things: a restart in the middle of a conversation, two instances serving alternate turns, and deletion of one user's sessions without touching another's.",
        visual: {
          type: "compare",
          title: "Session store options",
          columns: [
            { title: "InMemorySessionService", points: ["No setup", "Lost on restart", "One process only", "Tests and adk web"] },
            { title: "DatabaseSessionService", points: ["SQLite locally, PostgreSQL in production", "You run backups and retention", "Row locks across replicas", "Needs async driver"] },
            { title: "Managed session service", points: ["Runs on Agent Runtime", "No database to operate", "Platform and region bound", "Check pricing and quotas"] },
          ],
        },
      },
      {
        heading: "Writing the decision record",
        body: "A decision record (often called an ADR, architecture decision record) is one page in the repository. It states the context, the options you considered, the decision, and the consequences you accept. Keep it factual and testable. For state topology, the record should name the instance model, the session store and its connection settings, the concurrency rule, the retry rule, retention, and the tests that prove each one. Link the trace or test run that backs each claim. When something changes, such as moving to a managed runtime, write a new record that supersedes the old one rather than editing history.",
        bullets: ["Context: traffic, users, data sensitivity", "Options: in-memory, database, managed", "Decision and the rules it adds", "Consequences: cost, operations, lock-in", "Evidence: test names and trace IDs"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Where each kind of state should live",
        layers: [
          { label: "Request scope", detail: "Temporary values for one invocation (temp: prefix), safe to lose" },
          { label: "Instance memory", detail: "Warm caches and clients, never the only copy of anything" },
          { label: "Session store", detail: "Events and session state, shared by all instances" },
          { label: "User and app state", detail: "user: and app: prefixed keys, persisted by the session service" },
          { label: "Idempotency table", detail: "request_id, status and stored response per user" },
        ],
      },
    ],
    examples: [
      {
        title: "Proving the in-memory bug with two local instances",
        explanation: "Prerequisites: the support agent from earlier modules and a mock model. Step 1: start two copies of the FastAPI wrapper on ports 8001 and 8002, both with InMemorySessionService. Step 2: create a session for user-a on port 8001 and send a turn. Step 3: send the next turn for the same session to port 8002. Expected evidence: a session-not-found error, or with auto_create_session a reply that has forgotten the first turn. Step 4: switch both copies to DatabaseSessionService with the same SQLite file and repeat. Now both turns appear in one session. Cleanup: stop both servers and delete the SQLite file.",
        code: {
          lang: "bash",
          code: "export SESSION_DB=\"sqlite+aiosqlite:///./sessions.db\"\nuvicorn api:app --port 8001 &\nuvicorn api:app --port 8002 &\nTOKEN=dev-token-user-a   # local fake auth only\ncurl -s -X POST localhost:8001/sessions/s1/turns -H \"Authorization: Bearer $TOKEN\" \\\n  -d '{\"request_id\":\"r-1\",\"text\":\"Status of T-1001?\"}'\ncurl -s -X POST localhost:8002/sessions/s1/turns -H \"Authorization: Bearer $TOKEN\" \\\n  -d '{\"request_id\":\"r-2\",\"text\":\"And when was it opened?\"}'\nkill %1 %2 && rm sessions.db",
        },
      },
      {
        title: "An idempotent turn handler",
        explanation: "The handler checks the request ID before running the agent. A repeat that finished returns the stored answer; a repeat still running returns 409 so the client waits. Only a new ID starts a run. The store is a small table keyed by user and request ID, kept for 24 hours. Expected evidence in the trace: one invocation for r-42 even though the client sent it twice.",
        code: {
          lang: "python",
          code: "async def handle_turn(user_id: str, session_id: str, req: TurnIn):\n    seen = await idem.get(user_id, req.request_id)\n    if seen and seen.status == \"done\":\n        return seen.response\n    if seen:\n        raise HTTPException(409, \"Turn already running\")\n    await idem.start(user_id, req.request_id)\n    async with session_lock(session_id):  # one run per session\n        answer = await run_turn(user_id, session_id, req.text)\n    await idem.finish(user_id, req.request_id, answer)\n    return answer",
        },
      },
    ],
    cheatSheet: [
      "InMemorySessionService: one process, lost on restart; tests and adk web only.",
      "DatabaseSessionService(db_url=\"postgresql+asyncpg://...\") needs an async driver.",
      "Postgres, MySQL and MariaDB get row locks across replicas; still allow one run per session.",
      "Stale session error: reload the session and retry; never overwrite newer data.",
      "Idempotency key = user_id + request_id, with stored status and response.",
      "Resumable App: ResumabilityConfig(is_resumable=True); tools may run more than once.",
      "Test: restart mid-chat, alternate instances, delete one user's data.",
    ],
    quiz: [
      {
        q: "A Cloud Run service with InMemorySessionService works in testing but users lose context after a deploy. Why?",
        options: [
          "The model forgets after each deploy",
          "A new revision starts new instances with empty memory",
          "Cloud Run deletes the database on deploy",
          "Session IDs are randomised per request",
        ],
        answer: 1,
        why: "In-memory sessions belong to one process, so new instances start with none.",
      },
      {
        q: "What is the best application rule for two turns arriving at once in one session?",
        options: [
          "Run both and merge the answers",
          "Let the model decide which to answer",
          "Delete the session and start again",
          "Allow one active run and reject or queue the other",
        ],
        answer: 3,
        why: "One run per session keeps history and state in a clear order.",
      },
      {
        q: "Which value lets the server recognise a retried request?",
        options: [
          "A client-generated request ID stored with the result",
          "The invocation_id the model returns",
          "The user's IP address",
          "The time the request arrived",
        ],
        answer: 0,
        why: "A stable request ID from the client is the same on every retry, so it identifies repeats.",
      },
      {
        q: "What do the ADK docs warn about tools when a resumable run is resumed?",
        options: [
          "Tools are skipped entirely",
          "Tools must be synchronous",
          "Tools run at least once and may run again",
          "Tools lose access to tool_context",
        ],
        answer: 2,
        why: "Resume replays from saved events, so a tool can run more than once and should be idempotent.",
      },
      {
        q: "Which db_url is suitable for DatabaseSessionService in local development?",
        options: [
          "sqlite:///./sessions.db",
          "sqlite+aiosqlite:///./sessions.db",
          "memory://sessions",
          "file://sessions.db",
        ],
        answer: 1,
        why: "The Python DatabaseSessionService needs an async driver such as aiosqlite.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List every place your support agent keeps data between requests, and mark each as shared, per-instance or safe to lose.",
        hint: "Check the runner setup, module-level variables, the artifact service and any caches.",
        solution: "Sessions: InMemorySessionService, per-instance: move to database.\nArtifacts: InMemoryArtifactService, per-instance: move to a bucket or disable.\nTICKETS dict: read-only fixture, safe per-instance.\nRate-limit counter: per-instance: move to database.\nHTTP client: per-instance, safe to lose.",
      },
      {
        level: "medium",
        task: "Add a session lock so a second concurrent turn in the same session returns HTTP 409. Prove it with two parallel curl calls.",
        hint: "A dict of asyncio.Lock objects works on one instance; use a Postgres advisory lock for many.",
        solution: "locks: dict[str, asyncio.Lock] = {}\n\n@asynccontextmanager\nasync def session_lock(session_id: str):\n    lock = locks.setdefault(session_id, asyncio.Lock())\n    if lock.locked():\n        raise HTTPException(409, \"Session busy\")\n    async with lock:\n        yield\n\n# Evidence: one curl gets 200, the parallel one gets 409.\n# For many instances: SELECT pg_try_advisory_lock(hashtext(:sid)).",
      },
      {
        level: "hard",
        task: "Write a decision record for moving the support agent from one in-memory instance to three Cloud Run instances.",
        hint: "Cover context, options, decision, rules added, consequences and evidence.",
        solution: "Title: ADR-007 Shared session store for multi-instance serving\nContext: 3 instances, synthetic users, 30-day retention.\nOptions: in-memory, DatabaseSessionService on PostgreSQL, managed sessions.\nDecision: DatabaseSessionService, postgresql+asyncpg, private IP.\nRules: one run per session (advisory lock, 409); request_id idempotency, 24 h.\nConsequences: we run backups, retention job and schema upgrades.\nEvidence: test_alternate_instances, test_restart_mid_chat, trace ids.\nStatus: accepted; supersedes ADR-002.",
      },
    ],
    faq: [
      {
        q: "Can I use sticky sessions instead of a shared database?",
        a: "Sticky routing reduces the problem but does not remove it: instances still restart and scale down, and the conversation is lost with them. Use it as an optimisation, not as storage.",
      },
      {
        q: "Does ADK handle duplicate requests for me?",
        a: "Not for HTTP retries. Recent releases protect stored events from conflicting writes, but recognising a repeated client request is your application's job, usually with a request ID.",
      },
      {
        q: "Is SQLite enough for production?",
        a: "Only for a single instance with a persistent disk. For several instances use a networked database such as PostgreSQL or a managed session service.",
      },
      {
        q: "Where do I find the invocation ID to resume a run?",
        a: "Every event carries an invocation_id. The resume docs show passing it to run_async; resuming from adk web or the CLI is not supported.",
      },
    ],
  },

  "adk-architecture-decisions/adk-agent-performance": {
    plain: [
      "An agent turn feels slow or costs too much for a few clear reasons, and a trace shows which one. A trace is a timed list of every step in one request: each model call, each tool call, how long each took and how many tokens went in and out.",
      "Model calls are usually the biggest cost. Every call resends the instructions, the history and any tool results, so a turn with three model calls pays for that context three times. A router agent that only picks another agent adds a whole extra call.",
      "Tools add waiting time. If the model asks for two independent lookups, ADK can run them at the same time, but only if they are written as async functions. Retrieval adds tokens: every passage you return is read by the model on every later call in that turn.",
      "Caching can help when a long part of the prompt stays the same, such as a big instruction block. Change one thing at a time, run the same test questions before and after, and keep the change only if quality holds and the trace shows a real saving.",
    ],
    deepDive: [
      {
        heading: "Reading cost and latency from a trace",
        body: "Turn on tracing (adk web shows a trace view locally, and the observability docs cover exporting OpenTelemetry spans). For one turn, write down four numbers: the count of model calls, the time spent in model calls, the time spent in tools, and the total input and output tokens. Each ADK event that comes from a model response carries usage_metadata with prompt and candidate token counts, and the evaluation framework also reports tool_call_count_v1, inference_call_count_v1, token_usage_v1 and invocation_duration_v1 as information-only metrics. Cost per turn is then input tokens times the input price plus output tokens times the output price, plus any tool or search charges. Use your provider's current price sheet and keep the figures in a spreadsheet next to the trace ID. Average over at least twenty representative questions; single turns vary too much.",
        bullets: ["Model calls per turn", "Seconds in model calls vs tools", "Input and output tokens", "Cached tokens, if caching is on", "Cost per turn and per 1,000 turns"],
      },
      {
        heading: "Sequential and parallel tools",
        body: "When the model returns several function calls in one response, ADK for Python (since 1.10.0) tries to run them in parallel. The gain only appears if the tools are async def functions that await non-blocking I/O, such as an async HTTP or database client. A plain def tool, or an async tool that calls a blocking library, holds the event loop and forces the others to wait. Parallel calls do not save tokens: the model still reads every result. They save waiting time, so total tool time drops from the sum of the tools to roughly the slowest one. Some lookups cannot be parallel because one needs the other's output; in that case consider whether a single tool that does both steps in code removes a model round trip altogether.",
        visual: {
          type: "sequence",
          title: "Two async tools requested in one model response",
          actors: ["Model", "ADK runtime", "search_docs", "get_ticket_status"],
          messages: [
            { from: 0, to: 1, label: "Two function calls in one reply" },
            { from: 1, to: 2, label: "Start search (0.6 s)" },
            { from: 1, to: 3, label: "Start ticket lookup (0.4 s)" },
            { from: 3, to: 1, label: "Ticket result" },
            { from: 2, to: 1, label: "Doc passages" },
            { from: 1, to: 0, label: "Both results in one next call" },
          ],
        },
      },
      {
        heading: "Tuning retrieval depth",
        body: "Retrieval depth, or top-k, is how many passages the doc lookup returns. More passages raise the chance that the right one is included, but every passage adds input tokens to each later model call and can distract the model with near-misses. Tune it with data. Take your grounding eval cases, run them at k equal to 2, 4 and 8, and record for each run whether the correct source ID was retrieved, whether the answer cited it, the input tokens and the latency. Pick the smallest k where retrieval recall and answer accuracy stop improving. Also trim passages: return a short excerpt with its source ID rather than a whole page. If the right passage is not in the top results at any k, the fix is better chunking or search, not a bigger k.",
        bullets: ["Measure recall: was the right source retrieved?", "Measure answer accuracy and citations", "Record input tokens per k", "Return excerpts, not whole pages"],
      },
      {
        heading: "Context caching boundaries",
        body: "Context caching stores a repeated prompt prefix so later requests reuse it. In ADK you set it on the App with ContextCacheConfig (experimental, Python 1.15.0 and later). The settings are min_tokens (default 0), ttl_seconds (default 1800) and cache_intervals, the maximum reuses before refresh (default 10, range 1 to 100). It works with Gemini 2.0 and later models that support caching, and the first request in a session is never cached. Caching only pays off when a large part of the request stays byte-for-byte stable: long instructions, tool declarations and fixed reference text. Put changing values, such as the date or user name injected from state, late in the prompt or in the user turn, so they do not break the shared prefix. Check the cached token count in usage_metadata to see whether it is working.",
        visual: {
          type: "layers",
          title: "Stable prefix first, changing content last",
          layers: [
            { label: "Instructions", detail: "Long and identical every turn: cacheable" },
            { label: "Tool declarations", detail: "Fixed schemas: cacheable" },
            { label: "Earlier history", detail: "Grows each turn, stable once written" },
            { label: "Retrieved passages", detail: "Change per question" },
            { label: "Latest user message", detail: "Always new" },
          ],
        },
      },
      {
        heading: "Removing a routing hop",
        body: "A common first design has a coordinator agent that reads every message and transfers to a docs agent or a tickets agent. The trace shows the price: one extra model call per turn, often a fifth to a third of total latency, plus the coordinator's own instructions in the input tokens. Alternatives are a single agent with both tools, or a deterministic router in code, for example a regular expression that spots a ticket ID, in a graph workflow before any model call. Run the same eval set on both designs and compare accuracy, tool trajectory scores, model calls, tokens and latency. Keep the router only if it clearly improves accuracy or safety, for example by giving a narrow agent fewer tools to misuse.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Levers for cost and latency",
        root: "One agent turn",
        children: [
          { label: "Model calls", children: ["Remove routing hops", "Merge dependent tools", "Smaller model for simple steps"] },
          { label: "Tokens", children: ["Lower top-k", "Shorter excerpts", "Trim history or compact events"] },
          { label: "Tool time", children: ["async def tools", "Parallel independent lookups", "Timeouts on slow backends"] },
          { label: "Reuse", children: ["Context caching on stable prefix", "Cache tool results in code"] },
        ],
      },
    ],
    examples: [
      {
        title: "Comparing a router design with a single agent",
        explanation: "Prerequisites: the eval set from module 7 and a live model run (paid; with a mock model you can still compare call counts but not real latency). Step 1: run 20 cases on the router design and record model calls, input tokens and duration per case. Step 2: run the same cases on a single agent with both tools. Step 3: compare. In this synthetic result, the single agent used 2.1 model calls per turn instead of 3.1 and was 0.9 s faster at the median, with the same tool trajectory score. Decision: drop the router, record it in an ADR, keep the traces.",
        code: {
          lang: "text",
          code: "design        calls/turn  input tok  p50 s  traj score  answer ok\nrouter        3.1         9,400      4.0    0.95        18/20\nsingle agent  2.1         6,100      3.1    0.95        18/20\n# synthetic numbers for illustration",
        },
      },
      {
        title: "Making two tools run in parallel",
        explanation: "The trace showed doc search and ticket lookup running one after the other, 1.0 s in total. Both tools were plain def functions using a blocking HTTP client. Step 1: rewrite them as async def with an async client. Step 2: add one line to the instructions saying independent lookups can be requested together. Step 3: rerun the trace. Expected evidence: the two tool spans now overlap and tool time drops to about 0.6 s. Token counts stay the same.",
        code: {
          lang: "python",
          code: "import httpx\n\nclient = httpx.AsyncClient(timeout=2.0)\n\nasync def search_docs(query: str) -> dict:\n    \"\"\"Search public product docs. Safe to call alongside other lookups.\"\"\"\n    r = await client.get(\"http://docs.internal.example.com/search\", params={\"q\": query, \"k\": 4})\n    r.raise_for_status()\n    return {\"status\": \"ok\", \"passages\": r.json()[\"passages\"]}",
        },
      },
    ],
    cheatSheet: [
      "Per turn, record: model calls, model seconds, tool seconds, input and output tokens.",
      "event.usage_metadata holds token counts for model response events.",
      "Parallel tools need async def and non-blocking I/O; sync tools block the others.",
      "Parallel saves waiting time, not tokens.",
      "Tune top-k on grounding evals; pick the smallest k where recall stops improving.",
      "ContextCacheConfig defaults: min_tokens 0, ttl_seconds 1800, cache_intervals 10.",
      "Keep changing values late in the prompt so the cached prefix stays stable.",
      "A router agent costs one extra model call per turn; prove it earns its keep.",
    ],
    quiz: [
      {
        q: "A trace shows 3.2 s in model calls and 0.3 s in tools. What should you look at first?",
        options: [
          "Rewriting tools in a faster language",
          "Adding more instances",
          "The number of model calls and their input tokens",
          "Raising top-k",
        ],
        answer: 2,
        why: "Model calls dominate this turn, so reducing their count or size gives the biggest gain.",
      },
      {
        q: "Why might two independent tools still run one after another in ADK?",
        options: [
          "They are plain def functions or use blocking I/O",
          "Parallel tools need a paid plan",
          "ADK never runs tools in parallel",
          "The model must be told the tool names twice",
        ],
        answer: 0,
        why: "Only async tools that await non-blocking I/O can overlap on the event loop.",
      },
      {
        q: "What does raising top-k from 4 to 8 usually do?",
        options: [
          "Lowers input tokens",
          "Guarantees better answers",
          "Removes the need for citations",
          "Raises input tokens on every later model call in the turn",
        ],
        answer: 3,
        why: "More passages mean more text the model must read on each following call.",
      },
      {
        q: "Which request is never served from the context cache?",
        options: [
          "The fifth request in a session",
          "The first request in a session",
          "A request with tool declarations",
          "A request under 1,800 tokens",
        ],
        answer: 1,
        why: "The ADK docs state the first request in a session is never cached.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "From a trace of one turn, fill in model calls, model seconds, tool seconds, input tokens and output tokens.",
        hint: "Open the trace in adk web, or sum usage_metadata from the events your runner yields.",
        solution: "calls = tokens_in = tokens_out = 0\nasync for e in runner.run_async(user_id=u, session_id=s, new_message=msg):\n    if e.usage_metadata:\n        calls += 1\n        tokens_in += e.usage_metadata.prompt_token_count or 0\n        tokens_out += e.usage_metadata.candidates_token_count or 0\nprint(calls, tokens_in, tokens_out)\n# Times come from the trace spans or time.perf_counter() around the loop.",
      },
      {
        level: "medium",
        task: "Run your grounding eval cases at top-k 2, 4 and 8 and choose a value.",
        hint: "Record retrieval recall, answer accuracy, input tokens and p50 latency for each k.",
        solution: "k  recall  answer ok  input tok  p50 s\n2  14/20   14/20      4,200      2.6\n4  19/20   18/20      5,300      2.9\n8  19/20   18/20      7,600      3.4\nChoose k=4: same accuracy as 8, 30 percent fewer tokens.\nThe missing case needs better chunking, not a larger k.",
      },
      {
        level: "hard",
        task: "Replace the coordinator agent with a code router in a graph workflow and compare both designs on the same eval set.",
        hint: "Route on a ticket ID pattern before any model call; send everything else to the docs agent.",
        solution: "import re\nfrom google.adk import Event, Workflow\n\ndef route(node_input: str):\n    has_id = re.search(r\"\\bT-\\d{4}\\b\", str(node_input))\n    return Event(route=\"TICKET\" if has_id else \"DOCS\")\n\nroot_agent = Workflow(name=\"support_routed\", edges=[\n    (\"START\", route),\n    (route, {\"TICKET\": ticket_agent, \"DOCS\": docs_agent}),\n])\n# Compare calls/turn, tokens, p50 and trajectory score with the router agent.",
      },
    ],
    faq: [
      {
        q: "Is parallel tool calling on by default?",
        a: "Yes, ADK for Python attempts to run tool calls from one model response in parallel since 1.10.0. You only benefit if the tools are async and non-blocking.",
      },
      {
        q: "Does context caching change answers?",
        a: "It should not; it reuses the same prompt prefix. Still rerun your eval set after turning it on, and check the cached token count to confirm it is used.",
      },
      {
        q: "Can I measure cost without paying for a live model?",
        a: "You can count model calls and estimate tokens with a mock model and a token counter, but real latency and billed tokens need a live run.",
      },
      {
        q: "Should I always use the smallest model?",
        a: "Use the smallest model that passes your eval set. Simple routing or extraction steps often work on a smaller model, while the final grounded answer may need a larger one.",
      },
    ],
  },
};

export default extra;
