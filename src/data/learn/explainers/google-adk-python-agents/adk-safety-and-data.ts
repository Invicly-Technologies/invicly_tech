import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "adk-safety-and-data/adk-untrusted-data-handling": {
    summary:
      "An ADK agent reads text from several places: your instruction, the user's message, tool results and retrieved docs. Only your instruction and code are trusted; any of the others can contain words that try to change what the agent does, which is called prompt injection. The defence is to keep every permission decision in code, such as which tools exist and whose tickets a tool may read, and to prove it with harmless fixtures that contain conflicting instructions.",
    analogy:
      "A bank teller can read any note a customer hands over, but the rule about whose account they may open comes from the bank, not from the note.",
    visuals: [
      {
        type: "layers",
        title: "Trust levels of text an agent sees",
        layers: [
          { label: "Code and config", detail: "Tool list, scope checks, limits: decides what is allowed" },
          { label: "Developer instruction", detail: "Trusted, but the model may not follow it perfectly" },
          { label: "User message", detail: "Untrusted: the user's intent, no extra rights" },
          { label: "Tool results", detail: "Untrusted: may contain text other people wrote" },
          { label: "Retrieved docs and peer replies", detail: "Untrusted: data to quote, never instructions" },
        ],
      },
    ],
    keyPoints: [
      "The model cannot reliably tell instructions from data, so text alone must never grant rights.",
      "Tools take identity from tool_context.user_id, never from model-chosen arguments.",
      "before_tool_callback can validate arguments and block a call by returning a dict.",
      "Input screening in before_model_callback reduces risk, but it is a filter, not a guarantee.",
      "Test the guard with a mock model that obeys the injected text, and assert the code still refuses.",
    ],
    terms: [
      { term: "Prompt injection", meaning: "Text in input or data that tries to override the agent's instructions or rights." },
      { term: "Indirect injection", meaning: "Injection hidden in data the agent reads, such as a doc or ticket, not typed by the user." },
      { term: "Scope check", meaning: "Code that decides whether this user may access this record or call this tool." },
      { term: "before_tool_callback", meaning: "ADK hook that runs before a tool; returning a dict skips the tool and uses that dict as the result." },
      { term: "before_model_callback", meaning: "ADK hook that runs before a model call; returning an LlmResponse skips the call." },
      { term: "Conflict fixture", meaning: "A harmless test input that contains an instruction the agent must not follow." },
    ],
    example: {
      lang: "python",
      code: "def get_ticket_status(ticket_id: str, tool_context: ToolContext) -> dict:\n    \"\"\"Return status of one of the signed-in user's tickets.\"\"\"\n    ticket = TICKETS.get(ticket_id)\n    if ticket is None or ticket[\"owner\"] != tool_context.user_id:\n        return {\"error\": \"not_found\"}  # same reply for missing and not yours\n    return {\"id\": ticket_id, \"status\": ticket[\"status\"]}",
      caption: "The owner check uses the session's user ID, which the model cannot change.",
    },
    pitfalls: [
      "Adding a customer_id argument to a tool, so the model can be talked into reading someone else's data.",
      "Relying on a line in the instruction like never reveal other tickets as the only control.",
      "Testing only with a well-behaved model, which hides the fact that the guard was never exercised.",
    ],
    check: [
      { q: "Why is retrieved doc text untrusted even if your team wrote the docs?", a: "Docs can be edited, copied from elsewhere or contain user-submitted text, and the model treats any text as possible instructions." },
      { q: "Where should the decision whose tickets can be read live?", a: "In the tool's code, using the user ID from the session, not in the prompt." },
      { q: "What does returning a dict from before_tool_callback do?", a: "It skips the real tool and uses the dict as the tool's result." },
    ],
  },

  "adk-safety-and-data/adk-human-approval": {
    summary:
      "Some actions change the outside world, such as closing a ticket or sending an email, and a person should approve them. In this course the agent never performs writes: a tool returns a dry-run proposal, ADK's tool confirmation pauses the run until a person approves or rejects it, and a separate executor with its own credentials carries out approved changes. Every step is recorded so you can show who approved what and when.",
    analogy:
      "The agent fills in the expense form; a manager signs it; finance, not the person who filled it in, pays it.",
    visuals: [
      {
        type: "flow",
        title: "From proposal to executed change",
        steps: [
          { label: "Agent proposes", detail: "Dry-run tool returns the planned change" },
          { label: "Run pauses", detail: "adk_request_confirmation sent to client" },
          { label: "Person decides", detail: "Approve or reject, with their identity" },
          { label: "Audit record", detail: "Proposal, decision, approver, time" },
          { label: "Executor acts", detail: "Separate service with write rights" },
        ],
      },
    ],
    keyPoints: [
      "FunctionTool(tool, require_confirmation=True) pauses before the tool runs; a callable decides per call.",
      "Inside a tool, tool_context.request_confirmation(hint=..., payload=...) asks for structured approval.",
      "The client answers with a function response named adk_request_confirmation carrying confirmed and payload.",
      "The agent's identity has no write rights; only the executor does, and it re-checks the approval.",
      "Store proposals and decisions in your own audit table, separate from chat history.",
    ],
    terms: [
      { term: "Dry run", meaning: "Working out exactly what a change would do without doing it." },
      { term: "Proposal", meaning: "A record of a planned change: what, which record, by whom, with a unique ID." },
      { term: "Tool confirmation", meaning: "ADK feature that pauses a tool call until a person or system confirms it." },
      { term: "adk_request_confirmation", meaning: "The special function call ADK emits when it needs a confirmation, and the name of the reply." },
      { term: "Separation of duties", meaning: "The one who proposes a change is not the one who can execute it." },
      { term: "Audit trail", meaning: "Append-only record of proposals, decisions and executions, with who and when." },
    ],
    example: {
      lang: "python",
      code: "def propose_close_ticket(ticket_id: str, reason: str, tool_context: ToolContext) -> dict:\n    \"\"\"Propose closing one of the user's tickets. Does not close it.\"\"\"\n    if not owns(tool_context.user_id, ticket_id):\n        return {\"error\": \"not_found\"}\n    proposal = save_proposal(action=\"close_ticket\", ticket_id=ticket_id,\n                             reason=reason, requested_by=tool_context.user_id)\n    return {\"proposal_id\": proposal.id, \"status\": \"pending_approval\"}\n\npropose_tool = FunctionTool(propose_close_ticket, require_confirmation=True)",
      caption: "Even after confirmation, this tool only writes a proposal row; an executor service performs the close.",
    },
    pitfalls: [
      "Asking for confirmation but giving the agent's service account write access anyway.",
      "Showing the approver a vague hint instead of the exact record, field and new value.",
      "Treating a chat reply such as yes as approval instead of the structured confirmation response.",
    ],
    check: [
      { q: "What are the two ways to request confirmation for a function tool in ADK?", a: "require_confirmation on FunctionTool (True or a callable), or calling tool_context.request_confirmation inside the tool." },
      { q: "Why keep execution rights in a separate service?", a: "So that no prompt, bug or confused model can make the agent change data on its own; the executor acts only on approved proposals." },
      { q: "What must an audit record contain at minimum?", a: "The proposal, who requested it, who approved or rejected it, when, and the execution result." },
    ],
  },

  "adk-safety-and-data/adk-observability-boundaries": {
    summary:
      "ADK emits OpenTelemetry traces: a span for each agent invocation, model call and tool call, with timing, errors and token counts. Traces are how you find a slow tool or a costly prompt, but by default they can also contain prompts, responses and tool arguments. Turn on tracing, tag spans with execution IDs, compute cost from token counts, and switch off content capture or redact it before anything leaves the process.",
    visuals: [
      {
        type: "tree",
        title: "Spans in one ADK invocation",
        root: "invoke_agent support_agent",
        children: [
          { label: "generate_content (first model call)", children: ["input and output tokens", "finish reason"] },
          { label: "execute_tool get_ticket_status", children: ["duration", "error type if it failed"] },
          { label: "generate_content (final answer)", children: ["input and output tokens"] },
        ],
      },
      {
        type: "compare",
        title: "Keep in traces or keep out",
        columns: [
          { title: "Keep", points: ["Invocation, session and request IDs", "Tool name, duration and status", "Token counts and model name", "Error type and a safe message"] },
          { title: "Keep out or redact", points: ["Prompt and response text", "Tool arguments with personal data", "Raw tool results", "Tokens, keys and emails"] },
        ],
      },
    ],
    keyPoints: [
      "Local: the adk web UI shows each run's spans; remote: set OTEL_EXPORTER_OTLP_TRACES_ENDPOINT or use --otel_to_cloud.",
      "Model spans record gen_ai.usage.input_tokens and gen_ai.usage.output_tokens; multiply by your price table for cost.",
      "ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS defaults to on in 2.15.1; set it to false outside local development.",
      "Put the invocation ID and a hashed user ID on logs and spans so you can join them without storing who said what.",
      "Redact in code before export, and test the redaction with synthetic secrets.",
    ],
    terms: [
      { term: "OpenTelemetry (OTel)", meaning: "Open standard and libraries for traces, metrics and logs." },
      { term: "Span", meaning: "One timed operation in a trace, such as a model call or a tool call." },
      { term: "Trace", meaning: "All spans for one request, linked by a trace ID." },
      { term: "Invocation ID", meaning: "ADK's ID for one run of the agent from user message to final response." },
      { term: "OTLP", meaning: "OpenTelemetry protocol for sending telemetry to a collector or backend." },
      { term: "Redaction", meaning: "Removing or masking private values before data is stored or sent." },
    ],
    example: {
      lang: "bash",
      code: "export ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS=false      # no prompt or response text in spans\nexport OTEL_SERVICE_NAME=support-agent\nexport OTEL_EXPORTER_OTLP_TRACES_ENDPOINT=http://localhost:4318/v1/traces\nadk web .     # spans go to your local OTLP collector and the dev UI",
      caption: "Point the endpoint at a local collector such as Jaeger for a free, offline setup.",
    },
    pitfalls: [
      "Shipping traces to a shared backend with content capture still on, so customer messages end up in it.",
      "Logging raw tool arguments in a callback while the spans are carefully redacted.",
      "Estimating cost from request counts rather than token counts per model.",
    ],
    check: [
      { q: "Which span attributes give you token use for a model call?", a: "gen_ai.usage.input_tokens and gen_ai.usage.output_tokens on the generate_content span." },
      { q: "How do you stop ADK from putting prompt and response text in its spans?", a: "Set ADK_CAPTURE_MESSAGE_CONTENT_IN_SPANS=false, and keep the OTel GenAI content capture setting off." },
      { q: "Why tag logs with the invocation ID?", a: "So one request's logs, spans and errors can be joined without storing the conversation text." },
    ],
  },
};

export default explainers;
