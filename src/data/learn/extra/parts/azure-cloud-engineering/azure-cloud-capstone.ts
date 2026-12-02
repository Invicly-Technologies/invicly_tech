import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-cloud-capstone/azure-capstone-design": {
    plain: [
      "The capstone pulls the whole path together into one small project. You will build a photo-resize service. People upload an image to an API. The API saves it and leaves a note on a queue. A worker picks up the note, makes a thumbnail, and saves the result. It is small, but it has every part a real system has.",
      "Before you build, you design. A design is a short document and a diagram. It says which Azure services you use and at which size, which identities exist and what each may do, how much you will spend, and how you will recover if something breaks. Writing it first saves you from expensive changes later.",
      "The minimum you must deploy is Azure Container Apps for the API and worker, a container registry for the images, one storage account for the files and the queue, and a managed identity for each app. You also add monitoring and a budget alert. A PostgreSQL database and a Service Bus queue are optional extras you can design and add later.",
      "Two numbers describe recovery. RPO, the recovery point objective, is how much recent data you could lose. RTO, the recovery time objective, is how long you could be down. For a lab, an RPO of 24 hours and an RTO of 2 hours are fair targets. Code is safe in Git; the uploaded files are what need protecting.",
      "This costs real money, though only a little if you clean up. Expect a few dollars if you finish within a week and delete everything. Set a budget alert first. If you cannot use a subscription, do the design fully and run the containers locally with Docker and Azurite, the free storage emulator.",
    ],
    deepDive: [
      {
        heading: "Draw request and identity boundaries",
        body: "Draw two kinds of line on your diagram. Request lines show traffic: client to API over HTTPS, API to Blob Storage, API to the queue, worker to the queue and to Blob Storage. Identity boundaries show who can do what. Draw a box around each app with its identity name, and label each arrow that crosses into storage with the exact role that allows it.\n\nThe API's identity, id-api, may write to the uploads container and send queue messages. The worker's identity, id-worker, may read uploads, write results and process queue messages. Neither may manage resources. The deploy identity used by GitHub Actions sits outside both boxes: it manages resources in one resource group and never touches data. Humans get Reader on the resource group and use the deploy pipeline for changes.",
        bullets: ["id-api: Storage Blob Data Contributor on uploads, Storage Queue Data Message Sender on jobs", "id-worker: Storage Blob Data Reader on uploads, Storage Blob Data Contributor on results, Storage Queue Data Message Processor on jobs", "Both: AcrPull on the registry", "Deploy identity: Contributor and constrained Role Based Access Control Administrator on the resource group", "No keys: storage shared key access off, registry admin user off"],
      },
      {
        heading: "Choose services and tiers",
        body: "Container Apps on the Consumption plan fits a bursty API and a background worker: it scales to zero when idle and has a monthly free grant, so a quiet lab costs very little. App Service is a valid alternative for the API if you prefer it, but it bills per plan hour even when idle. Use a Basic container registry. Use a Standard general-purpose v2 storage account with locally redundant storage (LRS); production would weigh zone-redundant storage.\n\nWrite one line per service: why this one, why this tier, and what production would change. That line is what reviewers look for. For the optional expansion, the Burstable tier of Azure Database for PostgreSQL flexible server and the Basic or Standard tier of Service Bus are the cheapest choices; note that dead-letter queues and sessions need Standard or above in Service Bus, so check the tier comparison before you choose.",
      },
      {
        heading: "Set budget and teardown inventory",
        body: "Create a budget on the subscription or resource group with an alert at 50, 80 and 100 percent of a small amount. Then write the teardown inventory: every item the project will create, where it lives, and how you will confirm it is gone.\n\nMost items live in the resource group and disappear when you delete it. Some do not. The deploy identity and its federated credential may live in another resource group or in Entra ID. Budgets and subscription-scope deployment history sit above the group. The Log Analytics workspace can be recovered for a period after deletion, and so can a Key Vault if you add one, which may block reusing the same name. Tag everything with project=capstone and owner=your-alias so a single query can find leftovers.",
        visual: {
          type: "tree",
          title: "Teardown inventory by where it lives",
          root: "Capstone teardown",
          children: [
            { label: "Resource group rg-capstone-dev", children: ["Container Apps environment and two apps", "Registry", "Storage account", "Identities id-api and id-worker", "Log Analytics and Application Insights"] },
            { label: "Outside the group", children: ["Deploy identity and federated credential", "Budget and alert action group", "Subscription-scope deployment records"] },
            { label: "Soft-deleted after removal", children: ["Log Analytics workspace (recoverable window)", "Key Vault if added (purge protection rules)"] },
            { label: "Outside Azure", children: ["GitHub environment and variables", "Local Docker images"] },
          ],
        },
      },
      {
        heading: "Define RPO and RTO",
        body: "Split the system into what holds data and what can be rebuilt. Container apps, the registry and settings are rebuilt from Git and Bicep; their RTO is how long a full pipeline run takes, often 10 to 20 minutes. Blobs hold the only copy of users' uploads, so they need protection. Turn on blob soft delete and container soft delete with a short retention such as 7 days, and versioning if you want to recover overwritten files.\n\nWrite targets you can test: RPO 24 hours, RTO 2 hours, and a restore you will actually perform in the operate milestone. If you add PostgreSQL, its automatic backups allow point-in-time restore within the retention period you set; record that period and remember a restore creates a new server. Availability is a separate question: one replica can fail without data loss, but it still means downtime.",
      },
      {
        heading: "Plan least-privilege roles",
        body: "Write every role assignment as a table row: principal, role, scope, reason. Prefer data roles at the narrowest scope that works: a container or queue if you can, otherwise the storage account. Never use Owner or Contributor for an app identity; they manage resources but, for data, the data roles are the ones that count.\n\nThe deploy identity is the trickiest. It must create role assignments, which Contributor cannot do. Instead of Owner, grant Role Based Access Control Administrator on the resource group with a condition that only allows assigning the few roles in your table. Review the table against the principle of least privilege: if removing a role breaks nothing, it should not be there. You will prove this in the operate milestone by removing one on purpose.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "One upload, end to end",
        actors: ["Client", "ca-api (id-api)", "Storage account", "ca-worker (id-worker)"],
        messages: [
          { from: 0, to: 1, label: "POST /images with cat.jpg" },
          { from: 1, to: 2, label: "Put blob uploads/{id}.jpg" },
          { from: 1, to: 2, label: "Send message {id} to jobs queue" },
          { from: 1, to: 0, label: "202 Accepted with job id" },
          { from: 3, to: 2, label: "Receive message, read blob" },
          { from: 3, to: 2, label: "Write results/{id}-thumb.jpg, delete message" },
        ],
      },
    ],
    examples: [
      {
        title: "The one-page design for Contoso Thumbnails",
        explanation: "This is a filled-in design summary you can copy and adapt. It fits on one page and covers every item reviewers check: services and tiers, identities, budget, recovery and what production would change. Keep it in the repository as docs/design.md so it is versioned next to the Bicep.",
        code: {
          lang: "text",
          code: "Services: Container Apps (Consumption) ca-api + ca-worker; ACR Basic;\n  Storage StorageV2 LRS: containers uploads, results; queue jobs.\nIdentities: id-api, id-worker (user-assigned); deploy: id-gh-deploy (OIDC).\nNetwork: public HTTPS ingress on ca-api only; worker has no ingress.\nSecrets: none; shared keys off; ACR admin off.\nBudget: 10 USD/month, alerts 50/80/100%.\nRPO 24h (blob soft delete 7 days, versioning on); RTO 2h (pipeline rebuild).\nRegion: one region; production adds zone redundancy and private endpoints.\nOptional: PostgreSQL flexible server (Burstable) + Service Bus queue.\nTeardown: rg-capstone-dev, id-gh-deploy, budget, GitHub env.",
        },
      },
      {
        title: "Role assignment table, checked against a real need",
        explanation: "Each row must answer: which call fails without this role? If you cannot name one, delete the row. The table also becomes the source for the Bicep role assignment module, so design and code match. Evidence for the deploy milestone is az role assignment list output that matches this table exactly.",
        code: {
          lang: "text",
          code: "principal     role                                 scope                   fails without it\nid-api        Storage Blob Data Contributor        container uploads        PUT blob\nid-api        Storage Queue Data Message Sender    queue jobs               send message\nid-worker     Storage Blob Data Reader             container uploads        GET blob\nid-worker     Storage Blob Data Contributor        container results        PUT thumbnail\nid-worker     Storage Queue Data Message Processor queue jobs               receive/delete\nid-api/worker AcrPull                              registry                 image pull\nid-gh-deploy  Contributor                          rg-capstone-dev          create resources\nid-gh-deploy  RBAC Administrator (conditioned)     rg-capstone-dev          assign roles above",
        },
      },
    ],
    cheatSheet: [
      "Minimum: Container Apps (API + worker), registry, storage account (blobs + queue), two managed identities.",
      "Optional: PostgreSQL flexible server for job records, Service Bus for a queue with dead-lettering.",
      "Every arrow that crosses into storage needs a named data role at the narrowest scope.",
      "RPO = data you can lose; RTO = time you can be down. Rebuildable parts need RTO only.",
      "Tag everything project=capstone so az resource list --tag finds leftovers.",
      "Budget alert before the first deployment, not after the first bill.",
      "Write what production would change next to every tier you pick.",
    ],
    quiz: [
      {
        q: "Which component in the capstone actually needs a recovery point objective?",
        options: ["The container app revisions", "The uploaded blobs", "The registry's base images", "The Bicep files"],
        answer: 1,
        why: "Uploads are the only data that cannot be rebuilt from Git; everything else is recreated by the pipeline.",
      },
      {
        q: "Why is Contributor not enough for the deploy identity?",
        options: ["It cannot create storage accounts", "It cannot read Log Analytics", "It cannot create role assignments", "It cannot use OIDC"],
        answer: 2,
        why: "Role assignments need Microsoft.Authorization write permission, which Contributor explicitly excludes.",
      },
      {
        q: "Which item is not removed when you delete the resource group?",
        options: ["The user-assigned identities in that group", "The storage account", "The Container Apps environment", "The subscription budget"],
        answer: 3,
        why: "A budget defined on the subscription lives above the resource group and stays until you delete it.",
      },
      {
        q: "What is the main reason to give the API and worker separate identities?",
        options: ["Each identity costs less", "Each app gets only its own permissions and logs show which app acted", "Container Apps allows only one app per identity", "Separate identities avoid the need for role assignments"],
        answer: 1,
        why: "Separate identities keep permissions minimal per app and make audit logs clear.",
      },
      {
        q: "Your lab has RTO 2 hours. Which test best proves it?",
        options: ["Reading the Container Apps SLA", "Timing a full delete and redeploy from the pipeline", "Checking the budget alert", "Running what-if"],
        answer: 1,
        why: "Only a timed rebuild shows how long recovery really takes.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List every resource and object your capstone will create, grouped by where it lives, with the command or Portal page you will use to confirm each one is gone.",
        hint: "Resource group, outside the group, soft-deleted, outside Azure.",
        solution: "Resource group: apps, environment, registry, storage, identities, monitoring -> az group exists.\nOutside group: deploy identity + federated credential -> az identity list; budget -> Cost Management > Budgets.\nSoft-deleted: Log Analytics workspace -> az monitor log-analytics workspace list-deleted-workspaces.\nOutside Azure: GitHub environment and variables -> repository Settings > Environments.",
      },
      {
        level: "medium",
        task: "Write the RPO, RTO and protection setting for each component: API, worker, registry, uploads, results, and optional PostgreSQL.",
        hint: "Ask for each: can the pipeline rebuild it, or does it hold the only copy of something?",
        solution: "API, worker: no data; RTO 30 min via pipeline redeploy or previous revision.\nRegistry: images rebuild from Git; RTO 30 min.\nUploads: RPO 0-24h; blob soft delete 7 days + versioning; RTO 2h.\nResults: regenerable from uploads; RPO not needed; RTO = reprocess time.\nPostgreSQL (optional): point-in-time restore within the set retention; restore creates a new server; RTO 2h including app reconfiguration.",
      },
      {
        level: "hard",
        task: "Extend the design with the optional PostgreSQL and Service Bus. Update the diagram layers, role table, cost lines and teardown list, and explain one new failure mode each adds.",
        hint: "Both support Entra ID authentication. Service Bus dead-lettering depends on tier.",
        solution: "Layers: add Service Bus namespace (queue jobs) and PostgreSQL flexible server.\nRoles: id-api Azure Service Bus Data Sender; id-worker Azure Service Bus Data Receiver.\nPostgreSQL: Entra admin group; id-api and id-worker as database roles with table grants.\nCost: Service Bus tier hourly/operations; PostgreSQL Burstable compute + storage + backup.\nTeardown: both inside rg-capstone-dev; confirm with az resource list.\nFailure modes: poison messages pile up in the dead-letter queue;\ndatabase connection limits reached when the worker scales out.",
      },
    ],
    faq: [
      { q: "Can I use App Service instead of Container Apps?", a: "Yes for the API. App Service is part of the allowed minimum. The worker is simpler on Container Apps or as a WebJob, and App Service bills per plan hour even when idle." },
      { q: "Why a Storage queue and not Service Bus?", a: "It keeps the minimum to one storage account and costs almost nothing. Service Bus adds dead-lettering, sessions and richer delivery features, so it is the optional upgrade." },
      { q: "How much will the capstone cost?", a: "With Consumption Container Apps, Basic registry and LRS storage, a week of light use usually costs a few dollars. Check the pricing calculator for your region and always set a budget alert." },
      { q: "Do I need private endpoints?", a: "Not for the minimum. Note in the design that production would add a VNet-integrated environment and private endpoints, and explain the extra cost and DNS work." },
    ],
  },

  "azure-cloud-capstone/azure-capstone-deploy": {
    plain: [
      "In this milestone the design becomes running software. You write Bicep files that describe every resource. You create a deploy identity that GitHub Actions can use without any password. Then you push code and watch the pipeline build the image and roll it out.",
      "Bicep is Azure's language for describing infrastructure. You split it into modules, one file per part: monitoring, storage, identities, registry and apps. The main file calls each module and passes values between them, such as the storage account's address. Running the same files again gives the same result, which is what makes the system repeatable.",
      "The deploy identity is a managed identity with a federated credential. The credential says: trust tokens from GitHub, but only from this repository and this environment. GitHub Actions asks GitHub for a short-lived token, swaps it for an Azure token, and deploys. No secret is ever stored in GitHub.",
      "Apps need settings, such as the storage address and which identity to use. These are plain environment variables, not secrets, because the managed identity proves who the app is. The only sensitive value is the Application Insights connection string, which you can store as a Container Apps secret.",
      "You will also do one operation twice: once in the Azure Portal and once with the Azure CLI. That shows you understand what the tools do underneath. Prerequisites: an Azure subscription where you can create role assignments, a GitHub repository, the Azure CLI with the Bicep tooling, and Docker if you build locally.",
    ],
    deepDive: [
      {
        heading: "Write the Bicep modules",
        body: "Start with main.bicep. It takes a few parameters, such as location, environment name and image tag, and calls each module in order. Bicep works out the order from references: when apps.bicep needs storage.outputs.blobEndpoint, Bicep deploys storage first. You rarely need dependsOn.\n\nKeep names predictable with a short prefix and uniqueString(resourceGroup().id) for globally unique names like the storage account. Set secure defaults in the modules: allowSharedKeyAccess false and minimumTlsVersion TLS1_2 on storage, adminUserEnabled false on the registry, and tags on everything. Run az bicep build to catch errors early, then az deployment group what-if to see the plan. Save the what-if output; it is evidence that you reviewed the change before applying it.",
        bullets: ["Parameters: location, envName, imageTag, budget owner alias", "Outputs: blob endpoint, queue name, identity client IDs, API URL", "Role assignments use guid() names so redeploys are idempotent", "Container apps reference identities for registry pulls"],
      },
      {
        heading: "Create the deploy identity",
        body: "Create a user-assigned managed identity, id-gh-deploy, in a small separate resource group so deleting the lab does not delete the pipeline's identity mid-run. Add a federated credential with issuer https://token.actions.githubusercontent.com, audience api://AzureADTokenExchange, and a subject such as repo:contoso/thumbs:environment:dev. Only jobs that run in that GitHub environment can use it.\n\nAssign it Contributor on rg-capstone-dev, and Role Based Access Control Administrator on the same group with a condition limiting which roles it can assign. In the workflow, set permissions id-token: write and use azure/login with the identity's client ID, the tenant ID and the subscription ID stored as GitHub variables, not secrets, because none of them is secret. Protect the GitHub environment with required reviewers if you add a production stage.",
        visual: {
          type: "sequence",
          title: "How the workflow signs in without a secret",
          actors: ["GitHub Actions job", "GitHub OIDC provider", "Microsoft Entra ID", "Azure Resource Manager"],
          messages: [
            { from: 0, to: 1, label: "Request token for audience api://AzureADTokenExchange" },
            { from: 1, to: 0, label: "Signed JWT: repo, environment dev" },
            { from: 0, to: 2, label: "Exchange JWT; Entra checks issuer, subject, audience" },
            { from: 2, to: 0, label: "Short-lived access token for id-gh-deploy" },
            { from: 0, to: 3, label: "Deploy main.bicep to rg-capstone-dev" },
            { from: 3, to: 0, label: "Deployment succeeded, outputs returned" },
          ],
        },
      },
      {
        heading: "Configure environment settings",
        body: "Each container app gets environment variables in its Bicep template. AZURE_CLIENT_ID holds the app's own identity client ID, so DefaultAzureCredential in the Azure SDK picks the right user-assigned identity. STORAGE_ACCOUNT_URL and QUEUE_NAME come from the storage module's outputs. OTEL_SERVICE_NAME sets the role name you will filter on in KQL.\n\nAPPLICATIONINSIGHTS_CONNECTION_STRING goes in as a Container Apps secret and is referenced by secretRef. Scale settings are configuration too: the API has minReplicas 0 or 1 and an HTTP scale rule; the worker can scale on queue length with a KEDA azure-queue rule, using its managed identity where the platform supports it, or simply run one replica in the lab. Keep dev and prod differences in parameter files, not in copied templates.",
      },
      {
        heading: "Release from the pipeline",
        body: "The workflow has two jobs. The infrastructure job signs in, runs what-if, then runs az deployment group create. The app job builds the image with the commit SHA as its tag, pushes it with az acr build or docker push after az acr login, then updates both container apps to that tag. Each update creates a new revision.\n\nAfter the update, a smoke test calls /healthz on the API URL and fails the job if it does not return 200 within a minute. Use single revision mode in dev for simplicity, or multiple revision mode if you want to shift traffic gradually and keep the old revision ready. Record the run URL, the what-if summary and the revision name; together they are the deployment evidence.",
      },
      {
        heading: "Show Portal and CLI equivalents",
        body: "Pick one core operation and do it both ways. Assigning a role is a good choice. In the Portal, open the storage account, select Access control (IAM), then Add role assignment, choose Storage Blob Data Reader, select Managed identity as the member type, pick id-worker, and Review + assign. With the CLI it is one az role assignment create command with the principal ID, role name and scope.\n\nCompare the results with az role assignment list: both show the same principal, role and scope. Then remove the Portal-made assignment and let Bicep own it, because anything created by hand drifts from the code. The lesson is that the Portal, CLI and Bicep all call the same Azure Resource Manager API; they differ only in how repeatable and reviewable the change is.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Three ways to make the same change",
        columns: [
          { title: "Portal", points: ["Good for exploring and learning", "Visual check of what exists", "Hard to repeat exactly", "Leaves drift if code also manages it"] },
          { title: "Azure CLI", points: ["Scriptable and quick for one-offs", "Output can be saved as evidence", "Still imperative: order matters", "Ideal for checks and diagnostics"] },
          { title: "Bicep in a pipeline", points: ["Declarative desired state", "Reviewed in pull requests", "What-if before apply", "The source of truth for the capstone"] },
        ],
      },
    ],
    examples: [
      {
        title: "Create the deploy identity and its federated credential",
        explanation: "Run once, by someone with rights to create identities and role assignments. Prerequisites: Azure CLI signed in, the target resource group created, and the GitHub repository contoso/thumbs with an environment named dev. Evidence: the federated credential list shows the subject, and the workflow's azure/login step succeeds. Rollback: delete the identity, which removes its credential and role assignments stop applying. Add the conditioned RBAC Administrator role separately in the Portal or with a condition file.",
        code: {
          lang: "bash",
          code: "az group create -n rg-capstone-cicd -l westeurope --tags project=capstone\naz identity create -g rg-capstone-cicd -n id-gh-deploy\naz identity federated-credential create -g rg-capstone-cicd --identity-name id-gh-deploy \\\n  --name gh-dev --issuer https://token.actions.githubusercontent.com \\\n  --subject repo:contoso/thumbs:environment:dev --audiences api://AzureADTokenExchange\n\nPRINCIPAL=$(az identity show -g rg-capstone-cicd -n id-gh-deploy --query principalId -o tsv)\nRG_ID=$(az group show -n rg-capstone-dev --query id -o tsv)\naz role assignment create --assignee-object-id $PRINCIPAL --assignee-principal-type ServicePrincipal \\\n  --role Contributor --scope $RG_ID\naz identity show -g rg-capstone-cicd -n id-gh-deploy --query clientId -o tsv  # AZURE_CLIENT_ID variable",
        },
      },
      {
        title: "The release workflow, trimmed to its core",
        explanation: "The job runs in the dev environment so the federated credential's subject matches. It signs in, previews and deploys the Bicep, builds the image in the registry, updates the API, and smoke-tests it. The worker update is the same az containerapp update line with ca-worker. Evidence: a green run, a new revision name in the log, and a 200 from /healthz.",
        code: {
          lang: "yaml",
          code: "jobs:\n  deploy:\n    runs-on: ubuntu-latest\n    environment: dev\n    permissions: { id-token: write, contents: read }\n    steps:\n      - uses: actions/checkout@v4\n      - uses: azure/login@v2\n        with: { client-id: \"${{ vars.AZURE_CLIENT_ID }}\", tenant-id: \"${{ vars.AZURE_TENANT_ID }}\", subscription-id: \"${{ vars.AZURE_SUBSCRIPTION_ID }}\" }\n      - run: az deployment group what-if -g rg-capstone-dev -f infra/main.bicep -p infra/dev.bicepparam\n      - run: az deployment group create -g rg-capstone-dev -f infra/main.bicep -p infra/dev.bicepparam\n      - run: az acr build -r $ACR -t api:${{ github.sha }} ./api\n      - run: az containerapp update -g rg-capstone-dev -n ca-api --image $ACR.azurecr.io/api:${{ github.sha }}\n      - run: curl -fsS --retry 5 --retry-delay 10 https://$API_FQDN/healthz",
        },
      },
    ],
    cheatSheet: [
      "Preview: az deployment group what-if -g RG -f infra/main.bicep -p infra/dev.bicepparam",
      "Federated subject for an environment: repo:ORG/REPO:environment:ENV",
      "Workflow needs permissions id-token: write for OIDC sign-in.",
      "Deploy identity: Contributor + conditioned Role Based Access Control Administrator on one resource group.",
      "App identity selection: set AZURE_CLIENT_ID to the user-assigned identity's client ID.",
      "Storage defaults: allowSharedKeyAccess false, minimumTlsVersion TLS1_2; registry adminUserEnabled false.",
      "Tag images with the commit SHA, never only latest, so rollback has a target.",
      "Role assignments can take a few minutes to apply; retry before you debug a 403.",
    ],
    quiz: [
      {
        q: "The azure/login step fails with an error saying no matching federated identity record was found. What is the most likely cause?",
        options: ["The subscription has no budget", "The workflow's subject (branch or environment) differs from the credential's subject", "The Bicep file has a syntax error", "Contributor is missing on the resource group"],
        answer: 1,
        why: "Entra matches issuer, subject and audience exactly, so a job running outside the dev environment presents a different subject.",
      },
      {
        q: "Why tag images with the commit SHA?",
        options: ["Registries reject the latest tag", "It makes the image smaller", "Each revision points to an exact, repeatable image you can roll back to", "Container Apps requires it"],
        answer: 2,
        why: "A unique, immutable tag ties a revision to one commit, which makes rollback and audit simple.",
      },
      {
        q: "Which value belongs in a Container Apps secret rather than a plain variable?",
        options: ["APPLICATIONINSIGHTS_CONNECTION_STRING", "AZURE_CLIENT_ID", "STORAGE_ACCOUNT_URL", "QUEUE_NAME"],
        answer: 0,
        why: "The connection string allows sending telemetry to your resource; the others are identifiers that grant nothing alone.",
      },
      {
        q: "How does Bicep know to create the storage account before the container app?",
        options: ["Files are deployed alphabetically", "You must always add dependsOn", "The app references the storage module's output, which creates an implicit dependency", "Azure creates storage first by default"],
        answer: 2,
        why: "Referencing another resource's property or a module output makes Bicep order the deployment automatically.",
      },
      {
        q: "You added a role in the Portal that Bicep also defines. What should you do?",
        options: ["Keep both for safety", "Remove the manual one and let Bicep own it", "Delete the Bicep definition", "Convert it to Owner"],
        answer: 1,
        why: "One source of truth avoids drift and duplicate or conflicting assignments.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Do one core operation in the Portal and then with the CLI: assign Storage Blob Data Reader on the uploads container to id-worker. Show that both produce the same assignment, then remove the manual one.",
        hint: "The container scope is the storage account ID followed by /blobServices/default/containers/uploads.",
        solution: "Portal: storage account > Containers > uploads > Access Control (IAM) > Add role assignment.\nCLI:\nSCOPE=$(az storage account show -n $ST -g rg-capstone-dev --query id -o tsv)/blobServices/default/containers/uploads\naz role assignment create --assignee-object-id $WORKER_PID --assignee-principal-type ServicePrincipal --role \"Storage Blob Data Reader\" --scope $SCOPE\naz role assignment list --scope $SCOPE -o table\naz role assignment delete --assignee $WORKER_PID --role \"Storage Blob Data Reader\" --scope $SCOPE",
      },
      {
        level: "medium",
        task: "Write storage.bicep with a StorageV2 LRS account, shared keys off, the uploads and results containers, the jobs queue, and outputs for the blob endpoint and account name.",
        hint: "Containers are children of blobServices/default; queues are children of queueServices/default.",
        solution: "param location string\nparam name string\nresource st 'Microsoft.Storage/storageAccounts@2023-05-01' = { name: name, location: location, kind: 'StorageV2', sku: { name: 'Standard_LRS' }, properties: { allowSharedKeyAccess: false, minimumTlsVersion: 'TLS1_2' } }\nresource blobs 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = { parent: st, name: 'default' }\nresource up 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = { parent: blobs, name: 'uploads' }\nresource res 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = { parent: blobs, name: 'results' }\nresource qs 'Microsoft.Storage/storageAccounts/queueServices@2023-05-01' = { parent: st, name: 'default' }\nresource q 'Microsoft.Storage/storageAccounts/queueServices/queues@2023-05-01' = { parent: qs, name: 'jobs' }\noutput blobEndpoint string = st.properties.primaryEndpoints.blob\noutput accountName string = st.name",
      },
      {
        level: "hard",
        task: "Deploy the full stack from the pipeline, then prove least privilege: list every role assignment in the resource group and show it matches your design table with nothing extra.",
        hint: "List by scope with --include-inherited off, and compare principal IDs with your identity outputs.",
        solution: "az deployment group show -g rg-capstone-dev -n main --query properties.outputs\naz role assignment list -g rg-capstone-dev --all \\\n  --query \"[].{who:principalName, role:roleDefinitionName, scope:scope}\" -o table\n# Expected rows: id-api blob contributor (uploads) and queue sender;\n# id-worker blob reader (uploads), blob contributor (results), queue processor;\n# AcrPull for both on the registry; id-gh-deploy Contributor + RBAC Admin on the group.\n# Any extra row: remove it from Bicep, redeploy, and re-run the list.",
      },
    ],
    faq: [
      { q: "Why a managed identity for GitHub instead of an app registration?", a: "Both can hold federated credentials. A user-assigned managed identity is an Azure resource you can manage with Bicep and RBAC, and it needs no Entra app admin rights. An app registration also works." },
      { q: "Can I use Azure Pipelines instead of GitHub Actions?", a: "Yes. Create an Azure Resource Manager service connection that uses workload identity federation, and keep the same Bicep and CLI steps." },
      { q: "Should I use Terraform instead of Bicep?", a: "Either works. The capstone uses Bicep because it needs no state file and maps directly to Azure Resource Manager. Terraform suits teams that manage several clouds." },
      { q: "Why does my app get 403 right after deploying?", a: "New role assignments can take a few minutes to take effect. Wait and retry; if it persists, check the role, scope and that AZURE_CLIENT_ID matches the identity that holds the role." },
    ],
  },

  "azure-cloud-capstone/azure-capstone-operate": {
    plain: [
      "Building something is half the job. Running it is the other half. In this final milestone you show that you can see what the system is doing, notice when it breaks, find out why, fix it, and then remove everything cleanly. You also write a short review of your own design.",
      "First you collect health evidence. Call the API's health endpoint, upload a test image and check that a thumbnail appears. Then look at the logs and metrics in Azure Monitor. Take screenshots or save command output with timestamps. This is your baseline: what normal looks like.",
      "Next you break something on purpose, in a way you can undo. For example, remove the worker's permission to read the queue, or deploy an image that returns errors. Then act as the on-call engineer: use a KQL query to spot the problem, read the error, and restore service by rolling back or putting the permission back.",
      "Then you practise recovery of data. Delete a test upload and get it back from soft delete. Time how long it takes and compare it with the RPO and RTO you wrote in the design. If you added PostgreSQL, you can also restore it to a point in time, which creates a new server.",
      "Finally you clean up and prove it. Delete the resource group, then check the items that live outside it. Write a one-page review using the five Well-Architected pillars. Note also that Microsoft certifications such as AZ-900, AZ-104 and AZ-305 are optional next steps if you want a formal credential.",
    ],
    deepDive: [
      {
        heading: "Show health and log evidence",
        body: "Good evidence answers three questions: is it up, is it working, and how do you know. Up: curl the /healthz endpoint and record the status and time. Working: upload a synthetic image and list the results container to show the thumbnail. How you know: open Application Insights and show request counts and failures, and show the container apps' console logs in Log Analytics.\n\nStore the commands and outputs in docs/evidence.md. Useful commands include az containerapp revision list to show the active revision, az containerapp logs show with --follow to stream logs, and az monitor app-insights query or the Logs page in the Portal for KQL. Note the Log Analytics table names you see, because Container Apps can send console logs to either a legacy custom table or a diagnostic-settings table depending on how the environment was configured.",
        bullets: ["Up: /healthz returns 200", "Working: thumbnail appears in results", "Telemetry: AppRequests and AppDependencies show traffic", "Logs: console output from both apps", "Every item timestamped"],
      },
      {
        heading: "Diagnose an injected failure",
        body: "Pick a fault that teaches something and is easy to undo. A strong choice is to remove the worker's Storage Queue Data Message Processor assignment. Uploads still succeed, so the API looks healthy, but thumbnails stop appearing. That mirrors real incidents where the front end is green and the back end is quietly stuck.\n\nWork like an on-call engineer. Start with symptoms: queue length grows, results stop. Check the worker's logs: the SDK reports 403 with error code AuthorizationPermissionMismatch. Check AppDependencies in KQL for failed calls to the queue. Form a hypothesis, then confirm with az role assignment list for the worker's principal. Fix by redeploying Bicep, which restores the assignment, rather than adding it by hand. Record detection time, diagnosis time and fix time.",
        visual: {
          type: "flow",
          title: "Triage of the stuck worker",
          steps: [
            { label: "Symptom", detail: "Uploads OK, no thumbnails, queue length rising" },
            { label: "Logs", detail: "Worker shows 403 AuthorizationPermissionMismatch" },
            { label: "Telemetry", detail: "AppDependencies: failed queue calls since 14:05" },
            { label: "Confirm", detail: "Worker identity lacks the queue processor role" },
            { label: "Fix", detail: "Redeploy Bicep; backlog drains within minutes" },
          ],
        },
      },
      {
        heading: "Restore or roll back",
        body: "Code faults are fixed by rollback. In multiple revision mode, move 100 percent of traffic back to the previous healthy revision with az containerapp ingress traffic set, then deactivate the bad one. In single revision mode, run az containerapp update with the previous image tag. Either way, also revert the commit so the pipeline does not redeploy the bad image.\n\nData faults are fixed by restore. With blob soft delete on, a deleted blob can be undeleted within the retention period; with versioning on, you can promote an earlier version of an overwritten blob. Time both and compare with your RPO and RTO. If you added PostgreSQL, a point-in-time restore creates a new server; you then repoint the app's settings, which is part of your RTO.",
        bullets: ["Rollback: traffic to last good revision, then revert in Git", "Restore: undelete blob or promote previous version", "PostgreSQL restore makes a new server; update settings", "Write down actual times next to targets"],
      },
      {
        heading: "Verify cleanup",
        body: "Delete rg-capstone-dev with az group delete and wait for it to finish. Then verify, do not assume. az group exists should print false. az resource list --tag project=capstone should return an empty list. Delete the deploy identity's resource group, the budget, and the GitHub environment and variables.\n\nCheck the soft-delete leftovers. A deleted Log Analytics workspace can be recovered for a period and can be permanently deleted with the force option if you need the name back. A Key Vault, if you added one, stays in a soft-deleted state and may need purging. Finally, check Cost Management a day later: charges should stop. Save the outputs of every check in the evidence file; this is the proof that the cleanup is complete.",
      },
      {
        heading: "Write the design review",
        body: "Use the Azure Well-Architected Framework's five pillars as headings: reliability, security, cost optimisation, operational excellence and performance efficiency. Under each, write what you planned, what happened, and one change you would make next. Use your evidence, not memory: the measured RTO, the incident timeline, the actual spend.\n\nKeep it to one or two pages. A reviewer should see trade-offs, such as accepting single-region LRS for a lab while naming zone-redundant storage and private endpoints for production. End with optional next steps. Microsoft's AZ-900 (Azure Fundamentals), AZ-104 (Azure Administrator Associate) and AZ-305 (Azure Solutions Architect Expert, which requires the Administrator certification) cover this ground. Exam objectives change, so read the current study guide on Microsoft Learn credentials before you book.",
        visual: {
          type: "tree",
          title: "Design review outline",
          root: "Capstone review",
          children: [
            { label: "Reliability", children: ["Measured RTO vs 2h target", "Single region accepted for lab"] },
            { label: "Security", children: ["No keys or secrets", "Role table matched deployed roles"] },
            { label: "Cost optimisation", children: ["Actual spend vs budget", "Scale to zero for idle apps"] },
            { label: "Operational excellence", children: ["Pipeline, what-if, evidence", "Incident timeline"] },
            { label: "Performance efficiency", children: ["p95 latency under load", "Worker scale rule"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Rolling back a bad API revision",
        actors: ["Engineer", "Azure CLI", "Container Apps", "Application Insights"],
        messages: [
          { from: 3, to: 0, label: "Alert: failure rate above 5% on ca-api" },
          { from: 0, to: 1, label: "az containerapp revision list" },
          { from: 1, to: 2, label: "Read revisions and traffic weights" },
          { from: 0, to: 1, label: "Traffic set: previous revision 100%" },
          { from: 1, to: 2, label: "Apply new traffic weights" },
          { from: 3, to: 0, label: "Failure rate back to 0% within minutes" },
        ],
      },
    ],
    examples: [
      {
        title: "Injected failure, detection and fix with timings",
        explanation: "Prerequisites: the stack is deployed and healthy, and you have captured a baseline. Steps: remove the worker's queue role, upload three synthetic images, wait, then diagnose. Evidence: the queue length grows, the worker logs show 403, and the KQL query below shows failed dependency calls. Fix: rerun the pipeline, which recreates the role assignment. Rollback if anything goes wrong: rerun the pipeline again; Bicep is the source of truth.",
        code: {
          lang: "bash",
          code: "# Inject (14:05)\naz role assignment delete --assignee $WORKER_PID --role \"Storage Queue Data Message Processor\" \\\n  --scope $QUEUE_SCOPE\n# Observe\naz storage message peek --account-name $ST --queue-name jobs --num-messages 5 --auth-mode login\naz containerapp logs show -g rg-capstone-dev -n ca-worker --tail 20\n# Confirm (KQL in Log Analytics):\n#   AppDependencies | where AppRoleName == \"ca-worker\" and Success == false\n#   | summarize count() by ResultCode, bin(TimeGenerated, 5m)\n# Fix (14:19): rerun the pipeline\ngh workflow run deploy.yml --ref main\naz role assignment list --assignee $WORKER_PID --all -o table",
        },
      },
      {
        title: "Restore a deleted upload, then clean up and prove it",
        explanation: "The first half shows data recovery within RPO: delete a blob, list deleted blobs, undelete it and time the restore. The second half is the verified cleanup. Expected evidence: the blob listed again, exists printing false, an empty resource list for the tag, and no leftover deploy identity group.",
        code: {
          lang: "bash",
          code: "az storage blob delete --account-name $ST -c uploads -n test-01.jpg --auth-mode login\naz storage blob list --account-name $ST -c uploads --include d --auth-mode login -o table\naz storage blob undelete --account-name $ST -c uploads -n test-01.jpg --auth-mode login\n# with versioning on, instead copy the latest previous version over the blob\n\n# Cleanup\naz group delete -n rg-capstone-dev --yes\naz group delete -n rg-capstone-cicd --yes\naz group exists -n rg-capstone-dev            # expect: false\naz resource list --tag project=capstone -o table  # expect: empty\naz consumption budget list -o table              # remove the lab budget if listed",
        },
      },
    ],
    cheatSheet: [
      "Baseline first: health 200, thumbnail created, request counts visible, all timestamped.",
      "Rollback code: az containerapp ingress traffic set -n ca-api -g RG --revision-weight GOOD_REVISION=100",
      "Restore data: az storage blob undelete within the soft-delete retention window.",
      "403 AuthorizationPermissionMismatch from Storage = missing data role, not a network fault.",
      "Cleanup proof: az group exists prints false and az resource list --tag project=capstone is empty.",
      "Review headings: reliability, security, cost optimisation, operational excellence, performance efficiency.",
      "Optional credentials: AZ-900, AZ-104, then AZ-305 (needs Azure Administrator Associate).",
    ],
    quiz: [
      {
        q: "Uploads succeed but thumbnails stop. The worker logs show 403 AuthorizationPermissionMismatch on the queue. What do you check first?",
        options: ["The API's ingress settings", "The worker identity's queue role assignment", "The registry's SKU", "The budget alert"],
        answer: 1,
        why: "That error means the caller is authenticated but lacks the data permission for the operation.",
      },
      {
        q: "A new API image returns 500 errors. What is the fastest safe recovery?",
        options: ["Delete the container app and redeploy everything", "Restore the storage account", "Send all traffic to the previous healthy revision", "Increase max replicas"],
        answer: 2,
        why: "Revisions are immutable, so shifting traffic back restores the last known good version in seconds.",
      },
      {
        q: "Which result proves the main resource group is deleted?",
        options: ["az group exists prints false", "The Portal page loads slowly", "The pipeline run fails", "The budget alert stops"],
        answer: 0,
        why: "az group exists checks directly and prints false once the group is gone.",
      },
      {
        q: "What does a point-in-time restore of Azure Database for PostgreSQL flexible server create?",
        options: ["A new database inside the same server", "A snapshot file in Blob Storage", "A read replica", "A new server that the app must be pointed at"],
        answer: 3,
        why: "Point-in-time restore creates a new server, so repointing the app is part of recovery time.",
      },
      {
        q: "Which certification requires the Azure Administrator Associate certification first?",
        options: ["AZ-900 Azure Fundamentals", "AZ-305 for Azure Solutions Architect Expert", "AZ-104 itself", "None of them"],
        answer: 1,
        why: "Microsoft Learn lists Azure Administrator Associate as the prerequisite for Azure Solutions Architect Expert.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Capture a health baseline: health status, one successful upload and thumbnail, the active revision, and request counts for the last hour.",
        hint: "Use curl, az storage blob list, az containerapp revision list and one KQL query.",
        solution: "date -u; curl -s -o /dev/null -w \"%{http_code}\\n\" https://$API_FQDN/healthz   # 200\ncurl -s -F file=@cat.jpg https://$API_FQDN/images\naz storage blob list --account-name $ST -c results --auth-mode login -o table\naz containerapp revision list -g rg-capstone-dev -n ca-api -o table\n# KQL: AppRequests | where TimeGenerated > ago(1h) | summarize count() by Success",
      },
      {
        level: "medium",
        task: "Inject a bad API image, detect it with the KQL query from this topic, roll back by revision, and record detection, diagnosis and recovery times.",
        hint: "Set the revision mode to multiple first so the old revision stays available.",
        solution: "az containerapp revision set-mode -g rg-capstone-dev -n ca-api --mode multiple\naz containerapp update -g rg-capstone-dev -n ca-api --image $ACR.azurecr.io/api:broken\n# Detect: failure_pct jumps in the AppRequests query\naz containerapp revision list -g rg-capstone-dev -n ca-api -o table\naz containerapp ingress traffic set -g rg-capstone-dev -n ca-api --revision-weight <good-rev>=100\n# Record: injected 10:00, detected 10:04, rolled back 10:07. Revert the commit in Git.",
      },
      {
        level: "hard",
        task: "Finish the capstone: perform a timed blob restore, delete everything, verify every line of your teardown inventory, and write the five-pillar review with measured numbers.",
        hint: "Use the inventory from the design milestone as your checklist. A day later, check Cost Management.",
        solution: "1. Delete and undelete a blob; record the time against RPO 24h / RTO 2h.\n2. az group delete for rg-capstone-dev and rg-capstone-cicd.\n3. az group exists (false); az resource list --tag project=capstone (empty).\n4. Remove budget, GitHub environment, local images; check deleted workspaces.\n5. Review: reliability (measured RTO), security (roles matched table, no keys),\n   cost (actual vs budget), operations (incident timeline), performance (p95).\n6. Next steps: zone redundancy, private endpoints, PostgreSQL and Service Bus,\n   and optionally AZ-104 then AZ-305.",
      },
    ],
    faq: [
      { q: "Do I need a certification after this path?", a: "No. AZ-900, AZ-104 and AZ-305 are optional. They give a formal credential, and the capstone covers much of their ground, but check the current study guide on Microsoft Learn because objectives change." },
      { q: "Which certification should I take first?", a: "AZ-900 is a beginner exam on cloud concepts and Azure basics. AZ-104 is the hands-on administrator exam. AZ-305 is the architect exam and requires the Azure Administrator Associate certification." },
      { q: "Is it safe to break things on purpose?", a: "In your own lab subscription, yes, if each fault is reversible and the fix is a redeploy from code. Never inject faults into shared or production environments without an agreed plan." },
      { q: "Why do charges continue after I delete the resource group?", a: "Usage is often reported with a delay of up to a day or more. If charges continue beyond that, look for resources outside the group or soft-deleted items with retained data." },
    ],
  },
};

export default extra;
