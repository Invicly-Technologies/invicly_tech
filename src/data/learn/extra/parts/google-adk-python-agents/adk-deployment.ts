import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "adk-deployment/adk-cloud-run-deployment": {
    plain: [
      "So far the agent runs on your laptop. To let others use it, you put it on a server that is always reachable. Cloud Run is a Google Cloud service that takes your code, packs it into a container (a sealed box with your code and everything it needs) and runs as many copies as traffic needs, down to zero when nobody calls.",
      "Being reachable is not the same as being public. You want only your own front end or teammates to call the agent. Cloud Run can require a signed identity token on every request and reject everyone else before your code even runs.",
      "The agent also needs its own identity to call Gemini and its database. Instead of using your personal login or a broad default account, you create a service account just for the agent and give it only the permissions it needs.",
      "Finally, conversations must survive restarts. Containers come and go, so sessions go into a database. And because every deploy creates a new numbered revision, you can always send traffic back to the last good one in seconds. Cloud Run, Cloud SQL and Gemini calls are paid services with free tiers; to practise without a bill, run the same container locally with Docker and SQLite.",
    ],
    deepDive: [
      {
        heading: "Two ways to deploy",
        body: "The quick way is adk deploy cloud_run, which generates a Dockerfile and a FastAPI entry point, builds the image and deploys it. It needs --project and --region and the agent folder, and accepts --service_name, --session_service_uri, --artifact_service_uri and --with_ui (which also ships the dev web UI; leave it off in production). Anything after a lone -- is passed to gcloud, for example -- --no-allow-unauthenticated. If you do not pass it, the CLI may ask whether to allow unauthenticated invocations; the default answer N keeps the service private.\n\nThe controlled way is your own main.py that calls get_fast_api_app from google.adk.cli.fast_api, a Dockerfile, a pinned requirements file and gcloud run deploy --source. This lets you add a health route, read the session URL from a secret and pin google-adk==2.15.1. Use it for anything you will maintain.",
        bullets: ["adk deploy cloud_run: fast, generated files", "gcloud run deploy --source: your own main.py and Dockerfile", "Leave --with_ui off in production", "Default service port from adk deploy is 8000; your own image should read PORT"],
      },
      {
        heading: "Identity: who may call, and who the agent is",
        body: "There are two identities. The caller's identity decides who may invoke the service. With --no-allow-unauthenticated, Cloud Run checks that the caller holds roles/run.invoker on the service and presents a Google-signed identity token. A developer gets one from gcloud auth print-identity-token; a backend running on Google Cloud fetches one for its own service account with the service URL as the audience.\n\nThe agent's identity is the service account the container runs as, set with --service-account. Create one per agent, such as support-agent-sa, and grant it roles/aiplatform.user to call Gemini on Agent Platform, roles/cloudsql.client for the session database, and roles/secretmanager.secretAccessor only on the secrets it reads. No keys are downloaded: the container gets short-lived credentials from the metadata server automatically.",
        visual: {
          type: "tree",
          title: "Least-privilege roles for the agent setup",
          root: "support-agent project",
          children: [
            { label: "Callers", children: ["roles/run.invoker on the service only", "Front-end backend's own service account"] },
            { label: "support-agent-sa (runtime)", children: ["roles/aiplatform.user", "roles/cloudsql.client", "secretAccessor on session-db-url only"] },
            { label: "Deployer", children: ["roles/run.sourceDeveloper", "roles/iam.serviceAccountUser on support-agent-sa"] },
          ],
        },
      },
      {
        heading: "Sessions, secrets and health",
        body: "If you do not give a session service URI, the server uses in-memory sessions, and every restart or new instance starts empty. Use DatabaseSessionService through a SQLAlchemy URL with an async driver, for example postgresql+asyncpg with Cloud SQL for PostgreSQL. Connect over the Cloud SQL Unix socket by adding --add-cloudsql-instances, and put the full URL, which contains the database password, in Secret Manager. Mount it with --set-secrets SESSION_DB_URL=session-db-url:latest so it arrives as an environment variable.\n\nCloud Run checks a new instance before sending it traffic. By default this is a TCP startup probe on the port. Add a small HTTP route such as /healthz in main.py and configure it as the startup probe in the service settings, so an instance that cannot start the app gets no traffic. Keep the probe cheap: no model calls.",
        bullets: ["memory:// sessions are lost on restart", "postgresql+asyncpg URL from Secret Manager", "--add-cloudsql-instances for the socket", "Health route must not call the model"],
      },
      {
        heading: "Revisions and rollback",
        body: "Every deploy or configuration change creates a new revision with a name such as support-agent-00012-abc. By default the newest healthy revision gets all traffic. Old revisions stay available, so rollback is a traffic change, not a rebuild: gcloud run services update-traffic support-agent --to-revisions support-agent-00011-xyz=100. List revisions with gcloud run revisions list --service support-agent.\n\nRollback restores code and settings, but not data. If a new version changed how it writes state, for example new keys in session state, the old version must still read those sessions. Keep state changes backward compatible for at least one release, and test the rollback before you need it.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "From source folder to a private service",
        steps: [
          { label: "Enable APIs", detail: "Run, Cloud Build, Agent Platform, Secret Manager, Cloud SQL Admin" },
          { label: "Create identity", detail: "support-agent-sa with least-privilege roles" },
          { label: "Store secret", detail: "Session DB URL in Secret Manager" },
          { label: "Deploy", detail: "gcloud run deploy --source, private, own service account" },
          { label: "Smoke test", detail: "Identity token, /list-apps, one /run_sse call" },
          { label: "Record revision", detail: "Note the name for rollback" },
        ],
      },
    ],
    examples: [
      {
        title: "A maintainable main.py for Cloud Run",
        explanation: "Prerequisites: the agent package support_agent in the same folder, google-adk==2.15.1 and asyncpg in requirements. Step 1: build the FastAPI app with get_fast_api_app, reading the session URL from the environment so the secret never sits in code. Step 2: add a cheap health route. Step 3: in the Dockerfile, start it with uvicorn main:app --host 0.0.0.0 --port $PORT so it listens on the port Cloud Run provides. Expected evidence: locally with SESSION_DB_URL=sqlite+aiosqlite:///./sessions.db, GET /healthz returns ok and /list-apps lists support_agent.",
        code: {
          lang: "python",
          code: "import os\nfrom google.adk.cli.fast_api import get_fast_api_app\n\napp = get_fast_api_app(\n    agents_dir=os.path.dirname(os.path.abspath(__file__)),\n    session_service_uri=os.environ[\"SESSION_DB_URL\"],\n    allow_origins=[\"https://support.example.com\"],\n    web=False,\n)\n\n@app.get(\"/healthz\")\ndef healthz():\n    return {\"status\": \"ok\"}",
        },
      },
      {
        title: "Smoke test, then clean up",
        explanation: "Step 1: get an identity token and create a session for a test user. Step 2: send one message to /run_sse with streaming off and check that the final event contains an answer about T-1001. Step 3: confirm in Cloud SQL or by fetching the session that it persisted. Cleanup when practising: delete the service, the secret and the Cloud SQL instance so nothing keeps billing. Rollback instead of cleanup in a real project: send traffic to the previous revision.",
        code: {
          lang: "bash",
          code: "TOKEN=$(gcloud auth print-identity-token)\nH=\"Authorization: Bearer $TOKEN\"\ncurl -X POST -H \"$H\" \"$SERVICE_URL/apps/support_agent/users/user-a/sessions/s-1\"\ncurl -X POST -H \"$H\" -H \"Content-Type: application/json\" \"$SERVICE_URL/run_sse\" -d '{\n  \"app_name\": \"support_agent\", \"user_id\": \"user-a\", \"session_id\": \"s-1\",\n  \"new_message\": {\"role\": \"user\", \"parts\": [{\"text\": \"Status of T-1001?\"}]},\n  \"streaming\": false}'\n# cleanup (practice project only)\ngcloud run services delete support-agent --region europe-west1\ngcloud secrets delete session-db-url\ngcloud sql instances delete support-sessions",
        },
      },
    ],
    cheatSheet: [
      "Private service: --no-allow-unauthenticated; callers need roles/run.invoker",
      "Own identity: --service-account support-agent-sa@PROJECT_ID.iam.gserviceaccount.com",
      "Secrets: --set-secrets SESSION_DB_URL=session-db-url:latest",
      "Sessions: async SQLAlchemy URL such as postgresql+asyncpg or sqlite+aiosqlite",
      "Smoke test: curl -H \"Authorization: Bearer $(gcloud auth print-identity-token)\" URL/list-apps",
      "Rollback: gcloud run services update-traffic SERVICE --to-revisions REV=100",
      "adk deploy cloud_run passes flags after -- straight to gcloud",
    ],
    quiz: [
      {
        q: "You deploy without a session service URI. What happens to conversations when an instance restarts?",
        options: ["They are saved to Cloud Storage automatically", "They are lost, because sessions live in container memory", "They move to the next revision", "Cloud Run blocks the restart"],
        answer: 1,
        why: "Without a URI the server uses in-memory sessions, which disappear with the instance.",
      },
      {
        q: "Which role lets a front-end backend call the private agent service?",
        options: ["roles/aiplatform.user", "roles/run.sourceDeveloper", "roles/run.invoker", "roles/owner"],
        answer: 2,
        why: "roles/run.invoker grants permission to invoke a Cloud Run service.",
      },
      {
        q: "Where should the session database password live?",
        options: ["In Secret Manager, mounted with --set-secrets", "In the Dockerfile as ENV", "In agent.py", "In the README"],
        answer: 0,
        why: "Secret Manager keeps it out of code and images and lets you grant access to one service account.",
      },
      {
        q: "A new revision gives wrong answers. What is the fastest safe fix?",
        options: ["Rebuild the old commit from Git", "Delete the service and redeploy", "Turn on --with_ui", "Move traffic to the previous revision with update-traffic"],
        answer: 3,
        why: "Old revisions stay deployed, so rollback is just a traffic change.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a dedicated service account for the agent and grant it permission to call Gemini on Agent Platform.",
        hint: "gcloud iam service-accounts create, then gcloud projects add-iam-policy-binding.",
        solution: "gcloud iam service-accounts create support-agent-sa \\\n  --display-name \"Support agent runtime\"\ngcloud projects add-iam-policy-binding <project-id> \\\n  --member serviceAccount:support-agent-sa@<project-id>.iam.gserviceaccount.com \\\n  --role roles/aiplatform.user",
      },
      {
        level: "medium",
        task: "Store the session database URL as a secret and let only the agent's service account read it.",
        hint: "Create the secret from stdin, then bind secretAccessor on that secret, not the project.",
        solution: "printf '%s' 'postgresql+asyncpg://agent:<password>@/sessions?host=/cloudsql/<project-id>:europe-west1:support-sessions' | \\\n  gcloud secrets create session-db-url --data-file=-\ngcloud secrets add-iam-policy-binding session-db-url \\\n  --member serviceAccount:support-agent-sa@<project-id>.iam.gserviceaccount.com \\\n  --role roles/secretmanager.secretAccessor",
      },
      {
        level: "hard",
        task: "Write a rollback runbook for the agent service, including how to check that old code can still read new sessions.",
        hint: "Find the previous revision, move traffic, verify, and keep state backward compatible.",
        solution: "1. gcloud run revisions list --service support-agent --region europe-west1\n2. Note the last good revision, e.g. support-agent-00011-xyz\n3. gcloud run services update-traffic support-agent --region europe-west1 \\\n     --to-revisions support-agent-00011-xyz=100\n4. Smoke test: /healthz, /list-apps, one /run_sse call on an existing session\n5. Check logs for state key errors from sessions written by the new version\n6. Before every release: run old revision tests against sessions created by the new one\n7. Record the incident and the revision names",
      },
    ],
    faq: [
      { q: "Do I need to write a Dockerfile?", a: "Not with adk deploy cloud_run or gcloud run deploy --source, which build one for you. Write your own when you need pinned versions, a non-root user or a custom health route." },
      { q: "Why does my curl call return 403?", a: "The service is private and the request has no valid identity token, or your account lacks roles/run.invoker on the service. Add the Bearer token from gcloud auth print-identity-token." },
      { q: "Can I use SQLite for sessions on Cloud Run?", a: "Only for experiments. The file lives in the instance's memory-backed file system, so it is lost on restart and not shared between instances." },
      { q: "Can I practise without paying?", a: "Run the same container locally with Docker and a SQLite session URL. Cloud Run has a free tier, but Cloud SQL and Gemini calls are billed." },
    ],
  },

  "adk-deployment/adk-managed-runtime-choice": {
    plain: [
      "Once an agent works, you have to decide where it lives. There are three common answers: your own computer or server, Cloud Run, or Agent Runtime. Agent Runtime is Google's managed hosting for agents inside the Gemini Enterprise Agent Platform; it used to be called Vertex AI Agent Engine.",
      "The more Google manages, the less you have to build. On your laptop you manage everything. On Cloud Run you get scaling, HTTPS and identity, but you add the session database yourself. On Agent Runtime you also get managed sessions and long-term memory, but you accept its regions, prices and ways of working.",
      "None of these is free in production. ADK itself is open source, but the model calls, hosting, storage and memory all cost money. Agent Runtime needs a billed Google Cloud project. Check the current pricing pages before you decide, because they change.",
      "Write the decision down: what you chose, why, what it costs, which region, and what would make you change your mind. That short record saves long arguments later. If you cannot use a billed project, you can still do this topic as a paper comparison.",
    ],
    deepDive: [
      {
        heading: "What each option manages for you",
        body: "Locally, you start the agent with adk run, adk web or adk api_server. You manage the machine, the network, TLS, restarts and the session store, which defaults to memory. It is perfect for development and demos, not for users.\n\nOn Cloud Run, Google manages the servers, scaling, HTTPS endpoints, IAM on invocations and revision history. You still own the container, the FastAPI server ADK generates, the session database, secrets and rollouts.\n\nOn Agent Runtime, you deploy the agent code and its declared dependencies, and the service provides the API server, scaling, managed Sessions, Memory Bank and IAM-based access. You do not ship the ADK API server or web UI. You call the deployed agent through the Agent Platform API, whose resource is still called a ReasoningEngine, with :query and :streamQuery methods. You give up some control over the HTTP layer and the runtime environment.",
        visual: {
          type: "layers",
          title: "Who manages each layer on Agent Runtime",
          layers: [
            { label: "Your agent code", detail: "Agent, tools, instructions, dependencies: you" },
            { label: "API server and scaling", detail: "Managed by Agent Runtime" },
            { label: "Sessions and Memory Bank", detail: "Managed services, billed separately" },
            { label: "Identity and network", detail: "IAM roles; VPC Service Controls supported" },
            { label: "Model access", detail: "Gemini on Agent Platform, billed per token" },
          ],
        },
      },
      {
        heading: "Regions and prerequisites",
        body: "Cloud Run is available in most Google Cloud regions. Agent Runtime is available in fewer, and its supported regions are listed on the Agent Platform locations page; the ADK docs use us-central1 in examples. A Gemini model may also be offered in only some regions. If your organisation requires data to stay in one area, check all three: hosting, model and session storage.\n\nAgent Runtime prerequisites from the ADK docs: a project with an active billing account (an expired free trial needs upgrading), the Agent Platform API aiplatform.googleapis.com and the Cloud Resource Manager API enabled, and gcloud set up with gcloud auth login and gcloud auth application-default login. Deploy with adk deploy agent_engine and the --project, --region and --display_name flags. Cloud Run needs the Cloud Run, Cloud Build and Agent Platform APIs and the IAM roles from the previous topic.",
        bullets: ["Check region for hosting, model and storage", "Agent Runtime: billing, aiplatform and Cloud Resource Manager APIs", "Deploy: adk deploy agent_engine --project --region --display_name"],
      },
      {
        heading: "Pricing and quotas",
        body: "Do not copy prices from a blog post; read the current Agent Platform and Cloud Run pricing pages and write the date you read them. As of late 2026, Agent Runtime bills compute and memory by the hour after a no-cost tier, and Sessions and Memory Bank have their own usage charges. Cloud Run bills instance time and requests after its free tier, and Cloud SQL bills for the instance whether or not it is busy.\n\nModel tokens are often the largest line for a support agent, and they are the same on every hosting option. So the hosting decision is usually about operations and features, not about token cost. Also check quotas: requests per minute for the model, and limits on deployed agents and sessions, listed on the quota and system limits pages.",
      },
      {
        heading: "Session and memory features",
        body: "Sessions keep the history and state of one conversation. Locally they default to memory. On Cloud Run you choose DatabaseSessionService with a SQL database, or point at the managed service with an agentengine:// session URI. On Agent Runtime, managed Sessions are built in and the ADK VertexAiSessionService talks to them.\n\nLong-term memory, facts about a user that carry across sessions, is a separate feature. Memory Bank on Agent Runtime extracts and recalls those facts for you. Without it, you would build memory yourself, for example with a database and retrieval. For a read-only support assistant, managed long-term memory may be unnecessary and adds data you must govern, so choose it only if the contract needs it.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "A quick decision guide",
        root: "Where should the agent run?",
        children: [
          { label: "Still building or demoing", children: ["Local with adk web", "SQLite sessions if you need restarts"] },
          { label: "Need full HTTP control or a custom stack", children: ["Cloud Run", "Bring Cloud SQL for sessions"] },
          { label: "Want managed sessions and memory", children: ["Agent Runtime", "Check region and pricing first"] },
          { label: "No billed project allowed", children: ["Local or on-premises container", "Design-only comparison for this topic"] },
        ],
      },
    ],
    examples: [
      {
        title: "A short decision record",
        explanation: "Write one page per decision. Context: who uses the agent and which rules apply. Options: local, Cloud Run, Agent Runtime. Decision and reasons. Consequences and limits. Revisit trigger: the condition that would reopen the decision. Keep it in the repository next to the code, dated, with links to the pricing and locations pages you read.",
        code: {
          lang: "text",
          code: "ADR-007 Hosting for the support assistant (2026-12-02, google-adk 2.15.1)\nContext: read-only agent, EU users, data must stay in europe-west1\nOptions: local container, Cloud Run + Cloud SQL, Agent Runtime\nDecision: Cloud Run + Cloud SQL (PostgreSQL) in europe-west1\nWhy: region fits residency rule; full control of auth and rollouts;\n     no long-term memory needed by the contract\nCosts: Cloud Run instance time, Cloud SQL instance, Gemini tokens\nLimits: we operate the session DB, backups and retention ourselves\nRevisit if: we need Memory Bank, or ops load on the DB grows",
        },
      },
      {
        title: "Trying Agent Runtime in a sandbox project",
        explanation: "Prerequisites: a separate billed sandbox project, the APIs enabled and gcloud logged in. Step 1: deploy the agent folder with adk deploy agent_engine. Step 2: note the reasoning engine resource ID in the output. Step 3: query it through the Agent Platform SDK or REST and check the reply and the session in the console. Step 4: delete the deployed agent from the Agent Runtime page in the console when done, so nothing keeps billing. If you cannot use a billed project, skip the deploy and fill in the decision record from the docs.",
        code: {
          lang: "bash",
          code: "gcloud config set project <sandbox-project-id>\ngcloud services enable aiplatform.googleapis.com cloudresourcemanager.googleapis.com\nadk deploy agent_engine \\\n  --project=<sandbox-project-id> \\\n  --region=us-central1 \\\n  --display_name=\"Support agent trial\" \\\n  support_agent",
        },
      },
    ],
    cheatSheet: [
      "Agent Runtime = managed agent hosting, formerly Vertex AI Agent Engine",
      "Deploy to Agent Runtime: adk deploy agent_engine --project --region --display_name AGENT_DIR",
      "Deployed agents are ReasoningEngine resources with :query and :streamQuery methods",
      "Agent Runtime needs a billed project; check the locations page for regions",
      "Cloud Run: you bring the session store; Agent Runtime: managed Sessions and Memory Bank",
      "ADK is Apache 2.0; you pay for models, hosting and storage",
      "Record the choice with costs, region, limits and a revisit trigger",
    ],
    quiz: [
      {
        q: "What was Agent Runtime previously called?",
        options: ["Cloud Functions", "Vertex AI Agent Engine", "Dialogflow CX", "App Engine"],
        answer: 1,
        why: "Google renamed Vertex AI Agent Engine to Agent Runtime as part of Gemini Enterprise Agent Platform.",
      },
      {
        q: "Your data must stay in one EU region. What do you check first?",
        options: ["The ADK licence", "The Python version", "That hosting, the model and session storage are all offered in that region", "The number of tools"],
        answer: 2,
        why: "Residency depends on every service that stores or processes the data.",
      },
      {
        q: "Which statement about cost is true?",
        options: ["Model tokens cost the same whichever hosting option runs the agent", "Agent Runtime is always free", "Cloud Run charges an ADK licence fee", "Local hosting has no model cost"],
        answer: 0,
        why: "The model bill depends on tokens, not on where the agent code runs.",
      },
      {
        q: "Which option ships the ADK API server inside your deployment?",
        options: ["Agent Runtime", "None of them", "Both equally", "Cloud Run with the generated FastAPI app"],
        answer: 3,
        why: "On Cloud Run you run ADK's FastAPI server yourself; Agent Runtime provides its own API layer.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Make a table listing what you manage yourself in each of the three options.",
        hint: "Think about servers, scaling, HTTPS, identity, sessions and memory.",
        solution: "Local: machine, network, TLS, restarts, sessions, memory, everything\nCloud Run: container, FastAPI server, session DB, secrets, rollouts\n  (Google: servers, scaling, HTTPS, invoke IAM, revisions)\nAgent Runtime: agent code and dependencies, IAM grants, data governance\n  (Google: API server, scaling, Sessions, Memory Bank)",
      },
      {
        level: "medium",
        task: "Estimate the monthly cost drivers for 2,000 support conversations of 4 turns each, without exact prices.",
        hint: "List the drivers and the quantity of each; prices come from the pricing pages on the day you check.",
        solution: "Turns: 2,000 x 4 = 8,000 per month\nModel calls: about 2 per turn (tool call + answer) = 16,000\nTokens: 16,000 x tokens per call from eval reports (token_usage_v1)\nHosting: Cloud Run instance seconds per turn x 8,000, or Agent Runtime\n  vCPU-hours and GiB-hours\nSessions: Cloud SQL instance per month, or managed Sessions usage\nRecord date and pricing page URLs next to the numbers",
      },
      {
        level: "hard",
        task: "Write a decision record for a team that needs managed memory across sessions but cannot use us-central1.",
        hint: "Check the locations page for Agent Runtime and Memory Bank, and list a fallback.",
        solution: "Context: needs cross-session memory; residency rule excludes us-central1\nStep: confirm Agent Runtime and Memory Bank regions on the locations page\nIf an allowed region is listed: Agent Runtime there, with VertexAiSessionService\nIf not: Cloud Run in the allowed region + Cloud SQL sessions +\n  own memory table with retrieval, user-scoped and with retention\nConsequence: more code to own in the fallback; review when regions change\nRevisit: quarterly or on a locations page update",
      },
    ],
    faq: [
      { q: "Is Agent Runtime the same as Agent Engine?", a: "Yes. Agent Runtime is the current name for what was Vertex AI Agent Engine. The CLI command adk deploy agent_engine and the ReasoningEngine API resource kept their old names." },
      { q: "Can I use Agent Runtime's sessions from Cloud Run?", a: "Yes. adk deploy cloud_run accepts an agentengine:// session service URI, which uses the managed sessions while you host the agent on Cloud Run." },
      { q: "Do I need Agent Runtime to use ADK in production?", a: "No. Cloud Run, GKE or any container platform works. Agent Runtime is a choice for teams that want managed sessions, memory and hosting." },
    ],
  },

  "adk-deployment/adk-production-reliability": {
    plain: [
      "Getting the agent online is the start. Keeping it healthy means setting limits before something goes wrong: how much money it may spend, how many requests one user may make, and how long each step may take.",
      "Limits work in layers. A budget alert tells you when spending grows. A rate limit stops one user from flooding the service. A cap on model calls per turn stops one confused conversation from looping. Timeouts make sure a slow tool turns into a polite error instead of a hanging screen.",
      "New versions should reach users gradually. You deploy the new version without traffic, test it on its own address, then give it a small share of users and watch. If something looks wrong, you move traffic back in seconds.",
      "Finally, practise failure. Pretend the ticket system is down, or the model returns errors, and see what users would get, what alerts fire and how quickly the team responds. A drill on a quiet afternoon is much cheaper than a surprise at night.",
    ],
    deepDive: [
      {
        heading: "Budgets, quotas and rate limits",
        body: "Spend limits need several layers because each one catches a different problem. A Cloud Billing budget on the project emails you at thresholds such as 50, 90 and 100 percent; it never stops charges by itself. The model quota caps requests per minute and returns 429 RESOURCE_EXHAUSTED when exceeded, which protects the provider, not your budget.\n\nIn your service, cap work per turn with RunConfig max_llm_calls (default 500; a support agent needs about 10) and limit requests per user per minute, for example with a small counter keyed by user ID in Redis or the session database, or with a gateway in front of Cloud Run. On Cloud Run, --max-instances caps how far the service scales, and --concurrency sets how many requests one instance handles at once. Together they put a ceiling on parallel model calls.",
        bullets: ["Budget alerts: notify, never block", "max_llm_calls: per-run cap on model calls", "Per-user rate limit in your app or gateway", "--max-instances and --concurrency cap parallel load"],
      },
      {
        heading: "Timeouts end to end",
        body: "Each layer must give up before the layer outside it, so the inner layer can still return a clean error. Start from the inside. Wrap each tool call in asyncio.wait_for with a few seconds and return an error result the model can explain. Retry model calls on 429 and 503 with exponential backoff and jitter, two or three attempts only. Give the whole turn a deadline, such as 60 seconds, and stop with a fallback message when it passes.\n\nOutside the agent, the Cloud Run request timeout defaults to 300 seconds and can be set with --timeout up to 60 minutes; it also limits how long a streamed response can stay open. The client and any load balancer must wait longer than that. Write the chain down, for example tool 5 s, model 30 s, turn 60 s, Cloud Run 120 s, client 130 s.",
      },
      {
        heading: "Troubleshooting broken streams",
        body: "The /run_sse endpoint sends events as Server-Sent Events when the request sets streaming to true: lines starting with data: followed by a JSON event, separated by blank lines. Most broken streams come from something between the agent and the user, not the agent.\n\nCheck in order. Does the stream work with curl -N straight to the Cloud Run URL? If yes, the problem is downstream: a proxy or framework buffering the response, a client that waits for the full body, or CORS blocking the browser. If the stream stops after a fixed time, compare it with the Cloud Run timeout and any proxy idle timeout. If it fails at the start, check the identity token, which expires after about an hour. Log a request ID and the event count at the server, so you can tell whether the agent stopped early or the client stopped reading.",
        bullets: ["curl -N to see events unbuffered", "Fixed cut-off time: a timeout somewhere", "401 or 403 mid-session: expired token", "Compare server event count with client count"],
      },
      {
        heading: "Gradual rollout, retention and the incident drill",
        body: "Deploy a new revision with --no-traffic and --tag, run the fixture tests and a few live cases against the tag URL, then use update-traffic --to-tags to move 10 percent, then 50, then all. Watch error rate, latency, tool errors and tokens per turn at each step, and roll back with --to-revisions if any crosses its limit.\n\nRetention is part of reliability. Decide how long sessions are kept, for example 30 days, and run a scheduled job that deletes older ones; ADK's session services do not expire sessions for you unless the managed service offers a time-to-live. Cloud Logging's _Default bucket keeps logs for 30 days unless you change it.\n\nRun a drill each quarter: make the ticket tool fail and the model return errors in staging, then check what the user sees, which alert fires, and how long recovery takes.",
        visual: {
          type: "cycle",
          title: "Quarterly incident drill",
          steps: [
            { label: "Plan", detail: "Pick a failure: tool down, model 503, slow stream" },
            { label: "Inject", detail: "Feature flag or stub in staging" },
            { label: "Observe", detail: "User message, alerts, dashboards" },
            { label: "Respond", detail: "Follow the runbook, roll back if needed" },
            { label: "Improve", detail: "Fix gaps, add an eval case, update runbook" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "What the user sees when the ticket tool is down",
        actors: ["User", "Agent", "Ticket tool", "Model"],
        messages: [
          { from: 0, to: 1, label: "Status of T-1001?" },
          { from: 1, to: 2, label: "get_ticket_status(T-1001)" },
          { from: 2, to: 1, label: "No reply within 5 s: error result" },
          { from: 1, to: 3, label: "Tool error passed as function response" },
          { from: 3, to: 1, label: "Apology, no guessed status, offer a human" },
          { from: 1, to: 0, label: "Clear fallback message" },
        ],
      },
    ],
    examples: [
      {
        title: "A tool timeout that turns into a clean error",
        explanation: "Step 1: wrap the slow call in asyncio.wait_for with a short limit. Step 2: on timeout, return a dictionary with an error field instead of raising, so the model gets a function response it can explain. Step 3: the instruction tells the agent never to guess a status after a tool error. Step 4: in the drill, point TICKET_API_URL at a stub that sleeps 10 seconds. Expected evidence: the reply apologises and offers a human, the trace shows one tool call with error timeout, and the turn ends in about 5 seconds.",
        code: {
          lang: "python",
          code: "import asyncio\n\nasync def get_ticket_status(ticket_id: str) -> dict:\n    \"\"\"Read the status of one of the user's tickets.\"\"\"\n    try:\n        return await asyncio.wait_for(fetch_status(ticket_id), timeout=5)\n    except asyncio.TimeoutError:\n        return {\"error\": \"timeout\", \"ticket_id\": ticket_id,\n                \"advice\": \"Do not guess. Apologise and offer a human.\"}",
        },
      },
      {
        title: "Drilling a model outage with a fake model",
        explanation: "Step 1: in staging, set a flag that swaps the model for a BaseLlm subclass that raises an error on every call. Step 2: send a test conversation. Step 3: check that the server returns a friendly fallback, not a stack trace, and that the error-rate alert fires within its window. Step 4: switch the flag off and confirm recovery. Record the time to detect and the time to recover in the drill log, and add an eval case for the fallback message.",
        code: {
          lang: "python",
          code: "from google.adk.models import BaseLlm\n\nclass OutageLlm(BaseLlm):\n    model: str = \"outage-drill\"\n\n    async def generate_content_async(self, llm_request, stream=False):\n        raise RuntimeError(\"503 UNAVAILABLE (drill)\")\n        yield  # makes this an async generator\n\n# model = OutageLlm() if os.environ.get(\"DRILL_MODEL_OUTAGE\") else \"gemini-flash-latest\"",
        },
      },
    ],
    cheatSheet: [
      "Budget alerts notify only; enforce caps in code, quotas and --max-instances",
      "RunConfig(max_llm_calls=10) for a small agent; default is 500",
      "Timeout chain: tool < model retries < turn < Cloud Run --timeout < client",
      "Cloud Run request timeout: default 300 s, maximum 60 minutes",
      "Canary: deploy --no-traffic --tag v2, then update-traffic --to-tags v2=10",
      "Debug streams with curl -N directly against the Cloud Run URL",
      "Delete old sessions on a schedule; logs in _Default stay 30 days by default",
      "Drill tool and model outages quarterly in staging",
    ],
    quiz: [
      {
        q: "Spending reaches 100 percent of a Cloud Billing budget. What happens by default?",
        options: ["Billing stops", "Alerts are sent; charges continue", "The project is deleted", "Cloud Run scales to zero"],
        answer: 1,
        why: "Budgets notify; stopping spend needs your own caps or automation.",
      },
      {
        q: "Streams always stop after exactly 5 minutes. What is the most likely cause?",
        options: ["The model ran out of tokens", "max_llm_calls is too low", "The default 300-second Cloud Run request timeout or a proxy timeout", "The identity token is too long"],
        answer: 2,
        why: "A fixed cut-off time points to a timeout, and 300 seconds is Cloud Run's default.",
      },
      {
        q: "Which order of timeouts is correct?",
        options: ["Client shortest, tool longest", "All equal at 60 seconds", "Cloud Run shorter than the tool", "Tool shortest, then turn, then Cloud Run, then client"],
        answer: 3,
        why: "Inner layers must give up first so they can return a clean error to the outer layers.",
      },
      {
        q: "How do you send 10 percent of traffic to a tagged new revision?",
        options: ["gcloud run services update-traffic SERVICE --to-tags v2=10", "gcloud run deploy --traffic 10", "Change max-instances to 10", "Delete 90 percent of instances"],
        answer: 0,
        why: "update-traffic with --to-tags sets the share of traffic for a tagged revision.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the timeout chain for the support agent with a number for each layer.",
        hint: "Start at the tool and grow outwards, leaving a margin at each step.",
        solution: "Tool call: 5 s\nModel call: 30 s, up to 2 retries with backoff on 429 and 503\nAgent turn deadline: 60 s, max_llm_calls=10\nCloud Run --timeout: 120 s\nClient and load balancer: 130 s",
      },
      {
        level: "medium",
        task: "Write the commands to release v2 as a canary at 10 percent, promote it, and roll back if needed.",
        hint: "--no-traffic --tag on deploy; --to-tags, --to-latest and --to-revisions on update-traffic.",
        solution: "gcloud run deploy support-agent --source . --region europe-west1 --no-traffic --tag v2\n# test the v2 tag URL, then:\ngcloud run services update-traffic support-agent --region europe-west1 --to-tags v2=10\n# healthy after the watch window:\ngcloud run services update-traffic support-agent --region europe-west1 --to-latest\n# unhealthy:\ngcloud run services update-traffic support-agent --region europe-west1 \\\n  --to-revisions support-agent-00011-xyz=100",
      },
      {
        level: "hard",
        task: "Plan an incident drill for a ticket tool outage: goal, injection, expected evidence, success criteria and cleanup.",
        hint: "Use staging, a stub or flag, and measure time to detect and recover.",
        solution: "Goal: users get a safe fallback; on-call detects within 5 min\nInject: staging flag points TICKET_API_URL at a stub that sleeps 10 s\nExpect: reply apologises, no guessed status, offers a human;\n  trace shows tool error timeout; tool-error alert fires\nSuccess: detect < 5 min, recover < 15 min, no 5xx to users\nCleanup: remove flag, confirm normal answers, close drill ticket\nFollow-up: add eval case tool_timeout; update runbook gaps",
      },
    ],
    faq: [
      { q: "What happens when max_llm_calls is reached?", a: "The run stops with an error instead of calling the model again. Catch it in your server and return a clear fallback message, and treat it as a signal that the agent may be looping." },
      { q: "Why does my browser not show streamed events while curl does?", a: "Something between them is buffering or blocking: a proxy, a framework that waits for the full body, or CORS. Test each hop and make sure the client reads the stream incrementally." },
      { q: "How long should I keep sessions?", a: "Only as long as the agent and your support process need, often days or weeks. Write the period down, delete older sessions on a schedule and keep logs free of personal content." },
      { q: "Do I need a paid project to practise this?", a: "No. Run the container locally, use the fake models for outages and a sleeping stub for tool timeouts. Traffic splitting is the one part that needs Cloud Run." },
    ],
  },
};

export default extra;
