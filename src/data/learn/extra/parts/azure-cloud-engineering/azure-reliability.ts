import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-reliability/azure-backup-and-dr": {
    plain: [
      "Things go wrong in two different ways. Sometimes a machine, a data centre or a whole region fails. Other times people or software damage the data itself: someone deletes a table, a bug overwrites records, or ransomware encrypts files. Each problem needs a different kind of protection.",
      "Before choosing tools, agree on two numbers with the people who own the service. RPO, the recovery point objective, is how much recent data you can lose, for example 15 minutes. RTO, the recovery time objective, is how long the service can be down, for example 4 hours. Smaller numbers cost more.",
      "Azure Backup takes copies at set times and keeps them in a vault, so you can go back to yesterday or last week. Azure Site Recovery copies whole machines to another region all the time, so if the region fails you can start them there within minutes. Backup undoes mistakes; replication survives outages.",
      "A backup you have never restored is only a hope. A restore drill means actually restoring into a safe place, timing how long it takes, and checking the app works. Doing this a few times a year is the only way to know your RPO and RTO are real.",
    ],
    deepDive: [
      {
        heading: "Setting RPO and RTO",
        body: "Start from business impact, not technology. Ask what an hour of downtime costs and what losing an hour of orders means. Write targets per workload, because a marketing site and a payments database deserve different answers. Then check what each design really achieves. A daily backup gives an RPO of up to 24 hours. Point-in-time restore on Azure SQL or Azure Database for PostgreSQL can bring RPO down to minutes. Site Recovery replication typically keeps RPO in seconds to minutes. RTO includes everything: noticing the problem, deciding to recover, restoring data, reconfiguring DNS and secrets, and testing. Restoring a 500 GB database can take hours on its own, so measure it.",
        bullets: ["RPO: how much data loss, measured in time", "RTO: how long until service is back", "Set per workload with the business owner", "RTO includes detection and decision time"],
      },
      {
        heading: "How Azure Backup is organised",
        body: "Backups live in vaults that are separate from the protected resources, so deleting a VM does not delete its backups. Recovery Services vaults protect Azure VMs, Azure Files, SQL Server and SAP HANA inside VMs, and on-premises machines through the MARS agent. Backup vaults protect newer data sources such as Azure Blobs, managed disks, Azure Database for PostgreSQL and AKS. A backup policy sets frequency and retention: VM standard policy runs once a day, while the enhanced policy allows several backups a day. Vault storage can be locally, zone or geo-redundant; with geo-redundant storage you can enable cross-region restore. Protect the vault itself with soft delete, immutability and multi-user authorisation, so an attacker with admin rights cannot quietly delete the backups.",
        bullets: ["Recovery Services vault: VMs, Files, SQL in VM, MARS", "Backup vault: Blobs, disks, PostgreSQL, AKS", "Policy = schedule + retention", "Soft delete, immutability, multi-user authorisation"],
      },
      {
        heading: "What Site Recovery replicates",
        body: "Azure Site Recovery replicates whole machines: Azure VMs from one region to another, and VMware, Hyper-V or physical servers from a data centre to Azure. It copies disk writes continuously and creates crash-consistent recovery points every few minutes, plus optional app-consistent points that flush application data first. During failover it creates VMs in the target region from a chosen recovery point. Recovery plans order the start-up of machines and run scripts, for example starting the database before the API. Site Recovery does not replicate platform services such as Azure SQL or Storage; those use their own options like failover groups, geo-replication or geo-redundant storage. Test failover starts copies in an isolated virtual network without stopping replication, so you can rehearse safely.",
        visual: {
          type: "cycle",
          title: "Site Recovery lifecycle",
          steps: [
            { label: "Replicate", detail: "Continuous disk replication to the target region" },
            { label: "Test failover", detail: "Start copies in an isolated network, then clean up" },
            { label: "Failover", detail: "Start VMs in the target region from a recovery point" },
            { label: "Commit and reprotect", detail: "Replicate back from the new primary" },
            { label: "Failback", detail: "Return to the original region when healthy" },
          ],
        },
      },
      {
        heading: "Running a restore drill",
        body: "Plan the drill like a change. Prerequisites: a protected item with at least one recovery point, a separate target resource group or isolated network, and a written runbook. Steps: note the start time, pick a recovery point, restore to the new location (never over production in a drill), reconnect any secrets or identities the app needs, and run a smoke test such as a known query returning the expected row count. Evidence: the restore job completes in the Backup jobs list, the app or database answers correctly, and you record the total elapsed time against the RTO. Cleanup: delete the restored resources and the staging data so they do not keep billing, and update the runbook with every surprise you hit.",
        visual: {
          type: "flow",
          title: "Restore drill timeline",
          steps: [
            { label: "Declare", detail: "Start the clock, open the runbook" },
            { label: "Choose point", detail: "Pick a recovery point before the incident" },
            { label: "Restore", detail: "Into a separate resource group or network" },
            { label: "Reconnect", detail: "Secrets, identities, DNS, firewall rules" },
            { label: "Verify", detail: "Smoke test and data check, stop the clock" },
            { label: "Clean up", detail: "Delete drill resources, update the runbook" },
          ],
        },
      },
      {
        heading: "Availability is not recoverability",
        body: "Availability features keep a service running through hardware failures: availability zones, zone-redundant storage, multiple instances behind a load balancer, or a database with a standby replica. They copy every write, including bad ones, within seconds. That is exactly what you want for a failed server and exactly wrong for a deleted table or encrypted files. Recoverability features keep older versions you can go back to: backups, point-in-time restore, blob versioning and soft delete. A production design needs both, and a regional disaster plan adds a third: a copy in another region. When someone says the data is replicated three times, ask whether you can restore last Tuesday.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Pick a recovery tool by what failed",
        root: "What went wrong?",
        children: [
          { label: "One server or zone failed", children: ["Availability zones", "Multiple instances", "Zone-redundant services"] },
          { label: "Data deleted or corrupted", children: ["Azure Backup recovery point", "Database point-in-time restore", "Blob soft delete and versioning"] },
          { label: "Ransomware", children: ["Immutable vault", "Multi-user authorisation", "Restore to clean, isolated network"] },
          { label: "Whole region down", children: ["Site Recovery failover for VMs", "Geo-replication for databases", "Geo-redundant storage failover"] },
        ],
      },
    ],
    examples: [
      {
        title: "Choosing recovery for the sample app",
        explanation: "The sample app has a container API, Blob Storage, PostgreSQL and a worker. The owner sets RPO 15 minutes and RTO 4 hours for orders data. Step 1: PostgreSQL flexible server takes automatic backups with point-in-time restore, which meets 15 minutes; enable geo-redundant backup so a restore in the paired region is possible. Step 2: Blob Storage gets soft delete, versioning and point-in-time restore for block blobs. Step 3: the API and worker are stateless containers rebuilt from Bicep and the image registry, so no backup is needed, only the pipeline. Step 4: a VM still running a legacy report job gets Azure Backup with daily policy, since its RPO is 24 hours. Site Recovery is not needed because nothing stateful runs on VMs that must fail over in minutes.",
      },
      {
        title: "Timed restore drill for a VM (paid lab)",
        explanation: "Azure Backup for VMs is a paid service (an instance fee plus storage), so use a tiny VM, keep the drill short and delete everything after. A free alternative is a PostgreSQL point-in-time restore on a trial credit or a blob version restore. Step 1: enable backup and trigger a first backup. Step 2: when the job completes, list recovery points. Step 3: restore disks to rg-restore-drill and create a VM from them, timing each step. Step 4: sign in or curl the app and check a marker file you created before the backup exists. Step 5: stop protection, delete backup data and delete both resource groups.",
        code: {
          lang: "bash",
          code: "az backup vault create -g rg-lab -n rsv-lab -l westeurope\naz backup protection enable-for-vm -g rg-lab --vault-name rsv-lab \\\n  --vm vm-api01 --policy-name DefaultPolicy\naz backup protection backup-now -g rg-lab --vault-name rsv-lab \\\n  --container-name vm-api01 --item-name vm-api01 \\\n  --backup-management-type AzureIaasVM\naz backup job list -g rg-lab --vault-name rsv-lab -o table\n# cleanup when done (soft delete keeps data 14 days unless disabled)\naz backup protection disable -g rg-lab --vault-name rsv-lab \\\n  --container-name vm-api01 --item-name vm-api01 \\\n  --backup-management-type AzureIaasVM --delete-backup-data true --yes",
        },
      },
    ],
    cheatSheet: [
      "RPO = acceptable data loss; RTO = acceptable downtime; set both per workload",
      "Replication copies mistakes; backups let you go back in time",
      "Recovery Services vault: VMs, Azure Files, SQL in VM; Backup vault: Blobs, disks, PostgreSQL, AKS",
      "Site Recovery replicates VMs and servers, not PaaS data services",
      "Test failover uses an isolated network and does not stop replication",
      "Restore drills go to a separate resource group, are timed, then cleaned up",
      "Protect vaults with soft delete, immutability and multi-user authorisation",
    ],
    quiz: [
      {
        q: "The business can lose at most 15 minutes of orders. Which target is that?",
        options: ["RTO", "SLA", "RPO", "MTTR"],
        answer: 2,
        why: "RPO measures acceptable data loss in time.",
      },
      {
        q: "A bug overwrote customer records an hour ago. The database is zone redundant. What restores the data?",
        options: ["Failing over to another zone", "A point-in-time restore from before the bug", "Adding a read replica", "Scaling up the database"],
        answer: 1,
        why: "Zone redundancy copied the bad writes; only an older recovery point has the correct data.",
      },
      {
        q: "Which does Azure Site Recovery replicate?",
        options: ["Azure SQL Database", "Azure Blob Storage accounts", "Microsoft Entra ID users", "Azure VMs and on-premises servers"],
        answer: 3,
        why: "Site Recovery replicates machines; platform services use their own geo-replication features.",
      },
      {
        q: "What is the main purpose of a test failover?",
        options: ["Rehearse recovery in an isolated network without affecting production", "Move production permanently to another region", "Delete old recovery points", "Reduce replication cost"],
        answer: 0,
        why: "Test failover proves the plan works while replication and production keep running.",
      },
      {
        q: "Why restore into a separate resource group during a drill?",
        options: ["It is the only option Azure Backup offers", "It makes the restore faster", "It avoids overwriting production while you test", "It reduces backup storage cost"],
        answer: 2,
        why: "A drill must prove recovery without risking the live system.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write RPO and RTO targets for three parts of the sample app: the marketing site, the orders database and uploaded invoices in Blob Storage, with one line of reasoning each.",
        hint: "Ask what losing an hour of data and an hour of downtime would cost for each part.",
        solution: "Marketing site: RPO 24 h, RTO 8 h. Static, rebuilt from git; low impact.\nOrders database: RPO 15 min, RTO 4 h. Lost orders mean lost revenue.\nInvoices (blobs): RPO 1 h, RTO 24 h. Legal record; must not be lost,\n  but customers can wait a day to download them.",
      },
      {
        level: "medium",
        task: "Turn on soft delete and versioning on a lab storage account, delete and overwrite a blob, then recover both.",
        hint: "Use az storage account blob-service-properties update. Undelete with az storage blob undelete; list versions with --include v.",
        solution: "az storage account blob-service-properties update -g rg-lab -n stlab01 \\\n  --enable-delete-retention true --delete-retention-days 7 --enable-versioning true\n# upload v1, upload v2 over it, then delete the blob\naz storage blob undelete --account-name stlab01 -c docs -n a.txt --auth-mode login\naz storage blob list --account-name stlab01 -c docs --include v \\\n  --query \"[].{name:name,version:versionId}\" -o table --auth-mode login\n# with versioning on, undelete does not make a version current:\n# copy the wanted versionId over the blob to restore it (v2, or v1)\n# cleanup: az group delete -n rg-lab --yes",
      },
      {
        level: "hard",
        task: "Design the recovery plan for a region outage: API on Container Apps, PostgreSQL flexible server, Blob Storage with GRS, RTO 4 hours. List the order of steps and what you must have prepared in advance.",
        hint: "Think about data first, then compute, then traffic. What must already exist in the second region?",
        solution: "Prepared: Bicep for the whole stack, images in a geo-replicated registry,\n  geo-redundant DB backups, GRS storage, runbook, DNS TTL 300 s.\n1. Declare disaster; confirm region status in Azure Service Health.\n2. Restore PostgreSQL from geo-backup into the secondary region.\n3. Start storage account failover to the secondary region (accept RPO).\n4. Deploy Container Apps environment and apps from Bicep to secondary.\n5. Point app settings and Key Vault secrets at the new DB and storage.\n6. Smoke test, then switch DNS or Front Door origin to the new region.\n7. Record times; plan failback after the primary recovers.",
      },
    ],
    faq: [
      { q: "Is geo-redundant storage a backup?", a: "No. It keeps a copy in another region for disasters, but deletes and overwrites are copied too. Use soft delete, versioning or Azure Backup for recovery from mistakes." },
      { q: "How much does Azure Backup cost?", a: "You pay a monthly fee per protected instance based on its size, plus the storage used by recovery points. Small lab VMs cost little, but remember to delete backup data afterwards." },
      { q: "Do I need Site Recovery if my app runs on PaaS services?", a: "Usually not. Stateless containers are redeployed from code, and databases and storage have their own geo-replication or geo-restore features. Site Recovery is for virtual machines and servers." },
      { q: "How often should we run restore drills?", a: "At least once or twice a year per critical workload, and after any major change to the architecture. Many teams rotate drills so one system is tested each month." },
    ],
  },

  "azure-reliability/azure-landing-zone": {
    plain: [
      "When a company has one app in Azure, one subscription and a few rules are fine. When ten teams arrive, things get messy fast: different naming, open networks, logs in many places, and nobody sure who can change what. A landing zone is a prepared environment that solves this before the teams arrive.",
      "It works like a well-planned business park. The roads, power, security desk and rules are built once by a central platform team. Each new tenant gets a ready unit, called an application landing zone, and only fits out its own space.",
      "Azure gives you building blocks for this. Management groups are folders above subscriptions; anything set on a folder applies to everything inside it. Subscriptions separate workloads and their limits. Azure Policy enforces rules, such as only using approved regions. A central Log Analytics workspace collects logs, and a hub network connects everything.",
      "Microsoft publishes a reference design, the Azure landing zone architecture, with ready templates in Bicep and Terraform. Small organisations can start with a simplified version and grow into the full design. The important part is deciding the structure early, because moving subscriptions and networks later is much harder.",
    ],
    deepDive: [
      {
        heading: "Shaping the management group tree",
        body: "Every tenant has a tenant root group. Create one intermediate root, for example Contoso, under it and build below that, so you never assign things at the tenant root by accident. The reference design has Platform (for shared services), Landing zones (with Corp and Online children), Sandbox and Decommissioned. Organise by the rules each group needs, not by departments, because policy is the reason the tree exists. Keep it shallow: Azure allows up to six levels below the root, but three or four is easier to reason about. Management groups are free. Creating the first ones may require elevated access in Microsoft Entra ID, so practise in a personal test tenant, not your company's.",
        bullets: ["Intermediate root under the tenant root group", "Platform, Landing zones, Sandbox, Decommissioned", "Group by policy needs, not the org chart", "Up to six levels deep; aim for three or four"],
      },
      {
        heading: "Platform and application subscriptions",
        body: "A subscription is a unit of billing, access and quota. The platform team owns a few platform subscriptions: Identity for domain controllers or identity services if you need them, Management for the central Log Analytics workspace, automation and monitoring, and Connectivity for the hub network, firewall, gateways and private DNS zones. Small organisations may merge these into one platform subscription at first. Each workload gets its own application subscription per environment, such as checkout-prod and checkout-dev. That keeps blast radius small, makes cost reporting obvious, and avoids teams hitting each other's quotas. Subscription vending automates creating them: a request with owner, budget and network size becomes a subscription placed in the right management group, with tags, a spoke network and role assignments already in place.",
        visual: {
          type: "flow",
          title: "Subscription vending",
          steps: [
            { label: "Request", detail: "Team, workload, environment, budget, network size" },
            { label: "Create", detail: "New subscription through billing APIs" },
            { label: "Place", detail: "Move into Corp or Online management group" },
            { label: "Configure", detail: "Tags, budget, spoke VNet, peering, roles" },
            { label: "Hand over", detail: "Team deploys under inherited policy" },
          ],
        },
      },
      {
        heading: "Assigning policy at scale",
        body: "Policy definitions describe one rule; initiatives group many rules. Assign them at management groups so every subscription below inherits them. Effects decide what happens. Deny blocks non-compliant deployments, such as a region outside the allowed list. Audit only reports. Modify adds or changes properties, such as tags. DeployIfNotExists creates a related resource, such as a diagnostic setting that sends logs to the central workspace; it needs a managed identity on the assignment and a remediation task for existing resources. Roll out new Deny policies in Audit mode first, read the compliance results, then switch to Deny. Use exemptions with an expiry date for justified exceptions.",
        bullets: ["Deny: block bad deployments", "Audit: report only, good for rollout", "Modify: fix tags and properties", "DeployIfNotExists: add diagnostics, needs identity", "Exemptions with expiry for real exceptions"],
      },
      {
        heading: "Central logging",
        body: "Put one Log Analytics workspace (or one per region if data residency requires it) in the management subscription. Send every subscription's activity log there, and use DeployIfNotExists policies to create diagnostic settings for resources as they are created. Grant workload teams resource-context access, so they can query logs for their own resources without seeing everyone else's. Security tools such as Defender for Cloud and Microsoft Sentinel can use the same workspace or a dedicated security workspace. Decide retention per table, since audit logs may need a year while debug logs need days. Centralising does not mean everyone sees everything; it means logs exist in one known place when an incident happens.",
      },
      {
        heading: "Connecting the network",
        body: "The Connectivity subscription holds the hub: a virtual network with Azure Firewall or a network virtual appliance, VPN or ExpressRoute gateways to on-premises, Azure Bastion, and private DNS zones for private endpoints. Each application landing zone gets a spoke virtual network peered to the hub, with routes that send outbound traffic through the firewall. Azure Virtual WAN is a Microsoft-managed alternative to a self-built hub that suits many regions and branches. Plan IP address space for the whole organisation before the first spoke: give each region a large block, such as 10.0.0.0/16 for the hub region, and give each spoke a non-overlapping slice. Online workloads may not need a spoke at all if they only use public PaaS endpoints.",
        visual: {
          type: "layers",
          title: "Hub and spoke traffic path",
          layers: [
            { label: "On-premises", detail: "VPN or ExpressRoute into the hub" },
            { label: "Hub VNet (Connectivity)", detail: "Firewall, gateways, Bastion, private DNS" },
            { label: "Peering", detail: "Hub to each spoke, no spoke-to-spoke by default" },
            { label: "Spoke VNet (application landing zone)", detail: "App subnets, private endpoints" },
            { label: "Workload", detail: "Container Apps, databases, VMs" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Start small or start with the full reference",
        columns: [
          { title: "Simplified start", points: ["One platform subscription", "Landing zones and Sandbox groups only", "A handful of key policies", "Hub network added when needed"] },
          { title: "Full reference design", points: ["Identity, Management, Connectivity subscriptions", "Corp, Online, Sandbox, Decommissioned", "Large policy initiatives", "Hub and spoke or Virtual WAN from day one", "Deployed with Bicep or Terraform accelerators"] },
        ],
      },
    ],
    examples: [
      {
        title: "A landing zone for a 40-person company",
        explanation: "Fabrikam has two product teams and plans three more. Step 1: create an intermediate root, Fabrikam, with Platform, Landing zones (Corp and Online), Sandbox and Decommissioned. Step 2: start with one platform subscription holding the Log Analytics workspace and a small hub network; split it later. Step 3: assign policies at Fabrikam: allowed regions, required tags, and diagnostic settings to the central workspace. At Corp, deny public IPs on network interfaces. Step 4: give each team prod and dev subscriptions under Online, since their apps are public PaaS. Step 5: Sandbox subscriptions get a 100 budget and no hub peering. Step 6: write the IP plan: hub 10.0.0.0/22, spokes as /24 blocks from 10.1.0.0/16.",
      },
      {
        title: "Rolling out a new guardrail safely",
        explanation: "The security team wants to block storage accounts that allow public blob access. Step 1: assign the built-in policy at the Landing zones group with the Audit effect. Step 2: after a day, read compliance results: three accounts are non-compliant. Step 3: contact the owners, fix two, and add an exemption with a 60 day expiry for the third, which hosts public product images and is being moved behind a CDN. Step 4: change the assignment to Deny. Step 5: try to create a non-compliant account in a test subscription to prove the block works. Rollback is switching the effect back to Audit.",
        code: {
          lang: "bash",
          code: "az policy state summarize \\\n  --management-group mg-landingzones -o table\naz policy state list --management-group mg-landingzones \\\n  --filter \"complianceState eq 'NonCompliant'\" \\\n  --query \"[].{resource:resourceId, policy:policyDefinitionName}\" -o table",
        },
      },
    ],
    cheatSheet: [
      "Create an intermediate root management group; never assign at the tenant root",
      "Policy and roles on a management group are inherited by all subscriptions below",
      "Platform: Identity, Management (logs), Connectivity (hub); apps get their own subscriptions",
      "Roll out Deny policies as Audit first, then switch",
      "DeployIfNotExists and Modify need a managed identity and remediation tasks",
      "One central workspace in the management subscription, resource-context access for teams",
      "Plan non-overlapping address space for every region and spoke before the first peering",
    ],
    quiz: [
      {
        q: "You assign an 'Allowed locations' policy to a management group. A new subscription is moved in next month. What happens?",
        options: ["The policy must be assigned again", "It inherits the policy automatically", "Only existing resources are checked", "The subscription is rejected"],
        answer: 1,
        why: "Assignments at a management group apply to every current and future subscription below it.",
      },
      {
        q: "Which subscription normally holds the hub virtual network and firewall?",
        options: ["Connectivity", "Management", "Identity", "Sandbox"],
        answer: 0,
        why: "Connectivity is the platform subscription for shared networking.",
      },
      {
        q: "What is the safest way to introduce a new Deny policy?",
        options: ["Assign it with Deny at the tenant root", "Assign it to one resource group only", "Assign it with Audit, review compliance, then switch to Deny", "Announce it and enforce later without testing"],
        answer: 2,
        why: "Audit mode shows what would break before you block anything.",
      },
      {
        q: "Why give each workload its own subscription?",
        options: ["Azure requires it", "It makes peering unnecessary", "It removes the need for policy", "It limits blast radius, simplifies cost and access, and separates quotas"],
        answer: 3,
        why: "Subscriptions are boundaries for billing, access and limits.",
      },
      {
        q: "What does a DeployIfNotExists policy need to fix existing resources?",
        options: ["A managed identity on the assignment and a remediation task", "A Key Vault", "A Premium subscription", "Manual approval for every resource"],
        answer: 0,
        why: "It deploys resources on your behalf, so it needs permissions and a remediation run for existing items.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Draw the management group tree for a company with three product teams, a shared platform team and a need for experiments. Name every group and say which subscriptions go where.",
        hint: "Start from the reference design and remove anything you do not need yet.",
        solution: "Tenant root group\n  Contoso (intermediate root)\n    Platform: sub-platform (logs, hub network)\n    Landing zones\n      Corp: sub-hr-prod, sub-hr-dev (private apps)\n      Online: sub-shop-prod, sub-shop-dev, sub-api-prod, sub-api-dev\n    Sandbox: sub-sandbox-01 (budget, no hub peering)\n    Decommissioned: empty until a subscription retires",
      },
      {
        level: "medium",
        task: "In a personal test tenant, create the Contoso and Landing zones management groups, move a test subscription in, and assign the Allowed locations policy. Prove it blocks a deployment to another region.",
        hint: "You need permission to manage management groups; in a new tenant, a Global Administrator can elevate access. Use the built-in definition ID e56962a6-4747-49cd-b67b-bf8b01975c4c.",
        solution: "az account management-group create -n mg-contoso --display-name Contoso\naz account management-group create -n mg-lz --display-name \"Landing zones\" --parent mg-contoso\naz account management-group subscription add -n mg-lz --subscription <subscription-id>\naz policy assignment create -n allowed-locations \\\n  --scope /providers/Microsoft.Management/managementGroups/mg-lz \\\n  --policy e56962a6-4747-49cd-b67b-bf8b01975c4c \\\n  --params '{\"listOfAllowedLocations\":{\"value\":[\"westeurope\"]}}'\naz group create -n rg-test -l eastus   # resource group: allowed (policy checks resources)\naz storage account create -g rg-test -n sttest<unique> -l eastus   # expect RequestDisallowedByPolicy\n# cleanup: delete assignment, move subscription back, delete groups",
      },
      {
        level: "hard",
        task: "Design the IP address plan for a hub and four spokes in West Europe and a second hub with two spokes in North Europe, leaving room to grow, and on-premises using 192.168.0.0/16.",
        hint: "Give each region a large block, the hub a small slice at the start, and spokes equal slices. Avoid the on-premises range completely.",
        solution: "West Europe region block: 10.0.0.0/14 (10.0.0.0 - 10.3.255.255)\n  Hub: 10.0.0.0/22 (firewall, gateway, Bastion subnets)\n  Spokes: 10.1.0.0/20, 10.1.16.0/20, 10.1.32.0/20, 10.1.48.0/20\n  Reserved for growth: rest of 10.1.0.0/16 and 10.2.0.0/15\nNorth Europe region block: 10.4.0.0/14\n  Hub: 10.4.0.0/22\n  Spokes: 10.5.0.0/20, 10.5.16.0/20\nOn-premises 192.168.0.0/16: no overlap with any Azure range.",
      },
    ],
    faq: [
      { q: "Do small companies need a landing zone?", a: "They need the ideas, not necessarily the full design. A few management groups, separate subscriptions per environment, a handful of policies and one central workspace give most of the benefit for little effort." },
      { q: "Does a landing zone cost money?", a: "Management groups, policy and RBAC are free. Costs come from what you deploy into the platform, such as Azure Firewall, gateways and log ingestion, so add those when you need them." },
      { q: "Should I use the Bicep or Terraform accelerator?", a: "Use the one your team already knows. Both are maintained by Microsoft and deploy the same reference design, and both can be customised before you deploy." },
      { q: "Can I change the management group tree later?", a: "Yes, you can move subscriptions and groups, but policy and role inheritance change immediately when you do, so plan moves carefully and test in a non-production branch of the tree." },
    ],
  },

  "azure-reliability/azure-migration-review": {
    plain: [
      "Moving existing systems into Azure is a project with three phases. First you assess: find out what you have, how it connects and how big it really is. Then you migrate: move each piece in the way that suits it. Finally you validate: prove it works in Azure before you switch off the old system.",
      "Azure Migrate is the free hub that helps with the first two phases. A small appliance in your data centre discovers servers, measures their CPU, memory and disk use, and maps which servers talk to each other. It then estimates the right Azure sizes and monthly cost, and can replicate machines to Azure when you are ready.",
      "Not everything has to move the same way. Some servers move as they are (rehost). Some move onto a managed service with small changes (replatform). Some are rewritten (refactor), replaced by a SaaS product, kept where they are, or simply retired. Choosing per workload is called a migration strategy.",
      "Some servers must stay on-premises, for example because of a factory machine or a data rule. Azure Arc lets you manage them from Azure anyway. After the move, a Well-Architected review checks the new setup for reliability, security, cost, operations and performance, and gives you a to-do list.",
    ],
    deepDive: [
      {
        heading: "Assessing workloads",
        body: "Assessment turns a server list into decisions. Azure Migrate discovers machines with an appliance for VMware, Hyper-V or physical servers, or you can import an inventory file. Collect performance data for at least a week, ideally a month including month-end, because sizing from real use is cheaper and more accurate than sizing from old hardware. Agentless dependency analysis shows network connections between servers, which lets you group them into migration waves. Assessments report readiness (supported operating system, boot type, disk sizes), recommended Azure VM sizes or PaaS targets, and estimated monthly cost. Add business data the tool cannot see: owners, maintenance windows, licence terms, and how critical each system is.",
        bullets: ["Discover: appliance or imported inventory", "Measure: a week to a month of performance data", "Map dependencies to form waves", "Readiness, sizing and cost per server", "Add owners, windows and criticality yourself"],
      },
      {
        heading: "Choosing a strategy per workload",
        body: "The Cloud Adoption Framework lists common strategies. Retire systems nobody uses. Retain those that must stay put, and manage them with Arc. Rehost moves VMs unchanged and is fastest, but keeps the patching and operating work. Replatform makes small changes to gain a managed service, such as moving a SQL Server database to Azure SQL Managed Instance or a web app to App Service. Refactor or rearchitect changes code to use cloud-native services such as Container Apps and Service Bus. Replace swaps the system for a SaaS product. A common pattern is to rehost first to meet a data centre exit date, then modernise the most valuable workloads afterwards.",
        visual: {
          type: "tree",
          title: "Migration strategies",
          root: "Each workload",
          children: [
            { label: "Retire", children: ["Unused or duplicate systems"] },
            { label: "Retain", children: ["Must stay on-premises", "Manage with Azure Arc"] },
            { label: "Rehost", children: ["Lift and shift to Azure VMs", "Fastest, least change"] },
            { label: "Replatform", children: ["Database to Azure SQL", "Web app to App Service"] },
            { label: "Refactor or rearchitect", children: ["Containers, queues, serverless", "Most effort, most benefit"] },
            { label: "Replace", children: ["Buy a SaaS product instead"] },
          ],
        },
      },
      {
        heading: "Cutover and validation",
        body: "Migration tools replicate a server's disks to Azure while it keeps running. Before cutover, run a test migration into an isolated network and check the application starts. Lower DNS time-to-live values a few days ahead so the switch spreads quickly. On cutover day, stop the application, let a final replication finish, migrate, update DNS and connection strings, and run the validation checklist: smoke tests, key business transactions, performance against the on-premises baseline, monitoring and alerts firing, and backups configured. Keep the source server switched off but intact until the business owner signs off, because restarting it is your rollback. Only then decommission the source.",
        visual: {
          type: "sequence",
          title: "Cutover night",
          actors: ["Migration team", "Source server", "Azure VM", "Business owner"],
          messages: [
            { from: 0, to: 1, label: "Stop the app, final replication" },
            { from: 0, to: 2, label: "Migrate, start VM, switch DNS" },
            { from: 0, to: 2, label: "Smoke tests and performance checks" },
            { from: 0, to: 3, label: "Results against agreed criteria" },
            { from: 3, to: 0, label: "Sign-off (or rollback to source)" },
            { from: 0, to: 1, label: "Decommission after hold period" },
          ],
        },
      },
      {
        heading: "Managing hybrid servers with Azure Arc",
        body: "Azure Arc-enabled servers install the Connected Machine agent (azcmagent) on a Windows or Linux machine anywhere: on-premises, at the edge or in another cloud. The machine then appears as an Azure resource in a resource group, with tags, RBAC and a managed identity. From there you can apply Azure Policy and machine configuration, collect logs with the Azure Monitor agent, protect it with Defender for Servers, and patch it with Azure Update Manager. Connecting a server to Arc is free; the services you turn on, such as Defender or log ingestion, are billed as normal. For practice, use a local Linux VM on your own laptop, not an Azure VM, because Arc is designed for machines outside Azure.",
        bullets: ["Agent: azcmagent connect with tenant, subscription, resource group, region", "Server becomes an Azure resource with tags and RBAC", "Policy, Monitor, Defender, Update Manager", "Arc connection free; added services billed"],
      },
      {
        heading: "Running a Well-Architected review",
        body: "The Azure Well-Architected Framework has five pillars: reliability, security, cost optimization, operational excellence and performance efficiency. A review asks structured questions under each pillar about the workload as built. Microsoft offers a free Well-Architected Review assessment that produces a score and recommendations, and Azure Advisor shows matching findings from your real resources. Do the review with the people who run the workload, record each finding with a pillar, risk and owner, and accept trade-offs openly: more reliability usually costs more, and stronger security can add operating effort. Repeat the review after major changes. The Cloud Adoption Framework covers the organisation around it, from strategy and planning to governance and management.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Cloud Adoption Framework and Well-Architected: different altitudes",
        layers: [
          { label: "Business strategy", detail: "Why move: costs, risk, speed, data centre exit" },
          { label: "Cloud Adoption Framework", detail: "Plan, ready landing zones, adopt, govern, manage" },
          { label: "Migration programme", detail: "Waves, strategies, cutovers, Azure Migrate" },
          { label: "Well-Architected Framework", detail: "Review each workload across five pillars" },
          { label: "Workload", detail: "VMs, databases, containers, networks" },
        ],
      },
    ],
    examples: [
      {
        title: "Planning waves for a small data centre",
        explanation: "Contoso has 24 servers. Step 1: an Azure Migrate appliance discovers them and collects a month of performance data. Step 2: dependency analysis shows three clusters: an intranet with its SQL Server, an ERP with two app servers and a database, and a file server used by everyone. Step 3: strategies: retire 4 unused servers, retain the factory control server and connect it to Arc, replatform the intranet database to Azure SQL Managed Instance, rehost the ERP unchanged, and move file shares to Azure Files. Step 4: waves: wave 1 is the intranet (low risk, learn the process), wave 2 the file server, wave 3 the ERP during its quiet month. Step 5: each wave has a test migration, validation checklist and rollback plan.",
      },
      {
        title: "Connecting a retained server to Azure Arc (lab)",
        explanation: "Prerequisites: a Linux VM on your own laptop with internet access, an Azure subscription and a resource group. Step 1: in the portal, Azure Arc, Add a server, generate a script; it downloads and installs the agent. Step 2: connect with your tenant and subscription. Step 3: evidence: the machine appears in the resource group with status Connected, and azcmagent show reports Connected locally. Step 4: assign a built-in audit policy to the resource group and see the server's compliance. Cleanup: run azcmagent disconnect on the machine, which also removes the Azure resource, then uninstall the agent.",
        code: {
          lang: "bash",
          code: "# after installing the agent from the portal-generated script\nsudo azcmagent connect \\\n  --resource-group rg-arc-lab \\\n  --tenant-id <tenant-id> \\\n  --subscription-id <subscription-id> \\\n  --location westeurope \\\n  --tags env=lab,owner=ops\nsudo azcmagent show          # Agent Status: Connected\n# cleanup\nsudo azcmagent disconnect",
        },
      },
    ],
    cheatSheet: [
      "Assess, migrate, validate: never decommission the source before sign-off",
      "Collect at least a week of performance data before sizing; include month-end",
      "Use dependency analysis to group servers that must move together into one wave",
      "Strategies: retire, retain, rehost, replatform, refactor or rearchitect, replace",
      "Lower DNS TTL days before cutover; keep the source intact as rollback",
      "Azure Arc: azcmagent connect makes an outside server an Azure resource",
      "Well-Architected pillars: reliability, security, cost, operational excellence, performance",
    ],
    quiz: [
      {
        q: "Why collect performance data instead of copying the old server's hardware size?",
        options: ["Azure requires it for billing", "Real usage is often far below the hardware, so sizes and costs are more accurate", "It is the only way to install the agent", "Performance data is needed for DNS"],
        answer: 1,
        why: "Old servers are usually oversized; measured use leads to right-sized, cheaper VMs.",
      },
      {
        q: "Moving a SQL Server database to Azure SQL Managed Instance with small changes is an example of which strategy?",
        options: ["Retire", "Rehost", "Replace", "Replatform"],
        answer: 3,
        why: "It moves onto a managed platform with limited changes, rather than lifting the VM as it is.",
      },
      {
        q: "What is the rollback plan during a typical server cutover?",
        options: ["Restart the intact source server and point DNS back", "Delete the Azure VM and hope", "Restore from an Azure Backup taken last year", "There is no rollback after replication"],
        answer: 0,
        why: "Keeping the source unchanged until sign-off makes switching back quick and safe.",
      },
      {
        q: "What does Azure Arc give an on-premises server?",
        options: ["A free Azure VM", "Automatic migration to Azure", "An Azure resource identity so Policy, Monitor and Defender can manage it", "A VPN connection to every VNet"],
        answer: 2,
        why: "Arc projects the server into Azure Resource Manager for management, without moving it.",
      },
      {
        q: "Which is not a Well-Architected pillar?",
        options: ["Reliability", "Cost optimization", "Operational excellence", "Migration speed"],
        answer: 3,
        why: "The five pillars are reliability, security, cost optimization, operational excellence and performance efficiency.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Choose a migration strategy for each: an unused print server, an old CRM replaced by a SaaS subscription, a Windows web app on IIS, and a factory control PC.",
        hint: "Match each to retire, replace, replatform or rehost, and retain.",
        solution: "Print server: retire (nobody uses it).\nOld CRM: replace (move data to the SaaS product, then retire).\nIIS web app: replatform to App Service, or rehost to a VM if blocked.\nFactory control PC: retain on-premises and manage with Azure Arc.",
      },
      {
        level: "medium",
        task: "Write a validation checklist with pass criteria for cutting over a web app and its database to Azure.",
        hint: "Cover function, performance, operations, security and rollback. Each line needs a measurable pass condition.",
        solution: "1. Home page and login return 200 within 1 s (synthetic test).\n2. Create, read and update an order end to end; data appears in DB.\n3. p95 latency within 10% of the on-premises baseline for 1 hour.\n4. Application Insights receives requests; failure-rate alert enabled.\n5. Backups configured and first backup succeeded.\n6. Only expected ports open; secrets come from Key Vault.\n7. Rollback: source powered off but intact; DNS TTL 300 s.\n8. Business owner signs off; source decommissioned after 14 days.",
      },
      {
        level: "hard",
        task: "Run a mini Well-Architected review of the sample app (Container Apps API and worker, PostgreSQL flexible server, Blob Storage, single region). Give one finding per pillar with risk and a fix.",
        hint: "Think about single points of failure, secrets, idle cost, deployment process and scaling limits.",
        solution: "Reliability: single region, no zone redundancy on DB. Risk high.\n  Fix: zone-redundant HA, geo-redundant backups, tested restore drill.\nSecurity: storage allows public network access. Risk high.\n  Fix: private endpoint, disable public access, managed identity only.\nCost: dev environment keeps 2 replicas overnight. Risk low.\n  Fix: minimum replicas 0 in dev; budget alerts.\nOperational excellence: manual portal deploys. Risk medium.\n  Fix: Bicep plus pipeline with health-gated revisions.\nPerformance: worker scales on CPU, not queue length. Risk medium.\n  Fix: KEDA scale rule on Service Bus queue depth.",
      },
    ],
    faq: [
      { q: "Is Azure Migrate free?", a: "The Azure Migrate discovery, assessment and server migration tools are free to use. You pay for the Azure resources you migrate into, and some optional features or third-party tools may have their own costs." },
      { q: "Should we rehost everything first and modernise later?", a: "Often, yes, when there is a deadline such as a data centre contract ending. But plan the modernisation work, because rehosted servers keep all their old patching and operating effort." },
      { q: "Can Azure Arc manage servers in other clouds?", a: "Yes. Arc-enabled servers work on Windows and Linux machines in any data centre, at the edge or in other public clouds, as long as the agent can reach Azure." },
      { q: "What is the difference between the Cloud Adoption Framework and the Well-Architected Framework?", a: "The Cloud Adoption Framework guides the organisation's whole journey to the cloud, from strategy to governance. The Well-Architected Framework reviews the design of individual workloads." },
    ],
  },
};

export default extra;
