import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-infrastructure-delivery/gcp-terraform-state": {
    summary:
      "Terraform describes cloud resources in files and makes the real world match them. It keeps a state file that records what it created. For a team, that state belongs in a locked Cloud Storage bucket, and every change should be a reviewed plan.",
    analogy:
      "Terraform state is the shopping list's tick marks: without it, Terraform cannot tell which items you already bought.",
    visuals: [
      {
        type: "layers",
        title: "How a Terraform repo is organised",
        layers: [
          { label: "environments/prod", detail: "Own backend prefix and variable values" },
          { label: "environments/dev", detail: "Same modules, smaller settings" },
          { label: "modules/", detail: "Reusable blocks such as a Cloud Run service" },
          { label: "Google provider", detail: "Talks to Google Cloud APIs" },
          { label: "Cloud Storage backend", detail: "Holds state, with versioning and locking" },
        ],
      },
    ],
    keyPoints: [
      "The google provider needs a project and a region. Authenticate with application default credentials or a service account, not keys in code.",
      "The gcs backend stores state in a bucket and locks it during a run. Turn on object versioning on that bucket so you can recover older state.",
      "A module is a folder of Terraform with input variables and outputs. Both dev and prod call the same module with different inputs.",
      "Keep one state per environment, using separate backend prefixes or folders, so a dev mistake cannot touch prod.",
      "Always read the plan. Save it with terraform plan -out and apply that exact file.",
    ],
    terms: [
      { term: "State", meaning: "A file mapping your code to the real resources Terraform manages." },
      { term: "Backend", meaning: "Where state is stored. The gcs backend uses a Cloud Storage bucket." },
      { term: "Module", meaning: "A reusable group of resources with inputs and outputs." },
      { term: "Plan", meaning: "A preview of what apply would create, change or destroy." },
      { term: "Drift", meaning: "A difference between the real resource and what the code says." },
    ],
    example: {
      lang: "hcl",
      caption: "Provider and remote state. Names are placeholders.",
      code: "terraform {\n  required_providers {\n    google = { source = \"hashicorp/google\" }\n  }\n  backend \"gcs\" {\n    bucket = \"example-tf-state\"\n    prefix = \"orders/dev\"\n  }\n}\n\nprovider \"google\" {\n  project = var.project_id\n  region  = \"us-central1\"\n}",
    },
    pitfalls: [
      "Committing the state file to Git. It can hold secrets and breaks when two people change it.",
      "Applying without a saved plan, so the change differs from what was reviewed.",
      "Sharing one state for dev and prod, so one slip can destroy production.",
    ],
    check: [
      { q: "Why use a Cloud Storage backend?", a: "The state is shared, versioned and locked, so a team can run Terraform safely." },
      { q: "How do you keep dev and prod apart?", a: "Use separate state prefixes or folders and separate variable values, both calling the same modules." },
      { q: "What should you do before every apply?", a: "Read the plan, ideally saved with -out, and apply that same plan." },
    ],
  },
  "gcp-infrastructure-delivery/gcp-cloud-build-deploy": {
    summary:
      "Cloud Build runs your build steps and pushes a container image to Artifact Registry. Cloud Deploy then promotes that same image through targets such as dev, staging and prod. You can also deploy from GitHub Actions without keys by using workload identity federation.",
    visuals: [
      {
        type: "sequence",
        title: "Build once, promote many times",
        actors: ["Developer", "Cloud Build", "Artifact Registry", "Cloud Deploy"],
        messages: [
          { from: 0, to: 1, label: "Push code or submit build" },
          { from: 1, to: 2, label: "Push image with a tag" },
          { from: 1, to: 3, label: "Create a release" },
          { from: 3, to: 3, label: "Roll out to dev target" },
          { from: 0, to: 3, label: "Promote to prod (approval)" },
          { from: 3, to: 2, label: "Pull the same image" },
        ],
      },
    ],
    keyPoints: [
      "A cloudbuild.yaml lists steps. Each step runs in a container, such as docker build and docker push.",
      "Artifact Registry stores images at addresses like us-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG.",
      "Cloud Deploy defines a delivery pipeline and targets. A release is promoted from one target to the next with the same image.",
      "GitHub Actions can deploy using google-github-actions/auth with workload identity federation, so no long-lived key is stored.",
      "Rollback means redeploying a known good release. Keep old images and releases, and do not overwrite tags.",
    ],
    terms: [
      { term: "Artifact Registry", meaning: "Google Cloud's store for container images and packages." },
      { term: "Delivery pipeline", meaning: "A Cloud Deploy definition of the ordered targets a release moves through." },
      { term: "Release", meaning: "One immutable version of your app, tied to specific images, in Cloud Deploy." },
      { term: "Workload identity federation", meaning: "Lets an outside system like GitHub act as a service account without a key file." },
      { term: "Immutable tag", meaning: "An image reference that always points to the same content, such as a commit SHA." },
    ],
    example: {
      lang: "yaml",
      caption: "Minimal cloudbuild.yaml. Region and names are placeholders.",
      code: "steps:\n  - name: gcr.io/cloud-builders/docker\n    args: [\"build\", \"-t\", \"us-docker.pkg.dev/$PROJECT_ID/apps/orders:$SHORT_SHA\", \".\"]\nimages:\n  - us-docker.pkg.dev/$PROJECT_ID/apps/orders:$SHORT_SHA",
    },
    pitfalls: [
      "Tagging images as latest only. You cannot tell what is running or what to roll back to.",
      "Building a new image for each environment. Test the exact image you ship.",
      "Storing a service account JSON key in GitHub secrets when federation avoids it.",
    ],
    check: [
      { q: "Why promote one image instead of rebuilding per environment?", a: "What you tested in dev is exactly what reaches prod." },
      { q: "How does GitHub Actions deploy without a key file?", a: "Through workload identity federation: GitHub presents a short-lived token that Google Cloud exchanges for service account access." },
      { q: "What makes rollback easy?", a: "Immutable image tags and kept releases, so you can redeploy the previous one." },
    ],
  },
  "gcp-infrastructure-delivery/gcp-progressive-rollout": {
    summary:
      "A progressive rollout puts a new Cloud Run revision live with no traffic, tests it, then sends a small share of users to it before the rest. If error rate or latency rises, you send traffic back. Database changes must be ordered so the old and new code both work during the rollout.",
    visuals: [
      {
        type: "flow",
        title: "A gradual Cloud Run release",
        steps: [
          { label: "Deploy, no traffic", detail: "New revision gets a tag URL only" },
          { label: "Smoke test", detail: "Call the tag URL" },
          { label: "10 percent", detail: "Watch errors and latency" },
          { label: "50 percent", detail: "Hold if metrics stay healthy" },
          { label: "100 percent", detail: "Old revision kept for rollback" },
        ],
      },
      {
        type: "cycle",
        title: "Expand, migrate, contract",
        steps: [
          { label: "Expand", detail: "Add new column, keep the old one" },
          { label: "Deploy code", detail: "Works with both shapes" },
          { label: "Migrate data", detail: "Backfill in batches" },
          { label: "Contract", detail: "Drop the old column later" },
        ],
      },
    ],
    keyPoints: [
      "gcloud run deploy with --no-traffic creates a revision that receives no requests. Add --tag to give it its own URL.",
      "Test through the tag URL, then use gcloud run services update-traffic to split traffic by percent.",
      "Watch request count, error rate (5xx) and latency per revision in Cloud Monitoring while you shift traffic.",
      "Rollback is sending 100 percent back to the previous revision. It takes seconds if the old revision still works.",
      "Change the schema in three steps: expand, migrate, contract. Never drop or rename in the same release that needs it.",
    ],
    terms: [
      { term: "Revision", meaning: "An immutable snapshot of a Cloud Run service's code and settings." },
      { term: "Revision tag", meaning: "A name that gives a revision its own URL for testing." },
      { term: "Traffic split", meaning: "Sending set percentages of requests to different revisions." },
      { term: "Smoke test", meaning: "A short check that the main paths work." },
      { term: "Backward compatible", meaning: "New schema or code that older code can still work with." },
    ],
    example: {
      lang: "bash",
      caption: "Placeholders for service, image and revision names.",
      code: "gcloud run deploy orders --image=IMAGE_URL --no-traffic --tag=canary --region=us-central1\ncurl https://canary---orders-HASH-uc.a.run.app/healthz\ngcloud run services update-traffic orders --region=us-central1 \\\n  --to-tags=canary=10\n# rollback\ngcloud run services update-traffic orders --region=us-central1 \\\n  --to-revisions=orders-00041-abc=100",
    },
    pitfalls: [
      "Deleting the old revision too early, so there is nothing to roll back to.",
      "Dropping a column in the same release that stops using it. Old instances still running will fail.",
      "Shifting traffic without watching metrics for each revision.",
    ],
    check: [
      { q: "How do you test a revision before users see it?", a: "Deploy it with no traffic and a tag, then call the tag URL." },
      { q: "What is the safe order for renaming a column?", a: "Add the new column, deploy code that handles both, migrate the data, then remove the old column in a later release." },
      { q: "How do you roll back a bad release?", a: "Send all traffic back to the previous revision with update-traffic." },
    ],
  },
};

export default explainers;
