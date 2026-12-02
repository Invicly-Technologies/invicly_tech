import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "adk-orchestration/adk-explicit-workflow": {
    plain: [
      "Many support questions follow the same path every time. Read the question, decide if it is about a ticket or about the product, look up the right thing, then write a reply. You do not need a model to choose that path. You can write it down in code, and the code will follow it the same way every time.",
      "In ADK 2.x that written-down path is a Workflow. You list nodes, which are the steps, and edges, which say what comes after what. A node can be a plain Python function, such as a classifier that checks for a ticket ID, or an agent, such as a writer that turns facts into a friendly sentence.",
      "Three shapes cover most needs. A chain runs steps one after another. A fan-out runs several steps at the same time and a join waits for them all. A loop goes back to an earlier step, for example to retry a draft, and stops when a condition says so.",
      "Older tutorials use SequentialAgent, ParallelAgent and LoopAgent for these shapes. They still exist in ADK 2.x but are marked deprecated, so new code should use Workflow. When you read an older example, map each of those classes to the matching Workflow shape.",
    ],
    deepDive: [
      {
        heading: "Nodes, edges and what flows between them",
        body: "A Workflow takes a name and a list of edges. Each edge row is a tuple that starts at the special \"START\" node or at an earlier node, and lists nodes in order. A plain function becomes a node automatically. It receives node_input, which is the previous node's output; the first node receives the user's message as a Content object. A parameter annotated as Context receives the run context, other parameters are filled from session state by name, and a missing value is an error. A function can return a value, which becomes its output, or an Event, which can carry output, a route and state changes at once. An agent used as a node receives the previous output as its input message, and its text reply becomes its output. Because outputs flow along edges, most data handoffs need no shared state at all; write to state only for values that later, non-adjacent steps or agent instructions need.",
        bullets: [
          "from google.adk import Event, Workflow",
          "Return Event(output=..., state={...}, route=...)",
          "Agent nodes read state through {key} in their instruction",
          "Set include_contents=\"none\" on agent nodes that only need their input",
        ],
      },
      {
        heading: "Routes: choosing a branch in code",
        body: "To branch, a node returns Event(route=\"ticket\") and the edge row uses a dict that maps route values to target nodes, such as {\"ticket\": lookup_ticket, \"docs\": search_docs}. Route values can be strings, numbers or booleans. DEFAULT_ROUTE from google.adk.workflow names a fallback branch for values that match nothing else, which is a good place for a safe reply. A node may also return a list of routes to start several branches at once. Routing in code is fast and free: a regular expression for ticket IDs costs microseconds, while a model-based router costs a model call, latency and some error rate. Use a model only when the decision really needs language understanding.",
        visual: {
          type: "tree",
          title: "Route table for the support workflow",
          root: "classify returns a route",
          children: [
            { label: "ticket", children: ["lookup_ticket", "write_reply"] },
            { label: "docs", children: ["search_docs", "write_reply"] },
            { label: "DEFAULT_ROUTE", children: ["safe_reply"] },
          ],
        },
      },
      {
        heading: "Fan-out and join",
        body: "List several edge rows that start from the same node and their targets run concurrently. To collect the results, point every branch at the same JoinNode, imported from google.adk.workflow. The join waits until all incoming branches finish and passes their outputs to the next node as one dict keyed by node name, for example {\"search_docs\": [...], \"search_faq\": [...]}. Parallel branches cut latency when the steps are independent and slow, such as two lookups that each take a second. They do not cut cost: each branch still runs. Give branches distinct state keys so they never overwrite each other, or better, rely on their outputs instead of state.",
      },
      {
        heading: "Bounded loops and older loop examples",
        body: "A loop is a routed edge back to an earlier node: check returns \"retry\" to go back to draft, or \"ok\" to continue. ADK rejects a cycle made only of unconditional edges, but it does not count iterations for you; the docs state that a graph cycle is not bounded automatically. So keep a counter in state, increment it in the looping node, and route to an exit node when it reaches the limit. The deprecated LoopAgent had max_iterations built in, which is why older examples look shorter. For complex loops, ADK also offers dynamic workflows: a node decorated with @node(rerun_on_resume=True) calls other nodes with await ctx.run_node(...) inside an ordinary Python while or for loop that you bound yourself.",
        bullets: ["Every cycle needs at least one routed edge", "Count rounds in state, exit at the limit", "Dynamic workflows: ctx.run_node inside a normal loop"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "A draft-and-check loop with a hard stop",
        steps: [
          { label: "draft", detail: "Writes a reply, rounds += 1" },
          { label: "check", detail: "Validates citations and length" },
          { label: "Route retry", detail: "Only if rounds < 3" },
          { label: "Route ok or give_up", detail: "Leaves the loop" },
        ],
      },
    ],
    examples: [
      {
        title: "Two lookups in parallel, joined",
        explanation: "Both searches start from START at the same time. The join passes a dict keyed by node name to merge, which picks the passages to use. This replaces a ParallelAgent followed by a merging agent.",
        code: {
          lang: "python",
          code: "from google.adk import Workflow\nfrom google.adk.workflow import JoinNode\n\ndef search_docs(node_input) -> list:\n    return [\"docs/account#reset-password\"]\n\ndef search_faq(node_input) -> list:\n    return [\"faq/login#locked-out\"]\n\njoin = JoinNode(name=\"join\")\n\ndef merge(node_input: dict) -> list:\n    return node_input[\"search_docs\"] + node_input[\"search_faq\"]\n\nroot_agent = Workflow(name=\"lookups\", edges=[\n    (\"START\", search_docs, join), (\"START\", search_faq, join), (join, merge)])",
        },
      },
      {
        title: "A loop that stops after three rounds",
        explanation: "draft counts rounds in state. check routes back to draft only while the reply is not good and fewer than three rounds have run; otherwise it exits to done or give_up. Without the counter, a check that never passes would loop with no end.",
        code: {
          lang: "python",
          code: "from google.adk import Context, Event, Workflow\n\nMAX_ROUNDS = 3\n\ndef draft(node_input, ctx: Context) -> Event:\n    rounds = ctx.state.get(\"rounds\", 0) + 1\n    return Event(output=f\"draft {rounds}\", state={\"rounds\": rounds})\n\ndef check(node_input: str, ctx: Context) -> Event:\n    if looks_good(node_input):\n        return Event(route=\"ok\")\n    return Event(route=\"retry\" if ctx.state[\"rounds\"] < MAX_ROUNDS else \"give_up\")\n\nroot_agent = Workflow(name=\"drafting\", edges=[\n    (\"START\", draft, check),\n    (check, {\"retry\": draft, \"ok\": done, \"give_up\": safe_reply})])",
        },
      },
    ],
    cheatSheet: [
      "Workflow(name=..., edges=[(\"START\", a, b), ...]) from google.adk.",
      "Node output becomes the next node's node_input.",
      "Event(route=\"x\") plus {\"x\": node} in an edge row makes a branch.",
      "JoinNode passes a dict keyed by branch node name.",
      "Graph cycles are not bounded automatically: count rounds in state.",
      "SequentialAgent, ParallelAgent, LoopAgent: deprecated in ADK 2.x, use Workflow.",
      "Dynamic workflow: @node(rerun_on_resume=True) and await ctx.run_node(...).",
    ],
    quiz: [
      {
        q: "How does a function node choose which branch runs next?",
        options: ["It raises a named exception", "It returns Event(route=...) matched by a dict in the edge row", "It calls transfer_to_agent", "It writes next_node into state"],
        answer: 1,
        why: "Routes from the returned Event are matched against the route dict in the edges.",
      },
      {
        q: "What does the node after a JoinNode receive?",
        options: ["Only the fastest branch's output", "A list in random order", "Nothing; it must read state", "A dict of branch outputs keyed by node name"],
        answer: 3,
        why: "The join collects every incoming branch's output, keyed by node name.",
      },
      {
        q: "You copy an old LoopAgent example with max_iterations=3 into a Workflow. What must you add?",
        options: ["Your own counter and an exit route", "Nothing, Workflow reads max_iterations", "A ParallelAgent around it", "A higher max_llm_calls"],
        answer: 0,
        why: "Graph cycles are not bounded automatically, so the limit must be in your routing logic.",
      },
      {
        q: "When does fan-out reduce latency?",
        options: ["Always, even for dependent steps", "When it reduces the number of model calls", "When the branches are independent and each takes noticeable time", "Only when the branches are agents"],
        answer: 2,
        why: "Concurrency helps only when steps do not depend on each other; cost stays the same.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Rewrite this older chain as a Workflow: SequentialAgent(sub_agents=[classify_agent, lookup_agent, reply_agent]).",
        hint: "One edge row from START lists the three nodes in order.",
        solution: "from google.adk import Workflow\n\nroot_agent = Workflow(\n    name=\"support_chain\",\n    edges=[(\"START\", classify_agent, lookup_agent, reply_agent)],\n)",
      },
      {
        level: "medium",
        task: "Build the routed support workflow with a ticket branch, a docs branch and a DEFAULT_ROUTE branch to safe_reply. Run it in adk web with three test messages and check which nodes appear in the trace.",
        hint: "Import DEFAULT_ROUTE from google.adk.workflow and use it as a key in the route dict; have classify return \"other\" for small talk.",
        solution: "edges=[(\"START\", classify, {\"ticket\": lookup_ticket, \"docs\": search_docs,\n                           DEFAULT_ROUTE: safe_reply}),\n       (lookup_ticket, write_reply), (search_docs, write_reply)]\n# Evidence: \"status of T-1001\" -> classify, lookup_ticket, write_reply\n# \"how do I reset my password\" -> classify, search_docs, write_reply\n# \"hello\" -> classify, safe_reply\n# Cleanup: stop adk web; in-memory sessions are discarded.",
      },
      {
        level: "hard",
        task: "Check three ticket IDs from one message in parallel with a dynamic workflow, and cap it at five IDs whatever the user sends.",
        hint: "Use @node(rerun_on_resume=True), ctx.run_node(..., use_sub_branch=True) and asyncio.gather.",
        solution: "import asyncio, re\nfrom google.adk import Context, Event\nfrom google.adk.workflow import node\n\n@node(rerun_on_resume=True)\nasync def check_all(ctx: Context, node_input):\n    ids = re.findall(r\"T-\\d{4}\", node_input.parts[0].text.upper())[:5]\n    tasks = [ctx.run_node(lookup, node_input=i, use_sub_branch=True) for i in ids]\n    return Event(output={\"tickets\": await asyncio.gather(*tasks)})",
      },
    ],
    faq: [
      {
        q: "Will SequentialAgent stop working?",
        a: "In ADK 2.x it still runs but is marked deprecated in favour of Workflow, with removal planned for a future release. Use Workflow for new code and migrate old code when you touch it.",
      },
      {
        q: "Can an agent be a node in a Workflow?",
        a: "Yes. Put the agent in an edge row like a function. It receives the previous node's output as its input and its reply becomes its output.",
      },
      {
        q: "Do I need graph workflows or dynamic workflows?",
        a: "Use a graph when the steps and branches are known in advance and you want them visible as edges. Use a dynamic workflow when the number of steps depends on data, such as one lookup per ticket ID.",
      },
    ],
  },

  "adk-orchestration/adk-delegation-patterns": {
    plain: [
      "Multi-agent systems sound powerful, so it is tempting to start with a manager agent and a team of specialists. But each agent is another model call, another instruction to maintain and another place where things go wrong. For a small support assistant, one agent with a few good tools is usually the best starting point.",
      "ADK gives you three ways to split work when you do need it. Sub-agents let the model hand the conversation to a specialist. AgentTool lets one agent ask another for an answer and keep control. Or you skip delegation and give one agent more tools.",
      "Delegation earns its place when a specialist needs something different: its own long instructions, a different model, tools the main agent should never see, or a built-in tool such as Google Search grounding that cannot share an agent with other tools.",
      "Whatever you choose, pass as little as possible. A specialist that checks a ticket needs the ticket ID, not the whole chat. Narrow handoffs are cheaper, faster and leak less private information.",
    ],
    deepDive: [
      {
        heading: "Sub-agents and transfer",
        body: "You list specialists in the parent's sub_agents. ADK gives the parent's model a way to transfer control, and it picks a specialist by reading each one's name and description, so descriptions must be precise. In ADK 2.x a sub-agent also has a mode. chat is the default: the specialist talks with the user and control only goes back through another transfer. task lets the specialist ask clarifying questions and return automatically when it calls finish_task; such agents must be leaves without sub-agents of their own. single_turn means no user interaction: it runs, returns its result and may run in parallel. Settings disallow_transfer_to_parent and disallow_transfer_to_peers limit where control can move. Transfers are flexible but harder to test, because the model decides the path.",
        bullets: ["Precise description on every sub-agent", "mode: chat, task or single_turn", "task and single_turn run in their own session branch", "Use disallow_transfer_* flags to fence movement"],
      },
      {
        heading: "AgentTool: ask a specialist and keep control",
        body: "AgentTool(agent=specialist) turns an agent into a tool. The parent's model calls it with a request string, the specialist runs with its own instruction and tools, and its final text comes back to the parent as the tool result. The parent then writes the reply, so the user always talks to one agent and your response format stays in one place. The cost is extra model calls: the specialist needs at least one call, often two if it uses a tool, and the parent needs a call after the result to write the reply. AgentTool is also the documented way to use built-in tools such as Google Search grounding next to your own function tools: put the built-in tool in its own small agent and wrap it.",
        visual: {
          type: "flow",
          title: "Should this be a separate agent?",
          steps: [
            { label: "Different model or long instructions?", detail: "If no, keep it a tool" },
            { label: "Tools the parent must not see?", detail: "Separate agent helps" },
            { label: "Built-in tool that cannot share?", detail: "Wrap it in AgentTool" },
            { label: "Must the specialist chat with the user?", detail: "Yes: sub-agent; no: AgentTool" },
            { label: "Measure calls and latency", detail: "Keep it only if quality improves" },
          ],
        },
      },
      {
        heading: "Keeping handoff context narrow",
        body: "By default an LLM agent sees the conversation history. A specialist rarely needs it. Set include_contents=\"none\" so it only sees its instruction and the current input, such as the request string from AgentTool. Put the few facts it needs in the request itself or in state keys its instruction reads with {key} placeholders. Give the specialist only the tools it needs; a ticket specialist does not need doc search. This cuts tokens, so it cuts cost and latency, and it reduces the chance that private details from earlier in the chat end up in a log or another user's context. It also makes the specialist easy to test alone, because its input is small and fixed.",
        bullets: ["include_contents=\"none\" on specialists", "Request carries IDs, not history", "Minimum tool set per agent"],
      },
      {
        heading: "Counting the extra model calls",
        body: "Count model calls for the same question across designs, because cost and latency scale with them. A single agent with get_ticket_status typically needs two calls: one that requests the tool, one that writes the answer. A coordinator with an AgentTool specialist needs about four: the coordinator calls the specialist, the specialist calls the tool, the specialist answers, and the coordinator writes the reply. A chat-mode transfer needs at least three. A code route in a Workflow needs zero calls to decide. At a few hundred milliseconds to a few seconds per call, doubling the calls is visible to users. You can read the real counts from the trace in adk web, or count them with a small plugin, because the event stream your runner yields does not include the calls a specialist makes behind AgentTool. Compare the counts on the same fixture questions before choosing.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Agent tree for a delegating support assistant",
        root: "support (coordinator)",
        children: [
          { label: "AgentTool: ticket_specialist", children: ["get_ticket_status", "include_contents none"] },
          { label: "AgentTool: web_facts", children: ["google_search only", "Optional, paid"] },
          { label: "Direct tool", children: ["search_docs"] },
          { label: "Direct tool", children: ["create_handoff (dry run)"] },
        ],
      },
    ],
    examples: [
      {
        title: "Same question, two designs, counted",
        explanation: "A small plugin counts every model call in the run, including calls made inside an AgentTool specialist, which the outer event stream does not show. With a scripted fake model, the single agent makes 2 calls and the coordinator version 4 for the same answer.",
        code: {
          lang: "python",
          code: "from google.adk import Runner\nfrom google.adk.plugins import BasePlugin\n\nclass CountModelCalls(BasePlugin):\n    def __init__(self):\n        super().__init__(name=\"count_model_calls\")\n        self.calls = 0\n\n    async def before_model_callback(self, *, callback_context, llm_request):\n        self.calls += 1\n        return None\n\ncounter = CountModelCalls()\nrunner = Runner(app_name=\"support\", agent=coordinator,\n                session_service=session_service, plugins=[counter])",
        },
      },
      {
        title: "A sub-agent that returns automatically",
        explanation: "A single_turn specialist runs without talking to the user and hands its result back to the parent. It runs in its own branch, so it does not see sibling work.",
        code: {
          lang: "python",
          code: "from google.adk import Agent\n\nsummariser = Agent(\n    name=\"ticket_summariser\",\n    model=\"gemini-flash-latest\",\n    description=\"Summarises one ticket's history in two sentences.\",\n    instruction=\"Summarise the ticket history you are given. No advice.\",\n    mode=\"single_turn\",\n)\n\nroot_agent = Agent(name=\"support\", model=\"gemini-flash-latest\",\n                   instruction=\"Delegate ticket summaries to ticket_summariser.\",\n                   tools=[get_ticket_status], sub_agents=[summariser])",
        },
      },
    ],
    cheatSheet: [
      "Default: one agent, few precise tools. Split only after measuring a problem.",
      "AgentTool(agent=x): parent keeps control, gets the result back.",
      "sub_agents + mode: chat (default), task (finish_task), single_turn (no user turns).",
      "include_contents=\"none\" keeps a specialist off the chat history.",
      "Built-in tools like google_search go in their own agent behind AgentTool.",
      "Code routes in a Workflow cost zero model calls.",
      "Compare designs by model calls per fixture question.",
    ],
    quiz: [
      {
        q: "Which design usually needs the fewest model calls for a single ticket question?",
        options: ["Coordinator with AgentTool specialist", "Coordinator with chat-mode sub-agent", "One agent with get_ticket_status as a tool", "Two agents in parallel"],
        answer: 2,
        why: "One agent requests the tool and then answers: about two calls.",
      },
      {
        q: "What does include_contents=\"none\" do on a specialist?",
        options: ["Stops it from receiving earlier conversation history", "Removes its tools", "Hides its output from the parent", "Disables its instruction"],
        answer: 0,
        why: "The agent then works from its instruction and current input only.",
      },
      {
        q: "A sub-agent in chat mode takes over. How does control return to the parent?",
        options: ["After a fixed timeout", "Only through another transfer", "Automatically after one reply", "When the user types exit"],
        answer: 1,
        why: "Chat mode returns control only through an explicit transfer; task and single_turn return automatically.",
      },
      {
        q: "When is a separate agent most justified?",
        options: ["When there are two tools", "When the reply must be polite", "When you want more logs", "When a built-in tool cannot share an agent with your function tools"],
        answer: 3,
        why: "ADK's documented workaround for that limitation is a separate agent behind AgentTool.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a description for a ticket specialist and one for a docs specialist that make it impossible to confuse them.",
        hint: "Say what each handles and what it does not.",
        solution: "ticket_specialist: \"Answers questions about one existing support ticket\n  by its ID, such as T-1234. Does not answer product how-to questions.\"\ndocs_specialist: \"Answers how-to and policy questions from the public\n  product documentation. Does not look up tickets.\"",
      },
      {
        level: "medium",
        task: "Run the single-agent and AgentTool designs on five fixture questions and record model calls, total latency and whether the answer was correct.",
        hint: "Attach the CountModelCalls plugin to the runner and time each run with time.perf_counter.",
        solution: "Table per design: question | model calls | seconds | correct.\nExpected pattern: single agent about 2 calls per ticket question,\nAgentTool design about 4, both correct on easy questions.\nDecision: keep the single agent unless the specialist fixes\na measured quality problem.",
      },
      {
        level: "hard",
        task: "Refactor the ticket specialist so it receives only a ticket ID: no chat history, no doc tools, and a request format enforced in its instruction. Show that a private note from earlier in the chat no longer reaches it.",
        hint: "Set include_contents=\"none\" and inspect the request the specialist's model receives in the adk web trace.",
        solution: "ticket_specialist = Agent(\n    name=\"ticket_specialist\", model=\"gemini-flash-latest\",\n    description=\"Status of one ticket by ID, such as T-1234.\",\n    instruction=\"The request contains one ticket ID. Call get_ticket_status and\"\n                \" answer in one sentence.\",\n    tools=[get_ticket_status], include_contents=\"none\")\n# Evidence: earlier message \"my address is 1 Example Street\" is absent\n# from the specialist's model request in the trace.",
      },
    ],
    faq: [
      {
        q: "Is a multi-agent system more accurate?",
        a: "Not by default. It can help when specialists need very different instructions or tools, but it also adds handoff errors. Measure on the same test questions before deciding.",
      },
      {
        q: "What is the difference between AgentTool and a sub-agent?",
        a: "AgentTool returns a result to the parent, which keeps talking to the user. A chat-mode sub-agent takes over the conversation until control is transferred again.",
      },
      {
        q: "Can I route without a model at all?",
        a: "Yes. In a Workflow, a function node can return a route based on simple rules, such as a ticket ID pattern. That decision costs no model call.",
      },
    ],
  },

  "adk-orchestration/adk-bounded-execution": {
    plain: [
      "A tool-using agent decides its own next step, so it can also decide badly. It might call the same tool again and again, wait forever on a slow system, or keep asking the model for one more try. Each extra step costs money and time while the user waits.",
      "Bounded execution means every run has limits set in code. At most this many model calls. At most this many tool calls. At most this many seconds. Stop after this many failures in a row. These limits do not depend on the model behaving well.",
      "When a limit is reached, the agent must still say something useful. A good fallback is short and honest: I could not check your ticket right now. It never guesses, and it does not show internal error messages.",
      "Some cases need a person. A handoff records what the user asked, what the agent already checked and why it stopped, so a support person can pick it up without asking the user to repeat everything. In this course the handoff is a dry run: you build the record but do not send it to a real system.",
    ],
    deepDive: [
      {
        heading: "Model call caps with RunConfig",
        body: "RunConfig, from google.adk.agents, is passed to runner.run_async for each run. Its max_llm_calls field caps the number of model calls in that run. The default is 500, which suits long research agents, not a support bot. Count what a normal answer needs, for example two to four calls, and set the cap with some headroom, such as six or eight. When a run passes the cap, ADK raises LlmCallsLimitExceededError from google.adk.agents.invocation_context. Your API layer should catch it, log which limit fired, and return the fallback. Setting the value to zero or below removes the cap, which the docs advise against in production. Because the cap applies per run, a new user message starts a fresh count.",
        bullets: ["Default 500: lower it", "Raises LlmCallsLimitExceededError", "Per run, resets each message", "Pair with a tool call budget"],
      },
      {
        heading: "Deadlines and per-step timeouts",
        body: "Set two kinds of time limit. A deadline covers the whole run: wrap the async for loop over runner.run_async in asyncio.timeout(seconds), available from Python 3.11. When it fires, the run is cancelled and you get TimeoutError; events already yielded stay in the session, so the trace shows how far it got. Per-step timeouts protect against one slow dependency: inside tools use asyncio.wait_for, and in Workflow nodes use @node(timeout=...) with an optional RetryConfig. A node timeout raises NodeTimeoutError, and it is retried only if you list NodeTimeoutError in the retry exceptions. The timeout applies to each attempt, so the worst case is roughly attempts times timeout plus backoff delays; make sure that fits inside the request deadline.",
        visual: {
          type: "compare",
          title: "Time limits at two levels",
          columns: [
            { title: "Whole-run deadline", points: ["asyncio.timeout around run_async", "Raises TimeoutError", "Covers model and tools", "Set from your API's response target"] },
            { title: "Per-step timeout", points: ["wait_for in tools, @node(timeout=...) in workflows", "Returns UPSTREAM_TIMEOUT or raises NodeTimeoutError", "Can be retried with RetryConfig", "Applies to each attempt separately"] },
          ],
        },
      },
      {
        heading: "Stopping on repeated failures",
        body: "Retries help with brief glitches but make outages worse. Count consecutive tool errors per run in a temp: state key, in an after_tool_callback that looks at the result's status. Reset the count on success. When it reaches a small number, such as two, make further tool calls return a dict like error_code CIRCUIT_OPEN from your before_tool_callback, and let the instruction tell the agent to apologise and offer a handoff. Empty results deserve the same care: a search that returns no_match twice is a signal to stop searching, not to rephrase forever. Test these paths with fakes that always time out or always return empty, so the fallback is proven before a real outage.",
      },
      {
        heading: "Fallback and human handoff",
        body: "Keep one fallback message per situation, written by people and stored with your copy, not generated by the model under stress. Then build a handoff record: invocation ID, the user's question, ticket and source IDs already checked, the error codes seen and which limit fired. Leave out tokens, internal URLs and unrelated chat history. In this course, a create_handoff tool returns the record with dry_run true and writes nothing; in production a separate, authorised service would create the support case. Tell the user what happens next in plain words. Measure how often each limit fires, because frequent handoffs point to a tool, timeout or instruction that needs fixing.",
        bullets: ["Human-written fallback text", "Handoff: IDs, errors, limit, invocation ID", "No secrets or full history", "Dry run in this course"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "A synthetic timeout ending in a handoff",
        actors: ["User", "API layer", "Agent", "Ticket tool"],
        messages: [
          { from: 0, to: 1, label: "Is T-1001 fixed?" },
          { from: 1, to: 2, label: "run_async with 20 s deadline" },
          { from: 2, to: 3, label: "get_ticket_status(T-1001)" },
          { from: 3, to: 2, label: "UPSTREAM_TIMEOUT (twice)" },
          { from: 2, to: 1, label: "Stops: failure limit reached" },
          { from: 1, to: 0, label: "Fallback reply plus handoff reference" },
        ],
      },
    ],
    examples: [
      {
        title: "A workflow step with timeout and retry",
        explanation: "The ticket lookup node gets two attempts of three seconds each. NodeTimeoutError is listed, so a timeout is retried once; if both attempts time out, the error reaches your API layer, which returns the fallback. jitter=0 makes the delay fixed, which is handy in tests.",
        code: {
          lang: "python",
          code: "from google.adk import Context\nfrom google.adk.workflow import NodeTimeoutError, RetryConfig, node\n\n@node(\n    timeout=3.0,\n    retry_config=RetryConfig(\n        max_attempts=2,\n        initial_delay=0.5,\n        jitter=0,\n        exceptions=[NodeTimeoutError],\n    ),\n)\nasync def lookup_ticket(node_input: dict, ctx: Context) -> dict:\n    return await ticket_store.get(node_input[\"ticket_id\"])",
        },
      },
      {
        title: "A dry-run handoff tool",
        explanation: "The agent calls create_handoff when a limit fires or the user asks for a person. It returns a record and writes nothing. The invocation ID comes from ToolContext, not from the model.",
        code: {
          lang: "python",
          code: "from google.adk.tools import ToolContext\n\ndef create_handoff(summary: str, ticket_ids: list[str], reason: str,\n                   tool_context: ToolContext) -> dict:\n    \"\"\"Prepare a handoff to a human agent. reason: timeout, budget, no_match or user_request.\"\"\"\n    record = {\n        \"invocation_id\": tool_context.invocation_id,\n        \"summary\": summary[:500],\n        \"ticket_ids\": ticket_ids[:5],\n        \"reason\": reason,\n    }\n    return {\"status\": \"ok\", \"dry_run\": True, \"handoff\": record}",
        },
      },
    ],
    cheatSheet: [
      "RunConfig(max_llm_calls=6): default is 500, too high for support bots.",
      "Over the cap: LlmCallsLimitExceededError from google.adk.agents.invocation_context.",
      "Whole-run deadline: async with asyncio.timeout(20) around run_async (Python 3.11+).",
      "Workflow step: @node(timeout=3.0, retry_config=RetryConfig(...)).",
      "NodeTimeoutError is retried only if listed in RetryConfig exceptions.",
      "Count tool failures in temp: state; stop after two in a row.",
      "Fallback text is human-written; never show internal errors.",
      "Handoff = question, IDs checked, error codes, limit fired, invocation ID.",
    ],
    quiz: [
      {
        q: "What is the default value of RunConfig max_llm_calls?",
        options: ["10", "100", "500", "Unlimited"],
        answer: 2,
        why: "The documented default is 500 calls per run.",
      },
      {
        q: "A workflow node has timeout=3.0 and RetryConfig(max_attempts=2) without NodeTimeoutError in exceptions. What happens when the first attempt times out?",
        options: ["The node fails with NodeTimeoutError on the first timeout", "It retries once anyway", "The timeout is ignored", "The whole workflow restarts"],
        answer: 0,
        why: "A timeout is only retried when NodeTimeoutError is listed in the retry exceptions.",
      },
      {
        q: "After asyncio.timeout cancels a run, what remains in the session?",
        options: ["Nothing, the session is deleted", "Only the user message", "A copy of the fallback reply", "The events produced before the deadline"],
        answer: 3,
        why: "Cancellation stops further events, but those already yielded have been appended to the session.",
      },
      {
        q: "Which item should not go into a handoff record?",
        options: ["The ticket IDs already checked", "The user's access token", "The limit that fired", "The invocation ID"],
        answer: 1,
        why: "Secrets never belong in handoff records or logs.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Pick limits for the support assistant: max model calls, max tool calls, deadline and failure limit. Justify each in one line.",
        hint: "Start from what a normal answer uses and add a little headroom.",
        solution: "max_llm_calls = 6: normal answers use 2 to 4 calls.\ntool budget = 3: one lookup plus a retry and one doc search.\ndeadline = 20 s: our API promises a reply within 25 s.\nfailure limit = 2: a second error in a row means an outage, not a glitch.",
      },
      {
        level: "medium",
        task: "Make a fake ticket store that always sleeps 10 seconds, run the agent with a 2-second tool timeout and a 20-second deadline, and confirm the user gets the fallback with a handoff.",
        hint: "Inject the slow fake with the tool factory from the contract tests topic and watch the events in adk web or your test.",
        solution: "Setup: make_ticket_tool(SlowStore(), timeout_s=2.0); failure limit 2.\nRun: ask \"Is T-1001 fixed?\".\nEvidence: two function responses with UPSTREAM_TIMEOUT,\nthen create_handoff with reason timeout and dry_run true,\nand a final reply in under 20 seconds with the fallback text.\nCleanup: switch back to the normal fake store.",
      },
      {
        level: "hard",
        task: "Write a pytest test that proves max_llm_calls stops a looping agent: use a scripted fake model that always requests the same tool, and assert the API layer returns the fallback.",
        hint: "Subclass BaseLlm with a generate_content_async that always yields a function call, then run answer() with max_llm_calls=3.",
        solution: "class LoopingLlm(BaseLlm):\n    async def generate_content_async(self, llm_request, stream=False):\n        call = types.FunctionCall(name=\"get_ticket_status\", args={\"ticket_id\": \"T-1001\"})\n        yield LlmResponse(content=types.Content(role=\"model\", parts=[types.Part(function_call=call)]))\n\nasync def test_cap_triggers_fallback(make_runner):\n    agent = Agent(name=\"s\", model=LoopingLlm(model=\"fake\"), tools=[get_ticket_status])\n    runner, session = await make_runner(agent)\n    reply = await answer(runner, \"user-a\", session.id, user_msg(\"T-1001?\"))\n    assert reply == FALLBACK",
      },
    ],
    faq: [
      {
        q: "Does ADK have a built-in tool call limit?",
        a: "The documented run-level cap is max_llm_calls for model calls. For tool calls, count them yourself in a before_tool_callback, as shown in the contract tests topic.",
      },
      {
        q: "How do I cancel a run in Python?",
        a: "Cancel the asyncio task or wrap the loop in asyncio.timeout. The ADK cancellation page currently documents the TypeScript abort signal; in Python, standard asyncio cancellation stops the run and keeps the events already produced.",
      },
      {
        q: "Should the agent retry after a timeout?",
        a: "Once, at most, for a step that is safe to repeat, such as a read-only lookup. After that, stop and fall back, so a slow system does not get even more traffic.",
      },
    ],
  },
};

export default extra;
