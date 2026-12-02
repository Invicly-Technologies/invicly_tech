import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "voice-agent-realtime-and-telephony/voice-browser-session": {
    plain: [
      "A browser voice session means a visitor clicks a button on your web page and talks to the assistant through their microphone. Nothing is dialled. The audio travels over the internet between the browser and the voice provider, using a browser feature called WebRTC.",
      "The tricky part is the key. To use the provider, something must prove it is allowed. If you put your real API key in the page, anyone can copy it from the browser tools and run up your bill. So your own server holds the real key and hands the browser a temporary credential instead.",
      "That temporary credential is short-lived and limited to one session. Your server decides who gets one. It can check that the visitor is signed in, count how many they have asked for and refuse when it is too many.",
      "On the page, the browser asks permission to use the microphone. Some visitors say no, and some browsers block it. Plan for that: show a friendly message and offer to type instead. Also plan for a network that drops mid-sentence.",
    ],
    deepDive: [
      {
        heading: "Why the browser gets a different credential",
        body: "Anything sent to a browser can be read by the person using it. A standard API key can do everything your account can do, for as long as it lives. A client secret is made for exactly this case. Your server creates it by calling the provider with the real key, and it comes back with an expiry time. The browser uses it once to start a session and never sees the real key. Check the provider's current docs for the exact endpoint, the model name to request and how long the secret lasts, because these change.",
        bullets: [
          "Create the secret per session, on demand",
          "Check sign-in and rate limit before minting",
          "Never log the secret",
          "Return only the secret and its expiry to the browser",
        ],
      },
      {
        heading: "How the connection is set up",
        body: "The browser creates a peer connection, adds the microphone track, and opens a data channel for JSON events. It makes an offer, which is a text description of what it can send and receive, and posts it to the provider using the client secret. The provider replies with an answer. After the browser applies the answer, audio flows both ways and events arrive on the data channel. Your server is no longer in the audio path, which keeps latency low and your server load small.",
        visual: {
          type: "sequence",
          title: "WebRTC offer and answer",
          actors: ["Browser", "Voice provider"],
          messages: [
            { from: 0, to: 0, label: "Add mic track, open data channel" },
            { from: 0, to: 0, label: "Create offer (SDP)" },
            { from: 0, to: 1, label: "Post offer with client secret" },
            { from: 1, to: 0, label: "Return answer (SDP)" },
            { from: 1, to: 0, label: "Audio and events flow" },
          ],
        },
      },
      {
        heading: "Interruptions and disconnects",
        body: "When a caller talks over the assistant, the page should stop playing the assistant's audio right away. Otherwise the user hears the old answer while speaking a new question. The provider sends events that tell you the caller started speaking, and you should respond to them. For disconnects, listen to the connection state. If it fails, stop the microphone, tell the visitor in words, and offer a retry that fetches a fresh credential. Do not reuse an expired one.",
        bullets: [
          "Stop playback when the caller starts speaking",
          "Show a visible microphone indicator",
          "Release microphone tracks when the call ends",
          "Offer text if audio keeps failing",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What can go wrong in a browser session",
        root: "Browser voice problems",
        children: [
          { label: "Permission", children: ["Microphone denied", "No microphone found", "Page not on HTTPS"] },
          { label: "Credential", children: ["Expired secret", "Server refused to mint", "Rate limit hit"] },
          { label: "Network", children: ["Connection drops", "High jitter", "Firewall blocks WebRTC"] },
          { label: "Turn", children: ["Visitor interrupts", "Long silence"] },
        ],
      },
    ],
    examples: [
      {
        title: "Ask for the microphone and handle a refusal",
        explanation:
          "Prerequisites: a page served over HTTPS or on localhost. Steps: call getUserMedia, catch the error, then show a text fallback. Expected evidence: the browser shows a permission prompt, and if you click Block, your page shows the fallback instead of a blank screen. Cleanup: stop the tracks when you finish.",
        code: {
          lang: "ts",
          code: "async function startMic() {\n  try {\n    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });\n    return stream;\n  } catch (err) {\n    showMessage(\"We could not use your microphone. You can type instead.\");\n    showTextBox();\n    return null;\n  }\n}\n\nfunction stopMic(stream: MediaStream) {\n  stream.getTracks().forEach((t) => t.stop());\n}",
        },
      },
      {
        title: "A safe token route for the appointment desk",
        explanation:
          "Scenario: Contoso Clinic shows a voice button to signed-in patients only. The server checks the session, allows five tokens per hour per patient, mints a secret and returns only the secret. If any check fails, it returns an error and the button shows the text form. Use a test key and a fake patient while learning.",
        code: {
          lang: "ts",
          code: "app.get(\"/token\", async (req, res) => {\n  const id = req.session.patientId;\n  if (!id) return res.sendStatus(401);\n  if (!(await underLimit(id, 5, 3600))) return res.sendStatus(429);\n  const secret = await mintClientSecret(); // calls the provider\n  res.json({ value: secret.value, expires_at: secret.expires_at });\n});",
        },
      },
    ],
    cheatSheet: [
      "Real API key: server only. Browser gets a client secret.",
      "Mint per session, after a sign-in check and a rate limit.",
      "getUserMedia needs HTTPS (or localhost) and user permission.",
      "Open the data channel before creating the WebRTC offer.",
      "Stop assistant playback the moment the caller starts speaking.",
      "On disconnect: stop mic tracks, tell the user, mint a fresh secret to retry.",
    ],
    quiz: [
      {
        q: "Where should the standard API key live?",
        options: ["In the page's JavaScript", "On your server only", "In a cookie", "In the WebRTC offer"],
        answer: 1,
        why: "Anything in the browser can be read, so the real key stays on the server.",
      },
      {
        q: "A caller speaks while the assistant is talking. What should the page do?",
        options: ["Keep playing to finish the sentence", "Close the connection", "Stop the assistant audio and let the new turn start", "Mute the microphone"],
        answer: 3,
        why: "Stopping playback keeps the conversation natural and avoids talking over the caller.",
      },
      {
        q: "What does the data channel carry?",
        options: ["Small JSON events beside the audio", "The microphone audio only", "The API key", "Video frames"],
        answer: 0,
        why: "The data channel is for events such as transcripts and interrupt signals.",
      },
      {
        q: "The client secret expired. What is the right fix?",
        options: ["Reuse it anyway", "Put the real key in the page", "Retry until it works", "Ask the server for a new secret"],
        answer: 3,
        why: "Expired secrets are rejected, so fetch a fresh one from your server.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a function that requests the microphone and shows a text box if the visitor says no.",
        hint: "Wrap getUserMedia in try and catch.",
        solution: "async function startMic() {\n  try {\n    return await navigator.mediaDevices.getUserMedia({ audio: true });\n  } catch {\n    document.getElementById(\"typed\").hidden = false;\n    return null;\n  }\n}",
      },
      {
        level: "medium",
        task: "Add a per-user limit of three tokens per ten minutes to a token route. Return 429 when exceeded.",
        hint: "Count requests per user ID in a small store with an expiry.",
        solution: "const key = `tok:${userId}`;\nconst n = await store.incr(key);\nif (n === 1) await store.expire(key, 600);\nif (n > 3) return res.sendStatus(429);\n// otherwise mint and return the secret",
      },
      {
        level: "hard",
        task: "Design the reconnect flow for a dropped connection, in steps, including cleanup and what the visitor sees.",
        hint: "Think: detect, stop, tell, fetch fresh secret, retry limit, fall back to text.",
        solution: "1. Listen for connection state failed or disconnected.\n2. Stop playback and release mic tracks.\n3. Show: Connection lost. Reconnecting.\n4. Request a new secret from the server.\n5. Create a new peer connection and offer.\n6. After 3 failed tries, show the text form.\n7. Log the event ID without audio or transcript.",
      },
    ],
    faq: [
      { q: "Is it safe to put my API key in front-end code if the site is small?", a: "No. Keys in browser code are easy to copy. Use a server route that mints short-lived credentials." },
      { q: "Why does the microphone not work on my page?", a: "Browsers allow it only on HTTPS or localhost, and only after the user grants permission." },
      { q: "Do I need WebRTC for every voice agent?", a: "No. It suits browser sessions. Phone calls use SIP, and a server-to-server agent can use a WebSocket." },
    ],
  },

  "voice-agent-realtime-and-telephony/voice-sip-inbound-lab": {
    plain: [
      "When someone phones your assistant, the call does not go straight to your code. It goes from the caller's phone company to a SIP trunk, which is a virtual phone line over the internet. The trunk delivers the call to the voice provider.",
      "The provider then tells your server about it with a webhook, which is a web request it sends to an address you chose. Your server looks at the request and decides: accept the call, reject it, or later transfer it to a person.",
      "Because anyone can send a request to a public address, the provider signs each webhook. You check the signature before you trust it. You also check the timestamp and the event ID, so an old or repeated message does nothing.",
      "A call and a booking are different things. The call is the live conversation. The booking is the business result, and it may be proposed, approved and written long after the call ended. Keep their records separate, or a dropped call will confuse your bookings.",
    ],
    deepDive: [
      {
        heading: "The inbound path, step by step",
        body: "The caller dials a number. The carrier sends the call over a SIP trunk to the provider's SIP address, which usually includes your project ID so it knows whose call this is. The provider sends your webhook an incoming-call event with an ID for that call. Your server verifies the signature and then calls the provider's accept action, setting the agent's instructions and voice. If you do not want the call, you call reject with a status code. Later you can transfer it to a person with a refer action or end it with hang up. Exact event and endpoint names change, so read the current provider docs before coding.",
        bullets: [
          "Decide quickly: the caller is waiting while the phone rings",
          "The first accept or reject wins",
          "Keep the call ID and store it with your own record",
          "Transfer targets are SIP or tel addresses",
        ],
      },
      {
        heading: "Verifying signed webhooks",
        body: "A signed webhook carries an ID, a timestamp and a signature, usually in headers. You compute the signature from the raw request body and your signing secret, then compare it to the one received. Use the raw bytes, not a re-serialised copy, or the check will fail. Reject requests whose timestamp is too old, and store event IDs you have processed so a retry does nothing. Many providers follow the Standard Webhooks style, and some official SDKs have a helper that does the check.",
        visual: {
          type: "flow",
          title: "Webhook checks, in order",
          steps: [
            { label: "Read raw body", detail: "Before any parsing" },
            { label: "Check signature", detail: "Compare with your secret" },
            { label: "Check timestamp", detail: "Reject old deliveries" },
            { label: "Check event ID", detail: "Skip if already handled" },
            { label: "Act", detail: "Accept, reject or record" },
          ],
        },
      },
      {
        heading: "Testing without a real phone number",
        body: "A real inbound number and trunk usually cost money and need an account with a provider and sometimes a carrier. For learning, you do not need one. Write a small simulator that posts fake incoming-call events to your server, signed with a test secret, and that plays a recorded or synthetic audio clip as the caller. If your provider offers a test number, use it with a synthetic caller you control, never with a real person's number. Expected evidence: your logs show a verified event, an accept decision and a call record in your own store.",
        bullets: [
          "Simulator: signed fake events, no cost",
          "Test number: optional and paid, check the provider's pricing",
          "Use fictional names and numbers such as 555-0100",
        ],
      },
      {
        heading: "Call state versus booking state",
        body: "Give each its own table and its own IDs. A call record holds the call ID, start and end time, outcome and handoff. A booking record holds the proposal, who approved it and whether the calendar was updated. Link them by a correlation ID. When a call drops after the proposal is sent, the booking can still complete. When the call ends with no proposal, there is no booking at all. This split also helps with replay and incident reviews.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Call state and booking state",
        columns: [
          { title: "Call state", points: ["Ringing, accepted, ended", "Lasts minutes", "Owned by the voice gateway", "Holds the call ID"] },
          { title: "Booking state", points: ["Proposed, approved, written", "Can last days", "Owned by n8n and the store", "Holds the proposal ID"] },
        ],
      },
    ],
    examples: [
      {
        title: "Verify a webhook and skip duplicates",
        explanation:
          "Scenario: your handler receives an incoming-call event. Steps: verify the signature on the raw body, reject old timestamps, check the event ID, then process. Expected evidence: sending the same event twice produces one accept and one ignored duplicate in the logs. Use a test signing secret only.",
        code: {
          lang: "ts",
          code: "app.post(\"/hooks/voice\", express.raw({ type: \"*/*\" }), async (req, res) => {\n  const ok = verifySignature(req.body, req.headers, process.env.WEBHOOK_SECRET);\n  if (!ok) return res.sendStatus(400);\n  const id = req.headers[\"webhook-id\"] as string;\n  if (await seen(id)) return res.sendStatus(200);\n  await markSeen(id);\n  const event = JSON.parse(req.body.toString());\n  await handleIncoming(event);\n  res.sendStatus(200);\n});",
        },
      },
      {
        title: "A synthetic caller lab",
        explanation:
          "Prerequisites: your webhook handler and a signing helper. Steps: write a script that builds a fake incoming-call event for Fabrikam Dental, signs it with the test secret and posts it. Then check that a call record appears. Cleanup: delete the test records. Rollback: stop the script and clear the seen-event table.",
        code: {
          lang: "ts",
          code: "const body = JSON.stringify({\n  type: \"incoming_call\",\n  data: { call_id: \"call_test_001\", from: \"+15550100\" },\n});\nconst headers = signTest(body, \"test-secret\");\nawait fetch(\"http://localhost:3000/hooks/voice\", {\n  method: \"POST\",\n  headers,\n  body,\n});",
        },
      },
    ],
    cheatSheet: [
      "SIP sets up and ends calls over IP; RFC 3261 defines it.",
      "Verify signature on the raw body, then timestamp, then event ID.",
      "Return 2xx fast; do slow work after acknowledging.",
      "Call state and booking state: separate records, linked by an ID.",
      "Practise with a simulator and synthetic callers, not real numbers.",
      "Event and endpoint names change: read the provider docs first.",
    ],
    quiz: [
      {
        q: "What does a SIP trunk do?",
        options: ["Stores recordings", "Signs webhooks", "Hosts your n8n workflow", "Connects a carrier's phone network to your voice provider over IP"],
        answer: 3,
        why: "A trunk is the virtual phone line that carries calls from the phone network to the provider.",
      },
      {
        q: "Why use the raw request body when verifying a signature?",
        options: ["It is faster", "The signature was computed over those exact bytes", "JSON is not allowed", "The header requires it"],
        answer: 1,
        why: "Re-serialising can change spacing or order, which breaks the match.",
      },
      {
        q: "A webhook arrives twice with the same event ID. What should happen?",
        options: ["Process it twice", "Process it once and ignore the repeat", "Reject both", "Hang up the call"],
        answer: 1,
        why: "Providers retry deliveries, so handlers must be idempotent.",
      },
      {
        q: "The caller hangs up before approval. What happens to the booking proposal?",
        options: ["It vanishes with the call", "It is cancelled automatically", "It can still be reviewed, because booking state is separate", "The calendar is updated at once"],
        answer: 2,
        why: "Call and booking records are separate, so the workflow continues independently.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Sketch the inbound path from caller to booking as a numbered list of six steps.",
        hint: "Start with the caller and end with the n8n workflow.",
        solution: "1. Caller dials the test number.\n2. Carrier routes to the SIP trunk.\n3. Provider receives the call.\n4. Provider posts a signed webhook.\n5. Server verifies and accepts.\n6. Agent talks; a proposal event goes to n8n.",
      },
      {
        level: "medium",
        task: "Write the checks your webhook handler runs before acting, in order, with one reason for each.",
        hint: "Signature, timestamp, event ID.",
        solution: "1. Signature: proves the sender.\n2. Timestamp within 5 minutes: blocks replays.\n3. Event ID unseen: prevents duplicates.\n4. Then act and store the call ID.",
      },
      {
        level: "hard",
        task: "Design the tables for call state and booking state and show how a dropped call still lets a booking finish.",
        hint: "Link them with a correlation ID and give each its own status column.",
        solution: "calls(id, call_id, started_at, ended_at, outcome, correlation_id)\nbookings(id, proposal_id, status, approved_by, correlation_id)\nFlow: call drops after proposal.\ncalls.outcome = dropped.\nbookings.status stays proposed.\nA reviewer approves; n8n writes the calendar once.\nBoth rows share the same correlation_id.",
      },
    ],
    faq: [
      { q: "Do I need a real phone number to learn this?", a: "No. A simulator that posts signed fake events and synthetic audio is enough to learn the whole flow." },
      { q: "What is a webhook?", a: "A web request one service sends to your address when something happens, such as an incoming call." },
      { q: "Why should the webhook answer quickly?", a: "Providers expect a fast reply and retry if they get none. Acknowledge first and do slow work afterwards." },
    ],
  },

  "voice-agent-realtime-and-telephony/voice-session-privacy-controls": {
    plain: [
      "A voice agent hears people talk, and people say personal things: their name, their phone number, why they need a doctor. That makes audio and transcripts sensitive data. You need to decide, before launch, what you collect and why.",
      "The safest data is the data you never store. If you only need the outcome, such as appointment requested, you may not need the audio at all. If you do keep transcripts, mask personal details and let only the people who need them read them.",
      "Every kind of data needs an end date. Retention means how long you keep something before deleting it. Set it per type: audio shortest, transcripts a bit longer, plain event records longest because they hold no personal content.",
      "If you record, tell the caller first and ask for agreement. Give them a way to continue without recording. Rules differ by place, so ask a qualified person about the law that applies to you. For test data, use synthetic voices and fake names, never real calls.",
    ],
    deepDive: [
      {
        heading: "Decide what to collect",
        body: "Start from the job. An appointment agent needs a name, a preferred time, a time zone and a contact method. It does not need a full recording. Write a short data map: each item, why you need it, where it is stored and who can read it. Anything with no clear reason gets dropped. This is called data minimisation, and it makes every later step easier, from access control to deletion.",
        bullets: [
          "Audio: store only if you must replay it",
          "Transcript: store redacted text for quality checks",
          "Events: store IDs, timings and outcomes",
          "Secrets and tokens: never store in transcripts",
        ],
      },
      {
        heading: "Access, retention and deletion",
        body: "Limit transcript access by role. Support staff may need to see one call, while developers should see only redacted samples. Log every read. Give each data type a retention period and delete automatically when it ends, with a job you can show evidence for. Plan for deletion requests too: you need to find all of one person's data across the call store, workflow records and any logs. A correlation ID on every record makes that possible.",
        visual: {
          type: "cycle",
          title: "The life of a transcript",
          steps: [
            { label: "Collect", detail: "Only after consent where recording applies" },
            { label: "Redact", detail: "Mask phone, email, address" },
            { label: "Use", detail: "Role-based access, reads logged" },
            { label: "Expire", detail: "Delete at the retention date" },
          ],
        },
      },
      {
        heading: "n8n execution data counts too",
        body: "n8n stores the inputs and outputs of each execution so you can debug. If a transcript passes through a workflow, a copy sits in that execution data. n8n can prune old executions, and you can choose not to save data for successful runs. Check the current docs on managing execution data for the exact settings. Treat the execution store as one more place where personal data lives, with its own retention and access rules.",
        bullets: [
          "Prune executions on a schedule",
          "Do not save successful run data if you do not need it",
          "Restrict who can open executions",
          "Redact before sending text to n8n where possible",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Consent before recording",
        steps: [
          { label: "Greet and disclose", detail: "This is an assistant" },
          { label: "Ask consent", detail: "May we record this call?" },
          { label: "Yes", detail: "Start recording, note it in the record" },
          { label: "No", detail: "Continue without recording" },
          { label: "Offer a person", detail: "Available at any point" },
        ],
      },
    ],
    examples: [
      {
        title: "A data map for the appointment desk",
        explanation:
          "Scenario: Contoso Clinic defines what its voice agent keeps. Steps: list each item, its purpose, the reader and the retention. Evidence: the table is reviewed by the owner and matches what the code stores. Rollback: if an item has no purpose, remove the field from storage.",
        code: {
          lang: "text",
          code: "item          purpose        who reads      keep\naudio         none           nobody         not stored\ntranscript    quality check  QA lead        30 days, redacted\nslot values   booking        n8n, staff     90 days\nevent log     reliability    engineers      12 months, no PII",
        },
      },
      {
        title: "Redact a transcript before logging",
        explanation:
          "Scenario: you want to log a transcript for debugging without phone numbers or emails. Steps: apply simple patterns before writing the log. Evidence: the log shows placeholders instead of the real values. This is a starting point only, not a complete privacy control, so keep names and other details out of logs too.",
        code: {
          lang: "ts",
          code: "function redact(text: string): string {\n  return text\n    .replace(/[\\w.+-]+@[\\w-]+\\.[\\w.]+/g, \"[email]\")\n    .replace(/\\+?\\d[\\d\\s().-]{7,}\\d/g, \"[phone]\");\n}\nlogger.info({ call: callId, text: redact(transcript) });",
        },
      },
    ],
    cheatSheet: [
      "Collect the minimum. No reason, no storage.",
      "Audio is the most sensitive; keep it shortest or not at all.",
      "Ask for recording consent first and offer a no-recording path.",
      "Role-based access to transcripts; log every read.",
      "Set retention per data type and delete automatically.",
      "n8n execution data holds copies: prune it and restrict access.",
      "Use synthetic speech and fake names in shared fixtures.",
    ],
    quiz: [
      {
        q: "Which is the safest approach to audio you do not need?",
        options: ["Store it for a year", "Do not store it", "Email it to the team", "Store it in a public bucket"],
        answer: 1,
        why: "Data you never store cannot leak or need deleting.",
      },
      {
        q: "When should you ask for recording consent?",
        options: ["After the call", "In the privacy policy only", "Before recording starts", "Only if the caller asks"],
        answer: 2,
        why: "Consent has to come first, with a clear option to continue without recording.",
      },
      {
        q: "Why does n8n execution data matter for privacy?",
        options: ["It is always encrypted away", "It never holds text", "It only stores errors", "It can hold copies of transcripts passed through workflows"],
        answer: 3,
        why: "Executions store inputs and outputs, so personal data can sit there too.",
      },
      {
        q: "What should shared test fixtures contain?",
        options: ["Synthetic speech and fictional details", "Recordings of real customers", "Staff voices without asking", "Production transcripts"],
        answer: 0,
        why: "Synthetic data lets you share and version fixtures without exposing anyone.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List five pieces of data an appointment voice agent might hear and mark each as needed or not needed.",
        hint: "Ask what the booking really requires.",
        solution: "Name: needed.\nPreferred time: needed.\nTime zone: needed.\nContact method: needed.\nFull audio recording: not needed unless replay is required.",
      },
      {
        level: "medium",
        task: "Write a retention table for audio, transcripts and event logs with a reason for each period.",
        hint: "More personal content means shorter retention.",
        solution: "Audio: not stored, or 7 days if consented.\nTranscript: 30 days, redacted, for quality review.\nEvent log: 12 months, no personal content, for reliability stats.",
      },
      {
        level: "hard",
        task: "Describe how you would delete one caller's data after a deletion request across the call store, n8n executions and logs.",
        hint: "A shared correlation ID helps you find everything.",
        solution: "1. Verify the requester.\n2. Look up correlation IDs for that caller.\n3. Delete call records and transcripts.\n4. Delete n8n executions with those IDs.\n5. Purge log lines or confirm they hold no personal data.\n6. Record the deletion date and who did it.",
      },
    ],
    faq: [
      { q: "Do I always need to record calls?", a: "No. Many agents only need the outcome and typed values. Not recording is simpler and safer." },
      { q: "Is a transcript less sensitive than audio?", a: "Usually yes, but it still holds personal details. Redact it and restrict who can read it." },
      { q: "Can I use real calls to test my agent?", a: "Avoid it. Use synthetic speech with fictional names so fixtures can be shared safely." },
    ],
  },

  "voice-agent-realtime-and-telephony/voice-realtime-performance": {
    plain: [
      "On a phone call, silence feels long. If the assistant takes three seconds to answer, callers wonder whether the line is dead. So voice teams measure delay carefully and set targets.",
      "The most important number is time to first audio: how long it takes, after the caller stops speaking, before they hear the start of the reply. Turn latency covers the whole exchange. Tool delay is how long the agent waits for something like a calendar lookup.",
      "A latency budget splits your target across the steps. The gateway needs some, the model needs some, and a tool call needs some. When the total is too long, the budget shows you which step to fix first, instead of guessing.",
      "Averages hide pain. If nine turns take one second and one takes six, the average looks fine but the caller remembers the six. So report percentiles such as p95, and test hard cases on purpose: people talking over each other and a connection that briefly drops.",
    ],
    deepDive: [
      {
        heading: "What to measure and where",
        body: "Add timestamps at each hop and write them with the call ID. You want four moments: the caller stops speaking, the model receives the turn, the first audio chunk leaves the provider, and the first chunk plays. Subtract to get each leg. Measure tool calls separately, from the moment the model requests a tool to the moment the result returns. Collect many turns, not a few. Without this data you cannot tell whether slowness comes from the network, the model or your own service.",
        bullets: [
          "Time to first audio (the headline number)",
          "Turn latency (full exchange)",
          "Tool latency (per tool, with timeouts)",
          "Dropout count and recovery time",
        ],
      },
      {
        heading: "Setting the budget",
        body: "Pick a target for p95 time to first audio. Then assign a share to each step, leaving a little slack. Turn detection itself waits a short moment to be sure the caller has finished, and that wait counts. If a tool is on the critical path, give it a strict timeout and a spoken filler or fallback when it is late. Another option is to answer quickly from known data and run slow work in the background, so the caller is not left waiting.",
        visual: {
          type: "compare",
          title: "Ways to meet a tight budget",
          columns: [
            { title: "Speed up the step", points: ["Cache availability", "Smaller tool payloads", "Closer region"] },
            { title: "Move it off the turn", points: ["Answer now, confirm later", "Run slow work in n8n", "Send the result as a text or email"] },
            { title: "Hide the wait", points: ["Short spoken filler", "Ask a follow-up question", "Use only when needed"] },
          ],
        },
      },
      {
        heading: "Testing overlap and dropouts",
        body: "Real conversations are messy. Test a caller who starts talking mid-sentence, two short utterances back to back, and silence in the middle of a turn. Then test the network: add delay and packet loss with a network tool or a browser throttle and watch what the agent does. Does it recover, repeat itself, or hang? Record the recovery time. Use synthetic audio so the same test can be repeated after each change.",
        bullets: [
          "Overlapping speech with fixed timing",
          "Long pauses inside a turn",
          "Packet loss and jitter on purpose",
          "Reconnect and resume checks",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "One turn with a tool call",
        actors: ["Caller", "Voice gateway", "Model", "Availability tool"],
        messages: [
          { from: 0, to: 1, label: "Speaks, then stops" },
          { from: 1, to: 2, label: "Turn sent to model" },
          { from: 2, to: 3, label: "Tool call: check slots" },
          { from: 3, to: 2, label: "Result within timeout" },
          { from: 2, to: 1, label: "First audio chunk" },
          { from: 1, to: 0, label: "Caller hears the reply" },
        ],
      },
    ],
    examples: [
      {
        title: "Compute p50 and p95 from logged turns",
        explanation:
          "Scenario: you logged time to first audio for 200 synthetic turns. Steps: sort the values and read the 50th and 95th percentile positions. Evidence: p95 is clearly higher than p50, which shows the slow tail. Rollback: if a change makes p95 worse, revert it.",
        code: {
          lang: "ts",
          code: "function pct(values: number[], p: number) {\n  const s = [...values].sort((a, b) => a - b);\n  const i = Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1);\n  return s[i];\n}\nconsole.log(\"p50\", pct(ttfa, 50), \"p95\", pct(ttfa, 95));",
        },
      },
      {
        title: "A timeout and a safe fallback for a slow tool",
        explanation:
          "Scenario: the availability lookup sometimes takes two seconds. Steps: race the call against a 400 ms timer. If the timer wins, the tool returns a safe message and the agent says it will check and follow up. Evidence: the call continues smoothly and no wrong slot is offered.",
        code: {
          lang: "ts",
          code: "const timeout = new Promise((r) => setTimeout(() => r(null), 400));\nconst result = await Promise.race([lookupSlots(day), timeout]);\nif (!result) {\n  return { ok: false, message: \"Calendar is slow. I will confirm by message.\" };\n}\nreturn { ok: true, slots: result };",
        },
      },
    ],
    cheatSheet: [
      "Time to first audio: end of caller speech to first reply sound.",
      "Report p50 and p95, never only the average.",
      "Budget each step: turn detection, gateway, model, tool.",
      "Give synchronous tools a hard timeout and a safe fallback.",
      "Test overlap, long pauses, jitter and packet loss on purpose.",
      "Use synthetic audio so tests repeat exactly.",
    ],
    quiz: [
      {
        q: "What does time to first audio measure?",
        options: ["Total call length", "Model training time", "Delay from the caller finishing to the reply starting", "Tool errors"],
        answer: 2,
        why: "It is the pause the caller feels before the assistant begins to answer.",
      },
      {
        q: "Why report p95?",
        options: ["It is easier to compute", "It shows the slow tail that averages hide", "It replaces the median", "It is required by browsers"],
        answer: 1,
        why: "A few very slow turns can ruin the experience while the average looks fine.",
      },
      {
        q: "A tool call is on the critical path and slow. What helps most?",
        options: ["Remove the timeout", "Make the caller repeat", "Raise the model temperature", "Add a timeout with a safe fallback, or move work off the turn"],
        answer: 3,
        why: "Bounding or moving the wait protects the caller's experience.",
      },
      {
        q: "Which test is most useful for dropout recovery?",
        options: ["Add packet loss or a brief disconnect and watch recovery", "Run on a fast office network", "Use a longer prompt", "Increase the voice speed"],
        answer: 0,
        why: "Injecting faults shows what the agent really does when the network misbehaves.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the four timestamps you need to measure time to first audio for one turn.",
        hint: "Start with the caller stopping and end with playback.",
        solution: "t1: caller stops speaking.\nt2: model receives the turn.\nt3: first audio chunk leaves the provider.\nt4: first chunk plays.\nTime to first audio = t4 - t1.",
      },
      {
        level: "medium",
        task: "Split a 1200 ms p95 target into a budget for turn detection, gateway, model, tool and slack.",
        hint: "The numbers must add to 1200.",
        solution: "Turn detection: 300 ms.\nGateway round trip: 150 ms.\nModel start: 450 ms.\nTool timeout: 250 ms.\nSlack: 50 ms.\nTotal: 1200 ms.",
      },
      {
        level: "hard",
        task: "Design a test plan that checks overlapping speech and dropout recovery using synthetic audio, and say what you record.",
        hint: "Fix the timing of the overlap so the test repeats.",
        solution: "1. Prepare two synthetic clips: question A and interrupt B.\n2. Play B 800 ms after A starts.\n3. Record whether assistant audio stops and how fast.\n4. Add 5 percent packet loss for 3 seconds.\n5. Record recovery time and any repeated reply.\n6. Run 50 times; report p50 and p95.",
      },
    ],
    faq: [
      { q: "What is a good latency for a voice agent?", a: "It depends on the use case, but replies that begin within about a second or so feel natural. Measure your own and set a target." },
      { q: "Why is the first audio chunk the key number?", a: "Callers react to when the assistant starts to speak, not when it finishes." },
      { q: "Do tool calls slow the turn?", a: "Yes, if the model waits for them. Keep them fast, bounded by a timeout, or move slow work to the background." },
    ],
  },
};

export default extra;
