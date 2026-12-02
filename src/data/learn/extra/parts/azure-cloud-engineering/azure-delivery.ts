import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-delivery/azure-bicep-first-deploy": {
    plain: [
      "Clicking through the Azure portal is a good way to learn, but it is hard to repeat exactly. Next month you will not remember every setting you chose. Infrastructure as code fixes that: you write the setup down in a file, keep it in Git, and let a tool build it the same way every time.",
      "Bicep is Microsoft's language for this. A Bicep file lists the resources you want, such as a storage account or a web app, and their settings. You do not write the steps to create them. Azure Resource Manager, the service behind every Azure change, reads the file and works out what to create or update.",
      "Parameters let one file serve many environments. The same template can build a small dev setup and a larger production setup by passing different values. Modules split a big file into smaller ones, and outputs pass useful values, such as a web address, back to you.",
      "Before you deploy, you can ask Azure for a preview called what-if. It lists what would be created, changed or deleted. Reading that list is the habit that stops most accidents.",
    ],
    deepDive: [
      {
        heading: "The parts of a Bicep file",
        body: "A Bicep file has a few kinds of statement. param declares an input, with an optional default and decorators such as @allowed, @minLength, @description and @secure for passwords, which keeps them out of logs. var holds a computed value, such as a name built from the environment. resource declares an Azure resource with a symbolic name, a type and an API version, for example Microsoft.Storage/storageAccounts@2023-05-01, then its properties. module deploys another Bicep file. output returns values. Functions help with names and locations: resourceGroup().location gives the group's region, and uniqueString(resourceGroup().id) gives a stable 13-character hash, handy for globally unique names. Editor support in VS Code, through the Bicep extension, checks types and property names as you type.",
        bullets: ["param: input, validated by decorators", "var: computed value", "resource: what to deploy, with API version", "module: another Bicep file", "output: value returned after deployment"],
      },
      {
        heading: "Modules and deployment scope",
        body: "A module is just another Bicep file called from the main one. Give each module one concern, such as storage, the app, or monitoring, with clear parameters and outputs. The main file then reads like a table of contents. Each deployment has a target scope. The default is a resource group, deployed with az deployment group create. A file that starts with targetScope = 'subscription' can create resource groups and then deploy modules into them by setting scope: rg on the module; you deploy that with az deployment sub create and a location for the deployment record. Shared modules can live in a private Bicep registry, and Microsoft publishes Azure Verified Modules, a set of tested modules for common resources, which are worth reading even if you write your own.",
        visual: {
          type: "tree",
          title: "A small Bicep project layout",
          root: "infra/",
          children: [
            { label: "main.bicep", children: ["Parameters for env and location", "Calls each module", "Outputs the app URL"] },
            { label: "modules/", children: ["storage.bicep", "app.bicep", "monitoring.bicep"] },
            { label: "dev.bicepparam", children: ["using './main.bicep'", "env = 'dev', small SKUs"] },
            { label: "prod.bicepparam", children: ["using './main.bicep'", "env = 'prod', zone-redundant SKUs"] },
          ],
        },
      },
      {
        heading: "How dependencies are worked out",
        body: "Resource Manager deploys resources in parallel unless one depends on another. In Bicep you rarely write the dependency yourself. When the web app's settings mention st.name or st.properties.primaryEndpoints.blob, Bicep sees the reference and makes the app wait for the storage account. The same happens when the main file passes a module output into another module. Child resources use the parent property, for example a blob container whose parent is the blob service. To use something that already exists, declare it with the existing keyword: Bicep reads it but never changes it. dependsOn is for the rare case where order matters but no property is referenced. Too many manual dependsOn entries slow deployments and usually mean a reference is missing.",
        bullets: ["Reference a property: implicit dependency", "parent: for child resources", "existing: read, never modify", "dependsOn: only when no reference exists"],
      },
      {
        heading: "What-if and deployment modes",
        body: "az deployment group what-if sends your template to Resource Manager and returns a list of changes without applying them. Each resource is marked Create, Modify, Delete, NoChange, Ignore or Deploy, and Modify shows the property-level difference, such as a SKU going from Standard_LRS to Standard_ZRS. Some results are noise, for example properties Azure fills in itself, so read with care rather than trusting a short list blindly. The default deployment mode is incremental: resources in the template are created or updated, and anything else in the resource group is left alone. Complete mode deletes resources that are not in the template, which is powerful and dangerous. For managed deletion, deployment stacks are the newer option. Add --confirm-with-what-if to az deployment group create to see the preview and answer yes before it runs.",
      },
      {
        heading: "Troubleshooting and rollback",
        body: "If a deployment fails, look at the deployment record. The portal shows it under the resource group's Deployments page, and az deployment operation group list shows each operation and its error. Common causes are a name already taken by someone else (storage account names are global), a property not valid for that API version, a missing resource provider registration, or a policy deny such as RequestDisallowedByPolicy, which needs the template changed or a policy exemption. Bicep has no separate state file: Azure itself is the record of what exists, so drift appears in what-if. To undo a bad change, redeploy the previous commit of the template. The --rollback-on-error flag redeploys the last successful deployment automatically when a new one fails, which helps, but only for resources the templates describe.",
        visual: {
          type: "flow",
          title: "Fixing a failed deployment",
          steps: [
            { label: "Read the error", detail: "Deployments page or deployment operation list" },
            { label: "Classify it", detail: "Name taken, invalid property, provider, policy" },
            { label: "Fix the template", detail: "Never patch by hand in the portal" },
            { label: "What-if again", detail: "Confirm only the intended change remains" },
            { label: "Redeploy", detail: "Or redeploy the last good commit to roll back" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Portal clicks, ARM JSON or Bicep",
        columns: [
          { title: "Portal", points: ["Good for exploring", "Hard to repeat exactly", "No review before change", "Drift is invisible"] },
          { title: "ARM JSON", points: ["Same engine as Bicep", "Verbose and hard to read", "Explicit dependsOn everywhere", "Still accepted by all tools"] },
          { title: "Bicep", points: ["Short, typed syntax", "Implicit dependencies", "Modules and parameter files", "Compiles to ARM JSON"] },
        ],
      },
    ],
    examples: [
      {
        title: "Main file using a storage module",
        explanation: "Prerequisites: Azure CLI with Bicep (az bicep install), and permission to create a resource group in a lab subscription. Step 1: save the storage example from the explainer as modules/storage.bicep. Step 2: write main.bicep below, which calls the module and passes its output into an output of its own. Step 3: create the group with az group create -n rg-bicep-lab -l westeurope. Step 4: run what-if; expect one Create for the storage account. Step 5: deploy. Evidence: az deployment group show -g rg-bicep-lab -n main --query properties.outputs returns the blob endpoint. Cleanup: az group delete -n rg-bicep-lab --yes.",
        code: {
          lang: "bicep",
          code: "@allowed(['dev', 'prod'])\nparam env string = 'dev'\n\nmodule storage 'modules/storage.bicep' = {\n  name: 'storage'\n  params: { env: env }\n}\n\noutput storageId string = storage.outputs.storageId\n\n// az deployment group what-if -g rg-bicep-lab -f main.bicep -p env=dev\n// az deployment group create -g rg-bicep-lab -f main.bicep -p env=dev",
        },
      },
      {
        title: "Catching a risky change with what-if",
        explanation: "A colleague changes the storage module so the SKU depends on a new parameter, but the production parameter file still passes the old value. Step 1: run what-if against production with prod.bicepparam. Step 2: the output shows Modify on the storage account with sku.name changing from Standard_ZRS to Standard_LRS, which would reduce redundancy. Step 3: stop, fix the parameter file, and run what-if again. Step 4: the storage account now shows NoChange and only the intended app setting shows Modify. Step 5: deploy. Nothing reached production that the team had not seen first.",
        code: {
          lang: "bash",
          code: "az deployment group what-if -g rg-shop-prod \\\n  -f infra/main.bicep -p infra/prod.bicepparam\n# ~ Microsoft.Storage/storageAccounts/stprod...\n#   ~ sku.name: \"Standard_ZRS\" => \"Standard_LRS\"\n# fix prod.bicepparam, then:\naz deployment group create -g rg-shop-prod \\\n  -f infra/main.bicep -p infra/prod.bicepparam --confirm-with-what-if",
        },
      },
    ],
    cheatSheet: [
      "Preview: az deployment group what-if -g RG -f main.bicep -p env=dev",
      "Deploy with a prompt: az deployment group create ... --confirm-with-what-if",
      "Subscription scope: targetScope = 'subscription' and az deployment sub create -l LOCATION",
      "Unique names: uniqueString(resourceGroup().id) gives a stable 13-character string",
      "Module output: moduleName.outputs.outputName",
      "Use @secure() for passwords and keys so they are not logged",
      "Default mode is incremental; complete mode deletes resources not in the template",
      "Compile and lint locally: az bicep build -f main.bicep",
    ],
    quiz: [
      {
        q: "Your app resource sets an app setting to st.properties.primaryEndpoints.blob. What does Bicep do?",
        options: ["Nothing; you must add dependsOn", "Deploys the app first", "Adds an implicit dependency so storage deploys first", "Fails because properties cannot be referenced"],
        answer: 2,
        why: "Referencing another resource's property creates the dependency automatically.",
      },
      {
        q: "Which deployment mode deletes resources in the resource group that are not in the template?",
        options: ["Complete", "Incremental", "What-if", "Validate"],
        answer: 0,
        why: "Complete mode makes the group match the template exactly; incremental leaves extra resources alone.",
      },
      {
        q: "What does what-if do?",
        options: ["Deploys to a temporary copy of the group", "Validates syntax only", "Rolls back the last deployment", "Lists creates, modifies and deletes without applying them"],
        answer: 3,
        why: "What-if asks Resource Manager to compare the template with what exists and reports the differences.",
      },
      {
        q: "How do you mark a parameter that holds a database password?",
        options: ["@allowed()", "@secure()", "@minLength(12)", "@metadata()"],
        answer: 1,
        why: "@secure() stops the value being logged or returned in deployment history.",
      },
      {
        q: "A deployment fails with RequestDisallowedByPolicy. What is the right fix?",
        options: ["Retry until it succeeds", "Create the resource by hand", "Change the template to meet the policy or request an exemption", "Switch to complete mode"],
        answer: 2,
        why: "An Azure Policy deny blocks the request; the template must comply or the policy owner must grant an exemption.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add an object parameter named tags to the storage template, with a default owner and cost centre, apply it to the storage account, and output the account name.",
        hint: "Parameters can be objects. Outputs can return resource properties such as name.",
        solution: "param tags object = {\n  owner: 'platform'\n  costCenter: 'lab'\n}\n// inside the storage resource:\n//   tags: tags\noutput storageName string = st.name",
      },
      {
        level: "medium",
        task: "Write a bicepparam file for dev and one for prod for the main template, then preview both with what-if.",
        hint: "A .bicepparam file starts with a using line that points at the template.",
        solution: "// dev.bicepparam\nusing './main.bicep'\nparam env = 'dev'\n\n// prod.bicepparam\nusing './main.bicep'\nparam env = 'prod'\n\n// az deployment group what-if -g rg-app-dev  -f main.bicep -p dev.bicepparam\n// az deployment group what-if -g rg-app-prod -f main.bicep -p prod.bicepparam",
      },
      {
        level: "hard",
        task: "Write a subscription-scoped main file that creates the resource group rg-app-ENV and deploys the storage module into it. Give the deploy command and cleanup.",
        hint: "Set targetScope, declare the resource group as a resource, and set scope on the module.",
        solution: "targetScope = 'subscription'\nparam env string\nresource rg 'Microsoft.Resources/resourceGroups@2024-03-01' = {\n  name: 'rg-app-${env}'\n  location: 'westeurope'\n}\nmodule storage 'modules/storage.bicep' = {\n  name: 'storage'\n  scope: rg\n  params: { env: env }\n}\n// az deployment sub create -l westeurope -f main.bicep -p env=dev; cleanup: az group delete -n rg-app-dev --yes",
      },
    ],
    faq: [
      {
        q: "Should I learn Bicep or Terraform?",
        a: "Bicep if you only target Azure and want no state file to manage. Terraform if you deploy to several clouds or your team already uses it. The concepts carry over either way.",
      },
      {
        q: "Does Bicep keep a state file like Terraform?",
        a: "No. Azure Resource Manager is the source of truth, and what-if compares your template with the live resources each time.",
      },
      {
        q: "Can I convert an existing resource group into Bicep?",
        a: "Yes, as a starting point. Export the template from the portal or use az bicep decompile on ARM JSON, then clean up names, parameters and hard-coded values by hand.",
      },
      {
        q: "Does deploying the same template twice create duplicates?",
        a: "No. Deployments are idempotent: resources with the same name and type are updated to match, and unchanged ones are left as they are.",
      },
    ],
  },

  "azure-delivery/azure-oidc-ci-cd": {
    plain: [
      "To deploy to Azure, your pipeline must sign in. The old way was to create a client secret, a long password for an app, and paste it into the pipeline's secret store. Secrets leak, expire at bad moments, and are hard to rotate.",
      "Workload identity federation removes the secret. GitHub Actions and Azure Pipelines can each hand out short-lived, signed tokens that say which repository and environment a job belongs to. You tell Microsoft Entra ID to trust tokens with exactly that description. When they match, Entra ID gives the job an Azure access token for a few minutes.",
      "The identity still needs permission, and it should get as little as possible. A deploy identity for production might be Contributor on one resource group, nothing more. Dev gets its own identity on its own group.",
      "Finally, protect production in the pipeline tool itself. A GitHub environment or an Azure Pipelines environment can require a person to approve before the job runs. Because the trust is tied to that environment, a job that skips the approval cannot get a token.",
    ],
    deepDive: [
      {
        heading: "What Entra ID checks",
        body: "A federated credential has three values that must match the incoming token. The issuer is who signed it: https://token.actions.githubusercontent.com for GitHub Actions, or an Azure DevOps issuer URL for Azure Pipelines. The subject says which workload is asking. For GitHub it looks like repo:contoso/shop:ref:refs/heads/main for a branch, repo:contoso/shop:environment:production when the job uses an environment, or repo:contoso/shop:pull_request for pull requests. The audience is api://AzureADTokenExchange. Matching is exact, so a job on a different branch or environment is refused with AADSTS700213, no matching federated identity record. You can put the credential on an app registration or on a user-assigned managed identity. Each one holds up to 20 federated credentials, so plan one per environment, not one per branch.",
        visual: {
          type: "layers",
          title: "Layers of trust for one deploy job",
          layers: [
            { label: "GitHub environment rules", detail: "Required reviewers, allowed branches" },
            { label: "OIDC token claims", detail: "Issuer, subject, audience" },
            { label: "Federated credential", detail: "Exact match on the identity in Entra ID" },
            { label: "Azure role assignment", detail: "Contributor on rg-shop-prod only" },
            { label: "Azure Policy", detail: "Still applies to whatever is deployed" },
          ],
        },
      },
      {
        heading: "Setting it up step by step",
        body: "Prerequisites: a repository, a subscription where you can assign roles, and the Azure CLI. Step 1: create a user-assigned managed identity, or an app registration with a service principal, for each environment. Step 2: add a federated credential with the issuer, the subject for the environment and the audience. Step 3: assign a role on the target resource group. Step 4: store the client ID, tenant ID and subscription ID as repository or environment variables; they are identifiers, not secrets. Step 5: in the workflow, set permissions id-token: write and use azure/login@v2 with those three values. Evidence: the login step prints the subscription it connected to, and the Entra ID sign-in logs for service principals show a successful federated sign-in. Rollback: delete the federated credential to cut off access at once.",
        bullets: ["One identity per environment", "Variables, not secrets, for IDs", "permissions: id-token: write", "Delete the credential to revoke"],
      },
      {
        heading: "Scoping the deploy identity",
        body: "Least privilege means the role, the scope and the identity all fit the job. Contributor on one resource group lets the pipeline create and change resources there but not grant access. If your Bicep also creates role assignments, for example giving the app's managed identity read access to storage, Contributor is not enough. Avoid jumping to Owner or User Access Administrator. Use Role Based Access Control Administrator with a condition that limits which roles it may assign and to which principal types, or have a platform team create those assignments separately. Keep dev and prod identities apart so a compromised dev workflow cannot touch production. Review role assignments for these identities regularly, and remove ones that are no longer used.",
        bullets: ["Contributor: create and change, not grant access", "RBAC Administrator with conditions: limited role assignment", "Avoid Owner on subscriptions", "Separate identity and scope per environment"],
      },
      {
        heading: "Protected environments",
        body: "In GitHub, an environment such as production can require named reviewers, enforce a wait timer, and restrict which branches may deploy to it. A job that names the environment pauses until a reviewer approves. Because the federated subject is repo:OWNER/REPO:environment:production, only jobs that went through that gate can get a token. Availability of these protection rules for private repositories depends on your GitHub plan, so check before relying on them. In Azure Pipelines, an environment can have approvals and checks, such as a manual approval, business hours or a required template, and service connections can be restricted to selected pipelines. The service connection type to choose is Azure Resource Manager with workload identity federation, which Azure DevOps can create for you with the matching federated credential.",
      },
      {
        heading: "Bicep or Terraform from the pipeline",
        body: "Both work with OIDC. With Bicep, the job runs az deployment group create after azure/login, and Azure is the only record of state. With Terraform, the azurerm provider supports OIDC with use_oidc = true, or the ARM_USE_OIDC environment variable, and the job needs id-token: write too. Terraform also needs a state file, commonly in a storage account through the azurerm backend, and the deploy identity needs data access to that container. Terraform's plan is similar to what-if, but it compares against state rather than live resources, which is why it catches drift only after a refresh. Choose based on your team and estate, not on the login method.",
        visual: {
          type: "compare",
          title: "Bicep or Terraform for Azure delivery",
          columns: [
            { title: "Bicep", points: ["Azure only", "No state file", "New Azure features usable right away", "Preview with what-if"] },
            { title: "Terraform", points: ["Many clouds and SaaS providers", "State file to store and lock", "Large module ecosystem", "Preview with terraform plan"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Subject claims for one repository",
        root: "repo:contoso/shop",
        children: [
          { label: ":ref:refs/heads/main", children: ["Jobs on main without an environment"] },
          { label: ":environment:staging", children: ["Jobs that use the staging environment"] },
          { label: ":environment:production", children: ["Jobs approved for production"] },
          { label: ":pull_request", children: ["Pull request jobs; give read-only or no access"] },
        ],
      },
    ],
    examples: [
      {
        title: "Create a production deploy identity with the CLI",
        explanation: "Prerequisites: rights to create a managed identity and assign roles on rg-shop-prod. Step 1: create the identity. Step 2: add a federated credential for the production environment of contoso/shop. Step 3: assign Contributor on the resource group only. Step 4: copy the client ID into the production environment's variables as AZURE_CLIENT_ID. Evidence: az role assignment list for the principal shows exactly one assignment, at the resource group scope. Rollback: az identity federated-credential delete removes the trust immediately; deleting the identity removes everything.",
        code: {
          lang: "bash",
          code: "az identity create -g rg-identities -n id-deploy-prod\naz identity federated-credential create -g rg-identities \\\n  --identity-name id-deploy-prod --name github-production \\\n  --issuer https://token.actions.githubusercontent.com \\\n  --subject repo:contoso/shop:environment:production \\\n  --audiences api://AzureADTokenExchange\nPID=$(az identity show -g rg-identities -n id-deploy-prod --query principalId -o tsv)\naz role assignment create --assignee-object-id \"$PID\" \\\n  --assignee-principal-type ServicePrincipal --role Contributor \\\n  --scope /subscriptions/<subscription-id>/resourceGroups/rg-shop-prod\naz identity show -g rg-identities -n id-deploy-prod --query clientId -o tsv",
        },
      },
      {
        title: "The same deployment from Azure Pipelines",
        explanation: "Step 1: in Project settings, create an Azure Resource Manager service connection named sc-shop-prod using workload identity federation, scoped to rg-shop-prod. Azure DevOps creates the identity and federated credential, or you can point it at an existing one. Step 2: create an environment called production and add an approval check. Step 3: use a deployment job so the approval applies. Evidence: the run pauses for approval, then the AzureCLI task logs in without any secret and the deployment appears in the resource group's history. Rollback: re-run the pipeline for the previous commit.",
        code: {
          lang: "yaml",
          code: "trigger: [main]\njobs:\n- deployment: deploy\n  environment: production\n  strategy:\n    runOnce:\n      deploy:\n        steps:\n        - checkout: self\n        - task: AzureCLI@2\n          inputs:\n            azureSubscription: sc-shop-prod\n            scriptType: bash\n            scriptLocation: inlineScript\n            inlineScript: az deployment group create -g rg-shop-prod -f infra/main.bicep -p infra/prod.bicepparam",
        },
      },
    ],
    cheatSheet: [
      "GitHub issuer: https://token.actions.githubusercontent.com; audience: api://AzureADTokenExchange",
      "Environment subject: repo:OWNER/REPO:environment:NAME",
      "Workflow needs permissions: id-token: write",
      "azure/login@v2 takes client-id, tenant-id and subscription-id; no secret",
      "AADSTS700213 means the subject or issuer does not match any federated credential",
      "Up to 20 federated credentials per app registration or managed identity",
      "Deploy role: Contributor on one resource group; role assignments need a constrained admin role",
      "Terraform: use_oidc = true (or ARM_USE_OIDC=true) plus a remote state backend",
    ],
    quiz: [
      {
        q: "Which workflow permission must be set for GitHub Actions to request an OIDC token?",
        options: ["contents: write", "actions: read", "id-token: write", "deployments: write"],
        answer: 2,
        why: "Without id-token: write the job cannot ask GitHub's issuer for a token.",
      },
      {
        q: "Login fails with AADSTS700213. What is the most likely cause?",
        options: ["The subject in the token does not match the federated credential", "The subscription has no budget", "The client ID is a secret and was masked", "The resource group is locked"],
        answer: 0,
        why: "That error means no federated credential matched the token's issuer and subject.",
      },
      {
        q: "Your Bicep creates a role assignment for the app's managed identity. The deploy identity has Contributor. What happens?",
        options: ["It works because Contributor includes everything", "It works only in complete mode", "Bicep skips role assignments", "It fails because Contributor cannot write role assignments"],
        answer: 3,
        why: "Contributor excludes Microsoft.Authorization write actions, so granting access needs another role.",
      },
      {
        q: "Why tie the production federated credential to an environment subject rather than the main branch?",
        options: ["Branch subjects are not supported", "Only jobs that passed the environment's approval rules can get a token", "Environment tokens last longer", "It lets pull requests deploy"],
        answer: 1,
        why: "The environment subject only appears on jobs running in that protected environment.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the subject strings for three cases in repository fabrikam/api: jobs on the main branch, jobs in the staging environment, and pull request jobs.",
        hint: "All start with repo:OWNER/REPO, followed by the context.",
        solution: "repo:fabrikam/api:ref:refs/heads/main\nrepo:fabrikam/api:environment:staging\nrepo:fabrikam/api:pull_request",
      },
      {
        level: "medium",
        task: "Turn a workflow that logs in with a client secret into one that uses OIDC. List each change.",
        hint: "Look at permissions, the login step inputs and what to delete afterwards.",
        solution: "1. Add a federated credential for the job's subject on the identity\n2. Add permissions: { id-token: write, contents: read }\n3. Replace creds: ${{ secrets.AZURE_CREDENTIALS }} with\n   client-id, tenant-id, subscription-id from vars\n4. Run the workflow and confirm login succeeds\n5. Delete the client secret in Entra ID and the GitHub secret",
      },
      {
        level: "hard",
        task: "Design identities and permissions for a repo that deploys app resources to dev and prod, where prod Bicep also assigns Storage Blob Data Reader to the app's identity. Include how pull requests are handled.",
        hint: "Separate identities, constrained role assignment rights, and nothing for pull requests.",
        solution: "id-deploy-dev: subject environment:dev, Contributor on rg-app-dev\nid-deploy-prod: subject environment:production,\n  Contributor on rg-app-prod plus Role Based Access Control Administrator\n  on rg-app-prod with a condition: may assign only Storage Blob Data Reader\n  to principals of type ServicePrincipal\nproduction environment: required reviewers, main branch only\nPull requests: no federated credential, so they cannot log in;\n  run what-if in a separate read-only identity if needed (Reader)",
      },
    ],
    faq: [
      {
        q: "Are the client ID and tenant ID secrets?",
        a: "No. They identify the app and directory but cannot be used to sign in on their own. Storing them as variables is fine.",
      },
      {
        q: "Should I use an app registration or a managed identity for federation?",
        a: "Both work. A user-assigned managed identity is an Azure resource you can manage with Bicep and RBAC, while an app registration lives only in Entra ID and needs directory permissions to create.",
      },
      {
        q: "Can one federated credential cover all branches?",
        a: "Standard federated credentials need an exact subject match. Prefer environment subjects, which give one stable value per deployment target, rather than trying to match many branches.",
      },
    ],
  },

  "azure-delivery/azure-progressive-release": {
    plain: [
      "Most outages start with a change. A progressive release makes changes smaller and safer. You build your app once, test that exact build in each environment, then give it to a few real users before everyone. If something looks wrong, you switch back quickly.",
      "Azure gives you two common tools for this. Azure Container Apps keeps each version of your app as a revision, and you can split traffic between revisions by percentage. Azure App Service has deployment slots: a staging copy of your app that you can swap with production in one step.",
      "Checks decide when to move forward. Health checks tell Azure whether an instance is ready. Smoke tests call the most important pages or API routes. Metrics such as error rate and response time tell you if real users are happy.",
      "The database is the tricky part. If the new version changes the schema in a way the old version cannot handle, you cannot go back. So schema changes are split into small, safe steps spread across releases.",
    ],
    deepDive: [
      {
        heading: "Build once, promote everywhere",
        body: "The build pipeline creates the container image a single time, tags it with the commit SHA, and pushes it to Azure Container Registry. From then on every environment deploys that image by digest, the sha256 value that identifies its exact contents. What changes between environments is configuration: environment variables, Key Vault references, connection settings and scale rules. This is what makes testing meaningful, because the bits that passed staging are the bits production runs. If you keep separate registries per environment, copy the image with az acr import rather than rebuilding. Avoid moving tags such as latest in deployments; a tag can point at a new image tomorrow, while a digest cannot. Record the digest in the release notes or deployment output so you know exactly what to roll back to.",
        bullets: ["Tag with the commit SHA, deploy by digest", "Configuration differs; the image does not", "az acr import to copy between registries", "Record the running digest for rollback"],
      },
      {
        heading: "Container Apps revisions and traffic splitting",
        body: "Each change to a Container App's template, such as a new image, creates a revision named app--suffix. In single revision mode, the default, the new revision replaces the old one once it is ready. For canary releases switch to multiple revision mode, where several revisions stay active and ingress splits traffic by weight. Important detail: if traffic is assigned to the latest revision, a new revision receives all traffic as soon as it is ready. So first pin traffic to the current revision by name, then deploy, and the new revision starts at 0 percent. Labels give a revision its own stable URL, which is ideal for smoke tests before any users see it. Readiness probes stop traffic reaching replicas that are not ready, and startup probes give slow apps time to boot.",
        visual: {
          type: "sequence",
          title: "Canary with Container Apps revisions",
          actors: ["Pipeline", "Container App", "Revision v42", "Monitoring"],
          messages: [
            { from: 0, to: 1, label: "Pin 100 percent to v41, deploy image as v42" },
            { from: 1, to: 2, label: "Start v42 at 0 percent, label staging" },
            { from: 0, to: 2, label: "Smoke tests on the label URL" },
            { from: 0, to: 1, label: "Shift 10 percent to v42" },
            { from: 3, to: 0, label: "Error rate and latency stay normal" },
            { from: 0, to: 1, label: "Shift 100 percent, deactivate v41 later" },
          ],
        },
      },
      {
        heading: "App Service deployment slots",
        body: "Deployment slots are available on Standard tier and above. A slot such as staging is a full live app with its own host name. You deploy to staging, test it, then swap. During a swap, App Service applies production's settings to the staging instances, waits for them to warm up by calling the site (or a path you set with WEBSITE_SWAP_WARMUP_PING_PATH), and then switches routing, so users see no cold start. Settings marked as deployment slot settings stay with their slot, which is how production keeps its own connection strings. Swap with preview pauses after applying settings so you can test before finishing. To roll back, swap again: the previous version is still sitting in the staging slot. You can also route a percentage of production traffic to a slot for a gentle canary.",
        bullets: ["Standard tier or higher", "Mark environment-specific settings as slot settings", "Warm-up runs before routing switches", "Rollback: swap again"],
      },
      {
        heading: "Health gates and smoke tests",
        body: "A gate is a check that must pass before the release moves on. Use three layers. Platform health checks, such as Container Apps probes or the App Service health check path, keep broken instances out of rotation automatically. Smoke tests are a few fast scripted calls after deploy: the health endpoint, a sign-in, one read and one write with synthetic data. Metric gates compare the new version with the old during a short soak period, for example five-xx error rate below 1 percent and p95 latency within 20 percent of the baseline for ten minutes, using Application Insights or Azure Monitor. Write the thresholds down before the release, so the decision is not made in the heat of the moment. Any failed gate means stop and shift traffic back.",
        visual: {
          type: "cycle",
          title: "Shift, watch, decide",
          steps: [
            { label: "Shift a slice", detail: "0, 10, 50, 100 percent" },
            { label: "Soak", detail: "Wait a fixed period under real traffic" },
            { label: "Compare", detail: "Errors and latency against the old version" },
            { label: "Decide", detail: "Continue, hold, or roll back" },
          ],
        },
      },
      {
        heading: "Migrations and rollback",
        body: "Application rollback is only fast if the database still works with the old code. Use expand and contract. Expand: add new tables or nullable columns in a migration that the old code ignores, and run it before shifting traffic, for example as a Container Apps job or a pipeline step. Release code that writes both old and new shapes and reads the new one. Backfill existing rows in batches. Contract: once no running version uses the old column, drop it in a later release. Never rename or drop in the same release that starts using the new shape. With this discipline, rollback is a traffic change that takes seconds. When a release has already changed data in a way the old code cannot read, rolling forward with a fix is often safer than rolling back.",
        bullets: ["Expand first, in its own step", "Old and new code must both work with the schema", "Backfill in batches", "Contract in a later release"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Renaming a column with expand and contract",
        steps: [
          { label: "Release 1: expand", detail: "Add account_id, nullable" },
          { label: "Release 2: dual write", detail: "Write both columns, read account_id" },
          { label: "Backfill", detail: "Copy customer_id to account_id in batches" },
          { label: "Release 3: contract", detail: "Stop writing customer_id, then drop it" },
        ],
      },
    ],
    examples: [
      {
        title: "A canary release on Container Apps",
        explanation: "Prerequisites: a Container App named api in rg-shop-prod with ingress enabled, currently running revision api--v41, and an image already in the registry. Step 1: switch to multiple revision mode and pin traffic to v41 by name. Step 2: deploy the new image by digest with revision suffix v42; it starts at 0 percent. Step 3: add a label and run smoke tests against the label URL. Step 4: send 10 percent, watch errors and latency for ten minutes. Step 5: promote to 100 percent. Evidence: az containerapp revision list shows the traffic weights you set. Rollback at any step: set v41 back to 100.",
        code: {
          lang: "bash",
          code: "APP=\"-n api -g rg-shop-prod\"\naz containerapp revision set-mode $APP --mode multiple\naz containerapp ingress traffic set $APP --revision-weight api--v41=100\naz containerapp update $APP --revision-suffix v42 \\\n  --image crcontoso.azurecr.io/api@sha256:<digest>\naz containerapp revision label add $APP --label staging --revision api--v42\naz containerapp ingress traffic set $APP --revision-weight api--v41=90 api--v42=10\naz containerapp revision list $APP -o table\n# promote:  az containerapp ingress traffic set $APP --revision-weight api--v42=100\n# rollback: az containerapp ingress traffic set $APP --revision-weight api--v41=100",
        },
      },
      {
        title: "A slot swap on App Service",
        explanation: "Prerequisites: an App Service app on Standard tier or higher, with a health check path of /healthz. Step 1: create a staging slot and mark the database connection string as a deployment slot setting in both slots. Step 2: deploy the build to staging. Step 3: run the smoke test against the staging host name, which you can copy from the slot's overview page. Step 4: swap staging into production. Evidence: production serves the new version string from /version, and the staging slot now holds the previous version. Rollback: run the same swap command again. Cleanup for a lab: delete the resource group.",
        code: {
          lang: "bash",
          code: "az webapp deployment slot create -g rg-shop-prod -n app-shop-prod --slot staging\naz webapp deploy -g rg-shop-prod -n app-shop-prod --slot staging \\\n  --src-path app.zip --type zip\ncurl -fsS https://<staging-host>/healthz && curl -fsS https://<staging-host>/version\naz webapp deployment slot swap -g rg-shop-prod -n app-shop-prod \\\n  --slot staging --target-slot production\n# rollback: run the same swap command again",
        },
      },
    ],
    cheatSheet: [
      "Build once, tag with the commit SHA, deploy by digest in every environment",
      "Container Apps canary needs multiple revision mode; pin traffic by name before deploying",
      "Revision labels give a stable URL for smoke tests at 0 percent traffic",
      "App Service slots need Standard tier or higher; rollback is another swap",
      "Mark environment-specific App Service settings as deployment slot settings",
      "Write gate thresholds before release: error rate, p95 latency, soak time",
      "Expand and contract: add first, dual write, backfill, drop in a later release",
    ],
    quiz: [
      {
        q: "In multiple revision mode, traffic is set to 100 percent on the latest revision. You deploy a new image. What happens?",
        options: ["The new revision gets no traffic", "Deployment fails", "Traffic splits 50/50", "The new revision receives all traffic once it is ready"],
        answer: 3,
        why: "Traffic assigned to latest follows each new revision, so pin traffic to a named revision first for a canary.",
      },
      {
        q: "What is the fastest rollback after an App Service slot swap?",
        options: ["Swap the slots again", "Redeploy from source", "Restore a backup", "Scale up the plan"],
        answer: 0,
        why: "The previous version is now in the staging slot, so swapping again restores it.",
      },
      {
        q: "Why deploy by image digest rather than by tag?",
        options: ["Digests download faster", "Tags are not supported by Container Apps", "A digest always refers to the same image contents", "Digests skip vulnerability scanning"],
        answer: 2,
        why: "A tag can be moved to another image; a digest is a fingerprint of exact contents.",
      },
      {
        q: "Which migration is safe to run before shifting traffic to the new version?",
        options: ["Dropping the old column", "Adding a new nullable column", "Renaming a column the old code reads", "Changing a column type the old code writes"],
        answer: 1,
        why: "Adding a nullable column is ignored by old code, so both versions keep working.",
      },
      {
        q: "A setting should stay with the production slot when you swap. What do you do?",
        options: ["Store it in the image", "Put it only in staging", "Mark it as a deployment slot setting", "Use complete mode"],
        answer: 2,
        why: "Slot settings are sticky and do not move with the swapped content.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the revisions of a Container App with their traffic weight and state, and then move all traffic to revision api--v41.",
        hint: "Use az containerapp revision list and az containerapp ingress traffic set.",
        solution: "az containerapp revision list -n api -g rg-shop-prod \\\n  --query \"[].{name:name, traffic:properties.trafficWeight, active:properties.active}\" -o table\naz containerapp ingress traffic set -n api -g rg-shop-prod \\\n  --revision-weight api--v41=100",
      },
      {
        level: "medium",
        task: "Write down gate criteria for a 10 percent canary of a checkout API, including soak time, metrics, thresholds and who decides.",
        hint: "Compare the new revision with the old one, not with zero.",
        solution: "Soak: 15 minutes at 10 percent during normal traffic\nGate 1: smoke tests on the label URL pass (health, read, synthetic order)\nGate 2: 5xx rate of new revision < 1 percent and not above old + 0.5\nGate 3: p95 latency within 20 percent of old revision\nGate 4: no new exception types in Application Insights\nDecision: pipeline halts automatically on any failure;\nrelease owner approves the step to 100 percent",
      },
      {
        level: "hard",
        task: "Write a bash script for a pipeline step that shifts 10 percent to a new revision, checks a health URL 20 times, and rolls back automatically if any check fails.",
        hint: "Loop with curl -f and a short sleep; on failure, set the old revision back to 100 and exit non-zero.",
        solution: "set -u; APP=\"-n api -g rg-shop-prod\"; OLD=api--v41; NEW=api--v42\naz containerapp ingress traffic set $APP --revision-weight $OLD=90 $NEW=10\nfor i in $(seq 1 20); do\n  if ! curl -fsS --max-time 5 https://api.contoso.com/healthz >/dev/null; then\n    echo \"check $i failed, rolling back\"\n    az containerapp ingress traffic set $APP --revision-weight $OLD=100\n    exit 1\n  fi\n  sleep 15\ndone\naz containerapp ingress traffic set $APP --revision-weight $NEW=100",
      },
    ],
    faq: [
      {
        q: "Is blue-green the same as canary?",
        a: "Not quite. Blue-green switches all traffic from the old copy to the new one at once, as an App Service swap does. Canary sends a small share first and grows it, as Container Apps traffic weights allow.",
      },
      {
        q: "Do deployment slots cost extra?",
        a: "Slots run on the same App Service plan as production, so they share its compute and do not add a separate plan charge. They do use the plan's capacity, and they need Standard tier or higher.",
      },
      {
        q: "How long should old revisions stay active?",
        a: "Keep the previous revision until the new one has run through a full normal traffic cycle, often a day. Then deactivate it to free resources, but keep the image so you can redeploy it.",
      },
      {
        q: "What if a migration already broke compatibility?",
        a: "Then rolling back the app will not help on its own. Roll forward with a fix, or restore the database to a point in time if data was damaged, which is why expand and contract matters.",
      },
    ],
  },
};

export default extra;
