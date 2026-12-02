import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "adk-orchestration/adk-explicit-workflow": {
    summary:
      "A workflow is a route you fix in code: which step runs first, what runs next, what runs in parallel and when a loop stops. In ADK 2.x you build it with the Workflow class, a list of edges between nodes, and nodes that are plain Python functions or agents. Because the code decides the order, a workflow is cheaper, faster and easier to test than letting a model choose every step.",
    analogy:
      "A workflow is a railway timetable: trains always run the same lines, and the only choices are the switches you built into the track.",
    visuals: [
      {
        type: "flow",
        title: "A fixed support workflow",
        steps: [
          { label: "START", detail: "The user message enters" },
          { label: "classify", detail: "Function node returns a route" },
          { label: "lookup_ticket or search_docs", detail: "Chosen by the route" },
          { label: "write_reply", detail: "Agent node reads state and drafts" },
          { label: "Final output", detail: "Saved as an event in the session" },
        ],
      },
      {
        type: "compare",
        title: "Edge shapes in a Workflow",
        columns: [
          { title: "Chain", points: ["(\"START\", a, b, c)", "Runs a, then b, then c", "Each output is the next input", "Replaces SequentialAgent"] },
          { title: "Fan-out and join", points: ["Several rows start from the same node", "Branches run concurrently", "JoinNode waits for all of them", "Replaces ParallelAgent"] },
          { title: "Routed loop", points: ["Node returns Event(route=...)", "A dict maps routes to targets", "A back-edge forms the loop", "You must bound it yourself"] },
        ],
      },
    ],
    keyPoints: [
      "Build workflows with Workflow(name=..., edges=[...]) from google.adk; edge rows start at \"START\".",
      "A node's output becomes the next node's input; Event(state={...}) also writes values to session state.",
      "Fan out by listing several rows from the same node, and gather results with JoinNode, which passes a dict keyed by node name.",
      "Graph loops are not bounded automatically: count iterations in state and route to an exit when the limit is reached.",
      "SequentialAgent, ParallelAgent and LoopAgent from older examples are deprecated in ADK 2.x in favour of Workflow.",
    ],
    terms: [
      { term: "Node", meaning: "One step in a workflow: a Python function, an agent or a nested workflow." },
      { term: "Edge", meaning: "A connection that says which node runs after another." },
      { term: "Route", meaning: "A value a node returns in Event(route=...) to choose which outgoing edge to follow." },
      { term: "JoinNode", meaning: "A node that waits for all its incoming branches and passes their outputs on together." },
      { term: "Back-edge", meaning: "An edge that points to an earlier node, which creates a loop." },
    ],
    example: {
      lang: "python",
      code: "from google.adk import Event, Workflow\n\ndef classify(node_input) -> Event:\n    text = node_input.parts[0].text\n    route = \"ticket\" if \"T-\" in text.upper() else \"docs\"\n    return Event(route=route, state={\"question\": text})\n\nroot_agent = Workflow(\n    name=\"support_flow\",\n    edges=[\n        (\"START\", classify, {\"ticket\": lookup_ticket, \"docs\": search_docs}),\n        (lookup_ticket, write_reply),\n        (search_docs, write_reply),\n    ],\n)",
      caption: "Routing without a model call. lookup_ticket, search_docs and write_reply are function or agent nodes defined elsewhere.",
    },
    pitfalls: [
      "Copying a LoopAgent example from an older tutorial and expecting max_iterations on a graph loop. In Workflow you bound the loop yourself.",
      "Building a cycle from only unconditional edges. ADK rejects it when the Workflow is built; a cycle needs at least one routed edge.",
      "Passing a whole conversation between nodes when the next step only needs a ticket ID and a status.",
    ],
    check: [
      { q: "How does data move from one node to the next?", a: "The output of one node is passed as node_input to the next. Values that later steps need can also be written to state with Event(state={...})." },
      { q: "What does a JoinNode hand to the next node?", a: "The outputs of all its incoming branches together, as a dict keyed by the branch node names." },
      { q: "Why is a graph loop risky without extra code?", a: "ADK does not cap graph cycles automatically, so a loop whose exit condition never becomes true would run until another limit stops it." },
    ],
  },

  "adk-orchestration/adk-delegation-patterns": {
    summary:
      "Delegation means one agent hands work to another agent. ADK offers three main shapes: sub-agents the model transfers control to, an agent wrapped as a tool with AgentTool, and one agent that simply has more tools. Every extra agent adds at least one model call and another place for context to leak, so delegate only when a specialist really needs its own instructions, tools or model.",
    analogy:
      "A coordinator with sub-agents is a receptionist who walks you to another desk; AgentTool is a colleague who phones a specialist and reports back; one agent with more tools is a clerk who can open more filing cabinets.",
    visuals: [
      {
        type: "compare",
        title: "Three ways to split the work",
        columns: [
          { title: "Sub-agents (transfer)", points: ["Parent lists sub_agents", "Model calls transfer_to_agent", "Specialist talks to the user", "Hard to bring control back in chat mode"] },
          { title: "AgentTool", points: ["Specialist wrapped as a tool", "Parent keeps control", "Gets one request string, returns a result", "Extra model calls on both sides"] },
          { title: "One agent, more tools", points: ["Single instruction and model", "Fewest model calls", "Simplest to test and trace", "Gets harder as the tool list grows"] },
        ],
      },
      {
        type: "sequence",
        title: "Model calls with AgentTool",
        actors: ["User", "Coordinator", "Ticket specialist", "Ticket tool"],
        messages: [
          { from: 0, to: 1, label: "Is T-1001 fixed yet?" },
          { from: 1, to: 2, label: "Model call 1: request \"status of T-1001\"" },
          { from: 2, to: 3, label: "Model call 2: get_ticket_status" },
          { from: 3, to: 2, label: "status ok, open" },
          { from: 2, to: 1, label: "Model call 3: result text" },
          { from: 1, to: 0, label: "Model call 4: reply to user" },
        ],
      },
    ],
    keyPoints: [
      "Start with one agent and a few well-described tools; split only when a measured problem appears.",
      "With AgentTool the parent stays in charge and gets the specialist's answer back as a tool result.",
      "Sub-agents in ADK 2.x have a mode: chat (default), task (returns when it calls finish_task) or single_turn (no user interaction).",
      "Keep handoff context narrow: send a short request, use include_contents=\"none\" on the specialist, and pass IDs rather than history.",
      "A code route in a Workflow costs no model call, so use it when the choice can be made with simple rules.",
    ],
    terms: [
      { term: "Coordinator agent", meaning: "An agent whose main job is to choose which specialist handles a request." },
      { term: "transfer_to_agent", meaning: "The ADK action the model uses to hand control to another agent in the tree." },
      { term: "AgentTool", meaning: "A wrapper from google.adk.tools that lets one agent call another agent like a function." },
      { term: "include_contents", meaning: "An LlmAgent setting; \"none\" means the agent does not receive the earlier conversation history." },
      { term: "Agent mode", meaning: "A sub-agent setting, chat, task or single_turn, that controls user interaction and how control returns." },
    ],
    example: {
      lang: "python",
      code: "from google.adk import Agent\nfrom google.adk.tools import AgentTool\n\nticket_specialist = Agent(\n    name=\"ticket_specialist\", model=\"gemini-flash-latest\",\n    description=\"Answers questions about the status of one ticket.\",\n    instruction=\"Use get_ticket_status and answer in one sentence.\",\n    tools=[get_ticket_status],\n    include_contents=\"none\",\n)\ncoordinator = Agent(\n    name=\"support\", model=\"gemini-flash-latest\",\n    instruction=\"Use ticket_specialist for ticket questions and search_docs for product questions.\",\n    tools=[AgentTool(agent=ticket_specialist), search_docs],\n)",
      caption: "The specialist sees only the request the coordinator sends, not the whole chat.",
    },
    pitfalls: [
      "Adding a coordinator plus three specialists for a job one agent with three tools could do, doubling latency and cost.",
      "Vague description fields on sub-agents, so the coordinator transfers to the wrong one.",
      "Letting a specialist read the full conversation when it only needs a ticket ID, which raises token cost and leak risk.",
    ],
    check: [
      { q: "What is the main control difference between AgentTool and a sub-agent transfer?", a: "With AgentTool the parent keeps control and receives the result. With a chat-mode transfer the sub-agent takes over the conversation." },
      { q: "How many model calls does a single agent with one tool need for a ticket question, compared with the AgentTool version?", a: "Usually two (decide to call the tool, then answer) against about four with a coordinator and specialist." },
      { q: "Name two ways to keep handoff context narrow.", a: "Send a short request with only the needed IDs, and set include_contents=\"none\" on the specialist." },
    ],
  },

  "adk-orchestration/adk-bounded-execution": {
    summary:
      "An agent that can call tools can also loop, stall or wait forever on a slow system. Bounded execution sets hard limits on each run: how many model calls, how many tool calls, how long it may take and how many failures in a row are allowed. When a limit is hit, the agent gives a safe fallback reply and, when needed, hands the case to a person with enough context to continue.",
    analogy:
      "It is like a parking meter and a fuse box together: time runs out at a fixed point, and a fault trips the fuse before it burns the house down.",
    visuals: [
      {
        type: "layers",
        title: "Limits from outside in",
        layers: [
          { label: "Request deadline", detail: "asyncio.timeout around the whole run" },
          { label: "Model call cap", detail: "RunConfig(max_llm_calls=...)" },
          { label: "Tool call budget", detail: "before_tool_callback with a temp: counter" },
          { label: "Per-step timeout", detail: "Tool timeout or @node(timeout=...)" },
          { label: "Failure counter", detail: "Stop after N errors in a row" },
        ],
      },
      {
        type: "flow",
        title: "What happens when a limit trips",
        steps: [
          { label: "Limit hit", detail: "Deadline, cap, budget or failures" },
          { label: "Stop the run", detail: "Catch the error in your API layer" },
          { label: "Safe reply", detail: "Plain message, no guesses" },
          { label: "Handoff record", detail: "Question, IDs tried, error codes" },
          { label: "Log and measure", detail: "Which limit, how often" },
        ],
      },
    ],
    keyPoints: [
      "RunConfig max_llm_calls caps model calls per run; the default is 500, far too high for a support bot, so set it low.",
      "When the cap is exceeded ADK raises LlmCallsLimitExceededError, which your server should turn into a fallback reply.",
      "Wrap the event loop in asyncio.timeout to set a deadline for the whole run; events already produced stay in the session.",
      "In a Workflow, @node(timeout=..., retry_config=RetryConfig(...)) limits each step and raises NodeTimeoutError when time runs out.",
      "A human handoff is a record with the user's question, the IDs looked up and the errors seen, created as a dry run in this course.",
    ],
    terms: [
      { term: "max_llm_calls", meaning: "A RunConfig field that caps the number of model calls in one run." },
      { term: "Deadline", meaning: "A fixed point in time after which the run is cancelled, whatever it is doing." },
      { term: "Fallback reply", meaning: "A safe, honest message used when the agent cannot finish, such as I could not check that right now." },
      { term: "Human handoff", meaning: "Passing the case to a person with a summary so the user does not have to start again." },
      { term: "NodeTimeoutError", meaning: "The error ADK raises when a workflow node attempt runs longer than its timeout." },
    ],
    example: {
      lang: "python",
      code: "import asyncio\nfrom google.adk.agents import RunConfig\nfrom google.adk.agents.invocation_context import LlmCallsLimitExceededError\nFALLBACK = \"I could not finish checking that. I have passed it to our support team.\"\nasync def answer(runner, user_id, session_id, message) -> str:\n    final = None\n    try:\n        async with asyncio.timeout(20):\n            async for event in runner.run_async(user_id=user_id, session_id=session_id,\n                    new_message=message, run_config=RunConfig(max_llm_calls=6)):\n                if event.is_final_response() and event.content:\n                    final = event.content.parts[0].text\n    except (TimeoutError, LlmCallsLimitExceededError):\n        pass  # log which limit fired here\n    return final or FALLBACK",
      caption: "A 20-second deadline and a cap of six model calls, with one fallback for both. Needs Python 3.11 or later for asyncio.timeout.",
    },
    pitfalls: [
      "Leaving max_llm_calls at the default of 500, so a looping agent burns tokens for minutes before anything stops it.",
      "Returning a fallback without recording why, so nobody can tell whether timeouts or budgets are the real problem.",
      "A handoff that only says the user needs help, forcing the person to ask every question again.",
    ],
    check: [
      { q: "Which limit stops an agent that keeps calling the model without using tools?", a: "RunConfig max_llm_calls, which raises LlmCallsLimitExceededError when the cap is passed." },
      { q: "How do you set a deadline on a whole ADK run in Python?", a: "Wrap the async for loop over runner.run_async in asyncio.timeout(seconds) and catch TimeoutError." },
      { q: "What should a handoff record contain?", a: "The user's question, the ticket or doc IDs already checked, the error codes or limit that stopped the run, and the invocation ID, without secrets." },
    ],
  },
};

export default explainers;
