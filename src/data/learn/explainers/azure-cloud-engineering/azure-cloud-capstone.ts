import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-cloud-capstone/azure-capstone-design": {
    summary:
      "The capstone starts on paper. You design a small system: a containerised API that accepts uploads, a worker that processes them, a storage account for blobs and a queue, and one managed identity per app. The design names every service and tier, every identity and its roles, the budget, the teardown list, and the recovery targets, so you can deploy it and later judge whether it met them.",
    analogy:
      "It is the building plan you hand the inspector before anyone pours concrete: rooms, doors, keys, budget and fire exits are all on it.",
    visuals: [
      {
        type: "layers",
        title: "Request path and identity boundaries",
        layers: [
          { label: "Client", detail: "Calls the API at its azurecontainerapps.io HTTPS address" },
          { label: "Container Apps ingress", detail: "Public HTTPS for the API only; the worker has no ingress" },
          { label: "API container (id-api)", detail: "Writes blobs to uploads, puts a message on the jobs queue" },
          { label: "Worker container (id-worker)", detail: "Reads the queue and uploads, writes results" },
          { label: "Storage account", detail: "Containers uploads and results, queue jobs; shared keys off" },
          { label: "Monitoring", detail: "Log Analytics workspace and Application Insights" },
        ],
      },
      {
        type: "compare",
        title: "Deployable minimum and optional expansion",
        columns: [
          { title: "Minimum (build this)", points: ["Container Apps environment with API and worker", "Container registry for the images", "Storage account: blobs and a queue", "Two user-assigned managed identities", "Log Analytics, Application Insights, budget alert"] },
          { title: "Optional expansion", points: ["Azure Database for PostgreSQL flexible server for job records", "Service Bus queue with dead-lettering instead of Storage queue", "Private endpoints and a VNet-integrated environment", "Entra authentication for the database"] },
        ],
      },
    ],
    keyPoints: [
      "Draw the request path and mark where each identity's permissions start and stop.",
      "Pick the cheapest tier that proves the design, and write down what would change for production.",
      "Write the teardown inventory before you deploy, including things outside the resource group.",
      "Set RPO and RTO per component: code and infrastructure rebuild from Git; data needs backups.",
      "One identity per app, with data roles scoped to the storage account, not the subscription.",
    ],
    terms: [
      { term: "Identity boundary", meaning: "The edge of what one identity can reach; crossing it needs another role assignment." },
      { term: "RPO", meaning: "Recovery point objective: how much recent data you can afford to lose, measured in time." },
      { term: "RTO", meaning: "Recovery time objective: how long the service may be down before it is restored." },
      { term: "Teardown inventory", meaning: "The list of everything the project creates, so cleanup can be checked line by line." },
      { term: "Least privilege", meaning: "Giving each identity only the roles and scope it needs for its job." },
    ],
    pitfalls: [
      "Designing for production scale (zones, premium tiers, private endpoints everywhere) and blowing the lab budget.",
      "Giving both apps one shared identity with Contributor, which hides who did what and grants too much.",
      "Leaving Entra objects such as the deploy app registration off the teardown list.",
    ],
    check: [
      { q: "Why does the worker have no ingress?", a: "It only pulls work from the queue, so exposing it to the internet adds attack surface and no value." },
      { q: "Which part of the system has a real RPO and which can simply be rebuilt?", a: "The blobs and any database hold data and need backups; the apps and infrastructure rebuild from Git and Bicep." },
      { q: "Which role does the API identity need on the storage account to upload files?", a: "Storage Blob Data Contributor, plus Storage Queue Data Message Sender to enqueue jobs." },
    ],
  },

  "azure-cloud-capstone/azure-capstone-deploy": {
    summary:
      "Now you turn the design into code. Bicep modules create the monitoring workspace, registry, storage, identities, role assignments and the two container apps. A GitHub Actions workflow signs in to Azure with workload identity federation, so no secret is stored, previews the change with what-if, deploys, builds the image and rolls out a new revision.",
    visuals: [
      {
        type: "flow",
        title: "From git push to a running revision",
        steps: [
          { label: "Push to main", detail: "Workflow starts in the production environment" },
          { label: "OIDC sign-in", detail: "azure/login exchanges a GitHub token for an Entra token" },
          { label: "What-if", detail: "az deployment group what-if shows planned changes" },
          { label: "Deploy Bicep", detail: "Identities, storage, roles, environment, apps" },
          { label: "Build and push image", detail: "Tagged with the commit SHA in the registry" },
          { label: "Update apps", detail: "New revision; smoke test /healthz" },
        ],
      },
      {
        type: "tree",
        title: "Bicep module layout",
        root: "main.bicep",
        children: [
          { label: "monitoring.bicep", children: ["Log Analytics workspace", "Application Insights"] },
          { label: "storage.bicep", children: ["Storage account", "uploads and results containers", "jobs queue"] },
          { label: "identity.bicep", children: ["id-api", "id-worker", "Role assignments"] },
          { label: "registry.bicep", children: ["Container registry, admin user off", "AcrPull for both identities"] },
          { label: "apps.bicep", children: ["Container Apps environment", "ca-api with ingress", "ca-worker without ingress"] },
        ],
      },
    ],
    keyPoints: [
      "Pass outputs between modules (IDs, endpoints) instead of hard-coding names.",
      "The deploy identity gets Contributor on one resource group plus a constrained right to assign roles.",
      "Settings such as STORAGE_ACCOUNT_URL and AZURE_CLIENT_ID are configuration, not secrets.",
      "Run what-if before every deploy and keep its output as evidence.",
      "Do each core step once in the Portal and once with the CLI so you can operate either way.",
    ],
    terms: [
      { term: "Workload identity federation", meaning: "Trusting tokens from GitHub so a workflow signs in to Entra without a stored secret." },
      { term: "Federated credential", meaning: "The trust record on an identity naming the issuer and the exact repo and environment." },
      { term: "Module", meaning: "A Bicep file called from another, with its own parameters and outputs." },
      { term: "What-if", meaning: "A dry run that lists resources Bicep would create, change or delete." },
      { term: "Revision", meaning: "An immutable snapshot of a container app's image and settings." },
    ],
    example: {
      lang: "bicep",
      code: "resource blobRole 'Microsoft.Authorization/roleAssignments@2022-04-01' = {\n  name: guid(storage.id, apiIdentity.id, 'blob-contributor')\n  scope: storage\n  properties: {\n    // Storage Blob Data Contributor\n    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'ba92f5b4-2d11-453d-a403-e96b0029c9fe')\n    principalId: apiIdentity.properties.principalId\n    principalType: 'ServicePrincipal'\n  }\n}",
      caption: "A role assignment scoped to the storage account, with a stable name so redeploys do not duplicate it.",
    },
    pitfalls: [
      "Giving the deploy identity Owner on the subscription because role assignments failed with Contributor.",
      "Using the registry admin user or a storage key in app settings instead of the managed identities.",
      "Starting the app before its role assignments have propagated and treating the first 403 as a bug.",
    ],
    check: [
      { q: "What does the federated credential's subject restrict?", a: "Which repository, and which branch or environment, may exchange its token for the identity." },
      { q: "Why can't Contributor alone deploy this template?", a: "The template creates role assignments, which need Microsoft.Authorization write permission that Contributor lacks." },
      { q: "What tells the Azure SDK which user-assigned identity to use?", a: "The AZURE_CLIENT_ID environment variable set to that identity's client ID." },
    ],
  },

  "azure-cloud-capstone/azure-capstone-operate": {
    summary:
      "The last milestone proves you can run what you built. You show health and log evidence, inject a failure and find its cause with a KQL query, roll back or restore, then delete everything and prove it is gone. You finish with a short Well-Architected design review that compares what happened with what you planned.",
    visuals: [
      {
        type: "cycle",
        title: "The operate loop you demonstrate",
        steps: [
          { label: "Observe", detail: "Health endpoint, metrics and request logs look normal" },
          { label: "Break", detail: "Remove the worker's queue role or ship a bad image" },
          { label: "Diagnose", detail: "KQL shows failures, the trace shows a 403" },
          { label: "Recover", detail: "Roll back the revision or restore the blob" },
          { label: "Review", detail: "Record timings against RPO, RTO and the design" },
        ],
      },
    ],
    keyPoints: [
      "Evidence means screenshots or command output with timestamps, not a statement that it worked.",
      "One KQL query over AppRequests should show the failure rate rise and fall.",
      "Rollback for code is moving traffic to the last good revision; for data it is a restore.",
      "Cleanup is only done when az group exists returns false and the non-group items are gone too.",
      "The review covers all five Well-Architected pillars and lists what you would change next.",
    ],
    terms: [
      { term: "Injected failure", meaning: "A deliberate, reversible fault used to practise detection and recovery." },
      { term: "KQL", meaning: "Kusto Query Language, used to query Log Analytics and Application Insights data." },
      { term: "Soft delete", meaning: "A retention window in which deleted blobs or containers can be undeleted." },
      { term: "Well-Architected pillars", meaning: "Reliability, security, cost optimisation, operational excellence and performance efficiency." },
    ],
    example: {
      lang: "kusto",
      code: "AppRequests\n| where TimeGenerated > ago(2h)\n| where AppRoleName == \"ca-api\"\n| summarize total = count(), failed = countif(Success == false),\n            p95_ms = percentile(DurationMs, 95) by bin(TimeGenerated, 5m)\n| extend failure_pct = round(100.0 * failed / total, 1)\n| order by TimeGenerated asc",
      caption: "Failure rate and latency in five-minute bins; the injected fault shows as a spike.",
    },
    pitfalls: [
      "Injecting a failure you cannot undo, such as deleting the storage account without soft delete.",
      "Deleting the resource group and forgetting the federated identity, budget and subscription-level deployments.",
      "Writing the review from memory instead of from the timings and evidence you captured.",
    ],
    check: [
      { q: "The worker logs show 403 AuthorizationPermissionMismatch on the queue. What is the likely cause?", a: "The worker identity lost or never had its queue data role, such as Storage Queue Data Message Processor." },
      { q: "How do you roll back a bad API image fastest?", a: "Send all traffic to the previous healthy revision, then fix forward in Git." },
      { q: "What does az group exists --name rg-capstone-dev prove after cleanup?", a: "That the resource group is gone when it prints false; it does not prove Entra or subscription-level items are gone." },
    ],
  },
};

export default explainers;
