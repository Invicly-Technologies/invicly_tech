import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const G = "https://docs.cloud.google.com";

const path: LearningPath = {
  slug: "google-cloud-engineering",
  title: "Google Cloud Engineering and Services",
  tagline: "Deploy and run applications and data workloads on Google Cloud.",
  description:
    "Learn Google Cloud by carrying one sample order-processing service through identity, networking, compute, storage, events, analytics and production operations, and learn to pick each service from measurable workload constraints. Modules 1–2 are for beginners, modules 3–7 are intermediate, and modules 8–11 cover advanced delivery, operations, AI platform choices and a capstone. You need basic command-line and Git skills; Computer Networking and SQL & PostgreSQL fill any gaps, and Google ADK with Python for AI Agents follows on once you know cloud identity and runtimes. Every lab uses a budget alert and ends with teardown, and paid steps have a local emulator or design-only alternative.",
  level: "Beginner → Intermediate",
  category: "DevOps & Cloud",
  icon: "cloud",
  outcomes: [
    "Structure a Google Cloud project with billing controls, labels and a clean CLI context",
    "Grant scoped access with IAM, service accounts and Workload Identity Federation",
    "Deploy containers and event-driven workers on Cloud Run with Pub/Sub",
    "Choose storage, database, messaging and analytics services from workload constraints",
    "Automate infrastructure and releases with Terraform, Cloud Build and safe rollouts",
    "Monitor reliability with SLOs, and estimate and reduce costs",
  ],
  tools: ["Google Cloud console", "Cloud Shell", "gcloud", "Cloud Run", "Cloud Storage", "Cloud SQL", "Pub/Sub", "BigQuery", "Terraform", "Cloud Monitoring", "Cloud Logging"],
  modules: [
    {
      key: "gcp-foundations",
      title: "Cloud hierarchy and first project",
      summary: "Beginner. How Google Cloud organises resources, a lab project with budgets and cleanup, and a safe gcloud workflow. Prerequisite: basic command line and Git.",
      links: [L("Invicly: Computer Networking", "/learn/paths/computer-networking/"), L("Invicly: Git, GitHub & GitHub Actions", "/learn/paths/github-actions/"), L("Google Cloud documentation", `${G}/docs`)],
      topics: [
        { key: "gcp-resource-map", title: "Read the Google Cloud resource hierarchy and service map", hours: 2, goal: "Place organisations, folders, projects and resources, explain regions and zones, and split responsibility with Google for a given service.", subtopics: ["Trace organisation, folder and project", "Explain regions and zones", "Classify global, regional and zonal resources", "Split shared responsibility by service", "Group services by category"], links: [L("Resource hierarchy", `${G}/resource-manager/docs/cloud-platform-resource-hierarchy`), L("Geography and regions", `${G}/docs/geography-and-regions`)] },
        { key: "gcp-project-budget-setup", title: "Set up a Google Cloud lab project with budgets and labels", hours: 2.5, goal: "Create a lab project with billing, a budget alert, enabled APIs, labels and known quotas, and delete it in one step.", subtopics: ["Create and link a project to billing", "Set a budget with alert thresholds", "Enable only the APIs you need", "Label resources consistently", "Check quotas and shut down the project"], links: [L("Create budgets and budget alerts", "https://docs.cloud.google.com/billing/docs/how-to/budgets"), L("Creating and managing projects", `${G}/resource-manager/docs/creating-managing-projects`), L("Google Cloud free tier", "https://cloud.google.com/free")] },
        { key: "gcp-cloud-shell-cli", title: "Work safely with gcloud configurations and Cloud Shell", hours: 2, goal: "Switch gcloud configurations, confirm the active context, run a create-and-verify loop and explain user login versus application credentials.", subtopics: ["Create named gcloud configurations", "Check account, project and region", "Take a read-only inventory", "Create, verify and delete a resource", "Compare gcloud auth login and ADC login"], links: [L("Managing gcloud CLI configurations", `${G}/sdk/docs/configurations`), L("Cloud Shell overview", `${G}/shell/docs`), L("Authenticate the gcloud CLI", `${G}/sdk/docs/authenticate`)] },
      ],
    },
    {
      key: "gcp-identity-governance",
      title: "IAM, policy and credentials",
      summary: "Beginner. IAM bindings and least privilege, service accounts and Application Default Credentials, and organisation guardrails.",
      links: [L("Google Cloud IAM documentation", `${G}/iam/docs`)],
      topics: [
        { key: "gcp-iam-bindings", title: "Grant least-privilege access with Google Cloud IAM", hours: 2.5, goal: "Write an IAM binding that gives one principal read access to one bucket and explain what it inherits from higher levels.", subtopics: ["Name principals, roles and permissions", "Read an allow policy and its bindings", "Follow inheritance down the hierarchy", "Pick a predefined role over a basic role", "Scope storage access to one bucket"], links: [L("IAM overview", `${G}/iam/docs/overview`), L("Roles and permissions", `${G}/iam/docs/roles-overview`)] },
        { key: "gcp-service-accounts-adc", title: "Service accounts and Application Default Credentials", hours: 3, goal: "Trace how ADC finds credentials locally and on a runtime, and use an attached service account, impersonation and Workload Identity Federation without keys.", subtopics: ["Follow the ADC search order", "Attach a service account to a runtime", "Impersonate a service account locally", "Federate an external identity", "Avoid service account keys"], links: [L("How Application Default Credentials works", `${G}/docs/authentication/application-default-credentials`), L("Service account impersonation", `${G}/iam/docs/service-account-impersonation`), L("Workload Identity Federation", `${G}/iam/docs/workload-identity-federation`)] },
        { key: "gcp-project-guardrails", title: "Guardrails with organisation policy, Secret Manager and KMS", hours: 2.5, goal: "Apply an organisation policy constraint, read the rejection it causes, find the effective rule, and store a secret and key correctly.", subtopics: ["Set a boolean or list constraint", "Read a policy rejection error", "Find the effective policy", "Store secrets in Secret Manager", "Know when Cloud KMS keys apply"], links: [L("Organization Policy Service", `${G}/organization-policy/overview`), L("Secret Manager overview", `${G}/secret-manager/docs/overview`), L("Cloud KMS overview", `${G}/kms/docs/key-management-service`)] },
      ],
    },
    {
      key: "gcp-networking",
      title: "Private traffic and global ingress",
      summary: "Intermediate. Global VPCs and firewall rules, load balancing at the edge, and shared and hybrid connectivity.",
      links: [L("Invicly: Computer Networking", "/learn/paths/computer-networking/"), L("VPC documentation", `${G}/vpc/docs`)],
      topics: [
        { key: "gcp-vpc-design", title: "Design a Google Cloud VPC with subnets and firewall rules", hours: 3, goal: "Plan a global VPC with regional subnets, write firewall rules, prove reachability and choose between Cloud NAT and Private Google Access.", subtopics: ["Plan subnet ranges per region", "Write ingress and egress firewall rules", "Read routes and test connectivity", "Give private VMs egress with Cloud NAT", "Reach Google APIs with Private Google Access"], links: [L("VPC networks", `${G}/vpc/docs/vpc`), L("VPC firewall rules", `${G}/firewall/docs/firewalls`), L("Cloud NAT overview", `${G}/nat/docs/overview`)] },
        { key: "gcp-load-balancing-edge", title: "Choose a Google Cloud load balancer, CDN and Cloud Armor", hours: 3, goal: "Pick a load balancer for a workload, place Cloud DNS, Cloud CDN and Cloud Armor, and trace a request using health-check evidence.", subtopics: ["Compare application and network load balancers", "Map frontend, backend service and backends", "Read health-check results", "Cache responses with Cloud CDN", "Filter traffic with Cloud Armor"], links: [L("Choose a load balancer", `${G}/load-balancing/docs/choosing-load-balancer`), L("Cloud Armor overview", `${G}/armor/docs/cloud-armor-overview`), L("Cloud DNS overview", `${G}/dns/docs/overview`)] },
        { key: "gcp-shared-and-hybrid-networking", title: "Shared VPC, Private Service Connect and hybrid links", hours: 3, goal: "Compare Shared VPC, peering, Private Service Connect, Cloud VPN and Interconnect and fix a common DNS or permission problem.", subtopics: ["Use Shared VPC host and service projects", "Compare peering and Private Service Connect", "Choose Cloud VPN or Interconnect", "Fix private DNS resolution", "Grant network user permissions"], links: [L("Shared VPC overview", `${G}/vpc/docs/shared-vpc`), L("Private Service Connect", `${G}/vpc/docs/private-service-connect`), L("Network Connectivity overview", `${G}/network-connectivity/docs/how-to/choose-product`)] },
      ],
    },
    {
      key: "gcp-compute",
      title: "Machines, containers and events",
      summary: "Intermediate. Compute Engine and managed instance groups, Cloud Run services and jobs, and GKE with Artifact Registry.",
      links: [L("Invicly: Kubernetes Administrator (CKA)", "/learn/paths/kubernetes-cka/"), L("Cloud Run documentation", `${G}/run/docs`)],
      topics: [
        { key: "gcp-compute-engine", title: "Run Compute Engine VMs and managed instance groups", hours: 3, goal: "Create a VM with a dedicated service account and IAP-based admin access, and plan a managed instance group with health checks and autoscaling.", subtopics: ["Choose machine type and image", "Attach a minimal service account", "Connect through IAP instead of public SSH", "Add an autohealing health check", "Autoscale a managed instance group"], links: [L("Compute Engine overview", `${G}/compute/docs/overview`), L("Managed instance groups", `${G}/compute/docs/instance-groups`), L("TCP forwarding with IAP", `${G}/iap/docs/using-tcp-forwarding`)] },
        { key: "gcp-cloud-run-service-and-job", title: "Deploy Cloud Run services and jobs with Eventarc", hours: 3.5, goal: "Deploy an authenticated Cloud Run service, compare it with a job and functions, and tune identity, concurrency, revisions and timeouts.", subtopics: ["Deploy an authenticated service", "Set the runtime service account", "Tune concurrency, timeouts and min instances", "Run a Cloud Run job", "Trigger a service with Eventarc"], links: [L("What is Cloud Run", `${G}/run/docs/overview/what-is-cloud-run`), L("Cloud Run jobs", `${G}/run/docs/create-jobs`), L("Eventarc overview", `${G}/eventarc/docs`)] },
        { key: "gcp-gke-and-artifact-registry", title: "Compare GKE and Cloud Run with Artifact Registry images", hours: 3, goal: "Push an image to Artifact Registry and choose GKE Autopilot, GKE Standard or Cloud Run by control, identity and operating effort.", subtopics: ["Create a Docker repository", "Push and tag an image", "Compare Autopilot and Standard", "Use Workload Identity Federation for GKE", "Decide between GKE and Cloud Run"], links: [L("Artifact Registry: push and pull images", `${G}/artifact-registry/docs/docker/pushing-and-pulling`), L("GKE modes of operation", `${G}/kubernetes-engine/docs/concepts/choose-cluster-mode`)] },
      ],
    },
    {
      key: "gcp-storage-databases",
      title: "Choose storage by access pattern",
      summary: "Intermediate. Cloud Storage, managed relational databases, and NoSQL and caching services.",
      links: [L("Invicly: SQL & PostgreSQL", "/learn/paths/sql-postgresql/"), L("Google Cloud databases", "https://cloud.google.com/products/databases")],
      topics: [
        { key: "gcp-cloud-storage", title: "Cloud Storage buckets, classes, lifecycle and signed URLs", hours: 3, goal: "Create a bucket with the right location and class, add lifecycle and soft-delete protection, and share one object with a signed URL.", subtopics: ["Pick bucket location type", "Choose a storage class", "Write lifecycle rules", "Use soft delete and versioning", "Issue a signed URL with uniform access"], links: [L("Storage classes", `${G}/storage/docs/storage-classes`), L("Object Lifecycle Management", `${G}/storage/docs/lifecycle`), L("Signed URLs", `${G}/storage/docs/access-control/signed-urls`)] },
        { key: "gcp-managed-relational", title: "Compare Cloud SQL, AlloyDB and Spanner", hours: 3, goal: "Choose Cloud SQL, AlloyDB or Spanner from latency, consistency and availability needs, and connect to Cloud SQL or a local Postgres model of it.", subtopics: ["Compare scale and consistency", "Connect with the Cloud SQL Auth Proxy", "Pool connections from Cloud Run", "Add read replicas and high availability", "Restore with point-in-time recovery"], links: [L("Cloud SQL overview", `${G}/sql/docs/introduction`), L("AlloyDB overview", `${G}/alloydb/docs/overview`), L("Spanner documentation", `${G}/spanner/docs`)] },
        { key: "gcp-nosql-and-cache", title: "Choose Firestore, Bigtable or Memorystore", hours: 2.5, goal: "Match Firestore, Bigtable and Memorystore to schema, access pattern, consistency, data lifecycle and cost for a given workload.", subtopics: ["Model documents in Firestore", "Design Bigtable row keys", "Cache reads with Memorystore", "Set TTLs and data lifecycle", "Compare cost drivers"], links: [L("Firestore overview", "https://firebase.google.com/docs/firestore"), L("Bigtable overview", `${G}/bigtable/docs/overview`), L("Memorystore for Redis", `${G}/memorystore/docs/redis/memorystore-for-redis-overview`)] },
      ],
    },
    {
      key: "gcp-messaging-integration",
      title: "Connect asynchronous components",
      summary: "Intermediate. Reliable Pub/Sub delivery, Cloud Tasks, Eventarc and Workflows, and API and Firebase boundaries.",
      links: [L("Pub/Sub documentation", `${G}/pubsub/docs`)],
      topics: [
        { key: "gcp-pubsub-reliability", title: "Reliable Pub/Sub delivery, retries and dead letters", hours: 3.5, goal: "Trace a message from publish to acknowledgement, add a dead-letter topic and make the subscriber idempotent.", subtopics: ["Publish and subscribe with pull and push", "Set acknowledgement deadlines and retries", "Route failures to a dead-letter topic", "Write an idempotent handler", "Use ordering keys when order matters"], links: [L("Pub/Sub overview", `${G}/pubsub/docs/overview`), L("Dead-letter topics", `${G}/pubsub/docs/dead-letter-topics`), L("Pub/Sub emulator", `${G}/pubsub/docs/emulator`)] },
        { key: "gcp-tasks-eventarc-workflows", title: "Cloud Tasks, Eventarc, Workflows or Cloud Scheduler", hours: 2.5, goal: "Place a retryable job, an event fan-out and a multi-step orchestration in Cloud Tasks, Eventarc, Workflows or Cloud Scheduler.", subtopics: ["Queue retryable work with Cloud Tasks", "Fan out events with Eventarc", "Orchestrate steps with Workflows", "Run on a schedule with Cloud Scheduler", "Pick one per scenario"], links: [L("Choose Pub/Sub or Cloud Tasks", `${G}/pubsub/docs/choosing-pubsub-or-cloud-tasks`), L("Workflows overview", `${G}/workflows/docs/overview`), L("Cloud Scheduler overview", `${G}/scheduler/docs/overview`)] },
        { key: "gcp-api-and-firebase", title: "Where API Gateway, Apigee and Firebase fit on Google Cloud", hours: 2, goal: "Choose between API Gateway and Apigee for an API, explain where Firebase fits, and separate Google Workspace administration from cloud work.", subtopics: ["Compare API Gateway and Apigee", "Secure an API with keys or JWTs", "Place Firebase in app development", "Separate Workspace admin from Google Cloud"], links: [L("API Gateway overview", `${G}/api-gateway/docs/about-api-gateway`), L("Apigee overview", `${G}/apigee/docs/api-platform/get-started/what-apigee`), L("Firebase documentation", "https://firebase.google.com/docs")] },
      ],
    },
    {
      key: "gcp-data-engineering",
      title: "Warehouses, pipelines and reporting",
      summary: "Intermediate. Practical BigQuery, batch and streaming pipeline options, and analytics governance through to BI.",
      links: [L("Invicly: SQL & PostgreSQL", "/learn/paths/sql-postgresql/"), L("BigQuery documentation", `${G}/bigquery/docs`)],
      topics: [
        { key: "gcp-bigquery-practical", title: "Load and query data in BigQuery with cost controls", hours: 3, goal: "Load a small dataset into a partitioned, clustered table and preview query cost before running it.", subtopics: ["Load a CSV into a dataset", "Partition and cluster a table", "Dry-run a query to estimate bytes", "Set a maximum bytes billed limit", "Compare warehouse and OLTP access"], links: [L("Introduction to partitioned tables", `${G}/bigquery/docs/partitioned-tables`), L("Clustered tables", `${G}/bigquery/docs/clustered-tables`), L("Estimate and control costs", `${G}/bigquery/docs/best-practices-costs`)] },
        { key: "gcp-data-pipeline-options", title: "Choose Dataflow, managed Spark or Cloud Composer pipelines", hours: 3, goal: "Pick Dataflow, Managed Service for Apache Spark (formerly Dataproc) or Cloud Composer for a batch and a streaming scenario and design for schema change and idempotent sinks.", subtopics: ["Run a batch pipeline on Dataflow", "Process a stream from Pub/Sub", "Know when managed Spark fits", "Orchestrate with Cloud Composer", "Handle schema change and duplicate writes"], links: [L("Dataflow overview", `${G}/dataflow/docs/overview`), L("Managed Service for Apache Spark overview", `${G}/managed-spark/docs/concepts/clusters-overview`), L("Cloud Composer overview", `${G}/composer/docs/composer-3/composer-overview`)] },
        { key: "gcp-analytics-governance", title: "Govern a BigQuery dataset from source to Looker", hours: 2.5, goal: "Trace a dataset into a Looker report and cover its quality checks, access controls, lineage and region placement.", subtopics: ["Restrict access by dataset and column", "Check data quality", "Follow lineage in Knowledge Catalog", "Keep data in the right region", "Explain Looker models and explores"], links: [L("Knowledge Catalog overview", `${G}/knowledge-catalog/docs/introduction`), L("Column-level access control", `${G}/bigquery/docs/column-level-security-intro`), L("Looker documentation", `${G}/looker/docs`)] },
      ],
    },
    {
      key: "gcp-infrastructure-delivery",
      title: "Ship and roll back",
      summary: "Advanced. Terraform with remote state, container delivery with Cloud Build, and progressive rollouts with safe migrations.",
      links: [L("Invicly: Git, GitHub & GitHub Actions", "/learn/paths/github-actions/"), L("Terraform on Google Cloud", `${G}/docs/terraform`)],
      topics: [
        { key: "gcp-terraform-state", title: "Terraform on Google Cloud with remote state and modules", hours: 3.5, goal: "Provision resources with the Google provider, variables and modules, keep state in a locked bucket, and review a plan per environment.", subtopics: ["Configure the Google provider", "Store state in a Cloud Storage backend", "Split code into modules", "Separate dev and prod environments", "Review the plan before apply"], links: [L("Terraform on Google Cloud", `${G}/docs/terraform`), L("Store Terraform state in Cloud Storage", `${G}/docs/terraform/resource-management/store-state`), L("Google provider documentation", "https://registry.terraform.io/providers/hashicorp/google/latest/docs")] },
        { key: "gcp-cloud-build-deploy", title: "Build and promote containers with Cloud Build and Cloud Deploy", hours: 3, goal: "Build an image with Cloud Build, promote it with Cloud Deploy, and compare a keyless GitHub Actions pipeline with a rollback path.", subtopics: ["Write a cloudbuild.yaml", "Push to Artifact Registry", "Promote through Cloud Deploy targets", "Deploy from GitHub Actions with federation", "Roll back to a previous release"], links: [L("Cloud Build overview", `${G}/build/docs/overview`), L("Cloud Deploy overview", `${G}/deploy/docs/overview`), L("google-github-actions/auth", "https://github.com/google-github-actions/auth")] },
        { key: "gcp-progressive-rollout", title: "Progressive Cloud Run rollouts and safe migrations", hours: 3, goal: "Smoke-test a tagged Cloud Run revision, shift traffic gradually, watch release metrics and order schema migrations so rollback stays safe.", subtopics: ["Deploy a revision with no traffic", "Smoke-test through a revision tag", "Split traffic gradually", "Watch error rate and latency", "Expand, migrate, then contract the schema"], links: [L("Rollbacks, gradual rollouts and traffic migration", `${G}/run/docs/rollouts-rollbacks-traffic-migration`)] },
      ],
    },
    {
      key: "gcp-operations",
      title: "Reliability, security and cost",
      summary: "Advanced. Observability and SLOs, security posture with audit logs and VPC Service Controls, and resilience and FinOps.",
      links: [L("Google Cloud Observability", `${G}/stackdriver/docs`)],
      topics: [
        { key: "gcp-observability-slo", title: "Cloud Logging, Monitoring and SLOs on Google Cloud", hours: 3.5, goal: "Query logs, chart metrics, follow a trace and define a latency and availability SLO with an error-budget alert.", subtopics: ["Query logs in Logs Explorer", "Chart metrics and build a dashboard", "Follow a request in Cloud Trace", "Define SLIs and an SLO", "Alert on error-budget burn"], links: [L("Cloud Logging overview", `${G}/logging/docs/overview`), L("Service monitoring and SLOs", `${G}/stackdriver/docs/solutions/slo-monitoring`), L("Cloud Trace overview", `${G}/trace/docs/overview`)] },
        { key: "gcp-security-posture", title: "Audit Logs, Security Command Center and VPC Service Controls", hours: 3, goal: "Read audit logs, triage a Security Command Center finding and diagnose a synthetic request blocked by VPC Service Controls.", subtopics: ["Read Admin Activity and Data Access logs", "Triage a Security Command Center finding", "Explain service perimeters", "Diagnose a perimeter denial", "Know where IAM ends and perimeters begin"], links: [L("Cloud Audit Logs overview", `${G}/logging/docs/audit`), L("Security Command Center overview", `${G}/security-command-center/docs/security-command-center-overview`), L("VPC Service Controls overview", `${G}/vpc-service-controls/docs/overview`)] },
        { key: "gcp-resilience-and-finops", title: "Google Cloud resilience, recovery drills and FinOps", hours: 3, goal: "Choose backup and zonal or regional designs from RPO and RTO, run a recovery drill and cut spend from autoscaling, egress and logs.", subtopics: ["Compare multi-zone and multi-region designs", "Set RPO and RTO and test a restore", "Find egress and log retention costs", "Export billing data to BigQuery", "Tune autoscaling floors"], links: [L("Disaster recovery planning guide", `${G}/architecture/dr-scenarios-planning-guide`), L("Export Cloud Billing data to BigQuery", `${G}/billing/docs/how-to/export-data-bigquery`), L("Google Cloud pricing calculator", "https://cloud.google.com/products/calculator")] },
      ],
    },
    {
      key: "gcp-ai-platform",
      title: "ML, generative AI and runtime choice",
      summary: "Advanced. Managed ML and Gemini model access on Gemini Enterprise Agent Platform (the evolution of Vertex AI), grounding and managed agent hosting.",
      links: [L("Invicly: Google ADK with Python for AI Agents", "/learn/paths/google-adk-python-agents/"), L("Invicly: AI Engineering with Python", "/learn/paths/ai-engineering-python/")],
      topics: [
        { key: "gcp-managed-ml", title: "Managed ML on Google Cloud: training, serving and experiments", hours: 3, goal: "Choose between Agent Platform (formerly Vertex AI) training, Model Registry, endpoints and pipelines, or BigQuery ML, for a given ML task.", subtopics: ["Compare AutoML and custom training", "Version models in Model Registry", "Serve a model on an endpoint", "Track experiments and automate pipelines", "Know when BigQuery ML is enough"], links: [L("Machine learning on Agent Platform", `${G}/gemini-enterprise-agent-platform/machine-learning`), L("BigQuery ML introduction", `${G}/bigquery/docs/bqml-introduction`)] },
        { key: "gcp-gemini-and-agent-platform", title: "Gemini models, grounding and agent hosting on Google Cloud", hours: 3, goal: "Call a Gemini model on Gemini Enterprise Agent Platform with a service account, ground answers in your data and pick a managed agent runtime within data boundaries.", subtopics: ["Call Gemini with ADC", "Ground responses with RAG Engine or Vector Search", "Host an agent on Agent Runtime", "Keep data in region and out of training", "Continue with the ADK path"], links: [L("Agent Platform overview", `${G}/gemini-enterprise-agent-platform/overview`), L("Models on Agent Platform", `${G}/gemini-enterprise-agent-platform/models`), L("Agent Development Kit", "https://adk.dev/")] },
      ],
    },
    {
      key: "gcp-cloud-capstone",
      title: "Operate an event-driven app",
      summary: "Advanced. Design, deploy and operate an event-driven order service, then tear it down. Optional follow-ons: Associate Cloud Engineer and Professional Cloud Architect.",
      links: [L("Google Cloud certifications", "https://cloud.google.com/learn/certification"), L("Google Cloud Architecture Center", `${G}/architecture`)],
      topics: [
        { key: "gcp-capstone-architecture", title: "Google Cloud capstone: design the event-driven order service", hours: 5, goal: "Produce a project and identity map, request and event diagrams, a failure plan, a budget and an RPO and RTO for the order service.", subtopics: ["Map projects and service identities", "Draw request and event flows", "Plan retries, dead letters and replay", "Set budget and teardown inventory", "Define RPO, RTO and an SLO"], links: [L("Google Cloud Architecture Framework", `${G}/architecture/framework`)] },
        { key: "gcp-capstone-delivery", title: "Google Cloud capstone: deploy Cloud Run and Pub/Sub with Terraform", hours: 9, goal: "Deploy an authenticated producer and consumer on Cloud Run with Pub/Sub using Terraform, and add Cloud Storage or BigQuery persistence.", subtopics: ["Run the flow locally with the Pub/Sub emulator", "Write the Terraform for both services", "Grant each service account one role", "Wire a push subscription to the consumer", "Persist events to Cloud Storage or BigQuery"], links: [L("Use Pub/Sub with Cloud Run", `${G}/run/docs/tutorials/pubsub`)] },
        { key: "gcp-capstone-operations", title: "Google Cloud capstone: verify, recover and tear down", hours: 6, goal: "Verify a release, handle duplicates, run one failure drill with rollback or replay, review IAM and cost, and tear everything down.", subtopics: ["Verify with logs and a BigQuery query", "Prove duplicate handling", "Drill a failure and replay dead letters", "Roll back a revision", "Review IAM and cost, then destroy"], links: [L("Replay and purge messages with seek", `${G}/pubsub/docs/replay-overview`)] },
      ],
    },
  ],
};

export default path;
