import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-compute/azure-vms-and-scaling": {
    summary:
      "An Azure virtual machine (VM) is a server you rent by the second: you pick an image, a size, disks and a network, and you look after everything inside the operating system. A Virtual Machine Scale Set runs many identical VMs from one definition, replaces unhealthy ones and adds or removes instances by rule. Admin access should go through Azure Bastion or another private path, not an SSH port open to the internet.",
    analogy: "A single VM is a rented van you drive and service yourself; a scale set is a fleet contract that swaps a broken van and adds more on busy days.",
    visuals: [
      {
        type: "layers",
        title: "What one Azure VM is made of",
        layers: [
          { label: "Your app and OS patches", detail: "Your job: packages, updates, hardening." },
          { label: "Image", detail: "Marketplace or custom image, such as Ubuntu 24.04 LTS." },
          { label: "Size", detail: "vCPU and memory family, such as B (burstable) or D (general purpose)." },
          { label: "Disks", detail: "OS disk plus optional data disks, all managed disks." },
          { label: "Network interface", detail: "Private IP in a subnet, NSG rules, optional public IP." },
        ],
      },
      {
        type: "flow",
        title: "How a scale set reacts to load and failure",
        steps: [
          { label: "Health probe", detail: "Application Health extension checks /healthz on each instance." },
          { label: "Unhealthy instance", detail: "Automatic repairs delete and recreate it." },
          { label: "Metric rises", detail: "Average CPU above 70 percent for 5 minutes." },
          { label: "Autoscale rule fires", detail: "Add instances up to the maximum count." },
          { label: "Load drops", detail: "Scale-in rule removes instances down to the minimum." },
        ],
      },
    ],
    keyPoints: [
      "With a VM you own the operating system: patching, agents, firewall and backups inside it are your job.",
      "Choose the size from measured CPU, memory and disk needs; you can resize later, usually with a restart.",
      "Keep data on a separate data disk so you can rebuild the OS disk without losing it.",
      "Use Azure Bastion or a private network path for SSH and RDP instead of a public port 22 or 3389.",
      "A scale set with health checks and autoscale turns pets you repair by hand into cattle you replace.",
    ],
    terms: [
      { term: "VM size", meaning: "The hardware profile (vCPUs, memory, disk and network limits), such as Standard_B2s." },
      { term: "Managed disk", meaning: "A block storage volume Azure stores and replicates for you, attached to a VM." },
      { term: "Azure Bastion", meaning: "A managed service that lets you SSH or RDP into private VMs through the Portal or CLI." },
      { term: "Scale set", meaning: "A group of VMs created from one model that can grow, shrink and self-heal." },
      { term: "Flexible orchestration", meaning: "The default scale set mode; instances are normal VMs you can mix and manage." },
      { term: "Application Health extension", meaning: "An agent that reports whether your app inside each instance is healthy." },
    ],
    example: {
      lang: "bash",
      code: "# Private VM with no public IP and a 32 GB data disk\naz vm create -g rg-lab-compute -n vm-api-01 \\\n  --image Ubuntu2404 --size Standard_B2s \\\n  --vnet-name vnet-lab --subnet snet-app \\\n  --public-ip-address \"\" --admin-username azureuser \\\n  --generate-ssh-keys --data-disk-sizes-gb 32\n\n# Check its private IP and power state\naz vm show -d -g rg-lab-compute -n vm-api-01 \\\n  --query \"{ip:privateIps, state:powerState}\" -o table",
      caption: "Creates a VM that can only be reached privately, for example through Bastion.",
    },
    pitfalls: [
      "Leaving port 22 or 3389 open to the internet. Bots find it within minutes; use Bastion or just-in-time access.",
      "Stopping a VM from inside the OS. It stays allocated and billed; deallocate it with az vm deallocate or the Portal.",
      "Autoscaling on CPU alone when the app is slow because of a database. More instances will not help.",
    ],
    check: [
      { q: "Who patches the operating system on an Azure VM?", a: "You do. Azure looks after the host hardware; the guest OS is your responsibility, though tools like Azure Update Manager help." },
      { q: "Why does a scale set need a health check as well as autoscale rules?", a: "Autoscale only changes the count. The health signal lets the scale set find and replace instances whose app has failed even though the VM is running." },
      { q: "What is the safer alternative to a public SSH port?", a: "Azure Bastion (the free Developer SKU for labs), a VPN, or just-in-time access that opens the port briefly for one IP." },
    ],
  },

  "azure-compute/azure-app-service-functions": {
    summary:
      "Azure App Service runs web apps and APIs on managed servers: you deploy code or a container, and Azure handles the OS, runtime patches and load balancing. Azure Functions runs small pieces of code in response to triggers such as HTTP requests, queue messages or timers, and can scale to zero. The hosting plan you choose decides price, scaling, cold starts, deployment slots and how long code may run.",
    analogy: "App Service is a shop that stays open all day; Functions is a taxi rank where cars appear when passengers arrive.",
    visuals: [
      {
        type: "compare",
        title: "App Service or Azure Functions",
        columns: [
          { title: "App Service", points: ["Always-running web app or API", "Pay for the plan, even when idle", "Deployment slots from Standard tier up", "No cold start with Always On", "Good for steady HTTP traffic"] },
          { title: "Azure Functions", points: ["Code runs per trigger: HTTP, queue, timer, blob", "Flex Consumption bills per use and scales to zero", "Bindings read and write other services", "Cold starts possible when scaled to zero", "Good for bursty, event-driven work"] },
        ],
      },
      {
        type: "tree",
        title: "Azure Functions hosting options",
        root: "Function app",
        children: [
          { label: "Flex Consumption", children: ["Recommended serverless plan", "Linux only", "Always-ready instances optional", "No deployment slots"] },
          { label: "Premium", children: ["Prewarmed instances", "VNet integration", "3 slots per app"] },
          { label: "Dedicated (App Service plan)", children: ["Shares a web app plan", "Predictable price", "Needs Always On"] },
          { label: "Container Apps", children: ["Functions in your own image"] },
          { label: "Consumption (legacy)", children: ["5 min default, 10 min max timeout"] },
        ],
      },
    ],
    keyPoints: [
      "An App Service plan is the set of VMs you pay for; every app in the plan shares them.",
      "Deployment slots let you warm up a new version and swap it into production with no downtime (Standard tier and above).",
      "A trigger starts a function; bindings connect it to storage, queues or databases with little code.",
      "For new serverless function apps Microsoft recommends Flex Consumption; the old Consumption plan is legacy.",
      "An HTTP-triggered function must respond within 230 seconds; longer work belongs in a queue or Durable Functions.",
    ],
    terms: [
      { term: "App Service plan", meaning: "The pricing tier and instance count that hosts one or more web apps." },
      { term: "Deployment slot", meaning: "A live copy of an app with its own URL that you can swap with production." },
      { term: "Trigger", meaning: "The event that starts a function, such as an HTTP request or a queue message." },
      { term: "Binding", meaning: "A declared input or output that connects a function to another service." },
      { term: "Cold start", meaning: "Extra delay when a new instance must start before it can serve the first request." },
      { term: "Always On", meaning: "An App Service setting that keeps the app loaded so it is never unloaded when idle." },
    ],
    example: {
      lang: "python",
      code: "import azure.functions as func\n\napp = func.FunctionApp()\n\n@app.route(route=\"health\", auth_level=func.AuthLevel.ANONYMOUS)\ndef health(req: func.HttpRequest) -> func.HttpResponse:\n    return func.HttpResponse(\"ok\", status_code=200)\n\n@app.queue_trigger(arg_name=\"msg\", queue_name=\"thumbnails\",\n                   connection=\"AzureWebJobsStorage\")\ndef make_thumbnail(msg: func.QueueMessage) -> None:\n    job = msg.get_json()\n    print(f\"resize {job['blob']}\")",
      caption: "Python v2 programming model: one HTTP trigger and one queue trigger in the same function app.",
    },
    pitfalls: [
      "Putting a 10-minute report behind an HTTP trigger. The front end cuts the request at 230 seconds whatever the timeout says.",
      "Forgetting that app settings swap with the slot. Mark environment-specific settings as slot settings so they stay put.",
      "Choosing a Free or Basic App Service tier and then needing slots or autoscale, which start at Standard.",
    ],
    check: [
      { q: "Which App Service tier is the first to offer deployment slots?", a: "Standard. Premium tiers offer more slots." },
      { q: "A function app must react to queue messages within a second, even after a quiet night. Which plan features help?", a: "Always-ready instances on Flex Consumption, or prewarmed instances on Premium, avoid cold starts." },
      { q: "What is the difference between a trigger and a binding?", a: "A function has exactly one trigger that starts it; bindings are optional inputs and outputs to other services." },
    ],
  },

  "azure-compute/azure-container-platforms": {
    summary:
      "Azure Container Registry (ACR) stores your container images privately. Azure Container Apps runs those images as a serverless platform with built-in HTTPS ingress, revisions and scaling, including down to zero. Azure Kubernetes Service (AKS) gives you a full Kubernetes cluster with more control, and with it more work: node pools, upgrades, ingress and add-ons are yours to run.",
    analogy: "Container Apps is a serviced office where you bring your desk; AKS is leasing the whole floor and hiring your own facilities team.",
    visuals: [
      {
        type: "sequence",
        title: "From build to a running Container App",
        actors: ["Developer or pipeline", "Container Registry", "Container Apps", "Managed identity"],
        messages: [
          { from: 0, to: 1, label: "az acr build pushes api:1.4.0" },
          { from: 0, to: 2, label: "Update app to image api:1.4.0" },
          { from: 2, to: 3, label: "Ask for a token" },
          { from: 3, to: 2, label: "Token with AcrPull rights" },
          { from: 2, to: 1, label: "Pull image using the token" },
          { from: 2, to: 0, label: "New revision passes probes and takes traffic" },
        ],
      },
      {
        type: "compare",
        title: "Who does what: Container Apps and AKS",
        columns: [
          { title: "Container Apps", points: ["Azure runs the cluster for you", "Ingress, TLS and revisions built in", "KEDA-based scaling, can scale to zero", "No kubectl access to the cluster", "Pay per use on the Consumption plan"] },
          { title: "AKS", points: ["Azure runs the control plane only", "You pick and upgrade node pools", "You install ingress, policies, add-ons", "Full Kubernetes API and ecosystem", "Pay for nodes even when idle"] },
        ],
      },
    ],
    keyPoints: [
      "Tag images with a version or commit SHA and deploy that exact tag; avoid relying on latest.",
      "Let the app pull from ACR with a managed identity holding AcrPull, and keep the ACR admin user disabled.",
      "In Container Apps, changes to the template (image, scale rules) create a new revision; ingress and secrets do not.",
      "Scale rules can use HTTP concurrency, queue length or other KEDA scalers; minimum replicas 0 allows scale to zero.",
      "Choose AKS when you need the Kubernetes API, custom operators or fine control, and have people to run it.",
    ],
    terms: [
      { term: "Container image", meaning: "A packaged app plus its dependencies, stored in a registry and run as a container." },
      { term: "ACR", meaning: "Azure Container Registry, a private registry for container images in Basic, Standard or Premium tiers." },
      { term: "Revision", meaning: "An immutable snapshot of a Container App version; traffic can be split between revisions." },
      { term: "Ingress", meaning: "The entry point that accepts HTTP or TCP traffic and routes it to the app." },
      { term: "Replica", meaning: "One running copy of a Container App revision." },
      { term: "Node pool", meaning: "A group of VMs of one size that run your pods in AKS." },
    ],
    example: {
      lang: "bash",
      code: "az acr build -r contosoacr -t api:1.4.0 .\n\naz containerapp create -g rg-lab-compute -n api \\\n  --environment cae-lab \\\n  --image contosoacr.azurecr.io/api:1.4.0 \\\n  --registry-server contosoacr.azurecr.io \\\n  --registry-identity system \\\n  --ingress external --target-port 8000 \\\n  --min-replicas 0 --max-replicas 5\n\naz containerapp revision list -g rg-lab-compute -n api -o table",
      caption: "Builds the image in ACR, then runs it with a system-assigned identity that pulls without a password.",
    },
    pitfalls: [
      "Enabling the ACR admin user and pasting its password into the app. Use a managed identity with AcrPull instead.",
      "Setting minimum replicas to 0 for an API that must answer instantly. The first request after idle waits for a cold start.",
      "Picking AKS for one small API. You take on node upgrades and cluster add-ons for little benefit.",
    ],
    check: [
      { q: "Does changing an environment variable in a Container App create a new revision?", a: "Yes. Environment variables are part of the container template, so the change is revision-scope. Changing a secret value or ingress settings is not." },
      { q: "Which role does an app's identity need to pull images from ACR?", a: "AcrPull, assigned on the registry." },
      { q: "Name two things you manage in AKS that Container Apps manages for you.", a: "Any two of: node pool sizing and upgrades, the ingress controller, cluster add-ons, Kubernetes version upgrades." },
    ],
  },
};

export default explainers;
