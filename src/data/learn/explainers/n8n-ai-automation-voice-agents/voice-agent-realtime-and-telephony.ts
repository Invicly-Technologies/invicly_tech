import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "voice-agent-realtime-and-telephony/voice-browser-session": {
    summary:
      "A browser voice session lets a visitor talk to the assistant from a web page, with no phone call. Your server never hands the browser its real API key. It mints a short-lived client credential and the browser uses that to open a WebRTC connection, which carries the audio.",
    analogy:
      "It is like a hotel front desk giving you a room key card that opens one door for one night, instead of handing you the master key.",
    visuals: [
      {
        type: "sequence",
        title: "Minting and using a short-lived credential",
        actors: ["Browser", "Your server", "Voice provider"],
        messages: [
          { from: 0, to: 1, label: "Ask for a session token" },
          { from: 1, to: 1, label: "Check the visitor, apply limits" },
          { from: 1, to: 2, label: "Create client secret with the real key" },
          { from: 2, to: 1, label: "Short-lived secret and expiry" },
          { from: 1, to: 0, label: "Return only the short-lived secret" },
          { from: 0, to: 2, label: "WebRTC offer with that secret" },
          { from: 2, to: 0, label: "Answer, then audio flows both ways" },
        ],
      },
    ],
    keyPoints: [
      "The real API key stays on the server. The browser only ever sees a short-lived, scoped credential.",
      "The browser asks for microphone permission with getUserMedia. The visitor can say no, so design for that.",
      "WebRTC carries audio in both directions, plus a data channel for small JSON events such as a transcript or a stop signal.",
      "When the visitor interrupts, stop playing the assistant audio at once and let the new turn begin.",
      "Connections drop on weak networks. Detect it, say so, and offer to reconnect or switch to text.",
    ],
    terms: [
      { term: "Client secret", meaning: "A temporary credential minted by your server for one browser session." },
      { term: "WebRTC", meaning: "A browser technology for sending audio and video in real time between peers." },
      { term: "getUserMedia", meaning: "The browser call that asks permission to use the microphone." },
      { term: "Data channel", meaning: "A side channel in a WebRTC connection that carries small text or JSON events." },
      { term: "Barge-in", meaning: "The caller speaking while the assistant is still talking." },
    ],
    example: {
      lang: "ts",
      caption: "Server route that mints a credential. Check the provider docs for the current endpoint and model name.",
      code: "app.get(\"/token\", async (req, res) => {\n  if (!req.session.userId) return res.sendStatus(401);\n  const r = await fetch(\"https://api.openai.com/v1/realtime/client_secrets\", {\n    method: \"POST\",\n    headers: {\n      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,\n      \"Content-Type\": \"application/json\",\n    },\n    body: JSON.stringify({ session: { type: \"realtime\", model: MODEL } }),\n  });\n  const data = await r.json();\n  res.json({ value: data.value, expires_at: data.expires_at });\n});",
    },
    pitfalls: [
      "Putting the standard API key in front-end code or an environment variable that the bundler exposes.",
      "Minting credentials for anyone who asks, with no sign-in check or rate limit.",
      "Forgetting to stop the microphone tracks when the session ends, so the browser keeps showing the recording indicator.",
    ],
    check: [
      { q: "Why mint a short-lived credential on the server?", a: "So the browser never holds the real API key. If the short-lived one leaks, it expires soon and is limited to one session." },
      { q: "What should happen when the visitor denies microphone access?", a: "Show a clear message and offer a typed or text fallback instead of a broken call." },
      { q: "What does the data channel add to the audio stream?", a: "A way to send small JSON events, such as transcripts, tool results or interrupt signals, alongside the audio." },
    ],
  },
  "voice-agent-realtime-and-telephony/voice-sip-inbound-lab": {
    summary:
      "An inbound phone call reaches your agent through a chain: the caller's carrier, a SIP trunk, the voice provider, then a webhook to your server that accepts, rejects or transfers the call. This topic draws that path, tests it with a simulator or a test number, and keeps the call separate from the booking.",
    analogy:
      "A call is like a courier delivery: the phone line is the van, the webhook is the doorbell, and the booking is a separate order that only exists once someone signs for it.",
    visuals: [
      {
        type: "flow",
        title: "Inbound call path",
        steps: [
          { label: "Caller", detail: "Dials a test number" },
          { label: "Carrier and SIP trunk", detail: "Routes the call to the provider" },
          { label: "Voice provider", detail: "Sends a signed incoming-call webhook" },
          { label: "Your server", detail: "Verifies, then accepts or rejects" },
          { label: "Voice session", detail: "Agent talks to the caller" },
          { label: "Workflow", detail: "Booking proposal in n8n" },
        ],
      },
    ],
    keyPoints: [
      "SIP is the signalling protocol that sets up, changes and ends phone calls over IP. RFC 3261 defines it.",
      "Verify every provider webhook signature and reject old or repeated deliveries before acting on it.",
      "A call has its own state (ringing, accepted, ended). A booking has a different state (proposed, approved, written). Keep them in separate records.",
      "Telephony needs a paid number or trunk. For learning, use a simulator, a recorded test call or synthetic callers.",
    ],
    terms: [
      { term: "SIP", meaning: "Session Initiation Protocol, used to start and end calls over IP networks." },
      { term: "SIP trunk", meaning: "A virtual phone line between a carrier and your voice provider." },
      { term: "Webhook signature", meaning: "A hash the sender adds so you can prove the request is genuine and unaltered." },
      { term: "Call state", meaning: "Where a live call is: ringing, connected, transferred or ended." },
      { term: "Idempotent handler", meaning: "Code that gives the same result if the same event arrives twice." },
    ],
    pitfalls: [
      "Trusting a webhook body without checking its signature and timestamp.",
      "Treating a completed call as a confirmed booking.",
      "Testing with real people's phone numbers or recordings instead of synthetic callers.",
    ],
    check: [
      { q: "Why verify a webhook signature?", a: "Anyone can post to a public URL. The signature proves the provider sent it and the body was not changed." },
      { q: "Why keep call state apart from booking state?", a: "A call can drop mid-way, and a booking can finish later in n8n. Mixing them causes wrong or duplicate bookings." },
      { q: "How can you practise without paying for a phone number?", a: "Use a simulator or a test harness that posts signed fake webhooks and plays synthetic audio." },
    ],
  },
  "voice-agent-realtime-and-telephony/voice-session-privacy-controls": {
    summary:
      "Voice sessions create sensitive data: audio, transcripts and what callers say about themselves. Decide what you collect, who can read it, how long you keep it and how someone can ask for deletion. Ask for consent before recording, and use synthetic speech in shared test data.",
    analogy:
      "Treat a transcript like a medical record at a clinic: only people who need it may open it, and it is shredded on a schedule.",
    visuals: [
      {
        type: "compare",
        title: "Keep or drop: a data decision",
        columns: [
          { title: "Audio recording", points: ["Most sensitive", "Needs explicit consent", "Short retention", "Keep only if you must replay it"] },
          { title: "Transcript", points: ["Searchable and useful for tests", "Redact names, phones, emails", "Role-based access", "Retention set by purpose"] },
          { title: "Event metadata", points: ["IDs, timings, outcomes", "No personal content", "Safe for dashboards", "Longest retention"] },
        ],
      },
    ],
    keyPoints: [
      "Collect the minimum. If you do not need raw audio, do not store it.",
      "Restrict transcripts by role, and log who read them.",
      "Set a retention period for each kind of data and delete automatically when it ends.",
      "Tell callers before recording starts and record only after they agree. Offer an option without recording.",
      "Use synthetic speech and fake names in fixtures that go into Git or shared tools.",
    ],
    terms: [
      { term: "Retention", meaning: "How long data is kept before it is deleted." },
      { term: "Consent", meaning: "A clear agreement from the caller, given before recording begins." },
      { term: "Redaction", meaning: "Removing or masking personal details such as phone numbers and emails." },
      { term: "Data minimisation", meaning: "Collecting only what you need for the stated purpose." },
      { term: "Execution data", meaning: "The inputs and outputs n8n stores for each workflow run." },
    ],
    pitfalls: [
      "Leaving transcripts in n8n execution data forever. Set pruning and, where needed, do not save successful execution data.",
      "Sending raw transcripts to chat tools or logs for convenience.",
      "Assuming legal requirements are the same everywhere. Recording and consent rules differ by country and state, so ask a qualified person.",
    ],
    check: [
      { q: "Which is more sensitive, audio or event metadata?", a: "Audio. It holds voices and everything said. Metadata such as IDs and timings holds no personal content." },
      { q: "When should the consent question be asked?", a: "Before any recording starts, with a clear no-recording option." },
      { q: "What kind of speech belongs in shared test fixtures?", a: "Synthetic speech with fictional names and details." },
    ],
  },
  "voice-agent-realtime-and-telephony/voice-realtime-performance": {
    summary:
      "Callers notice delay quickly. You measure time to first audio, turn latency and tool delay, then split a total budget across the voice gateway, the model and any tool the agent waits for. You also test overlapping speech and dropouts, because averages hide the bad moments.",
    analogy:
      "A latency budget is like a commute: if you must arrive in 30 minutes, you decide how long for the walk, the train and the last stretch, and you notice when one leg runs over.",
    visuals: [
      {
        type: "flow",
        title: "Where one turn spends its time",
        steps: [
          { label: "Caller stops", detail: "Turn detection waits a short moment" },
          { label: "Gateway", detail: "Audio travels to the provider" },
          { label: "Model", detail: "Thinks and starts the reply" },
          { label: "Tool call", detail: "Optional lookup, such as availability" },
          { label: "First audio", detail: "Caller hears the answer begin" },
        ],
      },
    ],
    keyPoints: [
      "Time to first audio is from the caller finishing speaking to the first sound of the reply.",
      "Report percentiles (p50 and p95), not only the average.",
      "A synchronous tool call sits inside the turn, so give it a strict timeout and a small share of the budget.",
      "Test overlapping speech and dropped packets on purpose, not only clean audio.",
    ],
    terms: [
      { term: "Time to first audio", meaning: "Delay from end of the caller's speech to the first audio of the reply." },
      { term: "p95", meaning: "The value that 95 percent of measurements are below; it shows the slow tail." },
      { term: "Latency budget", meaning: "A target total delay divided among each step." },
      { term: "Jitter", meaning: "Variation in packet arrival time on the network." },
      { term: "Dropout", meaning: "A short loss of connection or audio." },
    ],
    example: {
      lang: "text",
      caption: "A sample budget for one turn. Numbers are for illustration; measure your own.",
      code: "Target time to first audio: 1200 ms (p95)\n  Turn detection wait:   300 ms\n  Gateway round trip:    150 ms\n  Model start:           450 ms\n  Tool call (timeout):   250 ms\n  Slack:                  50 ms",
    },
    pitfalls: [
      "Reporting only the average, which hides the slow turns callers actually remember.",
      "Measuring on a fast office network and ignoring mobile conditions.",
      "Letting a tool wait for a calendar with no timeout.",
    ],
    check: [
      { q: "Why use p95 as well as the average?", a: "The average hides slow turns. p95 shows how bad the slow ones are." },
      { q: "Which step in a turn should have a hard timeout?", a: "The synchronous tool call, because the caller is waiting on it." },
      { q: "Why test overlapping speech?", a: "Real callers interrupt, and interruptions stress turn detection and audio cancellation." },
    ],
  },
};

export default explainers;
