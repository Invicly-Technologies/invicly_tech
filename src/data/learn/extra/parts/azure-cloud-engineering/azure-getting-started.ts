import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-getting-started/azure-cloud-map": {
    plain: [
      "Azure is Microsoft's public cloud. Instead of buying servers, you rent computing power, storage, databases and many ready-made services, and pay for what you use. Everything runs in Microsoft data centres spread across the world, and you choose which location your things live in.",
      "Cloud services come in three broad styles. With IaaS (infrastructure as a service) you rent virtual machines and networks and look after the operating system yourself. With PaaS (platform as a service) you hand over your code or data and Microsoft runs the servers underneath. With SaaS (software as a service), such as Microsoft 365, you just use a finished product.",
      "Whichever style you pick, security is shared. Microsoft always looks after the buildings, hardware and the physical network. You always look after your data, your user accounts and who has access. The parts in between, such as patching the operating system, move from you to Microsoft as you go from IaaS to PaaS to SaaS.",
      "A region is a named location, such as West Europe or East US, made of data centres close together. Many regions are split into availability zones: separate buildings with their own power, cooling and network. If one zone has a fire or power cut, resources in the other zones keep running.",
      "Not every service exists in every region, and some regions have no zones. Before you design something, check that the services, sizes and zone support you need are offered where you want to run, and that the location fits any rules about where data may be stored.",
    ],
    deepDive: [
      {
        heading: "Shared responsibility, layer by layer",
        body: "The shared responsibility model is a list of jobs and who does each one. Microsoft always owns the physical layer: data centres, hosts and the network between them. You always own information and data, devices that connect, and accounts and identities. Between those sits a middle band: the operating system, network controls, applications and identity infrastructure. In IaaS most of the middle band is yours. In PaaS Microsoft takes the operating system and runtime. In SaaS almost everything except your data, users and settings is Microsoft's.\n\nThis matters on day one. If you run a VM and never patch it, that is your gap, not Microsoft's. If you put a storage account on the public internet with anonymous access, Azure will happily serve your files to anyone. Moving up to PaaS reduces chores, but it never removes your duty to control access and protect data.",
        bullets: ["Always yours: data, accounts, access, endpoints", "Always Microsoft's: buildings, hosts, physical network", "Moves with the model: OS, runtime, network controls", "PaaS removes patching chores, not access decisions"],
      },
      {
        heading: "Regions, pairs and data residency",
        body: "Azure has dozens of regions grouped into geographies such as Europe, United Kingdom or United States. A geography usually matches a market with its own data residency and compliance rules, so choose the geography first and the region second.\n\nMany older regions have a paired region in the same geography, for example North Europe with West Europe. Microsoft uses pairs to stagger some platform updates and as the default target for some geo-redundant services, such as geo-redundant storage. Newer regions may have no pair at all; in that case you design cross-region recovery yourself by picking a second region. Do not assume a pair exists, and do not assume you must use it: you can replicate data to any region your design needs, as long as the services support it.",
        bullets: ["Pick geography for law and latency, then the region", "Pairs exist for many but not all regions", "Geo-redundant storage replicates to the paired region", "Regions differ in price, services and capacity"],
      },
      {
        heading: "Availability zones: zonal versus zone-redundant",
        body: "A region with zone support has at least three availability zones. Services use them in two ways. A zone-redundant service spreads itself across zones for you: zone-redundant storage keeps three copies in three zones, and many PaaS services offer a zone redundancy setting. A zonal resource is pinned to one zone you choose, such as a VM in zone 2; to survive a zone failure you deploy several zonal copies in different zones and put a load balancer in front.\n\nZone numbers are logical. Zone 1 in your subscription might be a different physical zone from zone 1 in another subscription. That is fine inside one subscription, but if you coordinate across subscriptions, check the zone mapping rather than matching numbers. Zones protect against data centre failures, not against a whole region going down; for that you need a second region.",
        visual: {
          type: "compare",
          title: "Two ways to use zones",
          columns: [
            { title: "Zone-redundant", points: ["Azure spreads copies across zones", "One setting, such as ZRS storage", "Survives one zone failing", "Not offered by every service or tier"] },
            { title: "Zonal", points: ["You pin a resource to zone 1, 2 or 3", "You deploy copies in each zone", "You add a load balancer", "More work, more control"] },
          ],
        },
      },
      {
        heading: "Checking availability before you design",
        body: "Three checks save painful redesigns. First, is the service in the region? The Azure products by region page answers this, and the CLI can list locations for any resource type through az provider show. Second, is the size or tier there? VM sizes, database tiers and GPU types vary a lot; az vm list-skus shows which sizes exist in a region, which zones they support, and whether your subscription is restricted from using them. Third, do you have quota? New and trial subscriptions start with low vCPU quotas per region and per VM family; az vm list-usage shows current use and limits.\n\nRecord the answers in your design notes. A region that has the service but no zone support for it, or no quota for the size you need, is a constraint you want to know before you write any templates.",
        bullets: ["Products by region page: service availability", "az vm list-skus: sizes, zones and restrictions", "az vm list-usage: quota used and available", "Request quota increases before launch, not during"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Choosing a region for a new workload",
        steps: [
          { label: "Data rules", detail: "Which geographies are allowed for this data?" },
          { label: "Users", detail: "Which region is closest to most users?" },
          { label: "Services", detail: "Are all needed services and sizes offered there?" },
          { label: "Resilience", detail: "Does it have zones; where would a second region be?" },
          { label: "Price", detail: "Compare the shortlisted regions in the pricing calculator" },
        ],
      },
    ],
    examples: [
      {
        title: "Picking the service model for a small API",
        explanation: "A team needs to host a Python API with modest traffic and no operations staff. On a VM (IaaS) they would patch Linux, install Python, configure a web server and set up restarts: weekly chores. On App Service or Container Apps (PaaS) they push code or an image, and the platform patches the OS and restarts failed instances. They still own app settings, identities and who can deploy. They choose PaaS because the remaining work matches their skills. They would revisit IaaS only if they needed a kernel module or special OS software that PaaS cannot run.",
      },
      {
        title: "Checking a region before committing",
        explanation: "A design calls for a D-series VM in zones 1 to 3 of westeurope and App Service in the same region. The engineer runs the commands below, confirms the size is offered in all three zones with no restrictions, checks the vCPU quota for that family, and confirms the region offers Microsoft.Web sites. Each output goes into the design notes as evidence.",
        code: {
          lang: "bash",
          code: "az vm list-skus --location westeurope --size Standard_D2s_v5 \\\n  --zone --query \"[].{name:name, zones:locationInfo[0].zones, restricted:restrictions}\" -o json\n\naz vm list-usage --location westeurope \\\n  --query \"[?contains(name.value, 'DSv5')]\" -o table\n\naz provider show --namespace Microsoft.Web \\\n  --query \"resourceTypes[?resourceType=='sites'].locations | [0]\" -o tsv | grep -i \"west europe\"",
        },
      },
    ],
    cheatSheet: [
      "IaaS: you run the OS. PaaS: you run code and settings. SaaS: you configure a finished app.",
      "You always own data, identities, accounts and access, in every service model.",
      "Region = location; availability zone = separate data centres inside that region.",
      "Zone-redundant: Azure spreads copies. Zonal: you pin to one zone and deploy several copies.",
      "az account list-locations -o table lists regions available to your subscription.",
      "az vm list-skus --location REGION --zone -o table shows sizes and their zones.",
      "Zones protect against a data centre failure; a second region protects against a region outage.",
    ],
    quiz: [
      {
        q: "You deploy a web app to App Service. Which task is still yours?",
        options: ["Patching the host operating system", "Replacing failed disks", "Deciding who can deploy and read app settings", "Cooling the data centre"],
        answer: 2,
        why: "In PaaS Microsoft patches and runs the platform, but access control and configuration stay with you.",
      },
      {
        q: "What is an availability zone?",
        options: ["A separate group of data centres within one region", "A pair of regions in the same country", "A virtual network subnet", "A billing area for a subscription"],
        answer: 0,
        why: "Zones are physically separate locations inside a region with independent power, cooling and network.",
      },
      {
        q: "You run three VMs, one each in zones 1, 2 and 3, behind a load balancer. What does this survive?",
        options: ["The loss of the whole region", "The loss of one zone", "An accidental delete of the resource group", "A bad application release"],
        answer: 1,
        why: "Spreading zonal copies covers one zone failing, but not a region outage, deletions or bugs.",
      },
      {
        q: "Which command shows whether a VM size is offered, and in which zones, in a region?",
        options: ["az account show", "az group list", "az vm list-usage", "az vm list-skus --location westeurope --zone"],
        answer: 3,
        why: "list-skus shows sizes, zone support and restrictions; list-usage shows quota, not availability.",
      },
      {
        q: "Why should you not assume zone 1 is the same building across two subscriptions?",
        options: ["Zones are renamed every month", "Logical zone numbers are mapped to physical zones per subscription", "Only one subscription can use zones", "Zone 1 is always the paired region"],
        answer: 1,
        why: "Azure maps logical zone numbers to physical zones independently for each subscription.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Sort these into IaaS, PaaS or SaaS: an Azure VM running Ubuntu, Azure App Service, Microsoft 365 Outlook, Azure Database for PostgreSQL flexible server.",
        hint: "Ask who patches the operating system and who runs the application.",
        solution: "IaaS: Azure VM running Ubuntu (you patch the OS).\nPaaS: Azure App Service (you bring code).\nPaaS: Azure Database for PostgreSQL flexible server (you bring schema and data).\nSaaS: Microsoft 365 Outlook (finished application).",
      },
      {
        level: "medium",
        task: "Using the Azure CLI (Cloud Shell is fine, no resources are created), list the regions available to your subscription and find two regions in Europe that offer Microsoft.Web sites. Expected evidence: two region names in your notes.",
        hint: "Use az account list-locations for names and az provider show for the resource type's locations.",
        solution: "az account list-locations \\\n  --query \"[?metadata.geographyGroup=='Europe'].name\" -o tsv\naz provider show --namespace Microsoft.Web \\\n  --query \"resourceTypes[?resourceType=='sites'].locations | [0]\" -o tsv\n# Compare the lists, for example West Europe and North Europe.",
      },
      {
        level: "hard",
        task: "Design-only: a booking site for UK customers must keep data in the UK and survive a data centre failure. Pick a primary region, say how you would use zones for the app tier and database, and name where a second region would come from if you later need regional recovery.",
        hint: "Start from the UK geography, then check zone support and pairing for its regions.",
        solution: "Geography: United Kingdom, primary region UK South.\nApp tier: zone-redundant PaaS (App Service or Container Apps with zone redundancy).\nDatabase: zone-redundant high availability option on the managed database.\nStorage: ZRS for blobs.\nSecond region: UK West, the pair of UK South, for geo-replicated backups.\nEvidence: products-by-region and az vm list-skus outputs in the notes.",
      },
    ],
    faq: [
      {
        q: "Is the cloud less secure than my own servers?",
        a: "Not by default. Microsoft's physical and platform security is strong, but most cloud incidents come from customer settings such as open storage or weak access control, which remain your job.",
      },
      {
        q: "Does every Azure region have availability zones?",
        a: "No. Many large regions do, but some do not, and not every service supports zones in every region. Check the region list in the reliability documentation.",
      },
      {
        q: "Do I have to use the paired region for disaster recovery?",
        a: "No. Some features such as geo-redundant storage use the pair automatically, but for most services you can choose any suitable second region.",
      },
      {
        q: "Why is the same VM size cheaper in one region than another?",
        a: "Prices vary by region because of local costs, demand and taxes. Compare regions in the pricing calculator once your service and data rules are met.",
      },
    ],
  },

  "azure-getting-started/azure-resource-hierarchy": {
    plain: [
      "Azure organises everything in levels, a bit like folders on a computer. At the top is your tenant, which is your organisation's directory in Microsoft Entra ID. It holds users, groups and app identities. It does not hold servers or databases itself.",
      "Below the tenant you can create management groups. They let you group subscriptions, for example all production subscriptions, and set rules once for the whole group. Every tenant starts with one called the tenant root group.",
      "A subscription is where costs are added up and billed, and where many limits, called quotas, are counted. Teams often get separate subscriptions for production, development and sandbox work, so costs and access stay apart.",
      "Inside a subscription you create resource groups. A resource group is a container for resources that belong together and are created and deleted together, such as one app's web service, database and storage. Delete the group and everything inside goes with it.",
      "All of this is managed by Azure Resource Manager, often shortened to ARM. Whether you click in the portal, type an az command or deploy a template, the request goes to ARM, which checks your access and passes the work to the right service.",
    ],
    deepDive: [
      {
        heading: "Tenant and subscription are different things",
        body: "Beginners often mix up the tenant and the subscription. The tenant is about identity: who can sign in. The subscription is about resources and money: what exists and who pays. A subscription trusts exactly one tenant for sign-in, while one tenant can trust many subscriptions.\n\nYou can see both in the CLI. az account show returns a tenantId and an id; the id is the subscription. If you are a guest in a customer's tenant, you may see their subscriptions as well as your own, under a different tenantId. Moving a subscription to another tenant is possible, but it removes existing role assignments and can break managed identities and Key Vault access, so it is a planned change, not a quick fix.",
        bullets: ["Tenant: users, groups, apps, sign-in", "Subscription: resources, billing, quotas", "One subscription trusts one tenant", "az account show prints both IDs"],
      },
      {
        heading: "Management groups and subscriptions in practice",
        body: "Management groups form a tree under the tenant root group, which is useful for applying the same access or policy to many subscriptions. A management group tree can be up to six levels deep, not counting the root and the subscriptions, but most organisations need only two or three. A common shape is Platform for shared services such as networking and logging, Landing zones or Workloads for applications, Sandbox for experiments, and Decommissioned for subscriptions being closed.\n\nEach subscription sits under exactly one management group. When you move it, it picks up the access and policy of its new parent and loses those of the old one. That is powerful: moving a sandbox subscription into a stricter group immediately applies the stricter rules. It is also risky, so treat moves like a deployment and check the policies and role assignments at the destination first.",
        visual: {
          type: "tree",
          title: "Where to put things",
          root: "Decide the container",
          children: [
            { label: "Different sign-in directory?", children: ["Separate tenant (rare)"] },
            { label: "Different bill, quota or blast radius?", children: ["Separate subscription"] },
            { label: "Same rules for many subscriptions?", children: ["Management group"] },
            { label: "Created and deleted together?", children: ["Same resource group"] },
          ],
        },
      },
      {
        heading: "Resource groups by lifecycle",
        body: "The best rule for resource groups is lifecycle: resources that are deployed, updated and deleted together belong in one group. A lab API, its storage account and its key vault fit in rg-lab-api. A shared virtual network that outlives many apps belongs in its own group. Splitting by resource type, such as one group for all databases, usually backfires because no single team owns the group's lifecycle.\n\nA resource group has a location, but that only says where its metadata is stored. Its resources can be in any region. Resources can be moved between groups and subscriptions for many, but not all, resource types, and moves lock both groups while they run. Names are worth a convention, such as rg-app-env-region, so people can tell what a group is for without opening it.",
        bullets: ["Group by lifecycle, not by resource type", "Group location stores metadata only", "Not every resource type can be moved", "Use a naming pattern such as rg-api-dev-weu"],
      },
      {
        heading: "ARM scopes and resource providers",
        body: "Every resource has an ID that is also its scope path: /subscriptions/ID/resourceGroups/NAME/providers/NAMESPACE/TYPE/NAME. Management groups use /providers/Microsoft.Management/managementGroups/ID. When you assign a role or a policy, you pick one of these paths, and the assignment applies there and below.\n\nThe namespace part, such as Microsoft.Storage or Microsoft.App, names a resource provider: the service that actually creates and manages that type. A subscription must be registered for a provider before you can create its resources. Many common providers are registered automatically, and the portal often registers others for you, but CLI and template deployments can fail with a message that the subscription is not registered to use a namespace. Registering is a subscription-level action that needs a role such as Contributor at that scope.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Creating a resource with an unregistered provider",
        actors: ["Engineer (az CLI)", "Azure Resource Manager", "Microsoft.App provider"],
        messages: [
          { from: 0, to: 1, label: "Create a container app environment" },
          { from: 1, to: 0, label: "Error: subscription not registered for Microsoft.App" },
          { from: 0, to: 1, label: "az provider register --namespace Microsoft.App" },
          { from: 1, to: 2, label: "Register subscription with provider" },
          { from: 0, to: 1, label: "Retry the create" },
          { from: 1, to: 2, label: "Forward the request; resource is created" },
        ],
      },
    ],
    examples: [
      {
        title: "Laying out a small company's Azure estate",
        explanation: "Contoso has one Entra tenant and three teams. They create management groups Platform, Workloads and Sandbox under the tenant root group. Platform holds a connectivity subscription for the shared network. Workloads holds app-prod and app-dev subscriptions, so production costs and access are separate. Sandbox holds one subscription per learner. Inside app-dev, each app gets one resource group per environment, such as rg-orders-dev-weu, holding its app, database and storage. A policy that limits regions is assigned once on Workloads and applies to both app subscriptions.",
      },
      {
        title: "Reading scopes from the CLI",
        explanation: "An engineer wants the exact scope string for a role assignment and wants to know which providers are registered. They read the IDs from the CLI rather than typing them by hand, which avoids typos in long paths.",
        code: {
          lang: "bash",
          code: "az account show --query \"{subscription:id, tenant:tenantId}\" -o table\naz group show --name rg-lab-api --query id -o tsv\n# /subscriptions/<subscription-id>/resourceGroups/rg-lab-api\n\naz account management-group list -o table   # needs read access to management groups\n\naz provider list --query \"[?registrationState=='Registered'].namespace\" -o tsv | sort | head\naz provider register --namespace Microsoft.App --wait",
        },
      },
    ],
    cheatSheet: [
      "Tenant > management groups > subscription > resource group > resource.",
      "Tenant = identity; subscription = billing, quota and access boundary.",
      "Put resources that share a lifecycle in one resource group.",
      "Resource IDs are scope paths: /subscriptions/ID/resourceGroups/NAME/providers/...",
      "Assignments at a scope are inherited by every level below it.",
      "az provider register --namespace Microsoft.App registers a provider for the subscription.",
      "Management group tree: up to six levels below the root, but keep it shallow.",
    ],
    quiz: [
      {
        q: "What is the main purpose of a subscription?",
        options: ["Storing user accounts", "A billing, quota and access boundary for resources", "Grouping resources inside one app", "Routing network traffic"],
        answer: 1,
        why: "Subscriptions collect costs, enforce quotas and act as an access boundary; users live in the tenant.",
      },
      {
        q: "Which resources should share a resource group?",
        options: ["All databases in the company", "Everything in the same region", "Resources created and deleted together", "Resources owned by the same person"],
        answer: 2,
        why: "Grouping by lifecycle lets you deploy, lock and delete them as a unit.",
      },
      {
        q: "A deployment fails because the subscription is not registered to use Microsoft.ContainerInstance. What do you do?",
        options: ["Register the provider with az provider register", "Create a new tenant", "Ask for Global Administrator", "Move the resource group to another region"],
        answer: 0,
        why: "Registering the resource provider for the subscription fixes this error.",
      },
      {
        q: "You move a subscription from the Sandbox management group to Workloads. What happens to access and policy?",
        options: ["Nothing changes until you redeploy", "Both are deleted", "Only billing changes", "It inherits Workloads' assignments and loses Sandbox's"],
        answer: 3,
        why: "Inheritance follows the current parent, so a move changes effective access and policy straight away.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write down the full scope path for a storage account named stlabapi01 in resource group rg-lab-api, using a placeholder subscription ID.",
        hint: "Subscription, then resource group, then providers, namespace, type and name.",
        solution: "/subscriptions/<subscription-id>/resourceGroups/rg-lab-api/providers/Microsoft.Storage/storageAccounts/stlabapi01",
      },
      {
        level: "medium",
        task: "In your lab subscription, check whether Microsoft.App is registered, register it if not, and record the registrationState before and after as evidence.",
        hint: "az provider show returns registrationState; the register command has a --wait flag.",
        solution: "az provider show --namespace Microsoft.App --query registrationState -o tsv\naz provider register --namespace Microsoft.App --wait\naz provider show --namespace Microsoft.App --query registrationState -o tsv\n# Expected: NotRegistered (or Registered), then Registered.\n# Rollback is rarely needed; unregistering fails while resources of that type exist.",
      },
      {
        level: "hard",
        task: "Design-only: Fabrikam has a web shop (prod and test), a shared hub network and a data science team that experiments freely. Propose management groups, subscriptions and example resource groups, and say where you would assign an allowed-regions policy.",
        hint: "Separate blast radius and bills with subscriptions; use management groups for shared rules.",
        solution: "Tenant root group\n  Platform: sub-connectivity (rg-hub-network-weu)\n  Workloads: sub-shop-prod (rg-shop-prod-weu), sub-shop-test (rg-shop-test-weu)\n  Sandbox: sub-datasci-lab (one rg per experiment, tagged with expiry)\nAllowed-regions policy: assign on Platform and Workloads.\nSandbox gets looser rules but a budget per subscription.",
      },
    ],
    faq: [
      {
        q: "Do I need management groups for a personal lab?",
        a: "No. A single subscription with resource groups is enough. Management groups pay off once you have several subscriptions that need the same rules.",
      },
      {
        q: "Can one resource be in two resource groups?",
        a: "No. Each resource belongs to exactly one resource group, although it can be moved to another for many resource types.",
      },
      {
        q: "What happens to resources if I delete a resource group?",
        a: "Every resource inside it is deleted too. Locks on the group or its resources block the delete, which is why important groups get a CanNotDelete lock.",
      },
    ],
  },

  "azure-getting-started/azure-sandbox-costs": {
    plain: [
      "Before you build anything, set up a lab that is safe for your wallet. You need an Azure subscription you are allowed to experiment in. New users can start with the Azure free account, which gives a time-limited credit and some services free for a period; check the current terms on the offer page, because they change. A company may give you a sandbox subscription instead.",
      "You can work in two places. The Azure portal is the website where you click through settings. Cloud Shell is a terminal inside the portal with the Azure CLI already signed in. You can also install the Azure CLI on your own computer and sign in with az login.",
      "The CLI always works against one subscription at a time, called the current context. If you have access to several, set the right one with az account set and check it with az account show. Doing this first prevents the classic mistake of creating lab resources in a work subscription.",
      "Put everything for one lab in one resource group, and give it tags such as env=lab, owner and an expiry date. Then add a budget in Cost Management, which emails you as spending passes a threshold. A budget only warns you; it does not switch anything off.",
      "When you finish, delete the resource group. That removes every resource inside it in one step and stops the charges for them. A quick check afterwards confirms nothing is left behind.",
    ],
    deepDive: [
      {
        heading: "Portal, Cloud Shell or local CLI",
        body: "The portal is best for exploring: it shows options you did not know existed and links to documentation. The downside is that clicks are hard to repeat. The Azure CLI turns each step into a command you can save in a script and run again.\n\nCloud Shell gives you the CLI, PowerShell, Bicep and common tools in the browser, already signed in as you. It can run without a storage account, which gives a fresh session each time, or with an Azure Files share attached so your home directory persists; that share is a small cost. A local install is better for longer work with your own editor. Install it from the official instructions for your operating system, then run az login, which opens a browser to sign in. Keep the CLI updated with az upgrade, because new services and flags arrive often.",
        bullets: ["Portal: explore and verify", "CLI: repeatable steps you can script", "Cloud Shell: nothing to install", "az version and az upgrade keep the CLI current"],
      },
      {
        heading: "Setting and checking the CLI context",
        body: "After az login the CLI picks a default subscription, which may not be the one you want. az account list shows every subscription you can reach, with IsDefault marking the current one. az account set --subscription with a name or ID switches the context, and az account show confirms it. Using the ID is safer than a name, because names are not unique.\n\nIf you have access to several tenants, add --tenant with the tenant ID to az login. In scripts, set the subscription at the top and print it, so logs prove where changes went. You can also set defaults such as a resource group and location with az config set defaults.group=rg-lab-api defaults.location=westeurope, which shortens commands but makes it easy to forget where things go, so print them too.",
        visual: {
          type: "flow",
          title: "Start of every lab session",
          steps: [
            { label: "az login", detail: "Sign in, with --tenant if you have several" },
            { label: "az account list -o table", detail: "See every subscription you can reach" },
            { label: "az account set", detail: "Switch to the lab subscription by ID" },
            { label: "az account show", detail: "Confirm the name and ID before creating anything" },
          ],
        },
      },
      {
        heading: "Tags that make cleanup and billing easy",
        body: "Tags are name and value pairs, and a resource can carry up to 50 of them. For labs, three tags do most of the work: env=lab, owner=your name or alias, and expires=a date. Add a project or cost-centre tag if someone else pays.\n\nResources do not inherit tags from their resource group by default. You can tag each resource, or use Azure Policy with a modify effect to copy tags down, which a later topic covers. Tags show up in Cost analysis, so you can group spend by owner or project. They also make cleanup scripts possible: list groups where expires is in the past and delete them after a check. Keep tag names and casing consistent; Cost analysis groups different spellings separately.",
        bullets: ["env, owner and expires cover most labs", "Resource tags are not inherited by default", "Group costs by tag in Cost analysis", "Agree on spelling and case up front"],
      },
      {
        heading: "Budgets, quotas and what they do not do",
        body: "A budget lives in Cost Management at a subscription or resource group scope. You set an amount, a reset period such as monthly, and alert conditions, for example 50, 80 and 100 percent of actual cost and 100 percent of forecast cost. Alerts go to email addresses and can trigger an action group. Cost data usually arrives several hours after usage and budgets are evaluated periodically, so alerts are late rather than instant. Set thresholds low enough to leave room to react.\n\nA budget never stops resources. Some credit-based offers, such as the free account credit, have a spending limit that disables services when the credit runs out, but pay-as-you-go subscriptions do not. Quotas are different again: they limit how much you can create, such as vCPUs per region, and new subscriptions often have small quotas. az vm list-usage shows them.",
        bullets: ["Budget: alert on actual or forecast spend", "Alerts lag usage by hours", "No budget switches anything off", "Quota: a cap on what you can create"],
      },
      {
        heading: "Cleanup and checking for leftovers",
        body: "az group delete --name rg-lab-api --yes removes the group and everything in it. Add --no-wait to return immediately; then check with az group exists or az group list. A delete fails if a lock is present, which is a feature: remove the lock deliberately first.\n\nSome things live outside your lab group. Role assignments at subscription scope stay behind. Enabling some network features creates a NetworkWatcherRG group. Diagnostic settings may send logs into a shared Log Analytics workspace. Soft-deleted Key Vaults keep their names reserved until purged or the retention period ends. A final az resource list filtered by your tag, plus a glance at Cost analysis the next day, confirms the lab has stopped costing money.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What a budget can and cannot do",
        root: "Cost Management budget",
        children: [
          { label: "Can", children: ["Alert on actual spend", "Alert on forecast spend", "Email people or trigger an action group", "Scope to a subscription or resource group"] },
          { label: "Cannot", children: ["Stop or delete resources by itself", "React instantly to usage", "Replace cleanup"] },
        ],
      },
    ],
    examples: [
      {
        title: "Creating a tagged lab and a budget with alerts",
        explanation: "Prerequisites: a lab subscription where you have Contributor, and access to Cost Management. Step 1: set the CLI context and create rg-lab-api with tags. Step 2: create a monthly budget on the subscription. In the portal, open Cost Management, Budgets, Add, set 20 in your billing currency, then add alerts at 50 and 80 percent actual and 100 percent forecasted with your email. The Bicep below does the same and can be deployed with az deployment sub create. Evidence: the group appears with tags in az group show, and the budget shows in the Budgets list. Rollback: delete the budget and the group.",
        code: {
          lang: "bicep",
          code: "targetScope = 'subscription'\n\nresource labBudget 'Microsoft.Consumption/budgets@2023-05-01' = {\n  name: 'lab-monthly'\n  properties: {\n    category: 'Cost'\n    amount: 20\n    timeGrain: 'Monthly'\n    timePeriod: { startDate: '2026-12-01' }\n    notifications: {\n      actual80: { enabled: true, operator: 'GreaterThan', threshold: 80, thresholdType: 'Actual', contactEmails: ['alex@example.com'] }\n      forecast100: { enabled: true, operator: 'GreaterThan', threshold: 100, thresholdType: 'Forecasted', contactEmails: ['alex@example.com'] }\n    }\n  }\n}",
        },
      },
      {
        title: "Finding and deleting expired labs",
        explanation: "After a few weeks a learner has several lab groups. They list every group tagged env=lab with its expiry tag, decide which have expired, and delete them. The script prints first and deletes second, so a wrong filter cannot silently remove the wrong things. Evidence: az group list no longer shows the deleted names, and the next day's Cost analysis shows those resources stopped accruing cost.",
        code: {
          lang: "bash",
          code: "az account show --query name -o tsv\n\naz group list --tag env=lab \\\n  --query \"[].{name:name, expires:tags.expires}\" -o table\n\nTODAY=$(date +%F)\naz group list --tag env=lab --query \"[].[name, tags.expires]\" -o tsv |\nwhile read -r RG EXP; do\n  if [[ -n \"$EXP\" && \"$EXP\" < \"$TODAY\" ]]; then\n    echo \"Deleting $RG (expired $EXP)\"\n    az group delete --name \"$RG\" --yes --no-wait\n  fi\ndone",
        },
      },
    ],
    cheatSheet: [
      "az login, then az account set --subscription ID, then az account show. Every session.",
      "az group create -n rg-lab-api -l westeurope --tags env=lab owner=alex expires=2026-12-31",
      "az resource list -g rg-lab-api -o table lists everything in the lab group.",
      "az group delete -n rg-lab-api --yes --no-wait removes the group and its contents.",
      "Budgets alert; they never stop resources. Alerts can lag usage by hours.",
      "az vm list-usage -l westeurope -o table shows vCPU quota used and available.",
      "Resources do not inherit resource group tags unless a policy copies them.",
    ],
    quiz: [
      {
        q: "Your budget reaches 100 percent. What happens to running resources?",
        options: ["They are stopped", "They are deleted", "Nothing; you get an alert and they keep running", "They are moved to a cheaper tier"],
        answer: 2,
        why: "Budgets only send alerts or trigger action groups; they do not change resources by themselves.",
      },
      {
        q: "Which command confirms which subscription the CLI will change?",
        options: ["az account show", "az group list", "az login --check", "az config get"],
        answer: 0,
        why: "az account show prints the current subscription name and ID.",
      },
      {
        q: "You tag rg-lab-api with owner=alex. Does a storage account created inside it get the tag?",
        options: ["Yes, always", "Only in the portal", "Only if it is in the same region", "No, unless you tag it or a policy copies the tag"],
        answer: 3,
        why: "Tags are not inherited from resource groups by default.",
      },
      {
        q: "A VM create fails with a quota error on a new subscription. What is the likely cause?",
        options: ["The budget is exceeded", "The vCPU quota for that VM family in the region is too low", "The resource group has the wrong tags", "Cloud Shell has no storage account"],
        answer: 1,
        why: "New subscriptions often start with small per-region, per-family vCPU quotas.",
      },
      {
        q: "Why put all of a lab's resources in one resource group?",
        options: ["It makes resources faster", "It is required for budgets", "One delete removes everything and nothing is forgotten", "Resource groups are free while resources are not"],
        answer: 2,
        why: "Grouping by lifecycle turns cleanup into a single, reliable step.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Open Cloud Shell (or a local CLI), list your subscriptions, set the lab one and print its name and ID. Nothing is created, so there is no cost.",
        hint: "az account list, az account set, az account show.",
        solution: "az account list -o table\naz account set --subscription \"<subscription-id>\"\naz account show --query \"{name:name, id:id}\" -o table",
      },
      {
        level: "medium",
        task: "Create rg-lab-api with env, owner and expires tags, create a free-tier-friendly storage account in it with the same tags, list both, then delete the group and prove it is gone. Expected cost: a few cents at most.",
        hint: "Storage account names must be 3 to 24 lowercase letters and digits and globally unique.",
        solution: "az group create -n rg-lab-api -l westeurope --tags env=lab owner=alex expires=2026-12-31\naz storage account create -n stlabapi$RANDOM -g rg-lab-api -l westeurope \\\n  --sku Standard_LRS --tags env=lab owner=alex expires=2026-12-31\naz resource list -g rg-lab-api -o table\naz group delete -n rg-lab-api --yes\naz group exists -n rg-lab-api   # expected: false",
      },
      {
        level: "hard",
        task: "Create a monthly budget on your lab resource group (not the subscription) with alerts at 50 and 90 percent actual cost, deploy it as code, and show it exists. If you cannot use Cost Management (for example on some sponsored offers), write the Bicep and explain the expected alert behaviour instead.",
        hint: "Deploy a Microsoft.Consumption/budgets resource with az deployment group create; the start date must be the first day of a month.",
        solution: "// budget.bicep (resource group scope); deploy: az deployment group create -g rg-lab-api -f budget.bicep\nresource b 'Microsoft.Consumption/budgets@2023-05-01' = {\n  name: 'rg-lab-api-monthly'\n  properties: {\n    category: 'Cost'\n    amount: 10\n    timeGrain: 'Monthly'\n    timePeriod: { startDate: '2026-12-01' }\n    notifications: { a50: { enabled: true, operator: 'GreaterThan', threshold: 50, thresholdType: 'Actual', contactEmails: ['alex@example.com'] }, a90: { enabled: true, operator: 'GreaterThan', threshold: 90, thresholdType: 'Actual', contactEmails: ['alex@example.com'] } }\n  }\n}\n// Evidence: az consumption budget list --resource-group rg-lab-api -o table",
      },
    ],
    faq: [
      {
        q: "Can I use Azure without a credit card?",
        a: "Some offers, such as Azure for Students, do not need one, and Microsoft Learn sandboxes give short-lived free environments for specific modules. The standard free account asks for a card to verify identity.",
      },
      {
        q: "Is Cloud Shell free?",
        a: "The shell itself is free. If you attach a storage account to keep files between sessions, you pay a small amount for that storage.",
      },
      {
        q: "How quickly does a budget alert arrive?",
        a: "Not instantly. Cost data usually appears hours after usage and budgets are checked periodically, so set thresholds with room to react.",
      },
      {
        q: "I deleted the resource group but still see charges. Why?",
        a: "Charges for usage before the delete can appear a day later. If cost continues, look for resources in other groups, such as shared log workspaces or a NetworkWatcherRG group.",
      },
    ],
  },
};

export default extra;
