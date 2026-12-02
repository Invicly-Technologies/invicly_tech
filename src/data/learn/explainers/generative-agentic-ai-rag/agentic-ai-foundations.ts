import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "agentic-ai-foundations/agentic-workflow-decision": {
    summary:
      "An agent is a system where the model decides which step to take next, usually by choosing tools in a loop. That flexibility costs extra model calls, latency and unpredictability, so it should be chosen on evidence. Compare four options in order of complexity: a fixed model call, a deterministic workflow your code controls, a single tool-using agent and delegation between agents, and pick the simplest one that meets your measured targets.",
    analogy: "A fixed call is a vending machine, a workflow is a recipe, an agent is a cook who decides what to do next, and delegation is a head chef handing tasks to other cooks.",
    visuals: [
      {
        type: "compare",
        title: "Who decides the next step",
        columns: [
          { title: "Fixed call or workflow", points: ["Your code fixes the steps", "Same path every time", "Easy to test and price", "Fails on inputs the path did not expect"] },
          { title: "Single tool-using agent", points: ["Model picks tools in a loop", "Path varies per request", "Needs budgets and stop rules", "Handles open-ended requests"] },
          { title: "Delegation", points: ["One agent hands work to another", "Extra handoff state and calls", "Harder to trace and evaluate", "Only when specialists clearly help"] },
        ],
      },
    ],
    keyPoints: [
      "Fixed RAG is a workflow: retrieve, then generate, decided by your code.",
      "Choose an agent only when the steps cannot be known in advance and a workflow measurably fails.",
      "Each extra loop turn adds a model call, so cost and latency grow with the number of steps.",
      "Delegation adds handoffs that can lose context; justify it with a controlled comparison.",
      "Write the reason for your choice as observable criteria, then test it against a simpler baseline.",
    ],
    terms: [
      { term: "Fixed model call", meaning: "One prompt in, one response out, with no tools or loops." },
      { term: "Deterministic workflow", meaning: "A sequence of steps, some using a model, whose order is set by code." },
      { term: "Agent", meaning: "A loop in which the model chooses the next action, such as a tool call, until it stops." },
      { term: "Delegation", meaning: "One agent passing a subtask and its state to another agent." },
      { term: "Observable criterion", meaning: "A reason you can measure, such as share of requests needing two lookups." },
    ],
    pitfalls: [
      "Starting with an agent framework before a fixed workflow has been built and measured.",
      "Choosing an agent because a demo looked impressive, without comparing it on the same fixture questions.",
      "Ignoring that agent cost depends on the number of turns, which you cannot know before the request runs.",
    ],
    check: [
      { q: "Is fixed RAG an agent?", a: "No. Code always retrieves then generates, so it is a deterministic workflow even though it calls a model." },
      { q: "Name one observable reason to move from a workflow to an agent.", a: "For example, a measured share of fixture questions needs a second, different lookup that depends on the first result, and the workflow fails them." },
      { q: "Why default to the simplest option?", a: "It is cheaper, faster and easier to test; complexity is only worth it when it fixes failures you have measured." },
    ],
  },

  "agentic-ai-foundations/agentic-support-tool-design": {
    summary:
      "Tools are functions your code exposes to the model, each with a name, a description and an input schema. For a support agent, start with two read-only tools: knowledge search and ticket status. Validate every argument, take the caller's identity from the server-side session rather than from anything the model writes, and return only the fields the task needs.",
    analogy: "A tool is like a counter clerk: the model may fill in a request slip, but the clerk checks your badge, not the name written on the slip, and hands back only what you are allowed to have.",
    visuals: [
      {
        type: "sequence",
        title: "One tool call, with identity kept out of the model's hands",
        actors: ["Model", "Agent runtime", "Tool", "Ticket store"],
        messages: [
          { from: 0, to: 1, label: "get_ticket_status(ticket_id='T-1042')" },
          { from: 1, to: 2, label: "Validated args plus session identity" },
          { from: 2, to: 3, label: "Read ticket if caller owns it" },
          { from: 3, to: 2, label: "Row or not found" },
          { from: 2, to: 1, label: "status, updated_at only" },
          { from: 1, to: 0, label: "Tool result as data" },
        ],
      },
    ],
    keyPoints: [
      "Define each tool's input as a Pydantic model and generate the JSON schema from it.",
      "Arguments from the model are untrusted input: validate types, lengths, patterns and ranges.",
      "Never accept user_id, role or scope as tool arguments; take them from the authenticated session.",
      "Read-only means the code path cannot write, not just that the description says so.",
      "Return small, typed results; leave out emails, internal notes and fields the answer does not need.",
    ],
    terms: [
      { term: "Tool schema", meaning: "The name, description and JSON schema for a tool's input." },
      { term: "Function calling", meaning: "A model API feature where the model returns a structured request to call a tool." },
      { term: "Trusted identity", meaning: "The caller's identity from your auth layer, not from model or user text." },
      { term: "Data minimisation", meaning: "Returning only the fields needed for the task." },
      { term: "MCP", meaning: "Model Context Protocol, an open standard for exposing tools and data to model applications." },
    ],
    example: {
      lang: "python",
      code: "from pydantic import BaseModel, Field\n\nclass TicketStatusIn(BaseModel):\n    ticket_id: str = Field(pattern=r'^T-\\d{1,8}$')\n\nclass TicketStatusOut(BaseModel):\n    ticket_id: str\n    status: str\n    updated_at: str\n\ndef get_ticket_status(args: TicketStatusIn, identity) -> TicketStatusOut | None:\n    row = store.find_ticket(args.ticket_id, owner=identity.user_id)  # read only\n    if row is None:\n        return None  # same reply for missing and not yours\n    return TicketStatusOut(ticket_id=row.id, status=row.status, updated_at=row.updated_at)",
      caption: "TicketStatusIn.model_json_schema() gives the input schema you register with the model API.",
    },
    pitfalls: [
      "Adding a user_id argument so the model can say whose ticket to read, which lets prompt text change identity.",
      "Returning the whole database row and hoping the model ignores sensitive fields.",
      "Giving different errors for not found and not allowed, which tells a caller that a hidden ticket exists.",
    ],
    check: [
      { q: "Where should the ticket tool get the caller's user ID?", a: "From the authenticated session or run context set by your server, never from tool arguments." },
      { q: "Does a readOnlyHint annotation or a read-only description make a tool safe?", a: "No. Hints describe intent; safety comes from code that only performs reads, ideally with a read-only database role." },
      { q: "Why return the same result for a missing ticket and someone else's ticket?", a: "So the caller cannot learn that a ticket they may not see exists." },
    ],
  },

  "agentic-ai-foundations/agentic-run-state-and-memory": {
    summary:
      "An agent keeps four different kinds of state, and mixing them causes leaks and bugs. Per-run state lives for one request; conversation history lives for one session; persisted workflow state lets a long task pause and resume; long-term memory carries facts across sessions. Each needs a clear owner, an isolation key and a deletion rule.",
    visuals: [
      {
        type: "layers",
        title: "Four kinds of agent state, shortest to longest lived",
        layers: [
          { label: "Per-run state", detail: "Steps, tool results, budgets; one request" },
          { label: "Conversation history", detail: "Turns in one session; trimmed and expired" },
          { label: "Persisted workflow state", detail: "Checkpoint to resume, e.g. awaiting approval" },
          { label: "Long-term memory", detail: "Facts across sessions; owned by the user, deletable" },
        ],
      },
    ],
    keyPoints: [
      "Key every stored item by tenant, user and session so one user never reads another's state.",
      "Per-run state is discarded at the end of the run, apart from a redacted trace.",
      "Conversation history grows each turn, so trim or summarise it within a token budget.",
      "Long-term memory needs consent, provenance, a retention period and a working delete.",
      "Retrieved documents are not memory; they stay in the corpus with their own permissions.",
    ],
    terms: [
      { term: "Run", meaning: "One execution of the agent loop for one request." },
      { term: "Session", meaning: "A series of turns between one user and the assistant." },
      { term: "Checkpoint", meaning: "Saved workflow state that lets a paused task resume." },
      { term: "Long-term memory", meaning: "Facts kept across sessions, such as a user's preferred language." },
      { term: "Isolation key", meaning: "The identifiers every read and write must match, such as user and session ID." },
    ],
    pitfalls: [
      "Storing conversation history in a global dictionary keyed only by session ID that clients can guess.",
      "Saving tool results that contain other users' data into long-term memory.",
      "Deleting a user's memory rows but leaving copies in caches, summaries or embeddings.",
    ],
    check: [
      { q: "A support task waits two days for a manager's approval. Which kind of state holds it?", a: "Persisted workflow state, saved as a checkpoint that resumes when the approval arrives." },
      { q: "Why should the isolation key include the user ID and not only the session ID?", a: "So a leaked or guessed session ID alone cannot read another user's history." },
      { q: "What must happen when a user asks to delete their memory?", a: "Remove it everywhere it was copied, including caches and derived summaries, and confirm with a test." },
    ],
  },

  "agentic-ai-foundations/agentic-support-stop-conditions": {
    summary:
      "An agent loop must always stop, and it must stop with a useful result. Give each run an allowlist of tools, caps on tool calls and tokens, a wall-clock deadline and support for cancellation. Whatever happens, the run ends in either an answer or an escalation with a reason, never in silence or an endless loop.",
    analogy: "It is like giving a courier a route list, a fuel card with a limit and a return time: they come back with the parcel or with a note saying why not.",
    visuals: [
      {
        type: "cycle",
        title: "One bounded loop turn",
        steps: [
          { label: "Check budgets", detail: "Calls, tokens and time left?" },
          { label: "Ask the model", detail: "Final answer or next tool" },
          { label: "Check allowlist", detail: "Tool permitted for this run?" },
          { label: "Run tool", detail: "With its own timeout" },
          { label: "Record result", detail: "Update counters and history" },
        ],
      },
    ],
    keyPoints: [
      "Check every limit before each model call and each tool call, not only at the end.",
      "The allowlist is per run and enforced by code; an unknown tool name ends the step, it is not executed.",
      "Use asyncio.timeout (Python 3.11 and later) for the overall deadline and a shorter timeout per tool.",
      "On cancellation, stop calling tools, record the state and let CancelledError propagate.",
      "Every exit path returns a typed result: answered, or escalated with a reason code.",
    ],
    terms: [
      { term: "Allowlist", meaning: "The fixed set of tools a run may call." },
      { term: "Call budget", meaning: "The maximum number of tool calls in one run." },
      { term: "Token budget", meaning: "The maximum input plus output tokens the run may use." },
      { term: "Deadline", meaning: "The wall-clock time by which the run must finish." },
      { term: "Cancellation", meaning: "Stopping a run early because the caller left or asked to stop." },
    ],
    example: {
      lang: "python",
      code: "import asyncio\nasync def run_agent(question, ctx, model, tools, lim):\n    calls = 0\n    try:\n        async with asyncio.timeout(lim.deadline_s):\n            while True:\n                step = await model.next_step(question, ctx.history)\n                if step.kind == 'final':\n                    return Result('answered', step.text, step.source_ids)\n                if step.tool not in lim.allowed or calls >= lim.max_calls:\n                    return Result('escalated', reason='tool_limit')\n                calls += 1\n                ctx.history.append(await tools[step.tool](step.args, ctx.identity))\n    except TimeoutError:\n        return Result('escalated', reason='deadline')",
      caption: "A token budget check and per-tool timeouts are added in the extra exercises.",
    },
    pitfalls: [
      "Only limiting the number of loop turns, so one slow tool call can still hang the request.",
      "Catching CancelledError and carrying on, which keeps work running after the client has gone.",
      "Returning None or an empty string when a budget runs out instead of an escalation with a reason.",
    ],
    check: [
      { q: "The model asks for a tool that is not on the run's allowlist. What should the loop do?", a: "Refuse to run it and either tell the model it is unavailable or end with an escalation; never execute it." },
      { q: "Why give each tool its own timeout as well as the run deadline?", a: "So one slow tool fails fast and the loop still has time to answer or escalate before the overall deadline." },
      { q: "What should the loop return when the call budget is used up?", a: "An escalation result with a reason such as tool_limit, plus the source IDs gathered so far." },
    ],
  },
};

export default explainers;
