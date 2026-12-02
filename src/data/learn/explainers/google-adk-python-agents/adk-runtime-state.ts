import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "adk-runtime-state/adk-runner-events": {
    summary:
      "In ADK the agent describes behaviour, the optional App groups the root agent with app-wide settings such as plugins, and the Runner executes one user message at a time against a session. Execution starts when you call runner.run_async with a user ID, a session ID and the new message, and the runner yields events as it goes. Your code picks the answer by checking event.is_final_response().",
    analogy:
      "The agent is the recipe, the App is the restaurant's rule book, the Runner is the kitchen, and events are the order tickets clipped in sequence.",
    visuals: [
      {
        type: "layers",
        title: "Who does what in ADK 2.15.1",
        layers: [
          { label: "Your code", detail: "Picks user and session IDs, reads events" },
          { label: "Runner", detail: "Runs one invocation, saves and yields events" },
          { label: "App (optional)", detail: "Name, root agent, plugins, app-wide config" },
          { label: "Agent", detail: "Instruction, model, tools, sub-agents" },
          { label: "Services", detail: "Session, artifact and memory storage" },
        ],
      },
      {
        type: "sequence",
        title: "Where the session enters a run",
        actors: ["Your code", "Runner", "Session service", "Agent"],
        messages: [
          { from: 0, to: 1, label: "run_async(user_id, session_id, new_message)" },
          { from: 1, to: 2, label: "get_session(app, user, session)" },
          { from: 1, to: 2, label: "append user message event" },
          { from: 1, to: 3, label: "run with session history" },
          { from: 3, to: 1, label: "yield events" },
          { from: 1, to: 2, label: "append each event" },
          { from: 1, to: 0, label: "yield events to caller" },
        ],
      },
    ],
    keyPoints: [
      "Construct the runner with either app=App(...) or agent= plus app_name=, and always a session_service.",
      "run_async needs keyword arguments user_id, session_id and new_message; the session must already exist unless auto_create_session=True.",
      "The runner saves each event through the session service before yielding it, so stored history matches what you saw.",
      "Pick the answer with event.is_final_response(); with several agents, also check event.author.",
      "ADK 2.x events also carry node_info and output fields from the graph runtime.",
    ],
    terms: [
      { term: "App", meaning: "Optional top-level container: a name, the root agent, plugins and app-wide settings." },
      { term: "Runner", meaning: "Executes one invocation for a given user and session and yields events." },
      { term: "InMemoryRunner", meaning: "A Runner preset with in-memory session, artifact and memory services for local use." },
      { term: "Event", meaning: "One recorded step with an author, content, actions and an invocation_id." },
      { term: "EventActions", meaning: "Side effects attached to an event, such as state_delta or transfer_to_agent." },
    ],
    example: {
      lang: "python",
      code: "from google.adk.apps import App\nfrom google.adk.runners import Runner\nfrom google.adk.sessions import InMemorySessionService\n\napp = App(name=\"support_app\", root_agent=root_agent)\nsessions = InMemorySessionService()\nrunner = Runner(app=app, session_service=sessions)\n\nsession = await sessions.create_session(app_name=\"support_app\", user_id=\"user-a\")\nasync for event in runner.run_async(\n    user_id=\"user-a\", session_id=session.id, new_message=msg\n):\n    if event.is_final_response():\n        print(event.content.parts[0].text)",
      caption: "Inside an async function; msg is a google.genai types.Content with role user.",
    },
    pitfalls: [
      "Calling run_async with a session ID that was never created, which raises SessionNotFoundError.",
      "Using a different app_name for create_session than the runner uses, so the session is not found.",
      "Copying 1.x samples that build their own loop over agent.run_async instead of using the runner.",
    ],
    check: [
      { q: "Which three values does every run_async call need?", a: "user_id, session_id and new_message, passed as keyword arguments." },
      { q: "What is the difference between Runner and InMemoryRunner?", a: "InMemoryRunner creates in-memory services for you; Runner takes the services you choose." },
      { q: "Why might two events both return true for is_final_response() in one run?", a: "Each participating agent can produce its own final response, so check event.author." },
    ],
  },

  "adk-runtime-state/adk-session-state": {
    summary:
      "ADK keeps agent data in five places: session events (the conversation history), state (small key-value facts), temp state (values for one invocation only), memory (searchable knowledge across past sessions) and artifacts (named, versioned files). State keys use prefixes to set scope: no prefix for this session, user: for all of one user's sessions, app: for every user, temp: for the current invocation. In-memory services lose everything on restart; database or managed services keep it.",
    visuals: [
      {
        type: "tree",
        title: "Where each kind of data belongs",
        root: "Agent data",
        children: [
          { label: "Session events", children: ["Messages and tool calls", "Per session, ordered"] },
          { label: "State", children: ["topic: this session", "user:plan: all sessions of a user", "app:banner: every user"] },
          { label: "Temp state", children: ["temp:last_status", "Dropped after the invocation"] },
          { label: "Memory", children: ["Searchable past sessions", "load_memory or preload_memory tools"] },
          { label: "Artifacts", children: ["Files and binary data", "Versioned from 0", "user: prefix for cross-session"] },
        ],
      },
      {
        type: "compare",
        title: "Session service choices",
        columns: [
          { title: "InMemorySessionService", points: ["No setup", "Lost on restart", "One process only", "Tests and quick demos"] },
          { title: "DatabaseSessionService", points: ["Needs google-adk[db]", "Async driver URL, e.g. postgresql+asyncpg", "Shared by many instances", "You own backups and retention"] },
          { title: "VertexAiSessionService", points: ["Managed by Google Cloud", "Needs an Agent Runtime resource", "Paid service", "Pairs with Memory Bank"] },
        ],
      },
    ],
    keyPoints: [
      "History is the list of events; state is a small dictionary of facts derived from it.",
      "Change state through output_key, context.state in tools and callbacks, or an event's state_delta, never by editing a fetched session.",
      "user: and app: state is shared across sessions, so never store one user's private data under app:.",
      "Memory is for recalling past conversations; most bounded agents do not need it at first.",
      "Artifacts hold files; save them with context.save_artifact and an artifact service on the runner.",
    ],
    terms: [
      { term: "Session", meaning: "One conversation: id, app_name, user_id, state, events and last_update_time." },
      { term: "State", meaning: "A key-value dictionary on the session, scoped by key prefix." },
      { term: "state_delta", meaning: "The state changes carried by an event and applied when it is appended." },
      { term: "Memory service", meaning: "Stores and searches knowledge from past sessions for one user." },
      { term: "Artifact", meaning: "A named, versioned file or blob saved through the artifact service." },
    ],
    example: {
      lang: "python",
      code: "from google.adk.tools import ToolContext\n\ndef remember_ticket(ticket_id: str, tool_context: ToolContext) -> dict:\n    \"\"\"Remember the ticket the user is asking about.\"\"\"\n    tool_context.state[\"current_ticket\"] = ticket_id      # this session\n    tool_context.state[\"temp:lookup_ok\"] = True           # this invocation only\n    return {\"saved\": ticket_id}",
      caption: "ADK fills tool_context automatically and records the change as a state_delta.",
    },
    pitfalls: [
      "Writing session.state[...] on a session fetched from the service; the change is not recorded as an event and may not persist.",
      "Storing large documents in state instead of artifacts, which bloats every session read.",
      "Using DatabaseSessionService with a sync URL such as sqlite:/// instead of sqlite+aiosqlite:///.",
    ],
    check: [
      { q: "Which prefix makes a state value visible in every session of the same user?", a: "user:" },
      { q: "What happens to temp: keys after the invocation ends?", a: "They are discarded and never saved." },
      { q: "Why is InMemorySessionService wrong for two Cloud Run instances?", a: "Each instance has its own memory, so a user's next request may land where the session does not exist." },
    ],
  },

  "adk-runtime-state/adk-isolation-and-retention": {
    summary:
      "ADK scopes every session by app name, user ID and session ID, but it trusts whatever user ID you pass. Isolation is therefore your job: take the user ID from the verified login, never from the request body, and look sessions up only under that user. ADK has no automatic expiry, so you also write the retention job that deletes old sessions, and you prove both with two synthetic users.",
    analogy:
      "ADK is a set of lockers labelled by name; it opens whichever locker you name, so the reception desk must check ID before saying the name.",
    visuals: [
      {
        type: "flow",
        title: "Where the user ID must come from",
        steps: [
          { label: "Request arrives", detail: "With a bearer token" },
          { label: "Verify token", detail: "Auth layer, not the model" },
          { label: "Derive user_id", detail: "From the token subject" },
          { label: "Look up session", detail: "app, user_id, session_id" },
          { label: "Run agent", detail: "run_async with that user_id" },
        ],
      },
    ],
    keyPoints: [
      "The user ID must come from authentication; a user ID in the body or URL is untrusted input.",
      "get_session for the wrong user returns None, and run_async raises SessionNotFoundError, which your API should map to 404.",
      "The built-in API server takes the user ID from the URL path, so it needs an auth layer in front before real use.",
      "ADK has no session TTL: list sessions, compare last_update_time and call delete_session on a schedule.",
      "Isolation tests use two synthetic users and assert that neither can read the other's session or user: state.",
    ],
    terms: [
      { term: "Isolation", meaning: "One user cannot read or change another user's sessions, state or artifacts." },
      { term: "Subject", meaning: "The stable user identifier inside a verified token, often the sub claim." },
      { term: "Retention", meaning: "How long data is kept before it is deleted." },
      { term: "last_update_time", meaning: "Session field with the time of its latest event, used to find stale sessions." },
      { term: "Synthetic user", meaning: "A made-up test identity, such as user-a@example.com, with fake data." },
    ],
    example: {
      lang: "python",
      code: "import time\n\nasync def purge_old_sessions(svc, app_name: str, user_id: str, days: int = 30):\n    cutoff = time.time() - days * 86400\n    resp = await svc.list_sessions(app_name=app_name, user_id=user_id)\n    for s in resp.sessions:\n        if s.last_update_time < cutoff:\n            await svc.delete_session(\n                app_name=app_name, user_id=user_id, session_id=s.id\n            )",
      caption: "A retention job; run it per user on a schedule and log how many sessions it deleted.",
    },
    pitfalls: [
      "Accepting user_id from the request body because it is convenient in a demo.",
      "Letting clients choose the session ID, which lets them guess other users' IDs.",
      "Deleting sessions but forgetting user: state, artifacts and memory for the same user.",
    ],
    check: [
      { q: "User B sends User A's session ID. What should happen?", a: "The lookup under User B's ID finds nothing, and the API returns 404 without revealing that the session exists." },
      { q: "Does ADK expire old sessions for you?", a: "No. You must delete them with delete_session on your own schedule." },
      { q: "What does a two-user isolation test prove?", a: "That data written for one user is not returned when the other user lists, reads or runs sessions." },
    ],
  },
};

export default explainers;
