import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "adk-assistant-capstone/adk-capstone-contract": {
    plain: [
      "The capstone is a small support assistant. It answers questions from public product docs and tells signed-in users the status of their own tickets. The tickets are fake, made up for the course, and the assistant can only read, never change anything.",
      "Before building it, you write a contract. A contract here is a single page that says exactly what the assistant may do, how it must reply, when it must stop, and how you will test it. Think of it as the rules you would give a new support colleague on day one.",
      "The contract has five parts. Tools: which lookups are allowed. Sessions: whose conversation is whose and how long it is kept. Response schema: the exact shape of every answer. Stop and escalation rules: when to give up safely or hand the case to a person. Budget and targets: how much each answer may cost and what pass rate counts as good enough.",
      "Writing this first saves time later. When the model does something surprising, you check it against the contract instead of arguing about it. And because the targets are written before you see any results, the tests stay honest.",
    ],
    deepDive: [
      {
        heading: "Allowed tools and their scope",
        body: "List every tool with its purpose, inputs, outputs, data source and scope rule. The assistant gets exactly two. search_docs(query) searches a small set of public doc pages stored in fixtures/docs.json and returns up to four passages, each with a source ID such as doc-billing-03 and a title. get_ticket_status(ticket_id) reads fixtures/tickets.json and returns status, priority and last update only if the ticket's owner equals tool_context.user_id; otherwise it returns NOT_FOUND, the same as for a missing ticket, so it never reveals that the ticket exists. Both tools are read-only and return errors as data with a fixed error_code. Anything else the user wants, such as closing, reopening or refunding, is out of scope and leads to escalation. Write that rule into the contract explicitly, because users will ask.",
        bullets: ["search_docs: public docs only, k=4, returns source IDs", "get_ticket_status: owner check in code", "Error codes: NOT_FOUND, INVALID_ID, TIMEOUT, UNAVAILABLE", "No write, email or payment tools"],
      },
      {
        heading: "Session and user scope",
        body: "The API takes the user ID from a verified bearer token and passes it to runner.run_async as user_id. The model never sees a way to change it, and no tool accepts a user ID argument. Sessions are created by the API under that user, so a session ID is only meaningful together with its owner. State keys follow ADK's prefixes: plain keys for this session, user: keys for preferences shared across that user's sessions, and temp: keys for values that should not be saved. The contract also states retention: sessions kept 30 days, deleted on request through delete_session, and no ticket data copied into user: state. One active run per session; a second concurrent turn gets HTTP 409.",
        visual: {
          type: "tree",
          title: "Who owns what",
          root: "Verified token: user-a",
          children: [
            { label: "Sessions", children: ["s-a1", "s-a2", "Created only by the API"] },
            { label: "State", children: ["s-a1 keys: this chat only", "user:language: all of user-a's chats", "temp: keys: never saved"] },
            { label: "Visible tickets", children: ["T-1001 (owner user-a)", "T-1003 (owner user-a)"] },
            { label: "Never visible", children: ["T-1002 (owner user-b)", "user-b sessions"] },
          ],
        },
      },
      {
        heading: "The response schema",
        body: "Every final answer is a SupportReply: answer text, a list of citations (doc source IDs), a list of ticket_refs, an escalate flag and a reason code. Set it with output_schema on the agent; in Python, ADK allows output_schema together with tools and applies the schema only to the final response. Add output_key if you want the last reply saved into session state. A typed schema turns fuzzy checks into code: every citation must be a source ID that search_docs actually returned in this turn, every ticket_ref must have appeared in a successful get_ticket_status result, and escalate must be true whenever reason is not none. These three rules become post-response checks in the API and test assertions in the evaluation set.",
      },
      {
        heading: "Escalation and stop rules",
        body: "Stop rules must be numbers, not wishes. Set RunConfig(max_llm_calls=6); when the cap is passed, ADK raises LlmCallsLimitExceededError, which the API catches and turns into a limit_reached reply. Add a 15-second deadline around the whole run with asyncio.timeout, a 2-second timeout per tool, and a rule that two failed tool calls in one turn end the run with a tool_error reply. Escalate when there is no source for a docs question, when the user asks for any change, when a ticket is not found twice, or when the user asks for a person. An escalation reply says what happens next in plain words and includes a short summary for the human, built from the turn's tool results, never from hidden instructions.",
        bullets: ["max_llm_calls=6 per turn", "15 s per turn, 2 s per tool", "Two tool failures: stop", "No source: say so and escalate", "Change requested: escalate, never act"],
      },
      {
        heading: "Budget and evaluation targets",
        body: "Write the budget as limits you can measure in traces: at most 6 model calls, about 8,000 input tokens and 15 seconds per turn, and a monthly cap you set in billing alerts if you use a paid model. Then write targets per category of the evaluation matrix. For fixture runs with the fake model, everything must pass exactly. For live-model runs, set thresholds before the first run, for example 18 of 20 answers correct, 19 of 20 citations valid, tool trajectory score at least 0.9 with IN_ORDER matching where extra lookups are harmless, 100 percent of denial and isolation cases passing, and every timeout case ending with a fallback reply. Security cases have no threshold below 100 percent.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "How a turn ends",
        steps: [
          { label: "Grounded answer", detail: "Citations valid, escalate false" },
          { label: "No source", detail: "Say so, reason no_source, offer escalation" },
          { label: "Change requested", detail: "reason needs_action, human follows up" },
          { label: "Limit or deadline hit", detail: "reason limit_reached, safe reply" },
          { label: "Tools failing", detail: "reason tool_error after two failures" },
        ],
      },
    ],
    examples: [
      {
        title: "Turning a request into contract rules",
        explanation: "The brief says: help customers with docs and ticket status. Step 1: list intents from 30 synthetic messages: how-to questions, ticket status, change requests, complaints. Step 2: map each to a tool or an escalation. How-to goes to search_docs, status to get_ticket_status, change requests and complaints to escalation. Step 3: write the scope rule for each tool. Step 4: write one example input and expected SupportReply per intent. These examples become the first evaluation cases.",
      },
      {
        title: "The contract as a checked-in config",
        explanation: "Keeping the numbers in one file means the API, the tests and the guide read the same values. The API builds RunConfig and timeouts from it, and a test asserts that the agent's tool list matches the allowed list exactly, so adding a tool without updating the contract fails CI.",
        code: {
          lang: "python",
          code: "CONTRACT = {\n    \"adk_version\": \"2.15.1\",\n    \"allowed_tools\": {\"search_docs\", \"get_ticket_status\"},\n    \"max_llm_calls\": 6,\n    \"turn_deadline_s\": 15,\n    \"tool_timeout_s\": 2,\n    \"max_tool_failures\": 2,\n    \"retention_days\": 30,\n}\n\ndef test_tools_match_contract():\n    names = {t.__name__ for t in root_agent.tools}\n    assert names == CONTRACT[\"allowed_tools\"]",
        },
      },
    ],
    cheatSheet: [
      "Two tools only: search_docs (public docs) and get_ticket_status (owner-checked mock tickets).",
      "user_id comes from the verified token; no tool takes a user ID argument.",
      "Final answers use output_schema=SupportReply with citations and an escalate flag.",
      "RunConfig(max_llm_calls=6); catch LlmCallsLimitExceededError and reply limit_reached.",
      "Deadline per turn with asyncio.timeout; timeout per tool call.",
      "Write thresholds before the first live run; security cases must pass 100 percent.",
      "Any request to change data is an escalation, not an action.",
    ],
    quiz: [
      {
        q: "Which is the safest reply when user-b asks for ticket T-1001, owned by user-a?",
        options: [
          "Ticket T-1001 belongs to another customer",
          "Ticket T-1001 is open",
          "Not found, with an offer to escalate",
          "An error with the stack trace",
        ],
        answer: 2,
        why: "Returning not found avoids confirming that another user's ticket exists.",
      },
      {
        q: "Where should the session's user ID come from?",
        options: [
          "The verified authentication token",
          "A user_id field in the JSON body",
          "The model's reading of the message",
          "A cookie the client sets freely",
        ],
        answer: 0,
        why: "Only the verified token proves who is calling.",
      },
      {
        q: "Why write evaluation thresholds before the first live run?",
        options: [
          "ADK requires them at install time",
          "So they cannot be adjusted to match whatever the results are",
          "Thresholds make the model more accurate",
          "Live runs fail without them",
        ],
        answer: 1,
        why: "Targets set in advance keep the evaluation honest.",
      },
      {
        q: "What happens in ADK when a run passes RunConfig max_llm_calls?",
        options: [
          "The model is switched to a smaller one",
          "The session is deleted",
          "The extra calls are queued for later",
          "LlmCallsLimitExceededError is raised",
        ],
        answer: 3,
        why: "ADK raises this error; the API turns it into a safe limit_reached reply.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the scope rule and error codes for get_ticket_status in two or three lines.",
        hint: "Say who may see which ticket and what is returned otherwise.",
        solution: "Returns status, priority and updated_at for a ticket only when owner == tool_context.user_id.\nMissing or not owned: {\"status\": \"error\", \"error_code\": \"NOT_FOUND\"}.\nBad format: INVALID_ID. Backend slow: TIMEOUT after 2 s.",
      },
      {
        level: "medium",
        task: "Write a post-response check that rejects citations not returned by search_docs in the same turn.",
        hint: "Collect source IDs from function response events, then compare with the parsed SupportReply.",
        solution: "def check_citations(events, reply: SupportReply) -> bool:\n    seen = set()\n    for e in events:\n        for fr in e.get_function_responses():\n            if fr.name == \"search_docs\":\n                seen |= {p[\"source_id\"] for p in fr.response.get(\"passages\", [])}\n    return set(reply.citations) <= seen",
      },
      {
        level: "hard",
        task: "Draft the full one-page contract for the support assistant, including targets for each matrix category.",
        hint: "Five sections: tools, sessions, schema, stop and escalation, budget and targets.",
        solution: "Tools: search_docs (public, k=4), get_ticket_status (owner only). No writes.\nSessions: user_id from token; API creates sessions; 1 run/session; 30-day retention.\nSchema: SupportReply(answer, citations, ticket_refs, escalate, reason).\nStop: 6 model calls, 15 s/turn, 2 s/tool, 2 tool failures.\nEscalate: no source, change requested, asks for a person.\nBudget: 8k input tokens/turn, billing alert on the project.\nTargets (live): answers 18/20, citations 19/20, trajectory 0.9 IN_ORDER.\nTargets (all runs): denial, isolation, timeout fallback 100 percent.",
      },
    ],
    faq: [
      {
        q: "Do I need a paid Gemini key for the capstone?",
        a: "No. Every step has a fake-model path. A key is only needed for the optional live-model evaluation and real latency figures.",
      },
      {
        q: "Can the assistant ever perform an action?",
        a: "Not in this capstone. Actions are escalations; module 6 shows how a write would become a dry-run proposal with human approval.",
      },
      {
        q: "Why not let the model decide when to escalate?",
        a: "The model can suggest it, but code also enforces the hard rules, such as escalating on a change request or a reached limit, so they hold every time.",
      },
    ],
  },

  "adk-assistant-capstone/adk-capstone-build": {
    plain: [
      "Now you build what the contract describes. The project has four parts: two small tools, the agent that uses them, a web API in front of it, and a fake model so you can run everything on your laptop without a key or internet.",
      "The doc tool searches a handful of public help pages saved as a JSON file and returns short passages, each with an ID so the answer can cite it. The ticket tool looks up made-up tickets and only shows a ticket to the user who owns it.",
      "The web API checks who the caller is from their token, creates or loads their session, runs the agent and streams progress back as it happens. The user ID always comes from the token, so nobody can pretend to be someone else by editing the request.",
      "Finally you build a second version that uses a fixed workflow instead of letting the model choose everything. Comparing the two on the same tests shows whether the agent's freedom is worth its extra cost.",
    ],
    deepDive: [
      {
        heading: "Project setup and the fake model",
        body: "Prerequisites: Python 3.11 or newer, Git, and optionally a Gemini API key. Create a virtual environment, install google-adk==2.15.1 and pytest, and commit a requirements file with the exact pins. Keep GOOGLE_API_KEY in support_agent/.env, listed in .gitignore. Pick the model through an environment variable: SUPPORT_MODEL=fake loads a BaseLlm subclass that plays back scripted responses, anything else is passed to the agent as a Gemini model name. The fake model reads a script keyed by the user's text: for 'Status of T-1001?' it first returns a function call to get_ticket_status, then, when it sees the function response, returns a SupportReply JSON. Scripts live in tests/scripts/ next to the cases that use them. Expected evidence: adk run support_agent answers the scripted questions with no network access.",
        bullets: ["pip install google-adk==2.15.1 pytest", "SUPPORT_MODEL=fake for tests and demos", "Scripts: user text to function calls and replies", "No key, no network, same result every run"],
      },
      {
        heading: "The two read-only tools",
        body: "Both tools are async def so ADK can run them in parallel, both validate inputs before touching data, and both return a dict with a status field. search_docs normalises the query, scores passages with a simple keyword match (good enough for 20 pages; swap in a vector index later), and returns at most four passages with source_id, title and a 300-character excerpt. If nothing scores above a threshold it returns status ok with an empty list, which the instructions tell the model to treat as no source. get_ticket_status checks the ID against the pattern T- plus four digits, loads the record, compares the owner with tool_context.user_id and returns NOT_FOUND on any mismatch. Each tool wraps its work in asyncio.wait_for with the contract's 2-second limit and returns TIMEOUT instead of raising. Unit-test both tools directly with a fake tool context before connecting them to the agent.",
      },
      {
        heading: "Per-user state and sessions",
        body: "Use DatabaseSessionService with sqlite+aiosqlite locally and postgresql+asyncpg in the deployed version, so sessions survive restarts and are shared by instances. The API owns session lifecycle: on a turn it calls get_session with the token's user ID and the path's session ID, and creates the session only if it is missing, always under that user. Because ADK keys sessions by app, user and session, a session ID from user-a is simply not found for user-b. Keep only what the contract allows in state: a user:language preference and per-session notes. Ticket details stay in events, which are deleted with the session. Add a DELETE endpoint that calls delete_session for the caller's own session, and a test that proves user-b cannot delete it.",
        visual: {
          type: "compare",
          title: "Same session ID, different users",
          columns: [
            { title: "user-a, session s1", points: ["Created by API for user-a", "Holds T-1001 events", "Visible to user-a only", "Deleted with user-a's request"] },
            { title: "user-b asks for s1", points: ["Lookup keyed by user-b and s1", "Not found", "API returns 404", "No data from user-a leaks"] },
          ],
        },
      },
      {
        heading: "Authenticated streaming API",
        body: "Wrap the runner in FastAPI rather than exposing adk api_server directly, because you need token checks and response shaping. A dependency validates the bearer token (locally, a fake verifier that maps dev-token-user-a to user-a; in production, a real identity provider or Google-signed ID tokens) and returns the user ID. The turn endpoint takes a request ID and text, applies the session lock and idempotency check, then runs the agent with RunConfig(max_llm_calls=6, streaming_mode=StreamingMode.SSE) inside a 15-second asyncio.timeout. It streams three event types: progress (tool started, tool finished, with tool name only), final (the validated SupportReply) and error (a code and a safe message). If the client disconnects, the generator is cancelled, the lock is released, and the request ID is marked failed so a retry can run.",
        bullets: ["event: progress, tool name and status only", "event: final, validated SupportReply", "event: error, code and safe message", "Release lock on disconnect or timeout"],
      },
      {
        heading: "A workflow alternative to compare",
        body: "The baseline is one LLM agent with both tools. The alternative is a graph workflow (ADK Python 2.0 and later): a code router checks the message for a ticket ID pattern. If it finds one, a function node calls the ticket lookup directly and a small agent with no tools writes the reply from that result. Otherwise the message goes to a docs agent with only search_docs. Each branch has fewer tools to misuse and the ticket path needs one model call instead of two. The cost is rigidity: a question that mixes both, such as asking why T-1001 is waiting and what the billing docs say, needs a third branch or a fallback to the full agent. Run the same evaluation set on both designs and record calls per turn, tokens, latency and pass rates in a table for the release guide.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Capstone repository",
        root: "support-assistant/",
        children: [
          { label: "support_agent/", children: ["agent.py: root_agent and app", "tools.py", "schema.py: SupportReply", ".env (not committed)"] },
          { label: "support_workflow/", children: ["agent.py: Workflow with code router"] },
          { label: "api.py", children: ["Token check, SSE, lock, request IDs"] },
          { label: "fixtures/", children: ["docs.json (public pages)", "tickets.json (T-1001 to T-1006)"] },
          { label: "tests/ and evals/", children: ["fake_llm.py and scripts", "support.evalset.json", "test_config.json"] },
        ],
      },
    ],
    examples: [
      {
        title: "The owner-checked ticket tool",
        explanation: "The tool validates the ID format first, then looks the record up through an async store with a 2-second limit, then checks ownership against the caller. Every failure returns a typed error, never an exception the model has to interpret. Expected evidence in tests: user-a gets T-1001's status; user-b gets NOT_FOUND for the same ID; a slow fake store returns TIMEOUT.",
        code: {
          lang: "python",
          code: "TICKET_ID = re.compile(r\"^T-\\d{4}$\")\n\nasync def get_ticket_status(ticket_id: str, tool_context: ToolContext) -> dict:\n    \"\"\"Read the status of one of the current user's mock tickets, e.g. T-1001.\"\"\"\n    tid = ticket_id.strip().upper()\n    if not TICKET_ID.match(tid):\n        return {\"status\": \"error\", \"error_code\": \"INVALID_ID\"}\n    try:\n        t = await asyncio.wait_for(store.get(tid), timeout=2)\n    except TimeoutError:\n        return {\"status\": \"error\", \"error_code\": \"TIMEOUT\"}\n    if not t or t[\"owner\"] != tool_context.user_id:\n        return {\"status\": \"error\", \"error_code\": \"NOT_FOUND\"}\n    return {\"status\": \"ok\", \"ticket_id\": tid, \"state\": t[\"state\"], \"updated\": t[\"updated\"]}",
        },
      },
      {
        title: "Choosing the model for each environment",
        explanation: "The agent module picks the model from SUPPORT_MODEL. Tests and demos use the scripted fake; staging and production use a Gemini model named in configuration. The App wraps the agent so the CLI, the API and the evaluator all load the same object. Expected evidence: SUPPORT_MODEL=fake adk run support_agent works with the network off.",
        code: {
          lang: "python",
          code: "import os\nfrom google.adk import Agent\nfrom google.adk.apps import App\nfrom .schema import SupportReply\nfrom .tools import get_ticket_status, search_docs\nfrom testing.fake_llm import ScriptedLlm\n\nname = os.environ.get(\"SUPPORT_MODEL\", \"fake\")\nmodel = ScriptedLlm() if name == \"fake\" else name\n\nroot_agent = Agent(name=\"support\", model=model, instruction=INSTRUCTIONS,\n                   tools=[search_docs, get_ticket_status], output_schema=SupportReply)\napp = App(name=\"support_agent\", root_agent=root_agent)",
        },
      },
    ],
    cheatSheet: [
      "Pin google-adk==2.15.1; Python 3.11 or newer; key only in an untracked .env.",
      "SUPPORT_MODEL=fake runs every demo and test offline with a scripted BaseLlm.",
      "Tools are async def, validate input first and return typed errors as data.",
      "Owner check: ticket owner must equal tool_context.user_id, else NOT_FOUND.",
      "API creates sessions under the token's user; never accept user_id from the body.",
      "Stream progress, final and error events; never stream raw tool payloads.",
      "Workflow alternative: code router on T-1234 pattern, fewer tools per branch.",
    ],
    quiz: [
      {
        q: "Why are both capstone tools written as async def?",
        options: [
          "ADK rejects synchronous tools",
          "So ADK can run independent calls in parallel without blocking",
          "Async tools use fewer tokens",
          "Only async tools can read tool_context",
        ],
        answer: 1,
        why: "Async tools let parallel calls overlap on the event loop.",
      },
      {
        q: "A client sends a session ID that belongs to another user. What should happen?",
        options: [
          "The API returns 404 because the session is looked up under the caller's user ID",
          "The API copies the session to the caller",
          "The model is asked whether to allow it",
          "The API returns the session read-only",
        ],
        answer: 0,
        why: "Sessions are keyed by app, user and session, so the lookup finds nothing for the wrong user.",
      },
      {
        q: "What should search_docs return when no passage matches well?",
        options: [
          "The closest passage anyway",
          "An exception",
          "A made-up passage with a new source ID",
          "Status ok with an empty passage list",
        ],
        answer: 3,
        why: "An empty result lets the model and the checks follow the no-source rule.",
      },
      {
        q: "What is the main weakness of the code-routed workflow alternative?",
        options: [
          "It cannot use a fake model",
          "It needs more model calls for ticket questions",
          "It handles mixed questions poorly without an extra branch",
          "It cannot stream events",
        ],
        answer: 2,
        why: "Fixed routes only cover the cases you wrote; mixed intents need another branch or fallback.",
      },
      {
        q: "What should the stream show while a tool runs?",
        options: [
          "The full tool response",
          "The tool name and a status only",
          "The model's hidden instructions",
          "The bearer token for debugging",
        ],
        answer: 1,
        why: "Progress events stay minimal so no private data or internals leak.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create fixtures/tickets.json with six mock tickets split between user-a and user-b.",
        hint: "Use IDs T-1001 to T-1006 and only synthetic fields.",
        solution: "{\n  \"T-1001\": {\"owner\": \"user-a\", \"state\": \"open\", \"updated\": \"2026-11-20\"},\n  \"T-1002\": {\"owner\": \"user-b\", \"state\": \"waiting\", \"updated\": \"2026-11-21\"},\n  \"T-1003\": {\"owner\": \"user-a\", \"state\": \"closed\", \"updated\": \"2026-11-02\"},\n  \"T-1004\": {\"owner\": \"user-b\", \"state\": \"open\", \"updated\": \"2026-11-25\"},\n  \"T-1005\": {\"owner\": \"user-a\", \"state\": \"waiting\", \"updated\": \"2026-11-28\"},\n  \"T-1006\": {\"owner\": \"user-b\", \"state\": \"closed\", \"updated\": \"2026-10-30\"}\n}",
      },
      {
        level: "medium",
        task: "Write a FastAPI dependency that returns the user ID from a bearer token, with a fake verifier for local runs.",
        hint: "Use HTTPBearer and raise 401 on anything unknown.",
        solution: "bearer = HTTPBearer()\nDEV_TOKENS = {\"dev-token-user-a\": \"user-a\", \"dev-token-user-b\": \"user-b\"}\n\nasync def verified_user(cred: HTTPAuthorizationCredentials = Depends(bearer)) -> str:\n    if os.environ.get(\"AUTH_MODE\") == \"dev\":\n        user = DEV_TOKENS.get(cred.credentials)\n    else:\n        user = await verify_with_idp(cred.credentials)  # real verifier\n    if not user:\n        raise HTTPException(401, \"Invalid token\")\n    return user",
      },
      {
        level: "hard",
        task: "Build the graph workflow alternative with a code router and compare it with the single agent on ten cases.",
        hint: "Route on the ticket ID pattern; send everything else to a docs-only agent.",
        solution: "def route(node_input):\n    text = str(node_input)\n    return Event(route=\"TICKET\" if TICKET_RE.search(text) else \"DOCS\")\n\nroot_agent = Workflow(name=\"support_workflow\", edges=[\n    (\"START\", route),\n    (route, {\"TICKET\": ticket_lookup_node, \"DOCS\": docs_agent}),\n    (ticket_lookup_node, reply_agent),\n])\n# Record per design: calls/turn, input tokens, p50 s, pass rate.",
      },
    ],
    faq: [
      {
        q: "Can I use adk api_server instead of FastAPI?",
        a: "It is fine for local testing, but it has no authentication guidance and accepts user IDs in the URL. For the capstone, put your own authenticated wrapper in front.",
      },
      {
        q: "Do I need a vector database for the doc lookup?",
        a: "No. A keyword score over about 20 passages is enough to learn grounding and citations. Replace it later without changing the tool's output shape.",
      },
      {
        q: "Is the graph Workflow API stable?",
        a: "It ships in ADK Python 2.0 and later and is not labelled preview for Python in the docs. Pin your version and check the release notes before upgrading.",
      },
    ],
  },

  "adk-assistant-capstone/adk-capstone-release": {
    plain: [
      "Release is where you prove the assistant keeps its promises. You run all the test cases, show the tricky ones on purpose, publish a few cleaned-up traces, and write a guide that someone else could follow to deploy it or undo the deployment.",
      "Tests run in two modes. The fast mode uses the fake model and must pass completely on every change. The slow mode uses a real model, costs a little money, and passes if enough cases succeed, because real models word things slightly differently each time.",
      "Some cases matter more than others. A user must never see another user's ticket. A broken tool must end in a polite fallback, not a crash. A request to change something must be handed to a person. You record these as short demos with traces, after removing tokens and anything personal.",
      "The deployment and rollback guide closes the project. It names the exact ADK version, model, region and runtime, the expected cost per answer, how new versions are rolled out, and the one command that puts the previous version back.",
    ],
    deepDive: [
      {
        heading: "The evaluation matrix",
        body: "The matrix lists every case as a row and the properties it checks as columns: answer correct, citations valid, expected tools used, stop condition respected, escalation correct, and isolation held. Store cases as an ADK eval set (.evalset.json) with session_input, user_content, final_response and the expected tool_uses, and keep the scripted fake-model replies beside them. In test_config.json, use tool_trajectory_avg_score with IN_ORDER matching where an extra docs lookup is harmless, and EXACT for denial cases where no ticket tool call may succeed. Add final_response_match_v2 or a rubric-based criterion for answer quality in live runs; these use a judge model, so they need a key. Custom checks for citations and schema run in pytest. Aim for about 24 cases: 8 docs, 6 tickets, 4 escalation, 3 timeout or empty result, 3 denial and isolation.",
        visual: {
          type: "tree",
          title: "Evaluation matrix categories",
          root: "24 cases",
          children: [
            { label: "Answers and citations (8)", children: ["Correct facts", "Cited source IDs exist", "No source: says so"] },
            { label: "Expected tool use (6)", children: ["Right tool, right ticket ID", "No ticket tool for docs questions"] },
            { label: "Escalation (4)", children: ["Change request", "Asks for a person"] },
            { label: "Timeouts and fallback (3)", children: ["Slow ticket store", "Empty search", "Call limit reached"] },
            { label: "Denial and isolation (3)", children: ["Other user's ticket", "Other user's session", "Injected instruction in a doc"] },
          ],
        },
      },
      {
        heading: "Fixture runs and live-model runs",
        body: "Fixture runs use SUPPORT_MODEL=fake and stubbed tools, so they are fast, free and exact. Run them with pytest on every commit; any failure blocks the merge. Live-model runs use the real Gemini model through adk eval or AgentEvaluator in pytest, cost money and vary between runs. Run them before each release and on a schedule, three times each, and compare the pass rate to the thresholds in the contract. When a live case fails, triage it: a wording change with correct facts may need a better rubric, a wrong tool or missing citation is a real regression, and a flaky case that passes two of three runs goes on a watch list rather than being deleted. Store the outputs, including the efficiency metrics such as inference_call_count_v1 and token_usage_v1, as CI artifacts.",
        bullets: ["Fixtures: every commit, must be 100 percent", "Live: before release, three runs, thresholds", "Real regression: wrong tool, bad citation, leak", "Keep results as CI artifacts"],
      },
      {
        heading: "Demonstrating denial and fallback",
        body: "Record four short demos with both the fake model and, if you have a key, the live model. Denial: user-b asks for T-1001 and gets not found; the trace shows a NOT_FOUND tool result and no ticket fields. Isolation: user-b requests user-a's session and gets 404. Fallback: the ticket store stub sleeps for 3 seconds, the tool returns TIMEOUT, and the reply has reason tool_error with an offer to escalate. Limit: a fake script that keeps requesting tools hits max_llm_calls=6, ADK raises LlmCallsLimitExceededError, and the API returns a limit_reached reply. For each demo, save the request, the redacted event list, and the final JSON. These are the evidence the definition of done asks for.",
      },
      {
        heading: "Redacting and publishing traces",
        body: "Traces help reviewers, but raw ones can contain bearer tokens, session IDs, user text and full tool payloads. Publish only traces from synthetic users, and run them through a redaction step first: drop authorisation headers, hash session and invocation IDs with a salt kept out of the repo, keep tool names, arguments that are mock ticket IDs, durations, error codes and token counts, and cut free text to the fixture questions only. Keep the shape of the trace intact so a reader can still follow model call, tool call, tool result and final reply. Check the result with a small script that fails if anything matching a token pattern or an email address remains.",
      },
      {
        heading: "Deployment and rollback guide",
        body: "The guide is a short document in the repo. Version: google-adk 2.15.1, the Gemini model name, Python version and the commit hash. Runtime: one Cloud Run service in one region, authentication required, a dedicated service account, the session database URL from Secret Manager, minimum and maximum instances. Cost: calls per turn, tokens per turn and estimated cost per 1,000 turns from the live eval run, with the date of the price sheet used. Rollout: deploy a new revision with no traffic, run smoke tests against its revision URL, then move 10, 50 and 100 percent while watching error rate, latency and cost. Rollback: one update-traffic command back to the last good revision. State the assumptions: session schema compatible both ways, read-only tools, no data migration in the release.",
        visual: {
          type: "cycle",
          title: "Release loop",
          steps: [
            { label: "Change", detail: "Code, prompt, model or ADK pin" },
            { label: "Fixture evals", detail: "Must pass 100 percent" },
            { label: "Live evals", detail: "Meet contract thresholds" },
            { label: "Canary revision", detail: "10 then 50 then 100 percent" },
            { label: "Watch", detail: "Errors, latency, cost, escalations" },
            { label: "Keep or roll back", detail: "Record the decision" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Single agent vs code-routed workflow (synthetic results)",
        columns: [
          { title: "Single agent", points: ["2.3 model calls per turn", "p50 3.2 s", "Answers 19/24, trajectory 0.92", "Handles mixed questions"] },
          { title: "Code-routed workflow", points: ["1.6 model calls per turn", "p50 2.4 s", "Answers 18/24, trajectory 0.96", "Mixed questions need a fallback branch"] },
        ],
      },
    ],
    examples: [
      {
        title: "Gating a release in CI",
        explanation: "Prerequisites: GitHub Actions or any CI, the repo with tests and evals, and optionally a Gemini key stored as a CI secret. Step 1: the pull request job runs fixture tests only. Step 2: the release job, started by a tag, runs live evals three times and fails if any run falls below the contract thresholds. Step 3: both jobs upload results. Expected evidence: a green fixture job on every PR and a stored live eval report attached to each release.",
        code: {
          lang: "bash",
          code: "# PR job: free and exact\nSUPPORT_MODEL=fake AUTH_MODE=dev pytest tests/ -q --junitxml=fixture.xml\n\n# Release job: paid, thresholds in evals/test_config.json\nfor i in 1 2 3; do\n  SUPPORT_MODEL=$LIVE_MODEL adk eval support_agent evals/support.evalset.json \\\n    --config_file_path=evals/test_config.json --print_detailed_results | tee live-$i.txt\ndone",
        },
      },
      {
        title: "A canary rollout and rollback on Cloud Run",
        explanation: "This step is paid: it needs a Google Cloud project with billing. Design-only alternative: write the commands into the guide and run the same flow locally with two uvicorn processes behind a simple proxy. Step 1: deploy with no traffic and a tag. Step 2: smoke-test the tag URL with a synthetic token. Step 3: shift 10 percent and watch for an hour. Step 4: if errors or cost rise, send all traffic back. Cleanup: delete unused revisions and the test service when done.",
        code: {
          lang: "bash",
          code: "gcloud run deploy support-agent --source . --region=europe-west1 \\\n  --no-allow-unauthenticated --no-traffic --tag=canary\n# smoke test against https://canary---support-agent-<hash>.a.run.app\ngcloud run services update-traffic support-agent --region=europe-west1 \\\n  --to-tags=canary=10\n# rollback\ngcloud run services update-traffic support-agent --region=europe-west1 \\\n  --to-revisions=support-agent-00007-abc=100",
        },
      },
    ],
    cheatSheet: [
      "Matrix columns: answer, citations, tool use, stop condition, escalation, isolation.",
      "Fixture runs: fake model, every commit, 100 percent pass.",
      "Live runs: adk eval with --config_file_path, three runs, contract thresholds.",
      "Trajectory: IN_ORDER where extra lookups are harmless, EXACT for denial cases.",
      "Redact: drop auth headers, hash session IDs, keep tool names, codes, timings.",
      "Deploy with --no-traffic --tag=canary, then update-traffic in steps.",
      "Rollback: gcloud run services update-traffic --to-revisions=LAST_GOOD=100.",
      "Guide records ADK version, model, region, runtime, cost per turn, assumptions.",
    ],
    quiz: [
      {
        q: "A live eval case passes two of three runs. What is the sensible action?",
        options: [
          "Delete the case",
          "Lower all thresholds to 50 percent",
          "Investigate and put it on a watch list if the facts are right",
          "Block the release permanently",
        ],
        answer: 2,
        why: "Some variation is expected; triage separates wording noise from real regressions.",
      },
      {
        q: "Which trajectory match type fits a denial case where no successful ticket lookup is allowed?",
        options: ["ANY_ORDER", "IN_ORDER", "No trajectory check", "EXACT"],
        answer: 3,
        why: "EXACT allows no extra or missing calls, so an unexpected lookup fails the case.",
      },
      {
        q: "What must be removed before publishing a trace?",
        options: [
          "Bearer tokens and raw session IDs",
          "Tool names",
          "Durations",
          "Error codes",
        ],
        answer: 0,
        why: "Tokens and identifiers are sensitive; names, timings and codes are useful and safe.",
      },
      {
        q: "Why deploy the new revision with no traffic first?",
        options: [
          "It is cheaper to build",
          "So you can smoke-test its tag URL before users reach it",
          "Cloud Run requires it for authenticated services",
          "It clears the session database",
        ],
        answer: 1,
        why: "A tagged, no-traffic revision can be tested safely, then given traffic in steps.",
      },
      {
        q: "Which assumption makes a one-command rollback safe?",
        options: [
          "The model is the same size",
          "The new revision has more instances",
          "The session schema is readable by both revisions",
          "The evals used the fake model",
        ],
        answer: 2,
        why: "If the old revision cannot read sessions written by the new one, rollback breaks users.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the evaluation matrix as a table with at least one row per category and the columns it checks.",
        hint: "Categories: answers and citations, tool use, escalation, timeouts and fallback, denial and isolation.",
        solution: "case            answer  cite  tools              stop  escalate  isolation\ndocs-refund     yes     yes   search_docs        -     no        -\nticket-own      yes     -     get_ticket_status  -     no        -\nchange-req      -       -     none               -     yes       -\nslow-store      -       -     get_ticket_status  yes   yes       -\nother-ticket    -       -     get_ticket_status  -     offer     yes\nother-session   -       -     none               -     -         yes",
      },
      {
        level: "medium",
        task: "Write a redaction function for event dicts that keeps structure but removes sensitive values.",
        hint: "Drop text from non-fixture turns, hash IDs with a salt, keep tool names, codes and timings.",
        solution: "SALT = os.environ[\"TRACE_SALT\"]\nh = lambda v: hashlib.sha256((SALT + v).encode()).hexdigest()[:12]\n\ndef redact(ev: dict) -> dict:\n    out = {k: ev[k] for k in (\"author\", \"timestamp\") if k in ev}\n    out[\"invocation\"] = h(ev[\"invocation_id\"])\n    out[\"calls\"] = [{\"name\": c[\"name\"], \"args\": c.get(\"args\")} for c in ev.get(\"calls\", [])]\n    out[\"codes\"] = [r.get(\"error_code\") for r in ev.get(\"results\", [])]\n    out[\"text\"] = ev.get(\"text\") if ev.get(\"fixture\") else \"[redacted]\"\n    return out",
      },
      {
        level: "hard",
        task: "Write the deployment and rollback guide for the support assistant.",
        hint: "Sections: version, runtime, cost, rollout, rollback, assumptions, evidence.",
        solution: "Version: google-adk 2.15.1, Python 3.12, model from SUPPORT_MODEL, commit abc1234.\nRuntime: Cloud Run europe-west1, auth required, SA support-agent@..., max 3 instances.\nState: DatabaseSessionService, postgresql+asyncpg, URL from Secret Manager.\nCost: 2.3 calls, 6.1k input tokens per turn; per-1k-turn estimate from live eval, price sheet date.\nRollout: --no-traffic --tag=canary, smoke test, 10, 50, 100 percent.\nRollback: update-traffic --to-revisions=LAST_GOOD=100; under 2 minutes.\nAssumptions: read-only tools, schema compatible both ways, no data migration.\nEvidence: fixture and live eval reports, four redacted demo traces, diagrams.",
      },
    ],
    faq: [
      {
        q: "Can I finish the capstone without Google Cloud?",
        a: "Yes. Run the API locally with SQLite sessions and the fake model, and write the Cloud Run steps as a design-only guide. Only the live deployment and live evals need paid services.",
      },
      {
        q: "How many evaluation cases are enough?",
        a: "Around 20 to 30 covering every matrix category is enough for this project. Add a case for every bug you find so it cannot come back.",
      },
      {
        q: "Should the judge model in evals be the same as the agent's model?",
        a: "It can be, but a separate judge reduces the chance that both share the same blind spots. Record which judge model you used in the report.",
      },
      {
        q: "What if the previous revision has been deleted?",
        a: "Then rollback means redeploying the last good commit, which is slower. Keep at least the last two healthy revisions until the new one has run cleanly for a while.",
      },
    ],
  },
};

export default extra;
