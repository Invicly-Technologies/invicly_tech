import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-messaging-integration/gcp-pubsub-reliability": {
    summary:
      "Pub/Sub carries messages from publishers to subscribers. A subscriber must acknowledge each message; if it does not in time, Pub/Sub sends it again. That gives at-least-once delivery, so handlers must cope with duplicates, and a dead-letter topic catches messages that keep failing.",
    analogy:
      "Pub/Sub is a postal sorting office that keeps redelivering a parcel until someone signs for it, and sends it to a lost-parcel shelf after too many tries.",
    visuals: [
      {
        type: "sequence",
        title: "One message from publish to acknowledgement",
        actors: ["Publisher", "Pub/Sub", "Subscriber"],
        messages: [
          { from: 0, to: 1, label: "Publish order-created" },
          { from: 1, to: 0, label: "Message ID returned" },
          { from: 1, to: 2, label: "Deliver message" },
          { from: 2, to: 1, label: "Acknowledge after work is done" },
          { from: 1, to: 2, label: "No ack in time: redeliver" },
        ],
      },
      {
        type: "flow",
        title: "Failure path with a dead-letter topic",
        steps: [
          { label: "Delivery fails", detail: "Handler errors or times out" },
          { label: "Retry with backoff", detail: "Subscription retry policy" },
          { label: "Attempts reach the limit", detail: "Default is 5" },
          { label: "Dead-letter topic", detail: "Message parked for inspection" },
          { label: "Fix and replay", detail: "Republish after the bug is fixed" },
        ],
      },
    ],
    keyPoints: [
      "Pull subscribers ask for messages; push subscriptions send them to an HTTPS endpoint, such as Cloud Run, using an authenticated request.",
      "The acknowledgement deadline defaults to 10 seconds and can be raised up to 600. Acknowledge only after the work succeeds.",
      "A dead-letter topic needs a maximum delivery attempts value and IAM permissions for the Pub/Sub service account.",
      "Delivery is at least once, so make the handler idempotent: processing the same message twice must give the same result.",
      "Ordering keys keep messages with the same key in order, but they limit parallelism. Use them only when order truly matters.",
    ],
    terms: [
      { term: "Topic", meaning: "A named channel that publishers send messages to." },
      { term: "Subscription", meaning: "A named view of a topic that one consumer group reads from." },
      { term: "Acknowledgement (ack)", meaning: "A signal that a message was handled and should not be redelivered." },
      { term: "Dead-letter topic", meaning: "A topic that receives messages that exceeded the delivery attempt limit." },
      { term: "Idempotent", meaning: "Safe to run more than once with the same outcome." },
      { term: "Ordering key", meaning: "A label that makes Pub/Sub deliver those messages in publish order." },
    ],
    example: {
      lang: "python",
      caption: "Idempotent handler: a unique message ID guards the side effect.",
      code: "def handle(message, db):\n    order_id = message.attributes[\"order_id\"]\n    inserted = db.execute(\n        \"INSERT INTO processed (message_id) VALUES (%s) \"\n        \"ON CONFLICT DO NOTHING\",\n        (message.message_id,),\n    ).rowcount\n    if inserted:\n        ship_order(order_id)\n    message.ack()  # ack only after the work succeeded",
    },
    pitfalls: [
      "Acknowledging first and processing later, which loses messages if the handler crashes.",
      "Adding a dead-letter topic but never watching it, so failures pile up unseen.",
      "Using ordering keys for every message and losing parallel throughput.",
    ],
    check: [
      { q: "Why can a subscriber see the same message twice?", a: "Delivery is at least once. If an ack is late or lost, Pub/Sub sends the message again." },
      { q: "What does the dead-letter topic hold?", a: "Messages that reached the maximum delivery attempts without being acknowledged." },
      { q: "How can you test without a Google Cloud project?", a: "Run the Pub/Sub emulator locally and set PUBSUB_EMULATOR_HOST so your client talks to it." },
    ],
  },

  "gcp-messaging-integration/gcp-tasks-eventarc-workflows": {
    summary:
      "Four services cover most scheduling and coordination on Google Cloud. Cloud Tasks queues retryable jobs for a known target, and Eventarc routes events to a handler. Workflows runs several steps in order, and Cloud Scheduler starts something at a set time.",
    analogy:
      "Cloud Tasks is a to-do tray, Eventarc is a doorbell that tells the right person, Workflows is a checklist with a manager, and Cloud Scheduler is an alarm clock.",
    visuals: [
      {
        type: "compare",
        title: "What each service is for",
        columns: [
          { title: "Cloud Tasks", points: ["You name the target", "Rate limits and retries per queue", "Delay a task to a later time"] },
          { title: "Eventarc", points: ["Reacts to events from Google services or Pub/Sub", "Delivers CloudEvents to Cloud Run", "Sender does not know receivers"] },
          { title: "Workflows", points: ["YAML steps with branches", "Retries, waits and callbacks", "Calls APIs and services in order"] },
          ],
      },
      {
        type: "tree",
        title: "Pick one by the question you are asking",
        root: "What do I need?",
        children: [
          { label: "Run this later, with retries", children: ["Cloud Tasks"] },
          { label: "React when something happens", children: ["Eventarc", "Pub/Sub for custom events"] },
          { label: "Do five steps in order", children: ["Workflows"] },
          { label: "Do it every morning", children: ["Cloud Scheduler"] },
        ],
      },
    ],
    keyPoints: [
      "Cloud Tasks suits work the caller wants done by one specific service, such as sending a receipt email, with control over rate and retries.",
      "Pub/Sub and Eventarc suit one event with many possible listeners. The publisher does not know who reacts.",
      "Workflows keeps state between steps, so it fits multi-step jobs where each step may fail or wait.",
      "Cloud Scheduler uses cron syntax and a time zone. It only starts something, so pair it with an HTTP target, a topic or a workflow.",
      "Every one of these is at least once. Handlers still need to be idempotent.",
    ],
    terms: [
      { term: "Queue", meaning: "A Cloud Tasks list with its own rate limits and retry settings." },
      { term: "Eventarc trigger", meaning: "A rule that sends matching events to a destination." },
      { term: "CloudEvents", meaning: "A common format for describing events." },
      { term: "Workflow", meaning: "A YAML definition of steps that Workflows runs as executions." },
      { term: "Cron expression", meaning: "A five-field schedule such as 0 6 * * * for 06:00 daily." },
    ],
    example: {
      lang: "yaml",
      caption: "A small workflow: charge, then ship, with a retry on the charge.",
      code: "main:\n  steps:\n    - charge:\n        try:\n          call: http.post\n          args:\n            url: https://payments.example.com/charge\n          result: paid\n        retry: ${http.default_retry}\n    - ship:\n        call: http.post\n        args:\n          url: https://shipping.example.com/ship\n    - done:\n        return: ${paid.body}",
    },
    pitfalls: [
      "Using Workflows for one simple call that a queue would handle.",
      "Using Cloud Scheduler as a work queue by firing it every minute to poll.",
      "Forgetting that retries repeat work, then charging a customer twice.",
    ],
    check: [
      { q: "Queue or topic: the sender knows exactly who must do the work?", a: "A Cloud Tasks queue, because you name the target and control rate and retries." },
      { q: "When does Workflows beat a chain of Pub/Sub messages?", a: "When steps need order, shared state, waits or error handling in one visible place." },
      { q: "What does Cloud Scheduler do on its own?", a: "It only triggers a target on a schedule. The target does the work." },
    ],
  },

  "gcp-messaging-integration/gcp-api-and-firebase": {
    summary:
      "API Gateway puts a managed front door on serverless backends. Apigee is a full API management product for larger programmes. Firebase is Google's toolkit for app developers, and its projects are Google Cloud projects. Google Workspace is separate: it is email and office software, not cloud infrastructure.",
    analogy:
      "API Gateway is a reception desk, Apigee is a whole customer service department, Firebase is a starter kit for building the shop front, and Workspace is the office suite your staff use.",
    visuals: [
      {
        type: "compare",
        title: "API Gateway or Apigee",
        columns: [
          { title: "API Gateway", points: ["For Cloud Run, Functions, App Engine backends", "Described by an OpenAPI spec", "API keys, JWT, service accounts", "Lightweight and simple"] },
          { title: "Apigee", points: ["API products, quotas and analytics", "Developer portal for outside teams", "Many policies and traffic rules", "Paid, built for larger needs"] },
        ],
      },
      {
        type: "layers",
        title: "Four areas that are easy to confuse",
        layers: [
          { label: "Google Workspace", detail: "Gmail, Drive, Meet; managed in the Admin console" },
          { label: "Firebase", detail: "App Auth, Firestore, Hosting, messaging" },
          { label: "API management", detail: "API Gateway or Apigee in front of backends" },
          { label: "Google Cloud", detail: "Projects, IAM, networking, compute, data" },
        ],
      },
    ],
    keyPoints: [
      "Choose API Gateway for a handful of APIs with simple auth. Choose Apigee when you need quotas per customer, analytics, a developer portal or complex policies.",
      "An API key identifies a caller project but is not strong security. A JWT from a trusted issuer proves who the caller is.",
      "Firebase fits mobile and web apps that want sign-in, a document database and hosting without running servers.",
      "A Firebase project is also a Google Cloud project, so IAM, billing and quotas still apply.",
      "Workspace users, groups and mail are managed in the Admin console. Cloud IAM can use Workspace identities, but the two are administered separately.",
    ],
    terms: [
      { term: "API Gateway", meaning: "A managed gateway that routes and secures calls to serverless backends." },
      { term: "Apigee", meaning: "Google's API management platform with analytics, policies and a portal." },
      { term: "OpenAPI spec", meaning: "A file that describes an API's paths and security rules." },
      { term: "JWT", meaning: "A signed token that carries claims about the caller." },
      { term: "Firebase", meaning: "A set of app development services built on Google Cloud." },
      { term: "Admin console", meaning: "Where Google Workspace administrators manage users and services." },
    ],
    pitfalls: [
      "Treating an API key as a password. Anyone who has it can use it.",
      "Buying Apigee for one internal API that a gateway or Cloud Run authentication would cover.",
      "Assuming a Workspace admin can manage Google Cloud resources, or the other way round.",
    ],
    check: [
      { q: "When would you move from API Gateway to Apigee?", a: "When you need per-customer quotas, analytics, a developer portal or rich policy control." },
      { q: "Is a Firebase project separate from Google Cloud?", a: "No. It is a Google Cloud project with Firebase services enabled." },
      { q: "Who manages Gmail accounts?", a: "A Workspace administrator in the Admin console, not through Cloud IAM roles alone." },
    ],
  },
};

export default explainers;
