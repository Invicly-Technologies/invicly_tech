import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "adk-foundations/adk-agent-or-workflow": {
    plain: [
      "When people hear about AI agents, they often want one for everything. But an agent is only one of three common shapes. The simplest is a single model call: you send a prompt and get one answer back. The next is a workflow: your own code runs fixed steps in a fixed order, and some steps may call a model. The third is an agent: the model itself decides which tools to call and when to stop.",
      "Each step up gives more flexibility and costs more. An agent that looks up a ticket needs at least two model calls: one to ask for the tool and one to write the answer from the tool's result. Every call adds waiting time and tokens, which are the units model providers charge for. More decisions made by the model also means more ways for the answer to change from one run to the next.",
      "A good rule is to choose the least autonomous shape that still meets the requirement. If you can write the steps down in advance, use a workflow. If the task needs no outside data, try one model call. Use an agent when requests vary so much that you cannot list the lookups ahead of time.",
      "In this path you build a support assistant that answers from product docs and reads ticket status. Some questions need the docs, some need a ticket, some need both, and some need neither. That variety is why an agent can be justified here. You will still compare it with a workflow version in the capstone.",
    ],
    deepDive: [
      {
        heading: "Reliability versus autonomy",
        body: "Reliability means the system gives a correct, safe answer in the same way each time. Autonomy means the model chooses the path. The two pull against each other. With a workflow, a test that passes today passes tomorrow because the path cannot change; only the model's wording varies. With an agent, the model may pick a different tool, pass different arguments or call a tool twice, so you need more tests and hard limits.\n\nThis does not make agents bad. It means autonomy is a cost you pay for flexibility, and you should be able to say what you get for it. A useful test is to write down five real requests and the steps each needs. If every list is the same, autonomy buys nothing.",
        bullets: ["Workflow: fixed path, easy to test, rigid", "Agent: flexible path, needs limits and evaluation", "Hybrid: a workflow where one step is a small agent"],
      },
      {
        heading: "Estimating cost and latency per shape",
        body: "You can estimate cost before writing code. Count model calls per request and the tokens each call sends and receives. A single call sends the prompt once. A workflow sends one prompt per model step, but each prompt can be small because your code passes only what that step needs. An agent resends the instructions, the conversation history and every tool result on each step, so input tokens grow with every tool call.\n\nLatency follows the same pattern. If one model call takes about 1 second and a tool takes 200 ms, an agent with two tool calls in sequence waits for three model calls and two tools: around 3.4 seconds. A workflow can run independent lookups in parallel and finish with one model call. These numbers are illustrative; measure your own in traces.",
        visual: {
          type: "layers",
          title: "What one agent step sends to the model",
          layers: [
            { label: "Instructions", detail: "Sent on every step" },
            { label: "Tool declarations", detail: "Names, parameters and descriptions" },
            { label: "Conversation history", detail: "Grows each turn" },
            { label: "Tool results so far", detail: "Grows each tool call" },
            { label: "New user message", detail: "Small compared with the rest" },
          ],
        },
      },
      {
        heading: "Spotting unnecessary autonomy",
        body: "Some warning signs show that an agent is the wrong choice. The agent always calls the same tool first. The instructions say things like \"always call X, then Y\". The tool list has only one tool. The output must follow strict business rules, such as a refund policy, that code can apply exactly. In each case, move the fixed part into code and keep the model for the part that truly needs language skills, such as summarising or wording a reply.\n\nThe reverse also happens: a workflow with many if-else branches trying to guess what the user wants. When the branching keeps growing, a small agent with two or three well-described tools may be simpler.",
        bullets: ["Same first tool every time: make it a workflow step", "Strict rules: apply them in code", "Exploding branches: consider a small agent"],
      },
      {
        heading: "How ADK maps to the three shapes",
        body: "ADK covers all three. An LlmAgent (also exported as Agent) with no tools is effectively a single model call with session history. Workflow agents such as SequentialAgent, ParallelAgent and LoopAgent run sub-agents in a fixed pattern, and ADK 2.x adds graph workflows, where agents, tools and functions run as nodes connected by edges. An LlmAgent with tools is the classic tool-using agent. Because they share the same runner, sessions and events, you can start with one shape and change it later without rewriting your serving or test code.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Signals that point to each shape",
        root: "Requirement",
        children: [
          { label: "Single model call", children: ["No outside data", "One transformation", "Strict latency budget"] },
          { label: "Workflow", children: ["Steps known in advance", "Business rules in code", "Must be repeatable"] },
          { label: "Agent", children: ["Requests vary widely", "Lookups depend on the question", "Can tolerate extra calls"] },
        ],
      },
    ],
    examples: [
      {
        title: "Summarise a support ticket thread",
        explanation: "Requirement: given the full text of one ticket thread, write a three-line summary for the next support engineer. Step 1: list the inputs. The text is already provided, so no lookup is needed. Step 2: list the steps. There is one: summarise. Step 3: choose. A single model call fits; an agent would add a planning call and nothing else. Step 4: record the decision: single call, because the input is complete and the output is one transformation.",
      },
      {
        title: "Answer free-form customer questions",
        explanation: "Requirement: answer questions about product features and ticket status. Step 1: sample five questions. Two need docs only, one needs a ticket only, one needs both, one needs neither. Step 2: try a workflow that always fetches docs and the ticket. It wastes a lookup on most requests and needs a ticket ID that many messages lack. Step 3: choose an agent with two read-only tools and a cap on tool calls. Step 4: record it and plan to compare with a router workflow later.",
        code: {
          lang: "text",
          code: "Decision: tool-using agent (2 read-only tools, max 4 tool calls)\nReason: lookups depend on the question; 3 of 5 sample requests\nneed a different set of tools.\nRevisit: if traces show the same tool first in over 90% of runs.",
        },
      },
    ],
    cheatSheet: [
      "Pick the least autonomous shape that meets the requirement",
      "Single call: no lookups, one transformation, lowest cost",
      "Workflow: steps known in advance; code decides the order",
      "Agent: the model chooses tools; add limits, traces and evaluation",
      "Each tool call adds at least one more model call",
      "Agent input tokens grow with history and every tool result",
      "Same first tool every run? Move that step into code",
    ],
    quiz: [
      {
        q: "Which requirement is best served by a single model call?",
        options: ["Translate a provided paragraph into French", "Find the right policy document and then the right ticket", "Retry a failing tool until it works", "Choose between five tools based on the question"],
        answer: 0,
        why: "All the input is provided and there is one transformation, so no tool or workflow is needed.",
      },
      {
        q: "Why does a tool-using agent usually have higher latency than a workflow doing the same lookups?",
        options: ["Tools are slower inside agents", "The model must be called again after each tool result", "Agents cannot use the network", "Workflows skip the model completely"],
        answer: 1,
        why: "The agent waits for a model call to request each tool and another to use its result.",
      },
      {
        q: "Traces show the agent calls get_order first on every request. What should you consider?",
        options: ["Add more tools", "Raise the model temperature", "Move the get_order step into a fixed workflow step", "Remove the instructions"],
        answer: 2,
        why: "A step that always happens does not need the model to decide it.",
      },
      {
        q: "Which ADK building block runs sub-agents in a fixed order?",
        options: ["LoopAgent", "ParallelAgent", "InMemoryRunner", "SequentialAgent"],
        answer: 3,
        why: "SequentialAgent runs its sub-agents one after another in the listed order.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each requirement, choose a shape and give one reason: (a) classify an email as billing or technical, (b) look up an order and then a shipment for every request, (c) answer open questions that may need docs, orders or neither.",
        hint: "Ask whether the steps are known in advance and whether outside data is needed.",
        solution: "(a) Single model call: input is complete, one label out.\n(b) Workflow: the same two lookups every time.\n(c) Agent: the needed lookups depend on the question.",
      },
      {
        level: "medium",
        task: "Estimate model calls and rough latency for an agent that calls two tools in sequence, assuming 1 s per model call and 0.2 s per tool. Then estimate a workflow that runs both tools in parallel and makes one model call.",
        hint: "Count one model call before each tool and one after the last tool.",
        solution: "Agent: 3 model calls + 2 tools in sequence\n= 3 x 1.0 + 2 x 0.2 = 3.4 s\nWorkflow: tools in parallel (0.2 s) + 1 model call (1.0 s)\n= about 1.2 s",
      },
      {
        level: "hard",
        task: "Write a one-page shape decision for the support assistant in this path: requirement, five sample requests with the lookups each needs, the chosen shape, the limits you will set, and the signal that would make you switch.",
        hint: "Use synthetic ticket IDs such as T-1001 and keep each request to one line.",
        solution: "Requirement: answer product and ticket questions, read-only.\nSamples: docs only (2), ticket only (1), both (1), neither (1).\nShape: one LlmAgent with search_docs and get_ticket_status.\nLimits: max 4 tool calls, 20 s per turn, unknown -> say so.\nSwitch signal: same tool first in >90% of traced runs,\nor eval shows wrong tool choice above 5%.",
      },
    ],
    faq: [
      {
        q: "Is an agent always better than a workflow?",
        a: "No. An agent is more flexible but slower, costlier and harder to test. Use one only when the steps truly depend on the request.",
      },
      {
        q: "Can I mix workflows and agents in ADK?",
        a: "Yes. A workflow can include an LLM agent as one step, and ADK 2.x graph workflows let agents, tools and plain functions be nodes in the same graph.",
      },
      {
        q: "How do I know my cost estimate is right?",
        a: "Treat it as a starting guess, then read token counts and timings from real traces of representative requests and update it.",
      },
    ],
  },

  "adk-foundations/adk-python-setup": {
    plain: [
      "ADK, the Agent Development Kit, is Google's open-source framework for building agents. For Python you install a package called google-adk. Because the framework changes quickly, this path pins one exact version, 2.15.1, released in November 2026. Pinning means your code, the docs you read and the examples here all describe the same behaviour.",
      "You install it inside a virtual environment, a private folder of packages for one project. That keeps ADK and its many dependencies away from other projects on your machine. Version 2.15.1 needs Python 3.11 or newer, so check python3 --version first.",
      "The model needs a credential, usually a Gemini API key from Google AI Studio. The key goes in a file named .env next to your agent code. ADK reads that file when it starts. The .env file must never be committed to Git, because anyone with the key can spend your quota.",
      "ADK finds your agent by convention. An agent is a Python package, which is a folder with an __init__.py file, containing agent.py with a variable named root_agent. The adk create command writes this layout for you. Then adk run lets you chat in the terminal and adk web opens a local browser page for chatting and inspecting events.",
    ],
    deepDive: [
      {
        heading: "Prerequisites and installing a pinned release",
        body: "You need Python 3.11 or newer, pip, a terminal and Git. A Gemini API key is optional for this module, because the next topic shows a fake model that needs no key. Create a project folder, make a virtual environment and install the exact version. Write the same pin into requirements.txt so teammates and CI get the same release.\n\nAfter installing, confirm the version with adk --version. If it prints something else, your shell may be using a different Python; activate the environment again. Expected evidence: adk --version prints 2.15.1 and adk --help lists commands such as create, run, web, api_server and eval.\n\nCleanup is simple: deactivate and delete the .venv folder. Nothing is installed system-wide.",
        bullets: ["python3 -m venv .venv, then activate it", "pip install google-adk==2.15.1", "Add google-adk==2.15.1 to requirements.txt", "Database sessions need the extra: google-adk[db]==2.15.1"],
      },
      {
        heading: "Keeping credentials out of source",
        body: "adk create writes a .env file inside the agent folder and also writes a .gitignore that lists .env. Check that line exists before your first commit, and add .env to the repository's top-level .gitignore as well. For a Gemini API key the file needs GOOGLE_API_KEY. For Google Cloud's Gemini Enterprise Agent Platform (formerly Vertex AI) you set GOOGLE_GENAI_USE_ENTERPRISE=1, GOOGLE_CLOUD_PROJECT and GOOGLE_CLOUD_LOCATION and sign in with gcloud auth application-default login instead of a key.\n\nCommit a .env.example with placeholder values so others know which variables exist. If a real key ever reaches Git, deleting the file is not enough: revoke or rotate the key, because it stays in history.",
        bullets: ["GOOGLE_API_KEY=YOUR_KEY for the Gemini API", "GOOGLE_GENAI_USE_ENTERPRISE=1 for Agent Platform", "Commit .env.example, never .env", "Leaked key: rotate it, then clean history"],
      },
      {
        heading: "The agent package layout",
        body: "adk create support_agent makes a folder with four files: agent.py, __init__.py, .env and .gitignore. __init__.py contains from . import agent, so importing the package loads your agent. agent.py defines root_agent, an Agent with a name, a model, a description and an instruction. The name must be a valid identifier, such as support or ticket_helper.\n\nThe parent folder is the agents directory. adk web scans it and lists each package it finds, which is why you run the command from the parent, not from inside the package. Keep tools, fixtures and tests in separate modules next to agent.py so the file stays short.",
        visual: {
          type: "sequence",
          title: "What adk web does on start",
          actors: ["You", "adk web", "Agent package"],
          messages: [
            { from: 0, to: 1, label: "adk web in the parent folder" },
            { from: 1, to: 2, label: "Load .env for the agent" },
            { from: 1, to: 2, label: "Import package, read root_agent" },
            { from: 1, to: 0, label: "Serve UI on localhost:8000" },
            { from: 0, to: 1, label: "Pick the agent, send a message" },
          ],
        },
      },
      {
        heading: "adk run and adk web",
        body: "adk run support_agent starts a chat loop in the terminal. Useful flags include --in_memory to avoid saving sessions, --jsonl for structured output and --save_session to write the session to a file. adk web starts a local server on 127.0.0.1:8000; pick the agent in the top-left list. By default it stores sessions in a SQLite file under the agent's .adk folder, so conversations survive restarts. Add .adk/ to .gitignore.\n\nBoth are development tools. adk web has no login and is for debugging only. For serving real users you will use adk api_server or your own FastAPI app in a later module.",
      },
      {
        heading: "Names that changed from older examples",
        body: "Many blog posts and samples were written for ADK 1.x. ADK 2.0 reached general availability on 19 May 2026 and moved execution to a graph-based workflow runtime. Watch for these differences. Custom agents that subclass BaseAgent and override _run_async_impl no longer drive execution in 2.x; use callbacks or workflows instead. Events gained node_info and output fields, which matters if you stored events in fixed database columns. Docs and the adk create template now use GOOGLE_GENAI_USE_ENTERPRISE, while older samples use GOOGLE_GENAI_USE_VERTEXAI; the client still reads the old name, but the new one wins if both are set. The docs moved to adk.dev from the older google.github.io address.",
        bullets: ["ADK 2.0 GA: 19 May 2026", "BaseAgent._run_async_impl overrides are ignored in 2.x", "Events have node_info and output", "Stay on 1.x only if you must: google-adk~=1.0"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Gemini API key versus Agent Platform credentials",
        columns: [
          { title: "Gemini API key", points: ["Create in Google AI Studio", "GOOGLE_API_KEY in .env", "Fastest way to start", "Free tier with rate limits"] },
          { title: "Agent Platform (formerly Vertex AI)", points: ["Needs a Google Cloud project with billing", "GOOGLE_GENAI_USE_ENTERPRISE=1", "Project and location variables", "Uses application default credentials"] },
        ],
      },
    ],
    examples: [
      {
        title: "Scaffolding and running the support agent",
        explanation: "Step 1: create and activate a virtual environment. Step 2: install the pinned release. Step 3: run adk create and answer the prompts, or pass --model and --api_key. Step 4: open agent.py and set a clear instruction. Step 5: run adk run support_agent and ask a question. Expected evidence: the terminal shows your message and the agent's reply. Cleanup: press Ctrl+C, then delete the .adk folder if you want to discard saved sessions.",
        code: {
          lang: "bash",
          code: "mkdir adk-support && cd adk-support\npython3 -m venv .venv && source .venv/bin/activate\npip install google-adk==2.15.1\nadk --version                      # 2.15.1\nadk create support_agent\nls -a support_agent                # .env .gitignore __init__.py agent.py\nadk run support_agent",
        },
      },
      {
        title: "The minimal agent.py",
        explanation: "This file is all ADK needs. The model string uses the alias from the ADK docs; replace it with the model your account offers. The instruction says what the agent is for and what to do when it does not know, which matters more than any other setting at this stage.",
        code: {
          lang: "python",
          code: "from google.adk.agents import Agent\n\nroot_agent = Agent(\n    name=\"support\",\n    model=\"gemini-flash-latest\",\n    description=\"Answers questions about the Contoso Notes app.\",\n    instruction=(\n        \"You answer questions about Contoso Notes. \"\n        \"If you do not know, say so and suggest contacting support.\"\n    ),\n)",
        },
      },
    ],
    cheatSheet: [
      "pip install google-adk==2.15.1 (needs Python 3.11+)",
      "adk create NAME writes agent.py, __init__.py, .env and .gitignore",
      "agent.py must define root_agent",
      "adk run NAME from the parent folder; adk web --port 8000 for the browser UI",
      "GOOGLE_API_KEY in .env; never commit .env",
      "Agent Platform: GOOGLE_GENAI_USE_ENTERPRISE=1, GOOGLE_CLOUD_PROJECT, GOOGLE_CLOUD_LOCATION",
      "adk web keeps sessions in the agent folder under .adk/session.db; add .adk/ to .gitignore",
    ],
    quiz: [
      {
        q: "Where must you run adk web so it lists your support_agent package?",
        options: ["Inside support_agent/", "In the folder that contains support_agent/", "In the .venv folder", "Anywhere, it scans the whole disk"],
        answer: 1,
        why: "adk web treats the current folder as the agents directory and lists packages inside it.",
      },
      {
        q: "Which variable does adk run look for in agent.py?",
        options: ["app", "agent", "main_agent", "root_agent"],
        answer: 3,
        why: "ADK's CLI loads the root_agent variable as the entry agent.",
      },
      {
        q: "A real API key was committed and pushed. What is the first thing to do?",
        options: ["Rotate or revoke the key", "Delete .env in a new commit", "Make the repository private", "Rename the variable"],
        answer: 0,
        why: "The key is already in history and possibly copied; only rotating it stops misuse.",
      },
      {
        q: "An ADK 1.x tutorial overrides _run_async_impl in a BaseAgent subclass. What happens in 2.15.1?",
        options: ["It raises an import error", "It works the same", "The override no longer drives execution", "It runs twice"],
        answer: 2,
        why: "In 2.x BaseAgent is a graph node and that override is ignored; move logic to callbacks or workflows.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a virtual environment, install google-adk 2.15.1 and confirm the version and available commands.",
        hint: "adk --version and adk --help.",
        solution: "python3 -m venv .venv && source .venv/bin/activate\npip install google-adk==2.15.1\nadk --version     # expect 2.15.1\nadk --help        # create, run, web, api_server, eval ...",
      },
      {
        level: "medium",
        task: "Scaffold support_agent, prove that .env is ignored by Git, and add a .env.example with placeholders.",
        hint: "git check-ignore -v prints the rule that ignores a file.",
        solution: "git init && adk create support_agent\ngit check-ignore -v support_agent/.env   # shows the matching rule\nprintf 'GOOGLE_API_KEY=<your-key>\\n' > support_agent/.env.example\ngit add support_agent && git status      # .env not listed",
      },
      {
        level: "hard",
        task: "Run the agent in both adk run and adk web, then find where adk web saved the session and delete it to reset.",
        hint: "Look under the agent folder for a hidden directory created by adk web.",
        solution: "adk run support_agent --in_memory     # nothing saved\nadk web --port 8000                   # chat once, then Ctrl+C\nls support_agent/.adk                 # session.db, artifacts/\nrm -rf support_agent/.adk             # reset local sessions\necho '.adk/' >> .gitignore",
      },
    ],
    faq: [
      {
        q: "Do I need a paid Google Cloud account?",
        a: "No. A Gemini API key from Google AI Studio has a free tier, and the next topic shows a fake model that needs no key at all.",
      },
      {
        q: "Why pin 2.15.1 instead of installing the latest?",
        a: "ADK releases often, and minor versions sometimes change behaviour. Pinning keeps your code matching the docs you read until you choose to upgrade.",
      },
      {
        q: "Can I use adk web in production?",
        a: "No. It is a development and debugging tool with no authentication. Serve real users through adk api_server or your own API layer.",
      },
    ],
  },

  "adk-foundations/adk-first-interaction": {
    plain: [
      "When you type a message to an ADK agent, a lot happens before the reply appears. The runner, ADK's engine, loads your session, which is the record of this conversation. It adds your message, builds a request for the model from the agent's instructions and the history, and sends it.",
      "The model can reply in two ways. It can write text, which becomes the answer. Or it can ask to call a tool, such as get_ticket_status with a ticket ID. ADK runs the tool, adds its result to the history and calls the model again so it can write an answer from the result.",
      "Every step is saved as an event. An event records who wrote it, what it contained and any changes it made, such as updates to state. The list of events is the full story of the request. adk web shows this list, and you can click any event to see its details.",
      "Real models give slightly different answers each time and cost money per call. While learning, it helps to swap in a fake model that always returns the same scripted reply. Then you can study the flow of events, write tests and run them offline for free.",
    ],
    deepDive: [
      {
        heading: "Writing instructions that steer behaviour",
        body: "The instruction is the agent's standing guidance. Good instructions state the job, the audience, which tool to use for which kind of question, what to do when data is missing and the format of the answer. They do not try to enforce security; that belongs in code. Keep them short and concrete.\n\nInstructions can include state values with braces. {topic} inserts the value of the topic key from session state and fails if it is missing; {user:tier?} with a question mark inserts it only if present. Use this to give context such as the user's plan without rebuilding the prompt yourself.",
        bullets: ["Say when to call each tool", "Say what to do when nothing matches", "Specify the answer format", "{key?} inserts optional state values", "Security rules go in code, not instructions"],
      },
      {
        heading: "Following the request through the runtime",
        body: "The runner is the coordinator for one invocation, which is everything triggered by one user message. It appends your message as an event, then runs the agent. The agent builds an LLM request with the instruction, tool declarations and history and calls the model. Each model response becomes an event. If it contains function calls, ADK runs the tools and records a function response event, then loops back to the model. The loop ends when the model returns text with no further calls.\n\nEach yielded event is first saved to the session by the session service, so the stored history and what you see always match. All events from one invocation share an invocation_id, which makes them easy to group in logs.",
        visual: {
          type: "cycle",
          title: "The agent loop inside one invocation",
          steps: [
            { label: "Build request", detail: "Instruction, tools, history" },
            { label: "Call model", detail: "Text or function calls" },
            { label: "Run tools", detail: "Only if calls were requested" },
            { label: "Record events", detail: "Saved to the session" },
          ],
        },
      },
      {
        heading: "Reading events in the web UI",
        body: "In adk web, each message you send produces a run of events in the side panel. Click one to see its content and actions: the text, a function call with its arguments, or a function response with the tool's output. The trace view shows timing for the model and tool steps, which helps you spot slow tools. The state view shows session state after each step.\n\nWhen reading a run, check three things. Did the model call the tool you expected, with the right arguments? Did the tool return what you expected? Did the final answer use the tool result correctly? Most early bugs are one of these three.",
        bullets: ["Function call: tool name and arguments", "Function response: what the tool returned", "Final text: what the user sees", "Trace: how long each step took"],
      },
      {
        heading: "Finding the final response in code",
        body: "In code, runner.run_async yields events as they happen. Call event.is_final_response() on each one. It returns true when the event has no function calls, no function responses and is not a partial streaming chunk, or in a few special cases such as a tool that asks to skip summarisation. When several agents take part, each can produce its own final response, so also check event.author when you care which one spoke.\n\nThe user's own message is stored in the session but not yielded by default. A request with one tool call therefore yields three events: the function call, the function response and the final text.",
      },
      {
        heading: "Swapping in a fake model",
        body: "The model parameter of an Agent accepts either a model name or a BaseLlm instance. Subclass BaseLlm, implement the async generator generate_content_async, and yield LlmResponse objects. A scripted fake can look at the last content in the request: if it is a tool result, answer from it; otherwise request the tool. That one class lets you test the whole loop, including tool calls, without a key.\n\nFakes do not test answer quality; they test plumbing. Later modules add live-model checks for quality. Keep both: fast fakes on every commit, live checks on a schedule.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Events yielded for one tool-using request",
        steps: [
          { label: "Function call", detail: "author: support, get_ticket_status" },
          { label: "Function response", detail: "Tool output as data" },
          { label: "Final text", detail: "is_final_response() is true" },
        ],
      },
    ],
    examples: [
      {
        title: "Running an agent from Python and printing events",
        explanation: "This script runs the agent with an in-memory runner and prints each event. Expected evidence with a real or scripted tool-using model: a line with the function call, a line with the response, then a line marked final with the answer. The session lives in memory, so nothing needs cleanup.",
        code: {
          lang: "python",
          code: "import asyncio\nfrom google.adk.runners import InMemoryRunner\nfrom google.genai import types\nfrom support_agent.agent import root_agent\n\nasync def main():\n    runner = InMemoryRunner(agent=root_agent, app_name=\"support_app\")\n    s = await runner.session_service.create_session(app_name=\"support_app\", user_id=\"user-a\")\n    msg = types.Content(role=\"user\", parts=[types.Part(text=\"Status of T-1001?\")])\n    async for ev in runner.run_async(user_id=\"user-a\", session_id=s.id, new_message=msg):\n        print(ev.author, ev.get_function_calls(), ev.is_final_response())\n        if ev.is_final_response():\n            print(\"ANSWER:\", ev.content.parts[0].text)\n\nasyncio.run(main())",
        },
      },
      {
        title: "A scripted fake model that calls a tool",
        explanation: "This fake asks for get_ticket_status on the first step and answers from the tool result on the second. Use it with an agent that has the tool registered. It proves the loop works end to end: tool requested, tool run, answer written, all without network access.",
        code: {
          lang: "python",
          code: "from google.adk.models import BaseLlm, LlmResponse\nfrom google.genai import types\n\nclass ScriptedLlm(BaseLlm):\n    model: str = \"scripted\"\n\n    async def generate_content_async(self, llm_request, stream=False):\n        last = llm_request.contents[-1].parts[0]\n        if last.function_response:\n            r = last.function_response.response\n            part = types.Part(text=f\"Ticket {r['ticket_id']} is {r['status']}.\")\n        else:\n            call = types.FunctionCall(name=\"get_ticket_status\", args={\"ticket_id\": \"T-1001\"})\n            part = types.Part(function_call=call)\n        yield LlmResponse(content=types.Content(role=\"model\", parts=[part]))",
        },
      },
    ],
    cheatSheet: [
      "One user message = one invocation; its events share an invocation_id",
      "event.is_final_response(): no function calls, no responses, not partial",
      "event.get_function_calls() non-empty: the model asked for a tool",
      "run_async yields agent events; the user message is stored but not yielded by default",
      "Instruction templating: {key} required, {key?} optional",
      "Fake model: subclass BaseLlm, implement generate_content_async, yield LlmResponse",
    ],
    quiz: [
      {
        q: "The first event after your message contains a function call. What does that mean?",
        options: ["The run failed", "The model asked ADK to run a tool", "The answer is ready", "The session was reset"],
        answer: 1,
        why: "A function call event is the model's request for a tool; the answer comes later.",
      },
      {
        q: "Which event should a chat UI display as the answer?",
        options: ["The first event", "Any event with text", "The event where is_final_response() is true", "The function response event"],
        answer: 2,
        why: "is_final_response() filters out tool calls, tool results and partial chunks.",
      },
      {
        q: "Your instruction contains {topic} and the session has no topic key. What happens?",
        options: ["An error is raised", "The braces are sent literally", "topic is replaced with None", "ADK asks the user for a topic"],
        answer: 0,
        why: "A missing required key raises an error; write {topic?} to make it optional.",
      },
      {
        q: "What does a scripted fake model not test?",
        options: ["That tools are called with the right names", "That events are recorded", "That the final answer is extracted", "How well a real model answers"],
        answer: 3,
        why: "A fake returns fixed text, so answer quality needs separate live-model checks.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Improve this instruction: \"You are helpful.\" for an agent with one tool, get_ticket_status.",
        hint: "Say the job, when to use the tool and what to do when data is missing.",
        solution: "\"You answer questions about Contoso Notes support tickets.\nUse get_ticket_status when the user gives a ticket ID like T-1001.\nIf there is no ticket ID, ask for it.\nIf the tool returns not_found, say you could not find the ticket.\nAnswer in two sentences or fewer.\"",
      },
      {
        level: "medium",
        task: "Run the agent once in adk web with a question that needs the tool. Write down the author, type and content of each event you see.",
        hint: "Click each event in the side panel; look for function call and function response details.",
        solution: "1. user: text \"Status of T-1001?\"\n2. support: function_call get_ticket_status {ticket_id: T-1001}\n3. support: function_response {ticket_id: T-1001, status: open}\n4. support: text \"Ticket T-1001 is open.\" (final response)",
      },
      {
        level: "hard",
        task: "Write a pytest test that runs the agent with the scripted fake model and asserts the tool was called once and the final answer mentions the ticket ID.",
        hint: "Collect events from run_async into a list, then inspect function calls and the final response.",
        solution: "async def test_ticket_flow(agent_with_fake):\n    r = InMemoryRunner(agent=agent_with_fake, app_name=\"t\")\n    s = await r.session_service.create_session(app_name=\"t\", user_id=\"u\")\n    msg = types.Content(role=\"user\", parts=[types.Part(text=\"T-1001?\")])\n    evs = [e async for e in r.run_async(user_id=\"u\", session_id=s.id, new_message=msg)]\n    calls = [c for e in evs for c in e.get_function_calls()]\n    assert [c.name for c in calls] == [\"get_ticket_status\"]\n    final = [e for e in evs if e.is_final_response()][-1]\n    assert \"T-1001\" in final.content.parts[0].text",
      },
    ],
    faq: [
      {
        q: "Why does my agent answer without calling the tool?",
        a: "Usually the instruction or the tool's docstring does not make clear when to use it. Check the function call events; if there are none, the model chose not to call it.",
      },
      {
        q: "Is there a quick way to test without writing a runner loop?",
        a: "Yes. InMemoryRunner has an async run_debug method that takes one or more messages and returns the events, which is handy in notebooks and quick scripts.",
      },
      {
        q: "Does a fake model replace evaluation?",
        a: "No. It checks plumbing such as tool calls and event handling. Answer quality needs evaluation with a real model, covered in a later module.",
      },
    ],
  },
};

export default extra;
