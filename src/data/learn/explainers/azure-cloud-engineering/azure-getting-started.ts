import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-getting-started/azure-cloud-map": {
    summary:
      "Azure is a set of services that run in Microsoft data centres around the world, sold in different service models: IaaS gives you virtual machines and networks, PaaS gives you a managed runtime or database, and SaaS gives you a finished application. The more managed the model, the less of the stack you look after yourself. Where a service runs is decided by regions and availability zones, and not every service or VM size is offered in every region.",
    analogy:
      "IaaS is renting an empty flat, PaaS is a serviced apartment, and SaaS is a hotel room: you always bring your own belongings, but the landlord takes on more of the upkeep at each step.",
    visuals: [
      {
        type: "compare",
        title: "Who manages what in each service model",
        columns: [
          { title: "IaaS (for example a VM)", points: ["You patch the OS", "You install and run the runtime", "You configure the VM firewall", "Microsoft runs hosts, network, buildings"] },
          { title: "PaaS (for example App Service)", points: ["You ship code and settings", "Microsoft patches the OS and runtime", "You still own access and data", "Scaling is a setting, not a project"] },
          { title: "SaaS (for example Microsoft 365)", points: ["You configure users and policies", "Microsoft runs the whole application", "You still own your data and accounts", "Least control, least upkeep"] },
        ],
      },
      {
        type: "layers",
        title: "Azure's physical layout",
        layers: [
          { label: "Geography", detail: "A market such as Europe or United States; matters for data residency." },
          { label: "Region", detail: "A set of data centres in one metro area, such as West Europe." },
          { label: "Availability zone", detail: "One or more data centres in a region with separate power, cooling and network." },
          { label: "Data centre", detail: "The building holding racks of servers." },
        ],
      },
    ],
    keyPoints: [
      "Under shared responsibility you always own your data, accounts, identities and access settings.",
      "A region is a location you pick; an availability zone protects you from the loss of one data centre inside it.",
      "Zone-redundant services spread copies across zones for you; zonal resources are pinned to one zone you choose.",
      "Many regions have a paired region in the same geography, used for some geo-replication and staggered platform updates.",
      "Check that a service, SKU and zone support exist in your region before you design around them.",
    ],
    terms: [
      { term: "IaaS", meaning: "Infrastructure as a service: rented VMs, disks and networks that you operate." },
      { term: "PaaS", meaning: "Platform as a service: a managed runtime or database where you bring code or data." },
      { term: "SaaS", meaning: "Software as a service: a finished application you only configure and use." },
      { term: "Region", meaning: "A named Azure location made of one or more nearby data centres." },
      { term: "Availability zone", meaning: "A physically separate group of data centres within one region." },
      { term: "Region pair", meaning: "Two regions in the same geography that Microsoft links for some recovery features." },
    ],
    example: {
      lang: "bash",
      code: "# List regions your subscription can use\naz account list-locations --query \"[].name\" -o tsv\n\n# Which regions offer App Service (Microsoft.Web/sites)?\naz provider show --namespace Microsoft.Web \\\n  --query \"resourceTypes[?resourceType=='sites'].locations | [0]\" -o tsv\n\n# Which VM sizes are offered, and in which zones, in westeurope?\naz vm list-skus --location westeurope --resource-type virtualMachines --zone -o table",
      caption: "Checking where services and VM sizes are offered before you design.",
    },
    pitfalls: [
      "Assuming PaaS means Microsoft handles security: you still own identity, access rules and data protection.",
      "Picking a region only for price, then finding a needed service or zone support is missing there.",
      "Treating zone 1 in one subscription as the same building as zone 1 in another; logical zone numbers are mapped per subscription.",
    ],
    check: [
      { q: "In App Service, who patches the operating system?", a: "Microsoft. With PaaS you own your code, configuration, identities and data." },
      { q: "What does an availability zone protect you from that a single-zone deployment does not?", a: "The failure of one data centre or zone inside the region, such as a power or cooling outage." },
      { q: "How can you check whether a VM size is offered in a region?", a: "Run az vm list-skus with --location, or check the products by region page." },
    ],
  },

  "azure-getting-started/azure-resource-hierarchy": {
    summary:
      "Everything you create in Azure sits in a hierarchy: a Microsoft Entra tenant holds identities, management groups group subscriptions, a subscription is a billing and access boundary, resource groups hold resources that share a lifecycle, and resources are the actual services. Azure Resource Manager (ARM) is the single API behind the portal, CLI and templates, and every request is aimed at a scope in that hierarchy. Settings such as access and policy flow down from the scope where you set them.",
    analogy:
      "The tenant is the company, management groups are divisions, subscriptions are departmental budgets, resource groups are project folders, and resources are the files inside them.",
    visuals: [
      {
        type: "tree",
        title: "One tenant, organised by environment",
        root: "Entra tenant (contoso.onmicrosoft.com)",
        children: [
          { label: "Tenant root group", children: ["Holds every management group and subscription"] },
          { label: "Management group: Platform", children: ["Subscription: connectivity", "Subscription: management"] },
          { label: "Management group: Workloads", children: ["Subscription: app-prod", "Subscription: app-dev"] },
          { label: "Management group: Sandbox", children: ["Subscription: lab-alex", "Resource group: rg-lab-api"] },
        ],
      },
      {
        type: "flow",
        title: "How a request reaches a resource",
        steps: [
          { label: "Tool", detail: "Portal, CLI, PowerShell, Bicep or SDK" },
          { label: "Entra sign-in", detail: "You get a token for management.azure.com" },
          { label: "Resource Manager", detail: "Checks RBAC, policy and locks at the scope" },
          { label: "Resource provider", detail: "For example Microsoft.Storage creates the account" },
        ],
      },
    ],
    keyPoints: [
      "A subscription trusts exactly one Entra tenant; one tenant can hold many subscriptions.",
      "Group resources by lifecycle: things created and deleted together belong in one resource group.",
      "A resource group has a location for its metadata, but its resources can live in other regions.",
      "Role assignments and policy assignments made at a higher scope are inherited by everything below it.",
      "A resource provider (such as Microsoft.ContainerInstance) must be registered in a subscription before you use its types.",
    ],
    terms: [
      { term: "Tenant", meaning: "A dedicated Microsoft Entra ID directory holding users, groups and apps." },
      { term: "Management group", meaning: "A container above subscriptions for applying access and policy to many at once." },
      { term: "Subscription", meaning: "A billing, quota and access boundary that holds resource groups." },
      { term: "Resource group", meaning: "A container for resources that share a lifecycle and permissions." },
      { term: "Scope", meaning: "The level an action or assignment applies to, written as a resource ID path." },
      { term: "Resource provider", meaning: "The service behind a namespace, such as Microsoft.Storage, that creates resources." },
    ],
    example: {
      lang: "bash",
      code: "# Scopes are paths; each level adds a segment\n# /providers/Microsoft.Management/managementGroups/mg-sandbox\n# /subscriptions/<subscription-id>\n# /subscriptions/<subscription-id>/resourceGroups/rg-lab-api\n# /subscriptions/<subscription-id>/resourceGroups/rg-lab-api/providers/Microsoft.Storage/storageAccounts/stlabapi01\n\naz provider show --namespace Microsoft.ContainerInstance --query registrationState -o tsv\naz provider register --namespace Microsoft.ContainerInstance",
      caption: "The four ARM scope levels, and registering a resource provider.",
    },
    pitfalls: [
      "Mixing production and test resources in one resource group, so you cannot delete or lock one without the other.",
      "Confusing the tenant (identity) with the subscription (billing): moving a subscription to another tenant removes its existing role assignments.",
      "Seeing a 'subscription is not registered to use namespace' error and assuming you lack access; usually the provider just needs registering.",
    ],
    check: [
      { q: "Can a resource group in West Europe contain a resource in North Europe?", a: "Yes. The group's location only stores its metadata." },
      { q: "You assign Reader on a management group. Who can read resources in its subscriptions?", a: "The assignee, because the assignment is inherited by every subscription, resource group and resource below." },
      { q: "What is the simplest test for whether two resources share a resource group?", a: "Ask whether they are created, changed and deleted together." },
    ],
  },

  "azure-getting-started/azure-sandbox-costs": {
    summary:
      "A safe lab is one you can see, afford and remove. You work from the portal or Cloud Shell, point the Azure CLI at the right subscription, put every lab resource in one tagged resource group, and add a budget that emails you before spend gets out of hand. When you are done, deleting the resource group removes everything inside it in one step.",
    analogy:
      "Treat the lab like a rented workshop: label your toolbox, set a spending limit with the shop, and clear the bench before you hand back the key.",
    visuals: [
      {
        type: "cycle",
        title: "The lab lifecycle",
        steps: [
          { label: "Set context", detail: "az login, then az account set to the lab subscription" },
          { label: "Create tagged group", detail: "One resource group per lab, with owner and expiry tags" },
          { label: "Build and test", detail: "Deploy only into that group" },
          { label: "Watch cost", detail: "Budget alerts and Cost analysis by tag" },
          { label: "Delete the group", detail: "az group delete removes everything inside" },
        ],
      },
    ],
    keyPoints: [
      "Always run az account show before creating anything, so you know which subscription you are about to change.",
      "Tags such as env, owner and expires let you find and bill lab resources later; resources do not inherit tags from their group by default.",
      "A budget only alerts you; it does not stop resources or cap spend.",
      "Cost data can lag by several hours, so set alert thresholds below the amount you actually care about.",
      "Deleting the resource group is the cleanup step; check for leftovers outside it, such as role assignments or a Network Watcher group.",
    ],
    terms: [
      { term: "Cloud Shell", meaning: "A browser-based shell in the portal with the Azure CLI and PowerShell already signed in." },
      { term: "CLI context", meaning: "The account and subscription the az command currently targets." },
      { term: "Tag", meaning: "A name and value pair on a resource used for ownership, cost and automation." },
      { term: "Budget", meaning: "A Cost Management rule that sends alerts when actual or forecast spend crosses a threshold." },
      { term: "Quota", meaning: "A per-subscription, per-region limit, such as how many vCPUs of a VM family you may run." },
    ],
    example: {
      lang: "bash",
      code: "az login\naz account list -o table\naz account set --subscription \"<subscription-id>\"\naz account show --query \"{name:name, id:id}\" -o table\n\naz group create --name rg-lab-api --location westeurope \\\n  --tags env=lab owner=alex expires=2026-12-31\n\n# ...build things in rg-lab-api...\n\naz resource list --resource-group rg-lab-api -o table\naz group delete --name rg-lab-api --yes --no-wait",
      caption: "Set the context, create one tagged group, then delete it when done.",
    },
    pitfalls: [
      "Running commands while signed in to a work subscription instead of the lab one.",
      "Relying on a budget as a hard cap; it is only an alert.",
      "Creating lab resources in several resource groups, so cleanup misses some and they keep billing.",
    ],
    check: [
      { q: "Does an Azure budget stop resources when the amount is reached?", a: "No. It sends alerts (and can trigger an action group), but resources keep running and billing." },
      { q: "Which command shows the subscription the CLI is using right now?", a: "az account show." },
      { q: "Why tag a lab resource group with an expiry date?", a: "So you, or a script, can find and delete labs that have outlived their purpose." },
    ],
  },
};

export default explainers;
