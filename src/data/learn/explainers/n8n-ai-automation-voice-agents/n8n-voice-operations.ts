import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "n8n-voice-operations/voice-workflow-telemetry": {
    summary:
      "When a caller says a booking is wrong, you need to follow that call through every system it touched. A single correlation ID carried from the call to the n8n execution to the calendar action makes that possible. You record timings, retries and cost on the way, and you leave raw audio out.",
    analogy: "It is a parcel tracking number: one code that lets you see every hand the parcel passed through.",
    visuals: [
      {
        type: "sequence",
        title: "One correlation ID across the systems",
        actors: ["Voice session", "n8n workflow", "Review queue", "Calendar"],
        messages: [
          { from: 0, to: 1, label: "Proposal event with correlation ID" },
          { from: 1, to: 1, label: "Log execution ID and proposal ID" },
          { from: 1, to: 2, label: "Send for review, start the timer" },
          { from: 2, to: 1, label: "Approved, review time recorded" },
          { from: 1, to: 3, label: "Create booking with idempotency key" },
          { from: 3, to: 1, label: "Action ID returned and logged" },
        ],
      },
    ],
    keyPoints: [
      "Create the correlation ID once, at the start of the session, and pass it in every event and log line.",
      "Record the n8n execution ID, the proposal ID and the downstream action ID next to it.",
      "Measure queue age (how long an event waited), review time, retry count and cost per run.",
      "Log metadata and outcomes, not raw audio or full transcripts. Store a redacted summary if you need text.",
      "Set the log level and output on your n8n instance so execution details are kept somewhere you can search.",
    ],
    terms: [
      { term: "Correlation ID", meaning: "One identifier shared by every record about the same request." },
      { term: "Execution ID", meaning: "The number n8n gives to one run of a workflow." },
      { term: "Trace", meaning: "A connected record of the steps one request took." },
      { term: "Queue age", meaning: "How long the oldest waiting item has been waiting." },
      { term: "Redaction", meaning: "Removing or masking personal data before storing it." },
    ],
    pitfalls: [
      "Making a new ID in each system, so you cannot join the records later.",
      "Logging the raw audio or full transcript because it makes debugging easier today.",
      "Measuring only averages. A slow tail of reviews is what callers notice.",
    ],
    check: [
      { q: "What does a correlation ID let you do?", a: "Find every log line, execution and action that belongs to one call." },
      { q: "Name two timings worth measuring.", a: "For example queue age and review time." },
      { q: "Why keep raw audio out of telemetry?", a: "It is sensitive personal data and logs are usually widely readable and kept for a long time." },
    ],
  },

  "n8n-voice-operations/voice-incident-recovery": {
    summary:
      "Things will fail: a turn is lost, a request expires, a write stops half way. Recovery means collecting redacted evidence, finding the exact step that failed, replaying safely, and checking the calendar so nothing is booked twice. You then write down what happened.",
    analogy: "It is like a bank fixing a failed transfer: first check whether the money moved, and only then try again.",
    visuals: [
      {
        type: "flow",
        title: "Recover from a failed workflow safely",
        steps: [
          { label: "Collect evidence", detail: "Redacted logs and execution data" },
          { label: "Find the failed step", detail: "Open the execution in n8n" },
          { label: "Check the calendar", detail: "Did the write happen?" },
          { label: "Replay or repair", detail: "Use the idempotency key" },
          { label: "Reconcile", detail: "One booking, one audit record" },
          { label: "Write it up", detail: "Cause, fix, prevention" },
        ],
      },
      {
        type: "compare",
        title: "Three common failure types",
        columns: [
          { title: "Failed turn", points: ["Caller heard nothing or the wrong thing", "Check session logs and latency", "Often safe to retry the turn"] },
          { title: "Expired request", points: ["Review took too long", "Do not book silently", "Tell the caller and offer a new proposal"] },
          { title: "Incomplete write", points: ["Calendar may or may not have changed", "Look first, then act", "Replay only with the same key"] },
        ],
      },
    ],
    keyPoints: [
      "Look before you replay. Check the calendar to see whether the first attempt actually wrote something.",
      "Use the failed execution in n8n to find the node that stopped and the data it received.",
      "Replaying with the same idempotency key makes a second booking impossible.",
      "Work from redacted evidence. Mask names, numbers and audio references before sharing.",
      "End with a short write-up: what happened, impact, cause, fix and what prevents it next time.",
    ],
    terms: [
      { term: "Reconcile", meaning: "Compare two records and fix any difference." },
      { term: "Idempotency key", meaning: "A unique value that makes a repeated request count only once." },
      { term: "Incomplete write", meaning: "An action that started but may not have finished." },
      { term: "Postmortem", meaning: "A short written review of an incident, focused on learning, not blame." },
    ],
    pitfalls: [
      "Pressing retry immediately and creating a second booking.",
      "Pasting unredacted caller data into a chat or ticket to get help.",
      "Fixing the one booking but never finding why it failed.",
    ],
    check: [
      { q: "What do you do before replaying a failed workflow?", a: "Check the calendar to see whether the first attempt already made the change." },
      { q: "What stops a replay from creating a duplicate?", a: "Sending the same idempotency key, so the system treats it as the same request." },
      { q: "What goes into an incident write-up?", a: "What happened, who was affected, the cause, the fix and the prevention." },
    ],
  },

  "n8n-voice-operations/automation-pilot-and-cost": {
    summary:
      "Before a full launch, run a small inbound pilot with clear numbers and named owners. You work out what one workflow run and one call minute cost, agree who looks after the system, set how long data is kept, and write a rollback checklist you could follow at night.",
    analogy: "A pilot is a soft opening: few customers, close watching, and an easy way to close the door again.",
    visuals: [
      {
        type: "layers",
        title: "What a pilot needs in place",
        layers: [
          { label: "Scope", detail: "One number, set hours, a small caller group" },
          { label: "Cost model", detail: "Per run and per minute" },
          { label: "Ownership", detail: "Who is on call, who reviews, who updates prompts" },
          { label: "Data rules", detail: "Retention period and deletion" },
          { label: "Rollback", detail: "Switch calls back to a human line" },
        ],
      },
      {
        type: "flow",
        title: "Cost per booked appointment",
        steps: [
          { label: "Call minutes", detail: "Speech and model usage" },
          { label: "Workflow runs", detail: "n8n executions and hosting" },
          { label: "Review time", detail: "Staff minutes per proposal" },
          { label: "Divide by bookings", detail: "Cost per appointment" },
        ],
      },
    ],
    keyPoints: [
      "Calculate cost two ways: per workflow run and per call minute, then divide by completed bookings.",
      "Use current price pages from your providers. Prices change, so never copy numbers from an old article.",
      "Keep the pilot small and inbound only, with a human fallback always available.",
      "Name an owner for each job: on call, review queue, prompt changes, and data retention.",
      "Write a rollback checklist: stop the new route, send calls to a person, disable the workflow, and confirm no pending bookings are stranded.",
    ],
    terms: [
      { term: "Pilot", meaning: "A small, time-limited real-world trial." },
      { term: "Retention", meaning: "How long you keep data before deleting it." },
      { term: "Runbook", meaning: "Step-by-step instructions for operating or fixing a system." },
      { term: "SLO", meaning: "A service level objective: a target for how well the service should perform." },
    ],
    pitfalls: [
      "Counting only model cost and forgetting review time and hosting.",
      "Starting with no owner for the review queue, so proposals expire unseen.",
      "Having no tested way to send calls back to a human.",
    ],
    check: [
      { q: "Which two cost views should a pilot calculate?", a: "Cost per workflow run and cost per call minute." },
      { q: "Why name owners before launch?", a: "Someone must watch the queue and respond to incidents, or problems wait unseen." },
      { q: "What is the first line of a rollback checklist?", a: "Stop sending new calls to the agent and route them to a human." },
    ],
  },
};

export default explainers;
