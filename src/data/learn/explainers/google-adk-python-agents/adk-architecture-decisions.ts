import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "adk-architecture-decisions/adk-state-topology": {
    summary:
      "On one instance with InMemorySessionService, every request sees the same memory, so state looks simple until the process restarts or a second instance starts. With many instances, sessions must live in a shared store such as DatabaseSessionService on PostgreSQL, and you must decide what happens when two turns hit one session at once or when a client retries the same request. Writing that choice down in a short decision record stops the team from relearning it during an incident.",
    analogy:
      "One instance is a single shop clerk with a notebook; many instances are several clerks who must all write in one shared ledger, and someone has to say who writes first.",
    visuals: [
      {
        type: "compare",
        title: "One instance compared with many",
        columns: [
          {
            title: "One instance, in-memory sessions",
            points: ["Fast and zero setup", "Lost on restart or redeploy", "Cannot scale out", "Fine for adk web and tests"],
          },
          {
            title: "Many instances, shared database",
            points: ["Any instance can serve any turn", "Survives restarts and rollouts", "Needs a durable session store", "Needs rules for concurrent turns and retries"],
          },
        ],
      },
      {
        type: "sequence",
        title: "A retried request made safe with a request ID",
        actors: ["Client", "API instance", "Session store"],
        messages: [
          { from: 0, to: 1, label: "POST turn, request_id r-42" },
          { from: 1, to: 2, label: "Record r-42 as in progress" },
          { from: 1, to: 0, label: "Connection drops before reply" },
          { from: 0, to: 1, label: "Retry: same request_id r-42" },
          { from: 1, to: 2, label: "r-42 already seen?" },
          { from: 2, to: 1, label: "Yes: stored final response" },
          { from: 1, to: 0, label: "Same answer, no second run" },
        ],
      },
    ],
    keyPoints: [
      "In-memory sessions are per process: a second instance or a restart sees none of them.",
      "DatabaseSessionService needs an async driver, for example sqlite+aiosqlite for local work or postgresql+asyncpg in production.",
      "Allow only one active run per session; reject or queue a second concurrent turn instead of letting both write.",
      "Clients and load balancers retry, so give every turn a request ID and return the stored result for a repeat.",
      "Record the topology, store, concurrency rule and retry rule in a short decision record with its trade-offs.",
    ],
    terms: [
      { term: "Instance", meaning: "One running copy of the service, such as one Cloud Run container." },
      { term: "Durable state", meaning: "Data kept in storage that survives restarts, not only in process memory." },
      { term: "Idempotent", meaning: "Safe to repeat: doing it twice has the same effect as doing it once." },
      { term: "Request ID", meaning: "A client-chosen unique key for one turn, used to spot retries." },
      { term: "Stale session", meaning: "A session object loaded before another writer changed it in storage." },
      { term: "Decision record", meaning: "A short note of one design choice: context, options, decision and consequences." },
    ],
    example: {
      lang: "python",
      code: "from google.adk.runners import Runner\nfrom google.adk.sessions import DatabaseSessionService\nfrom support_agent.agent import app\n\n# Async driver required. Placeholder credentials only.\nsessions = DatabaseSessionService(\n    db_url=\"postgresql+asyncpg://adk:<password>@10.0.0.5:5432/adk\"\n)\nrunner = Runner(app=app, session_service=sessions)",
      caption: "Every instance points at the same database, so any of them can continue any session.",
    },
    pitfalls: [
      "Scaling to two instances while still on InMemorySessionService, so users randomly lose their conversation.",
      "Letting two browser tabs send turns into the same session at once, which interleaves events and state changes.",
      "Treating a retry as a new turn, which runs tools twice and doubles cost.",
    ],
    check: [
      {
        q: "Why does InMemorySessionService break as soon as a second instance starts?",
        a: "Each process has its own memory, so a turn routed to the other instance cannot find the session.",
      },
      {
        q: "What should the API do with a second turn while one is still running in the same session?",
        a: "Reject it with a clear busy error or queue it, so only one run writes to the session at a time.",
      },
      {
        q: "How do you make a client retry safe?",
        a: "Store each turn's request ID with its result, and return the stored result when the same ID arrives again.",
      },
    ],
  },

  "adk-architecture-decisions/adk-agent-performance": {
    summary:
      "Every model call, tool call and retrieved passage shows up in a trace as time and tokens, so cost and latency questions can be answered from evidence instead of guesses. The big levers are the number of model calls (routing hops add one each), whether independent tools run in parallel, how much retrieved text you send back to the model, and whether a stable prompt prefix can be cached. Change one lever at a time and compare traces before and after.",
    analogy:
      "Tuning an agent is like cutting a commute: first find which leg of the journey is slow, then fix that leg, not the whole route.",
    visuals: [
      {
        type: "flow",
        title: "Where time goes in one traced turn (synthetic)",
        steps: [
          { label: "Router model call", detail: "0.9 s, picks the support agent" },
          { label: "Support model call", detail: "1.1 s, asks for two tools" },
          { label: "Doc search + ticket lookup", detail: "0.6 s if parallel, 1.0 s if sequential" },
          { label: "Final model call", detail: "1.4 s, 6 passages in context" },
          { label: "Total", detail: "About 4 s; the router hop is 22 percent" },
        ],
      },
      {
        type: "compare",
        title: "Sequential or parallel tool calls",
        columns: [
          {
            title: "Sequential",
            points: ["Time is the sum of each tool", "Simple to read in a trace", "Needed when one tool uses another's result", "Sync tools force this behaviour"],
          },
          {
            title: "Parallel",
            points: ["Time is roughly the slowest tool", "Needs async def tools with async I/O", "Only for independent lookups", "Same tokens, less waiting"],
          },
        ],
      },
    ],
    keyPoints: [
      "Read a trace per turn: count model calls, note each tool's duration, and sum input and output tokens.",
      "Model calls usually dominate both cost and latency; a routing hop is a whole extra model call.",
      "ADK runs function tools the model requests together in parallel, but only async tools gain from it.",
      "More retrieved passages raise input tokens on every later call; tune top-k against grounding evals.",
      "Context caching on the App reuses a long stable prefix on supported Gemini models; the first request in a session is never cached.",
    ],
    terms: [
      { term: "Trace", meaning: "A timed record of one request, made of spans for each model and tool call." },
      { term: "Span", meaning: "One timed step inside a trace, such as a single tool call." },
      { term: "Input tokens", meaning: "Tokens sent to the model: instructions, history, tool results and retrieved text." },
      { term: "Retrieval depth", meaning: "How many passages (top-k) a lookup returns to the model." },
      { term: "Context cache", meaning: "A stored copy of a repeated prompt prefix, billed and processed more cheaply." },
      { term: "Routing hop", meaning: "An extra model call whose only job is to choose which agent handles the turn." },
    ],
    example: {
      lang: "python",
      code: "from google.adk.agents.context_cache_config import ContextCacheConfig\nfrom google.adk.apps import App\nfrom support_agent.agent import root_agent\n\napp = App(\n    name=\"support_agent\",\n    root_agent=root_agent,\n    context_cache_config=ContextCacheConfig(\n        min_tokens=2048,      # skip caching for short prompts\n        ttl_seconds=600,      # default is 1800\n        cache_intervals=5,    # reuse at most 5 times, default 10\n    ),\n)",
      caption: "ContextCacheConfig is marked experimental; check the pinned release before relying on it.",
    },
    pitfalls: [
      "Optimising tool code when the trace shows 80 percent of the time is spent in model calls.",
      "Writing tools as plain def functions, so parallel calls still run one after another.",
      "Raising top-k to fix a wrong answer without checking whether the right passage was ever retrieved.",
    ],
    check: [
      {
        q: "Two tools take 0.4 s and 0.6 s and do not depend on each other. Roughly how long do they take in parallel?",
        a: "About 0.6 s, the time of the slower one, if both are async; about 1.0 s if they run one after another.",
      },
      {
        q: "Why does removing a router agent often save more than speeding up a tool?",
        a: "The router is a full model call with its own input tokens and latency, usually larger than a fast lookup.",
      },
      {
        q: "When does context caching help least?",
        a: "On short prompts, on the first request of a session, and when the prefix changes every turn.",
      },
    ],
  },
};

export default explainers;
