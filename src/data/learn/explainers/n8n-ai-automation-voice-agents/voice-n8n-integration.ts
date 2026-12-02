import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "voice-n8n-integration/voice-fast-tool-adapter": {
    summary:
      "A tool adapter is a small service the voice model calls for quick lookups, such as checking availability or proposing a booking. It must answer in well under a second, so it validates inputs, checks who the caller is, sets short timeouts and returns a safe answer when something fails.",
    analogy: "It is the counter clerk who answers quick questions straight away, and says I will check and call you back when the answer takes longer.",
    visuals: [
      {
        type: "flow",
        title: "Inside one tool call",
        steps: [
          { label: "Tool call arrives", detail: "Name and arguments from the model." },
          { label: "Check identity", detail: "Session and caller from your own state." },
          { label: "Validate arguments", detail: "Types, ranges, allowed values." },
          { label: "Query with timeout", detail: "Calendar lookup, short limit." },
          { label: "Return result or safe failure" },
        ],
      },
    ],
    keyPoints: [
      "Define each tool with a clear name and a typed JSON schema for its arguments.",
      "Take the caller identity from your session, never from model-written arguments.",
      "Validate again at the service, even if the schema already checked them.",
      "Set a short timeout and return a polite failure the model can speak.",
      "Offer a proposal tool, not a final booking tool, when a person must approve.",
    ],
    terms: [
      { term: "Tool schema", meaning: "A description of a tool's name and its argument types." },
      { term: "Adapter", meaning: "A thin service between the voice model and your systems." },
      { term: "Timeout", meaning: "A time limit after which the call gives up." },
      { term: "Safe failure", meaning: "An error reply that reveals nothing private and tells the caller what to do." },
      { term: "Proposal", meaning: "A requested booking that waits for approval." },
    ],
    example: {
      lang: "python",
      code: "from pydantic import BaseModel, Field\n\nclass AvailabilityArgs(BaseModel):\n    date: str = Field(pattern=r\"^\\d{4}-\\d{2}-\\d{2}$\")\n    time_zone: str\n    duration_minutes: int = Field(ge=15, le=120)\n\n@app.post(\"/tools/check_availability\")\nasync def check(args: AvailabilityArgs, session=Depends(current_session)):\n    try:\n        return await asyncio.wait_for(find_slots(session.caller_id, args), 1.5)\n    except asyncio.TimeoutError:\n        return {\"ok\": False, \"say\": \"I cannot check just now. Shall I take a message?\"}",
      caption: "Validated arguments, identity from the session, a 1.5 second limit.",
    },
    pitfalls: [
      "Trusting a caller_id the model passes as an argument.",
      "No timeout, so a slow calendar leaves silence on the line.",
      "Returning raw error text that includes internal names.",
    ],
    check: [
      { q: "Where should the caller identity come from?", a: "From your own session state, not from arguments the model wrote." },
      { q: "Why return a polite failure message?", a: "So the agent can say something useful and the caller is not left in silence." },
    ],
  },

  "voice-n8n-integration/voice-to-n8n-event-contract": {
    summary:
      "The quick availability reply and the slower workflow work are two different jobs. The voice session sends n8n a structured event with a session ID, an event ID, the verified actor, consent state and the requested slot. n8n reviews and acts later, then the caller is told the result.",
    visuals: [
      {
        type: "sequence",
        title: "Fast reply, slow review",
        actors: ["Voice session", "Tool adapter", "n8n"],
        messages: [
          { from: 0, to: 1, label: "Propose booking for Tuesday 3 pm" },
          { from: 1, to: 2, label: "POST event with IDs, actor, consent, slot" },
          { from: 2, to: 1, label: "202 Accepted (reply fast)" },
          { from: 1, to: 0, label: "Requested, awaiting approval" },
          { from: 2, to: 2, label: "Review, approve, write calendar" },
          { from: 2, to: 0, label: "Later: confirmation by text" },
        ],
      },
    ],
    keyPoints: [
      "Write the event as a versioned JSON schema before building the workflow.",
      "Include session_id and a unique event_id so retries do not duplicate work.",
      "Carry the verified actor and consent state. Do not make n8n guess them.",
      "Reply to the voice session quickly. Do the slow review asynchronously.",
      "Confirm back to the caller later by a channel they agreed to, such as text.",
    ],
    terms: [
      { term: "Event contract", meaning: "The agreed shape of the message between two systems." },
      { term: "Event ID", meaning: "A unique ID used to spot duplicate deliveries." },
      { term: "Verified actor", meaning: "The caller identity your server has checked." },
      { term: "Webhook", meaning: "An HTTP endpoint that receives events, such as n8n's Webhook node." },
      { term: "Asynchronous", meaning: "Done later, without making the caller wait." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"schema_version\": \"1\",\n  \"event_id\": \"evt_01HZ-example\",\n  \"session_id\": \"ses_8f3a\",\n  \"type\": \"booking.proposed\",\n  \"actor\": { \"caller_id\": \"c_123\", \"verified\": true },\n  \"consent\": { \"sms_confirmation\": true },\n  \"slot\": { \"start\": \"2026-12-08T15:00:00+00:00\", \"time_zone\": \"Europe/London\", \"duration_minutes\": 30 }\n}",
      caption: "One proposal event sent to an n8n Webhook node.",
    },
    pitfalls: [
      "Making the caller wait on the whole workflow instead of replying 202 and continuing.",
      "No event ID, so a retried request creates two proposals.",
      "Sending the full transcript when the workflow only needs the slot.",
    ],
    check: [
      { q: "Why include an event ID?", a: "It lets n8n recognise and ignore a duplicate delivery of the same event." },
      { q: "Why separate the fast reply from review?", a: "The caller should not wait in silence while a person or slow system approves the booking." },
      { q: "What does the verified actor field tell n8n?", a: "Which caller your server has already identified, so n8n does not trust a name from speech." },
    ],
  },

  "voice-n8n-integration/voice-live-handoff-and-fallback": {
    summary:
      "Sometimes the right move is to give the call to a person, and sometimes a dependency is down. Hand off with a short approved summary so the caller does not repeat themselves, and prepare a polite fallback for a calendar outage, an unreachable n8n and a dropped connection.",
    visuals: [
      {
        type: "tree",
        title: "What can go wrong, and the fallback",
        root: "Live call",
        children: [
          { label: "Calendar down", children: ["Say you cannot check now", "Offer a callback or text"] },
          { label: "n8n unreachable", children: ["Save the event to a retry queue", "Tell caller it is requested"] },
          { label: "Connection drops", children: ["Keep call state on server", "Resume or text the caller"] },
          { label: "Caller asks for a person", children: ["Send approved summary", "Transfer or schedule callback"] },
        ],
      },
    ],
    keyPoints: [
      "Hand off when the caller asks, when two turns fail, or when the topic is out of scope.",
      "Pass an approved summary: reason, collected slots and consent, nothing else.",
      "When the calendar is down, never guess availability. Offer a callback.",
      "When n8n is down, queue the event for retry and say the request is recorded.",
      "Keep call state on the server so a dropped link can be recovered.",
    ],
    terms: [
      { term: "Handoff", meaning: "Passing the caller to a human." },
      { term: "Approved summary", meaning: "A short context note that has been agreed as safe to share." },
      { term: "Fallback", meaning: "A planned alternative when a step fails." },
      { term: "Retry queue", meaning: "A store of events waiting to be sent again." },
      { term: "Graceful degradation", meaning: "Doing less, but doing it safely, when part of the system fails." },
    ],
    pitfalls: [
      "Saying booked when the event is only stuck in a retry queue.",
      "Passing the whole transcript to the human agent.",
      "Hanging up in silence when the calendar times out.",
    ],
    check: [
      { q: "What belongs in a handoff summary?", a: "The reason for the call, the slots collected so far and consent state, as approved by your policy." },
      { q: "What do you say when the calendar is down?", a: "That you cannot check now, and offer a callback or a text instead of guessing." },
    ],
  },
};

export default explainers;
