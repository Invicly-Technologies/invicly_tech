import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-cloud-capstone/gcp-capstone-architecture": {
    plain: [
      "The capstone is a small order service. A customer sends an order to a web service. That service does not do all the work itself. It drops a note, called an event, into a message system. A second service picks up the note and saves it.",
      "Why split it like this? If the saving part is slow or broken, orders are not lost. The notes wait in line. This is the main idea of an event-driven app: the parts talk through messages, not through direct calls.",
      "This first topic is paper work. You decide who is allowed to do what, draw how a request flows, and plan for things going wrong. Planning first is cheaper than fixing later, and it gives you a checklist for the build.",
      "You also write numbers down. How much money may this cost? How much data can we lose? How long can we be down? These numbers are called budget, RPO and RTO, and they guide every design choice.",
      "Finally you list everything you will create, so you can delete it all at the end. In the cloud, forgotten resources keep costing money.",
    ],
    deepDive: [
      {
        heading: "Projects and service identities",
        body: "A Google Cloud project is the boundary for resources, billing and IAM. Use one project per environment, such as orders-dev and orders-prod, so a mistake in dev cannot touch production. Inside a project, every workload runs as a service account. The producer needs to publish to one topic. The consumer needs to write to one bucket or dataset. A deployer identity is used by Terraform. Give each only the role it needs, on the smallest resource that works. Avoid the basic Owner and Editor roles for workloads. Turn on audit logs for IAM changes so you can see who granted what.",
        bullets: [
          "One service account per service",
          "Predefined or custom roles, not basic roles",
          "Grant on the resource, not the whole project, where possible",
          "Label every resource with app and env",
        ],
      },
      {
        heading: "Retries, dead letters and replay",
        body: "Pub/Sub delivers each message at least once. If the consumer returns an error, or does not answer in time, Pub/Sub tries again with a delay you can set as a retry policy with minimum and maximum backoff. After a set number of attempts a dead-letter policy moves the message to another topic, so one bad message does not block the rest. To replay later, either keep acknowledged messages on the subscription and use seek, or republish from the dead-letter topic once the bug is fixed. Exactly-once delivery exists, but only for pull subscriptions in one region, so a push design still needs idempotent handling.",
        visual: {
          type: "flow",
          title: "Life of a failing message",
          steps: [
            { label: "Delivered", detail: "Push to the consumer." },
            { label: "Fails", detail: "Consumer returns 500." },
            { label: "Backoff", detail: "Pub/Sub waits, then retries." },
            { label: "Attempts used", detail: "Delivery attempts reach the limit." },
            { label: "Dead letter", detail: "Message moves to the DLQ topic." },
            { label: "Replay", detail: "Fix the bug, then republish." },
          ],
        },
      },
      {
        heading: "Budget, teardown and targets",
        body: "A Cloud Billing budget sends alerts at thresholds such as 50, 90 and 100 percent of an amount. It does not stop spending by itself. For a short exercise that is fine, because you also own the teardown list. For recovery, pick numbers you can test. An RPO of zero for stored orders is natural, because Pub/Sub keeps messages until they are acknowledged or retention ends. An RTO of fifteen minutes means you must be able to redeploy from Terraform in that time. Turn those into an SLO, such as 99.5 percent of orders stored within one minute over thirty days.",
        bullets: [
          "Budgets alert, they do not cap",
          "RPO and RTO must be testable, not hopeful",
          "An SLO needs a measurement and a window",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Layers of the order service",
        layers: [
          { label: "Clients", detail: "Browser, mobile app or test script." },
          { label: "Producer service", detail: "Cloud Run, authenticated, publishes events." },
          { label: "Messaging", detail: "Pub/Sub topic, push subscription, dead-letter topic." },
          { label: "Consumer service", detail: "Cloud Run, handles duplicates, writes data." },
          { label: "Storage and analysis", detail: "Cloud Storage or BigQuery." },
          { label: "Operations", detail: "Cloud Logging, Monitoring, billing budget." },
        ],
      },
    ],
    examples: [
      {
        title: "A project and identity map in plain text",
        explanation: "Write the map as a small table before any code. Each row says who, may do what, on which resource. If a row needs the word all, look for a narrower grant. This map becomes the Terraform IAM resources in the next topic.",
        code: {
          lang: "text",
          code: "project: orders-dev\nproducer-sa  -> roles/pubsub.publisher on topic order-events\nconsumer-sa  -> roles/storage.objectCreator on bucket orders-dev-events\npush-sa      -> roles/run.invoker on service consumer\ndeployer-sa  -> project deploy roles (used by Terraform only)\nusers        -> roles/run.invoker on service producer",
        },
      },
      {
        title: "Setting the targets for the order service",
        explanation: "Suppose orders are low volume and a short delay is fine. Choose an SLO of 99.5 percent of orders stored within 60 seconds over 30 days. That allows about 3.6 hours of bad time in 30 days if measured as time, or 1 in 200 orders if measured as events. Choose an RTO of 30 minutes, because a Terraform redeploy plus a replay fits in that time, and an RPO near zero, because unacknowledged messages stay in Pub/Sub. Write the numbers and how you will measure them.",
      },
    ],
    cheatSheet: [
      "One project per environment; one service account per service.",
      "Grant roles on the smallest resource that works.",
      "Pub/Sub is at-least-once; design consumers to be idempotent.",
      "Retry policy then dead-letter policy, then replay by seek or republish.",
      "Billing budgets send alerts; they do not stop spending.",
      "RPO is data you can lose; RTO is time you can be down.",
      "Write the teardown list before you create anything.",
    ],
    quiz: [
      {
        q: "Why use one service account per service?",
        options: ["A bug or leak in one service can only use that service's small set of permissions", "It makes deployments faster", "Cloud Run requires it", "It removes the need for IAM"],
        answer: 0,
        why: "Narrow identities limit the damage if one service is misused or has a bug.",
      },
      {
        q: "What does a dead-letter topic do?",
        options: ["Stores deleted projects", "Receives messages that failed delivery after the maximum attempts", "Compresses old messages", "Encrypts messages at rest"],
        answer: 1,
        why: "It keeps failing messages aside so they do not block others and can be inspected or replayed.",
      },
      {
        q: "A billing budget set to 100 dollars will:",
        options: ["Stop all resources at 100 dollars", "Refund anything above 100 dollars", "Send alerts when thresholds are reached", "Delete the project"],
        answer: 2,
        why: "Budgets notify. Stopping spend needs your own automation or manual action.",
      },
      {
        q: "An RTO of 30 minutes means:",
        options: ["You may lose 30 minutes of data", "Logs are kept for 30 minutes", "Messages expire after 30 minutes", "The service should be restored within 30 minutes of an outage"],
        answer: 3,
        why: "RTO is about time to recover. Data loss is the RPO.",
      },
      {
        q: "Why must the consumer handle duplicates?",
        options: ["Pub/Sub delivers at least once, so repeats can happen", "Cloud Run sends every request twice", "Terraform creates two subscriptions", "BigQuery rejects unique keys"],
        answer: 0,
        why: "At-least-once delivery means a message can be delivered again after a retry or a late acknowledgement.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List five resources for the order service and give each a label app=orders and env=dev.",
        hint: "Think topic, two services, a bucket or dataset, and a subscription.",
        solution: "Topic order-events\nSubscription order-events-push\nCloud Run service producer\nCloud Run service consumer\nBucket orders-dev-events\nEach carries labels: app=orders, env=dev",
      },
      {
        level: "medium",
        task: "Write the identity map for three service accounts with one role each.",
        hint: "Name the role and the resource it applies to.",
        solution: "producer-sa -> roles/pubsub.publisher on topic order-events\nconsumer-sa -> roles/storage.objectCreator on bucket orders-dev-events\npush-sa -> roles/run.invoker on service consumer\nNo account has Owner or Editor.",
      },
      {
        level: "hard",
        task: "Write a failure plan: retry settings, dead-letter limit, replay steps and one SLO.",
        hint: "Cover what happens at attempt 1, attempt 5 and after a fix.",
        solution: "Retry: exponential backoff, 10 s minimum, 600 s maximum.\nDead letter after 5 delivery attempts to order-events-dlq.\nAlert when the DLQ has any message.\nAfter the fix: republish DLQ messages to order-events.\nConsumer skips an order ID it already stored.\nSLO: 99.5 percent of orders stored within 60 s over 30 days.",
      },
    ],
    faq: [
      { q: "Do I need a real Google Cloud project for the design?", a: "No. The design is paper work. You need a project, and a billing account, only when you deploy in the next topic." },
      { q: "Why Pub/Sub instead of calling the consumer directly?", a: "Messages wait in line if the consumer is down or slow, so orders are not lost and the two services can scale separately." },
      { q: "Is exactly-once delivery available?", a: "Pub/Sub offers it for pull subscriptions under some conditions, not for push. Idempotent handling is the safer design." },
    ],
  },

  "gcp-cloud-capstone/gcp-capstone-delivery": {
    plain: [
      "Now you build it. You start on your own computer, because it is free and fast. The Pub/Sub emulator is a program that pretends to be Pub/Sub. You send a test order, and your consumer code receives it.",
      "Then you move to the real cloud. Instead of clicking in a web page, you write the setup in Terraform files. Terraform reads them and creates the services, the topic and the storage. If you run it again, it only changes what is different.",
      "Security matters here. The consumer is not open to the world. Only the Pub/Sub push subscription may call it, and it proves who it is with a signed token. Each service account gets one small role.",
      "At the end you send one order and look for it in Cloud Storage or BigQuery. If it is there, the whole chain works.",
    ],
    deepDive: [
      {
        heading: "Run the flow locally first",
        body: "Prerequisites: the gcloud CLI with the pubsub emulator component, and a container or language runtime for your code. Start the emulator with gcloud beta emulators pubsub start --project=local-dev, then in each terminal run the printed env-vars command so PUBSUB_EMULATOR_HOST points to localhost:8085. Client libraries notice that variable and talk to the emulator, so no credentials are needed. Create a topic and a subscription from a script, publish a sample order and print what the consumer receives. Evidence: your consumer logs the order ID once. Cleanup: stop the emulator with Ctrl+C. Its data lives in memory and disappears.",
        bullets: [
          "No IAM, no OIDC tokens, no quotas in the emulator",
          "A local push test needs a small HTTP server on localhost",
          "Do local unit tests for the duplicate check here",
        ],
      },
      {
        heading: "Terraform for services, topic and subscription",
        body: "Prerequisites: a project with billing, and these APIs enabled: Cloud Run, Pub/Sub, Artifact Registry, and Cloud Storage or BigQuery. You also need Terraform and an authenticated gcloud. Define two google_cloud_run_v2_service resources, one google_pubsub_topic, a dead-letter topic, and a google_pubsub_subscription with a push_config. Create separate google_service_account resources and grant each one role, with resources such as google_pubsub_topic_iam_member and google_cloud_run_v2_service_iam_member. Run terraform init, terraform plan, and terraform apply. Evidence: the plan lists the resources you expect and apply ends with outputs such as the producer URL. Rollback: terraform destroy removes what the state tracks.",
        visual: {
          type: "tree",
          title: "Terraform resources and who points to whom",
          root: "main.tf",
          children: [
            { label: "Identities", children: ["producer_sa", "consumer_sa", "push_sa"] },
            { label: "Messaging", children: ["orders topic", "orders_dlq topic", "orders_push subscription"] },
            { label: "Compute", children: ["producer service", "consumer service"] },
            { label: "Access", children: ["publisher on topic", "run.invoker for push_sa", "objectCreator on bucket"] },
            { label: "Data", children: ["bucket or BigQuery table"] },
          ],
        },
      },
      {
        heading: "Authentication on the push path",
        body: "When a push subscription has an oidc_token block, Pub/Sub signs each call with an identity token for the service account you name. Cloud Run checks that token against IAM, so the push service account needs roles/run.invoker on the consumer. Keep the consumer private by not granting allUsers. Pub/Sub wraps the event in an envelope: a JSON body with a message that holds base64 data, attributes and a messageId. Your handler decodes the data, checks the order ID and returns a 2xx status to acknowledge. Any other status, or a timeout, makes Pub/Sub retry. Real behaviour such as these tokens cannot be seen in the emulator.",
        bullets: [
          "Return 2xx only after the data is stored",
          "Use the order ID, not messageId, as the dedupe key",
          "Set the subscription ack deadline longer than your slowest handler",
        ],
      },
      {
        heading: "Persisting events",
        body: "Two simple choices. Cloud Storage: write one object per order named by order ID, such as orders/2026/12/o-1001.json, and a repeat write replaces the same object. BigQuery: insert a row into an events table with columns order_id, received_at and payload. For BigQuery, grant the consumer account roles/bigquery.dataEditor on the dataset and use the order ID as the key when you merge or deduplicate. Pub/Sub can also write directly into BigQuery with a BigQuery subscription, which is worth knowing as an alternative if you do not need custom code.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Push call with a signed token",
        actors: ["Pub/Sub", "IAM check", "Consumer service"],
        messages: [
          { from: 0, to: 0, label: "Sign OIDC token as push_sa" },
          { from: 0, to: 2, label: "POST envelope with Authorization header" },
          { from: 2, to: 1, label: "Is push_sa a run.invoker?" },
          { from: 1, to: 2, label: "Yes, allow" },
          { from: 2, to: 0, label: "200 after data is stored" },
        ],
      },
    ],
    examples: [
      {
        title: "Local publish to the emulator",
        explanation: "With the emulator running and PUBSUB_EMULATOR_HOST set, publish a sample order with a short script. The consumer should log the order ID once. Publishing the same ID twice tests your duplicate check before you spend any money.",
        code: {
          lang: "python",
          code: "import json\nfrom google.cloud import pubsub_v1\n\npub = pubsub_v1.PublisherClient()\ntopic = pub.topic_path(\"local-dev\", \"order-events\")\npub.create_topic(request={\"name\": topic})\n\norder = {\"order_id\": \"o-1001\", \"total\": 42.5}\nfuture = pub.publish(topic, json.dumps(order).encode(), order_id=\"o-1001\")\nprint(\"message id\", future.result())",
        },
      },
      {
        title: "Deploy and smoke test",
        explanation: "After terraform apply, call the producer with your own identity token. Because the service is private, anonymous calls fail with 403, which is the right result. Then check the bucket for the object. If the object is missing, read the consumer logs first.",
        code: {
          lang: "bash",
          code: "terraform apply\nURL=$(terraform output -raw producer_url)\ncurl -X POST \"$URL/orders\" \\\n  -H \"Authorization: Bearer $(gcloud auth print-identity-token)\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\"order_id\":\"o-1001\",\"total\":42.5}'\ngcloud storage ls gs://orders-dev-events/orders/",
        },
      },
    ],
    cheatSheet: [
      "gcloud beta emulators pubsub start runs the local emulator.",
      "PUBSUB_EMULATOR_HOST makes client libraries use the emulator.",
      "The emulator has no IAM or OIDC; test those in a real project.",
      "terraform init, plan, apply, destroy is the whole loop.",
      "Push subscription needs oidc_token and run.invoker for that account.",
      "Return 2xx to acknowledge; any other status triggers a retry.",
      "Key stored data by order ID so repeats overwrite.",
    ],
    quiz: [
      {
        q: "Which is true of the Pub/Sub emulator?",
        options: ["It enforces IAM", "It runs locally and does not check IAM or OIDC tokens", "It needs billing enabled", "It stores data permanently"],
        answer: 1,
        why: "The emulator is for logic testing; security and quotas are only real in the cloud.",
      },
      {
        q: "Which role lets the push service account call the consumer?",
        options: ["roles/pubsub.publisher", "roles/storage.admin", "roles/run.invoker", "roles/viewer"],
        answer: 2,
        why: "roles/run.invoker allows an identity to call a Cloud Run service.",
      },
      {
        q: "What should the handler return after a successful store?",
        options: ["A 302 redirect", "A 404", "Nothing, close the connection", "A 2xx status"],
        answer: 3,
        why: "A 2xx response acknowledges the message; other results make Pub/Sub retry.",
      },
      {
        q: "What does terraform plan do?",
        options: ["Shows what would change without changing it", "Creates resources immediately", "Deletes the state file", "Builds container images"],
        answer: 0,
        why: "Plan is a safe preview you review before apply.",
      },
      {
        q: "Why key stored objects by order ID?",
        options: ["It speeds up uploads", "A repeated event writes to the same object instead of making a second record", "Cloud Storage requires it", "It encrypts the data"],
        answer: 1,
        why: "A stable key makes duplicate writes harmless.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Start the emulator and confirm the environment variable points to it.",
        hint: "The start command prints the export line.",
        solution: "gcloud beta emulators pubsub start --project=local-dev\n# in a second terminal\n$(gcloud beta emulators pubsub env-init)\necho $PUBSUB_EMULATOR_HOST\n# expected: localhost:8085\n# cleanup: Ctrl+C stops the emulator",
      },
      {
        level: "medium",
        task: "Write the Terraform that gives push_sa permission to call the consumer.",
        hint: "Use google_cloud_run_v2_service_iam_member.",
        solution: "resource \"google_cloud_run_v2_service_iam_member\" \"push_invoker\" {\n  name     = google_cloud_run_v2_service.consumer.name\n  location = google_cloud_run_v2_service.consumer.location\n  role     = \"roles/run.invoker\"\n  member   = \"serviceAccount:${google_service_account.push_sa.email}\"\n}",
      },
      {
        level: "hard",
        task: "Design the duplicate check for a Cloud Storage consumer and say what could still go wrong.",
        hint: "Think about two copies arriving at the same moment.",
        solution: "Object name = orders/<order_id>.json.\nUpload with the if-generation-match 0 condition so a second create fails.\nTreat that failure as already stored and return 2xx.\nRisk: the first copy crashed before the upload and the object is missing.\nThen the retry creates it, which is correct.\nRisk: the order ID is not truly unique. Validate it upstream.",
      },
    ],
    faq: [
      { q: "Do I need Docker for the local route?", a: "You need some way to run your service, either a container runtime or a language runtime. Cloud Run itself needs a container image, so you will build one before deploying." },
      { q: "Is the capstone free?", a: "Not entirely. Cloud Run, Pub/Sub and small buckets are inexpensive at this volume and some have free tiers, but a billing account is required. Check current pricing and set a budget alert." },
      { q: "Should Terraform state be kept locally?", a: "For a solo exercise a local file is acceptable. For a team, use a remote backend such as a Cloud Storage bucket with versioning." },
    ],
  },

  "gcp-cloud-capstone/gcp-capstone-operations": {
    plain: [
      "A running service is not a finished service. In this last topic you prove it works, break it on purpose, fix it and clean up.",
      "First you check evidence. Read the logs and run a small query to count your orders. Then send the same order twice and show that only one record exists. That proves your duplicate handling.",
      "Next is a failure drill. Deploy a version of the consumer that fails. Watch Pub/Sub retry and then park the messages in the dead-letter topic. Switch traffic back to the last good version, then replay the parked messages.",
      "Last, review who can do what and what it cost, then delete everything. Check that nothing is left. Certifications such as Associate Cloud Engineer and Professional Cloud Architect are optional follow-ons. This project is good practice for the topics they cover.",
    ],
    deepDive: [
      {
        heading: "Verify with logs and a query",
        body: "Prerequisites: the deployed service from the last topic and permission to read logs and run queries. In Logs Explorer, filter on the consumer's resource type cloud_run_revision and the service name, and look for your order ID. For BigQuery persistence, a query such as SELECT order_id, COUNT(*) FROM orders.events GROUP BY order_id shows each ID and how many times it was stored. Evidence you expect: one log line per delivery, and a count of 1 for each order ID after the duplicate test. Save the query text and result as proof. There is nothing to roll back here, because the checks only read data.",
        bullets: [
          "Use structured logs with an order_id field",
          "Count rows by order ID to prove dedupe",
          "Record the time of each check",
        ],
      },
      {
        heading: "Drill a failure, then roll back and replay",
        body: "Deploy a consumer revision that returns 500 for one order ID. Publish three orders. You should see retries in the logs, and after the maximum attempts the bad message appears in the dead-letter subscription. The healthy orders are stored. Now move traffic back with gcloud run services update-traffic consumer --to-revisions=REVISION_NAME=100 --region=REGION. Then replay. The dead-letter topic needs a pull subscription so messages are retained, and you republish them to the main topic. If you want to replay from the main subscription, it must retain acknowledged messages, and then gcloud pubsub subscriptions seek with a time rewinds it. Evidence: the stored count rises and the DLQ is empty.",
        visual: {
          type: "sequence",
          title: "Drill timeline",
          actors: ["Operator", "Cloud Run", "Pub/Sub"],
          messages: [
            { from: 0, to: 1, label: "Deploy failing revision" },
            { from: 2, to: 1, label: "Deliver order, get 500" },
            { from: 2, to: 2, label: "Retry, then dead-letter" },
            { from: 0, to: 1, label: "Route traffic to good revision" },
            { from: 0, to: 2, label: "Republish dead-lettered messages" },
            { from: 2, to: 1, label: "Deliver again, get 200" },
          ],
        },
      },
      {
        heading: "IAM review, cost review and destroy",
        body: "Open IAM and list the roles for each service account. Compare with the identity map from the design. Remove anything extra, and look for any basic role. Then open billing reports and group by the labels you set, to see the cost per resource type. Expect very small numbers for a short test. Finally run terraform destroy and confirm. Cloud Storage buckets with objects may need force_destroy to be set, or the objects emptied first. Afterwards list the project's resources, for example with gcloud run services list and gcloud pubsub topics list, and consider deleting the project if it was made for this exercise.",
        bullets: [
          "Check Artifact Registry images, which Terraform may not own",
          "Check BigQuery datasets for leftover tables",
          "Delete the project only if it holds nothing else",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Evidence to collect for the capstone",
        columns: [
          { title: "Works", points: ["Order in storage", "Log line with order ID", "Verification query output"] },
          { title: "Survives", points: ["Duplicate sent twice, one record", "Failure drill with DLQ", "Rollback and replay result"] },
          { title: "Is safe and cheap", points: ["IAM roles per account", "Cost report by label", "Resource list after destroy"] },
        ],
      },
    ],
    examples: [
      {
        title: "Proving duplicate handling",
        explanation: "Publish the same order twice with the same order ID. Then count. If the count is 2, the dedupe is missing or keyed on the wrong field, such as messageId, which is different for each publish.",
        code: {
          lang: "bash",
          code: "for i in 1 2; do\n  gcloud pubsub topics publish order-events \\\n    --message='{\"order_id\":\"o-2001\",\"total\":10}'\ndone\nbq query --use_legacy_sql=false \\\n  'SELECT order_id, COUNT(*) c FROM orders.events GROUP BY order_id'",
        },
      },
      {
        title: "Rolling back a revision",
        explanation: "List revisions, pick the last good one, and send all traffic to it. The bad revision stays available, so you can read its logs. Check the service afterwards by sending a test order.",
        code: {
          lang: "bash",
          code: "gcloud run revisions list --service=consumer --region=us-central1\ngcloud run services update-traffic consumer \\\n  --region=us-central1 \\\n  --to-revisions=consumer-00005-abc=100",
        },
      },
    ],
    cheatSheet: [
      "Verify with a log line and a count by order ID.",
      "Rollback: gcloud run services update-traffic SERVICE --to-revisions=REV=100.",
      "Seek only works on subscriptions that retain acknowledged messages.",
      "Dead-letter topics need a subscription or the messages are not kept.",
      "Review IAM against your identity map; remove basic roles.",
      "Group billing reports by label to see cost per part.",
      "terraform destroy, then list resources to confirm.",
      "Certifications are optional: Associate Cloud Engineer, Professional Cloud Architect.",
    ],
    quiz: [
      {
        q: "What proves duplicate handling works?",
        options: ["Two log lines for one order", "A faster response time", "Two published messages with one stored record", "A larger bucket"],
        answer: 2,
        why: "The same event arriving twice and producing one record is the definition of idempotent handling.",
      },
      {
        q: "Which command moves all traffic to a chosen Cloud Run revision?",
        options: ["gcloud run deploy --delete", "gcloud run revisions stop", "gcloud pubsub seek", "gcloud run services update-traffic --to-revisions=REV=100"],
        answer: 3,
        why: "update-traffic assigns traffic percentages to revisions.",
      },
      {
        q: "A dead-letter topic has no subscription. What happens to the parked messages?",
        options: ["They are not retained, because a topic alone does not store messages for later pull", "They are kept forever", "They are sent to BigQuery", "They return to the main topic"],
        answer: 0,
        why: "Messages need a subscription to be retained, so create one on the dead-letter topic.",
      },
      {
        q: "Why check resources after terraform destroy?",
        options: ["Because destroy always fails", "To confirm nothing is left and still billing", "To rebuild the state file", "To upgrade Terraform"],
        answer: 1,
        why: "Some resources can fail to delete or sit outside Terraform, so a listing confirms the cleanup.",
      },
      {
        q: "Where do the Google Cloud certifications fit in this capstone?",
        options: ["They are required to finish", "They replace the teardown", "They are optional follow-ons that cover similar topics", "They are needed for Terraform"],
        answer: 2,
        why: "The capstone stands alone; certifications are an optional next step.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a query that shows how many times each order ID was stored.",
        hint: "Use GROUP BY.",
        solution: "SELECT order_id, COUNT(*) AS times_stored\nFROM orders.events\nGROUP BY order_id\nORDER BY times_stored DESC;\n-- expected: every row shows 1",
      },
      {
        level: "medium",
        task: "Write the commands to find the last good revision and roll back to it.",
        hint: "List revisions first.",
        solution: "gcloud run revisions list --service=consumer --region=us-central1\n# choose the last revision before the bad one\ngcloud run services update-traffic consumer \\\n  --region=us-central1 \\\n  --to-revisions=consumer-00005-abc=100\n# verify: send a test order and check storage",
      },
      {
        level: "hard",
        task: "Write a teardown checklist with a way to confirm each item is gone.",
        hint: "Include things Terraform may not own.",
        solution: "1. terraform destroy (empty buckets first or set force_destroy)\n2. gcloud run services list -> empty\n3. gcloud pubsub topics list and subscriptions list -> empty\n4. gcloud artifacts repositories list -> remove the test repo\n5. bq ls -> no orders dataset\n6. Billing report next day: spend drops to zero\n7. Optional: delete the project if it was only for this exercise",
      },
    ],
    faq: [
      { q: "How do I replay messages after fixing a bug?", a: "Republish the dead-lettered messages to the main topic, or seek a subscription that kept acknowledged messages back to a time. Your consumer must handle repeats safely." },
      { q: "Do I need a certification after this?", a: "No. Associate Cloud Engineer and Professional Cloud Architect are optional. Check the current exam guides on the Google Cloud certification site to see how this work maps to them." },
      { q: "How do I know what the exercise cost?", a: "Open Cloud Billing reports and group by the labels you set. For a short run the amount is usually very small." },
    ],
  },
};

export default extra;
