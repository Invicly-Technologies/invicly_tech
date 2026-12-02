import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-messaging-integration/gcp-pubsub-reliability": {
    plain: [
      "Pub/Sub lets one part of a system tell other parts that something happened, without waiting for them. A publisher sends a message to a topic. Each subscription attached to that topic gets its own copy, and a subscriber reads from it.",
      "A subscriber has to say it finished with a message. This is called an acknowledgement, or ack. If no ack arrives before the deadline, Pub/Sub assumes something went wrong and sends the message again. Because of this, a message can arrive more than once.",
      "That is why handlers should be idempotent. Idempotent means doing it twice gives the same result as doing it once. A simple way is to record each message ID and skip any you have already seen.",
      "Some messages never succeed, perhaps because the data is bad. A dead-letter topic collects them after a set number of tries, so they stop blocking the queue and you can look at them later.",
    ],
    deepDive: [
      {
        heading: "Pull and push delivery",
        body: "With pull, your subscriber asks Pub/Sub for messages and acks them. This suits workers that control their own pace, such as a batch job. With push, Pub/Sub sends each message as an HTTPS request to an endpoint, for example a Cloud Run service. A success response (2xx) counts as an ack.\n\nFor push, configure authentication so only Pub/Sub can call your endpoint: give the subscription a service account and make the service check the OIDC token. Never leave the endpoint open to the internet.",
        bullets: ["Pull: you control the pace", "Push: Pub/Sub calls your HTTPS endpoint", "Push needs an authenticated, allowed caller", "A 2xx response acks a push message"],
      },
      {
        heading: "Deadlines, retries and dead letters",
        body: "The ack deadline defaults to 10 seconds and can be set from 10 to 600 seconds. Pull clients can extend it while they work. If the deadline passes, the message is redelivered.\n\nThe retry policy controls the wait after a failure: retry immediately, or use exponential backoff between a minimum and maximum delay. A dead-letter policy names a topic and a maximum number of delivery attempts, from 5 to 100. The Pub/Sub service account needs permission to publish to the dead-letter topic and to acknowledge on the subscription. Create a subscription on the dead-letter topic so parked messages are kept.",
        visual: {
          type: "cycle",
          title: "The redelivery loop",
          steps: [
            { label: "Deliver message" },
            { label: "Handler works" },
            { label: "Ack or timeout" },
            { label: "Retry after backoff" },
          ],
        },
      },
      {
        heading: "Idempotency and ordering",
        body: "Pub/Sub delivers at least once by default. Some subscriptions can enable exactly-once delivery for pull, within limits described in the docs, but your handler should still be safe to repeat because the work outside Pub/Sub can fail midway.\n\nUse a natural idempotency key, such as the order ID plus the event type, and record it in the same database transaction as the side effect.\n\nOrdering keys make Pub/Sub deliver messages with the same key in publish order. This needs ordering enabled on the subscription and a regional endpoint for publishing. A failed message can hold up later ones for the same key, so use ordering only where order matters.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Pull or push for an order consumer",
        columns: [
          { title: "Pull worker", points: ["Controls its own pace", "Good for batches and long jobs", "Extends the ack deadline itself", "Needs a running process"] },
          { title: "Push to Cloud Run", points: ["No polling code", "Scales with traffic", "Must answer before the deadline", "Verify the Pub/Sub token"] },
        ],
      },
    ],
    examples: [
      {
        title: "Run Pub/Sub locally with the emulator",
        explanation: "Prerequisite: gcloud with the pubsub emulator component. No cloud project is billed. Evidence: the publish returns a message ID and the pull shows the message. The emulator does not copy every production behaviour, such as IAM and some delivery timing, so test those in a real project.",
        code: {
          lang: "bash",
          code: "gcloud beta emulators pubsub start --host-port=127.0.0.1:8085 &\n$(gcloud beta emulators pubsub env-init)\nexport PUBSUB_PROJECT_ID=demo-project\npython - <<'EOF'\nfrom google.cloud import pubsub_v1\np = pubsub_v1.PublisherClient()\nt = p.topic_path(\"demo-project\", \"orders\")\np.create_topic(name=t)\nprint(p.publish(t, b\"order-42\").result())\nEOF",
        },
      },
      {
        title: "Add a dead-letter topic",
        explanation: "Prerequisite: a topic orders and a subscription orders-sub in a test project. Create a dead-letter topic with its own subscription, then update the subscription. Evidence: after five failed attempts a message appears on the dead-letter subscription. Cleanup: delete the test topics and subscriptions.",
        code: {
          lang: "bash",
          code: "gcloud pubsub topics create orders-dead\ngcloud pubsub subscriptions create orders-dead-sub --topic=orders-dead\ngcloud pubsub subscriptions update orders-sub \\\n  --dead-letter-topic=orders-dead \\\n  --max-delivery-attempts=5\n# grant the Pub/Sub service account publish on orders-dead\n# and subscriber on orders-sub (see the dead-letter docs)",
        },
      },
    ],
    cheatSheet: [
      "Default delivery is at least once; expect duplicates.",
      "Ack deadline: default 10 seconds, range 10 to 600.",
      "Dead-letter max delivery attempts: 5 to 100, default 5.",
      "Ack only after the work has succeeded.",
      "Push endpoints must verify the Pub/Sub OIDC token.",
      "Ordering keys limit parallelism; use only when needed.",
      "Emulator: set PUBSUB_EMULATOR_HOST to use it.",
    ],
    quiz: [
      { q: "A handler crashes before acking. What happens?", options: ["The message is lost", "The publisher is told", "The topic is deleted", "The message is redelivered"], answer: 3, why: "Without an ack by the deadline, Pub/Sub redelivers the message." },
      { q: "What makes a handler idempotent?", options: ["It is safe to run repeatedly with the same effect", "It runs faster", "It uses push delivery", "It acks twice"], answer: 0, why: "Repeating the same message must not change the result again." },
      { q: "Which gives you a place to inspect poison messages?", options: ["Ordering keys", "A larger deadline", "A dead-letter topic with a subscription", "A second publisher"], answer: 2, why: "Failed messages are republished there after the attempt limit." },
      { q: "When should you acknowledge a message?", options: ["On receipt", "Before the deadline starts", "After the work succeeded", "Only after a restart"], answer: 2, why: "Acking early risks losing work if the handler fails." },
    ],
    practice: [
      { level: "easy", task: "With the emulator running, create a topic and a pull subscription, publish one message, and pull it.", hint: "Use the Python client with PUBSUB_EMULATOR_HOST set.", solution: "sub = pubsub_v1.SubscriberClient()\nsp = sub.subscription_path(\"demo-project\", \"orders-sub\")\nsub.create_subscription(name=sp, topic=t)\npublisher.publish(t, b\"hello\").result()\nresp = sub.pull(subscription=sp, max_messages=1)\nprint(resp.received_messages[0].message.data)\nsub.acknowledge(subscription=sp, ack_ids=[resp.received_messages[0].ack_id])" },
      { level: "medium", task: "Make a handler idempotent using a processed table keyed by message ID.", hint: "Insert the ID first and only act if the insert was new.", solution: "create table processed(message_id text primary key);\n\ninsert into processed values ($1) on conflict do nothing;\n-- if 0 rows inserted: skip, then ack\n-- if 1 row inserted: do the work in the same transaction, then ack" },
      { level: "hard", task: "Design retry and dead-letter settings for a payment-confirmation consumer that calls a slow external API.", hint: "Think about deadline length, backoff and what you do with parked messages.", solution: "Ack deadline: 60 seconds, longer than the API timeout.\nRetry: exponential backoff, min 10s, max 600s.\nMax delivery attempts: 10.\nDead-letter topic with its own subscription and an alert on its backlog.\nHandler: idempotent by payment ID.\nRunbook: inspect parked messages, fix cause, republish to the main topic." },
    ],
    faq: [
      { q: "Why do I get the same message twice?", a: "Pub/Sub guarantees at-least-once delivery. A slow or lost ack causes a redelivery, so write handlers that can repeat safely." },
      { q: "Is exactly-once delivery available?", a: "It is an option for some pull subscriptions with limits. Even then, design for repeats in the work your handler does elsewhere." },
      { q: "Can I try Pub/Sub for free?", a: "Use the local emulator. For a real project, check current pricing and free allowances, and delete test resources afterwards." },
    ],
  },

  "gcp-messaging-integration/gcp-tasks-eventarc-workflows": {
    plain: [
      "Once a system grows, you need ways to run work later, react to events and do steps in order. Google Cloud has four small services for this, and the skill is picking the right one.",
      "Cloud Tasks is a queue of jobs. Your code adds a task that says call this URL with this data. Cloud Tasks sends it, retries it if it fails and respects a rate limit so a backend is not overwhelmed. You know exactly who will do the work.",
      "Eventarc is for events. Something happens, such as a file arriving in a bucket, and Eventarc delivers an event to your handler, usually on Cloud Run. The source does not need to know who is listening.",
      "Workflows runs a list of steps you write in YAML: call this API, wait, branch, retry, call the next one. Cloud Scheduler is the alarm clock that starts a job on a cron schedule, for example every morning at 06:00.",
    ],
    deepDive: [
      {
        heading: "Cloud Tasks: queues, rates and retries",
        body: "A queue holds tasks and has settings for the maximum dispatch rate, the maximum concurrent dispatches and retries. Retry settings include maximum attempts and minimum and maximum backoff. Tasks can be scheduled for a later time, and a task name can help avoid creating the same task twice.\n\nThe target is an HTTP endpoint, such as Cloud Run. Use an OIDC token so the target can verify the caller. A response in the 2xx range means the task is done; anything else counts as a failure and triggers a retry.",
        bullets: ["You choose the target", "Rate and concurrency limits protect the backend", "Retries use backoff", "Task names can deduplicate"],
      },
      {
        heading: "Eventarc and Pub/Sub for fan-out",
        body: "Eventarc connects event sources to destinations. Sources include many Google Cloud services and Pub/Sub topics. Events arrive in the CloudEvents format. A trigger filters events, for example only object creation in one bucket, and sends them to a Cloud Run service or another supported destination.\n\nFor your own application events, publish to a Pub/Sub topic and give each interested team a subscription. That is fan-out: one event, many independent receivers, none known to the sender.",
        visual: {
          type: "tree",
          title: "Fan-out from one event",
          root: "order-created event",
          children: [
            { label: "Billing service", children: ["creates invoice"] },
            { label: "Warehouse service", children: ["reserves stock"] },
            { label: "Analytics", children: ["loads a row into BigQuery"] },
          ],
        },
      },
      {
        heading: "Workflows and Cloud Scheduler",
        body: "A workflow is written in YAML or JSON. Steps can call HTTP endpoints and Google APIs, assign variables, branch on conditions, loop, wait, and retry or catch errors. Workflows keeps the state between steps, and an execution can run for a long time, so it can wait on a callback.\n\nCloud Scheduler uses cron syntax and a time zone. Its target can be an HTTP endpoint, a Pub/Sub topic or a workflow. Scheduler is at least once too, so make the target idempotent. Start a workflow from Scheduler for nightly multi-step jobs.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Nightly report from Scheduler to result",
        steps: [
          { label: "Cloud Scheduler", detail: "0 2 * * *" },
          { label: "Workflows execution", detail: "Starts the job" },
          { label: "Cloud Run job", detail: "Builds the report" },
          { label: "Cloud Storage", detail: "Report saved" },
          { label: "Pub/Sub message", detail: "Tells others it is ready" },
        ],
      },
    ],
    examples: [
      {
        title: "Create a queue and a scheduled call",
        explanation: "Prerequisite: a test project and a Cloud Run service at a placeholder URL. Create a queue limited to 5 calls a second and a Scheduler job that runs daily. Evidence: the job shows a last attempt time. Cleanup: delete the queue and job.",
        code: {
          lang: "bash",
          code: "gcloud tasks queues create receipts --max-dispatches-per-second=5\ngcloud scheduler jobs create http nightly-report \\\n  --location=europe-west2 \\\n  --schedule=\"0 2 * * *\" --time-zone=\"Europe/London\" \\\n  --uri=https://report-xyz.a.run.app/run \\\n  --oidc-service-account-email=sched@<project-id>.iam.gserviceaccount.com\ngcloud scheduler jobs run nightly-report --location=europe-west2",
        },
      },
      {
        title: "Choose by scenario",
        explanation: "Three requests arrive. Send a receipt email with at most 10 per second: Cloud Tasks. Tell billing, warehouse and analytics that an order was placed: a Pub/Sub topic with three subscriptions, or Eventarc for a Google source. Run charge, ship, notify in order with retries and a wait for a courier callback: Workflows. Run a clean-up every Sunday: Cloud Scheduler calling a Cloud Run job.",
      },
    ],
    cheatSheet: [
      "Cloud Tasks: known target, rate limits, retries, delayed tasks.",
      "Pub/Sub or Eventarc: one event, many receivers.",
      "Workflows: ordered steps, state, waits, error handling.",
      "Cloud Scheduler: cron plus time zone, starts a target only.",
      "Every service here is at least once; make handlers idempotent.",
      "Use OIDC tokens so targets can verify the caller.",
    ],
    quiz: [
      { q: "You must send emails at no more than 10 per second with retries. Best fit?", options: ["Cloud Scheduler", "Eventarc", "Cloud Tasks", "API Gateway"], answer: 2, why: "Queues in Cloud Tasks have rate limits and retry settings per target." },
      { q: "What does Cloud Scheduler do by itself?", options: ["Runs multi-step logic", "Filters events", "Stores messages", "Starts a target on a schedule"], answer: 3, why: "It only triggers HTTP, Pub/Sub or workflow targets on a cron schedule." },
      { q: "Three teams must react to one order event independently. Best fit?", options: ["Pub/Sub with a subscription each", "One Cloud Tasks queue", "A single workflow", "A cron job"], answer: 0, why: "Fan-out is the job of a topic with separate subscriptions." },
      { q: "A job has five dependent steps and waits for a callback. Best fit?", options: ["Cloud Tasks", "Eventarc", "Workflows", "Pub/Sub push"], answer: 2, why: "Workflows keeps state across steps and supports callbacks." },
    ],
    practice: [
      { level: "easy", task: "Write a cron expression for 07:30 on weekdays.", hint: "Fields: minute hour day-of-month month day-of-week.", solution: "30 7 * * 1-5" },
      { level: "medium", task: "Write a two-step workflow that calls one endpoint, then another, using the first result.", hint: "Use result: to name the output and refer to it with ${}.", solution: "main:\n  steps:\n    - first:\n        call: http.get\n        args:\n          url: https://api.example.com/order/42\n        result: order\n    - second:\n        call: http.post\n        args:\n          url: https://api.example.com/ship\n          body: ${order.body}" },
      { level: "hard", task: "Design who owns retries for a nightly import that calls a flaky partner API.", hint: "Decide whether the retry sits in Scheduler, Workflows or the job, and keep the job idempotent.", solution: "Scheduler: starts the workflow once; retry only if the start fails.\nWorkflows: retry the partner call with backoff, 4 attempts, then alert.\nJob: keyed by import date so a repeat run does not duplicate rows.\nDead end: a failure notification to the on-call channel.\nOne layer owns each retry, to avoid multiplying attempts." },
    ],
    faq: [
      { q: "Cloud Tasks or Pub/Sub?", a: "Use Cloud Tasks when the caller names the target and wants rate and retry control. Use Pub/Sub when many receivers may want the event and the sender should not know them." },
      { q: "Do I need Workflows for two steps?", a: "Often not. A single service can call two APIs. Use Workflows when state, waits or error handling make a chain hard to follow." },
      { q: "Will a scheduled job ever run twice?", a: "It can. Delivery is at least once, so design the target to be safe to repeat." },
    ],
  },

  "gcp-messaging-integration/gcp-api-and-firebase": {
    plain: [
      "An API gateway is a front door for your backend. Callers talk to the gateway, which checks who they are, applies rules and passes the request on. That keeps security and limits out of each service.",
      "Google Cloud has two main options. API Gateway is a managed gateway for serverless backends such as Cloud Run. It is described with an OpenAPI file. Apigee is a full API management product with analytics, quotas per customer and a portal where outside developers sign up.",
      "Securing an API usually means one of two things. An API key identifies the calling project, which helps with quotas but is not strong proof. A JWT, a signed token from a trusted issuer, proves who the caller is.",
      "Firebase and Google Workspace are often mixed up with all this. Firebase is a toolkit for building apps, with sign-in, a database and hosting. Workspace is Gmail, Drive and Meet. They are different products from Google Cloud infrastructure, managed in different places.",
    ],
    deepDive: [
      {
        heading: "Comparing API Gateway and Apigee",
        body: "API Gateway fits when you have a few APIs on serverless backends and need keys or tokens, a stable public URL and simple configuration. You write an OpenAPI spec, create a config and deploy a gateway.\n\nApigee fits when the API is a product: many consumers, different plans, rate limits per app, analytics, a developer portal and detailed policies such as transformation or threat protection. It is a paid platform with an evaluation option, so check current terms.\n\nSometimes neither is needed. Cloud Run can require authentication itself, which is enough for a private service called by your own services.",
        bullets: ["API Gateway: light, OpenAPI, serverless backends", "Apigee: full lifecycle and analytics", "Cloud Run auth may be enough internally", "Check current limits and pricing before choosing"],
      },
      {
        heading: "Securing an API: keys, JWTs and service accounts",
        body: "An API key is a string. It is useful to identify and limit a calling project, and it is easy to leak, so never treat it as a password.\n\nA JWT carries claims and a signature. The gateway checks the issuer, audience and expiry against a trusted source, for example Firebase Authentication or another identity provider. For calls between services, a Google-signed identity token from a service account works well.\n\nPick the weakest method that meets the need and keep tokens short-lived.",
        visual: {
          type: "sequence",
          title: "A JWT-protected API call",
          actors: ["Client app", "Identity provider", "API gateway", "Cloud Run backend"],
          messages: [
            { from: 0, to: 1, label: "Sign in" },
            { from: 1, to: 0, label: "Signed JWT" },
            { from: 0, to: 2, label: "Request with bearer token" },
            { from: 2, to: 2, label: "Check issuer, audience, expiry" },
            { from: 2, to: 3, label: "Forward the request" },
          ],
        },
      },
      {
        heading: "Firebase and Workspace in the picture",
        body: "Firebase offers services for app teams: Authentication, Firestore, Cloud Messaging, Hosting, Crashlytics and App Check. Each Firebase project is a Google Cloud project, so you can open it in the Cloud console, use IAM and see billing.\n\nGoogle Workspace is a separate software service for email, files and meetings. Users and groups are managed in the Admin console. Google Cloud can sign people in with Workspace or Cloud Identity accounts, which links identity, but a Workspace admin role does not grant access to cloud resources, and cloud roles do not manage mailboxes.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Who administers what",
        root: "Google accounts in an organisation",
        children: [
          { label: "Workspace Admin console", children: ["Users and groups", "Gmail and Drive settings"] },
          { label: "Google Cloud console and IAM", children: ["Projects", "Roles on resources", "Billing"] },
          { label: "Firebase console", children: ["App sign-in", "Hosting", "Messaging"] },
        ],
      },
    ],
    examples: [
      {
        title: "Describe an API for a gateway",
        explanation: "A minimal OpenAPI 2.0 file for a Cloud Run backend. API Gateway uses this style of spec with a Google extension for the backend address. Prerequisites: a deployed Cloud Run service at a placeholder URL. Evidence: a deployed gateway returns the backend response. Cleanup: delete the gateway, config and API, which can bill while they exist.",
        code: {
          lang: "yaml",
          code: "swagger: \"2.0\"\ninfo:\n  title: orders-api\n  version: 1.0.0\nschemes: [https]\nproduces: [application/json]\npaths:\n  /orders:\n    get:\n      operationId: listOrders\n      x-google-backend:\n        address: https://orders-xyz.a.run.app\n      responses:\n        \"200\":\n          description: ok",
        },
      },
      {
        title: "Pick the right tool",
        explanation: "A startup builds a mobile app: use Firebase Authentication and Firestore for sign-in and data, and Cloud Run for custom logic. A retailer publishes order APIs to hundreds of partners with usage plans and reports: Apigee. An internal admin API used by two services: Cloud Run authentication, no gateway. A staff member needs a new mailbox: a Workspace admin task, not a cloud task.",
      },
    ],
    cheatSheet: [
      "API Gateway: OpenAPI spec in front of Cloud Run, Functions or App Engine.",
      "Apigee: API products, quotas, analytics, developer portal.",
      "API key: identifies a project. JWT: proves a caller.",
      "Cloud Run can require authentication without any gateway.",
      "A Firebase project is a Google Cloud project.",
      "Workspace is administered in the Admin console, not Cloud IAM.",
    ],
    quiz: [
      { q: "You need per-customer quotas, analytics and a developer portal. Choose:", options: ["API Gateway", "Apigee", "Cloud Tasks", "Firestore"], answer: 1, why: "Apigee is the full API management platform with these features." },
      { q: "What does an API key reliably give you?", options: ["Strong user authentication", "Identification of the calling project", "Encryption of the payload", "Role-based access"], answer: 1, why: "Keys identify a project and help with quotas, but they are easily copied." },
      { q: "Where do you manage Gmail users?", options: ["Cloud IAM", "Firebase console", "Workspace Admin console", "API Gateway config"], answer: 2, why: "Workspace users and services are administered separately from cloud resources." },
      { q: "A Firebase project relates to Google Cloud how?", options: ["It is unrelated", "It is a Google Cloud project", "It replaces IAM", "It only works with Workspace"], answer: 1, why: "Firebase services run in a Google Cloud project." },
    ],
    practice: [
      { level: "easy", task: "List three differences between API Gateway and Apigee.", hint: "Think about scope, features and cost.", solution: "1. Scope: gateway for serverless backends vs full API management.\n2. Features: simple auth vs analytics, quotas, portal.\n3. Cost and effort: light vs paid platform with more set-up." },
      { level: "medium", task: "Decide how to authenticate a mobile app calling your API through a gateway.", hint: "Use a token from an identity provider the gateway trusts.", solution: "User signs in with Firebase Authentication.\nApp sends the ID token as a bearer token.\nGateway validates issuer, audience and expiry.\nBackend receives the request and reads the user ID from the verified claims." },
      { level: "hard", task: "Write a short decision note for exposing a partner API: gateway or Apigee, with reasons and a review date.", hint: "State the measurable needs first.", solution: "Needs: 200 partners, per-partner quotas, usage reports, a portal.\nAPI Gateway: no portal or per-partner plans, so gaps.\nApigee: covers all needs, higher cost and set-up time.\nDecision: Apigee. Verify current pricing and trial terms first.\nReview in six months against real partner count and traffic." },
    ],
    faq: [
      { q: "Do I need a gateway for every API?", a: "No. For a private service called by your own services, Cloud Run authentication is often enough." },
      { q: "Is Firebase a different cloud?", a: "No. It is a set of app services built on Google Cloud, and each project is also a Google Cloud project." },
      { q: "Can a Workspace admin manage my Cloud Run services?", a: "Not by that role alone. Cloud access is granted with IAM roles on projects or resources." },
    ],
  },
};

export default extra;
