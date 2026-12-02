import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-cloud-capstone/gcp-capstone-architecture": {
    summary:
      "Before you build, you design. For the order service you decide which projects exist, which service account does what, how a request becomes an event, and what happens when something fails. You also write down the budget, the teardown list and the recovery targets.",
    analogy:
      "It is the floor plan and fire plan for a building: you draw the rooms, the doors and the exits before anyone lays a brick.",
    visuals: [
      {
        type: "sequence",
        title: "Request and event flow for one order",
        actors: ["Client", "Producer (Cloud Run)", "Pub/Sub", "Consumer (Cloud Run)"],
        messages: [
          { from: 0, to: 1, label: "POST /orders with an ID token" },
          { from: 1, to: 2, label: "Publish order-created event" },
          { from: 1, to: 0, label: "202 Accepted with an order ID" },
          { from: 2, to: 3, label: "Push subscription delivers the event" },
          { from: 3, to: 3, label: "Store event, skip if the ID was seen" },
          { from: 3, to: 2, label: "Return 2xx to acknowledge" },
        ],
      },
      {
        type: "tree",
        title: "Project and identity map",
        root: "Project: orders-dev (one per environment)",
        children: [
          { label: "Service accounts", children: ["producer-sa: publish to one topic", "consumer-sa: write to storage", "deployer-sa: used by Terraform"] },
          { label: "Messaging", children: ["Topic: order-events", "Push subscription to consumer", "Dead-letter topic: order-events-dlq"] },
          { label: "Storage", children: ["Cloud Storage bucket or BigQuery dataset"] },
          { label: "Guardrails", children: ["Billing budget with alerts", "Labels on every resource"] },
        ],
      },
    ],
    keyPoints: [
      "Give each environment its own project, and give each service its own service account with one narrow role.",
      "Pub/Sub delivers at least once, so the consumer must cope with duplicates and the design must say how.",
      "Plan failure first: retry with backoff, then a dead-letter topic, then replay once the bug is fixed.",
      "Set recovery targets in numbers: RPO is how much data you can lose, RTO is how long you can be down.",
      "Write the teardown inventory now, so nothing is left running and billing when the exercise ends.",
    ],
    terms: [
      { term: "Service account", meaning: "A non-human identity that a service uses to call Google Cloud APIs." },
      { term: "Dead-letter topic", meaning: "A topic where Pub/Sub parks messages that failed delivery too many times." },
      { term: "RPO", meaning: "Recovery point objective: the most data, measured in time, you accept losing." },
      { term: "RTO", meaning: "Recovery time objective: the longest you accept the service being down." },
      { term: "SLO", meaning: "A target for service quality, such as 99.5 percent of orders processed within one minute." },
      { term: "Idempotent", meaning: "Handling the same message twice has the same result as handling it once." },
    ],
    pitfalls: [
      "Using one broad service account for everything, so a bug in one service can touch all resources.",
      "Assuming a budget stops spending. A budget only sends alerts unless you build automation on top of it.",
      "Drawing the happy path only, with no retry, dead-letter or replay plan.",
    ],
    check: [
      { q: "Why does the consumer need duplicate handling?", a: "Pub/Sub guarantees at-least-once delivery, so the same event can arrive more than once. A stored event ID lets the consumer skip repeats." },
      { q: "What is the difference between RPO and RTO?", a: "RPO is how much data loss is acceptable, measured in time. RTO is how long the service may stay down before it is back." },
      { q: "Why list every resource for teardown up front?", a: "Forgotten topics, buckets or services can keep costing money. A written inventory makes cleanup and verification simple." },
    ],
  },

  "gcp-cloud-capstone/gcp-capstone-delivery": {
    summary:
      "You build the design. First you run the producer and consumer locally against the Pub/Sub emulator. Then you describe both Cloud Run services, the topic, a push subscription and the storage in Terraform, and deploy them.",
    analogy:
      "The local run is a rehearsal on a small stage. Terraform is the written script that lets the real theatre be set up the same way every time.",
    visuals: [
      {
        type: "flow",
        title: "From laptop to Cloud Run",
        steps: [
          { label: "Emulator", detail: "Start the Pub/Sub emulator and set PUBSUB_EMULATOR_HOST." },
          { label: "Local test", detail: "Publish a sample order and watch the consumer handle it." },
          { label: "Container image", detail: "Build and push both images to Artifact Registry." },
          { label: "terraform plan", detail: "Read what will be created before you apply." },
          { label: "terraform apply", detail: "Create services, topic, subscription and storage." },
          { label: "Smoke test", detail: "Send one authenticated order and find it in storage." },
        ],
      },
      {
        type: "compare",
        title: "Emulator versus real Google Cloud",
        columns: [
          { title: "Pub/Sub emulator", points: ["Runs on your machine, no billing", "No real IAM checks", "No OIDC token on push calls", "Good for message logic and duplicates"] },
          { title: "Real Pub/Sub", points: ["Full IAM and audit logs", "Push subscription signs calls with an OIDC token", "Real retry, dead-letter and retention", "Small cost for usage"] },
        ],
      },
    ],
    keyPoints: [
      "The emulator proves your message logic. It does not prove IAM, push authentication or quotas, so test those in the cloud.",
      "The consumer service allows only the push subscription's service account to invoke it (roles/run.invoker). Do not make it public.",
      "Each service account gets one role on one resource, for example roles/pubsub.publisher on the topic only.",
      "A push subscription needs an OIDC token setting and the consumer's URL as the push endpoint.",
      "Writing each event with its ID as the key (object name or BigQuery insert ID) makes duplicate writes harmless.",
    ],
    terms: [
      { term: "Pub/Sub emulator", meaning: "A local tool from the gcloud CLI that imitates Pub/Sub for development." },
      { term: "Push subscription", meaning: "Pub/Sub calls your HTTPS endpoint with each message instead of waiting for a pull." },
      { term: "OIDC token", meaning: "A signed identity token that tells Cloud Run which service account is calling." },
      { term: "roles/run.invoker", meaning: "The IAM role that lets an identity call a Cloud Run service." },
      { term: "Terraform state", meaning: "The file Terraform uses to remember what it created; keep it in a remote bucket for teams." },
    ],
    example: {
      lang: "hcl",
      caption: "Push subscription with authentication and a dead-letter topic (trimmed).",
      code: "resource \"google_pubsub_subscription\" \"orders_push\" {\n  name  = \"order-events-push\"\n  topic = google_pubsub_topic.orders.id\n\n  push_config {\n    push_endpoint = google_cloud_run_v2_service.consumer.uri\n    oidc_token {\n      service_account_email = google_service_account.push_sa.email\n    }\n  }\n  dead_letter_policy {\n    dead_letter_topic     = google_pubsub_topic.orders_dlq.id\n    max_delivery_attempts = 5\n  }\n}",
    },
    pitfalls: [
      "Testing only with the emulator and discovering an authentication failure after the first real deploy.",
      "Granting roles/editor to a service account to make an error disappear.",
      "Leaving the consumer open to all callers so the push works without setting up the token.",
    ],
    check: [
      { q: "Which identity needs roles/run.invoker on the consumer?", a: "The service account named in the push subscription's OIDC token setting." },
      { q: "What can the emulator not tell you?", a: "Whether IAM, push authentication, quotas and real retry behaviour work. Those need a real project." },
      { q: "Why run terraform plan before apply?", a: "It shows exactly what will be created, changed or destroyed, so you can catch mistakes before they cost anything." },
    ],
  },

  "gcp-cloud-capstone/gcp-capstone-operations": {
    summary:
      "A service is done only when you can show it works, survive a failure and remove it cleanly. You verify with logs and a query, prove that duplicates are harmless, drill a failure, roll back a bad revision, review IAM and cost, and then destroy everything.",
    analogy:
      "It is the handover check on a new building: test the alarm, walk the exits, read the meter, then hand back the keys.",
    visuals: [
      {
        type: "cycle",
        title: "Failure drill loop",
        steps: [
          { label: "Break it", detail: "Deploy a consumer revision that returns 500 for some orders." },
          { label: "Watch", detail: "See retries in logs and messages arriving in the dead-letter topic." },
          { label: "Fix", detail: "Roll back traffic to the last good revision." },
          { label: "Replay", detail: "Move dead-lettered messages back or seek the subscription." },
          { label: "Verify", detail: "Query storage and confirm each order ID appears exactly once." },
        ],
      },
      {
        type: "flow",
        title: "Close-out order",
        steps: [
          { label: "Evidence", detail: "Save logs, query output and SLO numbers." },
          { label: "IAM review", detail: "List roles per service account and remove extras." },
          { label: "Cost review", detail: "Check the billing report by label." },
          { label: "Destroy", detail: "Run terraform destroy." },
          { label: "Confirm", detail: "List resources and check nothing is left." },
        ],
      },
    ],
    keyPoints: [
      "Verification needs evidence: a log line, a query result and a count, not a feeling that it worked.",
      "Send the same event twice on purpose and show that only one record exists.",
      "Roll back with gcloud run services update-traffic, sending 100 percent of traffic to a known good revision.",
      "To replay, use subscription seek on a retained subscription, or republish dead-lettered messages once the bug is fixed.",
      "Destroy with terraform destroy, then list the project's resources to confirm nothing remains.",
    ],
    terms: [
      { term: "Revision", meaning: "An immutable version of a Cloud Run service; traffic can be split or moved between revisions." },
      { term: "Seek", meaning: "Moving a subscription back to a point in time so retained messages can be delivered again." },
      { term: "Error budget", meaning: "The amount of failure your SLO allows in a period." },
      { term: "Least privilege", meaning: "Giving an identity only the permissions its job needs." },
      { term: "Teardown", meaning: "Removing every resource created for the exercise." },
    ],
    pitfalls: [
      "Declaring success after one message works, without a duplicate test or a failure drill.",
      "Trying to seek or replay when the subscription never kept acknowledged messages.",
      "Running destroy and not checking afterwards, leaving a bucket or dataset that still holds data.",
    ],
    check: [
      { q: "How do you roll back a bad Cloud Run release?", a: "Send all traffic to the previous good revision with gcloud run services update-traffic. The bad revision stays for inspection." },
      { q: "What proves the duplicate handling works?", a: "Publish the same event ID twice, then query storage and show only one record." },
      { q: "Why check resources after terraform destroy?", a: "Some resources may fail to delete or live outside Terraform. A listing confirms nothing is still billing." },
    ],
  },
};

export default explainers;
