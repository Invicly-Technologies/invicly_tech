import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-compute/gcp-compute-engine": {
    plain: [
      "Compute Engine lets you rent a virtual machine (VM) from Google. You pick how much CPU and memory it has, which operating system image it starts from, and which zone it lives in. It behaves like a normal Linux or Windows computer.",
      "A VM needs an identity to call other Google Cloud services. That identity is a service account. Give each VM its own account with only the permissions it needs. The default account is easy to use but often has too much access.",
      "You do not need a public IP to log in. Identity-Aware Proxy (IAP) can carry an SSH connection through Google's front door after checking who you are. You then open no SSH port to the whole internet.",
      "When one VM is not enough, use a managed instance group. It builds many identical VMs from a template, replaces the ones that fail a health check, and adds or removes machines when load changes.",
    ],
    deepDive: [
      {
        heading: "Choosing machine type and image",
        body: "Machine families group hardware by purpose. General purpose families (such as E2, N2 and newer N4) suit most web and app work. Compute-optimised families suit CPU-heavy jobs. Memory-optimised families suit big in-memory databases. Start with a small general purpose type, measure, then resize. For images, prefer an image family such as debian-12 in the debian-cloud project, because the family always points to the latest patched image in that line. Check which families are current before you pick one. Custom images or Shielded VM options add control for locked-down setups.",
        bullets: [
          "Resize needs a stop in most cases.",
          "Spot VMs are cheaper but can be stopped by Google.",
          "Pick the zone near your users and data.",
        ],
      },
      {
        heading: "Minimal service accounts",
        body: "Create a user-managed service account per workload, for example app-vm-sa. Grant it specific roles, such as Storage Object Viewer on one bucket. Attach it when you create the VM. Code on the VM then gets short-lived tokens from the metadata server, with no key files. The scope flag --scopes=cloud-platform is common, because IAM roles then decide what is allowed. Avoid giving Editor to the default Compute Engine service account. Your organization may also enforce policies that stop the default account from receiving broad roles.",
        bullets: [
          "One service account per workload.",
          "Grant roles on the smallest resource possible.",
          "Never download keys for a VM; use the metadata server.",
        ],
      },
      {
        heading: "Admin access through IAP",
        body: "With IAP TCP forwarding, gcloud opens a tunnel to the VM through Google. Three things are needed. First, a firewall rule allowing ingress on port 22 from 35.235.240.0/20. Second, the user has roles/iap.tunnelResourceAccessor plus permission to log in to the VM, such as OS Login roles. Third, the command uses the --tunnel-through-iap flag. The VM can have no external IP. This gives you identity checks and audit logs, which plain public SSH does not.",
        visual: {
          type: "sequence",
          title: "SSH through IAP",
          actors: ["Your laptop", "IAP", "VM (no public IP)"],
          messages: [
            { from: 0, to: 1, label: "Authenticate and request tunnel" },
            { from: 1, to: 0, label: "Check IAM permission, then allow" },
            { from: 1, to: 2, label: "Connect from 35.235.240.0/20 to port 22" },
            { from: 2, to: 0, label: "SSH session through the tunnel" },
          ],
        },
      },
      {
        heading: "Health checks and autoscaling in a MIG",
        body: "A managed instance group uses an instance template, which cannot be edited. To change settings you create a new template and roll it out. Autohealing uses a health check on a port and path. Set the initial delay longer than the app's start time, so new VMs get time to boot. The autoscaler follows a target such as 60 percent CPU, between a minimum and maximum VM count. The cool-down period tells it how long a new VM needs before its metrics count. Regional MIGs spread VMs across zones for resilience.",
        visual: {
          type: "cycle",
          title: "The autoscaling loop",
          steps: [
            { label: "Measure", detail: "Average CPU of the group" },
            { label: "Compare to target", detail: "For example 60 percent" },
            { label: "Add or remove VMs", detail: "Within min and max" },
            { label: "Wait for cool-down", detail: "New VM warms up" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Instance template contents",
        root: "Instance template (immutable)",
        children: [
          { label: "Machine", children: ["Machine type", "Boot image or family", "Disks"] },
          { label: "Identity", children: ["Service account", "Scopes"] },
          { label: "Network", children: ["Subnet", "Tags", "No external IP"] },
          { label: "Startup", children: ["Startup script", "Metadata"] },
        ],
      },
    ],
    examples: [
      {
        title: "Create a template and a group with autohealing",
        explanation:
          "You have a web app on port 8080 with a health endpoint at /healthz. Build a template, create a two-VM group, add a health check, and then set autohealing with a 300 second initial delay. Cost: small VMs bill per second while running. Cleanup: delete the group, the template and the health check.",
        code: {
          lang: "bash",
          code:
            "gcloud compute instance-templates create web-tpl --machine-type=e2-small \\\n" +
            "  --image-family=debian-12 --image-project=debian-cloud \\\n" +
            "  --network=lab-vpc --subnet=lab-us --no-address --tags=web\n" +
            "gcloud compute health-checks create http web-hc --port=8080 --request-path=/healthz\n" +
            "gcloud compute instance-groups managed create web-mig --zone=us-central1-a \\\n" +
            "  --template=web-tpl --size=2\n" +
            "gcloud compute instance-groups managed update web-mig --zone=us-central1-a \\\n" +
            "  --health-check=web-hc --initial-delay=300",
        },
      },
      {
        title: "Turn on autoscaling",
        explanation:
          "Keep between two and five VMs and aim for 60 percent average CPU. Test by running a CPU load on one VM and watching the group size. Evidence is more VMs listed after a few minutes. Rollback: set min and max equal to the size you want, or delete the autoscaler.",
        code: {
          lang: "bash",
          code:
            "gcloud compute instance-groups managed set-autoscaling web-mig \\\n" +
            "  --zone=us-central1-a --min-num-replicas=2 --max-num-replicas=5 \\\n" +
            "  --target-cpu-utilization=0.6 --cool-down-period=90\n" +
            "gcloud compute instance-groups managed list-instances web-mig \\\n" +
            "  --zone=us-central1-a",
        },
      },
    ],
    cheatSheet: [
      "Create a VM: gcloud compute instances create NAME --zone ZONE --machine-type TYPE.",
      "Use --no-address for a VM with no external IP.",
      "SSH through IAP: gcloud compute ssh VM --zone ZONE --tunnel-through-iap.",
      "IAP source range for the firewall rule: 35.235.240.0/20, port 22.",
      "IAP role: roles/iap.tunnelResourceAccessor.",
      "Instance templates are immutable; change by creating a new one.",
      "Autohealing initial delay must exceed the app start time.",
      "Autoscaler needs min, max and a utilization target.",
    ],
    quiz: [
      {
        q: "Why should a VM use its own service account?",
        options: ["It limits the VM's API access to the roles you grant", "It makes the VM faster", "It gives the VM a public IP", "It removes the need for a firewall"],
        answer: 0,
        why: "A dedicated account lets you grant only the roles that workload needs.",
      },
      {
        q: "Which source range must a firewall rule allow for IAP SSH?",
        options: ["0.0.0.0/0", "35.235.240.0/20", "10.0.0.0/8", "130.211.0.0/22"],
        answer: 1,
        why: "IAP TCP forwarding connects from 35.235.240.0/20.",
      },
      {
        q: "What does a managed instance group do when a VM fails its autohealing check?",
        options: ["Ignores it", "Emails you only", "Recreates it from the template", "Resizes the group to zero"],
        answer: 2,
        why: "Autohealing replaces unhealthy VMs with new ones from the template.",
      },
      {
        q: "How do you change the machine type of VMs in a MIG?",
        options: ["Edit the template in place", "SSH into each VM", "Change the zone", "Create a new template and roll it out"],
        answer: 3,
        why: "Instance templates are immutable, so you make a new one and update the group.",
      },
      {
        q: "New VMs keep being recreated before the app is ready. What is the likely fix?",
        options: ["Increase the initial delay of autohealing", "Remove the firewall", "Disable IAP", "Lower the maximum size"],
        answer: 0,
        why: "A longer initial delay gives the app time to start before health checks count.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the command to SSH to a VM called app-vm in us-central1-a with no public IP.",
        hint: "Use the IAP flag.",
        solution: "gcloud compute ssh app-vm --zone=us-central1-a --tunnel-through-iap",
      },
      {
        level: "medium",
        task: "Create a service account and attach it to a new VM, then check which account the VM uses.",
        hint: "Use --service-account on create and describe afterwards.",
        solution:
          "gcloud iam service-accounts create app-vm-sa\ngcloud compute instances create app-vm --zone=us-central1-a \\\n  --service-account=app-vm-sa@<project-id>.iam.gserviceaccount.com\ngcloud compute instances describe app-vm --zone=us-central1-a \\\n  --format=\"value(serviceAccounts[0].email)\"",
      },
      {
        level: "hard",
        task: "Plan a MIG for a web app that needs two VMs at minimum and survives a zone outage. List the choices.",
        hint: "Regional group, health check, autoscaler.",
        solution:
          "Regional MIG across three zones.\nMinimum 3 VMs so one per zone, max 6.\nHealth check on /healthz with a 300 second initial delay.\nAutoscaler: target CPU 0.6, cool-down 90 seconds.\nVMs with no external IP behind a load balancer.\nVerify: stop one zone's VM and watch it be recreated.",
      },
    ],
    faq: [
      {
        q: "Do I need a public IP to log in to a VM?",
        a: "No. Use IAP TCP forwarding or OS Login through a private path, and keep the VM without an external IP.",
      },
      {
        q: "Is the default Compute Engine service account safe to use?",
        a: "It is risky because it often has broad access. Create a dedicated account with minimal roles instead.",
      },
      {
        q: "What is the difference between a zonal and a regional MIG?",
        a: "A zonal MIG lives in one zone. A regional MIG spreads VMs across zones in a region, so one zone failing does not stop the service.",
      },
    ],
  },
  "gcp-compute/gcp-cloud-run-service-and-job": {
    plain: [
      "Cloud Run runs your container for you. You hand Google a container image, and it gives you a web address. You do not create servers or patch an operating system.",
      "When requests come in, Cloud Run starts as many copies as it needs. When nobody calls, it can shrink to zero copies, so you pay nothing for idle time. The trade-off is a short wait, called a cold start, for the first request after a quiet period.",
      "Not all work is a web request. A Cloud Run job runs a container once and stops when the work is done. Good examples are a nightly report or a data clean-up. A job has no web address.",
      "Eventarc connects events to services. For example, when a file lands in a Cloud Storage bucket, Eventarc can call your service. Every piece uses a service account, so you decide exactly who may call whom.",
    ],
    deepDive: [
      {
        heading: "An authenticated service",
        body: "Deploy with --no-allow-unauthenticated so that Google checks every call. Callers need the Cloud Run Invoker role (roles/run.invoker) on the service and must send an identity token in the Authorization header. A person can get one with gcloud auth print-identity-token. Another service gets one from its own service account. Without the token, the caller sees a 403 Forbidden or 401 error, not your app's response. This keeps internal APIs off the open internet without extra gateways.",
        bullets: [
          "Grant run.invoker to the smallest set of callers.",
          "Never use allow-unauthenticated for internal tools.",
          "Test with curl and an identity token.",
        ],
      },
      {
        heading: "Runtime identity",
        body: "The runtime service account is the identity your code uses when it calls Google APIs, such as reading a secret or writing to a bucket. Set it with --service-account. If you skip it, Cloud Run uses the default Compute Engine service account, which can be too powerful. Create one per service. Do not confuse it with the invoker: invokers call your service; the runtime account is what your service uses to call others.",
        visual: {
          type: "compare",
          title: "Two identities, two directions",
          columns: [
            { title: "Invoker (inbound)", points: ["Who may call the service", "Role: roles/run.invoker", "Sends an identity token", "Set on the service's IAM"] },
            { title: "Runtime account (outbound)", points: ["Who the service acts as", "Set with --service-account", "Roles grant API access", "Used with the metadata server"] },
          ],
        },
      },
      {
        heading: "Concurrency, timeouts and minimum instances",
        body: "Concurrency is how many requests an instance handles at once; the default is 80 and the maximum is 1000. Lower it for code that is not thread-safe or uses a lot of memory per request. The request timeout default is 300 seconds and can be raised to 3600. Minimum instances keep copies warm, which avoids cold starts for latency-sensitive apps but costs money while idle. Maximum instances cap cost and protect downstream databases. Check the current defaults and limits on the Cloud Run docs before relying on them.",
        bullets: [
          "Higher concurrency means fewer instances and lower cost.",
          "Min instances above 0 removes most cold starts.",
          "Max instances protects a small database.",
        ],
      },
      {
        heading: "Jobs and Eventarc triggers",
        body: "A job has tasks. Each task is one container run, and tasks can run in parallel. You set the number of tasks, the retry count and a per-task timeout. Run it with gcloud run jobs execute, from Cloud Scheduler, or from a workflow. For events, an Eventarc trigger has a filter (the event type and its details), a destination (your service) and a service account that is allowed to invoke it. The trigger service account needs run.invoker on the destination service, and some event sources need extra roles that the docs list.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Revision lifecycle for a service",
        steps: [
          { label: "Deploy new image", detail: "Creates a new revision" },
          { label: "Send small traffic share", detail: "For example 10 percent" },
          { label: "Watch errors and latency", detail: "Compare revisions" },
          { label: "Promote or roll back", detail: "Move traffic to 100 or back" },
        ],
      },
    ],
    examples: [
      {
        title: "Deploy a private service and call it",
        explanation:
          "Use Google's sample hello image so you need no build. Deploy privately, then call it with and without a token. The call without a token returns 403, and with a token returns the page. Cost is near zero when idle. Cleanup: gcloud run services delete hello.",
        code: {
          lang: "bash",
          code:
            "gcloud run deploy hello --image=us-docker.pkg.dev/cloudrun/container/hello \\\n" +
            "  --region=us-central1 --no-allow-unauthenticated\n" +
            "URL=$(gcloud run services describe hello --region=us-central1 --format='value(status.url)')\n" +
            "curl -s -o /dev/null -w '%{http_code}\\n' \"$URL\"\n" +
            "curl -s -o /dev/null -w '%{http_code}\\n' \\\n" +
            "  -H \"Authorization: Bearer $(gcloud auth print-identity-token)\" \"$URL\"",
        },
      },
      {
        title: "Trigger a service from a bucket upload",
        explanation:
          "Create an Eventarc trigger that calls the service when a file is finalized in a bucket. Use a trigger service account with run.invoker on the service and the eventarc.eventReceiver role. Evidence is a log entry for each uploaded file. Rollback: delete the trigger. Check the docs for the exact filter and extra roles for your event source.",
        code: {
          lang: "bash",
          code:
            "gcloud eventarc triggers create upload-trigger --location=us-central1 \\\n" +
            "  --destination-run-service=hello --destination-run-region=us-central1 \\\n" +
            "  --event-filters=\"type=google.cloud.storage.object.v1.finalized\" \\\n" +
            "  --event-filters=\"bucket=<bucket-name>\" \\\n" +
            "  --service-account=trigger-sa@<project-id>.iam.gserviceaccount.com",
        },
      },
    ],
    cheatSheet: [
      "Private deploy: gcloud run deploy NAME --image IMG --no-allow-unauthenticated.",
      "Caller role: roles/run.invoker; header: Authorization Bearer plus an identity token.",
      "Identity token: gcloud auth print-identity-token.",
      "Runtime identity: --service-account; separate from the invoker.",
      "Concurrency default 80, request timeout default 300 seconds.",
      "Jobs: gcloud run jobs create, then gcloud run jobs execute --wait.",
      "Each deploy makes an immutable revision; split traffic with --to-revisions.",
      "Min instances above 0 cost money while idle.",
    ],
    quiz: [
      {
        q: "A private service returns 403 to your curl. What is missing?",
        options: ["A bigger timeout", "An identity token and the invoker role", "A new revision", "A job"],
        answer: 1,
        why: "Private services need run.invoker and a Google-signed identity token.",
      },
      {
        q: "Which Cloud Run resource fits a nightly batch task with no web address?",
        options: ["Service", "Revision", "Job", "Trigger"],
        answer: 2,
        why: "Jobs run containers to completion without listening for requests.",
      },
      {
        q: "What does raising minimum instances above zero do?",
        options: ["Raises the request limit", "Makes the service public", "Disables revisions", "Reduces cold starts but costs while idle"],
        answer: 3,
        why: "Warm instances answer quickly but are billed even without traffic.",
      },
      {
        q: "Which identity does your code use to call Cloud Storage from a service?",
        options: ["The runtime service account", "The invoker", "The browser user", "The trigger"],
        answer: 0,
        why: "Outbound API calls use the runtime service account.",
      },
      {
        q: "What does an Eventarc trigger need in order to call a private service?",
        options: ["A public URL", "A service account with run.invoker on that service", "A job", "A VPN"],
        answer: 1,
        why: "The trigger acts as its service account, which must be allowed to invoke the destination.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the command to deploy the hello sample image as a private service in us-central1.",
        hint: "Use --no-allow-unauthenticated.",
        solution:
          "gcloud run deploy hello --image=us-docker.pkg.dev/cloudrun/container/hello \\\n  --region=us-central1 --no-allow-unauthenticated",
      },
      {
        level: "medium",
        task: "Let one service account call the private service, then say how that caller proves who it is.",
        hint: "Add an IAM binding for roles/run.invoker.",
        solution:
          "gcloud run services add-iam-policy-binding hello --region=us-central1 \\\n  --member=\"serviceAccount:caller-sa@<project-id>.iam.gserviceaccount.com\" \\\n  --role=\"roles/run.invoker\"\nThe caller sends an identity token for that account in the Authorization header.",
      },
      {
        level: "hard",
        task: "Design a safe rollout of a new revision and describe how you would roll it back.",
        hint: "Use a traffic split.",
        solution:
          "Deploy with --no-traffic and a tag: gcloud run deploy hello --image=NEW --no-traffic --tag=canary\nSend 10 percent: gcloud run services update-traffic hello --to-tags=canary=10\nWatch error rate and latency in logs and metrics.\nPromote: --to-latest. Roll back: --to-revisions=OLD_REVISION=100.",
      },
    ],
    faq: [
      {
        q: "Is Cloud Run only for web apps?",
        a: "No. Services handle requests, but jobs run batch work and functions handle small event code on the same platform.",
      },
      {
        q: "What is a cold start?",
        a: "It is the extra delay when Cloud Run must start a new instance. Minimum instances reduce it.",
      },
      {
        q: "Cloud Run service or Cloud Run job for a scheduled task?",
        a: "Use a job when the work runs to completion, and trigger it on a schedule. Use a service when something must call it over HTTP.",
      },
    ],
  },
  "gcp-compute/gcp-gke-and-artifact-registry": {
    plain: [
      "A container image is a packaged app. Before Google Cloud can run it, the image must live somewhere both your build tools and the runtime can reach. Artifact Registry is that storage. It is private by default, and IAM decides who can pull or push.",
      "Once the image is stored, you pick where to run it. Cloud Run is the simplest: you give it an image and a URL appears. GKE is Google's managed Kubernetes service. It is more flexible, and it comes with more concepts to learn.",
      "GKE has two modes. In Autopilot, Google manages the machines and you describe only your Pods. In Standard, you also manage node pools. Autopilot costs less effort; Standard gives more control.",
      "Pods need an identity to call Google APIs. The safe way is Workload Identity Federation for GKE. A Kubernetes service account is linked to IAM, so no key file is ever stored in the cluster.",
    ],
    deepDive: [
      {
        heading: "Repositories, tags and digests",
        body: "In Artifact Registry you create a repository with a format (Docker here) and a location. The path then looks like us-central1-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG. A tag is a movable label. A digest (sha256:...) is the fixed fingerprint of one exact image. Deploy by digest or by a unique version tag so you know what runs. Grant roles on the repository: Reader to pull, Writer to push. Docker needs credentials, which gcloud auth configure-docker adds for the registry host. Cleanup policies can delete old images to save storage cost.",
        bullets: [
          "Avoid deploying the latest tag.",
          "Give runtime accounts Reader only.",
          "Use a regional repository close to where you run.",
        ],
      },
      {
        heading: "Autopilot or Standard",
        body: "Autopilot manages nodes, scaling of nodes, and many security settings. You pay for the CPU, memory and storage your Pods request, so request only what you need. It restricts some node-level access, such as privileged Pods in most cases. Standard lets you choose machine types, run daemons on nodes, use special hardware and tune node pools. You pay for the nodes whether they are full or not, and you handle upgrades planning and capacity. For most teams starting on Kubernetes, Autopilot is the better default. Check current pricing and feature limits in the GKE docs.",
        visual: {
          type: "layers",
          title: "Who looks after what in each mode",
          layers: [
            { label: "Your app and Pod settings", detail: "You, in both modes" },
            { label: "Node pools and machine types", detail: "You in Standard, Google in Autopilot" },
            { label: "Node operating system and upgrades", detail: "Google, with settings you choose in Standard" },
            { label: "Control plane", detail: "Google, in both modes" },
          ],
        },
      },
      {
        heading: "Workload Identity Federation for GKE",
        body: "Without it, teams once stored service account keys in Kubernetes Secrets, which can leak. With Workload Identity Federation for GKE, the cluster has a workload identity pool. A Pod runs as a Kubernetes service account (KSA). You grant an IAM role directly to the KSA's principal, which looks like principal://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/PROJECT_ID.svc.id.goog/subject/ns/NAMESPACE/sa/KSA_NAME. Google client libraries then pick up short-lived tokens automatically. Autopilot clusters have this enabled by default; Standard clusters need it turned on.",
      },
      {
        heading: "Deciding between GKE and Cloud Run",
        body: "Ask what you need. If you have stateless HTTP services, event handlers or batch jobs, Cloud Run gives scale to zero and almost no cluster work. If you need Kubernetes APIs, custom controllers, many tightly coupled services, sidecars with special networking, or an existing Kubernetes setup, use GKE. If you want Kubernetes but not node work, use Autopilot. A team can run both. Remember the human cost: a cluster needs people who know Kubernetes.",
        bullets: [
          "Small team, simple services: Cloud Run.",
          "Need Kubernetes features: GKE Autopilot.",
          "Need node-level control: GKE Standard.",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Decision path for where to run a container",
        steps: [
          { label: "Image stored in Artifact Registry" },
          { label: "Needs Kubernetes APIs?", detail: "No: choose Cloud Run" },
          { label: "Needs node-level control?", detail: "No: choose Autopilot" },
          { label: "Otherwise choose Standard", detail: "Plan node pools and upgrades" },
        ],
      },
    ],
    examples: [
      {
        title: "Push an image and let Cloud Run pull it",
        explanation:
          "Create a Docker repository, tag a local image, push it, and deploy from it. The runtime service account needs Artifact Registry Reader. Evidence is the image listed in the repository and a working Cloud Run URL. Cleanup: delete the service and the repository, which stops storage charges.",
        code: {
          lang: "bash",
          code:
            "gcloud artifacts repositories create web --repository-format=docker --location=us-central1\n" +
            "gcloud auth configure-docker us-central1-docker.pkg.dev\n" +
            "docker tag demo-app:latest us-central1-docker.pkg.dev/<project-id>/web/demo-app:v1\n" +
            "docker push us-central1-docker.pkg.dev/<project-id>/web/demo-app:v1\n" +
            "gcloud run deploy demo-app --region=us-central1 --no-allow-unauthenticated \\\n" +
            "  --image=us-central1-docker.pkg.dev/<project-id>/web/demo-app:v1",
        },
      },
      {
        title: "Give a Pod access to one bucket without keys",
        explanation:
          "On a GKE cluster, create a namespace and a Kubernetes service account, then grant the bucket role to that account's principal. A GKE cluster costs money, so use Autopilot briefly or do this as a design exercise. Evidence is a Pod that lists the bucket with no key file mounted. Rollback: remove the binding and delete the cluster.",
        code: {
          lang: "bash",
          code:
            "kubectl create namespace demo\n" +
            "kubectl create serviceaccount app-ksa --namespace demo\n" +
            "gcloud storage buckets add-iam-policy-binding gs://<bucket-name> \\\n" +
            "  --role=roles/storage.objectViewer \\\n" +
            "  --member=\"principal://iam.googleapis.com/projects/<project-number>/locations/global/workloadIdentityPools/<project-id>.svc.id.goog/subject/ns/demo/sa/app-ksa\"",
        },
      },
    ],
    cheatSheet: [
      "Image path: REGION-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG.",
      "Create repo: gcloud artifacts repositories create NAME --repository-format=docker --location=REGION.",
      "Docker auth: gcloud auth configure-docker REGION-docker.pkg.dev.",
      "Roles: artifactregistry.reader to pull, artifactregistry.writer to push.",
      "Autopilot: Google manages nodes, you pay for Pod requests.",
      "Standard: you manage node pools, you pay for nodes.",
      "Use Workload Identity Federation for GKE, not service account keys.",
      "Deploy by digest or unique tag, not latest.",
    ],
    quiz: [
      {
        q: "What is the shape of an Artifact Registry Docker image path?",
        options: ["gcr.io/IMAGE", "docker.io/PROJECT/IMAGE", "REGION-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG", "PROJECT.pkg.dev/IMAGE"],
        answer: 2,
        why: "It includes the region host, the project, the repository, the image and a tag.",
      },
      {
        q: "Which mode bills you for the Pod resources you request rather than for whole nodes?",
        options: ["GKE Standard", "Compute Engine", "Cloud Run jobs only", "GKE Autopilot"],
        answer: 3,
        why: "Autopilot bills on Pod requests because Google manages the nodes.",
      },
      {
        q: "How should a Pod call Cloud Storage safely?",
        options: ["Use Workload Identity Federation for GKE", "Mount a service account key as a Secret", "Use the owner's password", "Make the bucket public"],
        answer: 0,
        why: "It gives the Pod short-lived credentials without stored keys.",
      },
      {
        q: "A stateless HTTP API for a small team has no special needs. Best fit?",
        options: ["GKE Standard", "Cloud Run", "A custom Kubernetes operator", "A bare VM"],
        answer: 1,
        why: "Cloud Run needs the least operating effort for simple stateless services.",
      },
      {
        q: "Why avoid the latest tag in production?",
        options: ["It is not allowed", "It is slower to pull", "You cannot tell which version is running", "It costs extra"],
        answer: 2,
        why: "latest moves, so the running version is unclear and rollbacks are harder.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the full image name for image demo-app, tag v2, repo web, project example-proj, region europe-west1.",
        hint: "Follow REGION-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG.",
        solution: "europe-west1-docker.pkg.dev/example-proj/web/demo-app:v2",
      },
      {
        level: "medium",
        task: "Let a runtime service account pull images from one repository only.",
        hint: "Bind the reader role on the repository, not the project.",
        solution:
          "gcloud artifacts repositories add-iam-policy-binding web --location=us-central1 \\\n  --member=\"serviceAccount:app-sa@<project-id>.iam.gserviceaccount.com\" \\\n  --role=\"roles/artifactregistry.reader\"",
      },
      {
        level: "hard",
        task: "A team asks for GKE for five stateless HTTP services and one nightly batch. Make a recommendation.",
        hint: "Compare operating effort, not just features.",
        solution:
          "Recommend Cloud Run: five services plus one job.\nReasons: stateless HTTP, scale to zero, no cluster to run, per-service identity.\nRevisit GKE Autopilot if they need Kubernetes APIs, sidecars, or tight service meshes.\nIf Kubernetes is needed, choose Autopilot before Standard.\nImages stay in Artifact Registry either way.",
      },
    ],
    faq: [
      {
        q: "Is Artifact Registry the same as Container Registry?",
        a: "No. Artifact Registry replaced Container Registry, which Google has shut down. Use Artifact Registry for new work.",
      },
      {
        q: "Can I run the same image on Cloud Run and GKE?",
        a: "Yes. It is a standard container image. Cloud Run needs it to listen on the port in the PORT variable.",
      },
      {
        q: "Does GKE cost money when idle?",
        a: "Yes. There is a cluster management fee after any free credit, and Standard nodes bill while they run. Check current pricing and delete practice clusters.",
      },
    ],
  },
};

export default extra;
