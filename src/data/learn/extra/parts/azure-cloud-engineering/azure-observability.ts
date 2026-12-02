import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-observability/azure-monitor-workflow": {
    plain: [
      "When an app misbehaves in the cloud you cannot walk over and look at the server. You need the system to tell you what happened. Azure Monitor is the Azure service that collects that information: numbers over time (metrics), detailed records (logs) and the path of single requests through your services (traces).",
      "Azure collects basic metrics for most resources by itself, such as CPU or request counts. Detailed logs are different. You must switch them on with a diagnostic setting, which is a small rule on each resource that says which logs to send and where. The usual destination is a Log Analytics workspace, a store built for searching logs.",
      "Your own code needs instrumentation too. Application Insights, part of Azure Monitor, records each incoming request, each call your code makes to a database or another API, and each exception. You add it with a small library and a connection string. Its data goes into the same workspace as the resource logs.",
      "To ask questions you write KQL, the Kusto Query Language. A query reads like a pipeline: start with a table, then filter, then group, then sort. When a query reliably spots a real problem, such as too many failed requests, you save it as an alert rule so Azure tells you next time instead of a customer.",
    ],
    deepDive: [
      {
        heading: "Diagnostic settings: getting resource logs in",
        body: "Each Azure resource offers log categories, such as storage read and write operations or Container Apps console output. Nothing is kept until you create a diagnostic setting that picks categories and a destination: a Log Analytics workspace for querying, a storage account for cheap archiving, or Event Hubs for streaming to another tool. A resource can have several settings. The allLogs category group is convenient but can be noisy and expensive on busy resources, so choose categories on purpose. Assign the built-in diagnostic policies at a management group to make this automatic for new resources. The activity log, which records control-plane actions like creating or deleting resources, is subscription-level and also needs its own diagnostic setting to reach the workspace.",
        bullets: ["Workspace: query with KQL and alert", "Storage account: cheap long-term archive", "Event Hubs: stream to a third-party SIEM", "Activity log: who changed what, needs its own setting"],
      },
      {
        heading: "Instrumenting the app with Application Insights",
        body: "Create a workspace-based Application Insights resource and copy its connection string. In code, the Azure Monitor OpenTelemetry Distro does most of the work: in Python, install azure-monitor-opentelemetry and call configure_azure_monitor() once at start-up. It automatically records incoming HTTP requests for common frameworks, outgoing HTTP and database calls, logs and exceptions. Pass the connection string through the APPLICATIONINSIGHTS_CONNECTION_STRING setting, never in source code. Set a cloud role name per service so the application map shows the API and the worker as separate boxes. In the workspace, the data appears in tables such as AppRequests, AppDependencies, AppTraces and AppExceptions.",
        bullets: ["One Application Insights resource per environment", "Connection string from app settings, not code", "Role name per service for the application map", "Sampling reduces volume on busy apps"],
      },
      {
        heading: "Reading a KQL query",
        body: "KQL is read-only and flows top to bottom. Each line after the table name starts with a pipe and an operator. where filters rows, project picks columns, extend adds calculated columns, summarize groups rows and aggregates them with functions like count(), avg() and percentile(), and order by sorts. bin(TimeGenerated, 5m) rounds timestamps into buckets, which turns raw events into a time series you can chart. Always filter on time first, because it makes queries faster and cheaper. join combines two tables on a shared column, which is how you link requests to dependencies by OperationId. Start small, run often, and add one line at a time.",
        visual: {
          type: "flow",
          title: "How a KQL pipeline narrows data",
          steps: [
            { label: "AppDependencies", detail: "Every outgoing call in the workspace" },
            { label: "where TimeGenerated > ago(1h)", detail: "Only the last hour" },
            { label: "where Success == false", detail: "Only failed calls" },
            { label: "summarize count() by Target", detail: "Failures per downstream system" },
            { label: "order by count_ desc", detail: "Worst target first" },
          ],
        },
      },
      {
        heading: "Alert rules that people trust",
        body: "An alert rule has a scope (what to watch), a condition (a metric threshold or a log query result), an evaluation frequency and window, a severity, and one or more action groups that say who to notify by email, SMS, push, webhook or a runbook. Metric alerts are fast and cheap for simple thresholds. Log search alerts run a KQL query on a schedule and suit conditions like failure rate above 5 percent over 10 minutes. Good alerts describe user pain, include a runbook link in the description, and fire rarely enough that people still read them. Each alert should have an owner and a clear first action.",
        bullets: ["Metric alert: threshold on a number", "Log search alert: scheduled KQL query", "Action group: who and how to notify", "Severity 0 is critical, 4 is verbose"],
      },
      {
        heading: "Correlating one request across services",
        body: "When the API receives a request, Application Insights starts a trace with an operation ID. Outgoing HTTP calls carry a W3C traceparent header, so the next service joins the same trace. Its request and dependency records share the operation ID, with a parent ID showing who called whom. In the portal, the end-to-end transaction view draws this as a timeline. In KQL, filter every App table by the same OperationId. Messages through Service Bus can keep the trace too when both sides use supported SDKs. This is how you move from a slow request to the exact database call that was slow.",
        visual: {
          type: "sequence",
          title: "One trace across two services",
          actors: ["Browser", "API", "Worker API", "PostgreSQL"],
          messages: [
            { from: 0, to: 1, label: "GET /orders (new operation ID)" },
            { from: 1, to: 2, label: "HTTP call with traceparent header" },
            { from: 2, to: 3, label: "SQL query, recorded as dependency" },
            { from: 3, to: 2, label: "Result after 2.4 s" },
            { from: 2, to: 1, label: "200 OK, same operation ID" },
            { from: 1, to: 0, label: "Slow response, trace shows why" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Where telemetry lands in the workspace",
        root: "Log Analytics workspace",
        children: [
          { label: "Application Insights", children: ["AppRequests", "AppDependencies", "AppTraces", "AppExceptions"] },
          { label: "Resource logs", children: ["Resource-specific tables per service", "AzureDiagnostics for older services"] },
          { label: "Activity log", children: ["AzureActivity: create, delete, role changes"] },
          { label: "Metrics", children: ["Platform metrics store by default", "Optional export to AzureMetrics"] },
        ],
      },
    ],
    examples: [
      {
        title: "Finding why checkout failures doubled",
        explanation: "Step 1: the Application Insights failures view shows POST /checkout failing about 8 percent of the time since 14:00. Step 2: you query AppDependencies for failed calls in that window and group by target; nearly all failures point at the payments API. Step 3: you take one OperationId and open the end-to-end view, which shows the payments call timing out after 30 seconds. Step 4: the payments API's own requests are fine, but its container restarts appear in the Container Apps system logs at 14:00, after a deployment. You roll back and failures return to normal.",
        code: {
          lang: "kusto",
          code: "AppDependencies\n| where TimeGenerated between (datetime(2026-11-30 13:30) .. datetime(2026-11-30 15:00))\n| where Success == false\n| summarize failures = count() by Target, ResultCode\n| order by failures desc",
        },
      },
      {
        title: "Turning the query into a log search alert",
        explanation: "You want a page when more than 5 percent of requests fail for 10 minutes. Step 1: write a query that returns the failure rate. Step 2: create a log search alert scoped to the workspace that runs every 5 minutes over a 10 minute window. Step 3: attach an action group that emails the on-call address and posts to a webhook. Step 4: put the runbook link in the description. Step 5: test it by pointing a staging app at a broken dependency and confirm the alert fires and then resolves. The scheduled-query command may prompt to install a CLI extension the first time.",
        code: {
          lang: "bash",
          code: "az monitor scheduled-query create -g rg-lab -n checkout-failure-rate \\\n  --scopes <workspace-resource-id> \\\n  --condition \"count 'Failed' > 20\" \\\n  --condition-query Failed=\"AppRequests | where Success == false\" \\\n  --evaluation-frequency 5m --window-size 10m --severity 2 \\\n  --action-groups <action-group-resource-id> \\\n  --description \"Runbook: https://wiki.example.com/runbooks/checkout\"",
        },
      },
    ],
    cheatSheet: [
      "Resource logs need a diagnostic setting; platform metrics are collected automatically",
      "Use workspace-based Application Insights so app and resource logs share one workspace",
      "Python: pip install azure-monitor-opentelemetry, then call configure_azure_monitor()",
      "Filter on TimeGenerated first in every KQL query",
      "summarize count() by bin(TimeGenerated, 5m) turns events into a chart",
      "OperationId links requests, dependencies, traces and exceptions from one call",
      "Alert on failure rate and latency, attach an action group and a runbook link",
    ],
    quiz: [
      {
        q: "You enabled nothing yet. Which data from a storage account can you already see in Azure Monitor?",
        options: ["Its read and write resource logs", "Its platform metrics", "Its Application Insights traces", "Its KQL query history"],
        answer: 1,
        why: "Platform metrics are collected automatically; resource logs need a diagnostic setting.",
      },
      {
        q: "Which KQL operator groups rows and calculates aggregates such as count() and percentile()?",
        options: ["extend", "project", "where", "summarize"],
        answer: 3,
        why: "summarize groups rows by the columns after by and computes aggregates for each group.",
      },
      {
        q: "How do two services end up in the same Application Insights trace?",
        options: ["They share one connection string", "They run in the same resource group", "The caller passes a traceparent header so both record the same operation ID", "They write to the same storage account"],
        answer: 2,
        why: "W3C trace context headers carry the trace ID to the next service, which records it as the operation ID.",
      },
      {
        q: "Which alert type suits 'more than 5 percent of requests failed in 10 minutes' best?",
        options: ["A log search alert running a KQL query", "An activity log alert", "A budget alert", "A service health alert"],
        answer: 0,
        why: "A rate calculated from request records is a scheduled query over logs.",
      },
      {
        q: "What does an action group define?",
        options: ["Which logs a resource sends", "Who is notified and which automated actions run when an alert fires", "Which users can read a workspace", "How long logs are retained"],
        answer: 1,
        why: "Action groups hold notification targets and actions, and many alert rules can share one.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Send a storage account's blob logs and all metrics to a Log Analytics workspace, then confirm data arrives.",
        hint: "Create a diagnostic setting on the blob service, not the account itself. Allow a few minutes before querying StorageBlobLogs.",
        solution: "az monitor diagnostic-settings create --name to-law \\\n  --resource <storage-account-id>/blobServices/default \\\n  --workspace <workspace-resource-id> \\\n  --logs '[{\"categoryGroup\":\"allLogs\",\"enabled\":true}]' \\\n  --metrics '[{\"category\":\"Transaction\",\"enabled\":true}]'\n# upload a test blob, wait about 5-10 minutes, then in the workspace:\n# StorageBlobLogs | where TimeGenerated > ago(30m) | take 10\n# cleanup: az monitor diagnostic-settings delete --name to-law --resource <same-id>",
      },
      {
        level: "medium",
        task: "Write a KQL query that shows the five slowest operations by 95th percentile latency in the last 24 hours, with request counts.",
        hint: "Use AppRequests, summarize with percentile(DurationMs, 95) and count(), then top.",
        solution: "AppRequests\n| where TimeGenerated > ago(24h)\n| summarize p95_ms = percentile(DurationMs, 95), requests = count() by Name\n| where requests > 50   // ignore rare endpoints\n| top 5 by p95_ms desc",
      },
      {
        level: "hard",
        task: "For failed requests in the last hour, list the failing dependency behind each one using OperationId, and count by request name and dependency target.",
        hint: "Filter both tables first, then join on OperationId. Use kind=inner so only requests with a failed dependency remain.",
        solution: "let failedReq = AppRequests\n  | where TimeGenerated > ago(1h) and Success == false\n  | project OperationId, RequestName = Name;\nAppDependencies\n| where TimeGenerated > ago(1h) and Success == false\n| project OperationId, Target, DependencyName = Name, ResultCode\n| join kind=inner failedReq on OperationId\n| summarize failures = count() by RequestName, Target, ResultCode\n| order by failures desc",
      },
    ],
    faq: [
      { q: "Is Azure Monitor free?", a: "Platform metrics and the activity log in the portal are free. Log ingestion into Log Analytics and Application Insights is billed per gigabyte, with a small free allowance, so a lab with a few apps costs little if you avoid verbose logging." },
      { q: "Do I need one Log Analytics workspace or many?", a: "Start with one workspace per environment or per region. Microsoft recommends as few workspaces as your access, data residency and billing needs allow, because queries across one workspace are simpler." },
      { q: "What is the difference between Application Insights and Log Analytics?", a: "Application Insights collects and visualises application telemetry. Log Analytics is the workspace store and query tool. Workspace-based Application Insights writes its data into a Log Analytics workspace." },
      { q: "Can I practise KQL without an Azure subscription?", a: "Yes. Microsoft runs a public demo Log Analytics environment and the free Azure Data Explorer help cluster with sample data, both usable from a browser with a Microsoft account." },
    ],
  },

  "azure-observability/azure-security-operations": {
    plain: [
      "Security in Azure has two everyday jobs. The first is keeping secrets safe: passwords, API keys, encryption keys and certificates. The second is noticing weak settings and attacks early. Key Vault handles the first job. Microsoft Defender for Cloud helps with the second.",
      "Key Vault is a locked store for secrets. Instead of putting a database password in your code or a config file, you put it in the vault. Your app signs in with its managed identity, an identity Azure creates and rotates for it, and reads the secret when it starts. No password ever sits in your repository.",
      "Defender for Cloud looks at your resources and compares them with a list of good practices. It gives you a secure score and a list of recommendations, such as turning off public access on a storage account. This is called posture: how exposed you are. The basic posture features are free.",
      "Paid Defender plans add alerts. These watch running workloads for signs of attack, such as unusual sign-ins to a server or someone downloading lots of blobs from a strange address. When an alert fires, someone has to triage it: decide if it is real, how far it spreads and what to do. Bigger teams also use a SIEM, a central system that joins alerts and logs from many places.",
    ],
    deepDive: [
      {
        heading: "Key Vault in practice",
        body: "A vault holds three kinds of objects. Secrets are any small strings, such as connection strings. Keys are encryption keys that never leave the vault; you ask the vault to encrypt, decrypt or sign. Certificates are TLS certificates with automatic renewal from supported issuers. Use the Azure RBAC permission model: give apps Key Vault Secrets User and give admins Key Vault Secrets Officer, scoped to one vault per app and environment. Soft delete is always on, so deleted objects can be recovered during the retention period (7 to 90 days, 90 by default). Purge protection stops anyone, even an admin, permanently deleting them early. Turn off public network access and use a private endpoint for production vaults. App Service and Container Apps can reference vault secrets directly so the app reads them as ordinary settings.",
        bullets: ["Standard tier: software-protected keys", "Premium tier: HSM-protected keys", "One vault per app per environment", "Every access is logged once diagnostics are on"],
      },
      {
        heading: "Secure score and recommendations",
        body: "Defender for Cloud's free Foundational CSPM (cloud security posture management) assesses resources against the Microsoft cloud security benchmark. Each recommendation names affected resources, a severity, and remediation steps; some offer a one-click fix. Recommendations roll up into security controls, and the secure score is the share of the possible points you have earned. Treat the score as a trend, not a target. Prioritise recommendations on internet-exposed resources, identity (such as MFA for privileged accounts) and data stores holding sensitive data. Use exemptions, with a reason and expiry date, for accepted risks instead of ignoring them. The paid Defender CSPM plan adds attack path analysis, which shows chains of weaknesses an attacker could follow to reach something valuable.",
        bullets: ["Free: secure score, recommendations, benchmark", "Paid Defender CSPM: attack paths, security explorer", "Exempt with a reason and an expiry", "Fix exposure first, polish later"],
      },
      {
        heading: "Posture, workload alerts and a SIEM",
        body: "These three ideas are often mixed up. Posture is about configuration: what could be attacked. Workload protection is about behaviour: Defender plans such as Defender for Servers, Storage, Containers, Key Vault or Databases watch activity and raise security alerts with a severity and MITRE ATT&CK tactic. A SIEM collects alerts and raw logs from Azure, Microsoft Entra ID, endpoints, firewalls and other clouds, then correlates them into incidents. Microsoft Sentinel is Microsoft's SIEM; it is built on a Log Analytics workspace and is moving to the Microsoft Defender portal; after 31 March 2027 it is no longer supported in the Azure portal. A small team with one Azure subscription can start with Defender for Cloud alerts emailed to them and add a SIEM when they have several sources and someone to watch it.",
        visual: {
          type: "compare",
          title: "Posture, alerts and SIEM side by side",
          columns: [
            { title: "Posture (CSPM)", points: ["Reads configuration", "Output: recommendations, score", "Free basics", "Prevents incidents"] },
            { title: "Workload alerts (CWP)", points: ["Watches behaviour on resources", "Output: security alerts", "Paid per resource plan", "Detects attacks in progress"] },
            { title: "SIEM (Sentinel)", points: ["Collects many sources", "Output: correlated incidents", "Billed by data ingested", "Investigation and automation"] },
          ],
        },
      },
      {
        heading: "Triage one alert, step by step",
        body: "Treat every alert the same way so nothing is skipped. First, read it: resource, time, severity, tactic and the entities involved, such as an IP address or account. Second, validate: is there a benign explanation, like a planned scan or a new office IP? Check the activity log and sign-in logs. Third, scope: did the same IP or account touch other resources? Fourth, contain if it is real: disable or rotate the credential, block the IP, isolate the resource. Fifth, fix the root cause, often a posture recommendation you ignored. Finally, set the alert status and write down what you found, so the next responder benefits.",
        visual: {
          type: "flow",
          title: "Alert triage path",
          steps: [
            { label: "Read", detail: "Resource, severity, tactic, entities" },
            { label: "Validate", detail: "Benign explanation? Check logs" },
            { label: "Scope", detail: "Same IP or identity elsewhere?" },
            { label: "Contain", detail: "Rotate keys, block, isolate" },
            { label: "Fix and record", detail: "Close the gap, update status and notes" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "An app reads a secret with its managed identity",
        actors: ["Container app", "Microsoft Entra ID", "Key Vault"],
        messages: [
          { from: 0, to: 1, label: "Request token for vault.azure.net (managed identity)" },
          { from: 1, to: 0, label: "Access token for the app identity" },
          { from: 0, to: 2, label: "GET secret DbPassword with bearer token" },
          { from: 2, to: 0, label: "RBAC check passed: secret value, access logged" },
        ],
      },
    ],
    examples: [
      {
        title: "Moving a connection string out of app settings into Key Vault",
        explanation: "The API stores its database password in a plain app setting that every Contributor can read. Step 1: create a vault with RBAC and store the password as a secret. Step 2: turn on the app's system-assigned managed identity. Step 3: give that identity Key Vault Secrets User on the vault. Step 4: replace the setting value with a Key Vault reference (App Service) or a Container Apps secret pointing at the vault URL with the identity. Step 5: restart and check the app connects, then remove the old value and rotate the password, since it was exposed before. Rollback is restoring the previous setting value.",
        code: {
          lang: "bash",
          code: "az webapp identity assign -g rg-lab -n app-contoso-api\n# App Service Key Vault reference syntax as the setting value\naz webapp config appsettings set -g rg-lab -n app-contoso-api --settings \\\n  DB_PASSWORD=\"@Microsoft.KeyVault(VaultName=kv-contoso-lab01;SecretName=DbPassword)\"",
        },
      },
      {
        title: "Triaging a storage alert about unusual access",
        explanation: "Defender for Storage raises a medium alert: access from an unusual location to a container in stcontosodocs. Step 1: read the entities: an IP from a country where you have no staff and a SAS token used for the requests. Step 2: validate: the activity log shows no planned work, and the StorageBlobLogs table shows 2,000 reads in 10 minutes. Step 3: scope: query other storage logs for the same IP; none found. Step 4: contain: rotate the storage key that signed the SAS, which invalidates it. Step 5: fix: switch the app to user delegation SAS with short expiry and set the alert to resolved with notes. If you do not have the paid plan, practise with Defender for Cloud sample alerts or a synthetic log table.",
        code: {
          lang: "kusto",
          code: "StorageBlobLogs\n| where TimeGenerated > ago(24h)\n| where CallerIpAddress startswith \"203.0.113.\"\n| summarize reads = countif(OperationName == \"GetBlob\"), firstSeen = min(TimeGenerated)\n  by AccountName, AuthenticationType",
        },
      },
    ],
    cheatSheet: [
      "App identity gets Key Vault Secrets User; humans who manage secrets get Key Vault Secrets Officer",
      "Soft delete is always on in Key Vault; enable purge protection for production",
      "Foundational CSPM is free: secure score, recommendations, Microsoft cloud security benchmark",
      "Defender workload plans (Servers, Storage, Containers, Key Vault) are paid and raise alerts",
      "Posture = what could happen; alert = what may be happening now",
      "Microsoft Sentinel is the SIEM: correlates many sources into incidents",
      "Triage: read, validate, scope, contain, fix, record",
    ],
    quiz: [
      {
        q: "An app only needs to read one database password. Which role is the best fit?",
        options: ["Key Vault Administrator", "Contributor on the resource group", "Key Vault Secrets User", "Owner on the vault"],
        answer: 2,
        why: "Secrets User can read secret values and nothing more, which is least privilege for an app.",
      },
      {
        q: "Which statement about Key Vault soft delete is true?",
        options: ["It is always on and deleted items can be recovered during retention", "It must be enabled manually on each vault", "It is only available in the Premium tier", "It keeps deleted secrets forever"],
        answer: 0,
        why: "Soft delete cannot be turned off and keeps deleted objects for 7 to 90 days.",
      },
      {
        q: "A recommendation says a storage account allows public network access. What is this?",
        options: ["A security alert", "A SIEM incident", "A budget warning", "A posture finding"],
        answer: 3,
        why: "It describes a risky configuration, not detected malicious activity.",
      },
      {
        q: "What does a SIEM add that Defender for Cloud alone does not?",
        options: ["Encryption of secrets", "Correlation of alerts and logs from many sources into incidents", "Automatic VM backups", "Cheaper storage"],
        answer: 1,
        why: "A SIEM such as Microsoft Sentinel collects and correlates signals beyond Azure resources.",
      },
      {
        q: "During triage you confirm a leaked SAS token. What is the best containment step?",
        options: ["Raise the alert severity", "Delete the alert", "Rotate the storage key that signed the token", "Increase log retention"],
        answer: 2,
        why: "Account SAS tokens are signed with a storage key; rotating that key invalidates them.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a Key Vault with the RBAC model, give yourself Secrets Officer, store a placeholder secret and read it back.",
        hint: "Your own object ID comes from az ad signed-in-user show. Role assignments can take a minute to apply.",
        solution: "az keyvault create -g rg-lab -n kv-<unique> -l westeurope --enable-rbac-authorization true\nME=$(az ad signed-in-user show --query id -o tsv)\nKV=$(az keyvault show -n kv-<unique> --query id -o tsv)\naz role assignment create --role \"Key Vault Secrets Officer\" --assignee $ME --scope $KV\naz keyvault secret set --vault-name kv-<unique> --name Demo --value placeholder\naz keyvault secret show --vault-name kv-<unique> --name Demo --query value\n# cleanup: delete the vault, then purge it (if purge protection is off)\n# az keyvault delete -n kv-<unique> && az keyvault purge -n kv-<unique>",
      },
      {
        level: "medium",
        task: "Open Defender for Cloud in a lab subscription, pick the three highest-severity recommendations and write one line each on the risk, the fix and whether you will fix, exempt or accept it.",
        hint: "Filter recommendations by severity High. Look at affected resources and remediation steps on each.",
        solution: "Example output:\n1. Storage accounts should restrict network access: data reachable from any IP.\n   Fix: disable public access, add private endpoint. Decision: fix this week.\n2. MFA should be enabled for accounts with owner permissions: account takeover.\n   Fix: Conditional Access policy. Decision: fix today.\n3. Key vaults should have purge protection enabled: secrets can be destroyed.\n   Fix: enable purge protection (cannot be undone). Decision: fix in prod, exempt lab with expiry.",
      },
      {
        level: "hard",
        task: "Write a triage note for a synthetic alert: 'Suspicious sign-in to vm-api01 from 198.51.100.23 at 02:10'. Include the queries or checks for each triage step and a containment and fix plan.",
        hint: "Follow read, validate, scope, contain, fix, record. Think about which logs show sign-ins on a VM and control-plane changes.",
        solution: "Read: vm-api01, high severity, tactic Initial Access, IP 198.51.100.23.\nValidate: activity log for planned work; check if IP belongs to staff VPN (no).\nScope: search sign-in and security logs for the same IP on other VMs and\n  in Microsoft Entra sign-in logs; check for new local users or role changes.\nContain: remove public IP or block in NSG, rotate credentials used on the VM,\n  snapshot disks for evidence before changes.\nFix: close RDP/SSH to the internet, use Azure Bastion or just-in-time access,\n  apply the matching Defender recommendation.\nRecord: set alert to resolved with timeline, evidence and follow-up owner.",
      },
    ],
    faq: [
      { q: "Is Key Vault expensive?", a: "No for most apps. Standard vaults are billed per 10,000 operations and per certificate renewal, so a small app that reads secrets at start-up costs very little. Premium HSM-backed keys and Managed HSM cost more." },
      { q: "Should I use access policies or Azure RBAC on Key Vault?", a: "Use Azure RBAC. It is Microsoft's recommended model, works with Privileged Identity Management and lets you scope access to a single secret. Access policies are the older model. Current Azure CLI versions create new vaults with RBAC by default; passing --enable-rbac-authorization true makes it explicit." },
      { q: "Do I need to pay for Defender for Cloud?", a: "Not to start. Secure score and recommendations are free. Workload alerts and advanced posture features need paid plans, some of which offer a free trial period; check current pricing before enabling them." },
      { q: "Is Microsoft Sentinel the same as Defender for Cloud?", a: "No. Defender for Cloud protects cloud and hybrid workloads. Sentinel is a SIEM that collects Defender for Cloud alerts plus many other sources and correlates them into incidents." },
    ],
  },

  "azure-observability/azure-cost-optimization": {
    plain: [
      "Cloud bills grow quietly. A test database left running, a disk from a deleted VM, or logs collected at full detail can each add a little every day. Cost optimisation is the habit of finding out where money goes, cutting what gives no value, and only then committing to discounts for what remains.",
      "The first step is knowing who owns each cost. Azure Cost Management shows spend by subscription, resource group, service and tag. A tag is a label such as env=prod or owner=payments. If resources are tagged well, you can answer questions like how much does the checkout team spend in production.",
      "The next step is finding waste. Common examples are idle resources (unattached disks, unused public IPs, empty App Service plans), data leaving Azure (egress), logs you collect but never read, and apps that keep too many copies running at night. Azure Advisor lists many of these for free.",
      "Finally, for the steady part of your usage that runs all the time, you can commit for one or three years and pay less. Reservations commit to a specific resource type in a region. Savings plans commit to an hourly spend that can move between compute services. Commit only after cleaning up, or you lock in the waste.",
    ],
    deepDive: [
      {
        heading: "Attribution with tags and scopes",
        body: "Cost analysis can group by subscription, resource group, resource, meter, service and tag. Resource groups are the simplest owner boundary, so give each workload and environment its own. Tags add dimensions that cut across groups, such as cost-center or app. Resources do not inherit tags from their resource group by default; use Azure Policy (for example the built-in policies that add or inherit a tag) to apply them at creation, and turn on tag inheritance in Cost Management so usage records pick up subscription and resource group tags. Tags only affect cost data from the time they exist, so tagging late leaves a gap. Some charges, such as certain marketplace or support costs, cannot be tagged at all. Report untagged spend as its own line so it shrinks over time.",
        bullets: ["Minimum tags: app, env, owner, cost-center", "Enforce with policy at the management group", "Enable tag inheritance in Cost Management", "Track untagged spend as a number"],
      },
      {
        heading: "Idle and oversized resources",
        body: "Idle spend hides in resources that keep billing after their purpose ends. Managed disks and snapshots bill by provisioned size even when no VM uses them. Standard public IP addresses bill per hour whether attached or not. A VM shut down from inside the operating system still reserves and bills its compute; it must be stopped (deallocated) from Azure. An App Service plan bills for its instances even with no apps in it. Oversizing is the other half: a database at 5 percent CPU or a premium tier used for a dev site. Azure Advisor flags low-utilisation VMs and other right-size candidates. Check utilisation over at least two weeks, including month-end peaks, before resizing.",
        bullets: ["Unattached disks and old snapshots", "Unassociated public IPs", "Stopped but not deallocated VMs", "Empty App Service plans", "Dev environments on production tiers"],
      },
      {
        heading: "Egress and log retention",
        body: "Inbound data to Azure is free. Data out to the internet is charged per gigabyte after a monthly free allowance, and data between regions is charged too. Reduce egress by serving static files through a CDN such as Azure Front Door with caching, compressing responses, keeping an app and its database in the same region, and avoiding cross-region chatter in normal operation. For logs, ingestion is usually the larger cost: Log Analytics bills per gigabyte ingested, then for retention beyond the included period (31 days for most tables, 90 days for Application Insights tables). Cut ingestion first: choose diagnostic categories carefully, lower app log levels, use sampling, and move verbose tables to the cheaper Basic plan. Then set retention per table and use long-term retention for audit data you rarely query.",
        visual: {
          type: "layers",
          title: "Levers on a Log Analytics bill, biggest first",
          layers: [
            { label: "Collect less", detail: "Fewer diagnostic categories, lower log levels, sampling" },
            { label: "Cheaper table plan", detail: "Basic or Auxiliary for verbose, rarely queried data" },
            { label: "Commitment tier", detail: "Discount when ingestion is steady and large" },
            { label: "Retention per table", detail: "Short interactive retention, long-term for audit" },
            { label: "Daily cap", detail: "Safety net for runaway ingestion, not a plan" },
          ],
        },
      },
      {
        heading: "Autoscale floors",
        body: "Autoscale adds capacity when load rises, but the minimum count runs all the time. On Container Apps, a minimum of 0 replicas lets an idle app scale to zero and stop paying for active compute, at the price of a cold start on the first request. A minimum of 2 keeps two replicas warm for availability. App Service bills per plan instance, so a plan with a minimum of 3 instances pays for 3 around the clock. Set floors per environment: production keeps enough for zone redundancy and peak start-up, while dev and test can scale to zero or a single instance and shut down outside working hours. Review floors after launches, because the cautious launch-day setting often stays forever.",
      },
      {
        heading: "Reservations versus savings plans",
        body: "Both trade a one or three year commitment for a lower price, and both can be paid upfront or monthly. A reservation applies to one resource type, such as a VM size family or a database's vCores, in one region; the discount is larger, but it is wasted if that exact usage disappears. A savings plan for compute commits to a fixed hourly spend and applies automatically across eligible compute, such as virtual machines and some App Service and Container Apps plans, in any region; the discount is usually smaller but follows your workload when it changes. Cover only the steady baseline, the usage you see every hour of the month, and leave peaks on pay-as-you-go. Check utilisation reports monthly.",
        visual: {
          type: "compare",
          title: "Commitment choices",
          columns: [
            { title: "Pay-as-you-go", points: ["No commitment", "Highest unit price", "Best for peaks and experiments"] },
            { title: "Reservation", points: ["Specific resource type and region", "Usually the deepest discount", "Best for stable, predictable usage", "Wasted if usage moves away"] },
            { title: "Savings plan for compute", points: ["Fixed hourly spend commitment", "Applies across eligible compute and regions", "Smaller discount, more flexible", "Best when the mix will change"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Where a typical small workload's money goes",
        root: "Monthly spend for one app",
        children: [
          { label: "Compute", children: ["Container Apps replicas", "App Service plan instances", "VMs and their disks"] },
          { label: "Data", children: ["Database vCores and storage", "Backups and snapshots", "Blob storage and transactions"] },
          { label: "Networking", children: ["Internet egress", "Cross-region transfer", "Public IPs, gateways, firewalls"] },
          { label: "Operations", children: ["Log Analytics ingestion", "Retention beyond included days", "Defender plans"] },
        ],
      },
    ],
    examples: [
      {
        title: "A monthly cost review for the sample app (illustrative numbers)",
        explanation: "Prices here are invented for the exercise; check the pricing calculator for real ones. Step 1: group last month by tag app. Checkout costs 1,200 a month, plus 300 untagged. Step 2: the untagged 300 is two old snapshots (40) and a test VM stopped from inside Windows (260), still billing compute. Deallocate or delete them: saves 300. Step 3: Log Analytics ingests 60 GB a month at 2.50 per GB = 150. Container console logs are 40 GB at debug level; switching to info cuts them to 8 GB, saving 80. Step 4: the dev Container Apps environment keeps 2 replicas all night; setting minimum replicas to 0 saves an estimated 90. Total: about 470 of 1,500, roughly 31 percent, before any commitment.",
      },
      {
        title: "Sizing a commitment for the remaining baseline",
        explanation: "After cleanup, the production VMs for a legacy service run 4 identical instances all month, and a fifth runs only during business hours. Step 1: the baseline is 4 instances. Step 2: compare options using illustrative prices: pay-as-you-go 100 per VM per month, a 1-year reservation at 60, a 1-year savings plan equivalent to 70. Step 3: the team plans to move this service to Container Apps within the year, so a reservation for the VM size could be stranded. Choose the savings plan, since it would also apply to eligible compute later. Commit to 4 x 70 = 280 a month equivalent hourly spend; the fifth VM stays pay-as-you-go. Saving: 400 - 280 = 120 a month.",
        code: {
          lang: "text",
          code: "Baseline VMs        4 x 24h x 30d\nPay-as-you-go       4 x 100 = 400 / month\nReservation (1y)    4 x 60  = 240 / month  (VM size + region locked)\nSavings plan (1y)   4 x 70  = 280 / month  (flexible across compute)\nPeak VM             1 x 100 x (10/24 h) = about 42 / month, stays PAYG",
        },
      },
    ],
    cheatSheet: [
      "Tag at creation with policy: app, env, owner, cost-center; tags do not backfill old usage",
      "Stopped is not deallocated: only Stopped (deallocated) ends VM compute charges",
      "Unattached disks, snapshots and Standard public IPs bill until deleted",
      "Inbound data is free; internet egress and cross-region transfer are charged",
      "Log Analytics: cut ingestion first, then set retention per table",
      "Container Apps minimum replicas 0 lets idle apps scale to zero",
      "Commit only the steady baseline; reservations are specific, savings plans flexible",
      "Set budgets with alerts at 50, 80 and 100 percent per subscription or resource group",
    ],
    quiz: [
      {
        q: "A resource group was tagged with app=checkout yesterday. What does cost analysis show for last month?",
        options: ["Last month's costs under the new tag", "Last month's costs as untagged for that tag", "An error until tags are rebuilt", "No costs at all"],
        answer: 1,
        why: "Tags apply to usage from the time they exist; older usage keeps no tag.",
      },
      {
        q: "Which of these keeps billing compute charges?",
        options: ["A VM shut down from inside the operating system", "A VM in the Stopped (deallocated) state", "A deleted VM", "A Container App scaled to zero"],
        answer: 0,
        why: "An OS shutdown leaves the VM allocated on a host, so compute is still billed.",
      },
      {
        q: "Your Log Analytics bill is mostly ingestion. What should you change first?",
        options: ["Shorten retention from 31 days to 7", "Add a second workspace", "Reduce what is collected, such as log levels and diagnostic categories", "Buy a reservation for VMs"],
        answer: 2,
        why: "Ingestion is billed per GB collected, so collecting less is the biggest lever.",
      },
      {
        q: "Which data transfer is normally free in Azure?",
        options: ["Data out to the internet beyond the free allowance", "Data between two regions", "Data from a VM to a user's browser", "Data into Azure from the internet"],
        answer: 3,
        why: "Ingress is free; egress and inter-region transfer are charged.",
      },
      {
        q: "Your compute will move from VMs to Container Apps next year. Which commitment fits better?",
        options: ["A three-year VM reservation", "A savings plan for compute", "No tags", "Pay-as-you-go only, with no review"],
        answer: 1,
        why: "A savings plan applies across eligible compute services, so the discount follows the move.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List idle disks and public IPs in your lab subscription and delete the ones you no longer need.",
        hint: "Use JMESPath queries on diskState and ipConfiguration. Check NAT gateway associations before deleting an IP.",
        solution: "az disk list --query \"[?diskState=='Unattached'].{n:name,rg:resourceGroup}\" -o table\naz network public-ip list --query \"[?ipConfiguration==null && natGateway==null].{n:name,rg:resourceGroup}\" -o table\n# after confirming each one is unused:\naz disk delete -g rg-lab -n <disk-name> --yes\naz network public-ip delete -g rg-lab -n <ip-name>",
      },
      {
        level: "medium",
        task: "Create a monthly budget of 50 for your lab resource group with an email at 80 percent, and enforce an env tag on new resources with policy.",
        hint: "Budgets are easiest in the portal under Cost Management. For the tag, search built-in policies for 'Require a tag on resources'.",
        solution: "Portal: Cost Management > Budgets > Add\n  Scope: rg-lab, Amount: 50, Reset: monthly\n  Alert: Actual 80% -> email ops@example.com\nPolicy (CLI):\nDEF=$(az policy definition list --query \"[?displayName=='Require a tag on resources'].name\" -o tsv)\naz policy assignment create --name require-env-tag --policy $DEF \\\n  --scope $(az group show -n rg-lab --query id -o tsv) \\\n  --params '{\"tagName\":{\"value\":\"env\"}}'\n# test: creating a resource without env should now be denied",
      },
      {
        level: "hard",
        task: "A workload's Log Analytics ingestion is 300 GB a month. Find the top tables by volume and design a plan to cut it by half without losing alerting data.",
        hint: "The Usage table reports billable volume per data type in MB. Keep tables your alerts query on the Analytics plan.",
        solution: "Usage\n| where TimeGenerated > ago(30d) and IsBillable == true\n| summarize GB = round(sum(Quantity) / 1024, 1) by DataType\n| order by GB desc\n// Plan from the results (example):\n// ContainerAppConsoleLogs 150 GB: debug -> info level, target 40 GB\n// AppTraces 60 GB: enable sampling, target 30 GB\n// AzureDiagnostics 50 GB: drop unused categories, target 25 GB\n// Keep AppRequests and AppExceptions intact: alerts depend on them",
      },
    ],
    faq: [
      { q: "Where do I see what Azure is costing me right now?", a: "In the portal under Cost Management, Cost analysis. Data is usually delayed by several hours, so use budgets and anomaly alerts rather than watching it live." },
      { q: "Does a budget stop my resources when I reach it?", a: "No. A budget only sends alerts. You can attach an action group to run automation, but nothing is stopped automatically unless you build that." },
      { q: "Can I cancel a reservation if I no longer need it?", a: "Reservations can be exchanged or cancelled under Microsoft's current policy, which has limits and may change. Check the current terms before buying, and only commit to usage you are confident about." },
      { q: "What is the cheapest way to run a lab?", a: "Use a free account or a sandbox subscription, put everything in one resource group, set a budget, prefer consumption or scale-to-zero services, and delete the resource group when you finish." },
    ],
  },
};

export default extra;
