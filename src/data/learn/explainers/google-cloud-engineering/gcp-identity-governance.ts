import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-identity-governance/gcp-iam-bindings": {
    summary:
      "Google Cloud IAM answers one question: who can do what on which resource. You never grant single permissions directly; you bind a principal to a role on a resource, and that binding also applies to everything below it in the hierarchy. Least privilege means the smallest predefined role, on the smallest resource, for the right principal.",
    analogy:
      "A binding is like a hotel key card: the card holder is the principal, the room types it opens are the role, and the floor it works on is the resource.",
    visuals: [
      {
        type: "tree",
        title: "Anatomy of an allow policy",
        root: "Allow policy on gs://orders-receipts",
        children: [
          { label: "Binding 1", children: ["role: roles/storage.objectViewer", "member: user:ana@example.com"] },
          { label: "Binding 2", children: ["role: roles/storage.objectAdmin", "member: serviceAccount:orders-api@..."] },
          { label: "Metadata", children: ["etag: protects against overwrites", "version: 3 if conditions are used"] },
        ],
      },
      {
        type: "flow",
        title: "How a request is checked",
        steps: [
          { label: "Request", detail: "Ana reads an object" },
          { label: "Needed permission", detail: "storage.objects.get" },
          { label: "Collect policies", detail: "Object's bucket, project, folders, organisation" },
          { label: "Any matching grant?", detail: "A role holding the permission for Ana" },
          { label: "Allow or deny", detail: "Deny policies can still block it" },
        ],
      },
    ],
    keyPoints: [
      "A principal is who: a user, group, service account, domain or federated identity.",
      "A role is a named set of permissions; prefer predefined roles over the broad Owner, Editor and Viewer basic roles.",
      "Allow policies add up down the hierarchy; a grant on a project cannot be removed lower down, only by a deny policy.",
      "Grant on the narrowest resource that works, such as one bucket instead of the project.",
      "Grant roles to groups for people, so joiners and leavers change group membership, not policies.",
    ],
    terms: [
      { term: "Principal", meaning: "An identity that can be granted access, such as user:, group: or serviceAccount:." },
      { term: "Permission", meaning: "One allowed action, written service.resource.verb, e.g. storage.objects.get." },
      { term: "Role", meaning: "A collection of permissions: basic, predefined or custom." },
      { term: "Binding", meaning: "Links one role to one or more principals, optionally with a condition." },
      { term: "Allow policy", meaning: "The list of bindings attached to one resource." },
      { term: "Inheritance", meaning: "A resource's effective access is its own policy plus all its ancestors' policies." },
    ],
    example: {
      lang: "bash",
      code: "gcloud storage buckets add-iam-policy-binding gs://orders-lab-4821-receipts \\\n  --member=user:ana@example.com --role=roles/storage.objectViewer\ngcloud storage buckets get-iam-policy gs://orders-lab-4821-receipts\n# what Ana might also inherit from above\ngcloud projects get-iam-policy orders-lab-4821 \\\n  --flatten=bindings --filter=\"bindings.members:ana@example.com\"",
      caption: "Grant read on one bucket, then check what is inherited from the project.",
    },
    pitfalls: [
      "Granting Editor on the project because a predefined role took longer to find.",
      "Removing a bucket binding and assuming access is gone while a project-level role still grants it.",
      "Using set-iam-policy with an old file and wiping bindings someone else added; prefer add-iam-policy-binding.",
    ],
    check: [
      { q: "Ana has roles/storage.admin on the project. You remove her viewer role on one bucket. Can she still read it?", a: "Yes. The project grant is inherited by every bucket; only a deny policy or removing the project grant stops it." },
      { q: "Which role lets someone read objects in one bucket without changing them?", a: "roles/storage.objectViewer granted on that bucket." },
      { q: "Why are basic roles discouraged?", a: "Owner, Editor and Viewer cover thousands of permissions across all services, far more than most jobs need." },
    ],
  },

  "gcp-identity-governance/gcp-service-accounts-adc": {
    summary:
      "Code should not run as a person. It runs as a service account, and Google client libraries find that identity through Application Default Credentials (ADC) without any key file. Locally you sign in or impersonate a service account, on Google runtimes the attached service account is used, and outside Google Cloud Workload Identity Federation swaps an external token for a short-lived Google one.",
    analogy:
      "An attached service account is a staff badge issued at the door for the shift; a downloaded key is a copied master key that works for years in anyone's hand.",
    visuals: [
      {
        type: "flow",
        title: "ADC search order",
        steps: [
          { label: "GOOGLE_APPLICATION_CREDENTIALS", detail: "Path to a federation config or key file" },
          { label: "Local ADC file", detail: "Written by gcloud auth application-default login" },
          { label: "Metadata server", detail: "Attached service account on Cloud Run, GCE, GKE" },
          { label: "Not found", detail: "Library raises a default credentials error" },
        ],
      },
      {
        type: "compare",
        title: "Three keyless ways to get an identity",
        columns: [
          { title: "Attached service account", points: ["Code runs on Google Cloud", "Set with --service-account at deploy", "Tokens from the metadata server", "Nothing to rotate"] },
          { title: "Impersonation", points: ["A person or SA acts as another SA", "Needs Service Account Token Creator", "Short-lived tokens", "Good for local testing"] },
          { title: "Workload Identity Federation", points: ["Code runs outside Google Cloud", "Trusts an external OIDC or SAML issuer", "Exchanges tokens via STS", "Used by GitHub Actions, AWS, Azure"] },
        ],
      },
    ],
    keyPoints: [
      "ADC checks GOOGLE_APPLICATION_CREDENTIALS, then the local ADC file, then the attached service account.",
      "Give each workload its own service account with only the roles it needs; avoid the default compute service account.",
      "Impersonation needs roles/iam.serviceAccountTokenCreator on the target service account.",
      "Workload Identity Federation lets external workloads call Google APIs with no stored key.",
      "Service account keys are long-lived secrets; new organisations block their creation by default.",
    ],
    terms: [
      { term: "Service account", meaning: "A non-human identity, email NAME@PROJECT_ID.iam.gserviceaccount.com." },
      { term: "ADC", meaning: "Application Default Credentials: the lookup client libraries use to find credentials." },
      { term: "Metadata server", meaning: "A local endpoint on Google runtimes that hands out tokens for the attached service account." },
      { term: "Impersonation", meaning: "Getting short-lived tokens for a service account you are allowed to act as." },
      { term: "Workload identity pool", meaning: "A container for external identities trusted through providers." },
      { term: "Service Account User", meaning: "roles/iam.serviceAccountUser: lets you attach a service account to a resource." },
    ],
    example: {
      lang: "python",
      code: "import google.auth\nfrom google.cloud import storage\n\n# Same code works on a laptop (ADC file) and on Cloud Run (metadata server)\ncredentials, project = google.auth.default()\nprint(\"Using project:\", project, type(credentials).__name__)\n\nclient = storage.Client(credentials=credentials, project=project)\nfor blob in client.list_blobs(\"orders-lab-4821-receipts\", max_results=5):\n    print(blob.name)",
      caption: "The client library never sees a key file; ADC decides where credentials come from.",
    },
    pitfalls: [
      "Leaving GOOGLE_APPLICATION_CREDENTIALS set to an old key file, which silently overrides everything else.",
      "Deploying with the default compute service account, which may hold broad project roles.",
      "Granting Token Creator on the whole project instead of on one service account.",
    ],
    check: [
      { q: "Your code works on Cloud Run but fails locally with a default credentials error. What is missing?", a: "Local ADC. Run gcloud auth application-default login, optionally with --impersonate-service-account." },
      { q: "Which role lets a developer impersonate orders-api@...?", a: "roles/iam.serviceAccountTokenCreator granted on that service account." },
      { q: "A GitHub Actions workflow must deploy without a stored key. What do you use?", a: "Workload Identity Federation with a GitHub OIDC provider and google-github-actions/auth." },
    ],
  },

  "gcp-identity-governance/gcp-project-guardrails": {
    summary:
      "IAM decides who may act, but guardrails decide what may exist at all. Organisation policies set rules such as allowed regions or no service account keys for every project below them, Secret Manager keeps passwords and API keys out of code, and Cloud KMS manages encryption keys when you need control over them. When a guardrail blocks you, the error names the constraint, and the effective policy tells you where it came from.",
    analogy:
      "IAM is the list of who holds keys to the building; organisation policy is the building code that says no one may add a door to the roof, whoever holds a key.",
    visuals: [
      {
        type: "layers",
        title: "Guardrails from broad to narrow",
        layers: [
          { label: "Organisation policy", detail: "What may exist: locations, keys, public access" },
          { label: "IAM allow and deny", detail: "Who may act on which resource" },
          { label: "Secret Manager", detail: "Where credentials live and who reads them" },
          { label: "Cloud KMS", detail: "Who controls encryption keys and when they rotate" },
          { label: "Audit logs and labels", detail: "Evidence of who did what, and cost ownership" },
        ],
      },
    ],
    keyPoints: [
      "Boolean constraints are on or off; list constraints allow or deny values such as in:europe-locations.",
      "A constraint set on the organisation or a folder is inherited unless a lower level overrides it where that is allowed.",
      "gcloud org-policies describe CONSTRAINT --project=ID --effective shows the rule that actually applies.",
      "Store secrets in Secret Manager and grant roles/secretmanager.secretAccessor to the one service account that needs them.",
      "Google encrypts data at rest by default; use Cloud KMS customer-managed keys when you must control rotation, location or revocation.",
    ],
    terms: [
      { term: "Constraint", meaning: "A rule type, such as gcp.resourceLocations, that an organisation policy configures." },
      { term: "Organisation policy", meaning: "A constraint setting attached to an organisation, folder or project." },
      { term: "Effective policy", meaning: "The result after inheritance and overrides, which is what is enforced." },
      { term: "Dry-run policy", meaning: "A policy that logs what it would block without blocking." },
      { term: "Secret version", meaning: "An immutable value of a secret; latest is an alias to the newest enabled one." },
      { term: "CMEK", meaning: "Customer-managed encryption key: a Cloud KMS key you control used by a service." },
    ],
    example: {
      lang: "yaml",
      code: "# policy.yaml: keep new resources in European locations\nname: projects/orders-lab-4821/policies/gcp.resourceLocations\nspec:\n  rules:\n    - values:\n        allowedValues:\n          - in:europe-locations\n# apply:  gcloud org-policies set-policy policy.yaml\n# check:  gcloud org-policies describe gcp.resourceLocations \\\n#           --project=orders-lab-4821 --effective",
      caption: "A list constraint as a project-level policy file (needs an organisation and Organization Policy Administrator).",
    },
    pitfalls: [
      "Reading a policy only on the project and missing the stricter one inherited from a folder; always check --effective.",
      "Putting a database password in a Cloud Run environment variable in plain text instead of referencing a secret.",
      "Destroying a KMS key version that still protects data, which makes that data unreadable.",
    ],
    check: [
      { q: "A bucket create in us-central1 fails with an error naming constraints/gcp.resourceLocations. What do you check?", a: "The effective policy for that constraint on the project, to see allowed locations and which ancestor set them." },
      { q: "Which role lets a Cloud Run service read a secret value?", a: "roles/secretmanager.secretAccessor, ideally granted on that one secret to the service's own service account." },
      { q: "Do you need Cloud KMS for data to be encrypted at rest?", a: "No. Google encrypts at rest by default; KMS adds keys you control when policy or regulation requires it." },
    ],
  },
};

export default explainers;
