import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-infrastructure-delivery/gcp-terraform-state": {
    plain: [
      "Terraform lets you write down the cloud resources you want in plain files. You run a command, and Terraform creates or changes things until reality matches the files. This is called infrastructure as code. It is repeatable, reviewable and easy to copy.",
      "To do its job, Terraform keeps a record called state. It says which real resources belong to which parts of your code. If the record is lost, Terraform may try to create things that already exist.",
      "On a laptop, state sits in a local file. That is fine for learning, but not for a team. Two people running Terraform at once could damage each other's work. So teams keep state in a Cloud Storage bucket. The bucket backend locks the state during a run and, with versioning on, keeps older copies.",
      "As the code grows, you group related resources into modules, like functions in a program. Your dev and prod folders can call the same module with different inputs, such as a smaller instance count in dev.",
      "Before you apply, read the plan. It lists what will be added, changed or destroyed. The word destroy deserves a slow second look.",
    ],
    deepDive: [
      {
        heading: "The Google provider and authentication",
        body: "The provider block sets the default project and region. For authentication on your laptop, run gcloud auth application-default login so Terraform uses your own credentials. In automation, use a service account through workload identity federation, not a key file. Give the account only the roles it needs. Terraform can enable APIs with google_project_service, which is useful because a new project has most APIs off. Pin the provider version range so a surprise upgrade does not change behaviour.",
        bullets: [
          "Set project and region in the provider block",
          "Use application default credentials locally",
          "Use federation in CI, not keys",
          "Pin provider versions",
        ],
      },
      {
        heading: "Remote state with the gcs backend",
        body: "Create the bucket first, outside the Terraform that uses it, so there is no chicken-and-egg problem. Turn on object versioning and uniform bucket-level access. The gcs backend takes a lock while a run is active, so a second run waits or fails instead of corrupting state. Restrict who can read the bucket, because state can contain sensitive values. If a lock gets stuck after a crash, terraform force-unlock with the lock id releases it, but check first that nobody is running.",
        bullets: [
          "Bucket created separately, versioning on",
          "Lock is automatic with the gcs backend",
          "Limit access to the state bucket",
          "force-unlock only after checking",
        ],
        visual: {
          type: "sequence",
          title: "Two engineers, one state",
          actors: ["Engineer A", "Engineer B", "State bucket"],
          messages: [
            { from: 0, to: 2, label: "apply: take lock" },
            { from: 1, to: 2, label: "apply: lock denied" },
            { from: 0, to: 2, label: "write new state, release lock" },
            { from: 1, to: 2, label: "retry: take lock" },
            { from: 2, to: 1, label: "state is current" },
          ],
        },
      },
      {
        heading: "Modules, environments and reading plans",
        body: "A module takes variables and returns outputs. Put a Cloud Run service, its service account and its IAM in one module, then call it from dev and prod with different values. Keep a separate state prefix for each environment, so dev changes cannot touch prod. Do not use one state for everything. When you read a plan, look at the summary line first, then any resource marked for replacement or destroy. Save it with terraform plan -out=tfplan and apply that exact file after review.",
        bullets: [
          "Variables in, outputs out",
          "One state per environment",
          "Check destroy and replace lines",
          "Apply the saved plan file",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "A safe Terraform change",
        steps: [
          { label: "Edit code", detail: "In a branch" },
          { label: "terraform fmt and validate" },
          { label: "terraform plan -out", detail: "Review in the pull request" },
          { label: "Approve" },
          { label: "terraform apply tfplan" },
          { label: "Check the resource", detail: "Console or gcloud" },
        ],
      },
    ],
    examples: [
      {
        title: "Create a state bucket and a first resource",
        explanation:
          "Prerequisites: Terraform installed, gcloud logged in with application default credentials, a project you can safely test in, and billing on. A bucket costs very little. Steps: create the state bucket with gcloud, run init, plan and apply. Expected evidence: terraform state list shows the resource and the state object appears in the state bucket. Cleanup: terraform destroy, then delete the state bucket.",
        code: {
          lang: "bash",
          code: "gcloud storage buckets create gs://example-tf-state --location=us-central1\ngcloud storage buckets update gs://example-tf-state --versioning\nterraform init\nterraform plan -out=tfplan\nterraform apply tfplan\nterraform state list\ngcloud storage ls gs://example-tf-state/orders/dev/\n# cleanup\nterraform destroy",
        },
      },
      {
        title: "Same module in dev and prod",
        explanation:
          "A module called cloud_run_service takes a name, an image and a minimum instance count. Dev sets min instances to zero to save money. Prod sets it to two for steady latency. Each folder has its own backend prefix. Expected evidence: terraform plan in environments/dev touches only dev resources. A plan in prod shows prod only. The module code itself is written once.",
        code: {
          lang: "hcl",
          code: "# environments/prod/main.tf\nmodule \"orders\" {\n  source        = \"../../modules/cloud_run_service\"\n  name          = \"orders\"\n  image         = var.image\n  min_instances = 2\n}\n\n# environments/dev/main.tf\nmodule \"orders\" {\n  source        = \"../../modules/cloud_run_service\"\n  name          = \"orders-dev\"\n  image         = var.image\n  min_instances = 0\n}",
        },
      },
    ],
    cheatSheet: [
      "terraform init sets up the provider and backend",
      "terraform plan -out=tfplan, then terraform apply tfplan",
      "backend \"gcs\" { bucket, prefix } stores and locks state",
      "Turn on versioning for the state bucket",
      "One state prefix per environment (dev, prod)",
      "Never commit state files or key files to Git",
      "Read destroy and replace lines in the plan twice",
      "gcloud auth application-default login for local credentials",
    ],
    quiz: [
      {
        q: "Why keep state in a Cloud Storage backend for a team?",
        options: ["It makes Terraform faster", "It removes the need for plans", "It is shared, locked and versioned", "It hides resources from IAM"],
        answer: 2,
        why: "Remote state avoids two people overwriting each other and allows recovery.",
      },
      {
        q: "What is a Terraform module?",
        options: ["A reusable group of resources with inputs and outputs", "A type of Cloud Storage bucket", "A kind of IAM role", "A plan file"],
        answer: 0,
        why: "Modules package resources so they can be reused with different inputs.",
      },
      {
        q: "Which is the safest way to separate dev and prod?",
        options: ["One state, two variables", "Same project, different names only", "Edit prod by hand", "Separate state and variable values per environment"],
        answer: 3,
        why: "Separate state prevents a dev run from changing prod.",
      },
      {
        q: "Terraform's plan shows a database marked for replacement. What do you do?",
        options: ["Apply anyway", "Stop and find out why, and check for data loss", "Delete the state", "Run apply twice"],
        answer: 1,
        why: "Replacement can destroy data, so understand the cause before applying.",
      },
      {
        q: "How should CI authenticate to Google Cloud for Terraform?",
        options: ["A service account key in the repo", "A personal password", "Workload identity federation", "No authentication"],
        answer: 2,
        why: "Federation avoids long-lived keys.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a provider block that sets project and region from variables.",
        hint: "Use var.project_id and var.region.",
        solution: "variable \"project_id\" { type = string }\nvariable \"region\" {\n  type    = string\n  default = \"us-central1\"\n}\nprovider \"google\" {\n  project = var.project_id\n  region  = var.region\n}",
      },
      {
        level: "medium",
        task: "Write a backend block for dev state using the bucket example-tf-state.",
        hint: "Use a prefix that includes the environment.",
        solution: "terraform {\n  backend \"gcs\" {\n    bucket = \"example-tf-state\"\n    prefix = \"orders/dev\"\n  }\n}\n# Run: terraform init\n# Prod uses prefix \"orders/prod\".",
      },
      {
        level: "hard",
        task: "Describe a review process so that nothing reaches prod without a reviewed plan.",
        hint: "Use pull requests and a saved plan file.",
        solution: "1. Engineer opens a pull request.\n2. CI runs fmt, validate and plan -out for dev and prod.\n3. The plan is posted to the pull request.\n4. A second person reviews destroy/replace lines.\n5. After merge, CI applies the saved plan to dev.\n6. Prod apply needs a manual approval step.\n7. CI uses workload identity federation, no keys.",
      },
    ],
    faq: [
      { q: "Can I lose my state?", a: "Yes if it is only on your laptop. With a versioned Cloud Storage bucket you can restore an earlier copy." },
      { q: "Should state be in Git?", a: "No. It can contain secrets and Git cannot lock it." },
      { q: "Terraform or gcloud?", a: "gcloud is good for quick actions. Terraform is better when you need repeatable, reviewed infrastructure." },
      { q: "What if Terraform says the state is locked?", a: "Someone may be running it. Wait, or check the lock id, confirm nothing is running, and use terraform force-unlock." },
    ],
  },
  "gcp-infrastructure-delivery/gcp-cloud-build-deploy": {
    plain: [
      "Delivery means getting code from Git to running software. Cloud Build does the first part. You give it a list of steps in a file, and it runs them in containers. A common set is: build a Docker image, test it, and push it.",
      "The image goes to Artifact Registry, Google Cloud's store for container images. Each image has an address with a project, a repository, a name and a tag. Tag by the Git commit so you always know what is inside.",
      "Cloud Deploy takes over after that. You describe a pipeline with targets, such as dev, staging and prod. A release is one version of the app. You promote the release from target to target. The image stays the same, which is the point.",
      "Many teams already use GitHub Actions. That can deploy to Google Cloud too. The safe way is workload identity federation: GitHub proves who it is with a short-lived token, and Google Cloud lets it act as a service account. No key file is stored.",
      "Plan for failure. Keep old images and releases, and practise a rollback before you need one.",
    ],
    deepDive: [
      {
        heading: "Writing a cloudbuild.yaml",
        body: "A build has steps. Each step has a name, which is the builder image to run, and args. Built-in values like PROJECT_ID and SHORT_SHA are filled in for you. The images field lists images to push when all steps pass. You can run a build by hand with gcloud builds submit, or on a trigger tied to a Git branch. Builds run as a service account. Give that account only what it needs: push to Artifact Registry, and deploy only if you use it for that.",
        bullets: [
          "steps run in order, each in a container",
          "$PROJECT_ID and $SHORT_SHA are built in",
          "images lists what to push",
          "Use a dedicated build service account",
        ],
      },
      {
        heading: "Promotion with Cloud Deploy",
        body: "Cloud Deploy uses a delivery pipeline file and target files. Targets can be Cloud Run services, GKE clusters and others. Creating a release renders the manifests and rolls out to the first target. You then promote to the next. A target can require approval, which is a good guard on prod. Cloud Deploy uses Skaffold under the hood to render and deploy. If a rollout fails, you can roll the target back to its previous release.",
        bullets: [
          "Pipeline = ordered targets",
          "Release = one version, promoted unchanged",
          "Approval can gate prod",
          "Rollback returns a target to the previous release",
        ],
        visual: {
          type: "flow",
          title: "Cloud Deploy promotion path",
          steps: [
            { label: "Release created" },
            { label: "Dev target", detail: "Automatic" },
            { label: "Staging target", detail: "Promote" },
            { label: "Approval" },
            { label: "Prod target" },
          ],
        },
      },
      {
        heading: "GitHub Actions with federation",
        body: "Set up a workload identity pool and provider that trusts your GitHub repository. Allow a service account to be used by identities from that repo. In the workflow, give the job id-token write permission and call google-github-actions/auth with the provider name and service account email. Then use gcloud or a deploy action. Restrict the trust to one repository and ideally one branch. Compared with Cloud Build and Cloud Deploy, this keeps everything in GitHub, while Cloud Deploy adds release tracking and approvals on the Google side.",
        bullets: [
          "Pool and provider trust one repo",
          "Job needs id-token: write",
          "No JSON key stored",
          "Limit to a branch where possible",
        ],
        visual: {
          type: "compare",
          title: "Two ways to deliver",
          columns: [
            { title: "Cloud Build and Cloud Deploy", points: ["Runs inside Google Cloud", "Release history and promotion", "Built-in approvals", "Rollback command"] },
            { title: "GitHub Actions with federation", points: ["Pipeline lives in GitHub", "Keyless auth", "Familiar to many teams", "Rollback is a redeploy you script"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Where the pieces live",
        root: "Project example-prod",
        children: [
          { label: "Artifact Registry", children: ["Repository apps", "Image orders:3f2a9c1"] },
          { label: "Cloud Build", children: ["Trigger on main", "Build service account"] },
          { label: "Cloud Deploy", children: ["Pipeline orders", "Targets dev, staging, prod"] },
          { label: "Cloud Run", children: ["Service orders-dev", "Service orders"] },
        ],
      },
    ],
    examples: [
      {
        title: "Build and push an image with Cloud Build",
        explanation:
          "Prerequisites: Cloud Build and Artifact Registry APIs enabled, a Dockerfile in the current folder, and a Docker repository named apps. Cloud Build has a free daily allowance of build minutes; check current limits. Steps: create the repo, run the build. Expected evidence: gcloud artifacts docker images list shows the image with your tag. Cleanup: delete the image or the repository.",
        code: {
          lang: "bash",
          code: "gcloud artifacts repositories create apps \\\n  --repository-format=docker --location=us\ngcloud builds submit --config=cloudbuild.yaml \\\n  --substitutions=SHORT_SHA=manual1\ngcloud artifacts docker images list us-docker.pkg.dev/PROJECT_ID/apps\n# cleanup\ngcloud artifacts repositories delete apps --location=us",
        },
      },
      {
        title: "Promote and roll back a release",
        explanation:
          "Assume a pipeline named orders with targets dev and prod already exists. Create a release from the image, promote it, and if prod misbehaves, roll back. Expected evidence: gcloud deploy releases list shows the release, and the rollback restores the previous one on prod. Cleanup: delete the pipeline and targets with gcloud deploy delete. Names below are placeholders.",
        code: {
          lang: "bash",
          code: "gcloud deploy releases create rel-001 \\\n  --delivery-pipeline=orders --region=us-central1 \\\n  --images=orders=us-docker.pkg.dev/PROJECT_ID/apps/orders:3f2a9c1\ngcloud deploy releases promote --release=rel-001 \\\n  --delivery-pipeline=orders --region=us-central1\ngcloud deploy targets rollback prod \\\n  --delivery-pipeline=orders --region=us-central1",
        },
      },
    ],
    cheatSheet: [
      "cloudbuild.yaml: steps run in containers; images pushes results",
      "SHORT_SHA tags an image with the Git commit",
      "Image address: REGION-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG",
      "Cloud Deploy: pipeline, targets, release, promote, rollback",
      "Promote the same image; do not rebuild per environment",
      "GitHub to Google Cloud: use workload identity federation",
      "Never store service account JSON keys in Git or CI secrets",
      "Keep old images so you can roll back",
    ],
    quiz: [
      {
        q: "What does Cloud Build do in a pipeline?",
        options: ["Stores images", "Splits traffic", "Hosts the database", "Runs build steps such as docker build and push"],
        answer: 3,
        why: "Cloud Build executes your steps in containers.",
      },
      {
        q: "In Cloud Deploy, what is a release?",
        options: ["One immutable version promoted through targets", "A Cloud Run service", "A firewall rule", "A billing report"],
        answer: 0,
        why: "A release is a specific version of the app that moves from target to target.",
      },
      {
        q: "Why avoid the latest tag in production?",
        options: ["It is not allowed", "You cannot tell what it contains or roll back to it", "It costs more", "It is too short"],
        answer: 1,
        why: "Moving tags hide which build is running.",
      },
      {
        q: "Which lets GitHub Actions deploy without a stored key?",
        options: ["Basic auth", "A shared password", "Public buckets", "Workload identity federation"],
        answer: 3,
        why: "Federation exchanges a short-lived GitHub token for access.",
      },
      {
        q: "What is the best rollback preparation?",
        options: ["Delete old releases", "Use only latest", "Keep immutable images and recent releases", "Avoid testing"],
        answer: 2,
        why: "A rollback needs a known good version to return to.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the address of an image named orders with tag 3f2a9c1 in repo apps, US multi-region, project example-prod.",
        hint: "Pattern: LOCATION-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG",
        solution: "us-docker.pkg.dev/example-prod/apps/orders:3f2a9c1",
      },
      {
        level: "medium",
        task: "Write a cloudbuild.yaml that builds and pushes an image tagged with the short commit id.",
        hint: "Use the docker builder and the images field.",
        solution: "steps:\n  - name: gcr.io/cloud-builders/docker\n    args: [\"build\", \"-t\", \"us-docker.pkg.dev/$PROJECT_ID/apps/orders:$SHORT_SHA\", \".\"]\nimages:\n  - us-docker.pkg.dev/$PROJECT_ID/apps/orders:$SHORT_SHA",
      },
      {
        level: "hard",
        task: "Compare the two delivery options for a small team and recommend one, with the rollback path.",
        hint: "Think about where release history, approvals and keys live.",
        solution: "Option A: GitHub Actions with federation. Simple if code is in GitHub; no keys; rollback by rerunning the deploy of an older image.\nOption B: Cloud Build + Cloud Deploy. More setup; gives release history and approvals; rollback with deploy targets rollback.\nRecommendation: start with A for one service; move to B when you need approvals across several targets.",
      },
    ],
    faq: [
      { q: "Do I need Cloud Deploy?", a: "No. It helps when you promote one release through several environments with approvals. For a single service, a simple pipeline may be enough." },
      { q: "Is Container Registry still used?", a: "Use Artifact Registry for new work. It is the current image store on Google Cloud." },
      { q: "Why does a tag need to be unique?", a: "A unique tag such as the commit id tells you exactly what runs and lets you go back to it." },
    ],
  },
  "gcp-infrastructure-delivery/gcp-progressive-rollout": {
    plain: [
      "Releasing to everyone at once is risky. If the new version has a bug, every user sees it. A progressive rollout shows the new version to a few users first, and widens only if things look healthy.",
      "Cloud Run makes this easy. Each deploy creates a revision, a snapshot of your code and settings. You can deploy a revision that gets no traffic at all, and give it a tag. The tag gives it its own URL, so you can test it while users stay on the old version.",
      "When the smoke test passes, you send a small share of traffic, such as 10 percent. Then watch two numbers: the error rate and the latency. If both stay normal, move to 50 percent and then to 100.",
      "If something goes wrong, send traffic back to the old revision. This takes seconds because that revision is still there. That is why you keep it.",
      "Databases are the tricky part. During the rollout, both the old and new code run at once, so the database must work with both. Change it in small steps: add, move, then remove.",
    ],
    deepDive: [
      {
        heading: "Deploy with no traffic and test by tag",
        body: "By default, a new deploy takes all traffic. Add --no-traffic to prevent that, and --tag to name the revision. Cloud Run then serves it at a URL of the form https://TAG---SERVICE-HASH-REGION.a.run.app. Call a health endpoint and a few key paths. The tag URL goes through the same service, so it uses the same service account and settings. Remove tags you no longer need.",
        bullets: [
          "--no-traffic keeps users on the old revision",
          "--tag creates a test URL",
          "Smoke test health and one or two key paths",
          "Remove unused tags",
        ],
      },
      {
        heading: "Split traffic and watch the right signals",
        body: "Use gcloud run services update-traffic with --to-tags or --to-revisions and percentages that add up to 100. After each step, wait long enough to see real requests, then check Cloud Monitoring for the new revision: request count, 5xx rate and latency percentiles such as p95. Decide the limits before you start, such as no more than 1 percent errors. Small traffic shares give few samples, so low-traffic services need longer waits.",
        bullets: [
          "Percentages must total 100",
          "Compare new revision with old",
          "Use p95 or p99 latency, not only the average",
          "Agree rollback limits in advance",
        ],
        visual: {
          type: "sequence",
          title: "A rollout and a rollback",
          actors: ["Engineer", "Cloud Run", "Monitoring"],
          messages: [
            { from: 0, to: 1, label: "Send 10 percent to new revision" },
            { from: 2, to: 0, label: "Errors normal, latency normal" },
            { from: 0, to: 1, label: "Send 50 percent" },
            { from: 2, to: 0, label: "Error rate rising" },
            { from: 0, to: 1, label: "Send 100 percent to old revision" },
            { from: 2, to: 0, label: "Back to normal" },
          ],
        },
      },
      {
        heading: "Expand, migrate, contract",
        body: "Say you want to rename a column from name to full_name. Step one, expand: add full_name, keep name, and have the app write to both. Step two, release code that reads full_name, falling back to name. Step three, migrate: backfill old rows in small batches. Step four, contract: in a later release, stop writing name and drop it. At every step the previous code still works, so a rollback is safe. Avoid long locks and big single transactions on busy tables.",
        bullets: [
          "Add before you remove",
          "Write to both during the change",
          "Backfill in small batches",
          "Drop old columns in a later release",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Safety nets in a release",
        layers: [
          { label: "Tagged smoke test", detail: "Finds obvious breaks before users do" },
          { label: "Small traffic share", detail: "Limits who is affected" },
          { label: "Release metrics", detail: "Shows errors and latency by revision" },
          { label: "Old revision kept", detail: "Instant way back" },
          { label: "Backward compatible schema", detail: "Makes the way back safe" },
        ],
      },
    ],
    examples: [
      {
        title: "Canary a revision on Cloud Run",
        explanation:
          "Prerequisites: a deployed Cloud Run service named orders and a new image. Steps: deploy with no traffic and a tag, call the tag URL, send 10 percent, check metrics, then 100 percent. Expected evidence: gcloud run services describe shows the traffic split, and the tag URL returns healthy. Cleanup: remove the tag with --remove-tags. Cloud Run charges only for use, so a short test is cheap.",
        code: {
          lang: "bash",
          code: "gcloud run deploy orders --image=IMAGE_URL --region=us-central1 \\\n  --no-traffic --tag=canary\ncurl -s https://canary---orders-HASH-uc.a.run.app/healthz\ngcloud run services update-traffic orders --region=us-central1 \\\n  --to-tags=canary=10\ngcloud run services describe orders --region=us-central1 \\\n  --format=\"value(status.traffic)\"\n# cleanup\ngcloud run services update-traffic orders --region=us-central1 \\\n  --remove-tags=canary",
        },
      },
      {
        title: "Roll back after a bad release",
        explanation:
          "At 50 percent the 5xx rate for the new revision jumps from under 1 percent to 8 percent. You pass your agreed limit, so you roll back at once. List revisions, pick the previous good one, and send it 100 percent. Expected evidence: error rate falls back and describe shows the old revision with 100 percent. Afterwards, find the cause in logs before trying again.",
        code: {
          lang: "bash",
          code: "gcloud run revisions list --service=orders --region=us-central1\ngcloud run services update-traffic orders --region=us-central1 \\\n  --to-revisions=orders-00041-abc=100\ngcloud run services describe orders --region=us-central1 \\\n  --format=\"value(status.traffic)\"",
        },
      },
    ],
    cheatSheet: [
      "--no-traffic deploys a revision that serves nobody",
      "--tag=NAME gives a revision a test URL",
      "update-traffic --to-tags or --to-revisions splits traffic",
      "Percentages must add up to 100",
      "Watch 5xx rate and p95 latency per revision",
      "Keep the previous revision until the release is proven",
      "Schema: expand, migrate, contract",
      "Never drop a column in the release that stops using it",
    ],
    quiz: [
      {
        q: "What does --no-traffic do on gcloud run deploy?",
        options: ["Stops the service", "Deletes old revisions", "Creates a revision that receives no requests", "Turns off billing"],
        answer: 2,
        why: "The new revision is ready but users keep using the old one.",
      },
      {
        q: "What is a revision tag for?",
        options: ["Giving a revision its own test URL", "Billing labels", "Encrypting traffic", "Choosing a region"],
        answer: 0,
        why: "The tag URL lets you test before sending live traffic.",
      },
      {
        q: "Your new revision at 10 percent shows a 6 percent error rate (limit 1 percent). What now?",
        options: ["Go to 100 percent", "Wait a week", "Delete the service", "Roll back to the old revision"],
        answer: 3,
        why: "You passed the agreed limit, so return traffic to the good revision.",
      },
      {
        q: "What is the first step to safely rename a database column?",
        options: ["Drop the old column", "Add the new column and keep the old", "Lock the table", "Restart the service"],
        answer: 1,
        why: "Expand first, so old and new code both work.",
      },
      {
        q: "Why use p95 latency as well as the average?",
        options: ["It is always lower", "It is required by Cloud Run", "The average can hide slow requests for some users", "It is easier to compute"],
        answer: 2,
        why: "Percentiles show how the slower requests behave.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the command to deploy a revision with no traffic and tag it canary.",
        hint: "Two flags: --no-traffic and --tag.",
        solution: "gcloud run deploy orders --image=IMAGE_URL \\\n  --region=us-central1 --no-traffic --tag=canary",
      },
      {
        level: "medium",
        task: "Write commands to send 20 percent to the canary tag and keep 80 percent on a named stable revision.",
        hint: "List revisions and tags together in one --to-revisions style split.",
        solution: "gcloud run services update-traffic orders --region=us-central1 \\\n  --to-tags=canary=20\n# Tag traffic is added to the split; adjust the stable revision to match.\n# Check the result:\ngcloud run services describe orders --region=us-central1 \\\n  --format=\"value(status.traffic)\"",
      },
      {
        level: "hard",
        task: "Plan the release steps and schema steps to rename orders.name to orders.full_name with a safe rollback at every step.",
        hint: "Use expand, migrate, contract across several releases.",
        solution: "Release 1 (expand): add full_name nullable; app writes both.\nRelease 2: app reads full_name, falls back to name.\nBackfill: copy name to full_name in batches of 1000.\nVerify: count rows where full_name is null equals zero.\nRelease 3 (contract): stop writing name.\nLater: drop name once no revision uses it.\nRollback at each step: previous revision still works.",
      },
    ],
    faq: [
      { q: "Can Cloud Run split traffic by user?", a: "Cloud Run splits requests by percentage, not by user. For user-based rollouts you need logic in your app, such as a feature flag." },
      { q: "How long should I wait at each step?", a: "Long enough to see enough requests to trust the numbers. Busy services need minutes; quiet ones need longer." },
      { q: "Is a tag URL public?", a: "It follows the service's access settings, so a private service needs authentication for the tag URL too." },
    ],
  },
};

export default extra;
