import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const N = "https://docs.n8n.io";
const NI = "https://docs.n8n.io/integrations/builtin";
const OA = "https://developers.openai.com/api/docs/guides";

const path: LearningPath = {
  slug: "n8n-ai-automation-voice-agents",
  title: "n8n, AI Automation and Voice Agents",
  tagline: "From a visual n8n workflow to a reviewed, voice-driven appointment desk.",
  description:
    "Build an appointment desk for a fictional business step by step: n8n workflows that take form and webhook booking requests, model-assisted intent extraction with validation and human review, idempotent writes to a mock calendar, and an inbound voice agent that checks availability and proposes a booking while n8n handles review in the background. Modules 1–3 are beginner n8n work, modules 4–8 add intermediate AI automation, approvals and voice design, and modules 9–13 cover advanced realtime sessions, reliability, evaluation, operations and the capstone. You only need basic browser and spreadsheet skills to start; JSON, HTTP and credentials are introduced before the API labs, and Git, GitHub & GitHub Actions covers version control. Everything runs locally with Docker Compose, synthetic transcripts, a deterministic model stub and a mock calendar, so hosted speech, telephony and model providers are optional.",
  level: "Beginner → Intermediate",
  category: "Data & AI",
  icon: "network",
  outcomes: [
    "Build, debug and export n8n workflows with branches, batches, webhooks and schedules",
    "Integrate APIs with scoped credentials and validate AI outputs before they drive a branch",
    "Route model proposals through human review and apply each approved action exactly once",
    "Design an inbound voice conversation with read-back confirmation, disclosure and human handoff",
    "Connect live voice turns to n8n through a fast tool adapter and a structured event contract",
    "Operate the system with retries, replay, tracing, evaluations and measured cost and latency",
  ],
  tools: ["n8n", "Docker Compose", "Git", "PostgreSQL", "Mock calendar API", "Mock voice gateway", "Optional hosted speech and telephony providers"],
  modules: [
    {
      key: "n8n-visual-foundations",
      title: "First workflow and execution view",
      summary: "Beginner. Run a pinned n8n lab, follow JSON items through nodes and build a first deterministic appointment flow. Prerequisites: basic browser and spreadsheet skills.",
      links: [L("n8n: build your first workflow", `${N}/build-your-first-workflow`), L("MDN: working with JSON", "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/JSON")],
      topics: [
        { key: "n8n-local-lab-setup", title: "Set up a pinned n8n lab with Docker and synthetic data", hours: 2.5, goal: "Start a pinned n8n release locally, sign in to the editor, load synthetic data and tear the lab down cleanly.", subtopics: ["Pick and pin one n8n release", "Run n8n with Docker and a data volume", "Open the editor and create the owner account", "Load synthetic appointment data", "Store placeholder credentials safely", "Tear down containers and volumes"], links: [L("n8n: install with Docker", `${N}/deploy/host-n8n/install-options/install-with-docker`), L("n8n: choose how to use n8n", `${N}/choose-how-to-use-n8n`)] },
        { key: "n8n-items-and-expressions", title: "How JSON items, mapping and expressions work in n8n", hours: 3, goal: "Follow items through a workflow and fix a broken field mapping using expressions and the execution data.", subtopics: ["Read the item list structure", "Map fields between nodes", "Write expressions that reference earlier nodes", "Understand per-item scope", "Use execution data to find a mapping mistake"], links: [L("n8n: data structure", `${N}/build/work-with-data/understand-n8ns-data-structure`), L("n8n: reference data", `${N}/build/work-with-data/reference-data`), L("n8n: expressions versus data nodes", `${N}/build/work-with-data/expressions-versus-data-nodes`)] },
        { key: "n8n-first-deterministic-flow", title: "Build a deterministic appointment request flow in n8n", hours: 3, goal: "Process sample appointment requests with manual and schedule triggers, a filter and an HTTP call to a local fixture.", subtopics: ["Start from a manual trigger", "Add a schedule trigger with a time zone", "Filter out incomplete requests", "Call a local fixture with HTTP Request", "Pin data to repeat a test run"], links: [L("n8n: Schedule Trigger", `${NI}/core-nodes/n8n-nodes-base.scheduletrigger`), L("n8n: HTTP Request", `${NI}/core-nodes/n8n-nodes-base.httprequest`), L("n8n: pin and mock data", `${N}/build/work-with-data/pin-and-mock-data`)] },
      ],
    },
    {
      key: "n8n-data-and-routing",
      title: "Shape items and reuse workflow logic",
      summary: "Beginner. Branch and merge records, process many items in bounded batches, and export workflows as shareable fixtures.",
      links: [L("Invicly: Git, GitHub & GitHub Actions", "/learn/paths/github-actions/"), L("n8n: split with conditionals", `${N}/build/flow-logic/split-with-conditionals`)],
      topics: [
        { key: "n8n-workflow-branches-and-merges", title: "Route, branch and merge appointment records in n8n", hours: 2.5, goal: "Route supported and unsupported requests, test an empty branch and merge records on an explicit key.", subtopics: ["Branch with If and Switch", "Send unsupported requests to their own path", "Test what happens on an empty branch", "Merge records by a matching key", "Check merged output for gaps"], links: [L("n8n: Switch node", `${NI}/core-nodes/n8n-nodes-base.switch`), L("n8n: merge data", `${N}/build/flow-logic/merge-data`)] },
        { key: "n8n-workflow-iteration-and-batches", title: "Loops, batches and pagination in n8n workflows", hours: 3, goal: "Process many items in batches with pagination and bounded waits, and prove every expected item was handled.", subtopics: ["Know when n8n loops for you", "Use Loop Over Items for batches", "Paginate an HTTP API", "Add waits to respect rate limits", "Count input and output items"], links: [L("n8n: looping", `${N}/build/flow-logic/loop`), L("n8n: Loop Over Items", `${NI}/core-nodes/n8n-nodes-base.splitinbatches`)] },
        { key: "n8n-export-import-fixtures", title: "Export, sanitise and re-import n8n workflows", hours: 2, goal: "Export a workflow, remove sensitive values, re-import it into a clean lab and reconnect its credentials.", subtopics: ["Export workflow JSON", "Check version compatibility", "Remove secrets and real data", "Ship sample inputs with the export", "Reconnect credentials after import", "Keep exports in Git"], links: [L("n8n: export and import workflows", `${N}/build/manage-workflows/export-and-import`), L("n8n: source control and environments", `${N}/administer/use-source-control-and-environments`)] },
      ],
    },
    {
      key: "n8n-api-and-webhook-basics",
      title: "Receive and send events",
      summary: "Beginner. HTTP and credentials basics, then authenticated webhooks, connectors versus generic HTTP, and schedules with persisted cursors.",
      links: [L("MDN: overview of HTTP", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview"), L("n8n: credentials", `${NI}/credentials`)],
      topics: [
        { key: "n8n-webhook-intake", title: "Secure n8n webhook intake for booking requests", hours: 3, goal: "Receive booking requests on an authenticated production webhook, validate them and acknowledge only after durable acceptance.", subtopics: ["Compare test and production URLs", "Authenticate the caller", "Validate fields and payload size", "Store the request before acknowledging", "Return a clear response code"], links: [L("n8n: Webhook node", `${NI}/core-nodes/n8n-nodes-base.webhook`), L("n8n: Respond to Webhook", `${NI}/core-nodes/n8n-nodes-base.respondtowebhook`), L("n8n: Form Trigger", `${NI}/core-nodes/n8n-nodes-base.formtrigger`)] },
        { key: "n8n-connectors-credentials", title: "n8n connector nodes, HTTP requests and scoped credentials", hours: 2.5, goal: "Choose between a service connector and a generic HTTP request, use scoped credentials and rotate them without breaking the workflow.", subtopics: ["Compare connector and HTTP Request nodes", "Create credentials with least privilege", "Test API error responses", "Rotate a credential safely", "Keep secrets out of node parameters"], links: [L("n8n: credentials", `${NI}/credentials`), L("n8n: HTTP Request", `${NI}/core-nodes/n8n-nodes-base.httprequest`)] },
        { key: "n8n-schedules-and-cursors", title: "Polling with schedules, cursors and time zones in n8n", hours: 2.5, goal: "Poll a source on a schedule with a persisted cursor and explicit time zone, and verify catch-up after downtime.", subtopics: ["Compare polling with webhooks", "Persist a cursor or processed key", "Set the workflow time zone", "Skip already processed events", "Test catch-up after downtime"], links: [L("n8n: set the time zone", `${N}/deploy/host-n8n/configure-n8n/basic-configuration/configuration-examples/set-the-timezone`), L("n8n: data tables", `${N}/build/work-with-data/data-tables`), L("n8n: Remove Duplicates", `${NI}/core-nodes/n8n-nodes-base.removeduplicates`)] },
      ],
    },
    {
      key: "n8n-ai-building-blocks",
      title: "Add models to useful workflows",
      summary: "Intermediate. Classify and summarise requests, validate model output before branching, and compare a direct call with a narrow agent.",
      links: [L("n8n: integrate AI", `${N}/build/integrate-ai`), L("Invicly: AI Engineering with Python", "/learn/paths/ai-engineering-python/")],
      topics: [
        { key: "n8n-ai-classify-and-summarise", title: "Classify and summarise booking requests with n8n AI nodes", hours: 3, goal: "Route synthetic requests by a structured category and summary, and compare rules, a model node and a deterministic stub.", subtopics: ["Write routing rules first", "Use the Text Classifier node", "Extract a short summary", "Swap in a deterministic stub for tests", "Compare accuracy on a small set"], links: [L("n8n: Text Classifier", `${NI}/cluster-nodes/root-nodes/n8n-nodes-langchain.text-classifier`), L("n8n: Information Extractor", `${NI}/cluster-nodes/root-nodes/n8n-nodes-langchain.information-extractor`)] },
        { key: "n8n-ai-output-validation", title: "Validate structured AI output before n8n branches on it", hours: 3, goal: "Check model output against a schema and allowed values, and send refusals, invalid fields and ambiguous requests to review.", subtopics: ["Define a JSON Schema for the output", "Use a structured output parser", "Check allowed values and ranges", "Route refusals and ambiguity to review", "Inspect the failed execution"], links: [L("n8n: Structured Output Parser", `${NI}/cluster-nodes/sub-nodes/n8n-nodes-langchain.outputparserstructured`), L("JSON Schema reference", "https://json-schema.org/understanding-json-schema/reference")] },
        { key: "n8n-native-agent-workflow", title: "Direct model calls versus a narrow n8n AI agent", hours: 3, goal: "Build a narrow n8n agent with one read-only lookup, set time and tool budgets, and compare its latency and cost with a direct call.", subtopics: ["Know when an agent is needed", "Give the agent one read-only tool", "Limit iterations and time", "Record latency and token cost", "Compare with a single model call"], links: [L("n8n: AI Agent node", `${NI}/cluster-nodes/root-nodes/n8n-nodes-langchain.agent`), L("n8n: how tools work", `${N}/build/integrate-ai/understand-ai-components/how-tools-work`)] },
      ],
    },
    {
      key: "applied-ai-automation",
      title: "Repeatable business recipes",
      summary: "Intermediate. Intake triage, document extraction, cited digests and a measured case for what to automate.",
      links: [L("Invicly: Generative AI, Agentic AI and RAG", "/learn/paths/generative-agentic-ai-rag/")],
      topics: [
        { key: "ai-automation-intake-triage", title: "AI intake triage for service requests with measured review", hours: 3, goal: "Classify and route a synthetic intake set and measure uncertain cases, review time and success rate.", subtopics: ["Build a labelled synthetic intake set", "Route by category and confidence", "Send uncertain cases to a person", "Measure review time and accuracy"], links: [L("n8n: Text Classifier", `${NI}/cluster-nodes/root-nodes/n8n-nodes-langchain.text-classifier`), L("n8n: Switch node", `${NI}/core-nodes/n8n-nodes-base.switch`)] },
        { key: "ai-automation-document-processing", title: "Extract and reconcile invoice fields with an n8n workflow", hours: 3.5, goal: "Extract fields from synthetic invoices or forms, reconcile totals and route draft records to a mock review queue.", subtopics: ["Define the fields to extract", "Run the Information Extractor", "Reconcile line items with totals", "Record missing inputs", "Queue drafts for review"], links: [L("n8n: Information Extractor", `${NI}/cluster-nodes/root-nodes/n8n-nodes-langchain.information-extractor`), L("n8n: data tables", `${N}/build/work-with-data/data-tables`)] },
        { key: "ai-automation-knowledge-digest", title: "Schedule a cited digest over approved documents in n8n", hours: 3, goal: "Produce a scheduled digest with citations from approved documents, with duplicate suppression, preview and destination approval.", subtopics: ["Limit sources to approved documents", "Cite every summarised item", "Suppress duplicates between runs", "Preview before sending", "Approve the destination"], links: [L("n8n: Schedule Trigger", `${NI}/core-nodes/n8n-nodes-base.scheduletrigger`), L("n8n: Remove Duplicates", `${NI}/core-nodes/n8n-nodes-base.removeduplicates`)] },
        { key: "ai-automation-process-value", title: "Measure the cost and value of an AI automation pilot", hours: 2, goal: "Estimate run cost, review burden, exception rate and manual time saved from a controlled pilot and use them to set automation scope.", subtopics: ["Measure the manual baseline", "Estimate per-run model cost", "Count exceptions and reviews", "Run a controlled pilot", "Decide the automation scope"], links: [L("n8n: track usage with insights", `${N}/administer/observe-and-log/track-usage-with-insights`), L("OpenAI API pricing", "https://developers.openai.com/api/docs/pricing")] },
      ],
    },
    {
      key: "n8n-approvals-and-actions",
      title: "Safely write to a downstream system",
      summary: "Intermediate. Model proposal states, review drafts with n8n waits or authenticated callbacks, and write each approved booking exactly once.",
      links: [L("Invicly: SQL & PostgreSQL", "/learn/paths/sql-postgresql/"), L("n8n: human in the loop for tools", `${N}/build/integrate-ai/ai-examples/human-in-the-loop-for-tools`)],
      topics: [
        { key: "ai-approval-proposal-state", title: "Proposal states for AI-drafted bookings and approvals", hours: 2.5, goal: "Model a booking proposal through proposed, approved, rejected, expired, applied and failed states bound to an exact version.", subtopics: ["Define the six proposal states", "Allow only valid transitions", "Bind approval to a proposal version", "Expire stale proposals", "Recheck permission before applying"], links: [L("n8n: Postgres node", `${NI}/app-nodes/n8n-nodes-base.postgres`), L("PostgreSQL: INSERT", "https://www.postgresql.org/docs/current/sql-insert.html")] },
        { key: "ai-human-review-workflow", title: "Human review of draft bookings with n8n Wait and callbacks", hours: 3, goal: "Pause a workflow for review of a draft booking and handle rejection, late approval, duplicate callbacks and edited drafts correctly.", subtopics: ["Pause with the Wait node", "Resume through an authenticated callback", "Handle rejection and edits", "Ignore late or duplicate callbacks", "Record who decided and when"], links: [L("n8n: Wait node", `${NI}/core-nodes/n8n-nodes-base.wait`), L("n8n: human in the loop for tools", `${N}/build/integrate-ai/ai-examples/human-in-the-loop-for-tools`)] },
        { key: "n8n-idempotent-booking-actions", title: "Idempotent booking writes from n8n to a mock calendar", hours: 3, goal: "Apply each approved proposal as exactly one mock booking, even when an acknowledgement is lost and the action is retried.", subtopics: ["Use stable event and action keys", "Persist the action outcome", "Use an idempotency key on writes", "Reconcile a lost acknowledgement", "Verify one booking per proposal"], links: [L("IETF: Idempotency-Key header", "https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/"), L("PostgreSQL: INSERT ON CONFLICT", "https://www.postgresql.org/docs/current/sql-insert.html")] },
      ],
    },
    {
      key: "voice-agent-foundations",
      title: "Speech, turns and conversation design",
      summary: "Intermediate. Choose a voice architecture, design an inbound appointment conversation, and handle speech, turns and typed slot values.",
      links: [L("OpenAI: voice agents", `${OA}/voice-agents`)],
      topics: [
        { key: "voice-agent-architecture-choice", title: "Chained speech pipelines versus realtime speech-to-speech", hours: 2.5, goal: "Compare a speech-to-text, reasoning and text-to-speech pipeline with realtime speech-to-speech and trace where audio, transcripts, tools and call state live.", subtopics: ["Describe the chained pipeline", "Describe realtime speech-to-speech", "Compare latency, control and cost", "Place audio, transcript and call state", "Decide where tool calls run"], links: [L("OpenAI: voice agents", `${OA}/voice-agents`), L("OpenAI: Realtime API", `${OA}/realtime`)] },
        { key: "voice-conversation-design", title: "Design an inbound appointment conversation for a voice agent", hours: 2.5, goal: "Write an inbound appointment script with short turns, time-zone questions, read-back confirmation, assistant disclosure and human handoff.", subtopics: ["Disclose that the caller is talking to an assistant", "Keep responses short", "Ask about time zones clearly", "Read back before confirming", "Offer a person at any point"], links: [L("OpenAI: voice agents", `${OA}/voice-agents`), L("OpenAI: Realtime conversations", `${OA}/realtime-conversations`)] },
        { key: "voice-speech-and-turn-taking", title: "Transcription, synthesis and turn-taking in voice agents", hours: 3, goal: "Explain transcription, synthesis, streaming and turn detection, and run a transcript-first or push-to-talk exercise that handles silence and interruptions.", subtopics: ["Transcribe and synthesise speech", "Stream audio in both directions", "Detect the end of a turn", "Handle silence and interruptions", "Run a push-to-talk exercise"], links: [L("OpenAI: voice activity detection", `${OA}/realtime-vad`), L("OpenAI: speech to text", `${OA}/speech-to-text`), L("OpenAI: text to speech", `${OA}/text-to-speech`)] },
        { key: "voice-slot-confirmation", title: "Capture names, dates and time zones as typed voice slots", hours: 2.5, goal: "Turn spoken names, dates, durations and time zones into typed values and confirm them when speech is ambiguous.", subtopics: ["Define typed slot values", "Normalise dates to RFC 3339", "Resolve time zones explicitly", "Confirm ambiguous values", "Offer a text fallback"], links: [L("RFC 3339 date and time format", "https://www.rfc-editor.org/info/rfc3339/"), L("IANA time zone database", "https://www.iana.org/time-zones")] },
      ],
    },
    {
      key: "voice-n8n-integration",
      title: "Connect live turns to workflow actions",
      summary: "Intermediate. A fast tool adapter for availability, a structured event contract to n8n, and handoff and fallback when something is down.",
      links: [L("Invicly: FastAPI with Python for AI Backends", "/learn/paths/fastapi-python-ai-backend/")],
      topics: [
        { key: "voice-fast-tool-adapter", title: "A fast, validated tool adapter for voice agent lookups", hours: 3, goal: "Build availability and booking-proposal tools that check caller identity, validate arguments, time out quickly and fail safely.", subtopics: ["Define tool schemas", "Check session or caller identity", "Validate arguments at the service", "Set short timeouts", "Return safe failure responses"], links: [L("OpenAI: Realtime conversations", `${OA}/realtime-conversations`), L("OpenAI: structured outputs", `${OA}/structured-outputs`)] },
        { key: "voice-to-n8n-event-contract", title: "Event contract between a voice session and n8n", hours: 2.5, goal: "Send n8n a structured event with session ID, event ID, verified actor, consent state and requested slot, separate from the quick availability reply.", subtopics: ["Define the event schema", "Include session and event IDs", "Carry the verified actor and consent", "Reply fast, review asynchronously", "Confirm back to the caller later"], links: [L("n8n: Webhook node", `${NI}/core-nodes/n8n-nodes-base.webhook`), L("JSON Schema reference", "https://json-schema.org/understanding-json-schema/reference")] },
        { key: "voice-live-handoff-and-fallback", title: "Human handoff and graceful fallback for voice agents", hours: 2.5, goal: "Hand a call to a person with an approved context summary and give a polite fallback when the calendar, workflow or voice link fails.", subtopics: ["Decide when to hand off", "Pass an approved context summary", "Fall back when the calendar is down", "Fall back when n8n is unreachable", "Recover from a dropped connection"], links: [L("OpenAI: voice agents", `${OA}/voice-agents`), L("OpenAI: server-side controls", `${OA}/voice-server-controls?voice-api=realtime`)] },
      ],
    },
    {
      key: "voice-agent-realtime-and-telephony",
      title: "Deploy an inbound session",
      summary: "Advanced. Browser sessions with short-lived credentials, optional SIP inbound calls, privacy controls and a measured latency budget.",
      links: [L("Invicly: Computer Networking", "/learn/paths/computer-networking/"), L("OpenAI: Realtime API", `${OA}/realtime`)],
      topics: [
        { key: "voice-browser-session", title: "Browser voice sessions with short-lived client credentials", hours: 3.5, goal: "Run an optional browser voice session with scoped short-lived credentials and handle microphone state, interrupted turns and disconnects.", subtopics: ["Mint short-lived client credentials on the server", "Request microphone access", "Stream audio over WebRTC", "Handle interrupted turns", "Recover from disconnects"], links: [L("OpenAI: Realtime with WebRTC", `${OA}/voice-webrtc?voice-api=realtime`), L("MDN: getUserMedia", "https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia")] },
        { key: "voice-sip-inbound-lab", title: "Inbound call routing and an optional SIP voice lab", hours: 3, goal: "Diagram inbound call routing, test with a simulator or test number and synthetic callers, and verify signed provider events.", subtopics: ["Diagram the inbound call path", "Use a simulator or test number", "Verify signed provider webhooks", "Separate call state from booking state"], links: [L("OpenAI: telephony and SIP", `${OA}/voice-sip?voice-api=realtime`), L("OpenAI: webhooks", `${OA}/webhooks`), L("RFC 3261: SIP", "https://www.rfc-editor.org/info/rfc3261/")] },
        { key: "voice-session-privacy-controls", title: "Privacy, consent and retention for voice transcripts and audio", hours: 2.5, goal: "Define what transcripts and audio are collected, who can read them, how long they are kept and how consent and deletion work.", subtopics: ["Decide what to collect", "Restrict access to transcripts", "Set retention and deletion", "Ask for recording consent", "Use synthetic speech in fixtures"], links: [L("OWASP Top 10 for LLM applications", "https://genai.owasp.org/llm-top-10/"), L("n8n: manage execution data", `${N}/deploy/host-n8n/configure-n8n/scaling/manage-execution-data`)] },
        { key: "voice-realtime-performance", title: "Measure voice agent latency and set a latency budget", hours: 3, goal: "Measure time to first audio, turn latency, tool delays and dropout recovery, and set a latency budget across gateway, model and tool.", subtopics: ["Measure time to first audio", "Measure turn and tool latency", "Test overlapping speech", "Test dropout recovery", "Split the latency budget"], links: [L("OpenAI: voice latency and cost", `${OA}/voice-latency-cost?voice-api=realtime`), L("OpenAI: voice activity detection", `${OA}/realtime-vad`)] },
      ],
    },
    {
      key: "n8n-reliable-executions",
      title: "Handle partial failure and scale",
      summary: "Advanced. Error workflows with bounded retries and replay, concurrency under quotas, and hosting choices with backups and rollback.",
      links: [L("Invicly: Full DevOps with Python", "/learn/paths/devops-with-python/"), L("n8n: handle errors gracefully", `${N}/build/flow-logic/handle-errors-gracefully`)],
      topics: [
        { key: "n8n-retries-and-error-workflows", title: "n8n error workflows, bounded retries and safe replay", hours: 3, goal: "Classify workflow errors, apply bounded retries, route failures to review and replay a failed event without side effects.", subtopics: ["Classify transient and permanent errors", "Set retries on nodes", "Attach an error workflow", "Route failures to review", "Replay a failed execution safely"], links: [L("n8n: handle errors gracefully", `${N}/build/flow-logic/handle-errors-gracefully`), L("n8n: Error Trigger", `${NI}/core-nodes/n8n-nodes-base.errortrigger`), L("n8n: debug executions", `${N}/build/understand-workflows/understand-executions/debug-executions`)] },
        { key: "n8n-concurrency-and-limits", title: "n8n concurrency, API quotas and queue pressure", hours: 3, goal: "Model a burst of executions against API quotas and worker limits and keep concurrent approvals consistent.", subtopics: ["Set production concurrency limits", "Respect downstream API quotas", "Watch queue depth and age", "Lock or version concurrent approvals"], links: [L("n8n: control concurrency", `${N}/deploy/host-n8n/configure-n8n/scaling/control-concurrency`), L("n8n: scaling", `${N}/deploy/host-n8n/configure-n8n/scaling`)] },
        { key: "n8n-hosting-and-release", title: "Hosting n8n: queue mode, encryption keys, backups and rollback", hours: 3.5, goal: "Compare managed and self-hosted n8n and plan TLS, queue mode, persistent data, encryption keys, backups and rollback.", subtopics: ["Compare n8n Cloud and self-hosting", "Terminate TLS behind a proxy", "Enable queue mode with workers", "Protect the encryption key", "Back up and roll back a release"], links: [L("n8n: enable queue mode", `${N}/deploy/host-n8n/configure-n8n/scaling/enable-queue-mode`), L("n8n: set a custom encryption key", `${N}/deploy/host-n8n/configure-n8n/basic-configuration/configuration-examples/set-a-custom-encryption-key`), L("n8n: Docker Compose setup", `${N}/deploy/host-n8n/install-options/use-a-cloud-provider/use-docker-compose`)] },
      ],
    },
    {
      key: "ai-voice-and-workflow-evaluation",
      title: "Test conversations and business outcomes",
      summary: "Advanced. Versioned voice fixtures, business outcome scores and a replay matrix for prompt, model and workflow changes.",
      links: [L("n8n: why test AI workflows", `${N}/build/integrate-ai/test-and-improve-ai-workflows/understand-why-to-test`)],
      topics: [
        { key: "voice-agent-test-fixtures", title: "Versioned transcript and synthetic audio fixtures for voice agents", hours: 3, goal: "Build a versioned set of transcript and synthetic audio cases covering silence, interruption, ambiguous times, accents, denial and handoff.", subtopics: ["Write transcript-first cases", "Generate synthetic audio", "Cover silence and interruption", "Cover ambiguous times and accents", "Version the fixture set"], links: [L("OpenAI: text to speech", `${OA}/text-to-speech`), L("n8n: pin and mock data", `${N}/build/work-with-data/pin-and-mock-data`)] },
        { key: "voice-business-outcome-evals", title: "Score voice agent outcomes: intent, read-back and bookings", hours: 3, goal: "Score intent, slot read-back, task completion, wrong or duplicate bookings, escalation and latency, separately for text and live audio.", subtopics: ["Define outcome metrics", "Score slot read-back accuracy", "Count wrong and duplicate bookings", "Track escalation and latency", "Report text and audio results apart"], links: [L("n8n: why test AI workflows", `${N}/build/integrate-ai/test-and-improve-ai-workflows/understand-why-to-test`), L("OpenAI: voice agents", `${OA}/voice-agents`)] },
        { key: "automation-release-test-matrix", title: "A replay test matrix for n8n workflow and model releases", hours: 3, goal: "Replay workflow fixtures across prompt, model and workflow changes and check errors, retries, approval state and rollback thresholds.", subtopics: ["Replay fixtures on each change", "Check webhook error handling", "Check retry recovery", "Check approval states", "Set rollback thresholds"], links: [L("n8n: export and import workflows", `${N}/build/manage-workflows/export-and-import`), L("n8n: source control and environments", `${N}/administer/use-source-control-and-environments`)] },
      ],
    },
    {
      key: "n8n-voice-operations",
      title: "Observe workflow and call state",
      summary: "Advanced. Correlate calls with executions and actions, recover from incidents without extra bookings, and run a costed pilot.",
      links: [L("Google SRE: monitoring distributed systems", "https://sre.google/sre-book/monitoring-distributed-systems/")],
      topics: [
        { key: "voice-workflow-telemetry", title: "Correlate voice sessions, n8n executions and bookings", hours: 3, goal: "Link each session ID, n8n execution ID, proposal and action, and measure queue age, review time, retries and cost without raw audio.", subtopics: ["Carry one correlation ID end to end", "Record execution and proposal IDs", "Measure queue age and review time", "Track retries and cost", "Keep raw audio out of telemetry"], links: [L("n8n: set up logging", `${N}/deploy/host-n8n/keep-n8n-running/set-up-logging`), L("OpenTelemetry: traces", "https://opentelemetry.io/docs/concepts/signals/traces/")] },
        { key: "voice-incident-recovery", title: "Recover from failed voice turns and incomplete n8n writes", hours: 3, goal: "Investigate failed turns, expired requests and incomplete writes from redacted evidence, then replay and reconcile without an extra booking.", subtopics: ["Collect redacted evidence", "Find the failed step", "Replay a failed workflow", "Reconcile the calendar state", "Write up the incident"], links: [L("n8n: debug executions", `${N}/build/understand-workflows/understand-executions/debug-executions`), L("n8n: view executions for a workflow", `${N}/build/understand-workflows/understand-executions/view-executions-for-a-single-workflow`)] },
        { key: "automation-pilot-and-cost", title: "Run a costed inbound voice pilot with clear ownership", hours: 2.5, goal: "Calculate per-run and per-minute costs, run a small inbound pilot and define ownership, retention, maintenance and rollback.", subtopics: ["Calculate per-run and per-minute cost", "Run a small inbound pilot", "Assign operational owners", "Set retention and maintenance", "Write a rollback checklist"], links: [L("OpenAI: voice latency and cost", `${OA}/voice-latency-cost?voice-api=realtime`), L("Google SRE: alerting on SLOs", "https://sre.google/workbook/alerting-on-slos/")] },
      ],
    },
    {
      key: "n8n-voice-capstone",
      title: "Build an approval-driven appointment desk",
      summary: "Advanced. Design, build, verify and release a local appointment desk with a voice front end, n8n review and a mock calendar.",
      links: [L("Invicly: Git, GitHub & GitHub Actions", "/learn/paths/github-actions/"), L("Docker Compose", "https://docs.docker.com/compose/")],
      topics: [
        { key: "voice-desk-capstone-design", title: "n8n capstone: design the voice appointment desk", hours: 5, goal: "Specify workflows, call states, schemas, allowed tools, approved actors, disclosure, review policy and success criteria for the desk.", subtopics: ["Diagram the live conversation", "Diagram the background workflow", "Write event and tool schemas", "Define actors and review policy", "Set success criteria"], links: [L("OpenAI: voice agents", `${OA}/voice-agents`), L("n8n: integrate AI", `${N}/build/integrate-ai`)] },
        { key: "voice-desk-capstone-build", title: "n8n capstone: build the voice desk with a mock calendar", hours: 10, goal: "Connect simulated speech or transcripts, a mock availability lookup, an n8n proposal workflow, review and a mock calendar update.", subtopics: ["Run a transcript or simulated speech mode", "Wire the availability tool", "Build the proposal workflow", "Add authenticated review", "Apply idempotent calendar updates", "Write an audit record"], links: [L("n8n: Webhook node", `${NI}/core-nodes/n8n-nodes-base.webhook`), L("n8n: Wait node", `${NI}/core-nodes/n8n-nodes-base.wait`), L("n8n: Docker Compose setup", `${N}/deploy/host-n8n/install-options/use-a-cloud-provider/use-docker-compose`)] },
        { key: "voice-desk-capstone-verify", title: "n8n capstone: verify the desk against a 20-case test matrix", hours: 6, goal: "Run a 20-case matrix covering duplicates, rejection, interruption, ambiguous dates, denied permissions, timeouts and cancelled sessions with zero unintended bookings.", subtopics: ["Replay duplicate events", "Reject and expire proposals", "Interrupt and cancel sessions", "Force timeouts and denied permissions", "Confirm zero duplicate bookings"], links: [L("n8n: debug executions", `${N}/build/understand-workflows/understand-executions/debug-executions`), L("n8n: pin and mock data", `${N}/build/work-with-data/pin-and-mock-data`)] },
        { key: "voice-desk-capstone-release", title: "n8n capstone: release, runbook and teardown for the desk", hours: 4, goal: "Export the workflows, collect evidence and document a hosted design, release procedure, incident runbook and teardown.", subtopics: ["Export sanitised workflows", "Collect a redacted execution trace", "Document cost assumptions", "Write the incident runbook", "Tear down and roll back"], links: [L("n8n: export and import workflows", `${N}/build/manage-workflows/export-and-import`), L("n8n: enable queue mode", `${N}/deploy/host-n8n/configure-n8n/scaling/enable-queue-mode`)] },
      ],
    },
  ],
};

export default path;
