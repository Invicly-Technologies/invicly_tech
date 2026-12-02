import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "adk-runtime-state/adk-runner-events": {
    plain: [
      "An ADK program has a few parts with clear jobs. The agent says how to behave: its instruction, model and tools. The App is an optional wrapper that gives the agent a name and app-wide settings such as plugins. The Runner is the engine that actually runs the agent when a message arrives.",
      "The runner never works in a vacuum. Every run belongs to a user and a session. The session is one conversation, stored by a session service. When you call the runner you pass the user ID, the session ID and the new message. The runner loads that session so the agent can see the earlier conversation.",
      "As the agent works, the runner produces events: a tool call, a tool result, a piece of text. It saves each event to the session and then hands it to your code. Your code loops over the events and decides what to show.",
      "Usually you show only the final answer. ADK gives every event a helper, is_final_response(), that is true for a finished reply and false for tool calls, tool results and half-finished streaming text. That one check is how your app picks the answer.",
    ],
    deepDive: [
      {
        heading: "App, agent and runner in the pinned release",
        body: "In google-adk 2.15.1 you can build a runner two ways. Runner(app=app, session_service=...) takes an App, which holds the name and root agent plus optional plugins, context caching, event compaction and resumability settings. Runner(agent=root_agent, app_name=\"support_app\", session_service=...) skips the App. Both are keyword-only. Use App once you need plugins or app-wide config; it also keeps the app name in one place.\n\nThe runner can also take artifact_service, memory_service and credential_service. If you call a context method such as save_artifact without an artifact service, ADK raises an error, so wire every service your tools use. InMemoryRunner builds in-memory versions of the services for you and is ideal for scripts and tests.",
        bullets: ["Runner(app=..., session_service=...)", "Runner(agent=..., app_name=..., session_service=...)", "Optional: artifact_service, memory_service, plugins", "InMemoryRunner(agent=..., app_name=...) for local runs"],
      },
      {
        heading: "Starting a run",
        body: "Execution starts at runner.run_async(user_id=..., session_id=..., new_message=...). The message is a google.genai types.Content with role user and one or more parts. Optional arguments include state_delta, to apply state changes along with the message, and run_config, to set options such as a cap on model calls.\n\nThe session must exist first. Create it with session_service.create_session(app_name=..., user_id=...), which returns a session with a generated ID, or pass auto_create_session=True to the runner. Missing sessions raise SessionNotFoundError, which is useful: it is the signal your API should turn into a 404. There is also a synchronous runner.run for scripts, and an async run_debug helper that takes plain strings.",
        visual: {
          type: "flow",
          title: "Steps before the first model call",
          steps: [
            { label: "create_session", detail: "Returns session.id" },
            { label: "Build Content", detail: "role user, text part" },
            { label: "run_async", detail: "user_id, session_id, message" },
            { label: "Load session", detail: "History and state" },
            { label: "Append message", detail: "Saved as the first event" },
          ],
        },
      },
      {
        heading: "Reading the event stream",
        body: "Every event has an author (the agent name, or user), an invocation_id shared by all events from one message, an id, a timestamp, content and actions. content holds parts: text, a function call or a function response. actions holds side effects: state_delta and artifact_delta for saved changes, transfer_to_agent when control moves to another agent, and escalate when a loop should stop. ADK 2.x adds node_info, which shows which graph node produced the event, and output.\n\nHelpers make the stream easy to read: get_function_calls() and get_function_responses() return lists, and partial is true for streaming chunks. Usage data such as token counts appears in usage_metadata on model events.",
        bullets: ["author and invocation_id: who and which request", "content.parts: text, function_call, function_response", "actions.state_delta: state changes", "partial: streaming chunk, not complete"],
      },
      {
        heading: "How the final output is chosen",
        body: "is_final_response() returns true when the event has no function calls, no function responses, is not partial and does not end with a code execution result. It also returns true if a tool set skip_summarization, if there are long-running tool IDs, or if the event carries an error. That last case matters: show an error message rather than waiting forever.\n\nWhen a coordinator hands off to a sub-agent, each agent may produce a final response. If your UI should show only the top agent's answer, filter by event.author as well.",
      },
      {
        heading: "Comparing with older Runner examples",
        body: "Older examples often differ in small ways. Some call run_async with positional arguments; 2.15.1 requires keywords. Some call session_service.create_session without await; it is async. Some never mention App, which is still optional. Some subclass BaseAgent and override _run_async_impl to control flow; in 2.x that override no longer drives execution, and graph workflows or callbacks replace it. Some store events in custom tables with fixed columns, which break on the new node_info and output fields.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Anatomy of one event",
        root: "Event",
        children: [
          { label: "Identity", children: ["id", "invocation_id", "author", "timestamp"] },
          { label: "content", children: ["text part", "function_call part", "function_response part"] },
          { label: "actions", children: ["state_delta", "artifact_delta", "transfer_to_agent", "escalate"] },
          { label: "2.x graph fields", children: ["node_info", "output"] },
          { label: "Flags", children: ["partial", "turn_complete", "error_code"] },
        ],
      },
    ],
    examples: [
      {
        title: "A runner with an App and explicit services",
        explanation: "This setup is what you will reuse in later modules. Step 1: wrap the root agent in an App. Step 2: create the services. Step 3: pass them to the runner. Expected evidence: running a question prints one final answer, and get_session afterwards shows the events stored. Swap InMemorySessionService for DatabaseSessionService later without changing the loop.",
        code: {
          lang: "python",
          code: "from google.adk.apps import App\nfrom google.adk.artifacts import InMemoryArtifactService\nfrom google.adk.runners import Runner\nfrom google.adk.sessions import InMemorySessionService\n\napp = App(name=\"support_app\", root_agent=root_agent)\nrunner = Runner(\n    app=app,\n    session_service=InMemorySessionService(),\n    artifact_service=InMemoryArtifactService(),\n)",
        },
      },
      {
        title: "Logging a compact trace of every event",
        explanation: "When debugging, print one line per event: author, kind and whether it is final. Run a question that needs a tool. Expected output: a call line, a response line and a final text line, all with the same invocation ID prefix. If you only see a final line, the model answered without the tool; check the instruction.",
        code: {
          lang: "python",
          code: "async for ev in runner.run_async(user_id=uid, session_id=sid, new_message=msg):\n    if ev.get_function_calls():\n        kind = \"call \" + ev.get_function_calls()[0].name\n    elif ev.get_function_responses():\n        kind = \"tool result\"\n    else:\n        kind = \"text\"\n    print(ev.invocation_id[:8], ev.author, kind, ev.is_final_response())",
        },
      },
    ],
    cheatSheet: [
      "Runner(app=App(name=..., root_agent=...), session_service=...)",
      "run_async(user_id=..., session_id=..., new_message=types.Content(...)) yields events",
      "Session must exist first, or pass auto_create_session=True to the runner",
      "Unknown session for that user: SessionNotFoundError",
      "event.is_final_response() picks the answer; filter by event.author with sub-agents",
      "event.actions.state_delta shows the state changes made by that step",
      "InMemoryRunner: built-in in-memory services; await runner.run_debug(\"hi\") for quick tests",
    ],
    quiz: [
      {
        q: "Which object actually executes the agent when a message arrives?",
        options: ["App", "Session", "Runner", "Event"],
        answer: 2,
        why: "The Runner coordinates one invocation, saving and yielding events.",
      },
      {
        q: "What happens if you call run_async with a session ID that was never created and auto_create_session is off?",
        options: ["A new session is created silently", "SessionNotFoundError is raised", "The run uses an empty history", "The message is ignored"],
        answer: 1,
        why: "The runner looks up the session and raises an error when it is missing.",
      },
      {
        q: "Which field tells you a tool changed session state?",
        options: ["event.actions.state_delta", "event.partial", "event.author", "event.invocation_id"],
        answer: 0,
        why: "State changes are attached to the event as a state_delta and applied when it is saved.",
      },
      {
        q: "An event has partial set to true. Should a chat UI treat it as the final answer?",
        options: ["Yes, if it has text", "Yes, always", "Only for the first event", "No, it is an unfinished streaming chunk"],
        answer: 3,
        why: "is_final_response() is false for partial events; the complete text arrives later.",
      },
      {
        q: "Why might an App be preferable to passing agent and app_name directly?",
        options: ["It is required in 2.x", "It holds plugins and app-wide settings in one place", "It makes the model faster", "It stores sessions"],
        answer: 1,
        why: "App is optional but is where plugins, caching, compaction and resumability are configured.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create an InMemoryRunner for your agent, create a session for user-a and print its ID and empty state.",
        hint: "The runner exposes its session service as runner.session_service.",
        solution: "runner = InMemoryRunner(agent=root_agent, app_name=\"support_app\")\ns = await runner.session_service.create_session(\n    app_name=\"support_app\", user_id=\"user-a\")\nprint(s.id, s.state)   # a generated ID and {}",
      },
      {
        level: "medium",
        task: "Run one question and print only the final answer text, ignoring all other events.",
        hint: "Loop over run_async and check is_final_response().",
        solution: "msg = types.Content(role=\"user\", parts=[types.Part(text=\"Status of T-1001?\")])\nasync for ev in runner.run_async(user_id=\"user-a\", session_id=s.id, new_message=msg):\n    if ev.is_final_response() and ev.content and ev.content.parts:\n        print(ev.content.parts[0].text)",
      },
      {
        level: "hard",
        task: "After a run, fetch the session again and assert that the stored events match the ones yielded, plus the user message.",
        hint: "Collect yielded events in a list; the stored list has one extra event authored by user.",
        solution: "yielded = [e async for e in runner.run_async(user_id=\"user-a\", session_id=s.id, new_message=msg)]\nstored = (await runner.session_service.get_session(\n    app_name=\"support_app\", user_id=\"user-a\", session_id=s.id)).events\nassert stored[0].author == \"user\"\nassert [e.id for e in stored[1:]] == [e.id for e in yielded]",
      },
    ],
    faq: [
      {
        q: "Do I need an App?",
        a: "No. It is optional. Use it once you want plugins, context caching, event compaction or resumability, or simply to keep the app name in one place.",
      },
      {
        q: "Why does the stored session have one more event than I received?",
        a: "The runner stores your user message as an event but does not yield it back by default. Pass yield_user_message=True if you want it in the stream.",
      },
      {
        q: "Can I use the runner from synchronous code?",
        a: "Yes, runner.run is a synchronous wrapper for scripts. In web servers prefer run_async so you do not block other requests.",
      },
    ],
  },

  "adk-runtime-state/adk-session-state": {
    plain: [
      "An agent needs to remember things, but not everything belongs in the same place. ADK gives you separate stores with separate jobs. The session holds the conversation itself: every message, tool call and answer, in order. That list is called the history.",
      "State is a small dictionary of facts attached to a session, such as the ticket the user is asking about or their plan. The agent's instruction can read state values, and tools can write them. A key's prefix sets who shares it: no prefix for this conversation only, user: for every conversation of that user, app: for everyone, and temp: for the current request only.",
      "Memory is different. It is a searchable store of knowledge from past conversations, used when a user expects the agent to remember last week's chat. Artifacts are files, such as a generated report or an uploaded image, saved by name with version numbers.",
      "Each store has an in-memory version for development, which forgets everything when the program stops, and persistent versions backed by a database or a Google Cloud service. Real deployments with more than one server need the persistent kind.",
    ],
    deepDive: [
      {
        heading: "History versus state",
        body: "History is the full list of events and grows with every turn. ADK sends it to the model so the conversation makes sense. State is a compact summary of facts you want to look up quickly or inject into instructions, such as current_ticket or user:language. Do not copy the whole history into state, and do not rely on the model to find a fact buried in a long history when a state key would do.\n\nThere are three supported ways to change state. Set output_key on an agent to save its final reply under that key. Write to context.state inside a tool or callback. Or append an event whose actions carry a state_delta. All three go through events, so changes are recorded, persisted and replayable. Editing session.state on a session you fetched yourself skips all of that.",
        bullets: ["output_key=\"last_answer\" saves the final reply", "tool_context.state[\"k\"] = v inside tools", "EventActions(state_delta={...}) for system events", "Read-only: sessions fetched with get_session"],
      },
      {
        heading: "Prefixes and scopes",
        body: "The prefix decides scope and lifetime. A plain key belongs to one session. A user: key is shared by all sessions of that user in that app: set user:language once and every new session for that user starts with it. An app: key is shared by every user, so it suits things like a feature flag, never personal data. A temp: key lives for one invocation and is never saved, which suits intermediate values passed between steps of one request.\n\nIn instructions, {current_ticket} inserts a value and raises an error if the key is missing; {user:language?} inserts it only when present. Persistence still depends on the service: with InMemorySessionService even user: and app: values vanish on restart.",
        visual: {
          type: "layers",
          title: "State scopes from widest to narrowest",
          layers: [
            { label: "app:", detail: "Every user and session of the app" },
            { label: "user:", detail: "Every session of one user" },
            { label: "No prefix", detail: "One session" },
            { label: "temp:", detail: "One invocation, never saved" },
          ],
        },
      },
      {
        heading: "When memory is needed",
        body: "Memory answers the question: what did this user tell us in earlier conversations? You add a finished session with memory_service.add_session_to_memory(session), and the agent searches it with the load_memory tool, which it calls when it decides to, or preload_memory, which searches at the start of each turn. InMemoryMemoryService does simple keyword matching for development. VertexAiMemoryBankService uses Memory Bank, a managed and paid Google Cloud service that needs an Agent Runtime instance.\n\nA bounded support assistant often does not need memory. Ticket data lives in the ticket system and is fetched by a tool. Add memory only for a clear requirement, and remember it becomes another store of personal data to retain and delete.",
      },
      {
        heading: "Storing files as artifacts",
        body: "Artifacts are for binary or large data: a PDF export, an image, a CSV. Inside a tool, await tool_context.save_artifact(filename=\"summary.txt\", artifact=types.Part(text=...)) saves a new version and returns its number, starting at 0. load_artifact returns the latest version or a given one. A plain filename is scoped to the session; a user: prefix, such as user:profile.png, makes it available in every session of that user.\n\nThe runner needs an artifact_service, otherwise these calls raise an error. InMemoryArtifactService suits tests, FileArtifactService stores files on local disk and GcsArtifactService uses a Cloud Storage bucket.",
        bullets: ["save_artifact returns the version number", "load_artifact(filename, version=None) for latest", "user: filename prefix for cross-session files", "Keep state small; put files in artifacts"],
      },
      {
        heading: "In-memory versus persistent session services",
        body: "InMemorySessionService keeps sessions in a Python dictionary. It needs no setup and is perfect for tests, but it is lost on restart and cannot be shared by two processes. DatabaseSessionService stores sessions in a relational database through SQLAlchemy. Install google-adk[db] and pass an async URL such as sqlite+aiosqlite:///./sessions.db or postgresql+asyncpg://user:pass@db.example.com/adk. VertexAiSessionService stores sessions in Google Cloud's managed service and needs an Agent Runtime resource.\n\nWith several instances behind a load balancer, any instance may receive the next turn, so all of them must read the same store. That means a database or managed service. adk web, by contrast, defaults to a local SQLite file per agent, which is why its sessions survive restarts.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "How a tool's state write is saved",
        actors: ["Tool", "Runner", "Session service", "Your code"],
        messages: [
          { from: 0, to: 1, label: "Sets current_ticket in tool_context.state" },
          { from: 1, to: 2, label: "append_event with state_delta" },
          { from: 2, to: 1, label: "Delta applied by prefix, temp: dropped" },
          { from: 1, to: 3, label: "Event yielded with actions.state_delta" },
        ],
      },
    ],
    examples: [
      {
        title: "Seeing each scope in action",
        explanation: "Create a session for user-a with three keys, then a second session for user-a and one for user-b. Expected evidence: user-a's new session contains user:plan and app:banner but not cart; user-b's session contains only app:banner. This is the clearest way to learn the scopes, and it runs fully in memory, so there is nothing to clean up.",
        code: {
          lang: "python",
          code: "svc = InMemorySessionService()\nawait svc.create_session(app_name=\"x\", user_id=\"user-a\",\n    state={\"user:plan\": \"pro\", \"app:banner\": \"hi\", \"cart\": 1})\na2 = await svc.create_session(app_name=\"x\", user_id=\"user-a\")\nb1 = await svc.create_session(app_name=\"x\", user_id=\"user-b\")\nprint(a2.state)   # {'user:plan': 'pro', 'app:banner': 'hi'}\nprint(b1.state)   # {'app:banner': 'hi'}",
        },
      },
      {
        title: "Switching to a persistent database store",
        explanation: "For local persistence, install the db extra and point DatabaseSessionService at SQLite with the async driver. Step 1: install. Step 2: create the service with the URL. Step 3: pass it to the runner. Expected evidence: stop and restart the script, then get_session with the old ID still returns the history. Cleanup: delete sessions.db. In production use PostgreSQL with asyncpg and managed credentials.",
        code: {
          lang: "python",
          code: "# pip install \"google-adk[db]==2.15.1\" aiosqlite\nfrom google.adk.sessions import DatabaseSessionService\n\nsessions = DatabaseSessionService(db_url=\"sqlite+aiosqlite:///./sessions.db\")\nrunner = Runner(app=app, session_service=sessions)",
        },
      },
    ],
    cheatSheet: [
      "No prefix: this session; user: all of a user's sessions; app: everyone; temp: this invocation",
      "Change state via output_key, context.state or state_delta, never by editing a fetched session",
      "{key} in instructions is required; {key?} is optional",
      "Files go in artifacts: await tool_context.save_artifact(filename, part) returns a version",
      "Memory: add_session_to_memory, then load_memory or preload_memory tools",
      "DatabaseSessionService needs google-adk[db] and an async URL like sqlite+aiosqlite:///",
      "More than one instance? Use a shared persistent session service",
    ],
    quiz: [
      {
        q: "Where should a generated 2 MB PDF report be stored?",
        options: ["In session state", "In app: state", "As an artifact", "In the instruction"],
        answer: 2,
        why: "Artifacts are designed for files and are versioned; state should stay small.",
      },
      {
        q: "A value should help two steps of one request but never be saved. Which key fits?",
        options: ["temp:draft", "user:draft", "app:draft", "draft"],
        answer: 0,
        why: "temp: keys live for one invocation and are discarded afterwards.",
      },
      {
        q: "Which change is not recorded in the session's events?",
        options: ["Setting output_key on an agent", "Writing tool_context.state in a tool", "Appending an event with state_delta", "Setting session.state on a session fetched with get_session"],
        answer: 3,
        why: "Direct edits to a fetched session skip the event system and may not persist.",
      },
      {
        q: "Which database URL works with DatabaseSessionService?",
        options: ["sqlite:///./sessions.db", "sqlite+aiosqlite:///./sessions.db", "file://sessions.db", "memory://"],
        answer: 1,
        why: "The service needs an async driver, so SQLite must use sqlite+aiosqlite.",
      },
      {
        q: "Your support agent fetches ticket status with a tool. Do you need a memory service for that?",
        options: ["Yes, always", "Yes, for each ticket", "No, the tool reads current data from the ticket system", "No, because state cannot hold strings"],
        answer: 2,
        why: "Memory recalls past conversations; current ticket data should come from the tool.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Classify where each item belongs: the user's preferred language, the ticket ID being discussed now, a CSV export, an intermediate score used once in a request, and the full chat log.",
        hint: "Think about who shares it and how long it should live.",
        solution: "Preferred language: user:language (state)\nCurrent ticket: current_ticket (session state)\nCSV export: artifact\nIntermediate score: temp:score\nFull chat log: session events (history)",
      },
      {
        level: "medium",
        task: "Write a tool that stores the ticket the user asked about in session state and returns it, then run it and confirm the value appears in a fresh get_session.",
        hint: "Add a tool_context: ToolContext parameter; ADK fills it in.",
        solution: "def track_ticket(ticket_id: str, tool_context: ToolContext) -> dict:\n    \"\"\"Remember which ticket the user is discussing.\"\"\"\n    tool_context.state[\"current_ticket\"] = ticket_id\n    return {\"tracking\": ticket_id}\n# after a run:\ns = await svc.get_session(app_name=\"x\", user_id=\"user-a\", session_id=sid)\nassert s.state[\"current_ticket\"] == \"T-1001\"",
      },
      {
        level: "hard",
        task: "Show that InMemorySessionService loses data on restart and DatabaseSessionService with SQLite keeps it.",
        hint: "Run a script twice; the second run calls get_session with the ID printed by the first.",
        solution: "# run 1\ns = await svc.create_session(app_name=\"x\", user_id=\"u\", session_id=\"demo-1\",\n                             state={\"k\": 1})\n# run 2 (new process)\nprint(await svc.get_session(app_name=\"x\", user_id=\"u\", session_id=\"demo-1\"))\n# InMemorySessionService -> None\n# DatabaseSessionService(db_url=\"sqlite+aiosqlite:///./s.db\") -> session, k=1\n# cleanup: rm s.db",
      },
    ],
    faq: [
      {
        q: "What is the difference between state and memory?",
        a: "State is a small dictionary tied to a session, user or app that you read and write directly. Memory is a searchable store of past conversations the agent queries with a tool.",
      },
      {
        q: "Are user: values deleted when I delete a session?",
        a: "No. User and app state are stored apart from any one session, so deleting a session leaves them in place. Remove them separately in your retention process.",
      },
      {
        q: "Can I use Redis or Firestore for sessions?",
        a: "You can implement BaseSessionService for any store, and some community packages exist. Check that your implementation handles the 2.x event fields and prefix scopes.",
      },
    ],
  },

  "adk-runtime-state/adk-isolation-and-retention": {
    plain: [
      "A support assistant talks to many people. Each person's conversations, state and files must stay theirs. ADK helps by filing every session under an app name, a user ID and a session ID. Ask for a session under the wrong user and you get nothing back.",
      "But ADK cannot know who the user really is. It uses whatever user ID your code passes in. If your API lets the caller type any user ID, anyone can read anyone's conversations. So the user ID must come from the login system, after the token is checked, never from the message or the URL.",
      "Conversations also should not live forever. Old chats may hold personal details, and keeping them costs storage and adds risk. ADK has no automatic expiry, so you write a small job that finds sessions older than your limit and deletes them.",
      "Finally, you prove it works. Make two fake users, give each some data, and check that neither can see the other's sessions or state. Write down what the test proved and what it did not, such as artifacts or memory if you did not test them.",
    ],
    deepDive: [
      {
        heading: "Taking the user ID from the auth layer",
        body: "Put authentication in front of the runner. Verify the bearer token, for example a JWT from your identity provider, then use a stable claim such as sub as the ADK user_id. Do not use an email address if it can change. Pass that value to create_session, get_session and run_async, and ignore any user_id field in the request body.\n\nThe ADK API server started by adk api_server reads the user ID from the URL path, such as /apps/support_app/users/user-a/sessions. That is fine for local testing but unsafe for real users unless a gateway or middleware rewrites or checks the path against the verified token. A small FastAPI wrapper around the runner, covered in a later module, makes this easier to control.",
        bullets: ["Verify the token before touching sessions", "user_id = token subject, not a request field", "Never put user_id in the model's prompt as authority", "adk api_server: user_id is in the URL path"],
      },
      {
        heading: "Scoping sessions per user",
        body: "Session services look sessions up by app name, user ID and session ID together. If User B sends User A's session ID, get_session under User B returns None, and run_async raises SessionNotFoundError. Map both to a plain 404 so the response does not reveal that the session exists.\n\nLet the server generate session IDs; create_session makes a random one when you omit session_id. If clients must choose IDs, treat them as names within the user's own space, never as global keys. Remember the wider scopes too: user: state is shared across that user's sessions, and app: state is shared with everyone, so it must never hold personal data. Artifacts and memory are also filed by user ID, so the same rule applies.",
        visual: {
          type: "compare",
          title: "Unsafe versus safe session lookup",
          columns: [
            { title: "Unsafe", points: ["user_id read from the request body", "Client picks guessable session IDs", "Error says session belongs to someone else", "Personal data under app: keys"] },
            { title: "Safe", points: ["user_id from the verified token", "Server generates random session IDs", "Unknown or foreign session returns 404", "Personal data only in user or session scope"] },
          ],
        },
      },
      {
        heading: "Retention and deletion",
        body: "Pick a retention period that matches your privacy notice, for example 30 days after the last message. A scheduled job lists each user's sessions with list_sessions(app_name=..., user_id=...), compares last_update_time, a Unix timestamp in seconds, with the cutoff, and calls delete_session for old ones. Log counts, not content.\n\nDeleting sessions is not the whole job. user: and app: state survive session deletion. Artifacts need delete_artifact per filename, and memory services keep their own copies. For a user's deletion request, remove all four and record when it was done. With a database service you may also add your own SQL job, but keep using the ADK service API where you can so the schema can change safely.",
        bullets: ["list_sessions, then delete_session for stale ones", "last_update_time is seconds since the epoch", "Also clear user: state, artifacts and memory", "Log counts and IDs, never message content"],
      },
      {
        heading: "Proving isolation with two synthetic users",
        body: "Write an automated test with two made-up users, user-a and user-b. Give user-a a session with a ticket ID in state and a user: preference. Then, as user-b: list sessions and expect none of user-a's; get user-a's session ID and expect None; run with user-a's session ID and expect SessionNotFoundError; create a new session and expect no user: values from user-a. Run the same test against the in-memory and database services.\n\nRecord the result: what was tested, the ADK version, the service type and the date. Also record what was not tested, such as the API layer's token handling or memory search, so nobody assumes more than the test proved.",
        visual: {
          type: "flow",
          title: "Two-user isolation test",
          steps: [
            { label: "Seed user-a", detail: "Session, state, user: pref" },
            { label: "List as user-b", detail: "Expect no user-a sessions" },
            { label: "Get as user-b", detail: "Expect None" },
            { label: "Run as user-b", detail: "Expect SessionNotFoundError" },
            { label: "Record evidence", detail: "Version, service, date, gaps" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Everything to delete for one user",
        root: "Delete user-a",
        children: [
          { label: "Sessions", children: ["list_sessions then delete_session", "Removes events and session state"] },
          { label: "User state", children: ["user: keys survive session deletion"] },
          { label: "Artifacts", children: ["list_artifact_keys then delete_artifact", "Session and user: files"] },
          { label: "Memory", children: ["Depends on the memory service", "Check its delete options"] },
          { label: "Logs and traces", children: ["Should hold IDs, not content", "Follow log retention"] },
        ],
      },
    ],
    examples: [
      {
        title: "Deriving the user ID in an API handler",
        explanation: "A FastAPI dependency verifies the token and returns its subject. The handler never reads a user ID from the body. Expected evidence: a request with a valid token for user-a can only open user-a's sessions; a missing or invalid token gets 401 before ADK is called. verify_token stands for your identity provider's JWT check.",
        code: {
          lang: "python",
          code: "from fastapi import Depends, HTTPException, Header\n\nasync def current_user(authorization: str = Header(...)) -> str:\n    claims = verify_token(authorization.removeprefix(\"Bearer \"))\n    if not claims:\n        raise HTTPException(status_code=401)\n    return claims[\"sub\"]\n\n@api.get(\"/sessions/{session_id}\")\nasync def get_my_session(session_id: str, user_id: str = Depends(current_user)):\n    s = await sessions.get_session(app_name=\"support_app\", user_id=user_id, session_id=session_id)\n    if s is None:\n        raise HTTPException(status_code=404)\n    return {\"id\": s.id, \"events\": len(s.events)}",
        },
      },
      {
        title: "A pytest isolation check",
        explanation: "This test seeds user-a and then tries every read path as user-b. Run it in CI against the in-memory service and, in a scheduled job, against a test database. Expected evidence: all assertions pass. If any fails, stop the release; it means one user's data can leak to another.",
        code: {
          lang: "python",
          code: "async def test_users_are_isolated(svc):\n    a = await svc.create_session(app_name=\"x\", user_id=\"user-a\",\n        state={\"current_ticket\": \"T-1001\", \"user:lang\": \"fr\"})\n    listed = await svc.list_sessions(app_name=\"x\", user_id=\"user-b\")\n    assert a.id not in [s.id for s in listed.sessions]\n    assert await svc.get_session(app_name=\"x\", user_id=\"user-b\", session_id=a.id) is None\n    b = await svc.create_session(app_name=\"x\", user_id=\"user-b\")\n    assert \"user:lang\" not in b.state",
        },
      },
    ],
    cheatSheet: [
      "user_id comes from the verified token subject, never from the request body",
      "Sessions are looked up by app_name, user_id and session_id together",
      "Foreign or missing session: return 404 without detail",
      "Let create_session generate random session IDs",
      "No built-in TTL: list_sessions + last_update_time + delete_session on a schedule",
      "delete_session leaves user: state, artifacts and memory; delete those too",
      "Never put personal data in app: state",
    ],
    quiz: [
      {
        q: "Where should the ADK user_id come from in a production API?",
        options: ["A field in the JSON body", "The verified token's subject claim", "The model's reply", "A cookie the client sets freely"],
        answer: 1,
        why: "Only the auth layer can vouch for who the caller is.",
      },
      {
        q: "User B calls run_async with User A's session ID. What does ADK do?",
        options: ["Runs it as User A", "Copies the session to User B", "Raises SessionNotFoundError", "Returns User A's last answer"],
        answer: 2,
        why: "The lookup uses User B's ID, so no session is found.",
      },
      {
        q: "After delete_session, a new session for the same user still shows user:lang. Why?",
        options: ["user: state is stored apart from any single session", "The delete failed", "It is cached in the model", "temp: keys were promoted"],
        answer: 0,
        why: "User-scoped state survives session deletion and must be removed separately.",
      },
      {
        q: "How do you expire sessions after 30 days in ADK 2.15.1?",
        options: ["Set ttl_days on the session service", "ADK does it automatically", "Pass retention to the runner", "Run your own job that lists sessions and deletes old ones"],
        answer: 3,
        why: "ADK has no built-in TTL, so retention is your code's job.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List three places in a request where a user ID could appear and say which one your API should trust.",
        hint: "Think about the body, the URL and the token.",
        solution: "Body field user_id: untrusted.\nURL path /users/{id}: untrusted unless checked against the token.\nVerified token claim sub: trusted. Use this as the ADK user_id.",
      },
      {
        level: "medium",
        task: "Write a retention function that deletes a user's sessions not updated in 30 days and returns how many it deleted.",
        hint: "last_update_time is a Unix timestamp in seconds.",
        solution: "async def purge(svc, app, user_id, days=30) -> int:\n    cutoff = time.time() - days * 86400\n    resp = await svc.list_sessions(app_name=app, user_id=user_id)\n    old = [s for s in resp.sessions if s.last_update_time < cutoff]\n    for s in old:\n        await svc.delete_session(app_name=app, user_id=user_id, session_id=s.id)\n    return len(old)",
      },
      {
        level: "hard",
        task: "Write the two-user isolation test, run it against InMemorySessionService and DatabaseSessionService with SQLite, and write a three-line evidence note.",
        hint: "Parametrise a pytest fixture over both services; use a temporary file for SQLite.",
        solution: "@pytest.fixture(params=[\"mem\", \"db\"])\ndef svc(request, tmp_path):\n    if request.param == \"mem\":\n        return InMemorySessionService()\n    return DatabaseSessionService(db_url=f\"sqlite+aiosqlite:///{tmp_path}/s.db\")\n# reuse test_users_are_isolated(svc) from the worked example\n# Evidence: google-adk 2.15.1, in-memory + SQLite, 2 synthetic users,\n# list/get/run/user-state checks passed on 2026-12-02.\n# Not covered: API token handling, artifacts, memory.",
      },
    ],
    faq: [
      {
        q: "Does ADK authenticate users for me?",
        a: "No. ADK scopes data by the user ID you pass but does not verify it. Authentication belongs in your API layer or gateway.",
      },
      {
        q: "Should I use the user's email as the ADK user ID?",
        a: "Prefer a stable, opaque identifier such as the token's sub claim. Emails can change and are personal data in their own right.",
      },
      {
        q: "How long should I keep sessions?",
        a: "As short as your product needs and your privacy notice allows. Many support tools keep chats for 30 to 90 days; write your choice down and enforce it with a scheduled job.",
      },
    ],
  },
};

export default extra;
