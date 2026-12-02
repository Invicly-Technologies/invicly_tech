import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-compute/gcp-compute-engine": {
    summary:
      "Compute Engine gives you virtual machines on Google's hardware. You choose the size and image, attach a service account that sets what the VM may do, and reach it safely. A managed instance group (MIG) runs many identical VMs and can repair and scale them.",
    analogy:
      "One VM is a rented workshop. A managed instance group is a row of identical workshops with a supervisor who replaces broken ones and opens more when it gets busy.",
    visuals: [
      {
        type: "flow",
        title: "Create and reach a private VM",
        steps: [
          { label: "Pick machine type and image", detail: "For example e2-small and a Debian image family" },
          { label: "Create a service account", detail: "Grant only the roles the app needs" },
          { label: "Create the VM with no external IP", detail: "Attach the service account" },
          { label: "Allow IAP range on port 22", detail: "35.235.240.0/20" },
          { label: "SSH through IAP", detail: "gcloud compute ssh --tunnel-through-iap" },
        ],
      },
      {
        type: "layers",
        title: "What a managed instance group is made of",
        layers: [
          { label: "Autoscaler", detail: "Adds or removes VMs from a metric such as CPU" },
          { label: "Managed instance group", detail: "Keeps the target number of VMs running" },
          { label: "Health check and autohealing", detail: "Recreates VMs that fail the check" },
          { label: "Instance template", detail: "Machine type, image, disks, service account" },
        ],
      },
    ],
    keyPoints: [
      "Pick a machine family for the job (general purpose, compute, memory) and start small; you can resize later.",
      "Give each VM its own service account with minimal roles, not the default Compute Engine service account.",
      "Use IAP TCP forwarding for SSH so VMs need no public IP or open SSH port.",
      "A MIG builds identical VMs from an instance template. A health check lets it repair failed VMs.",
      "An autoscaler changes the VM count from a metric. Set a minimum, a maximum and a cool-down period.",
    ],
    terms: [
      { term: "Machine type", meaning: "The CPU and memory shape of a VM, such as e2-medium." },
      { term: "Service account", meaning: "An identity that code on the VM uses to call Google Cloud APIs." },
      { term: "IAP TCP forwarding", meaning: "Identity-Aware Proxy tunnel that carries SSH to a VM without a public IP." },
      { term: "Instance template", meaning: "A saved VM definition used by a managed instance group." },
      { term: "Autohealing", meaning: "Recreating VMs in a MIG that fail their health check." },
      { term: "Autoscaler", meaning: "A policy that adds or removes VMs based on a utilization target." },
    ],
    example: {
      lang: "bash",
      caption: "A private VM with its own service account, then SSH through IAP. IDs are placeholders.",
      code:
        "gcloud iam service-accounts create app-vm-sa\n" +
        "gcloud compute instances create app-vm --zone=us-central1-a \\\n" +
        "  --machine-type=e2-small --image-family=debian-12 --image-project=debian-cloud \\\n" +
        "  --network=lab-vpc --subnet=lab-us --no-address --tags=admin \\\n" +
        "  --service-account=app-vm-sa@<project-id>.iam.gserviceaccount.com \\\n" +
        "  --scopes=cloud-platform\n" +
        "gcloud compute ssh app-vm --zone=us-central1-a --tunnel-through-iap",
    },
    pitfalls: [
      "Running VMs as the default Compute Engine service account, which often has broad permissions.",
      "Opening port 22 to 0.0.0.0/0 instead of using IAP.",
      "Setting the autohealing initial delay shorter than the app start time, so VMs are recreated in a loop.",
    ],
    check: [
      { q: "Why give a VM its own service account?", a: "It limits what code on the VM can do to the roles you grant, instead of broad default access." },
      { q: "Which firewall source range lets IAP reach SSH?", a: "35.235.240.0/20." },
      { q: "What does a MIG do when a VM fails its health check?", a: "Autohealing recreates that VM from the instance template." },
    ],
  },
  "gcp-compute/gcp-cloud-run-service-and-job": {
    summary:
      "Cloud Run runs containers without servers to manage. A service answers requests and scales with traffic, even down to zero. A job runs a container to completion, such as a batch task. Eventarc can start a service when something happens, like a file upload.",
    analogy:
      "A Cloud Run service is a shop that opens extra counters when queues grow. A job is a delivery crew that does one task and goes home.",
    visuals: [
      {
        type: "compare",
        title: "Service, job and function",
        columns: [
          {
            title: "Service",
            points: ["Listens on a port for HTTP requests", "Scales on traffic", "Has a stable URL", "Needs invoker permission if private"],
          },
          {
            title: "Job",
            points: ["Runs tasks to completion", "No URL, no port", "Started by schedule, API or command", "Can retry failed tasks"],
          },
          {
            title: "Cloud Run functions",
            points: ["Source code, not a container you build", "Runs on Cloud Run", "Triggered by HTTP or events", "Good for small glue code"],
          },
        ],
      },
      {
        type: "sequence",
        title: "Eventarc starts a service when a file is uploaded",
        actors: ["Cloud Storage", "Eventarc trigger", "Cloud Run service"],
        messages: [
          { from: 0, to: 1, label: "Object finalized event" },
          { from: 1, to: 2, label: "POST CloudEvent with trigger service account" },
          { from: 2, to: 0, label: "Read the new file" },
          { from: 2, to: 1, label: "2xx response means delivered" },
        ],
      },
    ],
    keyPoints: [
      "Deploy private by default: no unauthenticated access, and grant roles/run.invoker to callers.",
      "Set a runtime service account so the container has only the access it needs.",
      "Tune concurrency (requests per instance), request timeout and minimum instances for latency and cost.",
      "Every deploy makes a new immutable revision; you can split traffic between revisions.",
      "Eventarc triggers deliver events to a service using its own service account.",
    ],
    terms: [
      { term: "Revision", meaning: "An immutable snapshot of a service's container and settings." },
      { term: "Concurrency", meaning: "The number of requests one instance may handle at once." },
      { term: "Minimum instances", meaning: "Instances kept warm to avoid cold starts, which costs money while idle." },
      { term: "Invoker", meaning: "The role (roles/run.invoker) that allows calling a private service." },
      { term: "Eventarc", meaning: "A Google Cloud service that routes events to targets such as Cloud Run." },
    ],
    example: {
      lang: "bash",
      caption: "Deploy a private service, call it with an identity token, and run a job. Names are placeholders.",
      code:
        "gcloud run deploy hello --image=us-docker.pkg.dev/cloudrun/container/hello \\\n" +
        "  --region=us-central1 --no-allow-unauthenticated \\\n" +
        "  --service-account=hello-sa@<project-id>.iam.gserviceaccount.com\n" +
        "curl -H \"Authorization: Bearer $(gcloud auth print-identity-token)\" \\\n" +
        "  https://<service-url>\n" +
        "gcloud run jobs create nightly --image=<image> --region=us-central1 --tasks=1\n" +
        "gcloud run jobs execute nightly --region=us-central1 --wait",
    },
    pitfalls: [
      "Using --allow-unauthenticated for an internal API just to make testing easier, then leaving it.",
      "Setting minimum instances above zero everywhere and paying for idle capacity.",
      "Forgetting that a container must listen on the port in the PORT variable and start quickly.",
    ],
    check: [
      { q: "How does a private service decide who may call it?", a: "The caller needs roles/run.invoker and sends a Google-signed identity token." },
      { q: "When pick a job instead of a service?", a: "When the work runs to completion and nobody calls it over HTTP, such as a nightly batch." },
      { q: "What does concurrency control?", a: "How many requests one instance handles at the same time before another instance is added." },
    ],
  },
  "gcp-compute/gcp-gke-and-artifact-registry": {
    summary:
      "Artifact Registry stores your container images privately. GKE runs containers on Kubernetes, and Cloud Run runs them without cluster work. You choose between them by how much control you need, how workloads get identity, and how much operating effort you accept.",
    analogy:
      "Cloud Run is a taxi: you say where to go. GKE Autopilot is a leased car with Google doing the servicing. GKE Standard is owning the car and the garage.",
    visuals: [
      {
        type: "flow",
        title: "From code to a stored image",
        steps: [
          { label: "Create a Docker repository", detail: "Artifact Registry, one region" },
          { label: "Configure Docker auth", detail: "gcloud auth configure-docker REGION-docker.pkg.dev" },
          { label: "Build and tag", detail: "REGION-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG" },
          { label: "Push", detail: "Needs Artifact Registry Writer" },
          { label: "Deploy", detail: "Cloud Run or GKE pulls with a reader role" },
        ],
      },
      {
        type: "compare",
        title: "Where to run the container",
        columns: [
          {
            title: "Cloud Run",
            points: ["No cluster", "Scales to zero", "Request or job oriented", "Least operating effort"],
          },
          {
            title: "GKE Autopilot",
            points: ["Kubernetes API, Google manages nodes", "Pay for Pod resource requests", "Some limits on node access", "Good default for Kubernetes"],
          },
          {
            title: "GKE Standard",
            points: ["You manage node pools", "Pay for nodes", "Most control, such as custom hardware", "Most operating effort"],
          },
        ],
      },
    ],
    keyPoints: [
      "An image name has the form REGION-docker.pkg.dev/PROJECT/REPOSITORY/IMAGE:TAG.",
      "Grant pull access with Artifact Registry Reader, push with Writer, on the repository.",
      "Autopilot manages nodes for you; Standard gives node control and more work.",
      "Workload Identity Federation for GKE lets Pods call Google APIs without service account keys.",
      "Choose Cloud Run unless you need Kubernetes features such as custom controllers, many co-located services or special nodes.",
    ],
    terms: [
      { term: "Artifact Registry", meaning: "Google's private store for container images and packages." },
      { term: "GKE Autopilot", meaning: "A GKE mode where Google manages the nodes and you pay for Pod requests." },
      { term: "GKE Standard", meaning: "A GKE mode where you configure and manage node pools." },
      { term: "Workload Identity Federation for GKE", meaning: "Maps a Kubernetes service account to IAM so Pods get short-lived credentials." },
      { term: "Image tag", meaning: "A label such as v1 on an image version; a digest is the exact content hash." },
    ],
    example: {
      lang: "bash",
      caption: "Create a repository, then tag and push an image. Names are placeholders.",
      code:
        "gcloud artifacts repositories create web --repository-format=docker \\\n" +
        "  --location=us-central1\n" +
        "gcloud auth configure-docker us-central1-docker.pkg.dev\n" +
        "docker tag demo-app:latest us-central1-docker.pkg.dev/<project-id>/web/demo-app:v1\n" +
        "docker push us-central1-docker.pkg.dev/<project-id>/web/demo-app:v1\n" +
        "gcloud artifacts docker images list us-central1-docker.pkg.dev/<project-id>/web",
    },
    pitfalls: [
      "Using the latest tag in production, so you cannot tell which version runs.",
      "Putting service account keys in a Pod instead of using Workload Identity Federation.",
      "Choosing GKE Standard for a small stateless app that Cloud Run would run with far less work.",
    ],
    check: [
      { q: "What is the format of an Artifact Registry image path?", a: "REGION-docker.pkg.dev/PROJECT/REPOSITORY/IMAGE:TAG." },
      { q: "What is the main difference between Autopilot and Standard?", a: "Autopilot manages nodes for you and bills per Pod request; Standard leaves node management and billing per node to you." },
      { q: "Why use Workload Identity Federation for GKE?", a: "Pods get short-lived Google credentials without storing service account keys." },
    ],
  },
};

export default explainers;
