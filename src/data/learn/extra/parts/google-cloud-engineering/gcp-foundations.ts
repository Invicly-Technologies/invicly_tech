import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-foundations/gcp-resource-map": {
    plain: [
      "Google Cloud is a very large set of services you rent by the second, the request or the gigabyte. To keep that manageable, every service you create, such as a storage bucket or a virtual machine, is a resource. Every resource belongs to exactly one project, and a project is the box you pay for, switch on services in and give people access to.",
      "Companies usually have many projects, so Google Cloud lets you group them. At the top sits the organisation, which matches your company domain, such as example.com. Under it you can add folders, for example one per team or one for production and one for testing. Rules you set high up in this tree apply to everything below.",
      "Resources also live in a physical place. A region is an area such as europe-west2 in London. Each region has several zones, such as europe-west2-a, which are separate parts of the data centre estate with their own power and cooling. If one zone fails, the others keep running, so spreading copies across zones protects you.",
      "Some resources live in one zone, some in one region and some are global. A virtual machine is zonal. A Cloud Run service is regional. A VPC network is global. Knowing which is which tells you what can fail together and where your data is stored.",
      "Security is split between you and Google. Google protects the buildings, hardware and the platform. You decide who gets access, how data is protected and how services are configured. The more managed the service, the more Google handles for you.",
    ],
    deepDive: [
      {
        heading: "Organisation, folders and projects in practice",
        body: "An organisation node appears when your company uses Google Workspace or Cloud Identity, and it is named after the domain. Without it, projects stand alone with no shared parent, which is fine for learning but hard to govern later. Folders are optional and can nest, so a common shape is organisation, then folders for production, non-production and shared services, then projects inside each.\n\nEach project has three identifiers. The project ID is chosen by you, globally unique and permanent. The project number is assigned by Google and appears in service account emails and some API calls. The display name is a friendly label you can change any time. Treat the project as a blast radius: things that should be deleted, billed or secured together belong in the same project.",
        bullets: ["Project ID: chosen, unique, permanent", "Project number: assigned by Google, used in some APIs", "Display name: changeable label", "One project per app per environment is a common pattern"],
        visual: {
          type: "tree",
          title: "A typical small-company layout",
          root: "Organisation: example.com",
          children: [
            { label: "Folder: production", children: ["orders-prod", "web-prod"] },
            { label: "Folder: non-production", children: ["orders-dev", "orders-lab-4821"] },
            { label: "Folder: shared", children: ["network-host", "logging-central"] },
          ],
        },
      },
      {
        heading: "Regions, zones and failure domains",
        body: "A region is a geographic area with three or more zones in most cases. Zone names add a letter to the region: us-central1-a, us-central1-b. Latency between zones in one region is low, so you can replicate data synchronously across them. Latency between regions is higher, so cross-region copies are usually asynchronous.\n\nChoose a region using four questions. Where are your users, since distance adds latency? Where must the data stay by law or contract? Does the region offer the services and machine types you need? What does it cost, since prices differ slightly between regions? For learning, pick one region near you and use it everywhere so resources can talk without cross-region charges.",
        bullets: ["Zonal: VM instances, zonal disks", "Regional: subnets, Cloud Run, Cloud SQL with high availability", "Multi-region: some buckets and BigQuery datasets", "Global: VPC networks, global external load balancers"],
      },
      {
        heading: "Shared responsibility by service model",
        body: "The split of duties moves with the service. On Compute Engine (infrastructure as a service) Google runs the hardware and hypervisor, and you own the guest operating system, patches, firewall rules, software and data. On Cloud Run (serverless containers) Google also runs the operating system and scaling, while you own the container image, its libraries, the service identity and who may call it. On BigQuery (a fully managed service) Google runs nearly all of the platform, and you own datasets, access, data quality and cost controls.\n\nIn every model you keep identity and access, data classification and configuration. Most real incidents come from that customer side: a public bucket, an over-powered service account or a leaked key. Google calls its approach shared fate, meaning it also offers secure defaults and blueprints, but the settings are still yours.",
        visual: {
          type: "compare",
          title: "What you still own",
          columns: [
            { title: "Compute Engine", points: ["Guest OS and patches", "Installed software", "Firewall rules and IAM", "Data and backups"] },
            { title: "Cloud Run", points: ["Container image and libraries", "Runtime service account", "Who can invoke the service", "Data and secrets handling"] },
            { title: "BigQuery", points: ["Dataset and table access", "Data quality and retention", "Query cost limits", "Location choice"] },
          ],
        },
      },
      {
        heading: "Reading the service map",
        body: "The console lists well over a hundred products, but they fall into a few groups. Compute runs code: Compute Engine, Google Kubernetes Engine (GKE), Cloud Run. Storage keeps files: Cloud Storage and persistent disks. Databases keep structured data: Cloud SQL, AlloyDB, Spanner, Firestore, Bigtable and Memorystore. Networking connects things: VPC, Cloud Load Balancing, Cloud DNS, Cloud CDN. Data analytics processes data: BigQuery, Pub/Sub, Dataflow. AI covers Gemini Enterprise Agent Platform (formerly Vertex AI). Operations covers Cloud Logging and Cloud Monitoring, and security covers IAM, Secret Manager and Cloud KMS.\n\nWhen you meet a new product, place it in a group first, then ask whether it is zonal, regional or global and which layer of responsibility you keep. That gives you a working model before you read its detailed docs.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Google Cloud services by category",
        root: "Google Cloud",
        children: [
          { label: "Compute", children: ["Compute Engine", "Cloud Run", "GKE"] },
          { label: "Storage and databases", children: ["Cloud Storage", "Cloud SQL", "Firestore", "Spanner"] },
          { label: "Networking", children: ["VPC", "Cloud Load Balancing", "Cloud DNS"] },
          { label: "Data and AI", children: ["BigQuery", "Pub/Sub", "Gemini Enterprise Agent Platform"] },
          { label: "Operations and security", children: ["Cloud Logging", "Cloud Monitoring", "IAM", "Secret Manager"] },
        ],
      },
    ],
    examples: [
      {
        title: "Placing the order service on the map",
        explanation: "The sample order service has a web API, a queue, a database and reports. Step 1: create a project orders-dev under a non-production folder. Step 2: pick europe-west2 because customers are in the UK. Step 3: place each part. The API on Cloud Run is regional. The Pub/Sub topic is global, though message storage can be restricted by policy. Cloud SQL is regional with a standby in a second zone. The BigQuery dataset uses the EU multi-region or europe-west2. Step 4: note your duties: the container image, IAM bindings and backups.",
      },
      {
        title: "Reading location from the CLI",
        explanation: "You inherit a project and want to know what lives where. Step 1: list regions and zones the project can use. Step 2: list VMs, whose zone column shows they are zonal. Step 3: list Cloud Run services, which show a region. Step 4: list buckets with their location. The output tells you whether a zone outage would stop anything.",
        code: {
          lang: "bash",
          code: "gcloud compute regions list --format=\"value(name)\" | head\ngcloud compute zones list --filter=\"region:europe-west2\"\ngcloud compute instances list --format=\"table(name,zone)\"\ngcloud run services list --format=\"table(metadata.name,region)\"\ngcloud storage buckets list --format=\"table(name,location)\"",
        },
      },
    ],
    cheatSheet: [
      "Hierarchy: organisation > folders > projects > resources; policies flow downwards",
      "Zone name = region + letter, e.g. europe-west2-a",
      "Zonal: VMs and zonal disks. Regional: subnets, Cloud Run. Global: VPC networks",
      "Project ID is permanent; display name can change; project number is assigned",
      "On VMs you patch the OS; on Cloud Run Google does; IAM and data are always yours",
      "Pick one lab region near you and use it for every resource",
    ],
    quiz: [
      {
        q: "Which statement about folders is true?",
        options: ["Every project must be in a folder", "Folders hold billing accounts", "Folders exist only inside projects", "Folders can nest and pass policies to their contents"],
        answer: 3,
        why: "Folders are optional, can be nested, and policies set on them are inherited by everything below.",
      },
      {
        q: "A single VM in europe-west2-a stops because that zone has an outage. What design would have avoided this?",
        options: ["A bigger machine type", "A second VM in the same zone", "VMs in at least two zones behind a load balancer", "A multi-region bucket"],
        answer: 2,
        why: "Zones fail independently, so instances in two or more zones keep the service up.",
      },
      {
        q: "Which resource is global?",
        options: ["A VPC network", "A subnet", "A Cloud Run service", "A zonal persistent disk"],
        answer: 0,
        why: "VPC networks are global; their subnets are regional.",
      },
      {
        q: "On Cloud Run, which task is still yours?",
        options: ["Patching the host kernel", "Replacing failed hardware", "Choosing who can invoke the service", "Running the container scheduler"],
        answer: 2,
        why: "Access control and identity remain customer responsibilities on every service.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Classify these as zonal, regional or global: VM instance, subnet, VPC network, Cloud Run service, zonal persistent disk.",
        hint: "Ask what would happen to each one if a single zone failed.",
        solution: "VM instance: zonal\nSubnet: regional\nVPC network: global\nCloud Run service: regional\nZonal persistent disk: zonal",
      },
      {
        level: "medium",
        task: "Sketch a folder and project layout for a company with a shop app and an analytics team, each needing dev and prod.",
        hint: "Group by environment or by team, then give each app and environment its own project.",
        solution: "Organisation: example.com\n  Folder: prod\n    shop-prod, analytics-prod\n  Folder: non-prod\n    shop-dev, analytics-dev\n  Folder: shared\n    network-host, logging-central\nReason: prod-wide policies sit on one folder; each project is a clean billing and delete unit.",
      },
      {
        level: "hard",
        task: "For the order service (Cloud Run API, Cloud SQL, Cloud Storage for receipts, BigQuery reports) write a responsibility table: for each service, two things Google handles and two things you handle.",
        hint: "Think about the layer you no longer see on each managed service.",
        solution: "Cloud Run: Google runs hosts and scaling; you own image and invoker IAM\nCloud SQL: Google patches the engine and runs backups you configure;\n  you own users, network access and backup settings\nCloud Storage: Google handles durability and disks;\n  you own bucket IAM, public access and lifecycle rules\nBigQuery: Google runs storage and compute;\n  you own dataset access and query cost limits",
      },
    ],
    faq: [
      { q: "Do I need an organisation to learn Google Cloud?", a: "No. A personal account can create projects with no organisation. You need an organisation for folders and organisation policies, which a free Cloud Identity setup on a domain you own can provide." },
      { q: "How do I choose a region?", a: "Pick the closest region that offers the services you need and meets any data residency rules. For labs, choose one and use it for everything." },
      { q: "Is a multi-region the same as two regions?", a: "Not quite. A multi-region such as EU or US is a Google-managed location for some storage services that spreads data over several regions for you." },
    ],
  },

  "gcp-foundations/gcp-project-budget-setup": {
    plain: [
      "Before you build anything, set up a place to build it safely. In Google Cloud that place is a project. Give it a clear ID such as orders-lab-4821, add labels such as env=lab and owner=ana, and link it to a billing account so paid services can run.",
      "Next, add a budget. A budget is a spend target with alerts. By default Google suggests emails at 50, 90 and 100 percent of the amount. The important catch: a normal budget only warns you. It does not stop your services or your charges.",
      "Then switch on only the services the lab needs. Each Google Cloud service has an API, such as run.googleapis.com for Cloud Run, and it must be enabled in the project before you can use it. Keeping the list short makes the project easier to understand and safer.",
      "Every project has quotas, which are limits on things like CPUs per region or requests per minute. Check them before a lab so you are not surprised halfway through. Some can be raised by request.",
      "When the lab ends, delete the whole project. That one command shuts down every resource inside it and stops their charges. You have about 30 days to change your mind and restore it.",
    ],
    deepDive: [
      {
        heading: "Billing accounts, the free trial and the free tier",
        body: "A billing account pays for projects. One billing account can pay for many projects, but a project links to only one billing account at a time. Linking needs the Billing Account User role on the account and permission on the project.\n\nNew customers are usually offered a free trial with credit for a limited time, and some products have an always-free usage tier with monthly limits. Check the current terms on the Google Cloud free programme page, because amounts and eligible products change. Free-tier limits are per billing account, not per project, and usage beyond them is charged.\n\nIf you cannot add a payment method, you can still learn most of this module through the console tour, the docs and local tools such as the Pub/Sub emulator and the gcloud CLI help pages, and write your commands as a design-only plan.",
        bullets: ["One project links to one billing account", "Linking needs Billing Account User on the account", "Free-tier limits apply per billing account", "No billing: use emulators and design-only plans"],
      },
      {
        heading: "Budgets: what they do and what they do not do",
        body: "A budget lives on the billing account and can be scoped to projects, services or labels. Threshold rules fire on actual spend or forecasted spend. By default, emails go to billing administrators and users of the billing account. You can also send alerts to Cloud Monitoring notification channels or a Pub/Sub topic.\n\nAn alerts-only budget never stops usage. Billing data can also lag by hours, so a runaway workload can pass the threshold before you hear about it. For real protection, combine three habits: small budgets per lab, the Pub/Sub notification wired to an automated response if you need one, and deleting projects promptly. Google also offers spend cap budgets, which pause new usage of one eligible service, such as Cloud Run or the Gemini API, in one project when estimated costs pass the target. They still do not stop persistent resources such as disks and VMs, so read the current eligible list before relying on them.",
        visual: {
          type: "sequence",
          title: "How a budget alert reaches you",
          actors: ["Project usage", "Cloud Billing", "Budget", "You"],
          messages: [
            { from: 0, to: 1, label: "Usage is metered and costed" },
            { from: 1, to: 2, label: "Spend compared with thresholds" },
            { from: 2, to: 3, label: "Email at 50 percent" },
            { from: 2, to: 3, label: "Email at 90 and 100 percent" },
            { from: 3, to: 0, label: "You scale down or delete the project" },
          ],
        },
      },
      {
        heading: "APIs, labels and quotas",
        body: "Enabling an API turns on a service for one project. Use gcloud services enable with the service name and check with gcloud services list --enabled. Disabling an API later may fail or need extra flags if resources still depend on it, which is one more reason to delete the whole lab project instead.\n\nLabels are key=value pairs. Keys and values use lowercase letters, digits, underscores and dashes, each up to 63 characters, with up to 64 labels per resource. Labels on resources are exported with billing data, so env=lab or app=orders lets you split costs later. Labels cannot drive IAM conditions; tags are the separate feature for that.\n\nQuotas cap usage per project, region or minute. View them on the Quotas and system limits page in the console, or with gcloud beta quotas info list for a given service. Read the limit and current usage before a lab that needs many CPUs or IP addresses.",
        bullets: ["gcloud services enable run.googleapis.com", "gcloud services list --enabled", "Label format: lowercase, 63 characters max, 64 per resource", "Labels for cost reports; tags for policy conditions"],
      },
      {
        heading: "Cleanup scope: shut down versus delete one resource",
        body: "Deleting a project with gcloud projects delete marks it for deletion and shuts it down. Billing for its resources stops, its APIs stop answering and its resources become unreachable. For about 30 days you can restore it with gcloud projects undelete; after that it is removed for good, and its project ID can never be reused.\n\nDeleting single resources is finer-grained but easy to get wrong. A forgotten static IP address, disk snapshot or BigQuery table keeps charging. If you must keep the project, list resources by label after cleanup, or search with Cloud Asset Inventory, to prove nothing is left. Soft-deleted projects count towards your project quota until they are fully removed, so create fewer, longer-named lab projects rather than dozens of throwaway ones.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Layers of cost protection, weakest to strongest",
        layers: [
          { label: "Budget email", detail: "Tells you; changes nothing" },
          { label: "Pub/Sub budget notification", detail: "Lets code react, such as scaling down" },
          { label: "Spend cap on an eligible service", detail: "Pauses new usage of one service in one project" },
          { label: "Deleting the project", detail: "Stops all resources and charges" },
        ],
      },
    ],
    examples: [
      {
        title: "Set up the orders lab project from Cloud Shell",
        explanation: "Prerequisites: a billing account ID and permission to create projects. Step 1: create the project with labels. Step 2: link billing. Step 3: add a 10 USD budget scoped to this project. Step 4: enable two APIs. Expected evidence: gcloud billing projects describe shows billingEnabled: true, and the enabled list shows run and storage. Cleanup is one delete command.",
        code: {
          lang: "bash",
          code: "P=orders-lab-4821; B=000000-AAAAAA-BBBBBB\ngcloud projects create $P --labels=env=lab,owner=ana,app=orders\ngcloud billing projects link $P --billing-account=$B\ngcloud billing budgets create --billing-account=$B \\\n  --display-name=\"$P budget\" --budget-amount=10USD \\\n  --filter-projects=projects/$P --threshold-rule=percent=0.5 \\\n  --threshold-rule=percent=0.9 --threshold-rule=percent=1.0\ngcloud services enable run.googleapis.com storage.googleapis.com --project=$P\ngcloud billing projects describe $P\ngcloud services list --enabled --project=$P",
        },
      },
      {
        title: "Check a quota before a lab",
        explanation: "A lab will start a managed instance group with eight small VMs in europe-west2. Step 1: list the regional CPU quota and current usage. Step 2: compare the limit with eight times the CPUs per VM. Step 3: if the limit is lower, use fewer VMs or request an increase and wait for approval. Expected evidence: the CPUS line shows a limit above what you need.",
        code: {
          lang: "bash",
          code: "gcloud compute regions describe europe-west2 \\\n  --project=orders-lab-4821 \\\n  --format=\"table(quotas.metric,quotas.limit,quotas.usage)\" \\\n  --flatten=quotas | grep -E \"CPUS|IN_USE_ADDRESSES\"",
        },
      },
    ],
    cheatSheet: [
      "gcloud projects create ID --labels=env=lab,owner=NAME",
      "gcloud billing projects link ID --billing-account=XXXXXX-XXXXXX-XXXXXX",
      "Budgets alert at thresholds; alerts-only budgets never stop spending",
      "gcloud services enable SERVICE.googleapis.com; check with services list --enabled",
      "Project ID: 6 to 30 chars, lowercase, digits, hyphens; permanent and never reused",
      "gcloud projects delete ID, then about 30 days to undelete",
      "Labels show up in billing data; use the same keys everywhere",
    ],
    quiz: [
      {
        q: "Your lab budget of 10 USD reaches 100 percent. What happens to your Compute Engine VM?",
        options: ["It is stopped automatically", "It keeps running and charging", "It is deleted", "Its project is shut down"],
        answer: 1,
        why: "Alerts-only budgets only notify, and spend caps never stop persistent resources such as VMs.",
      },
      {
        q: "What is the fastest way to stop every charge from a finished lab?",
        options: ["Disable all APIs", "Remove all IAM bindings", "Delete the lab project", "Lower the budget amount"],
        answer: 2,
        why: "Deleting the project shuts down all its resources at once.",
      },
      {
        q: "Which label is valid?",
        options: ["Env=Lab", "env name=lab", "env=lab!", "env=lab"],
        answer: 3,
        why: "Label keys and values use lowercase letters, digits, underscores and dashes only.",
      },
      {
        q: "You deleted a project by mistake 10 days ago. What can you do?",
        options: ["Run gcloud projects undelete", "Nothing; deletion is instant", "Create a new project with the same ID", "Ask for the ID to be released"],
        answer: 0,
        why: "Deleted projects can be restored for about 30 days.",
      },
      {
        q: "Why enable only the APIs a lab needs?",
        options: ["Enabled APIs cost a flat monthly fee", "It limits what a leaked credential can reach and keeps the project clear", "Google allows only five APIs per project", "Disabled APIs speed up gcloud"],
        answer: 1,
        why: "Enabling an API is free, but fewer services mean a smaller attack surface and less confusion.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the command that creates a project called shop-lab-1234 with labels env=lab and owner=sam.",
        hint: "The labels flag takes a comma-separated list.",
        solution: "gcloud projects create shop-lab-1234 --labels=env=lab,owner=sam",
      },
      {
        level: "medium",
        task: "Create a 5 USD budget for one project that alerts at 50 percent actual and 100 percent forecasted spend.",
        hint: "Repeat --threshold-rule and use basis=forecasted-spend for the second.",
        solution: "gcloud billing budgets create --billing-account=000000-AAAAAA-BBBBBB \\\n  --display-name=\"shop-lab budget\" --budget-amount=5USD \\\n  --filter-projects=projects/shop-lab-1234 \\\n  --threshold-rule=percent=0.5 \\\n  --threshold-rule=percent=1.0,basis=forecasted-spend",
      },
      {
        level: "hard",
        task: "Write a teardown checklist that proves the lab is gone and nothing else is still charging.",
        hint: "Think about the project, the budget, other projects with the same labels and the billing report.",
        solution: "1. gcloud projects delete shop-lab-1234\n2. gcloud projects describe shop-lab-1234 shows DELETE_REQUESTED\n3. gcloud billing budgets list --billing-account=B; delete the lab budget\n4. gcloud projects list --filter=\"labels.env=lab\" shows nothing active\n5. Next day: billing report filtered by label env=lab shows no new cost",
      },
    ],
    faq: [
      { q: "Can I set a hard spending limit on my whole account?", a: "Not across all services. Alerts-only budgets just notify, and spend cap budgets cover only some services in one project. Deleting the project, or acting on a Pub/Sub budget notification, is the dependable stop." },
      { q: "Does enabling an API cost money?", a: "No. You pay for usage of the service, not for turning it on." },
      { q: "Why can't I reuse my project ID after deleting it?", a: "Project IDs are unique forever, including deleted ones. Add a short random suffix to lab IDs." },
    ],
  },

  "gcp-foundations/gcp-cloud-shell-cli": {
    plain: [
      "The gcloud CLI is the command-line tool for Google Cloud. Every command runs as some account, against some project, often in some region. Those three values come from the active configuration, which is a named bundle of settings. If the configuration points at the wrong project, a perfectly good command does damage in the wrong place.",
      "So build a habit: check, then act. Run gcloud config list to see who you are and where you are. Then list what already exists. Only then create or delete something, and list again to confirm it worked.",
      "Cloud Shell is a free terminal in your browser with gcloud already installed and signed in as you. It gives you 5 GB of persistent home storage. The machine behind it is temporary and is recycled after about an hour of inactivity, but your home folder stays.",
      "There are two separate logins. gcloud auth login lets the CLI act as you. gcloud auth application-default login creates credentials that your own programs, using Google client libraries, can find automatically. That second mechanism is called Application Default Credentials, or ADC.",
    ],
    deepDive: [
      {
        heading: "Named configurations",
        body: "gcloud ships with one configuration called default. Create others with gcloud config configurations create NAME, which also activates the new one. Set properties inside it: core/account, core/project, compute/region and compute/zone are the usual four. Switch with gcloud config configurations activate NAME.\n\nTwo overrides avoid switching altogether. The --configuration=NAME flag applies a configuration to one command, and the CLOUDSDK_ACTIVE_CONFIG_NAME environment variable applies it to one terminal session. That is handy when you keep a dev terminal and a prod terminal side by side. Many teams also put the project in the shell prompt so the context is always visible.",
        bullets: ["gcloud config configurations create orders-lab", "gcloud config configurations activate default", "gcloud config configurations list", "--configuration=NAME for one command", "CLOUDSDK_ACTIVE_CONFIG_NAME for one terminal"],
      },
      {
        heading: "A read-only inventory",
        body: "Before changing a project you did not build, take stock with commands that only read. They are safe to run and they show what you might break. Start with identity and context, then enabled services, then the main resource types. Cloud Asset Inventory can search across many resource types at once, though its API must be enabled first.\n\nUse --format to keep output short, such as --format=\"table(name,location)\", and --filter to narrow it, such as --filter=\"labels.env=lab\". Save the output to a file in your home folder so you can compare before and after a change.",
        bullets: ["gcloud auth list and gcloud config list", "gcloud services list --enabled", "gcloud storage buckets list", "gcloud run services list", "gcloud asset search-all-resources --scope=projects/ID"],
      },
      {
        heading: "The create, verify, delete loop",
        body: "Every change follows the same four steps. Check the context. Create one resource with clear labels. Verify it with describe or list, looking for the exact fields you set, such as location and labels. Delete it and list again to confirm it is gone. Writing the expected evidence down before you run the command turns a guess into a test.\n\nUsing a bucket as the example: create it with an explicit location and uniform bucket-level access, describe it and check location and labels, then remove it with gcloud storage rm --recursive, which deletes the objects and the bucket. If a command fails halfway, list again before retrying so you do not create duplicates.",
        visual: {
          type: "flow",
          title: "One safe change, step by step",
          steps: [
            { label: "Context", detail: "config list shows account and project" },
            { label: "Expect", detail: "Write down what success looks like" },
            { label: "Create", detail: "One labelled resource" },
            { label: "Verify", detail: "describe shows the expected fields" },
            { label: "Clean up", detail: "Delete and list again" },
          ],
        },
      },
      {
        heading: "CLI credentials versus Application Default Credentials",
        body: "gcloud auth login opens a browser, signs you in and stores credentials that only gcloud uses. Client libraries for Python, Go, Java or Node.js do not read them. They look for ADC instead, in this order: a file named by the GOOGLE_APPLICATION_CREDENTIALS environment variable, then the file written by gcloud auth application-default login, then the service account attached to the runtime through the metadata server.\n\nOn Linux and macOS that local ADC file is $HOME/.config/gcloud/application_default_credentials.json. Running gcloud auth application-default login with --impersonate-service-account makes your code act as a service account instead of as you, which is the safest way to test with production-like permissions. In Cloud Shell, client libraries can use your signed-in identity without extra steps.",
        visual: {
          type: "sequence",
          title: "Who reads which credentials",
          actors: ["You", "gcloud CLI", "Your Python app", "Google APIs"],
          messages: [
            { from: 0, to: 1, label: "gcloud auth login" },
            { from: 1, to: 3, label: "CLI calls use your user token" },
            { from: 0, to: 2, label: "gcloud auth application-default login" },
            { from: 2, to: 3, label: "Client library finds ADC file and calls API" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What a configuration holds",
        root: "Configuration: orders-lab",
        children: [
          { label: "core", children: ["account = ana@example.com", "project = orders-lab-4821"] },
          { label: "compute", children: ["region = europe-west2", "zone = europe-west2-a"] },
          { label: "auth (optional)", children: ["impersonate_service_account"] },
        ],
      },
    ],
    examples: [
      {
        title: "Two projects, two terminals",
        explanation: "You work on orders-dev and look at orders-prod. Step 1: create a configuration for each. Step 2: in the prod terminal, set CLOUDSDK_ACTIVE_CONFIG_NAME so that terminal always talks to prod, and in the dev terminal do the same for dev. Step 3: run gcloud config list in each to confirm. Expected evidence: each terminal shows its own project, and switching in one does not change the other.",
        code: {
          lang: "bash",
          code: "gcloud config configurations create orders-dev\ngcloud config set project orders-dev-1111\ngcloud config configurations create orders-prod\ngcloud config set project orders-prod-2222\n# terminal 1\nexport CLOUDSDK_ACTIVE_CONFIG_NAME=orders-dev\n# terminal 2\nexport CLOUDSDK_ACTIVE_CONFIG_NAME=orders-prod\ngcloud config list",
        },
      },
      {
        title: "Create, verify and delete a bucket",
        explanation: "Prerequisites: a lab project with billing and the right configuration active. Step 1: check context. Step 2: create a bucket in europe-west2 with uniform access and a label. Step 3: describe it and check location and labels. Step 4: remove it and list again. Expected evidence: describe shows location EUROPE-WEST2, and the final list no longer shows the bucket. Bucket names are global, so add a suffix.",
        code: {
          lang: "bash",
          code: "gcloud config list\nB=gs://orders-lab-4821-receipts\ngcloud storage buckets create $B --location=europe-west2 \\\n  --uniform-bucket-level-access\ngcloud storage buckets update $B --update-labels=env=lab\ngcloud storage buckets describe $B --format=\"yaml(location,labels)\"\ngcloud storage rm --recursive $B\ngcloud storage buckets list --format=\"value(name)\"",
        },
      },
    ],
    cheatSheet: [
      "gcloud config list: show active account, project and region",
      "gcloud config configurations create | activate | list NAME",
      "--configuration=NAME applies to one command; CLOUDSDK_ACTIVE_CONFIG_NAME to one shell",
      "gcloud auth login = CLI; gcloud auth application-default login = your code",
      "ADC order: GOOGLE_APPLICATION_CREDENTIALS, local ADC file, attached service account",
      "Cloud Shell: 5 GB persistent $HOME; VM recycled after inactivity",
      "Loop: check context, create, verify, delete, list again",
    ],
    quiz: [
      {
        q: "A Python script fails with a default credentials error, but gcloud commands work. What fixes it?",
        options: ["gcloud auth application-default login", "gcloud auth login again", "gcloud config set project", "pip install gcloud"],
        answer: 0,
        why: "Client libraries read ADC, which gcloud auth application-default login creates.",
      },
      {
        q: "Which command creates a new named configuration?",
        options: ["gcloud config set configuration lab", "gcloud init --name=lab", "gcloud config configurations create lab", "gcloud configurations new lab"],
        answer: 2,
        why: "Named configurations are managed under gcloud config configurations.",
      },
      {
        q: "Where does ADC look first?",
        options: ["The attached service account", "The GOOGLE_APPLICATION_CREDENTIALS environment variable", "The local ADC file", "The gcloud auth login token"],
        answer: 1,
        why: "The environment variable comes first, then the local file, then the metadata server.",
      },
      {
        q: "What survives when your Cloud Shell session ends?",
        options: ["Running processes", "Files under /tmp", "Installed system packages", "Files under $HOME"],
        answer: 3,
        why: "Only the 5 GB home directory persists; the VM itself is recycled.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a configuration called lab with your lab project and region europe-west2, then show it.",
        hint: "Creating a configuration also activates it.",
        solution: "gcloud config configurations create lab\ngcloud config set project orders-lab-4821\ngcloud config set compute/region europe-west2\ngcloud config list",
      },
      {
        level: "medium",
        task: "Write a read-only inventory script that saves account, project, enabled APIs, buckets and Cloud Run services to a file.",
        hint: "Use only list and describe commands and redirect output.",
        solution: "OUT=$HOME/inventory-$(date +%F).txt\n{\n  gcloud config list\n  gcloud services list --enabled\n  gcloud storage buckets list --format=\"table(name,location)\"\n  gcloud run services list\n} > \"$OUT\" 2>&1\necho \"Saved to $OUT\"",
      },
      {
        level: "hard",
        task: "Make your local Python code act as a service account named orders-reader without any key file, and prove which identity it uses.",
        hint: "ADC login has an impersonation flag; you need Token Creator on the service account.",
        solution: "SA=orders-reader@orders-lab-4821.iam.gserviceaccount.com\n# needs roles/iam.serviceAccountTokenCreator on $SA\ngcloud auth application-default login \\\n  --impersonate-service-account=$SA\n# evidence: the ADC file now has type impersonated_service_account\ngrep '\"type\"' ~/.config/gcloud/application_default_credentials.json\n# undo: gcloud auth application-default revoke",
      },
    ],
    faq: [
      { q: "Is Cloud Shell free?", a: "Yes, Cloud Shell itself is free with a weekly usage limit, but resources you create from it are billed normally." },
      { q: "What does gcloud init do?", a: "It walks you through signing in and setting the account, project and region for the current configuration." },
      { q: "Should I use a service account key for local testing?", a: "No. Use your own ADC login or impersonate a service account; downloaded keys are long-lived secrets that leak easily." },
      { q: "How do I sign out?", a: "gcloud auth revoke removes CLI credentials, and gcloud auth application-default revoke removes the local ADC file." },
    ],
  },
};

export default extra;
