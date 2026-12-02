import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-identity-governance/gcp-iam-bindings": {
    plain: [
      "IAM stands for Identity and Access Management. It decides who can do what to which thing in Google Cloud. The who is called a principal: a person, a group, a service account used by code, or an identity from another system.",
      "The what is a permission, such as storage.objects.get, which means read an object in Cloud Storage. Permissions are never handed out one at a time. They are packed into roles, such as Storage Object Viewer, and you grant the role.",
      "The which thing is a resource. You attach the grant to a resource, such as one bucket, one project or a whole folder. A grant on a project covers every bucket inside it, and a grant on a folder covers every project inside it.",
      "The safe rule is least privilege: give the smallest role, on the smallest resource, to the right principal. If Ana only needs to read receipts, give her Storage Object Viewer on the receipts bucket, not Editor on the project.",
    ],
    deepDive: [
      {
        heading: "Principals and how they are written",
        body: "In a policy, every principal has a prefix. user:ana@example.com is a Google account. group:orders-readers@example.com is a Google group, and the best way to grant access to people because membership changes without touching policies. serviceAccount:orders-api@orders-lab-4821.iam.gserviceaccount.com is a service account. domain:example.com means everyone in a Workspace or Cloud Identity domain. principal:// and principalSet:// identifiers name federated identities from outside Google.\n\nTwo special values need care. allUsers means anyone on the internet, signed in or not, and allAuthenticatedUsers means any signed-in Google account. Both make a resource effectively public. New organisations often block them through a domain restriction policy.",
        bullets: ["user: one person", "group: many people, easiest to manage", "serviceAccount: code", "domain: a whole company domain", "allUsers: the public internet"],
      },
      {
        heading: "Roles: basic, predefined and custom",
        body: "Basic roles are Owner, Editor and Viewer. They date from before IAM and span almost every service, so Editor can change nearly anything in a project. Predefined roles are curated by Google per service and per job, such as roles/storage.objectViewer, roles/run.invoker or roles/cloudsql.client. Custom roles are your own permission lists, used when no predefined role fits; you must maintain them as services add permissions.\n\nTo pick a role, start from the action. Find the permission the action needs in the error message or the docs, then search the roles reference for the smallest predefined role holding it. The console's IAM recommender can later suggest smaller roles based on what a principal actually used.",
        visual: {
          type: "compare",
          title: "Choosing a role type",
          columns: [
            { title: "Basic", points: ["Owner, Editor, Viewer", "Thousands of permissions", "Quick but far too broad", "Avoid outside small labs"] },
            { title: "Predefined", points: ["Made by Google per service", "Named after a job", "Updated as services change", "Default choice"] },
            { title: "Custom", points: ["Your own permission list", "Org or project level", "You maintain it", "Use when nothing fits"] },
          ],
        },
      },
      {
        heading: "Reading an allow policy",
        body: "An allow policy is a small document with a list of bindings, an etag and a version. Each binding has one role, a list of members and optionally a condition, such as access that expires at a date. The etag is a fingerprint: if two people edit at once, the second write fails instead of silently overwriting the first. Policies that use conditions must be version 3.\n\nPrefer add-iam-policy-binding and remove-iam-policy-binding over get-iam-policy followed by set-iam-policy, because the targeted commands change one binding and handle the etag for you. To read a busy policy, flatten it so each row is one member and one role, then filter for the principal you care about.",
        bullets: ["bindings: role + members (+ condition)", "etag: prevents lost updates", "version 3 needed for conditions", "--flatten=bindings --filter for readable output"],
      },
      {
        heading: "Inheritance and deny policies",
        body: "Effective access on a resource is the union of its own allow policy and every ancestor's: the bucket, the project, each folder and the organisation. Allow policies only add access, so a lower level cannot take away what a higher level granted. That is why access reviews must look upwards.\n\nDeny policies are the exception. They are attached to an organisation, folder or project and list permissions that certain principals must never use, whatever their roles say. IAM checks deny policies first; if one matches, the request fails. Use them sparingly for hard rules, such as no one but a break-glass group may delete projects. When access is confusing, the Policy Troubleshooter in the console explains which binding allowed or denied a principal's permission on a resource.",
        visual: {
          type: "flow",
          title: "Where Ana's access to one bucket can come from",
          steps: [
            { label: "Organisation", detail: "e.g. a group grant" },
            { label: "Folder", detail: "e.g. non-production viewers" },
            { label: "Project", detail: "e.g. roles/storage.admin" },
            { label: "Bucket", detail: "e.g. roles/storage.objectViewer" },
            { label: "Effective", detail: "Union of all, minus any deny" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Least-privilege loop",
        steps: [
          { label: "Start small", detail: "Predefined role on one resource" },
          { label: "Test the task", detail: "Note any permission denied" },
          { label: "Add only what failed", detail: "Smallest role with that permission" },
          { label: "Review", detail: "Recommender and audit logs show unused access" },
        ],
      },
    ],
    examples: [
      {
        title: "Give a reviewer read access to receipts only",
        explanation: "Prerequisites: a lab bucket and permission to change its policy. Step 1: grant Storage Object Viewer on the bucket to the reviewers group. Step 2: read the bucket policy and confirm the binding. Step 3: check the project policy for inherited storage roles held by the same group. Expected evidence: the bucket policy lists the group with objectViewer, and the project policy shows no storage role for it. Rollback: remove the binding with the matching remove command.",
        code: {
          lang: "bash",
          code: "B=gs://orders-lab-4821-receipts\nG=group:orders-reviewers@example.com\ngcloud storage buckets add-iam-policy-binding $B \\\n  --member=$G --role=roles/storage.objectViewer\ngcloud storage buckets get-iam-policy $B --format=json\ngcloud projects get-iam-policy orders-lab-4821 --flatten=bindings \\\n  --filter=\"bindings.members:orders-reviewers@example.com\" \\\n  --format=\"table(bindings.role)\"\n# rollback\ngcloud storage buckets remove-iam-policy-binding $B \\\n  --member=$G --role=roles/storage.objectViewer",
        },
      },
      {
        title: "Diagnosing a permission denied error",
        explanation: "The orders API fails with 403 and a message that the caller does not have storage.objects.create on the bucket. Step 1: note the principal (the API's service account) and the permission. Step 2: find a predefined role containing storage.objects.create; Storage Object Creator fits if the API only writes. Step 3: grant it on that bucket, not the project. Step 4: retry and expect a 200. Step 5: confirm no broader role was added.",
        code: {
          lang: "bash",
          code: "gcloud iam roles describe roles/storage.objectCreator \\\n  --format=\"value(includedPermissions)\"\ngcloud storage buckets add-iam-policy-binding gs://orders-lab-4821-receipts \\\n  --member=serviceAccount:orders-api@orders-lab-4821.iam.gserviceaccount.com \\\n  --role=roles/storage.objectCreator",
        },
      },
    ],
    cheatSheet: [
      "Binding = role + principals (+ optional condition) on one resource",
      "Permission format: service.resource.verb, e.g. storage.objects.get",
      "Prefer predefined roles; avoid Owner, Editor and Viewer outside labs",
      "Allow policies add up down the hierarchy; only deny policies subtract",
      "Grant people access through groups, code access through service accounts",
      "Use add-iam-policy-binding, not set-iam-policy, for single changes",
      "allUsers = public internet; check for it in every review",
    ],
    quiz: [
      {
        q: "Which grant gives Ana read access to one bucket and nothing more?",
        options: ["roles/viewer on the project", "roles/storage.objectViewer on the bucket", "roles/storage.admin on the bucket", "roles/storage.objectViewer on the project"],
        answer: 1,
        why: "Object Viewer reads objects, and granting it on the bucket keeps the scope to that bucket.",
      },
      {
        q: "Ana holds roles/storage.objectViewer on the project. You add nothing on the bucket. Can she read the bucket's objects?",
        options: ["Only if the bucket is public", "No, bucket policies must grant it", "Yes, through inheritance from the project", "Only with a condition"],
        answer: 2,
        why: "A bucket inherits every allow binding from its project and ancestors.",
      },
      {
        q: "What does the etag in an allow policy do?",
        options: ["Encrypts the policy", "Stops concurrent edits from overwriting each other", "Sets when the policy expires", "Lists inherited bindings"],
        answer: 1,
        why: "A write with an old etag is rejected, so a stale copy cannot wipe newer changes.",
      },
      {
        q: "How can you block a permission even for principals who hold a role granting it?",
        options: ["Remove it from the bucket policy", "Use a basic role", "Add an IAM condition to the binding", "Attach a deny policy"],
        answer: 3,
        why: "Deny policies are checked before allow policies and override them.",
      },
      {
        q: "Which principal type is best for granting access to a team of people?",
        options: ["group:", "user: for each person", "allAuthenticatedUsers", "serviceAccount:"],
        answer: 0,
        why: "Groups let you change membership without editing policies.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the binding that lets the service account orders-api in project orders-lab-4821 read objects in gs://orders-lab-4821-receipts.",
        hint: "The member needs the serviceAccount: prefix and the full email.",
        solution: "gcloud storage buckets add-iam-policy-binding gs://orders-lab-4821-receipts \\\n  --member=serviceAccount:orders-api@orders-lab-4821.iam.gserviceaccount.com \\\n  --role=roles/storage.objectViewer",
      },
      {
        level: "medium",
        task: "List every role a given user holds on a project, including ones granted through the project's ancestors.",
        hint: "gcloud projects has a command that returns the policies of the project and its ancestors.",
        solution: "gcloud projects get-ancestors-iam-policy orders-lab-4821 \\\n  --format=json > ancestors.json\n# one entry per resource: the project, each folder, the organisation\ngrep -n \"ana@example.com\" ancestors.json\n# read the role and resource around each match\n# also check groups Ana belongs to, which a name search will not show",
      },
      {
        level: "hard",
        task: "A contractor needs read access to the receipts bucket for 30 days only. Design the binding and explain how it expires.",
        hint: "IAM conditions can compare request.time with a timestamp; the policy must be version 3.",
        solution: "gcloud storage buckets add-iam-policy-binding gs://orders-lab-4821-receipts \\\n  --member=user:contractor@fabrikam.com \\\n  --role=roles/storage.objectViewer \\\n  --condition='expression=request.time < timestamp(\"2027-01-01T00:00:00Z\"),title=expires-2027-01-01'\n# After the date the binding grants nothing; remove it in the next review.",
      },
    ],
    faq: [
      { q: "What is the difference between a role and a permission?", a: "A permission is one action. A role is a named bundle of permissions, and roles are what you grant." },
      { q: "How long does an IAM change take to apply?", a: "Usually seconds to a couple of minutes, but it can take longer to propagate, so retry before assuming the change failed." },
      { q: "Can I see who used a permission?", a: "Yes. Cloud Audit Logs record admin actions by default, and data access logs can be turned on for reads." },
    ],
  },

  "gcp-identity-governance/gcp-service-accounts-adc": {
    plain: [
      "When your code calls a Google API, it must prove who it is, just as you do when you log in. Code should not borrow a person's account. It uses a service account, which is an identity made for software, with an email like orders-api@orders-lab-4821.iam.gserviceaccount.com.",
      "Google client libraries find credentials for you through Application Default Credentials, or ADC. They look in three places in order: a file named in the GOOGLE_APPLICATION_CREDENTIALS variable, a local file made by gcloud, and finally the service account attached to the machine or service the code runs on.",
      "On Cloud Run or Compute Engine you attach a service account when you deploy. The platform hands your code short-lived tokens for it, and you never see a password or key. On your laptop you sign in with gcloud, or you impersonate the service account to test with exactly its permissions.",
      "Code that runs outside Google Cloud, such as a GitHub Actions job, can use Workload Identity Federation. It trades the platform's own signed token for a short-lived Google token. Downloaded service account keys also work, but they are long-lived secrets that leak easily, so avoid them.",
    ],
    deepDive: [
      {
        heading: "The ADC lookup, step by step",
        body: "Client libraries call a function such as google.auth.default() in Python. It first checks GOOGLE_APPLICATION_CREDENTIALS. If set, the file it points to is used, whether it is a federation configuration or a key; nothing else is tried. Next it looks for the user ADC file at $HOME/.config/gcloud/application_default_credentials.json on Linux and macOS, written by gcloud auth application-default login. Last, it asks the metadata server, which exists only on Google runtimes, for a token of the attached service account.\n\nThis order explains most surprises. A stale variable from an old tutorial beats everything. A developer's own login file can make code work locally with far more access than it will have in production. Print the credential type at start-up and log the identity in use so you can tell which branch ADC took.",
        bullets: ["1: GOOGLE_APPLICATION_CREDENTIALS", "2: local user or impersonated ADC file", "3: metadata server (attached service account)", "Check: unset the variable when debugging"],
      },
      {
        heading: "Attaching a service account to a runtime",
        body: "Create one service account per workload, such as orders-api and orders-worker. Grant each only the roles it needs on the resources it touches. At deploy time, attach it: Cloud Run uses --service-account, Compute Engine uses --service-account with --scopes=cloud-platform so IAM alone decides access. To attach a service account, the person deploying needs roles/iam.serviceAccountUser on it, which stops people from borrowing powerful identities.\n\nIf you attach nothing, many services fall back to the Compute Engine default service account, PROJECT_NUMBER-compute@developer.gserviceaccount.com. In older projects it may hold the Editor role on the whole project. Newer organisations prevent that automatic grant, but the safe habit is the same everywhere: always pass a dedicated service account.",
        visual: {
          type: "sequence",
          title: "Cloud Run calling Cloud Storage",
          actors: ["Your code", "Metadata server", "Cloud Storage"],
          messages: [
            { from: 0, to: 1, label: "Client library asks for a token" },
            { from: 1, to: 0, label: "Short-lived token for orders-api" },
            { from: 0, to: 2, label: "Request with bearer token" },
            { from: 2, to: 0, label: "IAM checks orders-api's roles, returns data" },
          ],
        },
      },
      {
        heading: "Impersonation for people and pipelines",
        body: "Impersonation lets one principal get short-lived tokens for a service account. The caller needs roles/iam.serviceAccountTokenCreator on that specific service account. For gcloud, add --impersonate-service-account=EMAIL to a command, or set it as a configuration property. For your code, run gcloud auth application-default login --impersonate-service-account=EMAIL so ADC writes an impersonated credential file.\n\nThis is the best way to test locally with production-like permissions, because your code sees exactly what the service account can do, not what you can do. Every token request is recorded in audit logs against both identities. Tokens last an hour or less and are not refreshed after that, which limits damage if one leaks.",
        bullets: ["Grant Token Creator on the service account, not the project", "gcloud ... --impersonate-service-account=EMAIL", "ADC: application-default login --impersonate-service-account", "Audit logs show who impersonated whom"],
      },
      {
        heading: "Workload Identity Federation and why keys are a last resort",
        body: "Workload Identity Federation trusts an external identity provider. You create a workload identity pool, add a provider for GitHub, AWS, Microsoft Entra ID or any OIDC or SAML 2.0 issuer, map claims to Google attributes such as google.subject, and add an attribute condition that accepts only your tokens, for example one repository. Then grant IAM roles to the federated principal directly, or let it impersonate a service account.\n\nAt run time the workload sends its own token to Google's Security Token Service and gets a short-lived federated token back. No secret is stored anywhere. Service account keys, by contrast, are JSON files that stay valid until deleted, get copied into repos and laptops, and are hard to trace. New organisations block key creation by default with the iam.managed.disableServiceAccountKeyCreation constraint. Use keys only when nothing else works, and rotate and monitor them.",
        visual: {
          type: "sequence",
          title: "GitHub Actions deploy with federation",
          actors: ["GitHub job", "GitHub OIDC", "Google STS", "Google APIs"],
          messages: [
            { from: 0, to: 1, label: "Request ID token (id-token: write)" },
            { from: 1, to: 0, label: "Signed token with repo and ref claims" },
            { from: 0, to: 2, label: "Exchange token" },
            { from: 2, to: 0, label: "Short-lived federated token if condition passes" },
            { from: 0, to: 3, label: "Deploy call with federated token" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Which credential where",
        root: "Where does the code run?",
        children: [
          { label: "Developer laptop", children: ["gcloud auth application-default login", "Add --impersonate-service-account for SA tests"] },
          { label: "Cloud Run, GCE, GKE", children: ["Attached dedicated service account", "Tokens from metadata server"] },
          { label: "GitHub, AWS, Azure, on-premises", children: ["Workload Identity Federation", "Credential config file, no secret"] },
          { label: "Nothing else works", children: ["Service account key", "Rotate, restrict, monitor"] },
        ],
      },
    ],
    examples: [
      {
        title: "Run the orders API on Cloud Run with its own identity",
        explanation: "Prerequisites: a lab project with Cloud Run enabled and the receipts bucket. Step 1: create the orders-api service account. Step 2: grant it Object Creator on the bucket only. Step 3: deploy with --service-account and no public access. Expected evidence: gcloud run services describe shows serviceAccountName orders-api@..., and uploads succeed. Cleanup: delete the service and the service account.",
        code: {
          lang: "bash",
          code: "P=orders-lab-4821; SA=orders-api@$P.iam.gserviceaccount.com\ngcloud iam service-accounts create orders-api --project=$P\ngcloud storage buckets add-iam-policy-binding gs://$P-receipts \\\n  --member=serviceAccount:$SA --role=roles/storage.objectCreator\ngcloud run deploy orders-api --image=us-docker.pkg.dev/cloudrun/container/hello \\\n  --region=europe-west2 --service-account=$SA --no-allow-unauthenticated\ngcloud run services describe orders-api --region=europe-west2 \\\n  --format=\"value(spec.template.spec.serviceAccountName)\"\n# cleanup\ngcloud run services delete orders-api --region=europe-west2 --quiet\ngcloud iam service-accounts delete $SA --quiet",
        },
      },
      {
        title: "Keyless GitHub Actions authentication",
        explanation: "Prerequisites: a workload identity pool and GitHub provider whose attribute condition limits tokens to your repository, and a role granted to the matching principalSet. Step 1: allow the job to request an ID token. Step 2: call google-github-actions/auth with the provider name. Step 3: later steps run gcloud as the federated identity. Expected evidence: the auth step prints the federated principal, and no secret exists in the repository settings.",
        code: {
          lang: "yaml",
          code: "permissions:\n  contents: read\n  id-token: write\nsteps:\n  - uses: actions/checkout@v4\n  - uses: google-github-actions/auth@v3\n    with:\n      workload_identity_provider: projects/123456789/locations/global/workloadIdentityPools/github/providers/my-repo\n      project_id: orders-lab-4821\n  - uses: google-github-actions/setup-gcloud@v2\n  - run: gcloud storage ls gs://orders-lab-4821-receipts",
        },
      },
    ],
    cheatSheet: [
      "ADC order: GOOGLE_APPLICATION_CREDENTIALS > local ADC file > attached service account",
      "Local ADC: gcloud auth application-default login",
      "Impersonate: needs roles/iam.serviceAccountTokenCreator on the target service account",
      "Attach an SA at deploy: needs roles/iam.serviceAccountUser on that SA",
      "One dedicated service account per workload; never rely on the default compute SA",
      "External workloads: Workload Identity Federation, not keys",
      "Debug: print google.auth.default() credential type at start-up",
    ],
    quiz: [
      {
        q: "GOOGLE_APPLICATION_CREDENTIALS points to an old key file on a Cloud Run service. Which identity does the code use?",
        options: ["The attached service account", "The key file's service account", "The deployer's user account", "No identity; the call fails"],
        answer: 1,
        why: "The environment variable is checked first, so it overrides the metadata server.",
      },
      {
        q: "What does a developer need to deploy a Cloud Run service that runs as orders-api?",
        options: ["roles/iam.serviceAccountUser on orders-api", "A key for orders-api", "roles/owner on the project", "roles/iam.workloadIdentityUser on the project"],
        answer: 0,
        why: "Service Account User on the service account allows attaching it to a resource.",
      },
      {
        q: "Which is the main advantage of Workload Identity Federation over keys?",
        options: ["It is faster", "It works only inside Google Cloud", "It needs no stored long-lived secret", "It removes the need for IAM roles"],
        answer: 2,
        why: "External tokens are exchanged for short-lived ones, so there is nothing long-lived to leak.",
      },
      {
        q: "Your code works locally but gets 403 in Cloud Run. What is the most likely cause?",
        options: ["Cloud Run blocks client libraries", "The metadata server is down", "ADC is broken in containers", "Locally it ran as you; the runtime service account lacks a role"],
        answer: 3,
        why: "Local ADC often uses your own broad access, so test with impersonation to catch this earlier.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a two-line Python snippet that prints which kind of credential ADC found.",
        hint: "google.auth.default returns credentials and project.",
        solution: "import google.auth\ncreds, project = google.auth.default()\nprint(type(creds).__name__, project)",
      },
      {
        level: "medium",
        task: "Let ana@example.com impersonate orders-api locally, then list the receipts bucket as orders-api.",
        hint: "Grant Token Creator on the service account, then use the impersonation flag.",
        solution: "SA=orders-api@orders-lab-4821.iam.gserviceaccount.com\ngcloud iam service-accounts add-iam-policy-binding $SA \\\n  --member=user:ana@example.com \\\n  --role=roles/iam.serviceAccountTokenCreator\ngcloud storage ls gs://orders-lab-4821-receipts \\\n  --impersonate-service-account=$SA",
      },
      {
        level: "hard",
        task: "Design the federation set-up for one GitHub repository, contoso/orders, so only its main branch can read the receipts bucket. List resources and the condition.",
        hint: "Pool, OIDC provider with issuer https://token.actions.githubusercontent.com, attribute mapping, attribute condition, then a binding to a principalSet.",
        solution: "Pool: github (global)\nProvider: OIDC, issuer https://token.actions.githubusercontent.com\nMapping: google.subject=assertion.sub,\n  attribute.repository=assertion.repository, attribute.ref=assertion.ref\nCondition: assertion.repository=='contoso/orders' &&\n  assertion.ref=='refs/heads/main'\nBinding on gs://orders-lab-4821-receipts, role roles/storage.objectViewer:\n  principalSet://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/\n  workloadIdentityPools/github/attribute.repository/contoso/orders",
      },
    ],
    faq: [
      { q: "Is a service account a user or a resource?", a: "Both. It is a principal that can be granted roles, and it is a resource that has its own policy controlling who may use or impersonate it." },
      { q: "Do I need a key to test locally?", a: "No. Use gcloud auth application-default login, with impersonation if you want the service account's exact permissions." },
      { q: "What are service agents?", a: "Google-managed service accounts that services use to act in your project, such as the Cloud Storage service agent using a KMS key. Leave their roles alone unless the docs say otherwise." },
    ],
  },

  "gcp-identity-governance/gcp-project-guardrails": {
    plain: [
      "IAM controls who may do things. Guardrails control what may exist at all, whoever asks. In Google Cloud the main guardrail is the Organization Policy Service. You set rules such as resources only in Europe or no service account keys, and every project under that organisation or folder must follow them.",
      "Some rules are simple on or off switches, called boolean constraints. Others hold lists, called list constraints, such as the regions that are allowed. When something breaks a rule, the request fails with an error that names the constraint, so you know which rule to look up.",
      "Passwords, API keys and database connection strings do not belong in code or plain environment variables. Secret Manager stores them, keeps every version, and lets you grant one service account permission to read one secret.",
      "Google already encrypts all stored data. Cloud KMS is for when you need to control the keys yourself: where they live, when they rotate and the power to switch them off. Logging and labels complete the picture, showing who changed what and which team owns the cost.",
    ],
    deepDive: [
      {
        heading: "Boolean and list constraints",
        body: "Each organisation policy configures one constraint on one organisation, folder or project. Boolean constraints are enforced or not, for example iam.managed.disableServiceAccountKeyCreation or storage.uniformBucketLevelAccess. List constraints allow or deny values, for example gcp.resourceLocations with in:europe-locations, or iam.allowedPolicyMemberDomains to keep outside accounts out of IAM.\n\nYou write the policy as a YAML or JSON file and apply it with gcloud org-policies set-policy. You need the Organization Policy Administrator role, usually at organisation level, and an organisation to exist. Organisations created since May 2024 start with a baseline set enforced, including no service account key creation or upload and uniform bucket-level access. Without an organisation, treat this topic as design-only and write the policy files without applying them.",
        bullets: ["Boolean: enforce: true", "List: allowedValues or deniedValues", "Value groups: in:europe-locations", "Apply: gcloud org-policies set-policy FILE", "Dry run: test a policy without blocking"],
      },
      {
        heading: "Reading a rejection and finding the effective rule",
        body: "When a request breaks a policy, the error usually includes the constraint name, often in the form constraints/gcp.resourceLocations, plus the value that was rejected. The exact wording and HTTP code differ between services, so search the message for constraints/. Policies are not retroactive: resources that already break a new rule keep working, and you must fix them yourself.\n\nNext, find where the rule comes from. gcloud org-policies describe CONSTRAINT --project=ID shows only a policy set directly on the project, which may be empty. Adding --effective shows the merged result after inheritance from folders and the organisation. If the effective policy is strict but the project has none, list the policy on each ancestor folder to find the owner, then ask them for an exception or change your design, such as picking an allowed region.",
        visual: {
          type: "flow",
          title: "From error to owner",
          steps: [
            { label: "Read the error", detail: "Find constraints/NAME and the rejected value" },
            { label: "Effective policy", detail: "describe NAME --project=ID --effective" },
            { label: "Direct policy", detail: "describe without --effective" },
            { label: "Walk up", detail: "Check folders, then organisation" },
            { label: "Resolve", detail: "Change design or request an exception" },
          ],
        },
      },
      {
        heading: "Secret Manager in practice",
        body: "A secret is a named container, and each value you store is an immutable version. The alias latest points to the newest enabled version. Create a secret with gcloud secrets create, add versions with gcloud secrets versions add using --data-file, and read one with gcloud secrets versions access latest --secret=NAME. Each version can hold up to 64 KiB.\n\nGrant roles/secretmanager.secretAccessor on the individual secret to the runtime service account, not on the project. Cloud Run can mount a secret as a file or expose it as an environment variable, which keeps it out of your image and deploy scripts. To rotate, add a new version, roll out, then disable the old version, and destroy it only after you are sure nothing uses it. Locally, a .env file that is never committed is a fine stand-in.",
        bullets: ["Secret = container; version = immutable value", "secretAccessor on one secret only", "Cloud Run: --set-secrets=DB_PASS=db-pass:latest", "Rotate: add, roll out, disable, then destroy"],
      },
      {
        heading: "When Cloud KMS keys apply",
        body: "By default Google encrypts data at rest with keys it manages, at no extra cost and with nothing for you to do. Cloud KMS lets you create your own keys in key rings in a chosen location. Services such as Cloud Storage, BigQuery and Cloud SQL can then use a customer-managed encryption key, or CMEK, for your data. To allow it, you grant the service's service agent roles/cloudkms.cryptoKeyEncrypterDecrypter on the key.\n\nChoose CMEK when a regulation or customer contract demands control over rotation, key location or the ability to revoke access by disabling the key. It adds cost, operations work and risk: if a key version is destroyed, data encrypted with it cannot be read again. Destruction is scheduled with a waiting period for this reason. Keys and key rings cannot be deleted, only their versions destroyed, so name them carefully. Labels and audit logs on keys and secrets show who owns and uses them.",
        bullets: ["Default: Google-managed encryption, nothing to do", "CMEK: your key, service agent gets EncrypterDecrypter", "Key ring and key are permanent; versions can be destroyed", "Destroyed key version = unreadable data"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Which guardrail answers which question",
        columns: [
          { title: "Organisation policy", points: ["What may exist?", "Applies to everyone", "Set on org, folder, project", "Example: only Europe"] },
          { title: "IAM", points: ["Who may act?", "Per principal and role", "Set on any resource", "Example: Ana reads one bucket"] },
          { title: "Secret Manager and KMS", points: ["How are secrets and keys held?", "Per secret or key", "Versioned and audited", "Example: DB password, CMEK"] },
        ],
      },
    ],
    examples: [
      {
        title: "Enforce European locations and read the rejection",
        explanation: "Prerequisites: an organisation, Organization Policy Administrator and a lab project. Step 1: apply a gcp.resourceLocations policy that allows in:europe-locations. Step 2: try to create a bucket in us-central1. Expected evidence: the create fails with an error naming constraints/gcp.resourceLocations, while a bucket in europe-west2 succeeds. Step 3: run describe with --effective to confirm. Rollback: gcloud org-policies delete removes the project policy so inheritance applies again. Without an organisation, write the file and the expected error as a design exercise.",
        code: {
          lang: "bash",
          code: "cat > loc.yaml <<'EOF'\nname: projects/orders-lab-4821/policies/gcp.resourceLocations\nspec:\n  rules:\n    - values:\n        allowedValues: [\"in:europe-locations\"]\nEOF\ngcloud org-policies set-policy loc.yaml\ngcloud storage buckets create gs://orders-lab-4821-us --location=us-central1\ngcloud org-policies describe gcp.resourceLocations \\\n  --project=orders-lab-4821 --effective\n# rollback\ngcloud org-policies delete gcp.resourceLocations --project=orders-lab-4821",
        },
      },
      {
        title: "Give the orders API a database password from Secret Manager",
        explanation: "Prerequisites: Secret Manager API enabled and the orders-api service account. Step 1: create the secret from standard input so the value never lands in shell history files. Step 2: grant secretAccessor on that secret to orders-api. Step 3: deploy with --set-secrets so Cloud Run injects it as DB_PASS. Expected evidence: the revision shows the secret reference, not the value. Cleanup: delete the secret.",
        code: {
          lang: "bash",
          code: "printf '%s' \"$DB_PASS\" | gcloud secrets create db-pass \\\n  --replication-policy=automatic --data-file=-\ngcloud secrets add-iam-policy-binding db-pass \\\n  --member=serviceAccount:orders-api@orders-lab-4821.iam.gserviceaccount.com \\\n  --role=roles/secretmanager.secretAccessor\ngcloud run deploy orders-api --region=europe-west2 \\\n  --image=us-docker.pkg.dev/cloudrun/container/hello \\\n  --set-secrets=DB_PASS=db-pass:latest\n# cleanup\ngcloud secrets delete db-pass --quiet",
        },
      },
    ],
    cheatSheet: [
      "gcloud org-policies describe CONSTRAINT --project=ID --effective shows the enforced rule",
      "Policy errors name the constraint: search the message for constraints/",
      "Boolean: enforce: true. List: allowedValues such as in:europe-locations",
      "gcloud secrets versions access latest --secret=NAME reads the newest value",
      "Grant roles/secretmanager.secretAccessor per secret, to one service account",
      "CMEK: grant the service agent roles/cloudkms.cryptoKeyEncrypterDecrypter on the key",
      "Destroying a KMS key version makes data encrypted with it unreadable",
    ],
    quiz: [
      {
        q: "A project has no organisation policy of its own, yet a VM in us-east1 is rejected for location. Why?",
        options: ["Projects default to Europe", "A folder or the organisation sets the policy and the project inherits it", "The VM API is disabled", "IAM denies the region"],
        answer: 1,
        why: "Policies flow down the hierarchy, so the effective policy can come from an ancestor.",
      },
      {
        q: "Which command shows the policy actually enforced on a project, including inherited rules?",
        options: ["gcloud projects get-iam-policy ID", "gcloud org-policies list --project=ID", "gcloud resource-manager describe ID", "gcloud org-policies describe CONSTRAINT --project=ID --effective"],
        answer: 3,
        why: "The --effective flag returns the merged result after inheritance.",
      },
      {
        q: "Where should a Cloud Run service's database password live?",
        options: ["In Secret Manager, referenced at deploy time", "In the container image", "In a label on the service", "In the Git repository, encrypted with base64"],
        answer: 0,
        why: "Secret Manager stores versioned, access-controlled values that Cloud Run can inject.",
      },
      {
        q: "When is a customer-managed encryption key the right choice?",
        options: ["Always, because data is otherwise unencrypted", "When you need control over key location, rotation or revocation", "To make queries faster", "To replace IAM"],
        answer: 1,
        why: "Data is encrypted by default; CMEK adds control for compliance needs at extra cost and risk.",
      },
      {
        q: "You enforce a new constraint. What happens to resources that already break it?",
        options: ["They are deleted", "They are stopped", "They keep working; you must fix them", "They are moved to an allowed region"],
        answer: 2,
        why: "Organisation policies are generally not retroactive.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a policy file that enforces uniform bucket-level access on project orders-lab-4821.",
        hint: "It is a boolean constraint, so the rule is enforce: true.",
        solution: "name: projects/orders-lab-4821/policies/storage.uniformBucketLevelAccess\nspec:\n  rules:\n    - enforce: true",
      },
      {
        level: "medium",
        task: "Store an API key as a secret, add a second version, and read version 1 and latest.",
        hint: "versions add appends; versions access takes a number or latest.",
        solution: "printf '%s' 'key-v1' | gcloud secrets create pay-key \\\n  --replication-policy=automatic --data-file=-\nprintf '%s' 'key-v2' | gcloud secrets versions add pay-key --data-file=-\ngcloud secrets versions access 1 --secret=pay-key\ngcloud secrets versions access latest --secret=pay-key\ngcloud secrets versions disable 1 --secret=pay-key",
      },
      {
        level: "hard",
        task: "Create a Cloud KMS key in europe-west2 and make it the default key for the receipts bucket. List each permission step.",
        hint: "Key ring, key, grant the Cloud Storage service agent, then update the bucket.",
        solution: "gcloud kms keyrings create orders --location=europe-west2\ngcloud kms keys create receipts --keyring=orders \\\n  --location=europe-west2 --purpose=encryption --rotation-period=90d \\\n  --next-rotation-time=2027-03-01T00:00:00Z\ngcloud storage service-agent --project=orders-lab-4821 \\\n  --authorize-cmek=projects/orders-lab-4821/locations/europe-west2/keyRings/orders/cryptoKeys/receipts\ngcloud storage buckets update gs://orders-lab-4821-receipts \\\n  --default-encryption-key=projects/orders-lab-4821/locations/europe-west2/keyRings/orders/cryptoKeys/receipts",
      },
    ],
    faq: [
      { q: "Can I use organisation policies without an organisation?", a: "No. They need an organisation resource. With a personal account, write the policy files as a design exercise or set up Cloud Identity on a domain you own." },
      { q: "Are Secret Manager and Cloud KMS the same thing?", a: "No. Secret Manager stores small secret values such as passwords. Cloud KMS stores encryption keys that never leave the service and are used to encrypt other data." },
      { q: "Does Cloud KMS cost money?", a: "Yes, a small monthly charge per active key version plus per-operation fees. Destroy lab key versions and note that the key ring itself cannot be deleted." },
    ],
  },
};

export default extra;
