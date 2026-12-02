import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "adk-assistant-capstone/adk-capstone-contract": {
    summary:
      "Before writing agent code, write the contract: what the support assistant may do, for whom, in what shape it answers, when it stops or hands off to a person, and how you will know it works. The contract lists two read-only tools, per-user session rules, a typed response schema, escalation and stop rules, a cost and time budget, and evaluation targets. Every later build and release step is checked against this one page.",
    analogy:
      "The contract is the job description you give a new support hire: which systems they may look at, how to reply, when to call a supervisor and how their work will be reviewed.",
    visuals: [
      {
        type: "tree",
        title: "The support assistant contract",
        root: "Support assistant v1",
        children: [
          { label: "Allowed tools", children: ["search_docs: public docs, returns source IDs", "get_ticket_status: mock tickets, owner only", "No write tools"] },
          { label: "Sessions", children: ["user_id from verified token", "One active run per session", "30-day retention, delete on request"] },
          { label: "Response schema", children: ["answer", "citations (source IDs)", "ticket_refs", "escalate + reason"] },
          { label: "Stop and escalate", children: ["Max 6 model calls", "15 s deadline", "No source found", "Asks for a change or refund"] },
          { label: "Targets", children: ["Answer and citation accuracy", "Expected tool use", "Timeout and escalation cases", "Cost per turn"] },
        ],
      },
    ],
    keyPoints: [
      "Only read-only tools are allowed; anything that would change data becomes an escalation, not an action.",
      "The user ID comes from the verified token on every request, never from the message text or the model.",
      "A typed response schema with citations and an escalate flag makes answers testable in code.",
      "Stop rules are numbers: a maximum of model calls, a deadline, a tool-failure limit and an empty-result rule.",
      "Evaluation targets are written before the build so they cannot be tuned to fit the result.",
    ],
    terms: [
      { term: "Contract", meaning: "A one-page, testable statement of what the assistant may do and how it is judged." },
      { term: "Read-only tool", meaning: "A tool that can look data up but cannot create, change or delete anything." },
      { term: "Response schema", meaning: "The fixed JSON shape of every final answer, defined as a Pydantic model." },
      { term: "Escalation", meaning: "Handing the case to a human with a short summary instead of answering." },
      { term: "Stop condition", meaning: "A rule that ends the run early, such as a call limit or deadline." },
      { term: "Evaluation target", meaning: "A pass threshold, such as 18 of 20 cited answers correct." },
    ],
    example: {
      lang: "python",
      code: "from typing import Literal\nfrom pydantic import BaseModel, Field\n\nclass SupportReply(BaseModel):\n    answer: str = Field(max_length=1200)\n    citations: list[str] = Field(default_factory=list, description=\"Doc source IDs, e.g. doc-billing-03\")\n    ticket_refs: list[str] = Field(default_factory=list, description=\"Mock ticket IDs, e.g. T-1001\")\n    escalate: bool = False\n    reason: Literal[\"none\", \"no_source\", \"needs_action\", \"limit_reached\", \"tool_error\"] = \"none\"\n\n# Agent(..., output_schema=SupportReply) applies to the final response only.",
      caption: "In Python, ADK allows output_schema together with tools; the schema applies to the final reply.",
    },
    pitfalls: [
      "Leaving the contract vague (\"helps with tickets\") so no test can fail.",
      "Letting the prompt carry the access rules instead of code that checks the token's user ID.",
      "Setting targets after seeing results, which turns evaluation into a formality.",
    ],
    check: [
      {
        q: "A user asks the assistant to close ticket T-1002. What does the contract say?",
        a: "There is no write tool, so the reply sets escalate to true with reason needs_action and tells the user a person will follow up.",
      },
      {
        q: "Where does the user ID used by get_ticket_status come from?",
        a: "From the verified authentication token, passed to the runner as user_id and read in the tool via tool_context.user_id.",
      },
      {
        q: "Why put an escalate flag in the schema rather than in the answer text?",
        a: "Code and tests can check a boolean reliably; phrases in free text vary between runs.",
      },
    ],
  },

  "adk-assistant-capstone/adk-capstone-build": {
    summary:
      "The build wires the contract into code: a doc lookup that returns passages with source IDs, a read-only lookup over mock tickets filtered by the caller's user ID, per-user sessions in a durable store, and a FastAPI endpoint that verifies the token and streams ADK events as structured server-sent events. A fake model and local stubs make the whole thing run offline and repeatably. You also build one alternative, a graph workflow that routes ticket questions in code, to compare against the single-agent baseline.",
    visuals: [
      {
        type: "sequence",
        title: "Request to tool and back",
        actors: ["Client", "FastAPI + auth", "ADK runner and model", "Read-only tools"],
        messages: [
          { from: 0, to: 1, label: "POST turn + bearer token" },
          { from: 1, to: 2, label: "run_async(user_id from token, session_id)" },
          { from: 2, to: 3, label: "get_ticket_status(T-1001), search_docs(...)" },
          { from: 3, to: 2, label: "Owner-checked status, passages + source IDs" },
          { from: 2, to: 1, label: "Events: tool calls, then final SupportReply" },
          { from: 1, to: 0, label: "SSE: progress events, then final JSON" },
        ],
      },
      {
        type: "layers",
        title: "Capstone project layers",
        layers: [
          { label: "api.py", detail: "FastAPI, token check, SSE, session lock, request IDs" },
          { label: "support_agent/agent.py", detail: "Agent, instructions, output_schema, App" },
          { label: "support_agent/tools.py", detail: "search_docs and get_ticket_status, read-only" },
          { label: "fixtures/", detail: "docs.json and tickets.json, synthetic only" },
          { label: "testing/fake_llm.py", detail: "Scripted BaseLlm for offline runs" },
        ],
      },
    ],
    keyPoints: [
      "Pin google-adk==2.15.1 (Python 3.11 or newer) and keep the model key in an untracked .env.",
      "Each tool checks scope in code: tickets are filtered by tool_context.user_id, docs come only from the public set.",
      "The API derives user_id from the verified token and never accepts it from the request body.",
      "Choose the model by environment variable so tests use the fake model and staging uses Gemini.",
      "The workflow alternative routes on a ticket ID pattern in code, so a simple status question needs fewer model calls.",
    ],
    terms: [
      { term: "Source ID", meaning: "A stable ID for each doc passage, such as doc-billing-03, used as the citation." },
      { term: "Mock ticket", meaning: "A synthetic ticket record such as T-1001 owned by user-a, never real data." },
      { term: "Server-sent events", meaning: "A one-way HTTP stream of small text events from server to browser." },
      { term: "Fake model", meaning: "A BaseLlm subclass that returns scripted responses for tests." },
      { term: "Stub", meaning: "A tiny stand-in for a real dependency, such as an in-memory doc index." },
    ],
    example: {
      lang: "python",
      code: "@api.post(\"/sessions/{session_id}/turns\")\nasync def turn(session_id: str, body: TurnIn, user_id: str = Depends(verified_user)):\n    await ensure_session(user_id, session_id)  # created for this user only\n    msg = types.Content(role=\"user\", parts=[types.Part(text=body.text)])\n\n    async def events():\n        async for e in runner.run_async(user_id=user_id, session_id=session_id,\n                                        new_message=msg, run_config=RUN_CONFIG):\n            kind = \"final\" if e.is_final_response() else \"progress\"\n            yield f\"event: {kind}\\ndata: {e.model_dump_json(include={'author', 'content'})}\\n\\n\"\n\n    return StreamingResponse(events(), media_type=\"text/event-stream\")",
      caption: "verified_user is a FastAPI dependency that validates the bearer token; RUN_CONFIG sets max_llm_calls.",
    },
    pitfalls: [
      "Passing user_id from the JSON body, which lets any caller read another user's tickets.",
      "Returning raw tool errors or stack traces in the stream instead of a typed error event.",
      "Testing only with the live model, so failures cannot be reproduced the next day.",
    ],
    check: [
      {
        q: "How does get_ticket_status stop user-b from reading user-a's ticket?",
        a: "It compares the ticket owner with tool_context.user_id and returns NOT_FOUND on a mismatch, so it does not even reveal that the ticket exists.",
      },
      {
        q: "Why does the API create sessions itself instead of trusting a session ID from the client?",
        a: "So a session is always created under the token's user ID; a session ID from another user then simply is not found.",
      },
      {
        q: "What does the workflow alternative change compared with the single agent?",
        a: "Code decides the route from a ticket ID pattern, so the model no longer spends a call choosing which tool or agent to use.",
      },
    ],
  },

  "adk-assistant-capstone/adk-capstone-release": {
    summary:
      "Release means proving the contract, not just deploying code. You run the evaluation matrix on fixtures in CI and on a live model before release, demonstrate denial and fallback cases, publish a few redacted traces, draw the request and session-isolation diagrams, and write a guide that covers deployment, cost, version and rollback. A release that cannot be rolled back in one command is not ready.",
    visuals: [
      {
        type: "sequence",
        title: "Session isolation evidence with two synthetic users",
        actors: ["user-a", "API", "Session store", "user-b"],
        messages: [
          { from: 0, to: 1, label: "Create session s-a1, ask about T-1001" },
          { from: 1, to: 2, label: "Save events under user-a / s-a1" },
          { from: 3, to: 1, label: "GET session s-a1 with user-b token" },
          { from: 1, to: 2, label: "Look up user-b / s-a1" },
          { from: 2, to: 1, label: "Not found" },
          { from: 1, to: 3, label: "404, nothing leaked" },
          { from: 3, to: 1, label: "Ask about T-1001" },
          { from: 1, to: 3, label: "Ticket not found, escalate offered" },
        ],
      },
      {
        type: "flow",
        title: "From green tests to a reversible release",
        steps: [
          { label: "Fixture evals in CI", detail: "Fake model, every commit" },
          { label: "Live-model evals", detail: "Before release, thresholds" },
          { label: "Denial and fallback demo", detail: "Recorded traces" },
          { label: "Deploy without traffic", detail: "New Cloud Run revision" },
          { label: "Shift traffic gradually", detail: "Watch errors and cost" },
          { label: "Roll back if needed", detail: "Traffic to previous revision" },
        ],
      },
    ],
    keyPoints: [
      "The matrix covers answer correctness, citations, expected tool use, timeouts, escalation, denial and isolation.",
      "Fixture runs must pass exactly; live-model runs pass against thresholds such as 18 of 20.",
      "Traces are published only after redaction: synthetic IDs, no tokens, no free-text user content beyond the fixtures.",
      "The guide records the pinned ADK version, model, region, runtime, cost per turn and rollout assumptions.",
      "Rollback is moving traffic back to the previous Cloud Run revision; session data must stay compatible both ways.",
    ],
    terms: [
      { term: "Evaluation matrix", meaning: "A table of test cases against the properties each must show." },
      { term: "Denial case", meaning: "A test where the assistant must refuse or not find data the user may not see." },
      { term: "Fallback", meaning: "The safe reply used when a tool fails, times out or returns nothing." },
      { term: "Redacted trace", meaning: "A trace with secrets and personal content removed or replaced." },
      { term: "Revision", meaning: "An immutable Cloud Run version of the service that can receive a share of traffic." },
    ],
    example: {
      lang: "bash",
      code: "# 1) Fixture evals (fake model, no key needed)\nSUPPORT_MODEL=fake pytest tests/ -q\n# 2) Live-model evals before release (paid Gemini usage)\nadk eval support_agent evals/support.evalset.json \\\n  --config_file_path=evals/test_config.json --print_detailed_results\n# 3) Roll back: send all traffic to the previous revision\ngcloud run services update-traffic support-agent \\\n  --region=europe-west1 --to-revisions=support-agent-00007-abc=100",
      caption: "Revision names and region are placeholders; read the real ones from gcloud run revisions list.",
    },
    pitfalls: [
      "Publishing raw traces that contain bearer tokens or user text from real testers.",
      "Declaring success on the happy path without the timeout, empty-result and denial cases.",
      "Changing the session schema in a way the previous revision cannot read, which blocks rollback.",
    ],
    check: [
      {
        q: "What evidence shows session isolation?",
        a: "A recorded test where user-b's token cannot read user-a's session or ticket, returning 404 or NOT_FOUND, plus the trace showing no ticket data was returned.",
      },
      {
        q: "Why do live-model evals use thresholds instead of exact matches?",
        a: "Model wording and sometimes tool order vary between runs, so you require a pass rate rather than identical output.",
      },
      {
        q: "What is the fastest rollback on Cloud Run?",
        a: "Route 100 percent of traffic back to the previous healthy revision with gcloud run services update-traffic.",
      },
    ],
  },
};

export default explainers;
