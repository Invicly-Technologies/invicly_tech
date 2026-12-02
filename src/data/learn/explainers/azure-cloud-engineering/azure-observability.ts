import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-observability/azure-monitor-workflow": {
    summary:
      "Azure Monitor is the umbrella service that collects metrics, logs and traces from Azure resources and your own code. Resources send platform logs to a Log Analytics workspace through diagnostic settings, and Application Insights records requests, dependencies and exceptions from the app into the same workspace. You then ask questions with KQL (Kusto Query Language) and turn the useful answers into alert rules.",
    analogy:
      "Metrics are the car's dashboard gauges, logs are the mechanic's notebook and traces are the dashcam recording of one trip.",
    visuals: [
      {
        type: "flow",
        title: "From a symptom to an alert",
        steps: [
          { label: "Collect", detail: "Diagnostic settings and Application Insights send data to a workspace" },
          { label: "Notice", detail: "A metric chart shows failed requests rising" },
          { label: "Query", detail: "KQL narrows it to one operation and one dependency" },
          { label: "Correlate", detail: "The operation ID links the request to the failing database call" },
          { label: "Alert", detail: "An alert rule fires an action group next time" },
        ],
      },
      {
        type: "compare",
        title: "Three kinds of telemetry",
        columns: [
          { title: "Metrics", points: ["Numbers over time", "Cheap and near real time", "Good for alerts on thresholds", "Little context about why"] },
          { title: "Logs", points: ["Structured records with many fields", "Queried with KQL", "Explain what happened", "Cost grows with volume"] },
          { title: "Traces", points: ["One request across services", "Spans share an operation ID", "Show where time was spent", "Come from app instrumentation"] },
        ],
      },
    ],
    keyPoints: [
      "Platform metrics are collected automatically; resource logs need a diagnostic setting before anything is stored.",
      "Application Insights should be workspace-based so app data lands in Log Analytics next to resource logs.",
      "The Azure Monitor OpenTelemetry Distro instruments Python, .NET, Java and Node.js apps with a connection string.",
      "Every request gets an operation ID that ties together its dependencies, traces and exceptions.",
      "Alert on symptoms users feel, such as failure rate or latency, and send them to an action group.",
    ],
    terms: [
      { term: "Log Analytics workspace", meaning: "The store where Azure Monitor logs live and where KQL queries run." },
      { term: "Diagnostic setting", meaning: "A rule on a resource that sends its logs and metrics to a destination." },
      { term: "Application Insights", meaning: "The application performance part of Azure Monitor for requests, dependencies and exceptions." },
      { term: "KQL", meaning: "Kusto Query Language: a read-only pipeline language for filtering and summarising data." },
      { term: "Action group", meaning: "A reusable list of who or what to notify when an alert fires." },
      { term: "Operation ID", meaning: "The shared trace ID that links all telemetry from one request." },
    ],
    example: {
      lang: "kusto",
      code: "AppRequests\n| where TimeGenerated > ago(1h)\n| summarize total = count(),\n            failed = countif(Success == false),\n            p95_ms = percentile(DurationMs, 95)\n  by bin(TimeGenerated, 5m), Name\n| extend failure_rate = round(100.0 * failed / total, 1)\n| order by TimeGenerated desc",
      caption: "Failure rate and 95th percentile latency per operation, in 5-minute buckets.",
    },
    pitfalls: [
      "Expecting resource logs to appear without creating a diagnostic setting first.",
      "Alerting on every error log line instead of a rate, which floods people with noise.",
      "Sending everything at full verbosity and discovering the ingestion bill a month later.",
    ],
    check: [
      { q: "Why do metrics alone rarely explain an incident?", a: "They show that something changed, such as failures rising, but not which request, dependency or error caused it. Logs and traces give that context." },
      { q: "Which field lets you follow one request from the API into the database call?", a: "The operation ID (OperationId in workspace tables), which Application Insights sets on every related record." },
      { q: "What must exist before a storage account's resource logs can be queried?", a: "A diagnostic setting that sends those log categories to a Log Analytics workspace." },
    ],
  },

  "azure-observability/azure-security-operations": {
    summary:
      "Key Vault stores secrets, keys and certificates so apps fetch them at run time with a managed identity instead of keeping them in code. Microsoft Defender for Cloud checks your configuration against a security benchmark, shows a secure score with recommendations, and with paid plans raises alerts about attacks on running workloads. A SIEM such as Microsoft Sentinel sits above both and correlates signals from many sources.",
    analogy:
      "Key Vault is the safe, posture recommendations are the building inspector's report, and security alerts are the burglar alarm.",
    visuals: [
      {
        type: "layers",
        title: "Where each security tool sits",
        layers: [
          { label: "SIEM (Microsoft Sentinel)", detail: "Collects and correlates signals across clouds, identities and devices" },
          { label: "Workload protection alerts", detail: "Paid Defender plans detect suspicious activity on servers, storage, containers" },
          { label: "Posture management", detail: "Secure score and recommendations against the Microsoft cloud security benchmark" },
          { label: "Secrets and keys", detail: "Key Vault with RBAC, soft delete and managed identity access" },
          { label: "Resources", detail: "Container Apps, storage, databases, virtual machines" },
        ],
      },
    ],
    keyPoints: [
      "Use the Azure RBAC permission model on Key Vault and grant apps the narrow Key Vault Secrets User role.",
      "Soft delete is always on for Key Vault; turn on purge protection for production vaults.",
      "Foundational CSPM (secure score and recommendations) is free; Defender CSPM and workload protection plans are paid.",
      "Posture says what could go wrong; alerts say something may be going wrong now.",
      "Triage means confirm, scope, contain, then fix the cause and record what you learned.",
    ],
    terms: [
      { term: "Key Vault", meaning: "Managed service for storing secrets, encryption keys and certificates." },
      { term: "Secure score", meaning: "Defender for Cloud's percentage measure of how many recommendations you meet." },
      { term: "Recommendation", meaning: "A specific configuration fix, such as disabling public access to a storage account." },
      { term: "Security alert", meaning: "A detection of possibly malicious activity on a protected resource." },
      { term: "SIEM", meaning: "Security information and event management: central log correlation and incident handling." },
      { term: "Purge protection", meaning: "Stops anyone permanently deleting a soft-deleted vault or secret before retention ends." },
    ],
    example: {
      lang: "bash",
      code: "az keyvault create -g rg-lab -n kv-contoso-lab01 -l westeurope \\\n  --enable-rbac-authorization true\naz keyvault secret set --vault-name kv-contoso-lab01 \\\n  --name DbPassword --value \"<placeholder-not-real>\"\n# let the app's managed identity read secrets, nothing more\naz role assignment create --role \"Key Vault Secrets User\" \\\n  --assignee-object-id <app-principal-id> \\\n  --assignee-principal-type ServicePrincipal \\\n  --scope $(az keyvault show -n kv-contoso-lab01 --query id -o tsv)",
      caption: "Create a vault, store a placeholder secret and give one identity read-only access.",
    },
    pitfalls: [
      "Giving the app Key Vault Administrator or Contributor when it only needs to read secrets.",
      "Chasing secure score points instead of fixing the recommendations that protect real exposure first.",
      "Closing an alert as a false positive without writing down why, so the next person repeats the work.",
    ],
    check: [
      { q: "What is the difference between a recommendation and a security alert?", a: "A recommendation is a weak configuration that could be exploited; an alert is a detection of suspicious activity that may be happening." },
      { q: "Which role should an app's managed identity get to read secrets?", a: "Key Vault Secrets User, scoped to the vault (or even a single secret)." },
      { q: "Where does a SIEM fit compared with Defender for Cloud?", a: "Defender for Cloud protects Azure and hybrid workloads; a SIEM collects its alerts plus identity, endpoint and other logs to correlate incidents across everything." },
    ],
  },

  "azure-observability/azure-cost-optimization": {
    summary:
      "Cost optimisation starts with attribution: you cannot cut what you cannot assign to an owner. Cost Management breaks spend down by subscription, resource group, service and tag, so you can find idle resources, heavy egress, oversized log ingestion and autoscale floors set too high. Only after trimming waste should you commit to reservations or a savings plan for the steady baseline that remains.",
    analogy:
      "Read the itemised bill before you sign a phone contract: first cancel what you do not use, then commit to the plan that fits what is left.",
    visuals: [
      {
        type: "cycle",
        title: "The cost review loop",
        steps: [
          { label: "Attribute", detail: "Tag resources and group cost by tag and resource" },
          { label: "Find waste", detail: "Idle resources, egress, log volume, oversized tiers" },
          { label: "Fix", detail: "Delete, resize, lower floors, shorten retention" },
          { label: "Commit", detail: "Reserve or commit only the steady baseline" },
          { label: "Watch", detail: "Budgets and anomaly alerts catch drift" },
        ],
      },
    ],
    keyPoints: [
      "Tags only appear on cost from the day they are applied; tag at creation time with policy.",
      "Stopped virtual machines still bill for compute unless they are deallocated; disks and public IPs bill until deleted.",
      "Data out of Azure to the internet and between regions costs money; data in is free.",
      "Log Analytics bills mainly by ingested gigabytes, so filter what you collect before shortening retention.",
      "Reservations fit one resource type in one region; savings plans trade some discount for flexibility across compute.",
    ],
    terms: [
      { term: "Cost analysis", meaning: "The Cost Management view that groups and filters spend by scope, service and tag." },
      { term: "Egress", meaning: "Data leaving an Azure region, to the internet or another region; it is charged." },
      { term: "Autoscale floor", meaning: "The minimum instance or replica count that runs even with no traffic." },
      { term: "Reservation", meaning: "A one or three year commitment to a specific resource type and region for a lower price." },
      { term: "Savings plan for compute", meaning: "A one or three year hourly spend commitment that applies across eligible compute services." },
      { term: "Azure Advisor", meaning: "Free service that suggests cost, reliability and security fixes, such as idle VMs." },
    ],
    example: {
      lang: "bash",
      code: "# unattached managed disks (still billed every month)\naz disk list --query \"[?diskState=='Unattached'].{name:name, rg:resourceGroup, gb:diskSizeGb}\" -o table\n# public IPs not attached to anything\naz network public-ip list --query \"[?ipConfiguration==null].{name:name, rg:resourceGroup}\" -o table\n# VMs that are stopped but not deallocated\naz vm list -d --query \"[?powerState=='VM stopped'].{name:name, rg:resourceGroup}\" -o table\n# Advisor cost recommendations\naz advisor recommendation list --category Cost -o table",
      caption: "Four quick read-only checks for common idle spend.",
    },
    pitfalls: [
      "Buying a three year reservation before right-sizing, which locks in the waste.",
      "Shortening log retention while ingestion, the larger cost, stays unchanged.",
      "Setting every environment's minimum replicas to production values, so dev pays for idle capacity.",
    ],
    check: [
      { q: "Why might cost by tag show a large untagged amount?", a: "Some resources were never tagged, or were tagged later; tags only apply to usage from the time they are added." },
      { q: "A VM shows Stopped in the CLI. Is it still costing compute?", a: "Yes, if it was stopped from inside the OS. Only Stopped (deallocated) releases the compute charge." },
      { q: "When would you choose a savings plan over a reservation?", a: "When the steady compute spend may move between VM sizes, regions or services, so flexibility is worth a slightly smaller discount." },
    ],
  },
};

export default explainers;
