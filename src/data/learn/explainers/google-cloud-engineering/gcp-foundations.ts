import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-foundations/gcp-resource-map": {
    summary:
      "Everything you create in Google Cloud sits in a tree: an organisation at the top, optional folders in the middle, projects below them, and resources such as buckets and VMs inside projects. Each resource also lives somewhere physical: a zone, a region, several regions or globally. Knowing both the tree and the map tells you who can touch a resource, what it costs, what fails together and which security work is still yours.",
    analogy:
      "The hierarchy is like a company filing cabinet: the cabinet is the organisation, drawers are folders, folders inside are projects and the papers are resources; the location is the building where the cabinet stands.",
    visuals: [
      {
        type: "layers",
        title: "The resource hierarchy, top to bottom",
        layers: [
          { label: "Organisation", detail: "One per company domain, e.g. example.com; root of all policy" },
          { label: "Folders", detail: "Optional groups such as teams or environments; can nest" },
          { label: "Projects", detail: "Hold resources, enabled APIs, billing link and quotas" },
          { label: "Resources", detail: "Buckets, VMs, Cloud Run services, datasets, topics" },
        ],
      },
      {
        type: "compare",
        title: "Where a resource lives",
        columns: [
          { title: "Zonal", points: ["One zone, e.g. europe-west2-a", "VM instances, zonal persistent disks", "A zone outage takes it down", "Spread copies across zones"] },
          { title: "Regional", points: ["One region, several zones", "Subnets, Cloud Run services, regional buckets", "Survives a single zone failure", "Data stays in that region"] },
          { title: "Global or multi-region", points: ["Not tied to one region", "VPC networks, global load balancers, images", "Multi-region buckets and datasets", "Check data residency rules"] },
        ],
      },
    ],
    keyPoints: [
      "Policies set on an organisation or folder flow down to every project and resource below it.",
      "A project is the unit for billing, API enablement, quotas and most IAM work; deleting it deletes what it holds.",
      "A region is a geographic area such as europe-west2; a zone is an isolated failure domain inside it, such as europe-west2-a.",
      "Responsibility is shared: Google runs the physical and platform layers, you own identity, data, configuration and, on VMs, the guest OS.",
      "Most services fall into a handful of groups: compute, storage, databases, networking, data analytics, AI, operations and security.",
    ],
    terms: [
      { term: "Organisation", meaning: "Root node of the hierarchy, tied to a Google Workspace or Cloud Identity domain." },
      { term: "Folder", meaning: "Optional grouping of projects and other folders used to apply shared policy." },
      { term: "Project", meaning: "Container for resources with its own ID, number, billing link, APIs and quotas." },
      { term: "Region", meaning: "Independent geographic area, such as us-central1 or europe-west2, made of zones." },
      { term: "Zone", meaning: "Deployment area inside a region that fails independently from other zones." },
      { term: "Shared responsibility", meaning: "The split of security and operations duties between Google and the customer." },
    ],
    pitfalls: [
      "Running a production service in a single zone and calling it highly available.",
      "Treating the project ID and project number as the same thing; some APIs and policies need the number.",
      "Assuming Google patches your VM operating system: on Compute Engine, guest OS updates are your job.",
    ],
    check: [
      { q: "You set a policy on a folder. Which resources does it affect?", a: "Every project in that folder and its subfolders, and every resource inside those projects." },
      { q: "Is a Compute Engine VM zonal, regional or global?", a: "Zonal. It runs in one zone, so you need several VMs in different zones to survive a zone outage." },
      { q: "On Cloud Run, who patches the operating system under your container?", a: "Google does. You still own the container image, its dependencies, IAM and your data." },
    ],
  },

  "gcp-foundations/gcp-project-budget-setup": {
    summary:
      "A safe lab project is small, labelled, linked to billing, watched by a budget alert and easy to delete in one command. You turn on only the APIs you need and check the quotas that matter before you build. A budget alert only warns you; it does not stop spending, so deleting the project is your real off switch.",
    analogy:
      "A lab project is like a rented storage unit with a meter: you label it, set a reminder when the bill reaches a threshold, and hand back the key when you are done.",
    visuals: [
      {
        type: "flow",
        title: "Lab project lifecycle",
        steps: [
          { label: "Create project", detail: "Unique ID, labels, under a folder if you have one" },
          { label: "Link billing", detail: "Attach a billing account or free trial" },
          { label: "Add budget", detail: "Alerts at 50, 90 and 100 percent" },
          { label: "Enable APIs", detail: "Only the services the lab uses" },
          { label: "Build and test", detail: "Check quotas first" },
          { label: "Delete project", detail: "Shut down everything in one step" },
        ],
      },
    ],
    keyPoints: [
      "A project ID is 6 to 30 characters, lowercase letters, digits and hyphens, and can never be changed or reused.",
      "Alerts-only budgets send emails at thresholds; they do not cap usage or shut anything down.",
      "Enable APIs one by one with gcloud services enable so you know exactly what the project can do.",
      "Labels such as env=lab and owner=ana flow into billing data so you can filter costs by them.",
      "gcloud projects delete shuts the project down; it can be restored for about 30 days, then it is gone for good.",
    ],
    terms: [
      { term: "Billing account", meaning: "Pays for one or more projects; holds budgets and payment details." },
      { term: "Budget", meaning: "A spend target on a billing account with alert thresholds; alerts-only by default." },
      { term: "API enablement", meaning: "Turning on a service such as run.googleapis.com for one project." },
      { term: "Label", meaning: "A key=value pair on a resource, used to filter resources and costs." },
      { term: "Quota", meaning: "A limit on how much of a resource or API a project can use; some can be raised." },
    ],
    example: {
      lang: "bash",
      code: "PROJECT=orders-lab-4821\ngcloud projects create $PROJECT --labels=env=lab,owner=ana\ngcloud billing projects link $PROJECT --billing-account=000000-AAAAAA-BBBBBB\ngcloud billing budgets create --billing-account=000000-AAAAAA-BBBBBB \\\n  --display-name=\"orders-lab cap\" --budget-amount=10USD \\\n  --filter-projects=projects/$PROJECT \\\n  --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0\ngcloud services enable run.googleapis.com storage.googleapis.com --project=$PROJECT\n# when finished\ngcloud projects delete $PROJECT",
      caption: "Create, fund, watch and later delete a lab project (placeholder billing account ID).",
    },
    pitfalls: [
      "Believing a budget stops charges. Alerts-only budgets only notify; delete the project or act on the alert.",
      "Running labs in a long-lived shared project, so cleanup means hunting resources one by one.",
      "Enabling every API up front, which widens what a leaked credential could do.",
    ],
    check: [
      { q: "Your budget hits 100 percent. Does Google stop your VM?", a: "No. An alerts-only budget just sends notifications; the VM keeps running and charging." },
      { q: "Why give each lab its own project?", a: "So one delete command removes every resource and its charges, and labels and budgets map cleanly to one lab." },
      { q: "Can you rename a project ID after a typo?", a: "No. The ID is permanent; you can only change the display name or create a new project." },
    ],
  },

  "gcp-foundations/gcp-cloud-shell-cli": {
    summary:
      "The gcloud CLI acts on whatever account, project and region its active configuration says, so most mistakes come from running a correct command in the wrong context. Named configurations let you switch context on purpose, and a check-then-act habit keeps you safe. Separately, gcloud auth login signs in the CLI itself, while gcloud auth application-default login gives your own code credentials.",
    analogy:
      "Named configurations are like separate keyrings for home and office: you pick up one keyring on purpose instead of trying every key in your pocket.",
    visuals: [
      {
        type: "cycle",
        title: "Create and verify loop",
        steps: [
          { label: "Check context", detail: "gcloud config list" },
          { label: "Create", detail: "One resource, labelled" },
          { label: "Verify", detail: "describe or list shows it" },
          { label: "Delete", detail: "Remove it and list again" },
        ],
      },
      {
        type: "compare",
        title: "Two kinds of local login",
        columns: [
          { title: "gcloud auth login", points: ["Credentials for gcloud commands", "Stored in gcloud's own config", "Used when you run gcloud", "Not read by client libraries"] },
          { title: "gcloud auth application-default login", points: ["Credentials for your code", "Writes application_default_credentials.json", "Read by Google client libraries via ADC", "Can impersonate a service account"] },
        ],
      },
    ],
    keyPoints: [
      "Create one configuration per project or environment with gcloud config configurations create and activate.",
      "Run gcloud config list before any change; it shows account, project and default region.",
      "Use read-only list and describe commands to take inventory before you create or delete.",
      "Cloud Shell is a free browser terminal with gcloud preinstalled and 5 GB of persistent home storage.",
      "CLI login and application credentials are separate; logging in to one does not set up the other.",
    ],
    terms: [
      { term: "gcloud configuration", meaning: "A named set of properties such as account, project and compute/region." },
      { term: "Active configuration", meaning: "The configuration gcloud uses now; override per command with --configuration." },
      { term: "Cloud Shell", meaning: "A temporary VM in the browser with gcloud, editors and a persistent $HOME." },
      { term: "ADC", meaning: "Application Default Credentials: how Google client libraries find credentials automatically." },
      { term: "Property", meaning: "One setting in a configuration, such as core/project or compute/zone." },
    ],
    example: {
      lang: "bash",
      code: "gcloud config configurations create orders-lab\ngcloud config set account ana@example.com\ngcloud config set project orders-lab-4821\ngcloud config set compute/region europe-west2\ngcloud config list            # confirm before acting\ngcloud services list --enabled  # read-only inventory\ngcloud config configurations activate default",
      caption: "Set up and check a named configuration.",
    },
    pitfalls: [
      "Switching projects with gcloud config set project in the default configuration and forgetting to switch back.",
      "Expecting a Python script to work after gcloud auth login; the script needs ADC.",
      "Saving important files outside $HOME in Cloud Shell; the VM is discarded after the session ends.",
    ],
    check: [
      { q: "Which command shows the account and project gcloud will use right now?", a: "gcloud config list (or gcloud config configurations list for all configurations)." },
      { q: "Your Python client says it cannot find default credentials, but gcloud works. Why?", a: "gcloud auth login only signed in the CLI. Run gcloud auth application-default login to create ADC for your code." },
      { q: "How can you run one command in another configuration without switching?", a: "Add --configuration=NAME to that command, or set CLOUDSDK_ACTIVE_CONFIG_NAME for the terminal." },
    ],
  },
};

export default explainers;
