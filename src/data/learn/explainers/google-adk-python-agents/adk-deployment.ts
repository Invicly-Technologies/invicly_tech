import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "adk-deployment/adk-cloud-run-deployment": {
    summary:
      "Cloud Run runs your ADK agent as a container that scales with traffic, and ADK can build and deploy it for you with adk deploy cloud_run or you can deploy your own FastAPI entry point with gcloud run deploy. A production setup is private (callers need an identity token), runs as its own service account with only the roles it needs, reads secrets from Secret Manager and keeps sessions in a database rather than in container memory. Every deploy creates a new revision, so rolling back means sending traffic to the previous one.",
    analogy: "Cloud Run is a locked office with a staff badge reader: only people with a badge get in, and the agent inside has its own badge that opens only the rooms it needs.",
    visuals: [
      {
        type: "sequence",
        title: "An authenticated request to the agent on Cloud Run",
        actors: ["Caller", "Cloud Run", "ADK agent", "Cloud SQL / Gemini"],
        messages: [
          { from: 0, to: 1, label: "POST /run_sse with Bearer identity token" },
          { from: 1, to: 1, label: "IAM check: caller has roles/run.invoker" },
          { from: 1, to: 2, label: "Forward request to a container instance" },
          { from: 2, to: 3, label: "Load session; call model as the service account" },
          { from: 3, to: 2, label: "Session events and model reply" },
          { from: 2, to: 0, label: "Stream events back as SSE" },
        ],
      },
    ],
    keyPoints: [
      "Deploy with --no-allow-unauthenticated; callers then need roles/run.invoker and an identity token.",
      "Create a dedicated service account and grant it only roles/aiplatform.user plus access to the secrets and database it uses.",
      "Put the database URL and any API key in Secret Manager and mount them with --set-secrets, never in the image or source.",
      "Without a session service URI the container keeps sessions in memory, and they vanish when an instance stops.",
      "Each deploy is a new revision; gcloud run services update-traffic moves traffic back in seconds.",
    ],
    terms: [
      { term: "Revision", meaning: "An immutable snapshot of the service's code and settings, created by each deploy." },
      { term: "Service account", meaning: "A non-human Google identity the container runs as." },
      { term: "roles/run.invoker", meaning: "The IAM role that lets a caller invoke a private Cloud Run service." },
      { term: "Identity token", meaning: "A short-lived signed token that proves who the caller is." },
      { term: "DatabaseSessionService", meaning: "ADK session store backed by a SQL database through an async SQLAlchemy driver." },
      { term: "Startup probe", meaning: "A check Cloud Run runs before sending traffic to a new instance." },
    ],
    example: {
      lang: "bash",
      code: "gcloud run deploy support-agent --source . --region europe-west1 \\\n  --no-allow-unauthenticated \\\n  --service-account support-agent-sa@<project-id>.iam.gserviceaccount.com \\\n  --set-secrets SESSION_DB_URL=session-db-url:latest \\\n  --add-cloudsql-instances <project-id>:europe-west1:support-sessions \\\n  --set-env-vars GOOGLE_GENAI_USE_ENTERPRISE=TRUE,GOOGLE_CLOUD_PROJECT=<project-id>,GOOGLE_CLOUD_LOCATION=europe-west1\n\nTOKEN=$(gcloud auth print-identity-token)\ncurl -H \"Authorization: Bearer $TOKEN\" \"$SERVICE_URL/list-apps\"",
      caption: "Private service, own identity, secret-backed session database, then an authenticated smoke test.",
    },
    pitfalls: [
      "Answering y to the allow unauthenticated prompt, which makes the agent and your model bill public.",
      "Leaving the default compute service account in place, which usually has far broader rights than the agent needs.",
      "Testing with one instance and in-memory sessions, then losing conversations when Cloud Run scales or restarts.",
    ],
    check: [
      { q: "What two things does a caller need to reach a private Cloud Run service?", a: "The roles/run.invoker role on the service and a valid identity token in the Authorization header." },
      { q: "Why must sessions live outside the container?", a: "Instances start, stop and scale independently, so in-memory sessions are lost and are not shared between instances." },
      { q: "How do you roll back a bad deploy?", a: "Send 100 percent of traffic to the previous revision with gcloud run services update-traffic --to-revisions." },
    ],
  },

  "adk-deployment/adk-managed-runtime-choice": {
    summary:
      "You can run an ADK agent on your own machine, on Cloud Run, or on Agent Runtime, Google's managed service for agents in the Gemini Enterprise Agent Platform (formerly Vertex AI Agent Engine). Each moves more work to Google and adds its own prerequisites, regions and costs. Agent Runtime gives managed sessions and Memory Bank but needs a billed project and supported regions; Cloud Run gives more control and you bring your own session store.",
    visuals: [
      {
        type: "compare",
        title: "Three places to run an ADK agent",
        columns: [
          { title: "Local", points: ["adk run, adk web or adk api_server", "Free apart from model calls", "In-memory or SQLite sessions", "Not reachable or durable for users"] },
          { title: "Cloud Run", points: ["Container you control, any region with Cloud Run", "Pay for instance time; free tier exists", "You add Cloud SQL or another session store", "IAM, revisions and traffic splits built in"] },
          { title: "Agent Runtime", points: ["Managed agent hosting via adk deploy agent_engine", "Billed project required; no-cost tier then usage pricing", "Managed Sessions and Memory Bank", "Only regions on the Agent Platform locations page"] },
        ],
      },
    ],
    keyPoints: [
      "The ADK library is open source under Apache 2.0; the costs come from models and hosting, not a licence.",
      "Agent Runtime is a paid service with a no-cost tier; check the current pricing page and quotas before choosing it.",
      "The CLI command is still adk deploy agent_engine, and the API resource is still called ReasoningEngine after the rename.",
      "Check that your region offers both the hosting option and the Gemini model you need, especially for data-residency rules.",
      "Write the choice down with its limits and the condition that would make you change it.",
    ],
    terms: [
      { term: "Agent Runtime", meaning: "Managed hosting for agents on Gemini Enterprise Agent Platform, formerly Vertex AI Agent Engine." },
      { term: "Memory Bank", meaning: "Managed long-term memory that extracts and recalls facts about a user across sessions." },
      { term: "VertexAiSessionService", meaning: "ADK session service that stores sessions in the managed runtime." },
      { term: "ReasoningEngine", meaning: "The API resource name for a deployed agent, kept for backward compatibility." },
      { term: "Data residency", meaning: "A rule that data must be stored or processed in a given region." },
    ],
    pitfalls: [
      "Choosing a managed runtime before checking that it is offered in the region your data must stay in.",
      "Comparing only hosting price and forgetting model tokens, session storage and memory charges.",
      "Following an older tutorial whose names no longer match; match commands to the docs for your pinned ADK release.",
    ],
    check: [
      { q: "Which option gives you managed sessions without running a database?", a: "Agent Runtime, through its managed Sessions service." },
      { q: "Name two prerequisites for Agent Runtime.", a: "A Google Cloud project with billing enabled and the Agent Platform API (aiplatform.googleapis.com) enabled, plus a supported region." },
      { q: "Is there a licence fee for ADK itself?", a: "No. ADK is Apache 2.0 open source; you pay for models and hosting." },
    ],
  },

  "adk-deployment/adk-production-reliability": {
    summary:
      "An agent in production needs limits on money, requests and time, a safe way to release new versions, and a rehearsed plan for when a tool or the model fails. Budgets alert you, rate limits and max_llm_calls cap spend per user and per turn, and timeouts must shrink from the client inward so the user always gets an answer. Gradual rollouts with tagged Cloud Run revisions and regular incident drills turn outages into routine work.",
    visuals: [
      {
        type: "layers",
        title: "Timeouts from the outside in",
        layers: [
          { label: "Client", detail: "Waits longest, for example 120 s for a streamed reply" },
          { label: "Cloud Run request timeout", detail: "Default 300 s, set with --timeout, maximum 60 minutes" },
          { label: "Agent turn deadline", detail: "Your own limit, for example 60 s, plus max_llm_calls" },
          { label: "Model call", detail: "Retry with backoff on 429 and 503, a few attempts only" },
          { label: "Tool call", detail: "Shortest, for example 5 s, then a clear error result" },
        ],
      },
    ],
    keyPoints: [
      "Cloud Billing budgets send alerts; they do not stop spending, so add hard caps in your own code.",
      "Cap work per turn with RunConfig max_llm_calls and per user with a request rate limit.",
      "Each inner timeout must be shorter than the one outside it, or callers see cut connections instead of errors.",
      "Deploy new versions with --no-traffic and a tag, test the tag URL, then shift traffic in steps.",
      "Set retention on sessions and logs on purpose, and run a drill for tool and model outages each quarter.",
    ],
    terms: [
      { term: "Budget alert", meaning: "A Cloud Billing notification when spend crosses a set amount." },
      { term: "Rate limit", meaning: "A cap on requests per user or per key over time." },
      { term: "429 RESOURCE_EXHAUSTED", meaning: "The error returned when a quota or rate limit is hit." },
      { term: "Canary", meaning: "A new version that gets a small share of traffic first." },
      { term: "SSE", meaning: "Server-Sent Events, the streaming format of the /run_sse endpoint." },
      { term: "Incident drill", meaning: "A planned rehearsal of a failure to test detection and response." },
    ],
    example: {
      lang: "bash",
      code: "# deploy v2 with no traffic and a tag\ngcloud run deploy support-agent --source . --region europe-west1 \\\n  --no-traffic --tag v2\n# test https://v2---<service-url-host> then shift 10 percent\ngcloud run services update-traffic support-agent --region europe-west1 \\\n  --to-tags v2=10\n# all good: promote; problems: roll back to the old revision\ngcloud run services update-traffic support-agent --region europe-west1 --to-latest\ngcloud run services update-traffic support-agent --region europe-west1 \\\n  --to-revisions support-agent-00012-abc=100",
      caption: "A tagged canary, a 10 percent step, then promote or roll back.",
    },
    pitfalls: [
      "Relying on a budget alert to stop costs; it only emails you.",
      "Setting a 30 s tool timeout behind a 30 s request timeout, so the platform cuts the stream before the agent can apologise.",
      "Testing streaming only with curl locally, then finding a proxy or client that buffers SSE in production.",
    ],
    check: [
      { q: "Does a Cloud Billing budget stop charges when it is reached?", a: "No. It sends alerts; you need caps in code, quotas or automation to stop spend." },
      { q: "What order should timeouts follow?", a: "Tool shorter than model retries, shorter than the agent turn deadline, shorter than the Cloud Run timeout, shorter than the client." },
      { q: "How do you test a new revision before users see it?", a: "Deploy with --no-traffic --tag and call the tag's own URL, then move a small share of traffic to it." },
    ],
  },
};

export default explainers;
