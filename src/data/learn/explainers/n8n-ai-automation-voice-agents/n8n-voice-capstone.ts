import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "n8n-voice-capstone/voice-desk-capstone-design": {
    summary:
      "Before you build anything, write down how the appointment desk behaves. You draw two separate diagrams: the live conversation, which must feel fast, and the background workflow, which must be careful. Then you fix the schemas, the people who may approve, and the numbers that say the desk works.",
    analogy:
      "A restaurant has a waiter who talks to guests quickly and a kitchen that cooks carefully; the order slip between them is your event schema.",
    visuals: [
      {
        type: "sequence",
        title: "Live conversation (synchronous)",
        actors: ["Caller", "Voice adapter", "Availability tool"],
        messages: [
          { from: 0, to: 1, label: "Speech or typed transcript" },
          { from: 1, to: 2, label: "Read-only lookup: date range, service" },
          { from: 2, to: 1, label: "Three free slots" },
          { from: 1, to: 0, label: "Reads slots back, asks to confirm" },
          { from: 0, to: 1, label: "Picks one slot" },
          { from: 1, to: 0, label: "Says: request sent, you will get a message" },
        ],
      },
      {
        type: "flow",
        title: "Background workflow (asynchronous)",
        steps: [
          { label: "Proposal event", detail: "Signed, has an event key" },
          { label: "Validate and deduplicate" },
          { label: "Wait for review", detail: "Approved actor only" },
          { label: "Idempotent calendar update" },
          { label: "Audit record" },
        ],
      },
    ],
    keyPoints: [
      "The caller never waits for a booking. The voice side only reads slots and sends a proposal.",
      "Pending, rejected, expired and failed are separate states. Only confirmed means a calendar entry exists.",
      "Every event and tool call has a written schema, so bad input is refused before it reaches n8n.",
      "The review policy names who may approve and what happens if nobody answers in time.",
      "Success criteria are numbers you can test, such as zero duplicate bookings across 20 cases.",
    ],
    terms: [
      { term: "Proposal", meaning: "A request to book a slot that nobody has approved yet." },
      { term: "Event key", meaning: "A stable ID for one proposal, used to spot repeats." },
      { term: "Call state", meaning: "Where a session or proposal is: pending, confirmed, rejected, expired or failed." },
      { term: "Approved actor", meaning: "A named reviewer who is allowed to approve bookings." },
      { term: "Disclosure", meaning: "A short statement that the caller is talking to an automated assistant." },
    ],
    example: {
      lang: "json",
      caption: "One proposal event, with synthetic data.",
      code: "{\n  \"eventKey\": \"evt_2026-12-04_s1_0007\",\n  \"sessionId\": \"sess_demo_01\",\n  \"slotId\": \"slot_2026-12-09T10:00\",\n  \"service\": \"consultation\",\n  \"callerRef\": \"caller_demo_01\",\n  \"state\": \"pending\",\n  \"createdAt\": \"2026-12-04T09:15:00Z\"\n}",
    },
    pitfalls: [
      "Drawing one diagram for everything. The live part and the review part have different speed rules.",
      "Giving the voice tool write access to the calendar. It should only read and propose.",
      "Leaving out what happens when no reviewer answers.",
    ],
    check: [
      { q: "Why draw two diagrams?", a: "The conversation must answer in a second or two. The review and booking can take minutes and need approval, so they follow different rules." },
      { q: "Which states are not a booking?", a: "Pending, rejected, expired and failed. Only confirmed has a calendar entry." },
      { q: "What does the voice tool adapter own?", a: "Authentication, schema checks and the fast read-only availability call." },
    ],
  },

  "n8n-voice-capstone/voice-desk-capstone-build": {
    summary:
      "You build the desk locally with no paid services. A transcript mode stands in for speech, a small mock service holds the calendar, and n8n runs the proposal, review and update. Each step leaves evidence you can inspect.",
    analogy:
      "It is a flight simulator: the controls and checks are real, but nothing leaves the ground.",
    visuals: [
      {
        type: "layers",
        title: "Local lab parts",
        layers: [
          { label: "Transcript runner", detail: "Replays fixed caller lines" },
          { label: "Voice tool adapter", detail: "Schema check and availability lookup" },
          { label: "n8n proposal workflow", detail: "Webhook, validation, Wait for review" },
          { label: "Review form or approve link", detail: "Needs a reviewer credential" },
          { label: "Mock calendar service", detail: "Applies updates by event key" },
        ],
      },
      {
        type: "compare",
        title: "Safe update versus unsafe update",
        columns: [
          { title: "Idempotent", points: ["Checks the event key first", "Repeat call returns the old result", "One booking per approval", "Outcome is saved"] },
          { title: "Naive", points: ["Writes on every call", "A retry makes a second booking", "Lost acknowledgement causes doubles", "No record of the outcome"] },
        ],
      },
    ],
    keyPoints: [
      "Start with transcript mode. Add real speech later only if you want to, and treat it as optional.",
      "The availability tool is read-only and returns only the slots the caller may see.",
      "The review step uses the n8n Wait node, which pauses the execution until an approval arrives.",
      "The calendar update uses the event key, so a replay changes nothing.",
      "Every run writes one audit record with session, execution and proposal IDs.",
    ],
    terms: [
      { term: "Webhook node", meaning: "The n8n node that starts a workflow when it receives an HTTP request." },
      { term: "Wait node", meaning: "Pauses a workflow until a time passes or a call resumes it." },
      { term: "Mock calendar", meaning: "A small local service that stands in for a real calendar." },
      { term: "Idempotent", meaning: "Doing it twice has the same effect as doing it once." },
      { term: "Audit record", meaning: "A saved line saying who did what, when and why." },
    ],
    example: {
      lang: "bash",
      caption: "Replay a fixed transcript against the adapter. Names are placeholders.",
      code: "curl -s -X POST http://localhost:8080/transcript \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\"sessionId\":\"sess_demo_01\",\"text\":\"Book me Tuesday at ten\"}'\n# expect: {\"slots\":[\"slot_2026-12-08T10:00\"],\"state\":\"offered\"}",
    },
    pitfalls: [
      "Using real names, phone numbers or credentials in the lab. Use synthetic data only.",
      "Approving through a link anyone can open. The review must be authenticated.",
      "Skipping the audit record because the booking worked.",
    ],
    check: [
      { q: "Why start with a transcript mode?", a: "It is free, repeatable and lets you test the whole flow without microphones or phone lines." },
      { q: "What makes the calendar update safe to retry?", a: "It checks the event key and returns the saved result instead of writing again." },
      { q: "What does the Wait node do here?", a: "It holds the proposal until an approved reviewer resumes it." },
    ],
  },

  "n8n-voice-capstone/voice-desk-capstone-verify": {
    summary:
      "You prove the desk is safe with a fixed matrix of 20 cases. Each case has an input, an expected state and an expected calendar result. The rule is simple: zero unintended or duplicate bookings.",
    analogy:
      "It is a fire drill: you trigger the bad day on purpose, on a quiet afternoon, and watch what happens.",
    visuals: [
      {
        type: "tree",
        title: "The 20-case matrix, grouped",
        root: "Fixture suite",
        children: [
          { label: "Duplicates", children: ["Same event twice", "Replay after success", "Lost acknowledgement"] },
          { label: "Review outcomes", children: ["Approve", "Reject", "Expire with no answer"] },
          { label: "Session problems", children: ["Caller interrupts", "Session cancelled", "Disconnect mid turn"] },
          { label: "Bad input", children: ["Ambiguous date", "Past date", "Unknown service"] },
          { label: "Access and timing", children: ["Denied reviewer", "Tool timeout", "Slot taken meanwhile"] },
        ],
      },
    ],
    keyPoints: [
      "Each case lists input, expected state, expected calendar entries and expected audit lines.",
      "Duplicate and replayed events must end with exactly one booking or none.",
      "Rejected, expired and cancelled proposals must leave the calendar untouched.",
      "Denied permissions and timeouts must fail safely and be visible in the audit record.",
      "n8n pinned data and the execution list let you rerun a case and see what each node did.",
    ],
    terms: [
      { term: "Test matrix", meaning: "A table of cases with inputs and expected results." },
      { term: "Fixture", meaning: "Fixed sample input used to repeat a test." },
      { term: "Pinned data", meaning: "Sample output saved on an n8n node so it can be rerun." },
      { term: "Expiry", meaning: "A proposal that is dropped because nobody reviewed it in time." },
      { term: "Reconcile", meaning: "Compare saved outcomes with the calendar to find mismatches." },
    ],
    pitfalls: [
      "Only testing the happy path. Most value comes from the failure cases.",
      "Counting a run as passed because no error showed, without checking the calendar.",
      "Letting one case leave data behind that changes the next case. Reset the mock calendar between cases.",
    ],
    check: [
      { q: "What is the pass rule?", a: "All 20 cases end in the expected state, with zero unintended or duplicate bookings." },
      { q: "What should happen to a rejected proposal?", a: "It becomes rejected, the calendar is unchanged and an audit line records who rejected it." },
      { q: "Why reset the calendar between cases?", a: "So one case cannot hide or cause a result in another." },
    ],
  },

  "n8n-voice-capstone/voice-desk-capstone-release": {
    summary:
      "The last step is to package the work so someone else can run it, trust it and shut it down. You export clean workflows, keep a redacted trace as evidence, write cost assumptions, and finish with an incident runbook and a teardown list.",
    analogy:
      "It is handing over a house: keys, a manual, a list of what to do if something breaks, and how to switch it all off.",
    visuals: [
      {
        type: "flow",
        title: "Release path",
        steps: [
          { label: "Export workflows", detail: "No credentials inside" },
          { label: "Sanitise and review the JSON" },
          { label: "Import into a clean lab" },
          { label: "Run the 20 cases" },
          { label: "Save evidence and sign off" },
        ],
      },
      {
        type: "compare",
        title: "What goes in the release pack",
        columns: [
          { title: "Evidence", points: ["Fixture results", "Redacted execution trace", "Audit sample"] },
          { title: "Operations", points: ["Incident runbook", "Rollback steps", "Teardown checklist"] },
          { title: "Planning", points: ["Cost per run", "Cost per minute", "Hosted design notes"] },
        ],
      },
    ],
    keyPoints: [
      "An exported workflow can contain IDs and names. Read it before sharing and keep secrets out.",
      "Credentials are mapped by name on import, then recreated in the new instance.",
      "A redacted trace shows node order and results without audio, personal data or tokens.",
      "Cost is stated as per-run and per-minute assumptions, clearly marked as estimates.",
      "Teardown removes containers, volumes, test credentials and any provider keys.",
    ],
    terms: [
      { term: "Export", meaning: "Saving a workflow as a JSON file." },
      { term: "Sanitise", meaning: "Removing secrets and private details from a file." },
      { term: "Runbook", meaning: "Step-by-step instructions for handling a known problem." },
      { term: "Rollback", meaning: "Going back to the last known good version." },
      { term: "Queue mode", meaning: "An n8n setup where workers run executions, used when scaling." },
    ],
    pitfalls: [
      "Committing an export or env file that holds a real key. Scan it first.",
      "Quoting a cost as a fact. It depends on your provider, prices and call length.",
      "Forgetting teardown, so a test key or container keeps running.",
    ],
    check: [
      { q: "Do exported workflows carry credential secrets?", a: "They should not. They reference credentials by name, and you recreate the secrets in the target instance." },
      { q: "What must a redacted trace leave out?", a: "Raw audio, personal details and tokens." },
      { q: "Why write a rollback checklist?", a: "So a bad release can be reversed quickly and calmly." },
    ],
  },
};

export default explainers;
