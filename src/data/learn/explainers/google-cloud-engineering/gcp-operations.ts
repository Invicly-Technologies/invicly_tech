import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-operations/gcp-observability-slo": {
    summary:
      "Observability means you can ask your running service questions and get answers from its logs, metrics and traces. On Google Cloud these live in Cloud Logging, Cloud Monitoring and Cloud Trace. A service level objective (SLO) turns that data into a promise, such as 99.9 percent of requests succeed, and an error budget tells you how much failure you can afford.",
    analogy: "Logs are the diary, metrics are the dashboard gauges, and a trace is the receipt that follows one order through every kitchen station.",
    visuals: [
      {
        type: "compare",
        title: "Three signals, three questions",
        columns: [
          { title: "Logs", points: ["What happened in this one event?", "Text or JSON lines", "Search in Logs Explorer", "Costs grow with volume"] },
          { title: "Metrics", points: ["How much, how often, how slow?", "Numbers over time", "Charts and alerts in Monitoring", "Cheap to keep and graph"] },
          { title: "Traces", points: ["Where did this request spend time?", "One request across services", "Spans shown in Cloud Trace", "Best for slow requests"] },
        ],
      },
      {
        type: "flow",
        title: "From a user request to an alert",
        steps: [
          { label: "Request", detail: "Users call the Cloud Run service." },
          { label: "SLI", detail: "Good requests divided by all requests." },
          { label: "SLO", detail: "A target, such as 99.9 percent over 30 days." },
          { label: "Error budget", detail: "The 0.1 percent you may spend on failures." },
          { label: "Burn-rate alert", detail: "Pages someone when the budget burns too fast." },
        ],
      },
    ],
    keyPoints: [
      "Cloud Run, Cloud Functions and GKE send logs and basic metrics automatically; you add structured fields and custom metrics for your own business events.",
      "Logs Explorer uses a query language: filter by resource.type, severity and text, then narrow the time range.",
      "An SLI is a measurement, an SLO is the target for it, and the error budget is 100 percent minus the target.",
      "Alert on how fast the budget burns, not on every single error, so people are paged only when users are really affected.",
      "A 99.9 percent target over 30 days allows about 43 minutes of full failure.",
    ],
    terms: [
      { term: "SLI", meaning: "Service level indicator: a measured ratio such as good requests over total requests." },
      { term: "SLO", meaning: "Service level objective: the target you set for an SLI over a period." },
      { term: "Error budget", meaning: "The amount of failure the SLO allows before you break the promise." },
      { term: "Burn rate", meaning: "How fast the error budget is being used compared with an even spend." },
      { term: "Span", meaning: "One timed step inside a trace, such as a database call." },
      { term: "Log bucket", meaning: "Storage for log entries with its own retention period." },
    ],
    example: {
      lang: "bash",
      code: "# Last 10 server errors from one Cloud Run service (placeholder names)\ngcloud logging read \\\n  'resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"orders-api\" AND severity>=ERROR' \\\n  --project=<project-id> --limit=10 --freshness=1h",
      caption: "The same filter works when you paste it into Logs Explorer.",
    },
    pitfalls: [
      "Setting an SLO of 100 percent. It leaves no error budget, so every release looks dangerous.",
      "Alerting on raw error counts. A small service with three errors at night wakes people for nothing.",
      "Measuring from the server only. If the load balancer rejects requests, your server logs look healthy while users see errors.",
    ],
    check: [
      { q: "What is an error budget?", a: "The amount of failure an SLO allows, which is 100 percent minus the target." },
      { q: "Which signal shows where one slow request spent its time?", a: "A trace, viewed in Cloud Trace." },
      { q: "Why alert on burn rate instead of single errors?", a: "It pages people only when failures are using up the budget fast enough to threaten the SLO." },
    ],
  },

  "gcp-operations/gcp-security-posture": {
    summary:
      "Cloud Audit Logs record who did what in your projects. Security Command Center gathers findings about risky settings and threats. VPC Service Controls draws a perimeter around Google Cloud services so data cannot be copied out, even by someone who has the right IAM role.",
    analogy: "IAM is the key to a room. A service perimeter is the fence around the whole building, so a key holder still cannot carry things out the gate.",
    visuals: [
      {
        type: "layers",
        title: "Layers of control around your data",
        layers: [
          { label: "Service perimeter", detail: "VPC Service Controls: which projects and services may talk to which." },
          { label: "IAM", detail: "Which identity may call which API on which resource." },
          { label: "Organization policy", detail: "Rules such as no external IP addresses." },
          { label: "Audit logs", detail: "A record of the admin and data calls that were made." },
          { label: "Security Command Center", detail: "Findings that point at risky settings." },
        ],
      },
      {
        type: "sequence",
        title: "A request blocked by a perimeter",
        actors: ["Analyst laptop", "Google API", "VPC Service Controls", "Audit log"],
        messages: [
          { from: 0, to: 1, label: "bigquery query on a protected project" },
          { from: 1, to: 2, label: "Check perimeter, access level and rules" },
          { from: 2, to: 1, label: "Deny: caller is outside the perimeter" },
          { from: 1, to: 0, label: "Error: request is prohibited by organization's policy" },
          { from: 2, to: 3, label: "Write violation entry with a unique ID" },
        ],
      },
    ],
    keyPoints: [
      "Admin Activity audit logs are always on. Data Access logs are mostly off by default and you turn them on for the services that matter.",
      "A Security Command Center finding has a category, a severity, an affected resource and a state. Triage means decide, fix or mute with a reason.",
      "VPC Service Controls checks where a request comes from, not only who sends it. IAM checks who.",
      "You can run a perimeter in dry-run mode first. Violations are logged but not blocked.",
      "A denial log entry carries a unique ID that helps you find the matching rule to change.",
    ],
    terms: [
      { term: "Admin Activity log", meaning: "Audit entries for changes to configuration, such as creating a VM." },
      { term: "Data Access log", meaning: "Audit entries for reading or writing user data; you must enable most of them." },
      { term: "Finding", meaning: "A Security Command Center report of a risk or threat on a resource." },
      { term: "Service perimeter", meaning: "A VPC Service Controls boundary around projects and the services in them." },
      { term: "Access level", meaning: "A condition, such as an IP range, that lets outside callers through a perimeter." },
      { term: "Dry run", meaning: "A mode that logs what a perimeter would block without blocking it." },
    ],
    pitfalls: [
      "Assuming Data Access logs are on. If nobody enabled them, you cannot answer who read a bucket.",
      "Turning a perimeter on in enforced mode without a dry run. Build pipelines and partners can break at once.",
      "Treating IAM as enough. A stolen credential with the right role can still copy data out if no perimeter exists.",
    ],
    check: [
      { q: "Which audit log type is always on?", a: "Admin Activity logs." },
      { q: "What does VPC Service Controls add on top of IAM?", a: "A boundary based on where the request comes from, which limits data movement out of protected projects." },
      { q: "Why use dry-run mode?", a: "To see which requests would be blocked, and fix rules, before enforcing." },
    ],
  },

  "gcp-operations/gcp-resilience-and-finops": {
    summary:
      "Resilience means your service survives failures. You pick a design from two numbers: how much data you can lose (RPO) and how long you can be down (RTO). FinOps means watching what the cloud costs, and the biggest surprises are often idle capacity, data egress and logs.",
    analogy: "RPO is how many pages of homework you can afford to lose. RTO is how long you can take to redo the lost pages.",
    visuals: [
      {
        type: "compare",
        title: "Zonal, multi-zone and multi-region",
        columns: [
          { title: "Single zone", points: ["Cheapest", "A zone outage means downtime", "Fine for dev and batch jobs"] },
          { title: "Multi-zone (one region)", points: ["Survives one zone failing", "Cloud Run and regional services do this for you", "Cloud SQL high availability adds a standby zone"] },
          { title: "Multi-region", points: ["Survives a whole region failing", "Costs more and adds complexity", "Needs tested failover and data copies"] },
        ],
      },
      {
        type: "cycle",
        title: "The cost review loop",
        steps: [
          { label: "Export billing", detail: "Send billing data to BigQuery." },
          { label: "Group and label", detail: "Split cost by service and label." },
          { label: "Find the top spend", detail: "Look at egress, idle instances and logs." },
          { label: "Change one thing", detail: "Lower a floor, shorten retention." },
          { label: "Measure again", detail: "Check next week's bill." },
        ],
      },
    ],
    keyPoints: [
      "RPO is the data you can lose, measured in time. RTO is the time to get working again. Smaller numbers cost more.",
      "A backup you have never restored is a hope, not a backup. Run a recovery drill and time it.",
      "Autoscaling floors cost money: a minimum of one Cloud Run instance is billed even with no traffic.",
      "Data leaving a region or the cloud (egress) and long log retention are common hidden costs.",
      "Budgets send alerts but do not stop spending by themselves.",
    ],
    terms: [
      { term: "RPO", meaning: "Recovery point objective: the most data loss you accept, as a time span." },
      { term: "RTO", meaning: "Recovery time objective: the longest outage you accept." },
      { term: "Egress", meaning: "Network traffic leaving a region, a zone pair or Google Cloud." },
      { term: "Billing export", meaning: "A feed of detailed cost rows into a BigQuery dataset." },
      { term: "Minimum instances", meaning: "A Cloud Run setting that keeps instances warm and billed." },
    ],
    example: {
      lang: "sql",
      code: "-- Cost by service for the last 30 days (placeholder table name)\nSELECT service.description AS service,\n  ROUND(SUM(cost), 2) AS cost\nFROM `<project-id>.billing.gcp_billing_export_v1_<billing-account-id>`\nWHERE usage_start_time >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)\nGROUP BY service\nORDER BY cost DESC\nLIMIT 10;",
      caption: "Credits are in a separate column, so this shows cost before credits.",
    },
    pitfalls: [
      "Choosing multi-region because it sounds safe, without writing down the RPO and RTO that justify the cost.",
      "Never testing a restore. Backups can be empty, old or in the wrong region.",
      "Keeping debug logs for a year. Log volume quietly becomes a top cost line.",
    ],
    check: [
      { q: "What do RPO and RTO measure?", a: "RPO is how much data you can lose; RTO is how long you can be down." },
      { q: "Why can a quiet Cloud Run service still cost money?", a: "Minimum instances keep capacity running and billed even without traffic." },
      { q: "Does a budget stop spending at its limit?", a: "No. It sends alerts; you need other controls to cap usage." },
    ],
  },
};

export default explainers;
