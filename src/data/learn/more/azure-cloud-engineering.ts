import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const MS = "https://learn.microsoft.com/en-us/azure";

const path: LearningPath = {
  slug: "azure-cloud-engineering",
  title: "Microsoft Azure Cloud Engineering",
  tagline: "From your first resource group to production Azure architecture.",
  description:
    "Learn Azure hands-on by growing one sample application: a containerised API with Blob Storage, a database, an asynchronous worker and a managed identity. You will set up a governed subscription, choose and deploy services, connect them privately, automate releases with Bicep and GitHub Actions, monitor and troubleshoot them, and justify architecture and recovery decisions. Modules 1–2 are for beginners, modules 3–7 are intermediate, and modules 8–11 cover advanced architecture and operations. You only need basic command-line skills; Computer Networking, Linux Administration and Git, GitHub & GitHub Actions fill any gaps. Every lab uses a budget alert and ends with cleanup, and paid-only steps have a design-only alternative.",
  level: "Beginner → Intermediate",
  category: "DevOps & Cloud",
  icon: "cloud",
  outcomes: [
    "Set up a subscription with budgets, RBAC, policy and managed identities",
    "Choose between Azure compute, storage, database and messaging services for given constraints",
    "Connect services privately with VNets, private endpoints and the right ingress",
    "Deploy with Bicep and GitHub Actions using workload identity federation",
    "Monitor, secure, cost-tune and recover workloads, and defend an architecture review",
  ],
  tools: ["Azure Portal", "Azure CLI", "Bicep", "Azure Resource Manager", "Azure Monitor", "Application Insights", "Log Analytics", "KQL", "GitHub Actions", "Azure DevOps"],
  modules: [
    {
      key: "azure-getting-started",
      title: "Foundations and the first sandbox",
      summary: "Beginner. What Azure offers, how resources are organised, and a lab subscription with budgets and cleanup. Prerequisite: basic command line.",
      links: [L("Invicly: Computer Networking", "/learn/paths/computer-networking/"), L("Invicly: Linux Administration", "/learn/paths/linux-administration/"), L("Azure documentation", `${MS}/`)],
      topics: [
        { key: "azure-cloud-map", title: "Read the Azure infrastructure and service map", hours: 2, goal: "Explain service models, shared responsibility, regions and availability zones, and check where a service is available.", subtopics: ["Compare IaaS, PaaS and SaaS", "Split responsibility with Microsoft", "Explain regions and region pairs", "Explain availability zones", "Check service availability by region"], links: [L("Azure regions and availability zones", `${MS}/reliability/availability-zones-overview`), L("Shared responsibility in the cloud", `${MS}/security/fundamentals/shared-responsibility`)] },
        { key: "azure-resource-hierarchy", title: "Organise Azure resources and environments", hours: 2, goal: "Place tenants, management groups, subscriptions, resource groups and resources correctly and reason about ARM scope.", subtopics: ["Distinguish tenant and subscription", "Use management groups", "Group resources by lifecycle", "Understand ARM scopes", "Register resource providers"], links: [L("Azure Resource Manager overview", `${MS}/azure-resource-manager/management/overview`), L("Management groups", `${MS}/governance/management-groups/overview`)] },
        { key: "azure-sandbox-costs", title: "Prepare an Azure lab with budgets and cleanup", hours: 2.5, goal: "Set up a lab with CLI context, tags, a budget alert and a resource group you can delete in one step.", subtopics: ["Use the Portal and Cloud Shell", "Set the CLI account and subscription", "Tag resources consistently", "Create a budget with alerts", "Delete the lab resource group"], links: [L("Install the Azure CLI", "https://learn.microsoft.com/en-us/cli/azure/install-azure-cli"), L("Create a budget", "https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-acm-create-budgets"), L("Azure free account", "https://azure.microsoft.com/en-us/pricing/free-services")] },
      ],
    },
    {
      key: "azure-governance",
      title: "Access and guardrails",
      summary: "Beginner. Azure RBAC, managed identities instead of secrets, and policies and locks that stop mistakes.",
      links: [L("Invicly: Microsoft Entra & Microsoft 365 Administration", "/learn/paths/microsoft-entra-365-administration/")],
      topics: [
        { key: "azure-rbac-scope", title: "Grant access to a resource with Azure RBAC", hours: 2.5, goal: "Assign the least-privileged role at the right scope and explain how it differs from an Entra directory role.", subtopics: ["Name principal, role and scope", "Follow inheritance down scopes", "Pick a built-in role", "Check effective access", "Separate Azure RBAC from Entra roles"], links: [L("What is Azure RBAC", `${MS}/role-based-access-control/overview`), L("Azure roles vs Microsoft Entra roles", `${MS}/role-based-access-control/rbac-and-directory-admin-roles`)] },
        { key: "azure-managed-identities", title: "Connect an Azure app without embedded credentials", hours: 3, goal: "Use a managed identity to reach Storage or Key Vault with no secret in code or config.", subtopics: ["Compare system- and user-assigned identities", "Follow the token flow", "Grant the identity a data role", "Read a Key Vault secret", "Plan for identity replacement"], links: [L("Managed identities overview", "https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview"), L("DefaultAzureCredential", "https://learn.microsoft.com/en-us/azure/developer/python/sdk/authentication/credential-chains")] },
        { key: "azure-policy-and-locks", title: "Apply policy, tags and resource locks", hours: 2, goal: "Enforce tags and allowed regions with Azure Policy, protect resources with locks, and recover from a blocked deployment.", subtopics: ["Assign a built-in policy", "Compare deny, audit and modify", "Require tags", "Add a delete lock", "Diagnose a policy denial"], links: [L("Azure Policy overview", `${MS}/governance/policy/overview`), L("Lock resources", `${MS}/azure-resource-manager/management/lock-resources`)] },
      ],
    },
    {
      key: "azure-networking",
      title: "Traffic, private connectivity and troubleshooting",
      summary: "Intermediate. VNets and NSGs, private endpoints and DNS, choosing ingress, and hybrid connectivity.",
      links: [L("Azure networking documentation", `${MS}/networking/`)],
      topics: [
        { key: "azure-vnet-and-nsg", title: "Design Azure VNets, subnets and NSGs", hours: 3, goal: "Plan address space and subnets, filter traffic with NSGs and trace the packet path through routes and peering.", subtopics: ["Plan non-overlapping address space", "Split subnets by role", "Write NSG rules", "Read effective routes", "Use peering and NAT Gateway"], links: [L("Virtual network overview", `${MS}/virtual-network/virtual-networks-overview`), L("Network security groups", `${MS}/virtual-network/network-security-groups-overview`)] },
        { key: "azure-private-endpoint-dns", title: "Reach a PaaS service through a private endpoint", hours: 3, goal: "Connect to Storage or a database over Private Link and fix a misresolving private DNS zone.", subtopics: ["Create a private endpoint", "Link a private DNS zone", "Integrate an app with the VNet", "Check name resolution", "Fix a misresolved name"], links: [L("What is a private endpoint", `${MS}/private-link/private-endpoint-overview`), L("Private endpoint DNS", `${MS}/private-link/private-endpoint-dns`)] },
        { key: "azure-app-ingress", title: "Choose Front Door, Application Gateway or Load Balancer", hours: 2.5, goal: "Pick the right ingress for a workload and trace edge-to-origin traffic, probes, TLS and WAF.", subtopics: ["Compare layer 4 and layer 7", "Compare global and regional entry", "Place TLS termination", "Configure health probes", "Decide where the WAF sits"], links: [L("Load balancing options", "https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/load-balancing-overview"), L("Azure Front Door overview", `${MS}/frontdoor/front-door-overview`)] },
        { key: "azure-hybrid-networking", title: "Hybrid networking and hub-and-spoke on Azure", hours: 3, goal: "Compare VPN Gateway and ExpressRoute, place Azure Firewall in a hub, and prove routing with Network Watcher.", subtopics: ["Compare VPN Gateway and ExpressRoute", "Design hub and spoke", "Place Azure Firewall", "Route spoke traffic through the hub", "Gather Network Watcher evidence"], links: [L("Hub-spoke network topology", "https://learn.microsoft.com/en-us/azure/architecture/networking/architecture/hub-spoke"), L("Network Watcher overview", `${MS}/network-watcher/network-watcher-overview`)] },
      ],
    },
    {
      key: "azure-compute",
      title: "Choose a runtime",
      summary: "Intermediate. Virtual machines and scale sets, App Service and Functions, and Container Apps versus AKS.",
      links: [L("Choose an Azure compute service", "https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree")],
      topics: [
        { key: "azure-vms-and-scaling", title: "Operate Azure VMs and scale sets", hours: 3, goal: "Run a VM or scale set with the right image, disks, network and secure admin access, and scale it on health.", subtopics: ["Choose image and size", "Attach disks", "Use Bastion instead of public SSH", "Add health checks", "Scale with a scale set"], links: [L("Virtual machines overview", "https://learn.microsoft.com/en-us/azure/virtual-machines/overview"), L("Virtual Machine Scale Sets", "https://learn.microsoft.com/en-us/azure/virtual-machine-scale-sets/overview"), L("Azure Bastion", `${MS}/bastion/bastion-overview`)] },
        { key: "azure-app-service-functions", title: "Compare App Service and Azure Functions", hours: 3, goal: "Choose between App Service and Functions by plan, trigger, slots, cold starts and runtime limits.", subtopics: ["Compare App Service plans", "Compare Functions hosting plans", "Use triggers and bindings", "Swap deployment slots", "Account for cold starts and limits"], links: [L("App Service overview", "https://learn.microsoft.com/en-us/azure/app-service/overview"), L("Azure Functions hosting options", "https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale")] },
        { key: "azure-container-platforms", title: "Compare Container Apps and AKS with ACR", hours: 3.5, goal: "Choose Container Apps or AKS, push images to ACR and run revisions with ingress, autoscaling and identity.", subtopics: ["Push an image to ACR", "Deploy a Container App revision", "Configure ingress and scaling", "Pull images with a managed identity", "Compare AKS responsibilities"], links: [L("Azure Container Apps overview", "https://learn.microsoft.com/en-us/azure/container-apps/overview"), L("AKS overview", "https://learn.microsoft.com/en-us/azure/aks/what-is-aks"), L("Azure Container Registry", "https://learn.microsoft.com/en-us/azure/container-registry/container-registry-intro")] },
      ],
    },
    {
      key: "azure-storage-data",
      title: "Durable storage and data services",
      summary: "Intermediate. Blob, Files and disks, relational databases, and Cosmos DB and managed Redis.",
      links: [L("Invicly: SQL & PostgreSQL", "/learn/paths/sql-postgresql/"), L("Azure Storage introduction", "https://learn.microsoft.com/en-us/azure/storage/common/storage-introduction")],
      topics: [
        { key: "azure-blob-files-disks", title: "Choose Blob Storage, Azure Files or managed disks", hours: 3, goal: "Store data in the right service with suitable tier, redundancy, scoped access, versioning and lifecycle rules.", subtopics: ["Compare Blob, Files and disks", "Pick access tier and redundancy", "Grant scoped access", "Turn on versioning and soft delete", "Write a lifecycle rule"], links: [L("Storage redundancy", "https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy"), L("Blob access tiers", "https://learn.microsoft.com/en-us/azure/storage/blobs/access-tiers-overview")] },
        { key: "azure-relational-data", title: "Azure SQL Database or Azure Database for PostgreSQL", hours: 3, goal: "Choose and connect a managed relational database with identity, pooling, high availability and point-in-time restore.", subtopics: ["Compare Azure SQL and PostgreSQL", "Connect with Entra authentication", "Pool connections", "Configure high availability", "Restore to a point in time"], links: [L("Azure SQL Database", "https://learn.microsoft.com/en-us/azure/azure-sql/database/sql-database-paas-overview"), L("Azure Database for PostgreSQL flexible server", "https://learn.microsoft.com/en-us/azure/postgresql/overview")] },
        { key: "azure-cosmos-and-cache", title: "Evaluate Cosmos DB and managed Redis on Azure", hours: 3, goal: "Decide when Cosmos DB or a managed Redis cache fits, choosing partition keys, consistency and TTLs with cost in mind.", subtopics: ["Choose a partition key", "Estimate request units", "Pick a consistency level", "Set cache TTLs", "Know when relational fits better"], links: [L("Azure Cosmos DB overview", "https://learn.microsoft.com/en-us/azure/cosmos-db/overview"), L("Azure Managed Redis", "https://learn.microsoft.com/en-us/azure/redis/overview")] },
      ],
    },
    {
      key: "azure-integration",
      title: "Events, queues and API boundaries",
      summary: "Intermediate. Service Bus, Event Grid and Event Hubs, reliable workflows, and API Management.",
      links: [L("Compare Azure messaging services", "https://learn.microsoft.com/en-us/azure/service-bus-messaging/compare-messaging-services")],
      topics: [
        { key: "azure-messaging-options", title: "Compare Service Bus, Event Grid and Event Hubs", hours: 2.5, goal: "Match queues, event notifications and telemetry streams to Service Bus, Event Grid and Event Hubs.", subtopics: ["Use Service Bus for commands", "Use Event Grid for notifications", "Use Event Hubs for streams", "Compare ordering and delivery", "Pick one per scenario"], links: [L("Compare messaging services", "https://learn.microsoft.com/en-us/azure/service-bus-messaging/compare-messaging-services"), L("Service Bus overview", "https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-messaging-overview")] },
        { key: "azure-reliable-workflows", title: "Reliable Functions and Logic Apps with messaging", hours: 3, goal: "Process messages idempotently with locks, retries, dead-lettering and manual replay.", subtopics: ["Trigger a Function from Service Bus", "Make handlers idempotent", "Handle lock renewal and retries", "Inspect the dead-letter queue", "Replay a message by hand"], links: [L("Service Bus dead-letter queues", "https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues"), L("Azure Logic Apps overview", "https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-overview")] },
        { key: "azure-api-management", title: "Put API Management in front of an API", hours: 2.5, goal: "Publish an API through API Management with backend identity, rate limits, versions and logging.", subtopics: ["Import an API", "Authenticate to the backend", "Add a rate-limit policy", "Version the API", "Check tier-dependent features"], links: [L("API Management overview", "https://learn.microsoft.com/en-us/azure/api-management/api-management-key-concepts"), L("API Management policies", "https://learn.microsoft.com/en-us/azure/api-management/api-management-howto-policies")] },
      ],
    },
    {
      key: "azure-delivery",
      title: "Infrastructure and release automation",
      summary: "Intermediate. Bicep infrastructure as code, CI/CD with workload identity federation, and progressive releases.",
      links: [L("Invicly: Git, GitHub & GitHub Actions", "/learn/paths/github-actions/"), L("Bicep documentation", `${MS}/azure-resource-manager/bicep/`)],
      topics: [
        { key: "azure-bicep-first-deploy", title: "Reproducible Azure infrastructure with Bicep", hours: 3.5, goal: "Write a Bicep template with parameters, modules and outputs, preview it with what-if and deploy it.", subtopics: ["Declare resources and parameters", "Split into modules", "Reference dependencies", "Return outputs", "Preview with what-if"], links: [L("What is Bicep", `${MS}/azure-resource-manager/bicep/overview`), L("Bicep what-if", `${MS}/azure-resource-manager/bicep/deploy-what-if`)] },
        { key: "azure-oidc-ci-cd", title: "Deploy to Azure from CI/CD with OIDC", hours: 3, goal: "Deploy from GitHub Actions or Azure Pipelines with workload identity federation, scoped roles and protected environments.", subtopics: ["Create a federated credential", "Scope the deploy identity", "Log in with azure/login", "Protect production environments", "Compare Bicep and Terraform"], links: [L("Use GitHub Actions to connect to Azure", "https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure-openid-connect"), L("Workload identity federation", "https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation")] },
        { key: "azure-progressive-release", title: "Progressive releases across Azure environments", hours: 3, goal: "Promote one image through environments with slots or revisions, health gates, migrations and rollback.", subtopics: ["Promote one immutable image", "Use slots or revisions", "Gate on health and smoke tests", "Sequence database migrations", "Roll back quickly"], links: [L("Container Apps revisions", "https://learn.microsoft.com/en-us/azure/container-apps/revisions"), L("App Service deployment slots", "https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots")] },
      ],
    },
    {
      key: "azure-observability",
      title: "Monitor, respond and protect",
      summary: "Advanced. Azure Monitor and KQL, security operations with Key Vault and Defender, and cost optimisation.",
      links: [L("Azure Monitor overview", `${MS}/azure-monitor/fundamentals/overview`)],
      topics: [
        { key: "azure-monitor-workflow", title: "Azure Monitor, Log Analytics and Application Insights", hours: 3.5, goal: "Correlate metrics, traces and logs and write a KQL query and an alert for a real symptom.", subtopics: ["Send diagnostics to Log Analytics", "Instrument the app with Application Insights", "Write a KQL query", "Create an alert rule", "Correlate a request across services"], links: [L("Log Analytics overview", `${MS}/azure-monitor/logs/log-analytics-overview`), L("KQL overview", "https://learn.microsoft.com/en-us/kusto/query/"), L("Application Insights overview", `${MS}/azure-monitor/app/app-insights-overview`)] },
        { key: "azure-security-operations", title: "Key Vault, Defender for Cloud and posture on Azure", hours: 3, goal: "Use Key Vault and Defender for Cloud to improve posture and triage one security alert.", subtopics: ["Store secrets and keys in Key Vault", "Read secure score recommendations", "Compare posture and workload alerts", "Explain where a SIEM fits", "Triage one alert"], links: [L("Key Vault overview", "https://learn.microsoft.com/en-us/azure/key-vault/general/overview"), L("Defender for Cloud overview", "https://learn.microsoft.com/en-us/azure/defender-for-cloud/defender-for-cloud-introduction")] },
        { key: "azure-cost-optimization", title: "Attribute and reduce Azure spend", hours: 2.5, goal: "Break spend down by resource and tag and cut idle services, egress, log retention and over-provisioning.", subtopics: ["Analyse costs by tag", "Find idle resources", "Reduce egress and log retention", "Tune autoscale floors", "Compare reservations and savings plans"], links: [L("Cost Management overview", "https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/overview-cost-management"), L("Azure pricing calculator", "https://azure.microsoft.com/en-us/pricing/calculator/")] },
      ],
    },
    {
      key: "azure-reliability",
      title: "Production architecture and hybrid operations",
      summary: "Advanced. Backup and disaster recovery, landing zones, and migration with Well-Architected reviews.",
      links: [L("Azure Well-Architected Framework", "https://learn.microsoft.com/en-us/azure/well-architected/")],
      topics: [
        { key: "azure-backup-and-dr", title: "Azure backup and disaster recovery choices", hours: 3, goal: "Choose a recovery pattern from RPO and RTO, and run a restore drill with Azure Backup.", subtopics: ["Set RPO and RTO targets", "Back up with Azure Backup", "Know what Site Recovery replicates", "Run a restore drill", "Separate availability from recovery"], links: [L("Azure Backup overview", "https://learn.microsoft.com/en-us/azure/backup/backup-overview"), L("Site Recovery overview", "https://learn.microsoft.com/en-us/azure/site-recovery/site-recovery-overview")] },
        { key: "azure-landing-zone", title: "Design an Azure landing zone", hours: 3, goal: "Lay out management groups, platform and application subscriptions, policy, logging and networking for a growing organisation.", subtopics: ["Shape the management group tree", "Split platform and app subscriptions", "Assign policy at scale", "Centralise logging", "Connect networking"], links: [L("What is an Azure landing zone", "https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/")] },
        { key: "azure-migration-review", title: "Plan a migration to Azure and review it", hours: 2.5, goal: "Sequence assess, migrate and validate with Azure Migrate concepts and review the result against Well-Architected.", subtopics: ["Assess workloads", "Choose a migration strategy", "Validate after cutover", "Manage hybrid servers with Arc", "Run a Well-Architected review"], links: [L("Azure Migrate overview", "https://learn.microsoft.com/en-us/azure/migrate/migrate-services-overview"), L("Azure Arc overview", "https://learn.microsoft.com/en-us/azure/azure-arc/overview"), L("Cloud Adoption Framework", "https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/")] },
      ],
    },
    {
      key: "azure-data-ai",
      title: "Analytics and AI service selection",
      summary: "Advanced. Where data and analytics services fit, and how to choose Azure AI services for training, model access and grounding.",
      links: [L("Invicly: AI Engineering with Python", "/learn/paths/ai-engineering-python/")],
      topics: [
        { key: "azure-analytics-map", title: "Map Azure analytics from ingestion to reports", hours: 2.5, goal: "Trace data from ingestion to reports and place Data Factory, Data Lake, Databricks, Fabric and Power BI.", subtopics: ["Ingest with Data Factory", "Store in Data Lake Storage", "Transform with Databricks", "Place Microsoft Fabric", "Present with Power BI"], links: [L("Azure Data Factory", "https://learn.microsoft.com/en-us/azure/data-factory/introduction"), L("Microsoft Fabric overview", "https://learn.microsoft.com/en-us/fabric/fundamentals/microsoft-fabric-overview")] },
        { key: "azure-ai-architecture", title: "Choose Azure AI services for an application", hours: 3, goal: "Compare Azure Machine Learning, Microsoft Foundry and Azure AI Search and design an approved deployment with identity, data flow and costs.", subtopics: ["Compare Azure Machine Learning and Foundry", "Ground answers with Azure AI Search", "Use identity for model access", "Trace the data flow", "Estimate costs"], links: [L("Azure Machine Learning", "https://learn.microsoft.com/en-us/azure/machine-learning/overview-what-is-azure-machine-learning"), L("Microsoft Foundry documentation", "https://learn.microsoft.com/en-us/azure/foundry/"), L("Azure AI Search", "https://learn.microsoft.com/en-us/azure/search/search-what-is-azure-search")] },
      ],
    },
    {
      key: "azure-cloud-capstone",
      title: "Capstone: operate an Azure workload",
      summary: "Advanced. Design, deploy and operate a small API and worker, then review and tear it down. Optional follow-ons: AZ-900, AZ-104 and AZ-305.",
      links: [L("Microsoft credentials", "https://learn.microsoft.com/en-us/credentials/"), L("Azure Architecture Center", "https://learn.microsoft.com/en-us/azure/architecture/")],
      topics: [
        { key: "azure-capstone-design", title: "Capstone: design the Azure sandbox architecture", hours: 4, goal: "Design identity, networking, data, messaging, budget, RPO and RTO for a small API and worker.", subtopics: ["Draw request and identity boundaries", "Choose services and tiers", "Set budget and teardown inventory", "Define RPO and RTO", "Plan least-privilege roles"] },
        { key: "azure-capstone-deploy", title: "Capstone: deploy the API and worker with Bicep", hours: 8, goal: "Provision and release the API and worker with Bicep and a scoped deploy identity.", subtopics: ["Write the Bicep modules", "Create the deploy identity", "Configure environment settings", "Release from the pipeline", "Show Portal and CLI equivalents"] },
        { key: "azure-capstone-operate", title: "Capstone: operate, recover and clean up", hours: 5, goal: "Show telemetry, diagnose a failure, restore or roll back, clean up and write the Well-Architected review.", subtopics: ["Show health and log evidence", "Diagnose an injected failure", "Restore or roll back", "Verify cleanup", "Write the design review"] },
      ],
    },
  ],
};

export default path;
