import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "n8n-voice-operations/voice-workflow-telemetry": {
    plain: [
      "Imagine a caller says their appointment is wrong. To find out why, you need to follow that one call through the voice agent, the n8n workflow, the review step and the calendar. Without a shared label on every record, that is guesswork.",
      "The label is a correlation ID. You create it when the session starts and pass it along in every event, every log line and every call to another system. Then one search finds the whole story.",
      "Alongside it, record the n8n execution ID, the proposal ID, and the ID of the final calendar action. Add some timings: how long an event waited in the queue, how long a person took to review it, how many retries happened, and what the run cost.",
      "One thing to leave out is raw audio. Audio and full transcripts are personal data and logs are read by many people. Store IDs, states, timings and short redacted summaries instead.",
    ],
    deepDive: [
      {
        heading: "One ID, carried end to end",
        body: "Generate a random ID, such as a UUID, when the call or browser session begins. Put it in the proposal event as a field and as a header on every request. In n8n, the expression $execution.id gives the current execution ID, so write both IDs into each log record. Downstream systems should store the correlation ID too, for example in the booking notes. Every hop that drops the ID is a hole in your trace, so test for it with a fixture.",
        bullets: ["Create it once at session start", "Pass it in the body and a header", "Log it with the execution ID", "Store it on the booking", "Test that no hop drops it"],
        visual: {
          type: "tree",
          title: "IDs that hang off one correlation ID",
          root: "Correlation ID",
          children: [
            { label: "Voice side", children: ["Session ID", "Turn numbers"] },
            { label: "n8n side", children: ["Execution ID", "Proposal ID"] },
            { label: "Calendar side", children: ["Idempotency key", "Action ID"] },
          ],
        },
      },
      {
        heading: "What to measure",
        body: "Four numbers tell you most of what you need. Queue age is how long the oldest waiting item has waited, and it warns you early when workers are behind. Review time is the gap between a proposal being sent and a decision. Retry count shows flaky dependencies. Cost per run adds model, speech and hosting charges. Record each as a number with a timestamp, and look at the median and the slow tail. Google SRE guidance suggests watching latency, traffic, errors and saturation, and these map onto that idea.",
        bullets: ["Queue age", "Review time", "Retries per run", "Cost per run", "Errors by step"],
      },
      {
        heading: "Logging in n8n",
        body: "n8n writes logs to the console by default and you can set the level and the output destination with environment variables, such as N8N_LOG_LEVEL and N8N_LOG_OUTPUT. Check the current logging page for the exact settings in your version. For application level telemetry, add a Code node or an HTTP Request node that sends one structured record per run to your log store. Structured means fields, not sentences, so a search for the correlation ID is exact.",
      },
      {
        heading: "Keeping audio out",
        body: "Decide a rule once: audio never enters telemetry. Keep a reference only if you must, such as a storage path with its own access control and short retention. Transcripts can contain names and phone numbers, so log a redacted summary: intent, slot names, outcome, not values. A simple test is to search your logs for a phone number pattern. If it finds one, your redaction has a hole.",
        visual: {
          type: "compare",
          title: "What to log and what to leave out",
          columns: [
            { title: "Log", points: ["Correlation, execution and proposal IDs", "State and outcome", "Timings and retry counts", "Cost per run"] },
            { title: "Leave out", points: ["Raw audio", "Full transcripts", "Phone numbers and emails", "Secrets and tokens"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Timings along one booking",
        steps: [
          { label: "Event sent", detail: "t0" },
          { label: "Picked up by n8n", detail: "queue age = t1 - t0" },
          { label: "Proposal created", detail: "t2" },
          { label: "Reviewed", detail: "review time = t3 - t2" },
          { label: "Booked", detail: "t4" },
        ],
      },
    ],
    examples: [
      {
        title: "A structured log record",
        explanation: "Each workflow run writes one line like this to your log store. It has the IDs for joining, the timings for dashboards, and no personal data. A search for the correlation ID shows the whole call.",
        code: {
          lang: "json",
          code: "{\n  \"ts\": \"2026-12-02T10:15:04Z\",\n  \"correlation_id\": \"c-7f3a9\",\n  \"execution_id\": \"1042\",\n  \"proposal_id\": \"p-77\",\n  \"state\": \"approved\",\n  \"queue_age_ms\": 850,\n  \"review_ms\": 41200,\n  \"retries\": 1,\n  \"cost_usd\": 0.012\n}",
        },
      },
      {
        title: "Tracing a complaint",
        explanation: "A caller says they were booked for the wrong time. You take the session ID from the call record, search the logs for its correlation ID, and see the proposal, the review decision and the calendar action in order. The proposal time and the calendar time differ, so the bug is in the write step, not the conversation.",
      },
    ],
    cheatSheet: [
      "Create one correlation ID at session start; pass it everywhere.",
      "Log execution ID, proposal ID and action ID with it.",
      "Measure queue age, review time, retries and cost per run.",
      "In n8n, $execution.id gives the current execution ID.",
      "Never log raw audio, full transcripts or contact details.",
      "Use structured fields so searches are exact.",
    ],
    quiz: [
      { q: "What is the main job of a correlation ID?", options: ["Encrypt audio", "Count minutes", "Pick the model", "Join records about one request across systems"], answer: 3, why: "A shared ID lets one search find every record for the same call." },
      { q: "What does queue age warn you about?", options: ["Workers falling behind", "A wrong password", "Low model quality", "A full disk only"], answer: 0, why: "A rising queue age means events wait longer before being processed." },
      { q: "Which is safe to put in telemetry?", options: ["Raw call audio", "The caller's phone number", "The proposal state and timings", "A full transcript"], answer: 2, why: "States and timings help operations and carry no personal data." },
      { q: "Where do you create the correlation ID?", options: ["In the calendar", "At the start of the session", "After review", "At billing time"], answer: 1, why: "Creating it first lets every later system carry it." },
    ],
    practice: [
      { level: "easy", task: "List the fields of a log record that lets you trace one call without personal data.", hint: "IDs, state and timings.", solution: "ts, correlation_id, execution_id, proposal_id, state, queue_age_ms, review_ms, retries, cost" },
      { level: "medium", task: "Describe a test that proves the correlation ID is not dropped anywhere between the voice session and the calendar.", hint: "Use a known ID in a fixture and search for it.", solution: "Run a fixture with correlation_id c-test-001.\nAfter the run, search logs, the mock calendar notes and the audit record for c-test-001.\nPass only if it appears in all three.\nFail the build otherwise." },
      { level: "hard", task: "Design a redaction check that fails the pipeline if telemetry contains personal data.", hint: "Use patterns on a synthetic run.", solution: "Run a fixture with the synthetic phone 555-0100 and name Alex Example.\nCollect all log output for that run.\nSearch for 555-0100, Alex Example and any email pattern.\nIf any match is found, fail and print the log line.\nAlso check no field named audio or transcript exists." },
    ],
    faq: [
      { q: "Can I use OpenTelemetry with n8n?", a: "OpenTelemetry defines traces and spans for following requests. You can send structured records from n8n to a backend that accepts them. Check the current n8n and OpenTelemetry docs for support in your version." },
      { q: "Where do I find the execution ID in n8n?", a: "It shows in the executions list and in the expression $execution.id inside a workflow." },
      { q: "Is a transcript safe to store?", a: "Treat it as personal data. Store a redacted summary and limit access and retention." },
    ],
  },

  "n8n-voice-operations/voice-incident-recovery": {
    plain: [
      "Sooner or later a call goes wrong. The agent loses a turn, a review request runs out of time, or the workflow stops half way through writing to the calendar. What matters then is a calm, repeatable way to fix it.",
      "First, collect evidence, but redacted. Take the correlation ID, the execution ID and the states, and leave out names and numbers. Then open the failed execution in n8n and find the exact step that stopped.",
      "Next, look before you act. Check the calendar. Did the write happen or not? Many duplicate bookings come from someone pressing retry without looking.",
      "If you replay, use the same idempotency key as the first attempt. That makes the system treat it as the same request, so you cannot get two bookings. Then reconcile, meaning you compare the audit record and the calendar and fix any gap. Finish with a short write-up.",
    ],
    deepDive: [
      {
        heading: "Collect redacted evidence",
        body: "Start from the correlation ID. Gather the session log, the n8n execution, the proposal record and any calendar response. Replace names, phone numbers and emails with labels such as caller-1 before you share anything in a ticket or chat. Do not copy raw audio. If you need to listen, do it on the system that stores it, under its access rules. Write the evidence list down with times so a colleague can follow what you looked at.",
        bullets: ["Correlation ID first", "Session log, execution, proposal, calendar response", "Mask personal data", "Note times and sources"],
      },
      {
        heading: "Find the failed step",
        body: "In n8n, open the executions list for the workflow and filter by failed runs. Open one to see which node failed and what data went in and out. You can also load that data into the editor to debug against it. Work out the type of failure. A transient error, like a timeout, may succeed on retry. A permanent one, like invalid data, will not, and replay will only repeat it. An expired request needs a new proposal, not a replay.",
        visual: {
          type: "tree",
          title: "Decide what to do with a failure",
          root: "Failed execution",
          children: [
            { label: "Transient", children: ["Timeout", "Service busy", "Replay with same key"] },
            { label: "Permanent", children: ["Invalid data", "Fix data or send to review"] },
            { label: "Expired", children: ["Review took too long", "Offer a new proposal"] },
          ],
        },
      },
      {
        heading: "Replay and reconcile",
        body: "Before replaying, query the calendar for the idempotency key or the caller and time. If a booking exists, do not replay the write. Link the audit record to it and close the case. If none exists, replay with the original key. After either path, reconcile: the audit record, the proposal state and the calendar must agree on one result. If they do not, correct the record that is wrong and note why.",
        bullets: ["Check the calendar first", "Replay only with the original key", "Make audit, proposal and calendar agree"],
        visual: {
          type: "sequence",
          title: "Safe replay after an incomplete write",
          actors: ["Operator", "n8n", "Calendar"],
          messages: [
            { from: 0, to: 2, label: "Query by idempotency key" },
            { from: 2, to: 0, label: "Nothing found" },
            { from: 0, to: 1, label: "Replay failed execution" },
            { from: 1, to: 2, label: "Create booking, same key" },
            { from: 2, to: 1, label: "Created once" },
            { from: 1, to: 0, label: "Audit record updated" },
          ],
        },
      },
      {
        heading: "Write it up",
        body: "A short write-up helps the next person. Use five headings: what happened, who was affected, the cause, how it was fixed, and what will stop it happening again. Write about the system, not about who made a mistake. Add the new failing case as a fixture so the test set now covers it. The Google SRE book describes this kind of blameless review.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Incident timeline template",
        steps: [
          { label: "Detected", detail: "Alert or complaint" },
          { label: "Contained", detail: "Stop further harm" },
          { label: "Diagnosed", detail: "Failed step found" },
          { label: "Fixed", detail: "Replay or repair" },
          { label: "Reviewed", detail: "Write-up and new fixture" },
        ],
      },
    ],
    examples: [
      {
        title: "Half-finished write",
        explanation: "The calendar call timed out, and n8n marked the execution failed. You query the calendar and find the booking exists. The first call worked but the response was lost. You do not replay. You attach the booking ID to the audit record, mark the proposal as booked and close the incident.",
      },
      {
        title: "Redacted incident note",
        explanation: "Share this note in a ticket. It names the IDs but holds no personal data, and it gives the next person enough to follow your steps.",
        code: {
          lang: "text",
          code: "Incident: INC-014\nCorrelation: c-7f3a9   Execution: 1042   Proposal: p-77\nSymptom: caller-1 not told the result; calendar call timed out\nFound: booking exists for key K-77 (created 10:15:06)\nAction: no replay; audit linked to booking; caller informed\nCause: response lost after write\nPrevention: add timeout-then-lookup step; new fixture retry-lost-001",
        },
      },
    ],
    cheatSheet: [
      "Start from the correlation ID and redact before sharing.",
      "Open the failed execution to find the exact node.",
      "Check the calendar before any replay.",
      "Replay only with the original idempotency key.",
      "Expired requests need a new proposal, not a replay.",
      "Add every incident as a new fixture.",
    ],
    quiz: [
      { q: "A calendar write timed out. What is the first thing to do?", options: ["Check whether the booking already exists", "Press retry", "Delete the proposal", "Restart the server"], answer: 0, why: "The write may have worked, and retrying blindly can book twice." },
      { q: "What makes a replay safe from duplicates?", options: ["Waiting an hour", "Using the same idempotency key", "Using a new key", "Turning off logging"], answer: 1, why: "The same key lets the system recognise the repeat." },
      { q: "A review request expired. What should happen?", options: ["Replay the write", "Ignore it", "Create a new proposal", "Edit the calendar by hand"], answer: 2, why: "The old offer is no longer valid, so a fresh one is needed." },
      { q: "What belongs in a blameless write-up?", options: ["The name of who is at fault", "The raw audio", "Only the fix", "Cause, fix and prevention"], answer: 3, why: "It focuses on the system and on stopping the problem happening again." },
    ],
    practice: [
      { level: "easy", task: "List four pieces of redacted evidence to gather for a failed call.", hint: "IDs and states, not personal data.", solution: "Correlation ID\nExecution ID and failed node name\nProposal state and times\nCalendar response status" },
      { level: "medium", task: "Write a decision rule for whether to replay a failed workflow.", hint: "Look at failure type and the calendar.", solution: "If a booking for the key exists -> do not replay; link and close.\nIf failure is transient and no booking exists -> replay with original key.\nIf failure is permanent -> fix data or send to review.\nIf the proposal expired -> create a new proposal." },
      { level: "hard", task: "Write a reconcile checklist for the audit record, the proposal and the calendar, and what to do when they disagree.", hint: "Decide which source is the truth for each fact.", solution: "1. Calendar is the truth for whether a booking exists.\n2. Audit record must list one write for each booking.\n3. Proposal state must match: booked if a booking exists.\nIf calendar has a booking but audit has none: add audit entry with reason.\nIf audit says booked but calendar has none: mark failed and re-run the lookup step.\nNote every correction in the incident write-up." },
    ],
    faq: [
      { q: "Can I just retry the failed execution in n8n?", a: "You can, but only after checking whether the first run changed anything. n8n documents how to debug and re-run executions, so check the current docs for your version." },
      { q: "What if I cannot tell whether the write happened?", a: "Query the calendar by idempotency key or by caller and time. If it is still unclear, send it to a human instead of guessing." },
      { q: "Why add a fixture after an incident?", a: "So the same failure is caught by tests next time, before a caller meets it." },
    ],
  },

  "n8n-voice-operations/automation-pilot-and-cost": {
    plain: [
      "A pilot is a small, real trial. You open one phone number for a short time, to a small group, with a human ready to take over. The goal is to learn with low risk.",
      "Before it starts, work out what it costs. Cost per run is what one workflow execution costs, including model calls and hosting. Cost per minute is what a call minute costs, including speech services. Divide the total by the number of completed bookings to get the cost of one booked appointment.",
      "Costs change, so read the current price pages from your providers and note the date. Do not copy numbers from an old article. Remember staff time spent reviewing proposals. It is often the largest cost.",
      "Then decide who owns what: who watches the queue, who changes prompts, who is on call. Set how long you keep data. Write a rollback checklist you can follow under stress.",
    ],
    deepDive: [
      {
        heading: "Per-run and per-minute cost",
        body: "Per-run cost adds the model tokens used, any tools called, and a share of n8n hosting. Per-minute cost adds speech to text, text to speech or a realtime voice model, and any telephony charge. Telephony and voice services are paid, so for learning, estimate with a spreadsheet and your provider's price page, or run a text-only pilot with no phone line. Keep the formula visible, with every price and its date, so anyone can update it.",
        bullets: ["Model usage per run", "Hosting share per run", "Voice and telephony per minute", "Review staff time", "Prices with dates"],
        visual: {
          type: "compare",
          title: "Two ways to express cost",
          columns: [
            { title: "Per run", points: ["Model tokens for the workflow", "n8n hosting share", "Tool or API calls", "Good for background work"] },
            { title: "Per minute", points: ["Speech or realtime voice usage", "Telephony charge", "Scales with call length", "Good for live calls"] },
          ],
        },
      },
      {
        heading: "Running a small inbound pilot",
        body: "Keep the scope tight. One number, set hours, one appointment type, and a small known group. Keep a human fallback at all times and tell callers they are speaking to an automated assistant. Decide the success numbers first, such as completion rate, zero wrong bookings and review time under a set limit. Run for a short fixed period, review daily at first, and compare the real results with your fixture scores. Stop early if a zero-tolerance number breaks.",
        bullets: ["One number, set hours, small group", "Human fallback always on", "Disclose the automated assistant", "Success numbers set first", "Daily review at first"],
      },
      {
        heading: "Ownership, retention and maintenance",
        body: "Name a person for each job: the review queue, on-call response, prompt and model changes, cost review and data retention. Put the names in the runbook. Set retention in days for each data type: logs, proposals, audit records and any stored audio. Shorter is safer. Plan maintenance too: re-run the fixtures when the model or workflow changes, review costs monthly, and update n8n on a schedule with a tested rollback.",
        visual: {
          type: "layers",
          title: "Who owns what",
          layers: [
            { label: "Business owner", detail: "Decides scope, success and stop" },
            { label: "Reviewer on duty", detail: "Clears the proposal queue" },
            { label: "Workflow maintainer", detail: "Prompts, models, n8n updates" },
            { label: "On-call engineer", detail: "Incidents and rollback" },
          ],
        },
      },
      {
        heading: "The rollback checklist",
        body: "Write it so a tired person can follow it. Step one: send new calls to a human line. Step two: disable the voice route and the workflow trigger. Step three: list pending proposals and decide each one by hand. Step four: confirm the calendar matches the audit record. Step five: tell the owner and record the time. Test the checklist once before the pilot, and record how long it took. A rollback nobody has tried is only a hope.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Weekly pilot review",
        steps: [
          { label: "Read the scorecard", detail: "Outcomes and cost" },
          { label: "Review incidents", detail: "New fixtures added" },
          { label: "Adjust one thing", detail: "Prompt, model or workflow" },
          { label: "Replay fixtures", detail: "Check gates" },
        ],
      },
    ],
    examples: [
      {
        title: "Cost of one booked appointment",
        explanation: "This is a made-up example with placeholder prices. Fill in current prices from your providers. Say 100 calls average 3 minutes, 40 bookings result, and a person spends 1 minute reviewing each. Add all costs and divide by 40.",
        code: {
          lang: "text",
          code: "voice per minute        = <voice-price> * 3 min * 100 calls\nmodel per workflow run  = <model-price> * 100 runs\nn8n hosting (month share) = <hosting-price> / 30 * 7 days\nreview time             = 1 min * 40 bookings * <staff-rate>\ncost per booking        = total / 40\n# keep every price and its date in the sheet",
        },
      },
      {
        title: "A rollback drill",
        explanation: "Before the pilot, you run the checklist on purpose. You divert the test number to a human phone, disable the workflow trigger, find two pending proposals and settle them by hand, and check the mock calendar against the audit record. It takes nine minutes, so you write that time down and move the checklist to the runbook.",
      },
    ],
    cheatSheet: [
      "Cost per run plus cost per minute, divided by completed bookings.",
      "Read current price pages and record the date of each price.",
      "Include review staff time in the cost.",
      "Keep the pilot small: one number, set hours, human fallback.",
      "Name an owner for queue, on-call, prompts and retention.",
      "Test the rollback checklist before launch.",
    ],
    quiz: [
      { q: "Which cost is often the largest and easiest to forget?", options: ["Domain name", "Review staff time", "Logo design", "Server colour"], answer: 1, why: "People reviewing proposals spend real time on every booking." },
      { q: "Why record the date of each price?", options: ["Prices never change", "To pick a colour", "Prices change, so old numbers mislead", "Providers require it"], answer: 2, why: "Cost models go stale quickly, and a date shows when to check again." },
      { q: "What should a pilot always have available?", options: ["Free calls", "A human fallback", "Unlimited retention", "No owner"], answer: 1, why: "If the agent fails, a person must be able to take over at once." },
      { q: "What proves a rollback checklist works?", options: ["Reading it twice", "Having it in a wiki", "A manager approving it", "Running it as a drill"], answer: 3, why: "A tested checklist shows the steps and the time they take." },
    ],
    practice: [
      { level: "easy", task: "List five costs to include in the cost of one booked appointment.", hint: "Think model, voice, hosting, people.", solution: "Model usage per run\nVoice or speech per minute\nTelephony per minute\nn8n hosting share\nReview staff time" },
      { level: "medium", task: "Write a pilot plan with scope, success numbers and a stop rule.", hint: "Use zero-tolerance numbers.", solution: "Scope: one test number, 9 to 12 on weekdays, one appointment type, 2 weeks.\nSuccess: completion at or above target, review time under limit.\nStop: any wrong or duplicate booking, or P95 latency above limit for two days.\nFallback: calls route to a human line." },
      { level: "hard", task: "Write a retention and ownership table for a pilot with five data types.", hint: "Shorter retention is safer; name a role for each.", solution: "Data | Retention | Owner\nTelemetry logs (no PII) | 30 days | On-call engineer\nProposals | 90 days | Workflow maintainer\nAudit records | 12 months | Business owner\nRedacted incident notes | 12 months | On-call engineer\nStored audio, if any | 7 days or none | Business owner\nReview each value against your legal and policy needs." },
    ],
    faq: [
      { q: "Do I need a real phone line to run a pilot?", a: "No. You can run a text-only or browser-based pilot first. Telephony is a paid service, so add it only when the rest works." },
      { q: "How long should a pilot run?", a: "Long enough to see a range of calls, often a couple of weeks, with a fixed end date and a review at the end." },
      { q: "What should I tell callers?", a: "Say that they are speaking to an automated assistant, and tell them how to reach a person. Check your local rules on call handling and recording." },
    ],
  },
};

export default extra;
