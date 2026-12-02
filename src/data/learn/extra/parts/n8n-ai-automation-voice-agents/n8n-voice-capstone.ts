import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "n8n-voice-capstone/voice-desk-capstone-design": {
    plain: [
      "Think of the appointment desk as two jobs that happen at different speeds. The first job is the conversation. A caller says what they want, the assistant looks up free times and reads a few back. This must feel quick, like talking to a person.",
      "The second job is the booking. It is slower and more careful. The assistant does not write to the calendar. It sends a proposal, which is a request that says: this caller would like this slot. A person then reviews it.",
      "Design means writing down the rules before you build. Which states can a request be in? Who may approve it? What does the assistant say at the start so the caller knows it is automated? What happens if nobody reviews it?",
      "You also decide how you will know the desk works. Pick numbers you can test, for example: zero duplicate bookings, zero bookings without approval, and every failure visible in an audit record. A design that cannot be tested is only a wish.",
    ],
    deepDive: [
      {
        heading: "Why the conversation and the workflow are separate",
        body: "Speech needs answers in about a second or two. A review by a person can take minutes or hours. If you put both in one chain, the caller waits in silence or the review gets rushed.\n\nSo the voice side keeps only fast, safe actions: read the transcript, call a read-only availability tool, speak the result. Everything slow or risky moves to n8n through an event. The voice adapter owns authentication, schema checks and the lookup. n8n owns the proposal, the review and the calendar update.\n\nThis split also limits damage. If the voice side is tricked by a strange sentence, the worst it can do is send a proposal that a reviewer will see and can reject.",
        bullets: ["Voice side: fast, read-only, schema checked", "n8n side: slow, reviewed, idempotent", "Event between them: signed and keyed", "Reviewer is the safety gate"],
      },
      {
        heading: "States, not yes or no",
        body: "A booking is not a single yes or no. A proposal moves through states. It starts as pending. It can become confirmed, rejected, expired or failed. Each state means something different to the caller and to the calendar.\n\nOnly confirmed has a calendar entry. Failed means something broke, such as a timeout, and the team needs to look. Expired means no reviewer answered in time. Writing these out stops later arguments such as: is a pending request a booking? It is not.\n\nGive each state an owner and a next step, so nothing sits pending forever.",
        bullets: ["pending: waiting for review", "confirmed: calendar entry exists", "rejected: reviewer said no", "expired: no answer in time", "failed: error, needs a look"],
        visual: {
          type: "cycle",
          title: "A proposal's life, one pass",
          steps: [
            { label: "Offered", detail: "Slots read back" },
            { label: "Pending", detail: "Proposal sent" },
            { label: "Reviewed", detail: "Approve or reject" },
            { label: "Settled", detail: "Confirmed, rejected or expired" },
          ],
        },
      },
      {
        heading: "Schemas and allowed tools",
        body: "A schema is a written shape for a message. The proposal event has fields such as eventKey, sessionId, slotId and state. If a message does not match, it is refused at the door.\n\nThe same goes for tools. The assistant may call one tool, availability lookup, and it may only read. It gets no calendar write tool. Writing the allowed list in the design makes review easy: anything not on the list is a bug.\n\nKeep schemas small. Fewer fields mean fewer mistakes and less personal data moving around. Use a reference to the caller, not their phone number.",
        bullets: ["Event schema: eventKey, sessionId, slotId, state", "Tool schema: date range in, slots out", "No write tool for the assistant", "Reference IDs instead of personal data"],
      },
      {
        heading: "Actors, review policy and success criteria",
        body: "List the actors: the caller, the voice adapter, n8n, the reviewer and the mock calendar. For each, write what they may do. Only an approved reviewer can resume a proposal. The review needs a login or a signed, single-use link.\n\nWrite the policy: how long a proposal waits, what happens at expiry, and who is told. Add a disclosure line the assistant says first, such as a short statement that it is an automated assistant.\n\nFinish with success criteria. Examples: all 20 fixture cases pass, zero duplicate or unapproved bookings, every run has one audit record, median lookup under two seconds on the local lab.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Design document outline",
        root: "Desk design",
        children: [
          { label: "Diagrams", children: ["Live conversation", "Background workflow"] },
          { label: "Contracts", children: ["Event schema", "Tool schema"] },
          { label: "Rules", children: ["Actors", "Review policy", "Disclosure"] },
          { label: "Proof", children: ["Success criteria", "Test matrix"] },
        ],
      },
    ],
    examples: [
      {
        title: "Write the event schema",
        explanation: "A simple JSON Schema for the proposal. The adapter checks every event against it before sending. Additional fields are refused so nothing unexpected slips through.",
        code: {
          lang: "json",
          code: "{\n  \"type\": \"object\",\n  \"required\": [\"eventKey\", \"sessionId\", \"slotId\", \"state\"],\n  \"additionalProperties\": false,\n  \"properties\": {\n    \"eventKey\": { \"type\": \"string\" },\n    \"sessionId\": { \"type\": \"string\" },\n    \"slotId\": { \"type\": \"string\" },\n    \"state\": { \"enum\": [\"pending\"] }\n  }\n}",
        },
      },
      {
        title: "Walk one call through the design",
        explanation: "Caller says: I need a consultation next Tuesday. The adapter reads the transcript and calls availability for that week, which returns three slots. It reads them back. The caller picks ten o'clock. The adapter sends a pending proposal and says a reviewer will confirm. In n8n the event is validated, checked against known event keys, and the execution waits. A reviewer approves. The calendar update runs once, the state becomes confirmed, and an audit record is written. If the reviewer had said no, the state would be rejected and the calendar untouched.",
      },
    ],
    cheatSheet: [
      "Two diagrams: fast live conversation, careful background workflow.",
      "The voice side reads and proposes. It never writes to the calendar.",
      "States: pending, confirmed, rejected, expired, failed.",
      "Only confirmed means a calendar entry exists.",
      "Schemas refuse unknown fields before n8n sees them.",
      "Say the disclosure line at the start of every session.",
      "Write success criteria as numbers you can test.",
    ],
    quiz: [
      { q: "Which part of the desk should be allowed to write to the calendar?", options: ["The idempotent update in n8n after approval", "The voice assistant, to save time", "The caller directly", "Any workflow node"], answer: 0, why: "Only the reviewed, idempotent update writes, so approval and safety checks cannot be skipped." },
      { q: "A proposal has been sent but nobody has reviewed it. What state is it in?", options: ["confirmed", "rejected", "pending", "failed"], answer: 2, why: "Pending means waiting for review, and it has no calendar entry." },
      { q: "Why keep personal data out of the event schema?", options: ["JSON cannot hold it", "Less data moving around means less to leak or redact", "n8n refuses names", "It makes calls faster"], answer: 1, why: "Reference IDs are enough to join records later and reduce exposure." },
      { q: "Which is a good success criterion?", options: ["The desk feels good", "Callers like it", "It should be fast", "Zero duplicate bookings across all 20 fixture cases"], answer: 3, why: "It is a number you can test and either pass or fail." },
      { q: "What should happen if no reviewer answers?", options: ["The booking is made anyway", "The proposal expires and the calendar stays unchanged", "The assistant retries forever", "The caller is double booked"], answer: 1, why: "A written expiry rule stops requests from sitting pending forever." },
    ],
    practice: [
      { level: "easy", task: "List the five proposal states and say which one means a calendar entry exists.", hint: "One of them is the only state with a booking.", solution: "pending, confirmed, rejected, expired, failed.\nOnly confirmed has a calendar entry." },
      { level: "medium", task: "Write the tool schema for the availability lookup: inputs and outputs, read-only.", hint: "Dates in, slot IDs out, nothing that changes data.", solution: "Input: { from: date, to: date, service: string }\nOutput: { slots: [ { slotId: string, start: datetime } ] }\nNo write fields. Max range 14 days.\nReturn at most 5 slots." },
      { level: "hard", task: "Write a one-page review policy: who approves, time limit, expiry action, and what is logged.", hint: "Answer who, how long, what then, and what evidence.", solution: "Approvers: reviewer-a and reviewer-b, signed in.\nTime limit: 30 minutes per proposal.\nOn expiry: state expired, no booking, notify team channel.\nOn reject: state rejected, reason required.\nLog: eventKey, reviewer, decision, time.\nNo audio or phone numbers in the log." },
    ],
    faq: [
      { q: "Why not let the assistant book directly?", a: "A model can mishear or be misled. A reviewer and an idempotent update catch mistakes before they reach the calendar." },
      { q: "Do I need a real phone line for the capstone?", a: "No. Transcript mode and a mock calendar are enough. Real voice or telephony is optional and may cost money." },
      { q: "What is an event key?", a: "A stable ID for one proposal. If the same event arrives twice, the key shows it is a repeat." },
    ],
  },

  "n8n-voice-capstone/voice-desk-capstone-build": {
    plain: [
      "In this topic you build the desk on your own computer. You need Docker, a pinned n8n image and a small mock calendar service. You do not need a microphone or a phone number. A transcript runner sends fixed lines, such as Book me Tuesday at ten, to stand in for speech.",
      "First you start n8n and the mock calendar with Docker Compose. Then you build three things: an availability lookup that only reads, a proposal workflow that starts with a Webhook node, and a review step that uses the Wait node.",
      "After the reviewer approves, the workflow calls the mock calendar with the event key. The mock service remembers keys it has seen. A second call with the same key returns the earlier result and makes no new booking.",
      "Finally every run writes an audit record: session, execution ID, proposal, decision and result. If you can read the audit record and explain what happened, the build is done.",
    ],
    deepDive: [
      {
        heading: "Local lab setup and prerequisites",
        body: "You need Docker with Compose, a terminal, curl, and a pinned n8n release. Pin the image tag to one version, written here as a placeholder, so everyone gets the same behaviour. Check the node names against that version in the docs.\n\nStart n8n and the mock calendar together. Set a fixed encryption key through an environment variable so credentials survive restarts, and keep that key out of Git. Use placeholder credentials only.\n\nExpected evidence: the editor opens on the local port, the mock calendar answers a health check, and a test webhook execution shows in the executions list.",
        bullets: ["Docker and Docker Compose installed", "Pin n8n to one tag, such as a version placeholder", "Set N8N_ENCRYPTION_KEY, keep it out of Git", "Mock calendar answers a health check"],
      },
      {
        heading: "Transcript mode and the availability tool",
        body: "The transcript runner is a tiny script that posts fixed JSON lines to the adapter. Because the lines never change, every run is repeatable.\n\nThe adapter does three jobs. It checks the input shape. It extracts a date range from the text, and when the date is unclear it asks a question instead of guessing. It calls the availability tool, which reads the mock calendar and returns a few slots.\n\nThe tool is read-only and has a short timeout. If it fails, the assistant says it could not check times and offers to try again. It never invents a slot.",
        visual: {
          type: "sequence",
          title: "Transcript run with a timeout",
          actors: ["Runner", "Adapter", "Mock calendar"],
          messages: [
            { from: 0, to: 1, label: "Fixed line" },
            { from: 1, to: 2, label: "Availability query" },
            { from: 2, to: 1, label: "No answer in 2 seconds" },
            { from: 1, to: 0, label: "Could not check times, try again" },
          ],
        },
      },
      {
        heading: "Proposal workflow and authenticated review",
        body: "The proposal workflow starts with a Webhook node protected by a header credential. A Code or IF step validates the body. A lookup against stored event keys stops repeats. Valid new events notify the reviewer and move to a Wait node.\n\nThe Wait node pauses the execution and resumes when a call arrives on its resume URL, or when a form is submitted. Check the Wait node page in the docs for the options in your pinned version.\n\nAuthenticated review means the approve call must carry a reviewer credential or a signed single-use token, not an open link. Add a timeout on the Wait node so unanswered proposals expire.",
        bullets: ["Webhook with header authentication", "Validate shape, then check event key", "Notify reviewer, then Wait", "Approve call needs credentials", "Wait timeout leads to expired"],
      },
      {
        heading: "Idempotent update and the audit record",
        body: "After approval the workflow sends the update to the mock calendar with the event key. The mock service stores each key with its result. A repeat returns the stored result and sets a flag such as duplicate: true.\n\nThis also fixes the lost acknowledgement problem. If the write worked but the reply was lost, n8n may retry. The key makes the retry harmless.\n\nThe last node writes the audit record. Include session ID, execution ID, event key, decision, reviewer, result and time. Leave out audio and phone numbers.",
        bullets: ["Key stored with result", "Retry returns the saved result", "Audit: IDs, decision, result, time", "No audio or personal data"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Build order, one milestone at a time",
        steps: [
          { label: "Start lab" },
          { label: "Transcript mode" },
          { label: "Availability tool" },
          { label: "Proposal workflow" },
          { label: "Review" },
          { label: "Idempotent update" },
          { label: "Audit" },
        ],
      },
    ],
    examples: [
      {
        title: "A minimal Compose file for the lab",
        explanation: "Two services: n8n on a pinned tag and the mock calendar. The key and tag are placeholders. Put real values in an env file that stays out of Git. Cleanup: run docker compose down -v when you are done.",
        code: {
          lang: "yaml",
          code: "services:\n  n8n:\n    image: n8nio/n8n:<pinned-version>\n    ports: [\"5678:5678\"]\n    environment:\n      - N8N_ENCRYPTION_KEY=${N8N_ENCRYPTION_KEY}\n    volumes: [\"n8n_data:/home/node/.n8n\"]\n  mock-calendar:\n    build: ./mock-calendar\n    ports: [\"8081:8081\"]\nvolumes:\n  n8n_data:",
        },
      },
      {
        title: "Idempotent update in the mock calendar",
        explanation: "The mock service keeps a map of event keys to results. On a new key it books the slot and saves the result. On a known key it returns the saved result without booking again.",
        code: {
          lang: "ts",
          code: "const seen = new Map<string, object>();\n\nexport function apply(key: string, slotId: string) {\n  const prior = seen.get(key);\n  if (prior) return { ...prior, duplicate: true };\n  const result = { slotId, status: \"confirmed\" };\n  seen.set(key, result);\n  return result;\n}",
        },
      },
    ],
    cheatSheet: [
      "Pin the n8n image tag and set N8N_ENCRYPTION_KEY outside Git.",
      "Use transcript mode first. Real speech is optional.",
      "Availability tool: read-only, short timeout, never invent slots.",
      "Webhook node needs authentication. Review calls need credentials.",
      "Wait node pauses until resumed. Set a timeout so proposals expire.",
      "Update by event key. A repeat returns the saved result.",
      "Cleanup: docker compose down -v removes containers and volumes.",
    ],
    quiz: [
      { q: "Why pin the n8n image to one tag?", options: ["It makes n8n free", "Everyone gets the same node behaviour and docs match", "It removes the need for credentials", "It speeds up calls"], answer: 1, why: "Node names and options can change between releases, so one pinned tag keeps the lab reproducible." },
      { q: "What should the assistant do if the availability tool times out?", options: ["Guess likely slots", "Book the first slot anyway", "Hang up", "Say it could not check times and offer to retry"], answer: 3, why: "It must never invent availability." },
      { q: "Which node pauses the workflow until a reviewer acts?", options: ["Wait", "Merge", "Set", "Sort"], answer: 0, why: "The Wait node holds the execution until it is resumed or times out." },
      { q: "A write succeeds but the acknowledgement is lost and n8n retries. What prevents a double booking?", options: ["A longer timeout", "Retrying less often", "The event key checked by the calendar service", "A louder alert"], answer: 2, why: "The key returns the saved result instead of writing again." },
    ],
    practice: [
      { level: "easy", task: "Start the lab with Compose and confirm n8n opens and the mock calendar answers.", hint: "Check the ports and one health request.", solution: "docker compose up -d\ncurl -s http://localhost:8081/health\n# expect: {\"ok\":true}\nOpen http://localhost:5678\nCleanup: docker compose down -v" },
      { level: "medium", task: "Send the same approved event key twice to the mock calendar and show one booking.", hint: "Look at the duplicate flag and the booking list.", solution: "curl -s -X POST localhost:8081/apply -d '{\"key\":\"evt_1\",\"slotId\":\"slot_a\"}'\n# status confirmed\ncurl -s -X POST localhost:8081/apply -d '{\"key\":\"evt_1\",\"slotId\":\"slot_a\"}'\n# status confirmed, duplicate true\ncurl -s localhost:8081/bookings\n# exactly one entry" },
      { level: "hard", task: "Add an authenticated approve step that rejects a call without the reviewer credential and expires after 30 minutes.", hint: "Use header credentials on the resume call and a Wait timeout.", solution: "1. Create a header credential: reviewer token (placeholder).\n2. Send the approve call through a Webhook that checks the header.\n3. Missing header: respond 401, no resume.\n4. Wait node: limit 30 minutes.\n5. On timeout branch: set state expired, write audit.\n6. Test: no header, wrong header, right header, no answer." },
    ],
    faq: [
      { q: "Do I need an OpenAI account?", a: "Not for the core build. Transcript mode works with no model or voice provider. Real speech is an optional extra that may be paid." },
      { q: "Can I use a real calendar instead of the mock?", a: "Better not for the capstone. The mock is safe to reset and lets you prove zero unintended bookings." },
      { q: "Where do I put the credentials?", a: "In n8n credentials with placeholder values for the lab. Never write real secrets in workflow JSON or Git." },
    ],
  },

  "n8n-voice-capstone/voice-desk-capstone-verify": {
    plain: [
      "Now you test the desk on purpose with bad days. You use a table of 20 cases. Each row says what goes in, what state you expect and what the calendar should look like afterwards.",
      "Some cases repeat an event, so a duplicate tries to sneak in. Some reject a proposal or let it expire. Some interrupt the caller, cancel the session or drop the connection halfway. Others use unclear dates, deny a reviewer permission or force a timeout.",
      "For each case you check three places: the state of the proposal, the calendar, and the audit record. All three must match the table. A run that shows no error but leaves a stray booking has failed.",
      "The pass rule is strict. All 20 cases end as expected, and across the whole suite there are zero duplicate and zero unauthorised bookings. If one case fails, fix it and rerun all 20.",
    ],
    deepDive: [
      {
        heading: "Shape of a good test case",
        body: "A case is a small contract. It has an ID, a setup, an input, the expected proposal state, the expected calendar entries and the expected audit lines.\n\nReset the mock calendar before every case so cases cannot affect each other. Use fixed fixture inputs so a failing case fails the same way each time.\n\nIn n8n you can pin data on the webhook node to rerun a case with the same input, and open the execution to see what each node did. The docs on pinning and debugging executions describe how.",
        bullets: ["ID, setup, input", "Expected state", "Expected calendar entries", "Expected audit lines", "Reset between cases"],
      },
      {
        heading: "Duplicates, rejection and expiry",
        body: "Duplicate cases: the same event sent twice at once, the same event replayed after success, and a write whose acknowledgement was lost. Expected result: one booking at most.\n\nRejection and expiry cases: a reviewer rejects with a reason, and a reviewer never answers. Expected result: rejected or expired, calendar unchanged.\n\nThe most useful check is on the calendar, not on the workflow. Count entries by event key. Anything above one is a failure, and so is any entry for a proposal that was not approved.",
        visual: {
          type: "sequence",
          title: "Replayed event after success",
          actors: ["Fixture runner", "n8n", "Mock calendar"],
          messages: [
            { from: 0, to: 1, label: "Event evt_9 (first time)" },
            { from: 1, to: 2, label: "Apply evt_9" },
            { from: 2, to: 1, label: "Confirmed" },
            { from: 0, to: 1, label: "Event evt_9 (replay)" },
            { from: 1, to: 0, label: "Duplicate noted, no new booking" },
          ],
        },
      },
      {
        heading: "Interruptions, cancellations and ambiguity",
        body: "Interruption cases: the caller speaks over a slot read-back, changes their mind mid sentence, or ends the session before confirming. The expected result is that no proposal is sent, or a sent proposal is marked cancelled.\n\nAmbiguity cases: next Friday, a date in the past, or a service name that does not exist. The assistant should ask a short question instead of guessing.\n\nIn all of these, the calendar must stay empty unless the full path ran: offered, confirmed by the caller, proposed, approved.",
        bullets: ["Interrupted read-back: nothing sent", "Cancelled session: proposal cancelled", "Unclear date: ask, do not guess", "Past date: refuse politely"],
      },
      {
        heading: "Denied permissions, timeouts and reading the results",
        body: "Permission cases: a reviewer who is not on the approved list, a missing credential, and an expired token. Each must be refused and logged, with no booking.\n\nTimeout cases: the availability tool is slow, and the calendar write is slow. The first leads to a spoken apology. The second must end in failed or a safe retry that cannot double book.\n\nWrite results in a table with pass or fail and a link to the execution. Keep a short redacted trace for one case of each group as evidence.",
        bullets: ["Unlisted reviewer: refused, logged", "Slow tool: apology, no invention", "Slow write: failed or safe retry", "Record pass or fail with execution link"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "What to check after each case",
        columns: [
          { title: "Proposal", points: ["Expected state", "Reason recorded", "No stuck pending"] },
          { title: "Calendar", points: ["Entries by event key", "At most one each", "None if not approved"] },
          { title: "Audit", points: ["One record per run", "IDs present", "No audio or personal data"] },
        ],
      },
    ],
    examples: [
      {
        title: "Three rows of the matrix",
        explanation: "Each row lists what you send, what state you expect and what the calendar must show. Case 03 sends the same event twice. Case 11 has the reviewer reject. Case 17 uses a reviewer who is not approved. All three must leave at most one booking, and cases 11 and 17 must leave none.",
        code: {
          lang: "text",
          code: "id  input                     state      bookings\n03  evt_a sent twice          confirmed  1\n11  evt_b, reviewer rejects   rejected   0\n17  evt_c, reviewer unlisted  pending    0\n    (call refused, 401 in audit)",
        },
      },
      {
        title: "A script that counts duplicates",
        explanation: "After the suite, ask the mock calendar for its bookings and group them by event key. Print any key with more than one entry, and fail the run if there is one.",
        code: {
          lang: "bash",
          code: "curl -s localhost:8081/bookings \\\n  | jq -r '.[].eventKey' | sort | uniq -d > dups.txt\nif [ -s dups.txt ]; then\n  echo \"FAIL: duplicates\"; cat dups.txt; exit 1\nfi\necho \"PASS: zero duplicates\"",
        },
      },
    ],
    cheatSheet: [
      "20 cases: duplicates, review outcomes, sessions, bad input, access, timing.",
      "Each case: input, expected state, expected calendar, expected audit.",
      "Reset the mock calendar before every case.",
      "Pin webhook data in n8n to rerun a case with the same input.",
      "Count bookings by event key. More than one is a failure.",
      "Unauthorised or rejected proposals must leave the calendar unchanged.",
      "If one case fails, fix and rerun all 20.",
    ],
    quiz: [
      { q: "A case shows no workflow error but a stray booking exists. What is the result?", options: ["Pass, because no error appeared", "Fail, because the calendar has an unintended entry", "Pass if the audit exists", "Skip it"], answer: 1, why: "The rule is zero unintended bookings, so the calendar check decides." },
      { q: "What should a reviewer rejection leave behind?", options: ["A confirmed booking", "A pending booking", "A failed booking", "No booking, state rejected"], answer: 3, why: "A rejected proposal never reaches the calendar." },
      { q: "Why reset the mock calendar before each case?", options: ["To speed up n8n", "To hide old errors", "So cases cannot affect each other", "To clear credentials"], answer: 2, why: "Independent cases give clear, repeatable results." },
      { q: "The caller says next Friday and it is unclear. What should the assistant do?", options: ["Ask a short question", "Pick the nearest Friday", "Book several days", "Send the proposal anyway"], answer: 0, why: "Guessing risks the wrong date, so it asks." },
      { q: "What is the pass rule for the suite?", options: ["Most cases pass", "No errors in the logs", "All 20 as expected, zero duplicate or unauthorised bookings", "Under two seconds"], answer: 2, why: "The suite is strict about safety, not only speed." },
    ],
    practice: [
      { level: "easy", task: "Write the table for 5 of the 20 cases with input, expected state and bookings.", hint: "Pick one from each group.", solution: "01 happy path -> confirmed, 1\n02 reject -> rejected, 0\n03 duplicate event -> confirmed, 1\n04 no reviewer in 30 min -> expired, 0\n05 session cancelled -> cancelled, 0" },
      { level: "medium", task: "Run the duplicate cases and prove one booking per event key.", hint: "Send twice, then group by key.", solution: "1. Reset calendar.\n2. Send evt_a, approve.\n3. Replay evt_a.\n4. curl /bookings | jq length -> 1\n5. Save the execution link.\n6. Repeat with two simultaneous sends." },
      { level: "hard", task: "Force a timeout on the calendar write after it succeeded, and show retry does not double book.", hint: "Make the mock service delay its reply after saving.", solution: "1. Add a flag: save, then sleep 10s, then reply.\n2. n8n HTTP timeout: 3s, retry on fail.\n3. First call times out, booking saved.\n4. Retry sends the same key.\n5. Mock returns saved result, duplicate true.\n6. bookings count: 1.\n7. Audit shows result confirmed." },
    ],
    faq: [
      { q: "Why 20 cases?", a: "It is enough to cover each risk group a few times without becoming a burden to run." },
      { q: "How do I test an interruption without a microphone?", a: "Send fixed transcript lines that simulate it, such as a new line before the previous read-back finishes." },
      { q: "What if a case fails sometimes?", a: "Treat it as a failure. Flaky results often mean a race or a missing reset." },
      { q: "Do I need a real model for the matrix?", a: "No. Use scripted or deterministic transcript mode so results repeat." },
    ],
  },

  "n8n-voice-capstone/voice-desk-capstone-release": {
    plain: [
      "A project is not finished when it works on your laptop. It is finished when someone else can run it, trust it, and shut it down. Release is the work of packaging for that person.",
      "You export your n8n workflows as JSON files and check them for secrets. You save a redacted execution trace as evidence. You write down what a run and a minute of conversation would cost, with the assumptions clearly marked.",
      "Then you write the runbook. It says what to do when reviews pile up, the calendar service is down, or a duplicate slips through. Each step is short and tells the reader what to look at first.",
      "Last comes teardown and rollback. Teardown removes containers, volumes, test credentials and keys. Rollback puts the previous workflow version back if a release goes wrong.",
    ],
    deepDive: [
      {
        heading: "Export and sanitise workflows",
        body: "n8n can export workflows as JSON from the editor or with its command line tool, and import them again. The CLI has export and import commands for workflows; check the export and import page in the docs for the exact flags in your version.\n\nExports reference credentials by name and ID, not by secret. Still read each file before you share it. Look for webhook paths, URLs, email addresses and test data that should not leave your lab.\n\nImport into a clean lab, recreate credentials with placeholder values and map them by name, then run the 20 cases. If they pass, the export is complete.",
        bullets: ["Export each workflow as JSON", "Search the file for secrets and private URLs", "Import into a clean lab", "Recreate credentials by name", "Rerun the 20 cases"],
      },
      {
        heading: "Evidence and a redacted trace",
        body: "A trace shows which nodes ran, in what order, with what result. Copy the execution view for one happy path and one failure. Then redact it: remove tokens, phone numbers, names and anything that looks like audio data.\n\nKeep the node names, timings, state changes and IDs. Tie them together with session ID, execution ID and event key, so a reader can follow one request from the caller to the audit record.\n\nPut the trace, the matrix results and a sample audit line in a release folder. These are what a reviewer will ask for first.",
        visual: {
          type: "layers",
          title: "Release pack contents",
          layers: [
            { label: "Sanitised workflow JSON" },
            { label: "Credentials map", detail: "Names only, no secrets" },
            { label: "Matrix results and redacted trace" },
            { label: "Cost assumptions" },
            { label: "Runbook, rollback and teardown" },
          ],
        },
      },
      {
        heading: "Cost assumptions and a hosted design",
        body: "Cost has two views. Per run is what one proposal costs: workflow executions, any model calls, storage. Per minute is what a minute of live conversation costs: speech and model usage if you use a provider, and phone minutes if you use telephony.\n\nWrite each as a formula with placeholders, for example cost per minute equals speech rate times minutes plus model tokens times price. Mark prices as assumptions and say to check the provider's current pricing page.\n\nFor a hosted design, note where n8n would run, how TLS and a reverse proxy are set up, that queue mode with workers helps when volume grows, where the data lives, and who holds the encryption key.",
        bullets: ["Per run: executions, model calls, storage", "Per minute: speech, model, telephony if used", "Prices are assumptions, check current pages", "Hosted: TLS, proxy, queue mode, backups, key custody"],
      },
      {
        heading: "Runbook, rollback and teardown",
        body: "A runbook entry has a symptom, a first check, a fix and an owner. Examples: reviews pending too long, calendar service down, duplicate found, credential expired.\n\nFor rollback, keep the previous exported workflows. To roll back, import the old files, restore the previous credentials mapping and rerun the 20 cases.\n\nTeardown is the last step of the lab. Stop and remove containers and volumes, delete test credentials, revoke any provider keys, and clear local files that contain trace data. Tick each item on a checklist.",
        bullets: ["Runbook: symptom, check, fix, owner", "Rollback: reimport old exports, rerun cases", "Teardown: containers, volumes, keys, files", "Tick a checklist"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Runbook topics",
        root: "Incident runbook",
        children: [
          { label: "Reviews pending", children: ["Check queue age", "Notify reviewers", "Expire old items"] },
          { label: "Calendar down", children: ["Stop approvals", "Check health", "Resume and reconcile"] },
          { label: "Duplicate found", children: ["Stop new updates", "Compare by event key", "Fix and add a test"] },
          { label: "Credential expired", children: ["Rotate", "Update mapping", "Retest"] },
        ],
      },
    ],
    examples: [
      {
        title: "Export and import with the n8n CLI",
        explanation: "Run these inside the n8n container of the lab. They write and read plain JSON files. Check the docs page on export and import for the current flags in your version. After import, reconfigure credentials in the editor.",
        code: {
          lang: "bash",
          code: "docker compose exec n8n n8n export:workflow --all --pretty --output=/home/node/out/\ndocker compose cp n8n:/home/node/out ./release/workflows\ngrep -rniE \"token|secret|password|@\" ./release/workflows || echo clean\n# in a clean lab:\ndocker compose exec n8n n8n import:workflow --separate --input=/home/node/in/",
        },
      },
      {
        title: "Cost formulas with placeholders",
        explanation: "These are formulas, not prices. Fill them with the current numbers from your provider's pricing pages and your own volumes. Example: with 100 proposals a day, multiply cost per run by 100, then add hosting.",
        code: {
          lang: "text",
          code: "cost_per_run = (model_tokens * <token-price>) + <exec-cost> + <storage-cost>\ncost_per_minute = (<speech-price-per-min>) + (tokens_per_min * <token-price>)\ndaily = runs * cost_per_run + minutes * cost_per_minute + <hosting-per-day>\nAll prices: ASSUMPTION, check official pricing before use.",
        },
      },
    ],
    cheatSheet: [
      "Export workflows as JSON, then search the files for secrets before sharing.",
      "Credentials are recreated by name in the target instance.",
      "A redacted trace keeps node order, IDs and timings, and drops tokens and personal data.",
      "Write cost as formulas with placeholder prices, marked as assumptions.",
      "Hosted design: TLS, proxy, persistent data, backups, protected encryption key.",
      "Queue mode with workers helps when execution volume grows.",
      "Teardown: remove containers, volumes, test credentials and keys.",
    ],
    quiz: [
      { q: "What should you do before sharing an exported workflow?", options: ["Nothing, exports are always safe", "Email it as it is", "Rename it", "Read it and search for secrets and private details"], answer: 3, why: "Exports may hold URLs, paths and test data that should stay private." },
      { q: "What does a redacted trace keep?", options: ["Raw audio", "Node order, IDs and timings", "Caller phone numbers", "API tokens"], answer: 1, why: "It proves what ran without exposing private data." },
      { q: "How should you present cost numbers?", options: ["As final prices", "As a single number per month", "As formulas with prices marked as assumptions", "Leave cost out"], answer: 2, why: "Prices change, so assumptions must be checked against current provider pages." },
      { q: "How do you roll back a bad release?", options: ["Reimport the previous exports and rerun the 20 cases", "Delete the calendar", "Disable review", "Restart the laptop"], answer: 0, why: "Old exports are the known good version, and the matrix proves them." },
    ],
    practice: [
      { level: "easy", task: "Export your workflows and list the files. Search them for the words token and password.", hint: "Use the CLI export and grep.", solution: "docker compose exec n8n n8n export:workflow --all --pretty --output=/home/node/out/\ndocker compose cp n8n:/home/node/out ./release/workflows\nls ./release/workflows\ngrep -rniE \"token|password\" ./release/workflows\n# expect: no real secrets" },
      { level: "medium", task: "Redact one execution trace and add session, execution and event IDs so a reader can follow it.", hint: "Replace private values with markers, keep the IDs.", solution: "1. Copy node results for one run.\n2. Replace names, phones, tokens with [redacted].\n3. Keep node names, order, timings.\n4. Add: sessionId, executionId, eventKey.\n5. Check: no audio fields, no emails.\n6. Save as release/trace-happy.txt." },
      { level: "hard", task: "Write the teardown and rollback checklists and run teardown on a clean lab.", hint: "List what the lab created, then remove each item and verify.", solution: "Teardown:\n[ ] docker compose down -v\n[ ] delete lab credentials in n8n\n[ ] revoke provider keys (if any)\n[ ] remove release/tmp and trace files\n[ ] docker ps and docker volume ls: empty\nRollback:\n[ ] reimport previous exports\n[ ] recreate credentials by name\n[ ] rerun 20 cases, expect zero duplicates" },
    ],
    faq: [
      { q: "Do exported workflows include my API keys?", a: "They reference credentials by name and ID rather than holding the secret values. Still read the file before sharing it." },
      { q: "Do I need a hosted setup for the capstone?", a: "No. You document a hosted design on paper. Running it for real is optional and may cost money." },
      { q: "What is queue mode?", a: "An n8n setup where a main instance hands executions to workers, which helps when volume grows. Check the docs for requirements." },
    ],
  },
};

export default extra;
