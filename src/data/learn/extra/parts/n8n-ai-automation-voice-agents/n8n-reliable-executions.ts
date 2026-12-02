import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "n8n-reliable-executions/n8n-retries-and-error-workflows": {
    plain: [
      "Things go wrong in automation all the time. A service is slow, a login expires, a form sends a bad date. The skill is not avoiding every failure. It is deciding what to do when one happens.",
      "Start by sorting errors into two groups. A transient error is temporary: a timeout, a busy server, a rate limit. Trying again later often works. A permanent error will fail every time until someone fixes it: wrong data, missing permission, a deleted record.",
      "In n8n you can switch on Retry On Fail for a node, choose how many tries and how long to wait between them. Keep the numbers small. For anything that cannot be fixed by waiting, let the workflow fail and hand it to a person.",
      "That hand-off is an error workflow. It is a separate workflow that starts with an Error Trigger node. When another workflow fails, it runs and can send a message or add a row to a review list with the details. Replaying is the last step, and it must be safe: using an event ID means a second run will not repeat a booking.",
    ],
    deepDive: [
      {
        heading: "Classify before you retry",
        body: "Look at the status code and message. Timeouts, 429 (too many requests) and 5xx server errors are usually transient. 400, 401, 403 and 404 usually mean the request or the permissions are wrong, so a retry just repeats the failure. Some cases sit between: a 409 conflict may mean someone else already did the work. Write down your own rule table once, and apply it the same way across workflows.",
        bullets: [
          "Transient: timeout, 429, 502, 503, 504",
          "Permanent: 400, 401, 403, 404, validation errors",
          "Needs thought: 409 conflict, partial success",
          "Honour a Retry-After header when the API gives one",
        ],
      },
      {
        heading: "Retries on a node",
        body: "In a node's settings you can enable Retry On Fail, then set the maximum number of tries and the wait between them. Check the current n8n docs for the allowed ranges, since the editor limits them. A short wait with few tries suits quick glitches. For a rate limit, wait longer. If the node has a side effect, such as sending an email, a retry can repeat it, so send an idempotency key or check first whether the action already happened. Node settings also include what to do on error: stop the workflow, continue, or continue through a separate error output you can route.",
        visual: {
          type: "compare",
          title: "On Error choices for a node",
          columns: [
            { title: "Stop workflow", points: ["Default behaviour", "Triggers the error workflow", "Good for must-not-miss steps"] },
            { title: "Continue", points: ["Moves on with the input item", "Risk: hides the failure", "Use only if the step is optional"] },
            { title: "Continue with error output", points: ["Sends failures down a second path", "You decide what to do", "Good for per-item handling"] },
          ],
        },
      },
      {
        heading: "Error workflows and review routes",
        body: "Create a workflow that begins with an Error Trigger. Then, in each workflow you want covered, open its settings and pick that error workflow. The trigger receives the execution ID, a link to it, the error message, the last node that ran and the workflow name. Use these to write a clear review item. Do not copy secrets or full personal data into messages. If the failure happened in a trigger node itself, the data has a different shape, and the execution link may be missing.",
        bullets: [
          "One error workflow can serve many workflows",
          "Test it by forcing a failure with a Stop and Error node",
          "Review item: what failed, where, link, owner",
          "Alert a person, not just a log",
        ],
      },
      {
        heading: "Replay without side effects",
        body: "n8n lets you retry a failed execution from the executions list. That is useful, but it re-runs steps, so each step with a side effect must tolerate it. Give each business event a stable ID, such as the request ID. Before writing, look it up: if the booking for that ID exists, skip. Write the result and the ID together. Then replaying twice gives the same outcome as replaying once. Record each replay: who ran it, when, and what changed.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "A rule table for appointment workflow errors",
        root: "Error seen",
        children: [
          { label: "Retry a few times", children: ["Timeout", "429 rate limit", "502 / 503 / 504"] },
          { label: "Send to review", children: ["400 bad slot value", "403 no calendar access", "Unknown customer"] },
          { label: "Skip as done", children: ["409 booking already exists"] },
          { label: "Stop and page", children: ["Credential expired", "Database unreachable"] },
        ],
      },
    ],
    examples: [
      {
        title: "Idempotent booking write",
        explanation:
          "Scenario: a replay must not double-book. Steps: before creating, look up the event ID; create only if missing. Evidence: running the same event twice leaves exactly one booking row. Cleanup: delete test rows. Use a fake calendar table such as example_bookings.",
        code: {
          lang: "sql",
          code: "INSERT INTO bookings (event_id, customer, slot_start)\nVALUES ($1, $2, $3)\nON CONFLICT (event_id) DO NOTHING\nRETURNING id;\n-- no row returned means it already existed: treat as success",
        },
      },
      {
        title: "Build and test an error workflow",
        explanation:
          "Prerequisites: a local n8n and a throwaway workflow. Steps: create a workflow named Failures with an Error Trigger followed by a node that adds a row to a review sheet. In a second workflow, add a Stop and Error node, then set Failures as its error workflow. Run it. Evidence: a new review row appears with the execution ID and message. Cleanup: remove the test workflows.",
        code: {
          lang: "json",
          code: "{\n  \"event\": \"workflow_failed\",\n  \"workflow\": \"Booking intake\",\n  \"execution_id\": \"<id>\",\n  \"last_node\": \"Create booking\",\n  \"message\": \"403 Forbidden\",\n  \"class\": \"permanent\"\n}",
        },
      },
    ],
    cheatSheet: [
      "Transient (timeout, 429, 5xx): retry a few times with a wait.",
      "Permanent (400, 401, 403, 404): do not retry; send to review.",
      "Error workflow = starts with an Error Trigger; set in workflow settings.",
      "Force a test failure with the Stop and Error node.",
      "Every side effect needs an event ID and a check before writing.",
      "Keep secrets and full personal data out of alerts.",
    ],
    quiz: [
      {
        q: "Which error is most likely transient?",
        options: ["403 Forbidden", "400 Bad Request", "503 Service Unavailable", "404 Not Found"],
        answer: 2,
        why: "A 503 usually means the service is briefly unavailable and may work later.",
      },
      {
        q: "How do you attach an error workflow?",
        options: ["Add it as a node in the main flow", "Name it Error", "Install it as a plugin", "Select it in the failing workflow's settings; it begins with an Error Trigger"],
        answer: 3,
        why: "The error workflow starts with an Error Trigger and is chosen per workflow in its settings.",
      },
      {
        q: "What makes replay safe?",
        options: ["A stable event ID checked before the side effect", "A faster server", "More retries", "Turning off logging"],
        answer: 0,
        why: "The check means a repeat does nothing extra, so replay cannot double-book.",
      },
      {
        q: "A node set to Continue hides a failure. When is that acceptable?",
        options: ["Always", "When the step is optional and the result is not needed", "For payments", "For booking writes"],
        answer: 1,
        why: "Continue silently moves on, so use it only where a failure does no harm.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Sort these into transient or permanent: timeout, 403, 429, 400.",
        hint: "Ask: would waiting help?",
        solution: "Timeout: transient.\n429: transient (wait, then retry).\n403: permanent (fix permission).\n400: permanent (fix the request).",
      },
      {
        level: "medium",
        task: "Design the review item an error workflow should create. List the fields and what to leave out.",
        hint: "Enough to act, nothing secret.",
        solution: "Include: workflow name, execution ID and link, last node, error message, time, class, owner.\nLeave out: API keys, tokens, full transcripts, full personal details.",
      },
      {
        level: "hard",
        task: "Write the replay procedure for a failed booking event, including how you prove it did not double-book.",
        hint: "Event ID, lookup, one write, record the replay.",
        solution: "1. Open the failed execution and note the event ID.\n2. Check bookings for that event ID.\n3. If present, mark the review item resolved.\n4. If absent, retry the execution.\n5. Confirm exactly one row has the event ID.\n6. Log who replayed it and when.",
      },
    ],
    faq: [
      { q: "How many retries should I set?", a: "A small number, such as two or three, with a wait. More retries on a failing service usually make things worse." },
      { q: "Does the error workflow run for manual test runs?", a: "Generally error workflows are for production executions, so test with a real trigger or check the current docs for your version." },
      { q: "Can I retry a failed execution from the UI?", a: "Yes, from the executions list. Make sure side effects are idempotent first." },
    ],
  },

  "n8n-reliable-executions/n8n-concurrency-and-limits": {
    plain: [
      "Imagine two hundred people book appointments in the same minute. Each booking starts a workflow run. If all run at once, they may ask the calendar service for more than it allows, and it will start refusing. Then everything fails together.",
      "Concurrency means how many things run at the same time. A concurrency limit puts a ceiling on it. Extra runs wait in line and start when others finish. They are slower, but they succeed.",
      "In n8n you can set a limit for production executions. In queue mode, workers share the load, and each worker has its own number of jobs it runs in parallel. The right number comes from the weakest link, not from how big your server is. If an API allows ten calls a second, that is your ceiling.",
      "Watch two numbers: how many jobs are waiting, and how long the oldest has waited. Finally, think about two people approving the same booking at once. Without a guard, both may write. A version check makes the second one stop.",
    ],
    deepDive: [
      {
        heading: "The limit in regular mode",
        body: "By default n8n does not limit concurrent production runs. You can turn it on with the N8N_CONCURRENCY_PRODUCTION_LIMIT setting. It applies to runs started by webhooks or triggers. Manual runs, sub-workflow runs and error workflows are not limited. Runs over the limit wait in a first-in, first-out queue, and queued runs cannot be retried until they start. When n8n restarts, it resumes queued runs up to the limit. Always check the current docs for details, because behaviour may change between versions.",
        bullets: [
          "Off by default",
          "Applies to webhook and trigger runs",
          "Waiting runs start in order",
          "The editor shows active runs against the limit",
        ],
      },
      {
        heading: "Queue mode and worker concurrency",
        body: "In queue mode the main instance puts jobs in Redis and workers pick them up. Each worker runs a number of jobs in parallel, which you can set when starting the worker. The docs list a default and recommend not going too low. Total capacity is roughly workers times concurrency. Adding a worker adds capacity, but it also adds pressure on the database and on any API your workflows call. Scale and limit together.",
        visual: {
          type: "flow",
          title: "A burst moving through queue mode",
          steps: [
            { label: "Burst of webhooks", detail: "200 in one minute" },
            { label: "Main queues jobs", detail: "Stored in Redis" },
            { label: "Workers pull jobs", detail: "N workers, M jobs each" },
            { label: "API calls", detail: "Capped by quota" },
            { label: "Backlog drains", detail: "Watch queue age" },
          ],
        },
      },
      {
        heading: "Respecting API quotas",
        body: "Do the sums. If a calendar API allows 600 requests a minute and each run makes 3 calls, you can start at most 200 runs a minute. A limit of 10 concurrent runs that each take 2 seconds starts around 300 runs a minute, so you are over quota and need a lower limit or a pause. Handle 429 responses with a wait and a retry. Where the API supports batching, batch. Also consider several credentials only if the provider's terms allow it.",
        bullets: [
          "Quota divided by calls per run gives runs per minute",
          "Use Wait nodes or batching to slow down",
          "Honour Retry-After",
          "Leave headroom for other users of the same quota",
        ],
      },
      {
        heading: "Keeping concurrent approvals consistent",
        body: "Two reviewers may click Approve on the same proposal. Without protection, both runs write to the calendar. Use a version number or a status check in the update, so only one succeeds and the other learns the proposal changed. This is called optimistic locking. A unique constraint on the booking's event ID gives a second layer of safety at the database.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Alerts that tell the truth",
        columns: [
          { title: "Weak signals", points: ["Server CPU only", "Average run time", "Total runs per day"] },
          { title: "Strong signals", points: ["Queue depth", "Age of the oldest waiting job", "429 rate from each API", "Failed runs per hour"] },
        ],
      },
    ],
    examples: [
      {
        title: "Model a burst against a quota",
        explanation:
          "Scenario: 300 requests arrive in one minute. Each run makes 2 calls to an API limited to 240 calls a minute. Steps: compute calls needed (600), compare to quota (240), find the runs that fit (120 per minute). The backlog drains in 2.5 minutes if nothing else arrives. Evidence: your queue age peaks near that. Decision: set the limit so you stay under quota.",
        code: {
          lang: "text",
          code: "runs = 300; calls_per_run = 2; quota = 240\nneeded = runs * calls_per_run      # 600\nruns_per_min = quota / calls_per_run  # 120\nminutes_to_drain = runs / runs_per_min # 2.5",
        },
      },
      {
        title: "Version-checked approval",
        explanation:
          "Scenario: reviewers A and B both approve proposal 42. Steps: each update includes the version they saw. The first update changes status and bumps the version. The second matches zero rows and is told to reload. Evidence: one calendar write only. Use a test table and fake rows.",
        code: {
          lang: "sql",
          code: "UPDATE proposals\nSET status = 'approved', version = version + 1\nWHERE id = 42 AND version = 3 AND status = 'proposed';\n-- rows affected: 1 for the first approver, 0 for the second",
        },
      },
    ],
    cheatSheet: [
      "Regular mode: N8N_CONCURRENCY_PRODUCTION_LIMIT; off by default.",
      "Limit applies to webhook and trigger runs, not manual runs.",
      "Queue mode: capacity is about workers times per-worker concurrency.",
      "Set limits from the lowest API quota in the chain.",
      "Alert on queue age, not only CPU.",
      "Guard approvals with a version check or unique constraint.",
    ],
    quiz: [
      {
        q: "What happens to runs over the production limit in regular mode?",
        options: ["They are dropped", "They fail at once", "They wait in line and start as others finish", "They run anyway"],
        answer: 2,
        why: "n8n queues them and starts them in order when capacity frees up.",
      },
      {
        q: "An API allows 120 calls per minute and each run makes 4. How many runs per minute at most?",
        options: ["120", "30", "480", "4"],
        answer: 1,
        why: "120 divided by 4 is 30 runs per minute.",
      },
      {
        q: "Which alert best shows users are waiting?",
        options: ["Server CPU", "Disk size", "Age of the oldest waiting job", "Number of workflows"],
        answer: 2,
        why: "Queue age shows how long real work has waited.",
      },
      {
        q: "How do you stop two approvals both writing a booking?",
        options: ["Version check on the update", "Restart n8n", "Increase concurrency", "Use Continue on error"],
        answer: 0,
        why: "Only the update that matches the current version succeeds.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "An API allows 300 calls a minute and each run uses 3. How many runs a minute fit?",
        hint: "Divide quota by calls per run.",
        solution: "300 / 3 = 100 runs per minute.",
      },
      {
        level: "medium",
        task: "Two workers each run 10 jobs at once and each job takes 6 seconds. Roughly how many jobs per minute can they finish?",
        hint: "Each slot does 10 jobs a minute.",
        solution: "Slots = 2 x 10 = 20.\nEach slot finishes 60 / 6 = 10 jobs a minute.\nTotal = 200 jobs a minute, if the API allows it.",
      },
      {
        level: "hard",
        task: "Design the guard for concurrent approvals including the SQL, the user message for the loser and the database constraint.",
        hint: "Version column plus a unique event ID.",
        solution: "UPDATE proposals SET status='approved', version=version+1\nWHERE id=$1 AND version=$2 AND status='proposed';\nIf 0 rows: show 'This was already updated. Reload.'\nAlso: UNIQUE (event_id) on bookings so a second write fails.",
      },
    ],
    faq: [
      { q: "Should I just add more workers?", a: "Only if the database and the APIs can take it. Otherwise you move the bottleneck and trigger rate limits." },
      { q: "Do manual test runs count toward the limit?", a: "In regular mode, the production limit covers webhook and trigger runs, not manual runs." },
      { q: "What is queue age?", a: "How long the oldest waiting job has been waiting. It shows the delay people feel." },
    ],
  },

  "n8n-reliable-executions/n8n-hosting-and-release": {
    plain: [
      "You can get n8n in two ways. With n8n Cloud, n8n runs it for you. With self-hosting, you run it on your own server, usually with Docker. Cloud is quicker to start. Self-hosting gives you more control over where data lives, and more work.",
      "A small self-hosted setup is one n8n container and a database. For real use you will want PostgreSQL, because it is sturdier than the default file database. You put a reverse proxy in front to handle HTTPS, so webhooks arrive over a secure connection with the right public address.",
      "When load grows, you can use queue mode. One main instance takes triggers and puts jobs on a queue in Redis. Separate workers run them. You can add workers as needed. All of them must use the same database and the same encryption key.",
      "That key matters most. n8n uses it to encrypt the credentials you store. If you lose it, your backups of credentials become unreadable. So keep it in a safe place away from the database backup, pin your n8n version, back up before every upgrade and write down how to go back.",
    ],
    deepDive: [
      {
        heading: "Cloud or self-hosted",
        body: "n8n Cloud removes the work of servers, updates and backups, and is paid, with plans that change over time. Self-hosting needs a server, Docker or similar, and someone who owns security patches, backups and monitoring. Some features and limits depend on the edition and licence, so check the current docs and pricing pages before you commit. If you only want to learn, run n8n locally with Docker Compose for free and use fake data.",
        visual: {
          type: "compare",
          title: "Questions that decide it",
          columns: [
            { title: "Pick Cloud when", points: ["Small team, no ops skills", "You want fast setup", "Standard data location is fine"] },
            { title: "Pick self-hosted when", points: ["You must control data location", "You have someone to run it", "You need custom networking"] },
          ],
        },
      },
      {
        heading: "TLS and the proxy",
        body: "Put a reverse proxy such as Caddy, Nginx or Traefik in front of n8n. It holds the certificate and passes traffic to n8n. Tell n8n its public address so the webhook URLs it shows are correct, and make sure the proxy forwards the original host and protocol headers. WebSocket support in the proxy is needed for the editor. Test by opening a webhook URL from outside and checking that it uses https.",
        bullets: [
          "Certificate on the proxy, not inside n8n",
          "Set the public webhook URL and host settings",
          "Allow WebSocket upgrade",
          "Do not expose the database or Redis to the internet",
        ],
      },
      {
        heading: "Queue mode essentials",
        body: "Queue mode needs PostgreSQL and Redis. Set the execution mode to queue on the main instance and on every worker. Point all of them at the same Redis and database. Start workers with the n8n worker command, and optionally webhook processors for heavy webhook traffic. Give each worker the same encryption key. Workers show up healthy only if they can reach Redis and the database, so test with a simple workflow and look at which worker ran it.",
        visual: {
          type: "sequence",
          title: "A queued execution",
          actors: ["Main", "Redis", "Worker"],
          messages: [
            { from: 0, to: 1, label: "Add job for a webhook run" },
            { from: 2, to: 1, label: "Pick up the job" },
            { from: 2, to: 2, label: "Run the workflow" },
            { from: 2, to: 0, label: "Save results to the database" },
          ],
        },
      },
      {
        heading: "Backup, upgrade and rollback",
        body: "Back up PostgreSQL on a schedule and before every upgrade. Keep the encryption key and your environment file in a secrets store, not in the same place as the backup. Pin the n8n image to a specific version and read the release notes before changing it. To upgrade: back up, change the version, start, run a smoke test. To roll back: stop, restore the database from the backup taken just before, set the old version and start. Rolling back only the image can fail if the new version changed the database.",
        bullets: [
          "Test a restore on a spare copy, not only the backup",
          "Export workflows to Git as well",
          "Smoke test with one webhook and one scheduled run",
          "Write the rollback steps before you need them",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "A safe release loop",
        steps: [
          { label: "Back up", detail: "Database now, key stored apart" },
          { label: "Upgrade", detail: "Change the pinned version" },
          { label: "Smoke test", detail: "One webhook, one schedule" },
          { label: "Watch", detail: "Errors and queue age for a day" },
        ],
      },
    ],
    examples: [
      {
        title: "A local, pinned Docker Compose sketch",
        explanation:
          "Prerequisites: Docker and Docker Compose on a test machine; no production data. Steps: pin an n8n version you have chosen, add PostgreSQL, set a key from your secrets store. Evidence: the editor opens and a test webhook returns a response. Cleanup: docker compose down -v removes containers and volumes. Check the official Docker Compose guide for the current file.",
        code: {
          lang: "yaml",
          code: "services:\n  db:\n    image: postgres:16\n    environment:\n      POSTGRES_PASSWORD: ${DB_PASSWORD}\n  n8n:\n    image: docker.n8n.io/n8nio/n8n:<pinned-version>\n    environment:\n      DB_TYPE: postgresdb\n      DB_POSTGRESDB_HOST: db\n      N8N_ENCRYPTION_KEY: ${N8N_ENCRYPTION_KEY}\n    ports: [\"5678:5678\"]",
        },
      },
      {
        title: "A release and rollback checklist",
        explanation:
          "Scenario: Contoso Clinic upgrades n8n on a Friday morning, not Friday night. Steps follow the list. Evidence: the smoke test passes and error counts stay flat. If the smoke test fails, follow the rollback lines. Always rehearse the restore once on a spare database.",
        code: {
          lang: "text",
          code: "1. Announce a short maintenance window.\n2. pg_dump the database to a dated file.\n3. Confirm the encryption key is stored apart.\n4. Change the image tag to the new pinned version.\n5. Start; run one webhook and one schedule test.\nRollback: stop n8n, restore the dump, set the old tag, start.",
        },
      },
    ],
    cheatSheet: [
      "Cloud: n8n runs it. Self-hosted: you own updates, backups, security.",
      "Production self-hosting: PostgreSQL, a TLS proxy, pinned image version.",
      "Queue mode needs PostgreSQL and Redis; SQLite is not supported for it.",
      "Set EXECUTIONS_MODE=queue on main and every worker.",
      "Same N8N_ENCRYPTION_KEY everywhere; store it apart from backups.",
      "Back up before each upgrade; test a restore at least once.",
    ],
    quiz: [
      {
        q: "Which database does queue mode need?",
        options: ["PostgreSQL", "SQLite", "A spreadsheet", "Any file on disk"],
        answer: 0,
        why: "Queue mode is not supported over SQLite, so use PostgreSQL with Redis.",
      },
      {
        q: "What happens if you lose the encryption key?",
        options: ["Nothing", "n8n makes a new one and reads old credentials", "Saved credentials in backups cannot be decrypted", "Workflows are deleted"],
        answer: 2,
        why: "The key encrypts stored credentials, so without it they are unreadable.",
      },
      {
        q: "Why pin the n8n image version?",
        options: ["It saves disk space", "Upgrades happen only when you choose and you know what to roll back to", "It disables updates forever", "It makes workflows faster"],
        answer: 1,
        why: "A moving tag can upgrade on restart and surprise you.",
      },
      {
        q: "Where should TLS certificates normally live?",
        options: ["In each workflow", "In Redis", "In the database", "On the reverse proxy in front of n8n"],
        answer: 3,
        why: "The proxy terminates HTTPS and forwards traffic to n8n.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List three things you own when you self-host that you do not own on n8n Cloud.",
        hint: "Think of maintenance.",
        solution: "Updates and patches.\nDatabase and workflow backups.\nServer security and monitoring (and TLS certificates).",
      },
      {
        level: "medium",
        task: "Write the environment variables a queue-mode worker needs, using placeholders.",
        hint: "Mode, Redis, database, key.",
        solution: "EXECUTIONS_MODE=queue\nQUEUE_BULL_REDIS_HOST=redis\nDB_TYPE=postgresdb\nDB_POSTGRESDB_HOST=db\nN8N_ENCRYPTION_KEY=<same key as main>",
      },
      {
        level: "hard",
        task: "Write a rollback plan for a failed upgrade that includes the database, the image tag and a check that credentials still work.",
        hint: "Restore the dump taken before the upgrade.",
        solution: "1. Stop all n8n containers.\n2. Restore the pre-upgrade dump to PostgreSQL.\n3. Set the image tag back to the old pinned version.\n4. Start main, then workers.\n5. Run a workflow that uses a stored credential.\n6. Confirm executions and queue age look normal.\n7. Note the cause in the incident log.",
      },
    ],
    faq: [
      { q: "Is self-hosting n8n free?", a: "You can run it yourself, but licence terms depend on the edition and use, and you pay for servers and time. Read the current licence and pricing pages." },
      { q: "Do I need queue mode?", a: "Not for small setups. Consider it when one instance cannot keep up or you need to scale executions across workers." },
      { q: "Where do I keep the encryption key?", a: "In a secrets store or password manager, separate from database backups." },
    ],
  },
};

export default extra;
