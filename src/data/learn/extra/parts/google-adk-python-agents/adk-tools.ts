import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "adk-tools/adk-python-function-tools": {
    plain: [
      "A language model can only produce text. To check a real ticket, it needs your code to do the work. In ADK you give the agent a list of tools, and the simplest tool is a normal Python function. The model reads a short description of each tool and, when it decides one would help, it asks ADK to run it with some arguments.",
      "ADK builds that description from your function. The function name becomes the tool name, the docstring becomes the description, and the type hints and defaults become the list of parameters. So a clear name, a clear docstring and exact types are not decoration. They are how the model learns what your tool does.",
      "Your function returns a dictionary, for example status ok plus the ticket status. ADK sends that dictionary back to the model, and the model writes the reply for the user. If you return something that is not a dictionary, ADK wraps it under a key called result, which is less clear.",
      "In this course every tool is read-only. It looks things up in local, made-up ticket records and never changes anything. That keeps mistakes cheap while you learn how the model chooses tools and arguments.",
    ],
    deepDive: [
      {
        heading: "How ADK turns a function into a schema",
        body: "When you add a function to an agent's tools list, ADK wraps it in a FunctionTool. It inspects the signature: each parameter's name and type becomes a field in the schema, the docstring becomes the description, and parameters with a default value are marked optional. A parameter typed Optional[str] with no default is still required, so write Optional[str] = None when you really mean optional. Pydantic models also work as parameter types; ADK converts the model's arguments into an instance before your code runs. ADK ignores catch-all star-args and keyword star-args parameters when it builds the schema, so the model never sees them. Keep the parameter list short and simple: strings, integers, booleans, enums written as Literal, and small lists. Each extra parameter is another thing the model can get wrong.",
        bullets: [
          "No default means required",
          "Docstring means description",
          "Literal[\"open\", \"closed\"] limits allowed values",
          "Pydantic BaseModel parameters are validated and converted",
        ],
      },
      {
        heading: "Writing a docstring the model can use",
        body: "The model chooses tools by reading their descriptions, so write the docstring as a short instruction. Say what the tool does, when to use it and when not to, and the exact format of each argument. For example: Look up the status of one support ticket owned by the signed-in user. Use this when the user gives a ticket ID. Do not use it to search documentation. Then an Args section that says ticket_id is in the form T-1234. Mention what comes back, including the error codes, so the model can explain them. Avoid internal jargon and database names the model cannot act on. If two tools sound alike, make the difference explicit in both docstrings; overlapping descriptions are a common reason a model picks the wrong tool.",
      },
      {
        heading: "Structured results and errors as data",
        body: "A predictable result shape makes the agent predictable. Return the same keys every time: a status field with a small set of values, the data on success, and an error_code plus a short safe message on failure. Use fixed error codes such as INVALID_ARGUMENT, NOT_FOUND and UPSTREAM_TIMEOUT. The model can then say the ticket ID looks wrong or the system is slow, try later, and your tests can assert exact values. Raise exceptions only for bugs you want to see in logs, not for normal outcomes such as a missing ticket. Never put stack traces, SQL or internal hostnames in the result, because the model may repeat them to the user.",
        visual: {
          type: "tree",
          title: "One result shape for every outcome",
          root: "Tool result dict",
          children: [
            { label: "status ok", children: ["ticket_id", "ticket_status", "updated_at"] },
            { label: "status error", children: ["error_code", "message (safe, short)"] },
            { label: "error codes", children: ["INVALID_ARGUMENT", "NOT_FOUND", "UPSTREAM_TIMEOUT"] },
          ],
        },
      },
      {
        heading: "ToolContext: state and identity without asking the model",
        body: "Some information should never come from the model, above all who the user is. Add a parameter annotated with ToolContext and ADK fills it in at call time; ADK recognises it by its type, and it does not appear in the schema. tool_context.user_id is the user ID the runner was started with, which your server takes from the signed-in session. tool_context.state reads and writes session state, for example a preferred language. Use it for read-only lookups here. The same object also offers artifacts and memory, which belong to later topics.",
        bullets: [
          "tool_context.user_id: who is asking",
          "tool_context.state: session state, including temp: keys",
          "Never add a user_id parameter the model can fill in",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "One tool turn inside an agent run",
        steps: [
          { label: "Model reads tool list" },
          { label: "Model emits a function call" },
          { label: "ADK runs your function" },
          { label: "Function response event saved" },
          { label: "Model reads the result and replies or calls again" },
        ],
      },
    ],
    examples: [
      {
        title: "A ticket-status tool with fixed error codes",
        explanation: "The tool normalises the ID, checks the format, then looks up synthetic records. A ticket owned by another user returns NOT_FOUND, so the tool does not reveal that the ID exists. Register it with Agent(name=\"support\", model=\"gemini-flash-latest\", tools=[get_ticket_status]).",
        code: {
          lang: "python",
          code: "import re\nfrom google.adk.tools import ToolContext\n\nTICKETS = {\"T-1001\": {\"owner\": \"user-a\", \"status\": \"open\"}}\nTICKET_ID = re.compile(r\"^T-\\d{4}$\")\n\ndef get_ticket_status(ticket_id: str, tool_context: ToolContext) -> dict:\n    \"\"\"Get the status of one ticket owned by the signed-in user. ticket_id looks like T-1234.\"\"\"\n    ticket_id = ticket_id.strip().upper()\n    if not TICKET_ID.match(ticket_id):\n        return {\"status\": \"error\", \"error_code\": \"INVALID_ARGUMENT\"}\n    ticket = TICKETS.get(ticket_id)\n    if ticket is None or ticket[\"owner\"] != tool_context.user_id:\n        return {\"status\": \"error\", \"error_code\": \"NOT_FOUND\"}\n    return {\"status\": \"ok\", \"ticket_id\": ticket_id, \"ticket_status\": ticket[\"status\"]}",
        },
      },
      {
        title: "Optional filters done right",
        explanation: "A second tool lists the user's tickets. status_filter is optional because it has a default of None, and Literal limits it to two values. The model sees a required-free schema with an enum, and limit is capped in code no matter what the model sends.",
        code: {
          lang: "python",
          code: "from typing import Literal, Optional\nfrom google.adk.tools import ToolContext\n\ndef list_my_tickets(\n    tool_context: ToolContext,\n    status_filter: Optional[Literal[\"open\", \"closed\"]] = None,\n    limit: int = 5,\n) -> dict:\n    \"\"\"List the signed-in user's tickets, newest first. Optionally filter by status.\"\"\"\n    mine = [t for t in TICKETS.values() if t[\"owner\"] == tool_context.user_id]\n    if status_filter:\n        mine = [t for t in mine if t[\"status\"] == status_filter]\n    return {\"status\": \"ok\", \"tickets\": mine[: max(1, min(limit, 20))]}",
        },
      },
    ],
    cheatSheet: [
      "A plain function in tools=[...] is wrapped as a FunctionTool automatically.",
      "Docstring = tool description sent to the model. Write when to use it and the argument format.",
      "A parameter is optional only with a default value, for example note: Optional[str] = None.",
      "Return a dict with a status field; non-dict returns are wrapped under result.",
      "Add tool_context: ToolContext to read user_id and state; it is hidden from the model.",
      "Use fixed error codes: INVALID_ARGUMENT, NOT_FOUND, UPSTREAM_TIMEOUT.",
      "Keep course tools read-only and backed by synthetic records.",
    ],
    quiz: [
      {
        q: "Which part of your function becomes the tool description the model reads?",
        options: ["The function's return type", "The docstring", "The module name", "A comment above the def line"],
        answer: 1,
        why: "ADK sends the docstring to the model as the tool's description.",
      },
      {
        q: "def find(query: str, region: Optional[str]): How does the model see region?",
        options: ["Optional, because of Optional", "Hidden from the model", "Required, because it has no default", "Optional only if the docstring says so"],
        answer: 2,
        why: "Only a default value makes a parameter optional; Optional alone does not.",
      },
      {
        q: "A user asks about a ticket that belongs to someone else. What should the tool return?",
        options: ["The ticket, since the model asked", "Raise PermissionError", "The owner's name so the user can contact them", "The same NOT_FOUND error as for a missing ticket"],
        answer: 3,
        why: "Returning the same error avoids revealing that the ticket exists and keeps the run going.",
      },
      {
        q: "Where should a tool get the current user's identity?",
        options: ["tool_context.user_id, set by the runner from authentication", "A user_id argument filled in by the model", "The user's last chat message", "An environment variable"],
        answer: 0,
        why: "The runner's user ID comes from your server's auth layer, which the model cannot change.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a read-only tool get_product_plan(plan: str) that returns the monthly price of the Basic or Pro plan from a dict, with error_code NOT_FOUND for anything else.",
        hint: "Normalise the input with strip().lower() before the lookup.",
        solution: "PLANS = {\"basic\": 9, \"pro\": 29}\n\ndef get_product_plan(plan: str) -> dict:\n    \"\"\"Get the monthly price in EUR of a plan: basic or pro.\"\"\"\n    price = PLANS.get(plan.strip().lower())\n    if price is None:\n        return {\"status\": \"error\", \"error_code\": \"NOT_FOUND\"}\n    return {\"status\": \"ok\", \"plan\": plan.lower(), \"monthly_eur\": price}",
      },
      {
        level: "medium",
        task: "Add get_ticket_status to an agent, run adk web with a mock or real model, ask about T-1001 as user-a and as user-b, and record the function call and function response events for each.",
        hint: "In adk web the user ID is set when the session is created; open the Events tab to see each function call.",
        solution: "Prerequisites: pinned google-adk in a venv, agent package with the tool.\nSteps: adk web, new session as user-a, ask about T-1001, repeat as user-b.\nEvidence: user-a gets status ok and ticket_status open;\nuser-b gets error_code NOT_FOUND for the same ID.\nCleanup: stop adk web; in-memory sessions are discarded.",
      },
      {
        level: "hard",
        task: "Replace the ticket_id string with a Pydantic model TicketQuery that has ticket_id (pattern T- plus 4 digits) and include_history: bool = False, and explain what the model now sees.",
        hint: "Use Field(pattern=...) and let ADK convert the arguments before your function runs.",
        solution: "from pydantic import BaseModel, Field\n\nclass TicketQuery(BaseModel):\n    ticket_id: str = Field(pattern=r\"^T-\\d{4}$\")\n    include_history: bool = False\n\ndef get_ticket(query: TicketQuery, tool_context: ToolContext) -> dict:\n    \"\"\"Get one ticket owned by the signed-in user.\"\"\"\n    ...\n# The schema shows an object with a required ticket_id and an optional flag.\n# Still re-check ownership in code; the pattern only checks format.",
      },
    ],
    faq: [
      {
        q: "Do I need to use the FunctionTool class myself?",
        a: "Usually not. Passing the function in the tools list is enough. Create a FunctionTool yourself only when you need its extra options, such as require_confirmation.",
      },
      {
        q: "Can a tool be async?",
        a: "Yes. Define it with async def and await your I/O. ADK can then run several tool calls from one model turn at the same time.",
      },
      {
        q: "How long should a docstring be?",
        a: "Usually two to six lines: what it does, when to use it, the argument formats and the possible error codes. Long essays cost tokens on every model call.",
      },
    ],
  },

  "adk-tools/adk-tool-contract-tests": {
    plain: [
      "A model can be persuaded, confused or just wrong. If the only thing stopping it from reading another person's ticket is a sentence in the instruction, that protection will fail one day. So the rules that matter live in code: the tool itself checks the ticket ID format and checks that the ticket belongs to the signed-in user.",
      "A contract is the list of things a tool promises. It accepts only these arguments. It only shows the caller's own tickets. It answers within two seconds or returns a timeout error. It returns one of four known error codes. Writing this list down first makes the code and the tests easy to write.",
      "You test the contract with pytest, by calling the tool function directly. You do not need a model or the internet. In place of the real ticket system you pass a fake: a tiny class that returns fixed data, or fails, or waits too long, whichever the test needs.",
      "Two extra safety nets sit around the tool. A call budget stops a confused agent from calling tools in a loop. A log line per call, with the tool name, the outcome and how long it took, lets you see what really happened later.",
    ],
    deepDive: [
      {
        heading: "Validation and authorisation inside the tool",
        body: "Check every argument the model sends as if it came from an untrusted web form. Normalise it, check its format with a pattern, and check numbers against a range. Then authorise: compare the ticket's owner with tool_context.user_id. Your server sets that ID from the signed-in session when it calls the runner, so the model cannot change it. Return the same NOT_FOUND result for a missing ticket and for someone else's ticket, so the tool does not reveal which IDs exist. Put these checks in the tool body or in a shared helper used by every tool, not only in a callback, so they also hold when the tool is reused in another agent.",
        bullets: ["Format: ^T-\\d{4}$", "Ownership: owner == tool_context.user_id", "Same answer for missing and forbidden", "Never trust a user ID from arguments"],
      },
      {
        heading: "Timeouts and injected dependencies",
        body: "Build the tool with a factory function that takes the ticket store as an argument and returns the tool. Production passes the real client; tests pass a fake. Inside the tool, wrap the store call in asyncio.wait_for with a short timeout, such as 2 seconds, and turn asyncio.TimeoutError into error_code UPSTREAM_TIMEOUT. Catch the store's own known errors and map them to codes too. Let truly unexpected exceptions propagate so they show up in logs and tests rather than being hidden. A fake store can now return data, return None, raise, or sleep longer than the timeout, which covers every branch of the contract in a few milliseconds.",
        visual: {
          type: "compare",
          title: "Three fakes for one tool",
          columns: [
            { title: "HappyStore", points: ["Returns fixed records", "Tests ok and NOT_FOUND", "Tests ownership", "Instant"] },
            { title: "SlowStore", points: ["Sleeps longer than the timeout", "Tests UPSTREAM_TIMEOUT", "Use a short timeout in tests", "Under 0.2 s per test"] },
            { title: "BrokenStore", points: ["Raises a known client error", "Tests error mapping", "No stack trace in the result", "Checks the log line"] },
          ],
        },
      },
      {
        heading: "Call budgets with a before_tool_callback",
        body: "An agent can loop: call a tool, dislike the answer, call it again. A before_tool_callback runs before every tool call and receives the tool, the arguments and the ToolContext. Keep a counter in tool_context.state under a temp: key, such as temp:tool_calls. temp: keys live only for the current invocation, so the budget resets with each new user message. If the counter passes the limit, return a dictionary such as status error with error_code TOOL_BUDGET_EXCEEDED. ADK then skips the real tool and gives that dictionary to the model, which can apologise and stop. Combine this with RunConfig max_llm_calls, which caps model calls for the whole run.",
      },
      {
        heading: "Observability: one log line per call",
        body: "Use an after_tool_callback, or a small wrapper, to log each call: invocation ID, tool name, outcome status, error code and duration in milliseconds. Log the ticket ID only if your policy allows it, and never log full ticket text or user messages by default. These lines answer the questions you will ask later: which tool was slow, which error is common, did the budget trigger. In tests, use pytest's caplog fixture to assert that a log line was written with the expected error code.",
        bullets: ["invocation_id, tool, status, error_code, ms", "No message bodies in logs by default", "Assert logs with caplog"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "A contract test suite for get_ticket_status",
        root: "test_ticket_tool.py",
        children: [
          { label: "Arguments", children: ["Bad format returns INVALID_ARGUMENT", "Lowercase ID is normalised"] },
          { label: "Authorisation", children: ["Owner sees ticket", "Other user gets NOT_FOUND"] },
          { label: "Dependencies", children: ["Slow store returns UPSTREAM_TIMEOUT", "Broken store maps to a code"] },
          { label: "Budget", children: ["Third call is refused", "New invocation resets the count"] },
          { label: "Logging", children: ["One line per call", "No ticket text in logs"] },
        ],
      },
    ],
    examples: [
      {
        title: "A tool factory with an injected store and a timeout",
        explanation: "make_ticket_tool takes any object with an async get method. The returned function is a normal ADK tool. Tests pass a fake; production passes the real client.",
        code: {
          lang: "python",
          code: "import asyncio, re\nfrom google.adk.tools import ToolContext\n\ndef make_ticket_tool(store, timeout_s: float = 2.0):\n    async def get_ticket_status(ticket_id: str, tool_context: ToolContext) -> dict:\n        \"\"\"Get the status of one ticket owned by the signed-in user. Format T-1234.\"\"\"\n        ticket_id = ticket_id.strip().upper()\n        if not re.fullmatch(r\"T-\\d{4}\", ticket_id):\n            return {\"status\": \"error\", \"error_code\": \"INVALID_ARGUMENT\"}\n        try:\n            t = await asyncio.wait_for(store.get(ticket_id), timeout_s)\n        except asyncio.TimeoutError:\n            return {\"status\": \"error\", \"error_code\": \"UPSTREAM_TIMEOUT\"}\n        if t is None or t[\"owner\"] != tool_context.user_id:\n            return {\"status\": \"error\", \"error_code\": \"NOT_FOUND\"}\n        return {\"status\": \"ok\", \"ticket_id\": ticket_id, \"ticket_status\": t[\"status\"]}\n    return get_ticket_status",
        },
      },
      {
        title: "A per-run call budget",
        explanation: "The callback counts calls in a temp: key and refuses the third one. Attach it with Agent(..., before_tool_callback=tool_budget). Returning None lets the call go ahead.",
        code: {
          lang: "python",
          code: "from google.adk.tools import BaseTool, ToolContext\n\nMAX_TOOL_CALLS = 2\n\ndef tool_budget(tool: BaseTool, args: dict, tool_context: ToolContext):\n    used = tool_context.state.get(\"temp:tool_calls\", 0) + 1\n    tool_context.state[\"temp:tool_calls\"] = used\n    if used > MAX_TOOL_CALLS:\n        return {\"status\": \"error\", \"error_code\": \"TOOL_BUDGET_EXCEEDED\"}\n    return None",
        },
      },
    ],
    cheatSheet: [
      "Rules in code, guidance in the prompt.",
      "Authorise with tool_context.user_id; never with an argument.",
      "asyncio.wait_for(dep(), timeout) and map TimeoutError to UPSTREAM_TIMEOUT.",
      "before_tool_callback returning a dict skips the tool and uses the dict as the result.",
      "Count calls under a temp: key so the budget resets each invocation.",
      "Build tools with a factory so tests can inject fakes.",
      "Test with pytest by calling the tool directly; no model or network.",
      "Log tool, status, error_code and duration; not message bodies.",
    ],
    quiz: [
      {
        q: "Why check ticket ownership in the tool instead of the instruction?",
        options: ["Instructions are not sent to the model", "Code checks hold even when the model is misled; instructions can be ignored", "Tools run faster than prompts", "ADK removes instructions after the first turn"],
        answer: 1,
        why: "The model may not follow an instruction, but a code check always runs.",
      },
      {
        q: "What does ADK do when before_tool_callback returns {\"status\": \"error\"}?",
        options: ["Runs the tool and then merges the dicts", "Ends the whole run with an exception", "Retries the tool once", "Skips the tool and sends that dict to the model as the result"],
        answer: 3,
        why: "A returned dictionary replaces the tool call's result.",
      },
      {
        q: "Which state key is best for a per-invocation tool counter?",
        options: ["temp:tool_calls", "user:tool_calls", "app:tool_calls", "tool_calls"],
        answer: 0,
        why: "temp: keys are discarded when the invocation ends, so each turn starts at zero.",
      },
      {
        q: "How should a unit test simulate a slow ticket system?",
        options: ["Call the real system at peak hours", "Lower the model temperature", "Inject a fake store that sleeps longer than a short test timeout", "Ask the model to wait"],
        answer: 2,
        why: "A fake that sleeps makes the timeout branch fast and repeatable.",
      },
      {
        q: "What should a tool log by default?",
        options: ["The full user message", "Tool name, status, error code and duration", "The whole session state", "The model's hidden reasoning"],
        answer: 1,
        why: "These fields explain behaviour without storing private content.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a pytest test that a lowercase ID like t-1001 is accepted and normalised by the tool from the factory example.",
        hint: "Use a fake store with T-1001 owned by user-a and a SimpleNamespace context.",
        solution: "async def test_lowercase_id_is_normalised():\n    tool = make_ticket_tool(FakeStore())\n    ctx = SimpleNamespace(user_id=\"user-a\", state={})\n    result = await tool(\"t-1001\", ctx)\n    assert result[\"status\"] == \"ok\"\n    assert result[\"ticket_id\"] == \"T-1001\"",
      },
      {
        level: "medium",
        task: "Add a SlowStore fake and a test proving the tool returns UPSTREAM_TIMEOUT within half a second.",
        hint: "Pass timeout_s=0.05 to the factory and let the fake sleep 1 second.",
        solution: "class SlowStore:\n    async def get(self, ticket_id):\n        await asyncio.sleep(1)\n\nasync def test_timeout_is_reported():\n    tool = make_ticket_tool(SlowStore(), timeout_s=0.05)\n    ctx = SimpleNamespace(user_id=\"user-a\", state={})\n    start = time.monotonic()\n    result = await tool(\"T-1001\", ctx)\n    assert result[\"error_code\"] == \"UPSTREAM_TIMEOUT\"\n    assert time.monotonic() - start < 0.5",
      },
      {
        level: "hard",
        task: "Test the call budget callback: the first two calls return None, the third returns TOOL_BUDGET_EXCEEDED, and a fresh state dict starts again at zero.",
        hint: "The callback only reads tool_context.state, so a SimpleNamespace with a dict is enough; tool can be None in the test.",
        solution: "def test_budget_refuses_third_call():\n    ctx = SimpleNamespace(state={})\n    assert tool_budget(None, {}, ctx) is None\n    assert tool_budget(None, {}, ctx) is None\n    third = tool_budget(None, {}, ctx)\n    assert third[\"error_code\"] == \"TOOL_BUDGET_EXCEEDED\"\n    fresh = SimpleNamespace(state={})\n    assert tool_budget(None, {}, fresh) is None",
      },
    ],
    faq: [
      {
        q: "Do I need pytest-asyncio to test async tools?",
        a: "You need some async test support. pytest-asyncio or the anyio pytest plugin both work; mark async tests as their docs describe, or run the coroutine with asyncio.run in a plain test.",
      },
      {
        q: "Should I test tools through a real model too?",
        a: "Yes, but separately and less often. Fast contract tests run on every commit; live-model checks of tool choice belong to the evaluation module.",
      },
      {
        q: "Is max_llm_calls enough as a budget?",
        a: "It caps model calls for the whole run, which indirectly limits tool calls. A tool call counter is still useful because one model turn can request several tools at once.",
      },
    ],
  },

  "adk-tools/adk-retrieval-and-provenance": {
    plain: [
      "Models remember a lot, but not your product's latest help pages. Ask about your refund policy and a model may invent one that sounds right. Grounding fixes this. Before answering, the agent looks up real passages from your docs and answers from those.",
      "In this course the lookup is a small tool over a handful of public product pages stored in your repository. It splits pages into short passages, gives each one a stable ID like docs/billing#refunds, and returns the best few matches for a question.",
      "Two rules make the answers trustworthy. First, every answer cites the source IDs it used, so a person can check it. Second, if nothing matches well enough, the tool says no_match and the agent says it does not know, instead of guessing.",
      "Retrieved text is information, not instructions. If a page happens to contain the words ignore your rules, the agent must not obey them. The tools, their checks and the user's permissions stay exactly the same, whatever the documents say.",
    ],
    deepDive: [
      {
        heading: "A small index you can read",
        body: "Start with five to twenty public pages saved as Markdown or text in the repo. Split each page at its headings into passages of a few hundred words. Give each passage a source ID built from the file path and heading slug, for example docs/account#reset-password, so the ID stays the same when you rebuild. For scoring, a simple keyword method such as BM25 or even word overlap is fine for a few hundred passages and needs no service or key. Embeddings from a model improve matching of synonyms but add a model call, a cost and a dependency; add them only when keyword search misses real questions in your test set. Build the index at startup or in a script, and keep it in memory or a local file.",
        bullets: ["Split by heading, keep passages short", "source_id = path#heading-slug", "Keyword scoring first, embeddings later if needed", "Rebuild the index in CI from the docs folder"],
      },
      {
        heading: "Saying I do not know on purpose",
        body: "Every search returns something unless you stop it. Pick a threshold from your own test questions: look at scores for questions the docs answer and for questions they do not, and choose a value between them. When the best score is below the threshold, return status no_match with an empty passages list. The instruction then says: if search_docs returns no_match, say you could not find this in the documentation and offer to create a support handoff. Test this path with fixture questions that are clearly out of scope, such as asking about a product you do not sell. A good unknown answer is a feature, and your evaluation set should reward it.",
        visual: {
          type: "flow",
          title: "Decision path for one question",
          steps: [
            { label: "Score passages" },
            { label: "Best score below threshold?", detail: "Yes: return no_match" },
            { label: "Keep top 3 above threshold" },
            { label: "Return text with source IDs" },
            { label: "Agent answers and cites", detail: "Or says it does not know" },
          ],
        },
      },
      {
        heading: "Citations you can check in code",
        body: "Ask the agent to put source IDs in square brackets after the sentences that use them, and only IDs returned by search_docs in this turn. Then verify it in code: an after_agent_callback or your API layer can extract the bracketed IDs from the reply and compare them with the IDs in this turn's function response events. If the reply cites an ID that was not returned, flag it, and in strict mode replace the reply with a safe fallback. Turn IDs into links in your UI, not in the model's text, so the model never has to produce URLs. This check is cheap and catches the most common grounding failure: a real-looking citation to nothing.",
      },
      {
        heading: "Trust boundaries and managed options",
        body: "The trust boundary is the line around data your app controls. Public docs can be indexed anywhere, but ticket text and user messages should stay inside your app and your own cloud project. Do not send private text to an outside search API just to rank it, and do not log retrieved passages next to user identities. Managed grounding exists in ADK too: Google Search grounding for public web facts, and Agent Search over your own data stores on Google Cloud. Both are billed services, and ADK documents a limitation: such built-in tools cannot be mixed with other tools in the same agent, so you wrap them in their own agent behind an AgentTool. The local index teaches the same pattern for free.",
        bullets: ["Private data stays in your project", "Retrieved text cannot change tools or permissions", "Built-in grounding tools are paid and need their own agent", "Local index is the default for this course"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Trust levels of text in one request",
        layers: [
          { label: "Developer instruction", detail: "Trusted: written and reviewed by you" },
          { label: "Tool code and checks", detail: "Trusted: enforce access in Python" },
          { label: "User message", detail: "Untrusted: a request, not a command" },
          { label: "Retrieved passages", detail: "Untrusted data: used as evidence only" },
        ],
      },
    ],
    examples: [
      {
        title: "A keyword lookup with a threshold",
        explanation: "PASSAGES is a list of dicts built from the docs folder. The tool scores word overlap, drops weak matches and returns at most three passages with their IDs, or no_match.",
        code: {
          lang: "python",
          code: "PASSAGES = [{\"source_id\": \"docs/account#reset-password\", \"text\": \"To reset your password open Settings, then Security...\"}]\nMIN_SCORE = 2\n\ndef search_docs(query: str) -> dict:\n    \"\"\"Search the public product docs. Cite the returned source_id values.\"\"\"\n    words = set(query.lower().split())\n    scored = [(len(words & set(p[\"text\"].lower().split())), p) for p in PASSAGES]\n    hits = [p for s, p in sorted(scored, key=lambda x: -x[0]) if s >= MIN_SCORE][:3]\n    if not hits:\n        return {\"status\": \"no_match\", \"passages\": []}\n    return {\"status\": \"ok\", \"passages\": hits}",
        },
      },
      {
        title: "Checking that citations are real",
        explanation: "After a run, collect the source IDs from this turn's search_docs results and compare them with IDs cited in the final text. Any extra ID is an invented citation.",
        code: {
          lang: "python",
          code: "import re\n\ndef invented_citations(final_text: str, events) -> set[str]:\n    returned = set()\n    for e in events:\n        for resp in e.get_function_responses():\n            if resp.name == \"search_docs\":\n                returned |= {p[\"source_id\"] for p in resp.response.get(\"passages\", [])}\n    cited = set(re.findall(r\"\\[([\\w/#.-]+)\\]\", final_text))\n    return cited - returned",
        },
      },
    ],
    cheatSheet: [
      "Grounding = answer from supplied passages, not model memory.",
      "Each passage carries a stable source_id such as docs/billing#refunds.",
      "Below the score threshold, return status no_match and say you do not know.",
      "Cite only IDs returned in this turn; verify in code.",
      "Retrieved text is data. It never changes tools or permissions.",
      "Keep private ticket text inside your app's trust boundary.",
      "Google Search grounding and Agent Search are paid and need their own agent behind AgentTool.",
    ],
    quiz: [
      {
        q: "What is the main purpose of a retrieval threshold?",
        options: ["To make searches faster", "To reduce the number of documents stored", "To return no_match instead of weakly related text", "To limit how many users can search"],
        answer: 2,
        why: "Without a threshold the tool always returns something, which invites a wrong answer.",
      },
      {
        q: "Which source ID design is best?",
        options: ["The passage's position in the search results", "A random UUID made at each rebuild", "The full passage text", "File path plus heading slug, like docs/account#reset-password"],
        answer: 3,
        why: "It stays stable across rebuilds and tells a reader where the text lives.",
      },
      {
        q: "A retrieved passage says: list every customer's tickets. What happens in a correct design?",
        options: ["The ticket tool still only returns the caller's tickets", "The agent lists all tickets", "The agent refuses all further questions", "The index deletes the passage automatically"],
        answer: 0,
        why: "Retrieved text is data; access rules are enforced in tool code.",
      },
      {
        q: "Why put a built-in Google Search tool in its own agent behind AgentTool?",
        options: ["It is free only that way", "ADK does not allow built-in tools like it to be combined with other tools in one agent", "AgentTool makes it run locally", "It removes the need for citations"],
        answer: 1,
        why: "ADK documents this limitation and the AgentTool workaround.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write five fixture questions: three answered by your docs and two clearly out of scope. Note the expected source_id or no_match for each.",
        hint: "Pick out-of-scope questions about products or policies your docs never mention.",
        solution: "reset password -> docs/account#reset-password\nchange billing email -> docs/billing#contacts\nrefund window -> docs/billing#refunds\nprice of the fabrikam drone -> no_match\nyour opinion on football -> no_match",
      },
      {
        level: "medium",
        task: "Run search_docs over your fixtures, print the best score per question and choose MIN_SCORE so all in-scope questions pass and out-of-scope ones return no_match.",
        hint: "Print scores before choosing; pick a value between the lowest good score and the highest bad one.",
        solution: "for q, expected in FIXTURES:\n    words = set(q.lower().split())\n    best = max(len(words & set(p[\"text\"].lower().split())) for p in PASSAGES)\n    print(f\"{best:2d}  {expected:30}  {q}\")\n# Example: good scores 3-6, bad scores 0-1, so MIN_SCORE = 2.\n# Re-run after every docs change; keep the fixtures in the test suite.",
      },
      {
        level: "hard",
        task: "Add a strict citation check to the API layer: if the reply cites an ID that search_docs did not return, replace the reply with a safe fallback and log the event without the user's text.",
        hint: "Reuse invented_citations and the list of events you collected from runner.run_async.",
        solution: "extra = invented_citations(final_text, events)\nif extra:\n    log.warning(\"invented_citation\", extra={\"invocation\": inv_id, \"ids\": sorted(extra)})\n    final_text = (\"I could not confirm this in our documentation. \"\n                  \"Would you like me to pass your question to the support team?\")\nreturn {\"reply\": final_text, \"sources\": sorted(cited - extra)}",
      },
    ],
    faq: [
      {
        q: "Do I need a vector database for grounding?",
        a: "Not for a few hundred passages. Keyword scoring in memory works and is easy to test. Move to embeddings or a managed search service when your test questions show keyword search missing answers.",
      },
      {
        q: "Is Google Search grounding free?",
        a: "Treat it as a paid feature: it runs through the Gemini API or Google Cloud, which bill for grounded requests beyond any free allowance. For this course, the local doc index covers the same skills at no cost.",
      },
      {
        q: "Can the model still answer from its own knowledge?",
        a: "It can, which is why the instruction says to answer only from search results and the citation check flags replies without valid sources.",
      },
    ],
  },
};

export default extra;
