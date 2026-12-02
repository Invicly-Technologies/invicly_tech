import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-compute/azure-vms-and-scaling": {
    plain: [
      "A virtual machine, or VM, is a computer that lives in an Azure data centre. You choose how big it is, which operating system it starts from and how much disk it gets. Azure runs the physical hardware. Everything inside the VM, from security updates to the app itself, is your job. That freedom is why VMs suit old apps, special software and anything that needs full control of the server.",
      "Four choices shape every VM. The image is the starting operating system, such as Ubuntu 24.04 LTS or Windows Server. The size sets how many virtual CPUs and how much memory you get. Disks hold the operating system and your data. The network interface puts the VM in a subnet with a private IP address, and network security group rules decide which traffic may reach it.",
      "You still need a way in to fix things. The old habit is a public IP with SSH on port 22 open to the world, and automated attacks start almost immediately. Azure Bastion lets you open an SSH or RDP session from the Azure Portal while the VM keeps only a private address. The Developer SKU of Bastion is free for labs in supported regions.",
      "One VM is a single point of failure. A Virtual Machine Scale Set runs several identical VMs from one template. It can check each one's health, replace a broken instance, and add or remove instances when a metric such as CPU goes up or down. Put a load balancer in front and users see one service, not many servers.",
      "Cost note: VMs, disks and public IPs are paid resources. A new Azure free account includes limited hours of some small B-series sizes for 12 months; check the free services page before you start. Deallocate VMs you are not using and delete the lab resource group at the end.",
    ],
    deepDive: [
      {
        heading: "Choosing an image and a size",
        body: "Start from a supported image: a Marketplace image such as Canonical Ubuntu 24.04 LTS, or your own image stored in an Azure Compute Gallery so every server starts the same way. Then pick a size. Size names follow a pattern: the letter is the family, the number is the vCPU count, and extra letters add features. Standard_D4s_v5 is a general purpose D-series size with 4 vCPUs, the s means it supports Premium SSD, and v5 is the generation.\n\nMeasure before you choose. Run the app on a small size, watch CPU, memory and disk metrics under realistic load, then resize. Resizing usually restarts the VM, and not every size is available in every region or zone, so check with az vm list-sizes or az vm list-skus first. B-series burstable sizes are cheap for light, spiky work but run out of CPU credits under steady load.",
        bullets: ["B: burstable, cheap, for light or spiky load", "D: general purpose, balanced CPU and memory", "E: memory optimised, for caches and databases", "F: compute optimised, for CPU-heavy work", "N: GPU sizes, for graphics and AI"],
      },
      {
        heading: "Disks: OS, data and temporary",
        body: "Every VM has a managed OS disk. You can attach managed data disks for application data, and most sizes also come with a temporary disk on the host. The temporary disk is fast but its contents can be lost on a redeploy, resize or host maintenance, so use it only for scratch files and swap.\n\nManaged disks come in several types: Standard HDD for backups and rarely used data, Standard SSD for light production and dev, Premium SSD for production workloads, and Premium SSD v2 and Ultra Disk when you need to set IOPS and throughput separately from size. Keep data on a data disk, not the OS disk. Then you can rebuild or replace the OS and reattach the data. Snapshots and Azure Backup protect disks; a disk on its own is not a backup.",
        bullets: ["OS disk: boots the VM, keep it small", "Data disk: your app data, survives OS rebuilds", "Temporary disk: scratch only, may be wiped", "Format and mount new data disks inside the OS yourself"],
      },
      {
        heading: "Admin access without a public port",
        body: "Azure Bastion is a managed jump host. You connect to Bastion over HTTPS from the Portal, and Bastion opens SSH or RDP to the VM's private IP inside the virtual network. The VM needs no public IP and no inbound rule from the internet.\n\nThere are four SKUs. Developer is free, uses shared infrastructure, connects to one VM at a time in the same VNet, and is available in selected regions, which makes it ideal for this lab. Basic, Standard and Premium are paid, dedicated hosts that need a subnet named AzureBastionSubnet of at least /26. Standard and Premium add native client support, so you can run az network bastion ssh from your own terminal. Other options are a VPN into the VNet, or just-in-time VM access in Microsoft Defender for Cloud, which opens the port briefly for one source IP.",
        visual: {
          type: "sequence",
          title: "An SSH session through Azure Bastion",
          actors: ["Admin browser", "Azure Portal", "Azure Bastion", "Private VM"],
          messages: [
            { from: 0, to: 1, label: "Sign in with Entra ID, choose Connect" },
            { from: 1, to: 2, label: "Open session over HTTPS 443" },
            { from: 2, to: 3, label: "SSH to private IP on port 22" },
            { from: 3, to: 2, label: "Shell output" },
            { from: 2, to: 0, label: "Terminal streamed in the browser" },
          ],
        },
      },
      {
        heading: "Health checks and scaling in a scale set",
        body: "A scale set in Flexible orchestration mode, the default for new scale sets, creates normal VMs from one model. Two features make it self-managing. First, the Application Health extension runs inside each instance and calls an endpoint you choose, such as http://localhost/healthz, then reports healthy or unhealthy. With automatic instance repairs turned on, the scale set deletes and recreates an instance that stays unhealthy past a grace period.\n\nSecond, autoscale settings in Azure Monitor change the instance count. You set a minimum, a maximum and a default, plus rules such as add one instance when average CPU is above 70 percent for 5 minutes and remove one when it is below 30 percent for 10 minutes. Always pair a scale-out rule with a scale-in rule, keep a cool-down so the count does not flap, and set the minimum to at least two so one failure does not take the service down.",
        bullets: ["Minimum 2 instances for availability", "Scale out fast, scale in slowly", "Spread instances across availability zones where offered", "Health endpoint should test the app, not just the OS"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "VM power states and billing",
        steps: [
          { label: "Running", detail: "Compute, disks and IPs are billed." },
          { label: "Stopped from inside the OS", detail: "Still allocated, compute still billed." },
          { label: "Deallocated", detail: "Compute stops billing; disks still billed." },
          { label: "Started again", detail: "May land on a new host; temporary disk is empty." },
        ],
      },
      {
        type: "layers",
        title: "A scale set behind a load balancer",
        layers: [
          { label: "Users", detail: "Call one public or private address." },
          { label: "Load balancer", detail: "Health probe decides which instances get traffic." },
          { label: "Scale set instances", detail: "Identical VMs spread across zones." },
          { label: "Autoscale and repairs", detail: "Change the count and replace unhealthy instances." },
          { label: "Image and model", detail: "One definition every instance is built from." },
        ],
      },
    ],
    examples: [
      {
        title: "A private web VM you reach through Bastion",
        explanation: "Prerequisites: a lab resource group with a budget alert, and a VNet with a subnet for the app. Step 1: create the VM with no public IP. Step 2: in the Portal, open the VM, choose Connect, then Bastion, and deploy the Developer SKU if offered in your region. Step 3: sign in with the SSH key the CLI generated and install nginx. Step 4: check evidence: the VM overview shows no public IP, and curl from inside the VM returns the nginx page. Step 5: clean up by deleting the resource group.",
        code: {
          lang: "bash",
          code: "az group create -n rg-lab-compute -l westeurope --tags env=lab owner=you\naz network vnet create -g rg-lab-compute -n vnet-lab \\\n  --address-prefixes 10.0.0.0/16 --subnet-name snet-app --subnet-prefixes 10.0.1.0/24\naz vm create -g rg-lab-compute -n vm-web-01 --image Ubuntu2404 \\\n  --size Standard_B1s --vnet-name vnet-lab --subnet snet-app \\\n  --public-ip-address \"\" --admin-username azureuser --generate-ssh-keys\n# after connecting through Bastion, inside the VM:\nsudo apt-get update && sudo apt-get install -y nginx\ncurl -s localhost | head -n 4\n# cleanup\naz group delete -n rg-lab-compute --yes --no-wait",
        },
      },
      {
        title: "A self-healing scale set",
        explanation: "Goal: two web instances that replace themselves when the app fails and grow under load. Step 1: create a Flexible scale set with two instances. Step 2: add the Application Health extension pointed at the app's health path. Step 3: turn on automatic repairs with a 30 minute grace period. Step 4: add autoscale between 2 and 5 instances on CPU. Evidence: az vmss get-instance-view shows health per instance, and stopping nginx on one instance leads to a replacement after the grace period.",
        code: {
          lang: "bash",
          code: "az vmss create -g rg-lab-compute -n vmss-web --image Ubuntu2404 \\\n  --orchestration-mode Flexible --instance-count 2 --vm-sku Standard_B1s \\\n  --vnet-name vnet-lab --subnet snet-app --admin-username azureuser --generate-ssh-keys\naz vmss extension set -g rg-lab-compute --vmss-name vmss-web \\\n  --name ApplicationHealthLinux --publisher Microsoft.ManagedServices --version 2.0 \\\n  --settings '{\"protocol\":\"http\",\"port\":80,\"requestPath\":\"/healthz\"}'\naz vmss update -g rg-lab-compute -n vmss-web \\\n  --enable-automatic-repairs true --automatic-repairs-grace-period 30\naz monitor autoscale create -g rg-lab-compute -n as-web --resource vmss-web \\\n  --resource-type Microsoft.Compute/virtualMachineScaleSets --min-count 2 --max-count 5 --count 2\naz monitor autoscale rule create -g rg-lab-compute --autoscale-name as-web \\\n  --condition \"Percentage CPU > 70 avg 5m\" --scale out 1\naz monitor autoscale rule create -g rg-lab-compute --autoscale-name as-web \\\n  --condition \"Percentage CPU < 30 avg 10m\" --scale in 1",
        },
      },
    ],
    cheatSheet: [
      "az vm list-sizes -l westeurope -o table lists sizes in a region",
      "az vm deallocate stops compute billing; shutting down inside the OS does not",
      "--public-ip-address \"\" on az vm create means no public IP",
      "Bastion Developer SKU: free, one VM at a time, same VNet, selected regions",
      "Dedicated Bastion SKUs need a subnet named AzureBastionSubnet, /26 or larger",
      "Temporary disk contents can vanish; keep data on a managed data disk",
      "Scale sets: minimum 2 instances, scale-out and scale-in rules, health extension on",
    ],
    quiz: [
      {
        q: "You shut down a VM with sudo shutdown now. What happens to compute billing?",
        options: ["It stops immediately", "It continues because the VM is still allocated", "It halves", "It stops after 24 hours"],
        answer: 1,
        why: "Only deallocating the VM from Azure releases the hardware and stops compute charges.",
      },
      {
        q: "Where should an app keep data that must survive rebuilding the operating system?",
        options: ["The temporary disk", "The OS disk", "A managed data disk", "The VM's memory"],
        answer: 2,
        why: "A data disk can be detached and reattached to a rebuilt VM; the temporary disk may be wiped.",
      },
      {
        q: "Which Bastion SKU is free and suitable for a single-VM lab?",
        options: ["Developer", "Basic", "Standard", "Premium"],
        answer: 0,
        why: "Developer is free, shared, and connects to one VM at a time.",
      },
      {
        q: "A scale set keeps an instance whose web app has crashed. What is most likely missing?",
        options: ["A scale-in rule", "A larger VM size", "A public IP", "An application health signal with automatic repairs"],
        answer: 3,
        why: "Without a health signal the scale set only sees a running VM, not a failed app.",
      },
      {
        q: "What does the s in Standard_D4s_v5 indicate?",
        options: ["Small", "Support for Premium SSD disks", "Spot pricing", "A single CPU"],
        answer: 1,
        why: "The s suffix marks sizes that can use premium storage.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the B-series sizes available in your lab region and note the vCPU and memory of Standard_B2s.",
        hint: "az vm list-sizes returns name, numberOfCores and memoryInMB.",
        solution: "az vm list-sizes -l westeurope \\\n  --query \"[?starts_with(name,'Standard_B')].{name:name,cpu:numberOfCores,memMB:memoryInMB}\" -o table\n# Standard_B2s: 2 vCPUs, 4096 MB",
      },
      {
        level: "medium",
        task: "Attach a new 32 GB data disk to vm-web-01, then format and mount it at /data so it survives a reboot.",
        hint: "Attach with az vm disk attach --new, find the device with lsblk, use the UUID in /etc/fstab.",
        solution: "az vm disk attach -g rg-lab-compute --vm-name vm-web-01 --name data01 --new --size-gb 32\n# inside the VM\nlsblk                      # new disk, for example /dev/sdc\nsudo mkfs.ext4 /dev/sdc\nsudo mkdir -p /data\necho \"UUID=$(sudo blkid -s UUID -o value /dev/sdc) /data ext4 defaults,nofail 0 2\" | sudo tee -a /etc/fstab\nsudo mount -a && df -h /data",
      },
      {
        level: "hard",
        task: "Prove that your scale set heals itself. Break the app on one instance and show the evidence that it was replaced.",
        hint: "Stop nginx on one instance, then watch the instance health and the instance list over the repair grace period.",
        solution: "# 1. Note instance names\naz vmss list-instances -g rg-lab-compute -n vmss-web -o table\n# 2. Connect to one instance through Bastion and run: sudo systemctl stop nginx\n# 3. Watch health: the instance turns Unhealthy\naz vmss get-instance-view -g rg-lab-compute -n vmss-web --instance-id <id>\n# 4. After the 30 min grace period, list again:\n#    the broken instance is gone and a new one exists\n# 5. Check the Activity log for the repair operation",
      },
    ],
    faq: [
      { q: "Do I pay for a stopped Azure VM?", a: "If it is only shut down from inside, yes, compute is still billed. When it is deallocated, compute stops, but you still pay for its disks and any static public IP." },
      { q: "Is Azure Bastion free?", a: "The Developer SKU is free and fine for labs in supported regions. Basic, Standard and Premium are billed by the hour plus outbound data." },
      { q: "Should I use a scale set or App Service?", a: "Use App Service or Container Apps when your app fits their supported runtimes; they patch the OS for you. Use VMs and scale sets when you need full OS control or software that needs a real server." },
      { q: "Can I change a VM's size later?", a: "Yes. Resizing usually restarts the VM, and the new size must be available in that region and zone." },
    ],
  },

  "azure-compute/azure-app-service-functions": {
    plain: [
      "Azure App Service runs your website or API without you looking after servers. You upload code, or a container image, and Azure keeps the operating system and language runtime patched, spreads traffic across instances and gives you an HTTPS address. You pay for an App Service plan, which is a set of servers of a chosen tier, whether or not anyone visits.",
      "Azure Functions is for small pieces of code that run when something happens. That something is the trigger: a web request, a new message on a queue, a file landing in Blob Storage or a timer. On the serverless plans, Azure adds instances as events arrive and can drop to zero when nothing is happening, so you pay mostly for real use.",
      "Scaling to zero has a cost: the first request after a quiet spell may wait while a new instance starts. That wait is called a cold start. You can reduce it by keeping some instances warm, which costs money, or by using an always-on plan.",
      "App Service has a handy release feature called deployment slots. A slot is a second live copy of your app, such as staging, with its own address. You deploy there, test it, then swap it with production. Azure warms the new version first, so users do not see downtime, and you can swap back if something breaks.",
      "Cost note: App Service has a Free tier for experiments, but slots and autoscale need Standard or higher. Functions on Flex Consumption include a monthly free grant. For a no-cost option, run Functions locally with Azure Functions Core Tools and the Azurite storage emulator.",
    ],
    deepDive: [
      {
        heading: "App Service plans and what each tier unlocks",
        body: "An App Service plan defines the region, operating system, tier and number of instances. All apps in a plan share those instances, so a busy app can slow its neighbours. Tiers go from Free and Shared, which run on shared machines with daily CPU quotas, to Basic, Standard, Premium v3 and Isolated v2.\n\nFeatures arrive with tiers. TLS bindings for custom domains start at Basic. Deployment slots and rule-based autoscale start at Standard. Premium adds more slots, bigger and faster instances, and automatic scaling based on HTTP load. Isolated v2 runs in an App Service Environment inside your own virtual network. Always On, which stops the app from being unloaded when idle, is not available on Free or Shared. Check the current pricing page for exact quotas, because they change between tier generations.",
        bullets: ["Free and Shared: experiments only", "Basic: dedicated instances, manual scale", "Standard: slots and autoscale", "Premium v3: more slots, faster hardware", "Isolated v2: single-tenant in your VNet"],
      },
      {
        heading: "Functions hosting plans and runtime limits",
        body: "The hosting plan decides how a function app scales and how long code may run. Flex Consumption is the recommended serverless plan: Linux only, per-function scaling up to 1,000 instances, VNet integration, optional always-ready instances and a choice of instance memory. The older Consumption plan is now legacy, with a default timeout of 5 minutes and a maximum of 10. Premium keeps at least one instance warm, supports VNet integration and longer runs. A Dedicated plan runs functions on an App Service plan you already pay for. Functions can also run on Container Apps.\n\nOne limit applies everywhere: an HTTP-triggered function must reply within 230 seconds, because of the front-end load balancer idle timeout. For longer work, accept the request, put a message on a queue and return 202 Accepted, or use Durable Functions.",
        bullets: ["Flex Consumption: 30 min default timeout, no slots", "Premium: prewarmed instances, up to 3 slots per app", "Legacy Consumption: 10 min maximum", "HTTP response limit: 230 seconds on every plan"],
      },
      {
        heading: "Triggers and bindings",
        body: "Each function has exactly one trigger. Bindings are optional declared inputs and outputs, so the runtime fetches and saves data for you. In the Python v2 programming model, both are decorators on the function. A queue trigger hands you the message; a blob output binding writes whatever you assign to it into a container.\n\nConnections are named in app settings, not in code. AzureWebJobsStorage is the storage account the Functions host itself uses. For production, use identity-based connections: set the setting with a __accountName suffix (or a service URI) and grant the function app's managed identity a data role such as Storage Queue Data Contributor, so no connection string or key is stored. Triggers on queues retry failed messages and then move them to a poison queue, so write handlers that are safe to run twice.",
        visual: {
          type: "flow",
          title: "One message through a queue-triggered function",
          steps: [
            { label: "Message arrives", detail: "API puts a job on the thumbnails queue." },
            { label: "Trigger fires", detail: "Host leases the message and calls your function." },
            { label: "Function runs", detail: "Your code resizes the image." },
            { label: "Output binding", detail: "Result is written to a blob container." },
            { label: "Message completed", detail: "Deleted on success; retried, then poison queue on failure." },
          ],
        },
      },
      {
        heading: "Deployment slots and swaps",
        body: "A slot is a full app with its own hostname, such as contoso-api-staging.azurewebsites.net, running on the same plan. Standard tier gives 5 slots and Premium v3 gives 20, including production. When you swap staging into production, App Service first applies production's sticky settings to the staging instances, warms them up by sending requests, then switches the routing. Nothing restarts in production during the switch.\n\nSettings either move with the code or stay with the slot. Mark environment-specific values, such as a database name or a feature flag for staging, as slot settings so they stay put. A swap with preview lets you apply settings first and check the app before completing. Rolling back is just swapping again. Function apps support slots on Premium and Dedicated plans, but not on Flex Consumption.",
        visual: {
          type: "sequence",
          title: "What happens during a slot swap",
          actors: ["Pipeline", "Staging slot", "App Service front end", "Users"],
          messages: [
            { from: 0, to: 1, label: "Deploy version 2 and run smoke tests" },
            { from: 0, to: 2, label: "Start swap staging to production" },
            { from: 2, to: 1, label: "Apply production settings, send warm-up requests" },
            { from: 1, to: 2, label: "Instances respond healthy" },
            { from: 2, to: 3, label: "Route production traffic to version 2" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Pick a hosting option in four questions",
        steps: [
          { label: "Always-on web app or API?", detail: "Yes: App Service plan, Standard or above for slots." },
          { label: "Event-driven and bursty?", detail: "Yes: Functions on Flex Consumption." },
          { label: "Needs zero cold start?", detail: "Add always-ready instances or use Premium." },
          { label: "Runs longer than 230 s per request?", detail: "Queue it or use Durable Functions." },
        ],
      },
    ],
    examples: [
      {
        title: "Release a web API through a staging slot",
        explanation: "Prerequisites: a Standard (S1) Linux plan, which is paid; for a design-only run, read the steps and draw the swap. Step 1: create the plan and app. Step 2: create a staging slot. Step 3: deploy a zip to staging and check its health URL. Step 4: swap. Evidence: the production URL now returns the new version string, and the staging URL returns the old one. Rollback: run the same swap again. Cleanup: delete the resource group.",
        code: {
          lang: "bash",
          code: "az appservice plan create -g rg-lab-web -n plan-web --sku S1 --is-linux\naz webapp create -g rg-lab-web -p plan-web -n contoso-api-lab --runtime \"PYTHON:3.12\"\naz webapp deployment slot create -g rg-lab-web -n contoso-api-lab --slot staging\naz webapp deploy -g rg-lab-web -n contoso-api-lab --slot staging --src-path app.zip --type zip\ncurl -s https://contoso-api-lab-staging.azurewebsites.net/health\naz webapp deployment slot swap -g rg-lab-web -n contoso-api-lab \\\n  --slot staging --target-slot production\ncurl -s https://contoso-api-lab.azurewebsites.net/health",
        },
      },
      {
        title: "Run a queue-triggered function locally for free",
        explanation: "Prerequisites: Python 3.12, Azure Functions Core Tools v4 and Node.js for Azurite. Step 1: start Azurite, the local storage emulator. Step 2: create a project and add the queue trigger from the explainer. Step 3: set AzureWebJobsStorage to UseDevelopmentStorage=true in local.settings.json. Step 4: run func start, then add a message with the Azure CLI against Azurite. Evidence: the terminal logs the function run. Nothing is billed. Cleanup: stop both processes.",
        code: {
          lang: "bash",
          code: "npx azurite --silent --location ./.azurite &\nfunc init thumbs --python && cd thumbs\n# paste the function code into function_app.py\nfunc start &\naz storage queue create -n thumbnails --connection-string \"UseDevelopmentStorage=true\"\naz storage message put -q thumbnails --connection-string \"UseDevelopmentStorage=true\" \\\n  --content \"$(echo -n '{\"blob\":\"cat.jpg\"}' | base64)\"",
        },
      },
    ],
    cheatSheet: [
      "Deployment slots and autoscale need App Service Standard tier or higher",
      "HTTP-triggered functions must respond within 230 seconds on every plan",
      "Flex Consumption: recommended serverless plan, Linux only, no deployment slots",
      "Legacy Consumption timeout: 5 minutes default, 10 minutes maximum",
      "Mark environment-specific app settings as slot settings so they do not swap",
      "Local Functions: func start plus Azurite with UseDevelopmentStorage=true",
      "Use identity-based connections instead of storage connection strings in production",
    ],
    quiz: [
      {
        q: "Which App Service tier is the lowest that supports deployment slots?",
        options: ["Free", "Basic", "Standard", "Shared"],
        answer: 2,
        why: "Slots and autoscale start at Standard.",
      },
      {
        q: "An HTTP function builds a report for 6 minutes. Clients get errors at about 4 minutes. Why?",
        options: ["The default timeout is 4 minutes", "HTTP triggers must respond within 230 seconds", "Python is too slow", "The plan has no VNet integration"],
        answer: 1,
        why: "The front-end idle timeout cuts HTTP requests at 230 seconds regardless of functionTimeout.",
      },
      {
        q: "Which plan should a new serverless Python function app use?",
        options: ["Flex Consumption", "Legacy Consumption", "Shared App Service", "Isolated v2"],
        answer: 0,
        why: "Microsoft recommends Flex Consumption for new serverless apps; Consumption is legacy.",
      },
      {
        q: "After a swap, production talks to the staging database. What went wrong?",
        options: ["Swap was done with preview", "The plan is too small", "Always On was off", "The connection setting was not marked as a slot setting"],
        answer: 3,
        why: "Non-sticky settings travel with the code during a swap.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the slots of a web app and show which settings are marked as slot settings.",
        hint: "az webapp deployment slot list and az webapp config appsettings list; slotSetting is true for sticky ones.",
        solution: "az webapp deployment slot list -g rg-lab-web -n contoso-api-lab -o table\naz webapp config appsettings list -g rg-lab-web -n contoso-api-lab \\\n  --query \"[?slotSetting].name\" -o tsv",
      },
      {
        level: "medium",
        task: "Add a sticky setting DB_NAME=appdb-staging to the staging slot, swap, and prove production kept its own DB_NAME.",
        hint: "Use --slot-settings instead of --settings.",
        solution: "az webapp config appsettings set -g rg-lab-web -n contoso-api-lab \\\n  --slot-settings DB_NAME=appdb\naz webapp config appsettings set -g rg-lab-web -n contoso-api-lab --slot staging \\\n  --slot-settings DB_NAME=appdb-staging\naz webapp deployment slot swap -g rg-lab-web -n contoso-api-lab --slot staging\naz webapp config appsettings list -g rg-lab-web -n contoso-api-lab \\\n  --query \"[?name=='DB_NAME'].value\" -o tsv   # still appdb",
      },
      {
        level: "hard",
        task: "Redesign an HTTP function that takes 8 minutes so callers never time out. Describe the flow and write the HTTP part.",
        hint: "Accept the request, queue the work, return 202 with a status URL; a queue trigger does the work.",
        solution: "@app.route(route=\"reports\", methods=[\"POST\"])\n@app.queue_output(arg_name=\"jobs\", queue_name=\"reports\", connection=\"AzureWebJobsStorage\")\ndef start_report(req: func.HttpRequest, jobs: func.Out[str]) -> func.HttpResponse:\n    job_id = str(uuid.uuid4())\n    jobs.set(json.dumps({\"id\": job_id}))\n    return func.HttpResponse(status_code=202,\n        headers={\"Location\": f\"/api/reports/{job_id}\"})\n# A queue-triggered function builds the report and writes a blob;\n# GET /api/reports/{id} returns 200 with the blob URL when it exists.",
      },
    ],
    faq: [
      { q: "Is Azure Functions cheaper than App Service?", a: "For spiky or low traffic, usually yes, because Flex Consumption bills per use and can scale to zero. For steady all-day traffic, a fixed App Service plan is often cheaper and avoids cold starts." },
      { q: "Can I run a container on App Service?", a: "Yes. App Service can run a custom Linux container image. If you want scale to zero and revisions for containers, compare Azure Container Apps." },
      { q: "What is Always On?", a: "An App Service setting that keeps the app loaded even with no traffic, so the next request is not slow. It needs Basic tier or above." },
    ],
  },

  "azure-compute/azure-container-platforms": {
    plain: [
      "A container image is your app packed together with everything it needs to run, such as the language runtime and libraries. You build it once and run the same image on your laptop, in testing and in production. Azure Container Registry, ACR for short, is a private place in Azure to store those images, close to where they run.",
      "Azure Container Apps runs your images without you managing servers or Kubernetes. You tell it which image to run, how much CPU and memory to give it, and whether it should accept traffic from the internet. It gives you an HTTPS address, adds copies when traffic grows and can scale down to zero when nobody uses the app.",
      "Each time you change the image or its settings, Container Apps creates a revision, which is a frozen version of your app. By default the new revision takes all traffic once it is healthy. You can also run two revisions at once and send, say, 10 percent of users to the new one before moving everyone.",
      "Azure Kubernetes Service, AKS, gives you a real Kubernetes cluster. Azure runs the control plane, and you get the full Kubernetes toolset. In return you look after node pools, upgrades, ingress controllers and add-ons. Pick AKS when you need that control and have people to run it; otherwise Container Apps is usually simpler.",
      "Cost note: ACR has no free tier, so a Basic registry costs a small daily amount. Container Apps on the Consumption plan includes a monthly free grant of CPU, memory and requests. AKS nodes are VMs you pay for. A free alternative is to build and run the image locally with Docker.",
    ],
    deepDive: [
      {
        heading: "Images, tags and the registry",
        body: "An image is identified by registry, repository and tag, such as contosoacr.azurecr.io/api:1.4.0. Tags can be moved to another image, so latest tells you nothing about what is running. Tag each build with a version or the Git commit SHA, deploy that tag, and never overwrite it. Under each tag sits a digest, a sha256 hash that names the exact image content.\n\nACR comes in Basic, Standard and Premium tiers. They differ in included storage and throughput; Premium adds geo-replication, private endpoints and other network controls. az acr build sends your source to ACR and builds the image there, so you do not need Docker locally. Keep the registry's admin user disabled. Pipelines push with an identity holding AcrPush, and apps pull with an identity holding AcrPull.",
        bullets: ["Tag with a version or commit SHA", "Never redeploy a changed image under the same tag", "AcrPush for pipelines, AcrPull for apps", "Premium tier for private endpoints and geo-replication"],
      },
      {
        heading: "Revisions and traffic splitting",
        body: "A revision is an immutable snapshot of a container app's template: the containers, their images, environment variables, resources and scale rules. Changing any of those creates a new revision. Changing app-level configuration, such as ingress, secrets, registry credentials or the revision mode, does not.\n\nIn single revision mode, the default, a new revision gets traffic only after it has started and passed its startup and readiness probes; if it fails, traffic stays on the old one. In multiple revision mode you choose. You can keep the old revision active, send a percentage of traffic to the new one, and add labels that give a revision its own stable URL for testing. Rolling back means sending 100 percent back to the previous revision, which is still there and already warm if it has replicas.",
        visual: {
          type: "flow",
          title: "A canary release with two revisions",
          steps: [
            { label: "Deploy new revision", detail: "Multiple revision mode; new revision gets 0 percent." },
            { label: "Test by label URL", detail: "Smoke tests hit the new revision directly." },
            { label: "Shift 10 percent", detail: "Watch errors and latency in Application Insights." },
            { label: "Shift 100 percent", detail: "Keep the old revision active for a quick rollback." },
            { label: "Deactivate old revision", detail: "Once the new one is stable." },
          ],
        },
      },
      {
        heading: "Ingress and autoscaling",
        body: "Ingress decides who can reach the app. External ingress gives a public HTTPS endpoint; internal ingress makes the app reachable only from inside its Container Apps environment or connected VNet. You set the target port your container listens on, and Container Apps terminates TLS for you.\n\nScaling is built on KEDA, the Kubernetes event-driven autoscaler. You set minimum and maximum replicas and one or more scale rules. An HTTP rule adds replicas when concurrent requests per replica pass a threshold. A queue rule scales a worker on queue length, for example in Azure Service Bus or Storage queues. With minimum replicas 0 an idle app costs nothing for compute but the first request waits for a cold start; set it to 1 for latency-sensitive APIs.",
        visual: {
          type: "tree",
          title: "Scale rule types in Container Apps",
          root: "Scale rules",
          children: [
            { label: "HTTP", children: ["Concurrent requests per replica", "For APIs"] },
            { label: "TCP", children: ["Concurrent connections"] },
            { label: "Custom (KEDA scaler)", children: ["Service Bus queue length", "Storage queue length", "Event Hubs lag"] },
            { label: "Replica bounds", children: ["Min 0 allows scale to zero", "Max caps cost"] },
          ],
        },
      },
      {
        heading: "Identity for pulling images and calling services",
        body: "A container app can have a system-assigned identity, user-assigned identities or both. The same identity can do two jobs. First, pull images: grant it AcrPull on the registry and set it as the registry identity, so no registry password exists anywhere. Second, call other Azure services from your code: grant it a data role, such as Storage Blob Data Contributor, and use DefaultAzureCredential in the app.\n\nA user-assigned identity is often better for image pulls. You can create it and grant AcrPull before the app exists, which avoids a first deployment that fails because the system identity was not yet allowed to pull. In AKS the equivalent tools are attaching ACR to the cluster, which grants the kubelet identity AcrPull, and Microsoft Entra Workload ID for pods that call Azure services.",
        bullets: ["System-assigned: created and deleted with the app", "User-assigned: lives on its own, can be granted roles first", "AcrPull on the registry for image pulls", "Data roles plus DefaultAzureCredential for app calls"],
      },
      {
        heading: "What you take on with AKS",
        body: "With AKS, Azure runs the Kubernetes control plane. The Free tier has no financially backed uptime SLA for it; the Standard tier adds one. Everything that runs your workloads is yours to plan: node pool sizes and counts, the cluster autoscaler, Kubernetes version upgrades on the supported schedule, node image updates, an ingress controller, network policy, monitoring add-ons and backups of cluster state. AKS Automatic presets many of these choices for teams that want Kubernetes with fewer decisions.\n\nIn return you get the full Kubernetes API, any Helm chart or operator, DaemonSets, custom networking and fine control over scheduling. A useful rule: if your team does not already run Kubernetes and you do not need its API, start with Container Apps. You can move to AKS later, because the image is the same.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Container Apps building blocks",
        layers: [
          { label: "Environment", detail: "Shared boundary, VNet and Log Analytics workspace." },
          { label: "Container app", detail: "Ingress, secrets, identity and revision mode." },
          { label: "Revision", detail: "Immutable template: image, env vars, scale rules." },
          { label: "Replica", detail: "One running instance of a revision." },
          { label: "Containers", detail: "Your app container plus optional sidecars." },
        ],
      },
    ],
    examples: [
      {
        title: "Build, push and run the sample API",
        explanation: "Prerequisites: a lab resource group with a budget alert, and a Dockerfile for an API listening on port 8000. Step 1: create a Basic registry and build the image in ACR. Step 2: create a Container Apps environment. Step 3: create the app with a system identity used for the image pull. Evidence: az containerapp show prints the FQDN, curl to /health returns 200, and the revision list shows one healthy revision. Cleanup: delete the resource group, which removes the registry too.",
        code: {
          lang: "bash",
          code: "az acr create -g rg-lab-aca -n contosoacr$RANDOM --sku Basic\nACR=$(az acr list -g rg-lab-aca --query \"[0].name\" -o tsv)\naz acr build -r $ACR -t api:1.4.0 .\naz containerapp env create -g rg-lab-aca -n cae-lab -l westeurope\naz containerapp create -g rg-lab-aca -n api --environment cae-lab \\\n  --image $ACR.azurecr.io/api:1.4.0 --registry-server $ACR.azurecr.io \\\n  --registry-identity system --ingress external --target-port 8000 \\\n  --min-replicas 1 --max-replicas 5\nFQDN=$(az containerapp show -g rg-lab-aca -n api --query properties.configuration.ingress.fqdn -o tsv)\ncurl -s -o /dev/null -w \"%{http_code}\\n\" https://$FQDN/health",
        },
      },
      {
        title: "Send 20 percent of traffic to a new revision",
        explanation: "Step 1: switch the app to multiple revision mode. Step 2: deploy image 1.5.0 with a revision suffix so the name is predictable. Step 3: split traffic 80/20 between the old and new revisions, using the names from the revision list. Step 4: watch failures for the new revision. Evidence: the ingress traffic list shows the weights. Rollback: set the old revision back to 100.",
        code: {
          lang: "bash",
          code: "az containerapp revision set-mode -g rg-lab-aca -n api --mode multiple\naz containerapp update -g rg-lab-aca -n api \\\n  --image $ACR.azurecr.io/api:1.5.0 --revision-suffix v150\naz containerapp revision list -g rg-lab-aca -n api --query \"[].name\" -o tsv\naz containerapp ingress traffic set -g rg-lab-aca -n api \\\n  --revision-weight <old-revision>=80 <new-revision>=20\naz containerapp ingress traffic show -g rg-lab-aca -n api -o table",
        },
      },
    ],
    cheatSheet: [
      "az acr build -r contosoacr -t api:1.4.0 . builds in Azure, no local Docker needed",
      "Grant AcrPull to the app identity; keep the ACR admin user disabled",
      "Template changes (image, env vars, scale rules) create a new revision",
      "Ingress, secrets and revision mode are app-scope and do not create a revision",
      "--min-replicas 0 allows scale to zero but adds cold starts",
      "Multiple revision mode plus traffic weights gives canary and blue-green releases",
      "AKS: you own node pools, upgrades, ingress controller and add-ons",
    ],
    quiz: [
      {
        q: "Why should you avoid deploying the latest tag?",
        options: ["ACR rejects it", "It is slower to pull", "It can point at different images over time, so you cannot tell what runs", "It disables scaling"],
        answer: 2,
        why: "Tags are movable; a version or SHA tag names one build.",
      },
      {
        q: "Which change creates a new Container Apps revision?",
        options: ["Changing the container image", "Turning ingress off", "Updating a secret value", "Switching revision mode"],
        answer: 0,
        why: "The image is part of the revision template; the others are app-scope configuration.",
      },
      {
        q: "A worker should run only when its Service Bus queue has messages. What do you configure?",
        options: ["An HTTP scale rule with min replicas 1", "A custom KEDA scale rule on queue length with min replicas 0", "A larger CPU allocation", "External ingress"],
        answer: 1,
        why: "A queue-length rule adds replicas for messages and lets the worker scale to zero when idle.",
      },
      {
        q: "Which is a responsibility you take on with AKS but not with Container Apps?",
        options: ["Writing a Dockerfile", "Choosing a container image tag", "Granting AcrPull", "Upgrading node pools and the Kubernetes version"],
        answer: 3,
        why: "Container Apps runs the cluster for you; in AKS node and version upgrades are yours.",
      },
      {
        q: "Why is a user-assigned identity handy for image pulls?",
        options: ["It is free and system ones are not", "It can be granted AcrPull before the app is created", "It bypasses RBAC", "It works without a registry"],
        answer: 1,
        why: "The role is in place on first deployment, so the first pull does not fail.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the repositories and tags in your registry and show the digest of api:1.4.0.",
        hint: "az acr repository list, show-tags, and az acr manifest list-metadata or repository show.",
        solution: "az acr repository list -n $ACR -o table\naz acr repository show-tags -n $ACR --repository api -o table\naz acr repository show -n $ACR --image api:1.4.0 --query digest -o tsv",
      },
      {
        level: "medium",
        task: "Give the api app an HTTP scale rule of 50 concurrent requests, between 1 and 10 replicas, and confirm a new revision was created.",
        hint: "az containerapp update takes --scale-rule-name, --scale-rule-type http and --scale-rule-http-concurrency.",
        solution: "az containerapp update -g rg-lab-aca -n api \\\n  --min-replicas 1 --max-replicas 10 \\\n  --scale-rule-name http-50 --scale-rule-type http \\\n  --scale-rule-http-concurrency 50\naz containerapp revision list -g rg-lab-aca -n api \\\n  --query \"[].{name:name,active:properties.active,created:properties.createdTime}\" -o table",
      },
      {
        level: "hard",
        task: "Replace the system identity pull with a user-assigned identity created first, then roll out a new image with no registry password anywhere.",
        hint: "Create the identity, assign AcrPull on the registry scope, attach it to the app and set it as the registry identity.",
        solution: "az identity create -g rg-lab-aca -n id-api-pull\nID=$(az identity show -g rg-lab-aca -n id-api-pull --query id -o tsv)\nPID=$(az identity show -g rg-lab-aca -n id-api-pull --query principalId -o tsv)\nACR_ID=$(az acr show -n $ACR --query id -o tsv)\naz role assignment create --assignee-object-id $PID \\\n  --assignee-principal-type ServicePrincipal --role AcrPull --scope $ACR_ID\naz containerapp identity assign -g rg-lab-aca -n api --user-assigned $ID\naz containerapp registry set -g rg-lab-aca -n api \\\n  --server $ACR.azurecr.io --identity $ID\naz containerapp update -g rg-lab-aca -n api --image $ACR.azurecr.io/api:1.5.1",
      },
    ],
    faq: [
      { q: "Is Azure Container Apps built on Kubernetes?", a: "Yes, it runs on Kubernetes with KEDA and Envoy underneath, but you do not get access to the Kubernetes API. You work with apps, revisions and scale rules instead." },
      { q: "Can I use Docker Hub instead of ACR?", a: "Yes, Container Apps can pull from any registry. ACR keeps images private and close to your app and lets you pull with a managed identity instead of a password." },
      { q: "When is AKS worth the extra work?", a: "When you need the Kubernetes API, Helm charts or operators, special networking or scheduling, or you already run Kubernetes elsewhere and want one way of working." },
      { q: "Does Container Apps charge for idle apps?", a: "On the Consumption plan an app scaled to zero has no running replicas and no compute charge. With minimum replicas above zero, idle replicas are billed at a lower idle rate." },
    ],
  },
};

export default extra;
