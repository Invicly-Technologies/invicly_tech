import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-reliability/azure-backup-and-dr": {
    summary:
      "Recovery planning starts with two numbers: RPO, how much recent data you can afford to lose, and RTO, how long you can afford to be down. Azure Backup keeps point-in-time copies in a vault so you can restore after deletion, corruption or ransomware, while Azure Site Recovery continuously replicates machines to another region so you can fail over after a regional outage. A plan is only real once you have run a restore drill and timed it.",
    analogy:
      "A spare tyre (replication) gets you moving again fast, but only the photo album in the loft (backup) brings back last year's pictures after you delete them.",
    visuals: [
      {
        type: "compare",
        title: "Availability, backup and disaster recovery",
        columns: [
          { title: "High availability", points: ["Zones or redundant instances", "Survives a machine or zone failure", "Copies mistakes instantly too", "RTO near zero, no history"] },
          { title: "Azure Backup", points: ["Point-in-time recovery points in a vault", "Survives deletion, corruption, ransomware", "RPO from the backup schedule", "RTO = restore time, often hours"] },
          { title: "Azure Site Recovery", points: ["Continuous replication to another region", "Survives a regional outage", "RPO of seconds to minutes", "RTO = failover time, often minutes"] },
        ],
      },
    ],
    keyPoints: [
      "Set RPO and RTO per workload with the business owner before choosing any service.",
      "Zone redundancy is availability, not recovery: a deleted table is deleted in every zone.",
      "Recovery Services vaults and Backup vaults hold recovery points with soft delete; consider immutability for ransomware.",
      "Site Recovery test failover runs in an isolated network so you can rehearse without touching production.",
      "Time every restore drill and compare the result with your RTO.",
    ],
    terms: [
      { term: "RPO", meaning: "Recovery point objective: the maximum acceptable data loss, measured in time." },
      { term: "RTO", meaning: "Recovery time objective: the maximum acceptable time to restore service." },
      { term: "Recovery point", meaning: "One restorable copy of data at a moment in time." },
      { term: "Recovery Services vault", meaning: "Vault for VM, Azure Files and in-VM database backups and for Site Recovery." },
      { term: "Test failover", meaning: "A Site Recovery rehearsal that starts replicas in an isolated network." },
      { term: "Restore drill", meaning: "A scheduled practice restore that proves backups work and measures the time taken." },
    ],
    example: {
      lang: "bash",
      code: "# list recovery points for a protected VM\naz backup recoverypoint list -g rg-lab --vault-name rsv-lab \\\n  --container-name vm-api01 --item-name vm-api01 \\\n  --backup-management-type AzureIaasVM -o table\n# restore its disks to a separate resource group (never overwrite in a drill)\naz backup restore restore-disks -g rg-lab --vault-name rsv-lab \\\n  --container-name vm-api01 --item-name vm-api01 \\\n  --rp-name <recovery-point-name> \\\n  --storage-account stlabstaging01 \\\n  --target-resource-group rg-restore-drill",
      caption: "A restore drill restores into a separate resource group and is timed from start to a working check.",
    },
    pitfalls: [
      "Calling geo-redundant storage a backup when it also replicates deletes and overwrites.",
      "Never testing a restore, then finding the backup lacked a disk, a key or a connection string.",
      "Promising a one hour RTO for a database that takes four hours to restore.",
    ],
    check: [
      { q: "A developer drops a production table. Does zone-redundant storage help?", a: "No. The drop is replicated to every zone. You need a point-in-time restore or backup from before the drop." },
      { q: "Which service would you use to survive a whole region going down with a few minutes of data loss?", a: "Azure Site Recovery (or a service's own geo-replication), because it replicates continuously to another region." },
      { q: "What should a restore drill produce besides a restored resource?", a: "The measured time to a working service, any missing steps, and a comparison against the agreed RTO and RPO." },
    ],
  },

  "azure-reliability/azure-landing-zone": {
    summary:
      "A landing zone is the prepared environment that every new workload lands in: a management group tree, separate platform and application subscriptions, policy that enforces the rules, central logging and a connected network. It lets a growing organisation add teams and subscriptions without each one reinventing security, identity and networking. Microsoft's Azure landing zone reference architecture gives a proven starting shape you adjust to your size.",
    analogy:
      "Like a business park with roads, power, rules and a security desk already built, so each new tenant only fits out its own unit.",
    visuals: [
      {
        type: "tree",
        title: "A typical management group tree",
        root: "Tenant root group > Contoso",
        children: [
          { label: "Platform", children: ["Identity subscription", "Management subscription (logging)", "Connectivity subscription (hub network)"] },
          { label: "Landing zones", children: ["Corp: private, connected to the hub", "Online: internet-facing apps"] },
          { label: "Sandbox", children: ["Experiments, no hub connection", "Strict budgets"] },
          { label: "Decommissioned", children: ["Subscriptions waiting for deletion"] },
        ],
      },
    ],
    keyPoints: [
      "Policy and role assignments on a management group are inherited by every subscription below it.",
      "Keep the tree shallow and organise by policy needs, not by the org chart.",
      "Platform subscriptions hold shared services; each workload gets its own application subscription.",
      "Send activity logs and resource logs to a central workspace in the management subscription, enforced by policy.",
      "Plan non-overlapping address space early: spokes peer to a hub (or Virtual WAN) for shared egress and DNS.",
    ],
    terms: [
      { term: "Management group", meaning: "A container above subscriptions for applying policy and access at scale." },
      { term: "Platform landing zone", meaning: "Subscriptions that host shared identity, management and connectivity services." },
      { term: "Application landing zone", meaning: "A subscription prepared for one workload, governed by inherited policy." },
      { term: "Policy initiative", meaning: "A group of policy definitions assigned together, also called a policy set." },
      { term: "Subscription vending", meaning: "An automated, repeatable process that creates and configures new subscriptions." },
      { term: "Hub and spoke", meaning: "A network where workload virtual networks peer to one shared hub network." },
    ],
    example: {
      lang: "bash",
      code: "az account management-group create --name mg-contoso --display-name Contoso\naz account management-group create --name mg-landingzones \\\n  --display-name \"Landing zones\" --parent mg-contoso\naz account management-group subscription add \\\n  --name mg-landingzones --subscription <subscription-id>\n# built-in 'Allowed locations' policy, inherited by every subscription below\naz policy assignment create --name allowed-locations \\\n  --scope /providers/Microsoft.Management/managementGroups/mg-landingzones \\\n  --policy e56962a6-4747-49cd-b67b-bf8b01975c4c \\\n  --params '{\"listOfAllowedLocations\":{\"value\":[\"westeurope\",\"northeurope\"]}}'",
      caption: "Create part of the tree, move a subscription in, and assign one guardrail at the group.",
    },
    pitfalls: [
      "Copying the org chart into management groups, then reshuffling every time teams change.",
      "Putting several unrelated workloads into one shared subscription and fighting over limits and access.",
      "Choosing overlapping address ranges that later make peering or VPN connections impossible.",
    ],
    check: [
      { q: "Why assign policy at a management group instead of on each subscription?", a: "It is set once and inherited by every current and future subscription below, so new workloads are governed from day one." },
      { q: "Which platform subscription usually holds the central Log Analytics workspace?", a: "The management subscription." },
      { q: "What is the difference between the Corp and Online landing zones in the reference design?", a: "Corp holds private workloads connected to the hub network; Online holds internet-facing workloads that may not need hub connectivity." },
    ],
  },

  "azure-reliability/azure-migration-review": {
    summary:
      "A migration follows three phases: assess what you have, migrate it with a chosen strategy, and validate it in Azure before you switch off the source. Azure Migrate discovers servers, maps dependencies and estimates sizes and costs, then replicates and cuts over machines. Azure Arc brings servers that stay on-premises under the same Azure management, and a Well-Architected review checks the result against reliability, security, cost, operations and performance.",
    analogy:
      "Moving house: list and measure the furniture, decide what to move, sell or replace, then check everything works in the new place before handing back the old keys.",
    visuals: [
      {
        type: "flow",
        title: "Assess, migrate, validate, review",
        steps: [
          { label: "Discover", detail: "Inventory servers, databases and apps" },
          { label: "Assess", detail: "Dependencies, sizing, readiness, cost" },
          { label: "Choose strategy", detail: "Retire, rehost, replatform, refactor, retain" },
          { label: "Replicate and test", detail: "Test migration in an isolated network" },
          { label: "Cut over", detail: "Final sync, switch DNS, keep the source for rollback" },
          { label: "Validate and review", detail: "Smoke tests, baselines, Well-Architected review" },
        ],
      },
    ],
    keyPoints: [
      "Group servers into migration waves by dependency, so tightly coupled systems move together.",
      "Rehost is fastest; replatform or refactor pays off when it removes real operating effort.",
      "Agree measurable validation criteria and a rollback plan before cutover day.",
      "Azure Arc projects non-Azure servers into Azure so Policy, Monitor and Defender can manage them.",
      "The Well-Architected review turns a finished migration into a prioritised list of improvements.",
    ],
    terms: [
      { term: "Azure Migrate", meaning: "Hub for discovering, assessing and migrating servers, databases and web apps to Azure." },
      { term: "Dependency analysis", meaning: "Mapping which servers talk to which, so related systems move in the same wave." },
      { term: "Rehost", meaning: "Lift and shift: move a machine as it is onto Azure virtual machines." },
      { term: "Replatform", meaning: "Move with small changes onto a managed service, such as a database to Azure SQL." },
      { term: "Azure Arc", meaning: "Extends Azure management to servers and Kubernetes running outside Azure." },
      { term: "Well-Architected Framework", meaning: "Microsoft's guidance across five pillars for reviewing workload design." },
    ],
    pitfalls: [
      "Migrating a server without its dependencies and breaking a hidden integration on cutover day.",
      "Sizing Azure VMs from the old hardware specification instead of measured performance data.",
      "Decommissioning the source before validation is signed off, leaving no rollback.",
    ],
    check: [
      { q: "Why does dependency analysis matter before a migration wave?", a: "Servers that talk constantly should move together; splitting them adds latency over the hybrid link or breaks connections." },
      { q: "What does Azure Arc give a server that stays on-premises?", a: "An Azure resource identity, so you can apply Azure Policy, monitoring, Defender for Cloud and update management to it." },
      { q: "Name the five Well-Architected pillars.", a: "Reliability, security, cost optimization, operational excellence and performance efficiency." },
    ],
  },
};

export default explainers;
