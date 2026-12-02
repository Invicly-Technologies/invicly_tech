import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "n8n-reliable-executions/n8n-retries-and-error-workflows": {
    summary:
      "Workflows fail in two ways. Transient errors, such as a timeout or a rate limit, may work on a second try. Permanent errors, such as bad input or a missing permission, never will. You retry the first kind a few times, route the second to a person, and replay failures only in a way that cannot repeat a side effect.",
    analogy:
      "It is like a parcel that did not arrive: try the doorbell again if nobody answered, but if the address is wrong, call the sender rather than trying forever.",
    visuals: [
      {
        type: "flow",
        title: "What happens when a node fails",
        steps: [
          { label: "Node fails", detail: "Error message and status code" },
          { label: "Classify", detail: "Transient or permanent?" },
          { label: "Retry on fail", detail: "A few tries with a wait" },
          { label: "Error workflow", detail: "Error Trigger starts a second workflow" },
          { label: "Review queue", detail: "A person decides" },
          { label: "Safe replay", detail: "Same event ID, no duplicate" },
        ],
      },
    ],
    keyPoints: [
      "Retry only transient errors, with a small maximum number of tries and a wait between them.",
      "An error workflow starts with the Error Trigger node and is chosen in each workflow's settings. One error workflow can serve many workflows.",
      "The Error Trigger passes the execution ID, a link, the error message and the last node that ran.",
      "Send failures to a review route with enough context to act on, and no secrets.",
      "Replay must be idempotent: use an event ID so a second run does not create a second booking.",
    ],
    terms: [
      { term: "Transient error", meaning: "A temporary failure such as a timeout or a 429 rate limit." },
      { term: "Permanent error", meaning: "A failure that repeats until something is fixed, such as a 400 or 403." },
      { term: "Error Trigger", meaning: "The n8n node that starts an error workflow when another workflow fails." },
      { term: "Retry On Fail", meaning: "A node setting that tries the node again after a failure." },
      { term: "Idempotency key", meaning: "A unique ID sent with an action so repeating it has no extra effect." },
    ],
    pitfalls: [
      "Retrying a node that sends an email or writes a booking without an idempotency key, so a retry makes a duplicate.",
      "Setting many retries with no wait, which hammers an API that is already struggling.",
      "Building an error workflow that itself can fail silently. Test it by forcing an error.",
    ],
    check: [
      { q: "Which error is worth retrying: a 503 or a 400?", a: "A 503. It is usually temporary. A 400 means the request is wrong and will fail again." },
      { q: "How does a workflow get an error workflow?", a: "Build a workflow that starts with an Error Trigger, then select it as the error workflow in the failing workflow's settings." },
      { q: "What makes a replay safe?", a: "A stable event ID checked before the side effect, so the action happens once." },
    ],
  },
  "n8n-reliable-executions/n8n-concurrency-and-limits": {
    summary:
      "A burst of webhooks can start many executions at once and overrun an API quota or a database. n8n lets you cap production executions, and in queue mode each worker runs a set number of jobs in parallel. You also watch queue depth and age, and protect approvals from two runs changing the same record.",
    analogy:
      "It is like a shop with a few tills: more tills help, but if the supplier only ships ten boxes a minute, extra tills just make a longer wait.",
    visuals: [
      {
        type: "layers",
        title: "Where the limits stack up",
        layers: [
          { label: "Incoming burst", detail: "Many webhooks arrive together" },
          { label: "n8n concurrency limit", detail: "Caps running production executions; the rest wait" },
          { label: "Worker concurrency", detail: "Jobs a worker runs in parallel in queue mode" },
          { label: "Downstream API quota", detail: "Requests per minute the other service allows" },
          { label: "Database or calendar", detail: "Must stay consistent under parallel writes" },
        ],
      },
    ],
    keyPoints: [
      "In regular mode, concurrency control is off by default. The N8N_CONCURRENCY_PRODUCTION_LIMIT setting turns it on and queues the extra runs.",
      "The limit applies to production runs started by webhooks or triggers, not to manual runs.",
      "Set limits from the lowest quota in the chain, not from what the server can handle.",
      "Watch queue depth (how many waiting) and age (how long the oldest has waited). Age is the better alarm.",
      "Concurrent approvals need a lock or a version check so the second writer does not overwrite the first.",
    ],
    terms: [
      { term: "Concurrency limit", meaning: "The most executions allowed to run at the same time." },
      { term: "Queue depth", meaning: "How many jobs are waiting to run." },
      { term: "Queue age", meaning: "How long the oldest waiting job has waited." },
      { term: "Optimistic lock", meaning: "A version number checked at write time; a stale writer is rejected." },
      { term: "Backoff", meaning: "Waiting longer between each retry after a rate limit." },
    ],
    example: {
      lang: "sql",
      caption: "Approve a request only if nobody else changed it first.",
      code: "UPDATE booking_requests\nSET status = 'approved', version = version + 1\nWHERE id = $1\n  AND version = $2\n  AND status = 'proposed';\n-- 0 rows updated means someone else got there first.",
    },
    pitfalls: [
      "Raising concurrency to clear a backlog and then hitting the API rate limit, which makes things worse.",
      "Alerting on CPU only, and missing that jobs have been waiting for twenty minutes.",
      "Two reviewers approving the same proposal and both writing to the calendar.",
    ],
    check: [
      { q: "Is concurrency control on by default in regular mode?", a: "No. It is disabled until you set a production limit." },
      { q: "Why is queue age a better alarm than queue depth alone?", a: "Depth can look fine while one stuck job waits for ages. Age shows what users feel." },
      { q: "How do you stop two approvals clashing?", a: "Use a version check or lock so only one update succeeds and the other is told to reload." },
    ],
  },
  "n8n-reliable-executions/n8n-hosting-and-release": {
    summary:
      "You can use n8n Cloud, where n8n runs it for you, or self-host it and own updates, backups and security. Self-hosting for production usually means PostgreSQL, a proxy that handles TLS, queue mode with Redis and workers, and an encryption key you protect. Every release needs a backup and a rollback plan.",
    analogy:
      "Cloud is renting a flat where the landlord fixes the boiler. Self-hosting is owning the house: more control, and you carry the keys and the repairs.",
    visuals: [
      {
        type: "layers",
        title: "A self-hosted n8n setup",
        layers: [
          { label: "Reverse proxy", detail: "Terminates TLS and forwards to n8n" },
          { label: "n8n main", detail: "Editor, API and trigger handling" },
          { label: "Redis", detail: "Queue between main and workers" },
          { label: "n8n workers", detail: "Run the executions" },
          { label: "PostgreSQL", detail: "Workflows, credentials and execution data" },
        ],
      },
      {
        type: "compare",
        title: "Managed or self-hosted",
        columns: [
          { title: "n8n Cloud", points: ["n8n runs and updates it", "Paid plans", "Less control over the host", "Fast to start"] },
          { title: "Self-hosted", points: ["You run Docker, database and proxy", "Licence and edition rules apply", "Full control of data location", "You own backups and security"] },
        ],
      },
    ],
    keyPoints: [
      "Queue mode needs PostgreSQL and Redis. SQLite is not supported for it.",
      "Set EXECUTIONS_MODE=queue on the main instance and every worker, and give workers the same N8N_ENCRYPTION_KEY.",
      "Without the encryption key, saved credentials in a backup cannot be read. Store the key apart from the database backup.",
      "Behind a proxy, use HTTPS and set the public URL so webhook addresses are correct.",
      "Before an upgrade, back up the database and note the current image version so you can roll back.",
    ],
    terms: [
      { term: "Queue mode", meaning: "A setup where the main instance queues jobs in Redis and separate workers run them." },
      { term: "Encryption key", meaning: "The secret n8n uses to encrypt stored credentials." },
      { term: "Reverse proxy", meaning: "A server in front of n8n that handles HTTPS and routes requests." },
      { term: "Worker", meaning: "An n8n process that picks up and runs queued executions." },
      { term: "Rollback", meaning: "Returning to the previous version and data state after a bad release." },
    ],
    pitfalls: [
      "Losing the encryption key. A database backup alone cannot restore working credentials.",
      "Using the latest image tag in production, so a restart silently upgrades n8n. Pin a version.",
      "Rolling back the application but not the database, after a migration has already changed the schema.",
    ],
    check: [
      { q: "What must workers share with the main instance?", a: "The same encryption key, plus access to the same database and Redis." },
      { q: "Why pin an image version?", a: "So upgrades happen when you choose, and you know which version to return to." },
      { q: "Why keep the encryption key separate from backups?", a: "Anyone with both could read your credentials, and without it the backup's credentials are useless." },
    ],
  },
};

export default explainers;
