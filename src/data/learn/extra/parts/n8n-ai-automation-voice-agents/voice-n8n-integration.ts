import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "voice-n8n-integration/voice-fast-tool-adapter": {
    plain: [
      "While someone is on the phone, every second of silence feels long. So when the voice model needs a fact, like which times are free, it should ask a small, fast service. We call that service a tool adapter.",
      "The adapter does four jobs. It receives the request, checks who the caller is, checks that the arguments make sense and asks your calendar. If anything is wrong or slow, it returns a short, safe message.",
      "Who the caller is must come from your own server, not from the model. The model writes the arguments, and a model can be tricked or can make mistakes. Your session knows who really called.",
      "For anything that needs approval, give the model a propose tool. It records a request. A person or workflow confirms it later.",
    ],
    deepDive: [
      {
        heading: "Define the tool schema",
        body: "A tool is a name, a plain description and a JSON schema for its arguments. Keep it narrow: check_availability takes a date, a zone and a duration. propose_booking takes a start, a zone and a reason. Fewer, clearer tools mean the model picks the right one more often. Use enums for fixed choices and bounds for numbers. The schema guides the model, but it is not a security check.",
        bullets: ["One job per tool", "Typed arguments with bounds", "Enums for fixed choices", "Plain descriptions the model can follow"],
      },
      {
        heading: "Identity and validation at the service",
        body: "The adapter looks up the session from a token your server issued and reads the caller from that session. It ignores any caller ID in the arguments. Then it validates every argument again: dates in the future, zone known, duration in range. Doing it at the service protects you even if the schema is loosely enforced or the model sends strange values.",
        visual: {
          type: "layers",
          title: "Layers of defence for a tool call",
          layers: [
            { label: "Model", detail: "Suggests arguments from speech." },
            { label: "Schema", detail: "Guides shape and types." },
            { label: "Service validation", detail: "Enforces ranges and rules." },
            { label: "Session identity", detail: "Decides who the caller is." },
            { label: "Calendar permissions", detail: "Limit what can be read or written." },
          ],
        },
      },
      {
        heading: "Timeouts and safe failures",
        body: "Pick a budget for the whole tool call, for example under two seconds, and set a shorter timeout on the calendar request inside it. When time runs out, return a structured failure with a sentence the model can say. Never include stack traces, internal host names or customer data. Also log the failure with the session ID so you can investigate later.",
        bullets: ["Total budget first, then per-call timeouts", "Return ok false plus a spoken sentence", "No internal details in the reply", "Log with the session ID"],
      },
      {
        heading: "Propose, do not decide",
        body: "A booking that needs approval should be a proposal. The tool stores the request and returns a proposal ID. The model then says the booking is requested. This keeps the live call fast and keeps the decision with the people or workflow that own it.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Two tools, two jobs",
        columns: [
          { title: "check_availability", points: ["Read only", "Fast, under 2 seconds", "Returns a few free times", "Safe to retry"] },
          { title: "propose_booking", points: ["Writes a request", "Needs an idempotency key", "Returns a proposal ID", "Final approval comes later"] },
        ],
      },
    ],
    examples: [
      {
        title: "A tool definition",
        explanation: "This JSON describes check_availability to the model. Notice there is no caller ID argument.",
        code: {
          lang: "json",
          code: "{\n  \"name\": \"check_availability\",\n  \"description\": \"List free appointment times on one day.\",\n  \"parameters\": {\n    \"type\": \"object\",\n    \"properties\": {\n      \"date\": { \"type\": \"string\", \"description\": \"YYYY-MM-DD\" },\n      \"time_zone\": { \"type\": \"string\", \"description\": \"IANA name\" },\n      \"duration_minutes\": { \"type\": \"integer\", \"minimum\": 15, \"maximum\": 120 }\n    },\n    \"required\": [\"date\", \"time_zone\", \"duration_minutes\"]\n  }\n}",
        },
      },
      {
        title: "A safe failure",
        explanation: "The calendar takes too long. The adapter returns a short structure. The model reads the say field aloud and offers a callback. The caller is not left in silence, and nothing internal is revealed.",
        code: {
          lang: "json",
          code: "{\n  \"ok\": false,\n  \"reason\": \"timeout\",\n  \"say\": \"I cannot check the calendar right now. Would you like a callback?\"\n}",
        },
      },
    ],
    cheatSheet: [
      "Keep tools narrow: one job each.",
      "Never take caller identity from tool arguments.",
      "Validate at the service even if the schema checks types.",
      "Set a total budget and a shorter timeout per call.",
      "Return ok false plus a sentence the model can say.",
      "Use propose tools when approval is needed.",
    ],
    quiz: [
      {
        q: "Why not accept a caller ID as a tool argument?",
        options: ["It is too long", "Callers have no ID", "The model can be wrong or tricked, so identity must come from your session", "JSON cannot hold IDs"],
        answer: 2,
        why: "Your session is the trusted source for who is calling.",
      },
      {
        q: "What should the adapter return on a timeout?",
        options: ["A short structured failure with a sentence to say", "A stack trace", "Nothing", "The last known availability as if it were current"],
        answer: 0,
        why: "A safe failure keeps the call moving and reveals nothing internal.",
      },
      {
        q: "Is a JSON schema enough to secure a tool?",
        options: ["Yes, always", "Only for numbers", "Only for strings", "No, the service must still validate"],
        answer: 3,
        why: "The schema guides the model but the service must enforce rules.",
      },
      {
        q: "What is the benefit of a propose tool over a book tool?",
        options: ["It is faster to type", "A person or workflow keeps the final decision", "It avoids using a calendar", "It removes the need for timeouts"],
        answer: 1,
        why: "The live call stays quick and approval remains with the owner.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a one-line description for check_availability that the model can follow.",
        hint: "Say what it reads and for how long.",
        solution: "List free appointment times on one given day for a stated duration. Does not book anything.",
      },
      {
        level: "medium",
        task: "List the validation rules for check_availability arguments.",
        hint: "Think date, zone and duration.",
        solution: "date: valid YYYY-MM-DD, not in the past, within 90 days.\ntime_zone: must be a known IANA name.\nduration_minutes: integer 15 to 120.\nIgnore any caller identity in arguments; use the session.",
      },
      {
        level: "hard",
        task: "Sketch a FastAPI handler that returns a safe failure on timeout and validates input with Pydantic.",
        hint: "Use asyncio.wait_for around the calendar call.",
        solution: "class Args(BaseModel):\n    date: date\n    time_zone: str\n    duration_minutes: int = Field(ge=15, le=120)\n\n@app.post(\"/tools/check_availability\")\nasync def check(args: Args, s=Depends(session)):\n    try:\n        return await asyncio.wait_for(find(s.caller_id, args), 1.5)\n    except asyncio.TimeoutError:\n        return {\"ok\": False, \"say\": \"Cannot check now.\"}",
      },
    ],
    faq: [
      { q: "How fast must a tool respond?", a: "As fast as you can. Aim for well under two seconds, because the caller is waiting in silence." },
      { q: "Can the model call my database directly?", a: "It should not. Put a service in between that checks identity and validates arguments." },
      { q: "What if a tool is called twice?", a: "Make write tools idempotent with a key, so a repeat does not create a second request." },
    ],
  },

  "voice-n8n-integration/voice-to-n8n-event-contract": {
    plain: [
      "A contract is an agreement about shape. The voice service and n8n agree on exactly what an event looks like, so neither side has to guess. You write the schema first, then build both ends to match it.",
      "An event carries a session ID, so you can find the whole call later. It also carries an event ID that is unique for each event, so n8n can spot a duplicate if the same event arrives twice.",
      "The event says who the caller is and whether they agreed to things like a text confirmation. Your server decides those facts. n8n only reads them.",
      "Speed matters. The voice side asks n8n to take the event and gets an immediate answer. The review, approval and calendar write happen after that. When it is done, the caller is told by text or a call back.",
    ],
    deepDive: [
      {
        heading: "Design the schema",
        body: "Write a JSON Schema for the event and keep a version field. Required fields: schema_version, event_id, session_id, type, actor, consent and slot. Use fixed values for type, such as booking.proposed. Reject unknown fields at the edge so the contract stays tight. Share the schema file between both teams, and bump the version for breaking changes.",
        bullets: ["schema_version for change control", "Fixed values for type", "Required and optional fields stated", "One shared schema file"],
      },
      {
        heading: "IDs and idempotency",
        body: "Networks retry. The event ID makes a retry harmless: n8n stores seen event IDs and skips repeats. The session ID links every event of a call, which helps with debugging and reports. Generate the event ID on the sender, once, before the first attempt. Reuse the same ID on every retry.",
        visual: {
          type: "sequence",
          title: "A retry with the same event ID",
          actors: ["Adapter", "n8n"],
          messages: [
            { from: 0, to: 1, label: "POST event evt_1" },
            { from: 1, to: 0, label: "Timeout, no reply seen" },
            { from: 0, to: 1, label: "Retry POST event evt_1" },
            { from: 1, to: 1, label: "evt_1 already seen, skip" },
            { from: 1, to: 0, label: "200 OK, no duplicate work" },
          ],
        },
      },
      {
        heading: "Verified actor and consent",
        body: "The actor field is set by your server after it checks the caller. Consent is set by the conversation, for example the caller agreed to a text confirmation. n8n should not infer either from free text. Also secure the webhook: use a secret header or other authentication supported by the Webhook node, and accept only HTTPS.",
      },
      {
        heading: "Reply fast, review later",
        body: "Set the n8n Webhook node to respond immediately, or use a Respond to Webhook node early in the flow. The adapter gets 202 or 200 in milliseconds. The rest of the workflow validates the event, notifies a reviewer and writes to the calendar when approved. The final step sends the confirmation to the caller through the agreed channel.",
        bullets: ["Respond early from the webhook", "Validate the event first inside n8n", "Review and write in later steps", "Send confirmation last"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Inside the n8n workflow",
        steps: [
          { label: "Webhook trigger", detail: "Receives the event." },
          { label: "Validate and dedupe", detail: "Check schema and event ID." },
          { label: "Notify reviewer", detail: "Approval request." },
          { label: "Write calendar", detail: "Only after approval." },
          { label: "Confirm to caller", detail: "Text or callback." },
        ],
      },
    ],
    examples: [
      {
        title: "Send the event",
        explanation: "The adapter posts the event to a placeholder n8n webhook, with a shared secret in a header. The same event ID is reused on a retry. Replace the URL and secret with your own and keep the secret out of source control.",
        code: {
          lang: "bash",
          code: "curl -sS -X POST https://n8n.example.com/webhook/booking-proposed \\\n  -H \"Content-Type: application/json\" \\\n  -H \"X-Webhook-Secret: <secret>\" \\\n  -d @event.json",
        },
      },
      {
        title: "Duplicate delivery",
        explanation: "The first request times out on the voice side, but n8n did receive it. The adapter retries with the same event ID. n8n sees the ID in its seen list and stops. The reviewer gets one approval request, not two.",
      },
    ],
    cheatSheet: [
      "Write the schema first and version it.",
      "event_id is unique per event and reused on retries.",
      "session_id ties all events in one call together.",
      "Actor and consent come from your server, not from n8n guesses.",
      "Respond early from the webhook; do review later.",
      "Authenticate the webhook and use HTTPS.",
    ],
    quiz: [
      {
        q: "What is the event ID for?",
        options: ["Naming the caller", "Spotting duplicate deliveries", "Setting the time zone", "Choosing the voice"],
        answer: 1,
        why: "n8n can skip an event it has already processed.",
      },
      {
        q: "Who sets the verified actor field?",
        options: ["n8n, from the transcript", "The caller, by saying a name", "The language model", "Your server, after checking the caller"],
        answer: 3,
        why: "Identity is a server decision, not something inferred from speech.",
      },
      {
        q: "Why reply fast from the webhook?",
        options: ["It saves money on storage", "The caller should not wait for review", "Webhooks cannot be slow", "n8n requires it"],
        answer: 1,
        why: "Review and calendar writes can take a long time compared with a live call.",
      },
      {
        q: "On a retry, which ID should you use?",
        options: ["A new event ID", "The session ID only", "The same event ID", "No ID"],
        answer: 2,
        why: "The same event ID lets n8n recognise the repeat.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the required fields of the booking.proposed event.",
        hint: "Seven fields.",
        solution: "schema_version, event_id, session_id, type, actor, consent, slot",
      },
      {
        level: "medium",
        task: "Write a JSON Schema fragment requiring event_id and slot.start as a date-time string.",
        hint: "Use format date-time.",
        solution: "{\n  \"type\": \"object\",\n  \"required\": [\"event_id\", \"slot\"],\n  \"properties\": {\n    \"event_id\": { \"type\": \"string\" },\n    \"slot\": {\n      \"type\": \"object\",\n      \"required\": [\"start\"],\n      \"properties\": { \"start\": { \"type\": \"string\", \"format\": \"date-time\" } }\n    }\n  }\n}",
      },
      {
        level: "hard",
        task: "Design a dedupe step for n8n using a data table or database: what is stored and what happens on a repeat?",
        hint: "Insert the event ID with a unique constraint.",
        solution: "Table seen_events(event_id unique, received_at).\nStep 1: insert event_id.\nIf insert succeeds: continue the workflow.\nIf unique violation: stop and return 200.\nPrune rows older than 7 days.\nTest by sending the same event twice and counting approval requests (expect 1).",
      },
    ],
    faq: [
      { q: "Why not just send the whole transcript?", a: "n8n needs only the structured fields. Less data means less privacy risk and a simpler contract." },
      { q: "How do I secure the n8n webhook?", a: "Use HTTPS and an authentication option on the Webhook node, such as a header secret. Keep the secret out of source control." },
      { q: "What does 202 mean here?", a: "Accepted: the event was received and will be processed later." },
    ],
  },

  "voice-n8n-integration/voice-live-handoff-and-fallback": {
    plain: [
      "Even a good voice agent sometimes should stop and let a person take over. A caller may ask for one, the agent may fail twice in a row, or the question may be outside what the agent is allowed to do.",
      "When you hand off, the person should know what the call is about. That does not mean the whole transcript. Send a short summary that your team has approved: the reason, what has been collected and what the caller agreed to.",
      "Things also break. The calendar may be down, n8n may be unreachable or the connection may drop. Plan what the agent says for each, in plain words, before it happens.",
      "The key rule is honesty. Do not say booked when it is only queued. Do not guess free times. Offer a callback or a text, and make sure the request is saved so nobody has to start over.",
    ],
    deepDive: [
      {
        heading: "When to hand off",
        body: "Define triggers in advance: the caller says person, two misunderstandings in a row, a topic on your out-of-scope list, or distress in the caller's voice. Make the rule a plain list that the team can read and test. After the trigger, say what happens next: transferring now, or a callback by a named time. If nobody is available, offer to take a message.",
        bullets: ["Caller asks for a person", "Two failed turns", "Out-of-scope topic", "Nobody available: take a message"],
      },
      {
        heading: "The approved context summary",
        body: "The summary is a short record produced from fields, not from a free-form dump. Include the reason, the slots collected, consent state and the last step reached. Leave out payment details, health details you did not need and anything the policy excludes. Build it from typed fields so it is predictable and easy to review.",
        visual: {
          type: "tree",
          title: "Handoff summary fields",
          root: "Approved summary",
          children: [
            { label: "Reason", children: ["Book", "Move", "Cancel", "Other"] },
            { label: "Collected slots", children: ["Name", "Requested time", "Time zone"] },
            { label: "Consent", children: ["Text confirmation: yes or no"] },
            { label: "Last step", children: ["Read-back done?", "Proposal sent?"] },
          ],
        },
      },
      {
        heading: "Fallbacks for each dependency",
        body: "Calendar down: say you cannot check right now, offer a callback or a text, and save the request. n8n unreachable: write the event to a retry queue and say the request is recorded, not confirmed. Voice link down: because call state sits on your server, you can text the caller a link or call back with the details already saved. Test each failure on purpose with a fake that always fails.",
        bullets: ["Calendar: callback or text, never guess", "n8n: queue and retry the same event ID", "Voice link: recover from saved call state", "Test with fakes that fail"],
      },
      {
        heading: "Recovering from a dropped connection",
        body: "When the link drops, keep the session open on the server for a short time. If the caller reconnects, resume where the call stopped and read back the last agreed detail. If they do not, send a text with the request status and a way to continue. Record the end reason, so you can tell hang-ups from failures later.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Decision when a turn fails",
        steps: [
          { label: "Turn fails", detail: "Misheard or tool error." },
          { label: "Retry once", detail: "Ask in a simpler way." },
          { label: "Fails again?", detail: "Count failed turns." },
          { label: "Offer a person", detail: "Send approved summary." },
          { label: "No one available", detail: "Take a message or text." },
        ],
      },
    ],
    examples: [
      {
        title: "Calendar outage script",
        explanation: "The calendar tool times out. The agent offers a callback and saves the request, so nobody asks the caller to start again.",
        code: {
          lang: "text",
          code: "Assistant: I cannot check the calendar right now.\nAssistant: I can take your details and someone will call you back today. Is that okay?\nCaller: Yes.\nAssistant: Done. I have noted Tuesday afternoon, London time. Goodbye.",
        },
      },
      {
        title: "A handoff summary object",
        explanation: "A person receives this record when the call is transferred. It is built from typed fields and holds nothing extra.",
        code: {
          lang: "json",
          code: "{\n  \"reason\": \"book\",\n  \"slots\": { \"name\": \"Priya Raman\", \"start\": \"2026-12-08T15:00:00+00:00\", \"time_zone\": \"Europe/London\" },\n  \"consent\": { \"sms_confirmation\": true },\n  \"last_step\": \"read_back_done\"\n}",
        },
      },
    ],
    cheatSheet: [
      "Hand off on request, after two failed turns or off-topic.",
      "Summary comes from approved typed fields only.",
      "Calendar down: offer callback; never guess availability.",
      "n8n down: queue the event, say requested not confirmed.",
      "Keep call state on the server to recover from dropped links.",
      "Test every failure with a fake that always fails.",
    ],
    quiz: [
      {
        q: "What should a handoff summary contain?",
        options: ["The reason, collected slots and consent, as approved", "The full transcript", "The raw audio", "Nothing at all"],
        answer: 0,
        why: "A short approved summary saves the caller repeating themselves without oversharing.",
      },
      {
        q: "The calendar is down. What is the right action?",
        options: ["Guess a free time", "Say the booking is confirmed", "Hang up", "Offer a callback and save the request"],
        answer: 3,
        why: "Never guess availability; offer an alternative and keep the details.",
      },
      {
        q: "n8n is unreachable. What should the agent say?",
        options: ["The booking is confirmed", "The request is recorded and will be reviewed", "Nothing can be done", "Please call again tomorrow"],
        answer: 1,
        why: "The event is queued for retry, so the honest status is recorded, not confirmed.",
      },
      {
        q: "Why keep call state on the server?",
        options: ["It reduces audio quality", "Models forget their names", "A dropped connection can be recovered from saved details", "It makes tools slower"],
        answer: 2,
        why: "Saved state lets you resume or text the caller without starting over.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List four handoff triggers.",
        hint: "One is the caller asking.",
        solution: "Caller says person.\nTwo failed turns in a row.\nOut-of-scope topic.\nCaller sounds distressed.",
      },
      {
        level: "medium",
        task: "Write the agent's lines for an n8n outage during a booking.",
        hint: "Say requested, not confirmed.",
        solution: "I have your request saved for Tuesday at 3 pm, London time.\nOur team will confirm it by text.\nIf you do not hear back by tomorrow noon, call us on the number in the text.",
      },
      {
        level: "hard",
        task: "Design a failure test that makes each dependency fail and checks the spoken fallback.",
        hint: "Use fakes that always time out.",
        solution: "Fake calendar: always timeout -> expect callback offer, request saved.\nFake n8n: returns 503 -> expect event in retry queue, say requested.\nDrop websocket mid-call -> expect state kept 2 minutes, text sent.\nAssert none say confirmed.",
      },
    ],
    faq: [
      { q: "Should the person see the whole transcript?", a: "Usually a short approved summary is better. Share more only if your policy allows it and it helps." },
      { q: "What if nobody is free to take the call?", a: "Take a message or offer a callback, and save the request so the caller does not have to repeat it." },
      { q: "How do I test failures?", a: "Use fake services that always time out or return errors, and check that the spoken reply and saved state are right." },
    ],
  },
};

export default extra;
