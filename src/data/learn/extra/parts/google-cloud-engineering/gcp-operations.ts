import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-operations/gcp-observability-slo": {
    plain: [
      "When something breaks at night, you need answers fast. Observability is the habit of recording enough about your running service that you can find the cause without guessing. Google Cloud gives you three tools for this: Cloud Logging for events, Cloud Monitoring for numbers over time, and Cloud Trace for the path of a single request.",
      "A log is one line that says what happened, like a payment failed. A metric is a number sampled over time, such as requests per second. A trace follows one request through several services and shows how long each step took. You use metrics to notice a problem, traces to find the slow step, and logs to read the details.",
      "An SLO, or service level objective, is a promise you make to yourself about quality. For example: 99.9 percent of requests must succeed over 30 days. The measurement behind it is called an SLI, a service level indicator. It is simply good requests divided by all requests.",
      "The leftover part is your error budget. With a 99.9 percent goal, 0.1 percent of requests may fail. If you spend the budget slowly, you can keep shipping changes. If you spend it fast, you slow down and fix reliability first.",
      "Good alerts watch how fast the budget is being used. One failed request is noise. Ten percent of the month's budget gone in an hour is a real signal, and that is when someone should be paged.",
    ],
    deepDive: [
      {
        heading: "Logs Explorer and log buckets",
        body: "Logs Explorer is the console page for searching logs. You write a filter using fields such as resource.type, severity, and textPayload or jsonPayload. Structured JSON logs are easier to search than plain text, because each field becomes searchable. Cloud Run turns anything your app prints to stdout as JSON into a structured entry, and the fields severity and message are recognised.\n\nLogs are stored in log buckets. The _Required bucket holds audit logs and cannot be changed. The _Default bucket holds the rest, and its default retention is 30 days. Ingesting logs beyond the free monthly allotment costs money, so check the current pricing page and use exclusion filters for noisy debug lines.",
        bullets: ["Filter by resource.type and service name first", "Add severity>=ERROR to cut noise", "Use JSON logs so fields are searchable", "Default retention is 30 days; change it per bucket", "Exclude debug logs you never read"],
      },
      {
        heading: "Metrics, dashboards and alerts",
        body: "Cloud Run, load balancers and databases publish metrics automatically. For Cloud Run, request count and request latency are the two to start with. You can chart them in Metrics Explorer, then save the chart on a dashboard. Cloud Monitoring queries can be built in the chart builder or written in PromQL.\n\nYou can also create a log-based metric, which counts log lines that match a filter, for example every entry with event name order_failed. That is how a business event becomes a chart and an alert. Alert policies watch a metric against a condition and notify a channel such as email or a chat tool.",
        bullets: ["Start with request count, latency and error ratio", "Log-based metrics turn log lines into numbers", "Alert policies send to notification channels", "Label dashboards by environment"],
      },
      {
        heading: "Traces: finding the slow step",
        body: "A trace is made of spans. Each span is one timed step, such as the call to the database. Cloud Trace shows the spans as a waterfall, so the slow one is easy to see. Many Google Cloud services create traces for you, and your code can add more with OpenTelemetry.\n\nTo link logs and traces, include the trace ID in your log entries. Then Logs Explorer can jump from an error line to its trace. Without this link you end up matching by timestamp, which is slow and error-prone.",
        visual: {
          type: "sequence",
          title: "One slow order request, seen in a trace",
          actors: ["Client", "orders-api", "payments-api", "Database"],
          messages: [
            { from: 0, to: 1, label: "POST /orders" },
            { from: 1, to: 3, label: "Insert order (20 ms)" },
            { from: 1, to: 2, label: "Charge card" },
            { from: 2, to: 3, label: "Slow query (900 ms)" },
            { from: 2, to: 1, label: "Charge result" },
            { from: 1, to: 0, label: "201 Created (total 980 ms)" },
          ],
        },
      },
      {
        heading: "SLIs, SLOs and burn-rate alerts",
        body: "Choose indicators that match what users feel. For availability, count good responses (not 5xx) over all responses. For latency, count requests faster than a threshold, such as 500 ms, over all requests. Set a goal and a window, for example 99.9 percent over a rolling 30 days.\n\nThe budget in minutes is easy to compute. 30 days is 43,200 minutes. At 99.9 percent, 0.1 percent of that, about 43 minutes, may be bad. Cloud Monitoring's service monitoring lets you define an SLO and then create an alert on burn rate. A burn rate of 1 means you will use exactly the whole budget by the end of the window. A burn rate of 10 means you will run out in a tenth of the time.",
        bullets: ["Availability SLI: good responses over all responses", "Latency SLI: fast responses over all responses", "99.9 percent over 30 days is about 43 minutes", "Use a fast and a slow burn-rate alert together"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Where Google Cloud keeps your signals",
        root: "Observability",
        children: [
          { label: "Cloud Logging", children: ["Logs Explorer", "Log buckets", "Log-based metrics"] },
          { label: "Cloud Monitoring", children: ["Metrics Explorer", "Dashboards", "Alert policies", "Service monitoring and SLOs"] },
          { label: "Cloud Trace", children: ["Latency waterfall", "OpenTelemetry spans"] },
        ],
      },
      {
        type: "cycle",
        title: "Error budget decision loop",
        steps: [
          { label: "Measure SLI", detail: "From real traffic." },
          { label: "Compare with SLO", detail: "How much budget is left?" },
          { label: "Decide", detail: "Ship faster or fix reliability." },
          { label: "Act", detail: "Release, or pause and repair." },
        ],
      },
    ],
    examples: [
      {
        title: "Find recent errors from one service",
        explanation: "You have a Cloud Run service called orders-api. Customers report failed checkouts. Read the newest ERROR entries from the last hour. Expect to see the message, a timestamp and the revision name. If nothing comes back, widen the time window or check you used the right project.",
        code: {
          lang: "bash",
          code: "gcloud logging read \\\n  'resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"orders-api\" AND severity>=ERROR' \\\n  --project=<project-id> --limit=5 --freshness=1h \\\n  --format='value(timestamp,textPayload)'",
        },
      },
      {
        title: "Compute an error budget",
        explanation: "Your goal is 99.95 percent availability over 30 days. 30 days has 43,200 minutes. The allowed bad time is 0.05 percent of that, which is 21.6 minutes. A 15-minute outage on day 3 has used about 69 percent of the budget. So you pause risky releases for the rest of the month.",
        code: {
          lang: "text",
          code: "window = 30 * 24 * 60 = 43200 minutes\nbudget = 43200 * (1 - 0.9995) = 21.6 minutes\nused   = 15 / 21.6 = 0.69 (69 percent)\nleft   = 6.6 minutes",
        },
      },
    ],
    cheatSheet: [
      "Logs for details, metrics for trends, traces for slow steps",
      "gcloud logging read with a filter, --limit and --freshness",
      "Logs _Default bucket keeps 30 days; _Required is for audit logs",
      "SLI = good events / total events; SLO = target for the SLI",
      "Error budget = 1 - SLO target; 99.9 percent over 30 days is about 43 min",
      "Alert on burn rate, not on single errors",
      "Add the trace ID to log entries to link logs and traces",
    ],
    quiz: [
      { q: "Which tool shows where one request spent its time across services?", options: ["Cloud Trace", "Logs Explorer", "Billing export", "Metrics scope"], answer: 0, why: "Cloud Trace shows spans for one request as a timed waterfall." },
      { q: "What is the error budget for a 99.9 percent SLO?", options: ["99.9 percent", "0.1 percent", "1 percent", "0.9 percent"], answer: 1, why: "The budget is 100 percent minus the target, here 0.1 percent." },
      { q: "A burn rate of 10 means what?", options: ["You have 10 percent left", "Ten alerts fired", "You will spend the whole budget in a tenth of the window", "Ten users were affected"], answer: 2, why: "Burn rate compares the current spend with an even spend; 10 means ten times faster." },
      { q: "Why make log lines structured JSON?", options: ["They are always free", "They never expire", "They replace metrics", "Each field becomes searchable"], answer: 3, why: "Fields such as severity can be filtered directly in Logs Explorer." },
      { q: "What turns a log pattern into a chartable number?", options: ["A log-based metric", "A service account", "A perimeter", "A budget alert"], answer: 0, why: "A log-based metric counts entries that match a filter." },
    ],
    practice: [
      { level: "easy", task: "Write a Logs Explorer filter that shows only errors from a Cloud Run service named orders-api.", hint: "Use resource.type, the service_name label and severity.", solution: "resource.type=\"cloud_run_revision\"\nresource.labels.service_name=\"orders-api\"\nseverity>=ERROR" },
      { level: "medium", task: "A service must be 99.9 percent available over 30 days. Calculate the error budget in minutes and say how much a 10-minute outage uses.", hint: "30 days is 43,200 minutes.", solution: "budget = 43200 * 0.001 = 43.2 minutes\n10 / 43.2 = 23 percent used" },
      { level: "hard", task: "Design two alerts for a latency SLO (95 percent of requests under 500 ms over 30 days): one fast and one slow. Say what each catches.", hint: "A short window with a high burn rate, and a long window with a low one.", solution: "Fast: burn rate above 14 over 1 hour -> page now (sudden outage)\nSlow: burn rate above 2 over 6 hours -> ticket (steady leak)\nBoth use the same SLO and notify different channels.\nTune numbers after a week of real data." },
    ],
    faq: [
      { q: "What is the difference between monitoring and logging?", a: "Monitoring keeps numbers over time and alerts on them. Logging keeps individual events with detail. You normally use both." },
      { q: "How long are logs kept?", a: "In the default log bucket the default retention is 30 days. You can change retention per bucket, and longer retention costs more." },
      { q: "Do I need an SLO for a small project?", a: "Not formally, but writing one target such as 99.5 percent teaches you what matters to users and when to stop releasing." },
    ],
  },

  "gcp-operations/gcp-security-posture": {
    plain: [
      "Security work in the cloud starts with a simple question: who did what, and when? Cloud Audit Logs answer it. Every time someone creates a VM, changes a permission or reads sensitive data, Google Cloud can write an audit entry with the caller, the action and the resource.",
      "There are two kinds you will meet first. Admin Activity logs record changes to configuration, and they are always on. Data Access logs record reads and writes of user data. Most of those are off by default because they can be large, so you turn them on for the services that hold important data.",
      "Security Command Center, often called SCC, is a dashboard of findings. A finding says something like a bucket is public or a firewall rule opens SSH to the world. Each has a severity and a resource. Your job is to triage it: fix it, accept the risk with a reason, or mute it.",
      "IAM decides who may call an API. VPC Service Controls adds a boundary around projects and services, so data cannot leave even if someone has permission. Think of IAM as the key and the perimeter as the fence around the building.",
    ],
    deepDive: [
      {
        heading: "Reading audit logs",
        body: "Audit entries live in Cloud Logging. Admin Activity and System Event entries go to the _Required bucket, which is kept for 400 days and cannot be turned off. Data Access entries go to the _Default bucket unless you route them elsewhere.\n\nA useful entry has protoPayload.authenticationInfo.principalEmail (who), protoPayload.methodName (what) and protoPayload.resourceName (which resource). To answer who deleted a bucket, filter on the log name for activity and the method storage.buckets.delete. To answer who read a file, Data Access logs for Cloud Storage must have been enabled before it happened.",
        bullets: ["Admin Activity: always on, no charge", "Data Access: enable per service, can be large", "Who is principalEmail, what is methodName", "Route audit logs to a separate project for safekeeping"],
      },
      {
        heading: "Triaging a Security Command Center finding",
        body: "A finding has a category (such as public bucket), a severity, the affected resource, and a state of active or inactive. Which SCC features you see depends on the tier your organisation bought, so check the current overview page.\n\nA simple triage routine works well. Read the resource and confirm it is real. Decide if it is expected: a public website bucket may be fine. If it is a mistake, fix the cause, then wait for the finding to turn inactive. If it is accepted, mute it with a note saying why. Never mute only because the list looks long.",
        bullets: ["Confirm the resource and the owner", "Fix the cause, not only the symptom", "Mute only with a written reason", "Review mute rules every quarter"],
      },
      {
        heading: "Service perimeters and where IAM ends",
        body: "A VPC Service Controls perimeter lists projects and the services it protects, such as BigQuery and Cloud Storage. Calls between resources inside the perimeter work. Calls from outside, or copies to projects outside, are blocked unless an access level or an ingress or egress rule allows them.\n\nIAM cannot stop a user with a valid role from copying a dataset to a personal project. A perimeter can, because it checks the project boundary. Use both. IAM limits who. The perimeter limits where data may move. Start in dry-run mode, read the violations, adjust rules, then enforce.",
        visual: {
          type: "layers",
          title: "What each control answers",
          layers: [
            { label: "Perimeter", detail: "Is the caller or the target inside the allowed boundary?" },
            { label: "IAM", detail: "Is this identity allowed to do this action?" },
            { label: "Resource settings", detail: "Is the bucket or table configured safely?" },
          ],
        },
      },
      {
        heading: "Diagnosing a perimeter denial",
        body: "A blocked request returns an error saying the request is prohibited by the organization's policy, and the log entry names VPC Service Controls as the reason. The entry includes a unique ID, the caller, the service and the project. Search the logs for that ID.\n\nThen ask three things. Is the caller meant to be outside? If so, add an access level or an ingress rule. Is the target project missing from the perimeter? If so, add it. Is it a real attempt to move data out? If so, leave it blocked and tell the owner. Fix one thing at a time and test again.",
        bullets: ["Find the violation entry by its unique ID", "Check caller, service and project", "Change the smallest rule that fixes it", "Never widen a perimeter just to silence an error"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Triage routine for one finding",
        steps: [
          { label: "Read", detail: "Category, severity, resource." },
          { label: "Confirm", detail: "Is it real and who owns it?" },
          { label: "Decide", detail: "Fix, accept or mute." },
          { label: "Fix", detail: "Change the setting or the code." },
          { label: "Verify", detail: "The finding turns inactive." },
        ],
      },
    ],
    examples: [
      {
        title: "Who deleted the bucket?",
        explanation: "A bucket named contoso-orders-archive is gone. Admin Activity logs are always on, so the answer is there. Filter on the delete method and read the caller's email. Expect one entry with a timestamp and a principalEmail. If there is none, check the project ID and the time range.",
        code: {
          lang: "bash",
          code: "gcloud logging read \\\n  'protoPayload.methodName=\"storage.buckets.delete\" AND protoPayload.resourceName:\"contoso-orders-archive\"' \\\n  --project=<project-id> --limit=3 \\\n  --format='value(timestamp,protoPayload.authenticationInfo.principalEmail)'",
        },
      },
      {
        title: "A synthetic perimeter denial",
        explanation: "An analyst at fabrikam runs a BigQuery query from a laptop and sees a policy error. You search the logs for the violation ID in the message. The entry shows the caller is outside the perimeter and no access level matches. The fix is an access level for the corporate IP range, tested in dry-run mode first, not removing the project from the perimeter.",
        code: {
          lang: "text",
          code: "error:    Request is prohibited by organization's policy\n          vpcServiceControlsUniqueIdentifier: <unique-id>\ncaller:   analyst@fabrikam.example.com from 203.0.113.9\nservice:  bigquery.googleapis.com\nresult:   no ingress rule or access level matches\nfix:      add access level for the approved range, dry run first",
        },
      },
    ],
    cheatSheet: [
      "Admin Activity audit logs: always on; Data Access logs: mostly off until you enable them",
      "Who: principalEmail. What: methodName. Which: resourceName",
      "Audit logs for admin changes stay 400 days in _Required",
      "SCC finding: category, severity, resource, state",
      "Mute a finding only with a written reason",
      "IAM = who may act; perimeter = where data may go",
      "Use perimeter dry-run mode before enforcing",
    ],
    quiz: [
      { q: "Which audit logs can you not turn off?", options: ["Data Access", "Admin Activity", "Policy Denied only", "All of them can be turned off"], answer: 1, why: "Admin Activity logs are always on." },
      { q: "A user has the right IAM role but cannot copy data to an outside project. Likely cause?", options: ["A billing budget", "A log bucket", "A VPC Service Controls perimeter", "A trace sampler"], answer: 2, why: "Perimeters block data moving across the project boundary even when IAM allows the action." },
      { q: "What should you do first before enforcing a new perimeter?", options: ["Delete all service accounts", "Turn off audit logs", "Make projects public", "Run it in dry-run mode"], answer: 3, why: "Dry run logs violations without blocking, so you can fix rules safely." },
      { q: "Which field names the person who made a call in an audit log?", options: ["principalEmail", "methodName", "resourceName", "severity"], answer: 0, why: "authenticationInfo.principalEmail identifies the caller." },
      { q: "When is it fine to mute an SCC finding?", options: ["When the list is long", "When the risk is accepted and a reason is written", "Never", "Only on Fridays"], answer: 1, why: "Muting is for accepted or expected cases that you document." },
    ],
    practice: [
      { level: "easy", task: "Write a Logs Explorer filter to find who created Compute Engine instances in a project.", hint: "Method names look like compute.instances.insert.", solution: "protoPayload.methodName:\"compute.instances.insert\"" },
      { level: "medium", task: "A Data Access log for Cloud Storage is empty although a file was read yesterday. Give two possible reasons and what you would change.", hint: "Think about when logging was enabled.", solution: "1. Data Access logs for Cloud Storage were not enabled yet\n   -> enable them in IAM audit log settings\n2. They were routed to another bucket or excluded\n   -> check sinks and exclusions\nLogs cannot be recovered for the past, only kept from now on." },
      { level: "hard", task: "Plan a rollout of a VPC Service Controls perimeter around a project with BigQuery and Cloud Storage. List the steps and the evidence for each.", hint: "Dry run, read violations, adjust, enforce, monitor.", solution: "1. Create perimeter in dry-run mode with both services\n   evidence: perimeter shows dry-run config\n2. Run normal workloads for a week\n   evidence: violation log entries listed by caller\n3. Add access levels or rules for expected callers\n   evidence: violations fall to zero\n4. Enforce\n   evidence: a test from outside is denied\n5. Keep an alert on new violations" },
    ],
    faq: [
      { q: "Are audit logs free?", a: "Admin Activity logs are free. Data Access logs can add cost because of their volume, so enable them where they matter." },
      { q: "Does VPC Service Controls replace IAM?", a: "No. IAM decides who may do an action. A perimeter adds a boundary on where data may move. You need both." },
      { q: "What does Security Command Center find?", a: "Risky settings and threats such as public buckets or open firewall rules. What you see depends on your tier." },
    ],
  },

  "gcp-operations/gcp-resilience-and-finops": {
    plain: [
      "Things fail: a disk, a zone, sometimes a whole region. Resilience is how well your service copes. Before choosing a design, write down two numbers. RPO is how much recent data you can afford to lose, such as five minutes. RTO is how long you can afford to be down, such as one hour.",
      "A zone is one data centre area inside a region. A multi-zone design keeps copies in two or more zones, so one zone failing does not stop you. Many managed services, such as Cloud Run, already spread across zones. A multi-region design survives a whole region failing, but costs more and is harder to run.",
      "Backups only count if you can restore them. A recovery drill means you actually restore into a test project and time it. Compare the time and the data age with your RPO and RTO. If they do not match, change the design or the targets.",
      "FinOps is about knowing what you spend. Turn on the billing export to BigQuery and you can query cost by service. The usual surprises are minimum instances that run all day, data leaving a region, and logs kept too long. A budget alert warns you, but it does not stop spending.",
    ],
    deepDive: [
      {
        heading: "RPO, RTO and the cost ladder",
        body: "Smaller RPO and RTO cost more. A nightly backup gives an RPO up to 24 hours and an RTO of hours. Point-in-time recovery on a database brings RPO to minutes. A warm standby in a second region brings RTO to minutes but you pay for it all the time. An active-active design aims for near zero, and is the hardest to build.\n\nAsk the business what an hour of downtime really costs. A hobby site and an order system do not need the same design. Write the numbers in the design document, so the reason for the spend is clear.",
        bullets: ["Backup and restore: cheapest, slowest", "Warm standby: partly running copy", "Active-active: fastest, most complex", "Choose from RPO and RTO, not from fear"],
        visual: {
          type: "layers",
          title: "Recovery options from cheap to fast",
          layers: [
            { label: "Active-active", detail: "Two regions serve traffic. Near zero loss, highest cost." },
            { label: "Warm standby", detail: "Smaller copy always running. Minutes to switch." },
            { label: "Pilot light", detail: "Data copied, servers off. Start them on failure." },
            { label: "Backup and restore", detail: "Cheapest. Restore takes hours." },
          ],
        },
      },
      {
        heading: "Zones, regions and what services do for you",
        body: "Cloud Run is regional and runs across zones inside the region. Cloud SQL offers a high availability setup with a standby in another zone and automatic failover. Cloud Storage buckets can be regional, dual-region or multi-region, which sets where object copies are kept.\n\nNone of that protects you from a bad deployment or deleted data. Backups, versioning and tested rollbacks cover those. Also check which dependencies are single-zone, because a chain is as strong as its weakest link.",
        bullets: ["Regional services spread across zones", "Cloud SQL high availability uses a standby zone", "Bucket location type sets copy placement", "Zone redundancy does not protect against deletion"],
      },
      {
        heading: "Running a recovery drill",
        body: "Pick one dataset, such as the orders database. In a scratch project, restore the latest backup or a point in time. Start a timer and write down each step. Record the age of the newest restored record, which is your real RPO, and the time until a test query works, which is your real RTO.\n\nThen compare with the targets. If the restore took 3 hours but your RTO is 1 hour, you have a finding to fix. Delete the scratch project afterwards so you stop paying for it.",
        bullets: ["Use a separate project", "Time every step", "Check data age and a working query", "Delete the drill project when done"],
      },
      {
        heading: "Finding cost with billing export and autoscaling",
        body: "Enable Cloud Billing export to BigQuery. Standard usage cost data has one row per charge, with the service, SKU, project, labels and cost. Credits and discounts appear in a separate field, so subtract them when you want the net cost. Group by service first, then by SKU.\n\nCheck three places. Minimum instances: a Cloud Run service with a floor of 2 is billed for 2 instances all day. Egress: traffic out of a region or to the internet is charged. Logs: ingestion and long retention add up. Lower the floor in dev, keep data and compute in one region, and shorten log retention where you can.",
        bullets: ["Group by service, then SKU", "Subtract credits for net cost", "Set dev minimum instances to 0", "Keep chatty services in one region", "Cut log retention and exclude debug lines"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "A recovery drill, step by step",
        actors: ["Engineer", "Backup", "Scratch project"],
        messages: [
          { from: 0, to: 1, label: "Pick latest backup or time point" },
          { from: 1, to: 2, label: "Restore database" },
          { from: 0, to: 2, label: "Run a test query" },
          { from: 2, to: 0, label: "Newest row and elapsed time" },
          { from: 0, to: 0, label: "Compare with RPO and RTO" },
        ],
      },
    ],
    examples: [
      {
        title: "Choose a design from RPO and RTO",
        explanation: "The orders service says: lose at most 5 minutes of orders, be back within 1 hour. A nightly backup gives up to 24 hours of loss, so it fails the RPO. Point-in-time recovery meets 5 minutes of loss, and a restore in the same region within an hour is plausible. A second region is not required. Prove it with a drill.",
        code: {
          lang: "text",
          code: "RPO 5 min, RTO 60 min\nnightly backup only   -> RPO 24 h   FAIL\nPITR + same-region restore -> RPO ~min, RTO ~30 min (test it)\nmulti-region standby  -> works, costs more than needed",
        },
      },
      {
        title: "Net cost by service from billing export",
        explanation: "You want the cost after credits for the last 30 days. Sum the cost and add the credits, which are negative numbers. Expect a few services to make up most of the bill. Use placeholder names for the table.",
        code: {
          lang: "sql",
          code: "SELECT service.description AS service,\n  ROUND(SUM(cost) + SUM(IFNULL(\n    (SELECT SUM(c.amount) FROM UNNEST(credits) c), 0)), 2) AS net_cost\nFROM `<project-id>.billing.gcp_billing_export_v1_<billing-account-id>`\nWHERE usage_start_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)\nGROUP BY service\nORDER BY net_cost DESC\nLIMIT 10;",
        },
      },
    ],
    cheatSheet: [
      "RPO = data you can lose; RTO = time you can be down",
      "Regional services like Cloud Run spread across zones",
      "Cloud SQL high availability keeps a standby in another zone",
      "A backup is proven only by a timed restore",
      "Billing export to BigQuery lets you query cost by service and SKU",
      "Credits are separate; add them to cost for net spend",
      "Budgets alert; they do not cap spend",
      "Common hidden costs: minimum instances, egress, log retention",
    ],
    quiz: [
      { q: "A nightly backup gives you roughly what RPO?", options: ["Seconds", "Zero", "Up to 24 hours", "One week always"], answer: 2, why: "You can lose everything since the last nightly backup." },
      { q: "Which design survives a whole region failing?", options: ["Single zone", "Multi-zone in one region", "A bigger VM", "Multi-region"], answer: 3, why: "Only copies in another region survive a regional failure." },
      { q: "What proves a backup works?", options: ["A timed restore in a test project", "A green dashboard", "A big bucket", "A budget alert"], answer: 0, why: "A drill shows real RPO and RTO." },
      { q: "A Cloud Run service with minimum instances set to 2 and no traffic is...", options: ["Free", "Billed for the warm instances", "Deleted", "Moved to another region"], answer: 1, why: "Minimum instances stay ready and are billed." },
      { q: "What does a budget do by default?", options: ["Stops all services at the limit", "Cuts egress", "Sends alerts at thresholds", "Deletes logs"], answer: 2, why: "Budgets notify; they do not stop spending by themselves." },
    ],
    practice: [
      { level: "easy", task: "A team says RPO is 1 hour and RTO is 4 hours. Write one sentence explaining each in plain words.", hint: "Data loss versus downtime.", solution: "RPO 1 hour: we may lose up to the last hour of data.\nRTO 4 hours: we may be down for up to four hours." },
      { level: "medium", task: "Plan a recovery drill for a Cloud SQL database in a scratch project. List the steps and what you record.", hint: "Restore, query, time, delete.", solution: "1. Create scratch project, note start time\n2. Restore latest backup or point in time\n3. Connect and run a count query\n4. Record newest row time (RPO) and elapsed time (RTO)\n5. Compare with targets, write findings\n6. Delete scratch project" },
      { level: "hard", task: "Your monthly bill rose 40 percent. Describe how you would find the cause using billing export, and three fixes.", hint: "Group by service, then SKU, then project or label.", solution: "Query net cost by service this month vs last month.\nDrill into the biggest change by SKU and project.\nCommon causes and fixes:\n- Logging ingestion -> exclusion filter, shorter retention\n- Egress -> keep services in one region\n- Min instances -> set dev floor to 0\nLabel resources so next time it is one query." },
    ],
    faq: [
      { q: "Do I need multi-region?", a: "Only if your RPO and RTO need it. Many services are fine with multi-zone design and tested backups." },
      { q: "How do I cap my cloud spend?", a: "Budgets only alert. To limit spend you reduce autoscaling maximums, use quotas and review costs often." },
      { q: "What is egress?", a: "Network traffic leaving a region or Google Cloud. It is billed, and the price depends on the destination." },
    ],
  },
};

export default extra;
