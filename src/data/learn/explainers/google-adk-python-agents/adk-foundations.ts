import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "adk-foundations/adk-agent-or-workflow": {
    summary:
      "Not every AI feature needs an agent. A single model call suits one well-defined transformation, a deterministic workflow suits steps you already know in advance, and a tool-using agent suits requests where the model must decide which lookups to make. Picking the simplest shape that meets the requirement keeps the system cheaper, faster and easier to test.",
    analogy:
      "A model call is a vending machine, a workflow is an assembly line, and an agent is a shop assistant who decides which shelves to check.",
    visuals: [
      {
        type: "compare",
        title: "Three shapes for the same support request",
        columns: [
          {
            title: "Single model call",
            points: ["One prompt in, one answer out", "Lowest latency and cost", "Easy to test with fixtures", "Cannot look anything up by itself"],
          },
          {
            title: "Deterministic workflow",
            points: ["Your code fixes the order of steps", "Each step can call a model or a tool", "Same path every time", "Breaks when requests vary a lot"],
          },
          {
            title: "Tool-using agent",
            points: ["Model chooses tools at run time", "Handles varied requests", "More model calls per request", "Needs limits, traces and evaluation"],
          },
        ],
      },
      {
        type: "flow",
        title: "Choosing the shape",
        steps: [
          { label: "Write the requirement", detail: "Inputs, outputs, data needed" },
          { label: "Fixed steps known?", detail: "If yes, a workflow is enough" },
          { label: "Needs outside data?", detail: "If no, try one model call" },
          { label: "Model must choose lookups?", detail: "Only then use an agent" },
          { label: "Record the decision", detail: "One line with the reason" },
        ],
      },
    ],
    keyPoints: [
      "Start with the simplest shape that meets the requirement and only add autonomy when it pays for itself.",
      "Each extra model call adds cost, latency and another place where the answer can vary.",
      "Workflows give repeatable paths; agents give flexibility at the price of predictability.",
      "ADK supports all three: a plain LLM agent with no tools, workflow agents and graph workflows, and tool-using agents.",
      "Write the shape decision down so later reviewers can check it against real traces.",
    ],
    terms: [
      { term: "Model call", meaning: "One request to a language model that returns one response, with no tool use." },
      { term: "Workflow", meaning: "A fixed sequence or graph of steps decided by your code, not by the model." },
      { term: "Agent", meaning: "A model that can decide to call tools and act on their results within limits you set." },
      { term: "Autonomy", meaning: "How much the model, rather than your code, decides what happens next." },
      { term: "Latency", meaning: "Time from the user's request to the final answer." },
    ],
    pitfalls: [
      "Building an agent for a task with one fixed lookup, which adds model calls and no benefit.",
      "Judging the shape on a demo prompt instead of on the full range of real requests.",
      "Forgetting that tool results are sent back to the model, which adds input tokens on every step.",
    ],
    check: [
      {
        q: "A form always needs the same two lookups before one summary. Which shape fits?",
        a: "A deterministic workflow: the steps are known, so the model does not need to choose them.",
      },
      {
        q: "Why does an agent usually cost more than a single model call?",
        a: "It makes at least one extra model call after each tool result, and each call resends the growing context.",
      },
      {
        q: "When is agent autonomy worth it?",
        a: "When requests vary enough that you cannot list the needed lookups in advance.",
      },
    ],
  },

  "adk-foundations/adk-python-setup": {
    summary:
      "This path pins google-adk 2.15.1, the stable release current in late 2026, which needs Python 3.11 or newer. You install it in a virtual environment, keep the model key in a .env file that Git ignores, and lay out an agent package that the adk command can find. Then you run it in the terminal with adk run and in the browser with adk web.",
    visuals: [
      {
        type: "flow",
        title: "From empty folder to running agent",
        steps: [
          { label: "Create venv", detail: "python3 -m venv .venv" },
          { label: "Pin ADK", detail: "pip install google-adk==2.15.1" },
          { label: "Scaffold", detail: "adk create support_agent" },
          { label: "Add key", detail: ".env, ignored by Git" },
          { label: "Run", detail: "adk run or adk web" },
        ],
      },
      {
        type: "tree",
        title: "Agent package layout",
        root: "project/",
        children: [
          { label: "support_agent/", children: ["__init__.py imports agent", "agent.py defines root_agent", ".env holds the key", ".gitignore lists .env"] },
          { label: "requirements.txt", children: ["google-adk==2.15.1"] },
          { label: ".venv/", children: ["Not committed"] },
        ],
      },
    ],
    keyPoints: [
      "Pin an exact version so examples, docs and tests all match the same API.",
      "ADK looks for a variable named root_agent in the agent package; adk create writes it for you.",
      "Run adk run and adk web from the parent folder that contains the agent package.",
      "adk web is a development tool only; never expose it as a production service.",
      "Newer ADK writes GOOGLE_GENAI_USE_ENTERPRISE where older examples used GOOGLE_GENAI_USE_VERTEXAI.",
    ],
    terms: [
      { term: "Virtual environment", meaning: "A private folder of Python packages for one project." },
      { term: "Pin", meaning: "Install one exact version, such as google-adk==2.15.1, instead of the latest." },
      { term: "root_agent", meaning: "The variable ADK's CLI loads as the entry agent of a package." },
      { term: ".env file", meaning: "A local file of environment variables, such as GOOGLE_API_KEY, kept out of Git." },
      { term: "adk web", meaning: "A local browser UI for chatting with an agent and inspecting its events." },
    ],
    example: {
      lang: "bash",
      code: "python3 -m venv .venv && source .venv/bin/activate\npip install google-adk==2.15.1\nadk create support_agent     # writes .env, .gitignore, __init__.py, agent.py\n# edit support_agent/.env: GOOGLE_API_KEY=<your-key>\nadk run support_agent         # chat in the terminal\nadk web --port 8000           # then open http://localhost:8000",
      caption: "Run the adk commands from the folder that contains support_agent/.",
    },
    pitfalls: [
      "Running adk web from inside the agent folder, so the UI lists no agents.",
      "Committing .env with a real key; rotate the key at once if that happens.",
      "Copying ADK 1.x examples that subclass BaseAgent and override _run_async_impl, which 2.x silently ignores.",
    ],
    check: [
      { q: "Which Python version does google-adk 2.15.1 require?", a: "Python 3.11 or newer." },
      { q: "What must agent.py define for adk run to find the agent?", a: "A variable named root_agent." },
      { q: "How do you stay on the 1.x line if you must?", a: "Pin it, for example pip install \"google-adk~=1.0\"." },
    ],
  },

  "adk-foundations/adk-first-interaction": {
    summary:
      "One ADK request passes through the runner, which loads the session, builds a model request from the agent's instructions and the history, calls the model and any tools, and saves each step as an event. The final answer is simply the last event that is a complete reply with no pending tool calls. Reading these events in adk web, and replaying them with a fake model, is the fastest way to understand and test an agent.",
    analogy:
      "Events are like a flight recorder: every message, tool call and answer is written down in order, so you can replay exactly what happened.",
    visuals: [
      {
        type: "sequence",
        title: "One request with one tool call",
        actors: ["User", "Runner", "Model", "Tool"],
        messages: [
          { from: 0, to: 1, label: "Message: status of T-1001?" },
          { from: 1, to: 2, label: "Instructions + history" },
          { from: 2, to: 1, label: "Function call event" },
          { from: 1, to: 3, label: "get_ticket_status(T-1001)" },
          { from: 3, to: 1, label: "Function response event" },
          { from: 1, to: 2, label: "History + tool result" },
          { from: 2, to: 1, label: "Text event: final response" },
          { from: 1, to: 0, label: "Answer shown" },
        ],
      },
    ],
    keyPoints: [
      "Clear instructions say what the agent is for, which tools to use when, and what to do when it does not know.",
      "Every step, including the user message, tool calls and tool results, is stored as an event in the session.",
      "event.is_final_response() is true for a complete reply with no function calls, no function responses and no partial text.",
      "A tool call costs at least two model calls: one to request the tool and one to answer with its result.",
      "A fake model built on BaseLlm returns scripted replies, so runs are free, offline and repeatable.",
    ],
    terms: [
      { term: "Instruction", meaning: "The agent's system guidance, which can include state values such as {user:tier?}." },
      { term: "Runner", meaning: "The ADK object that executes an agent for one user and session and yields events." },
      { term: "Event", meaning: "One recorded step: who authored it, its content and any actions such as state changes." },
      { term: "Invocation", meaning: "Everything that happens for one user message, sharing one invocation_id." },
      { term: "Final response", meaning: "The event that carries the complete answer for the user." },
      { term: "BaseLlm", meaning: "ADK's model base class; subclass it to build a fake model for tests." },
    ],
    example: {
      lang: "python",
      code: "from google.adk.models import BaseLlm, LlmResponse\nfrom google.genai import types\n\nclass FakeLlm(BaseLlm):\n    model: str = \"fake-model\"\n\n    async def generate_content_async(self, llm_request, stream=False):\n        reply = types.Part(text=\"Ticket T-1001 is open.\")\n        yield LlmResponse(content=types.Content(role=\"model\", parts=[reply]))\n\n# root_agent = Agent(name=\"support\", model=FakeLlm(), instruction=\"...\")",
      caption: "Pass a BaseLlm instance as model to run without a key or network.",
    },
    pitfalls: [
      "Showing the first text event to users; with tools, the first model event is usually a function call.",
      "Vague instructions such as \"be helpful\" that never say when to call a tool or when to say I do not know.",
    ],
    check: [
      { q: "How many events does the session store for a request with one tool call?", a: "Usually four: the user message, the function call, the function response and the final text. run_async yields the last three by default." },
      { q: "How do you tell the final answer apart from intermediate events?", a: "Check event.is_final_response(), which is false for tool calls, tool results and partial chunks." },
      { q: "Why use a fake model while learning?", a: "It gives the same reply every run, costs nothing and works without a key." },
    ],
  },
};

export default explainers;
