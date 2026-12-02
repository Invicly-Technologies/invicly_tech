import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-delivery/azure-bicep-first-deploy": {
    summary:
      "Bicep is Azure's own language for describing infrastructure as code. You declare the resources you want, Azure Resource Manager works out how to create or update them, and the same file builds the same environment every time. Parameters, modules and outputs keep templates reusable, and what-if shows the changes before anything is touched.",
    analogy: "A Bicep file is a recipe, and Azure Resource Manager is the cook who checks the kitchen and only makes what is missing.",
    visuals: [
      {
        type: "flow",
        title: "From Bicep file to deployed resources",
        steps: [
          { label: "Write main.bicep", detail: "Parameters, resources, modules, outputs" },
          { label: "Build", detail: "Bicep compiles to an ARM JSON template" },
          { label: "What-if", detail: "Preview create, modify and delete" },
          { label: "Deploy", detail: "Resource Manager creates or updates in dependency order" },
          { label: "Outputs", detail: "IDs and host names for the next step" },
        ],
      },
    ],
    keyPoints: [
      "Bicep is declarative: you describe the end state, not the steps.",
      "Referencing one resource from another creates the dependency automatically.",
      "Modules split a template into reusable files with their own parameters and outputs.",
      "Deployments are incremental by default: resources missing from the file are left alone.",
      "Run what-if before every deployment to shared or production environments.",
    ],
    terms: [
      { term: "Parameter", meaning: "A value supplied at deployment time, such as the environment name." },
      { term: "Symbolic name", meaning: "The name you use inside Bicep to refer to a resource, separate from its Azure name." },
      { term: "Module", meaning: "Another Bicep file deployed from the main file, with its own inputs and outputs." },
      { term: "Output", meaning: "A value the deployment returns, such as a resource ID or URL." },
      { term: "What-if", meaning: "A preview that lists what a deployment would create, change or delete." },
      { term: ".bicepparam file", meaning: "A file that holds parameter values for one environment." },
    ],
    example: {
      lang: "bicep",
      code: "@allowed(['dev', 'prod'])\nparam env string\nparam location string = resourceGroup().location\n\nresource st 'Microsoft.Storage/storageAccounts@2023-05-01' = {\n  name: 'st${env}${uniqueString(resourceGroup().id)}'\n  location: location\n  sku: { name: env == 'prod' ? 'Standard_ZRS' : 'Standard_LRS' }\n  kind: 'StorageV2'\n  properties: { minimumTlsVersion: 'TLS1_2', allowBlobPublicAccess: false }\n}\n\noutput storageId string = st.id",
      caption: "Preview with az deployment group what-if -g rg-app-dev -f main.bicep -p env=dev, then deploy with az deployment group create.",
    },
    pitfalls: [
      "Changing resources by hand in the portal, so the next deployment silently reverts or conflicts with your change.",
      "Using complete mode without reading what-if, which deletes resources not in the template.",
      "Hard-coding names and secrets instead of parameters, uniqueString and Key Vault references.",
    ],
    check: [
      { q: "How do you make resource B wait for resource A in Bicep?", a: "Reference A's symbolic name or property inside B; Bicep adds the dependency. Use dependsOn only when there is no such reference." },
      { q: "What does what-if show?", a: "The resources a deployment would create, modify, delete or leave unchanged, with property-level differences." },
      { q: "How does a main template use a value created inside a module?", a: "The module declares an output, and the main file reads it as moduleName.outputs.outputName." },
    ],
  },

  "azure-delivery/azure-oidc-ci-cd": {
    summary:
      "A pipeline that deploys to Azure needs an identity, and the safest one has no stored secret. With workload identity federation, GitHub Actions or Azure Pipelines gets a short-lived token from its own OpenID Connect issuer, and Microsoft Entra ID swaps it for an Azure access token because you registered a matching federated credential. Pair that with a narrowly scoped role and a protected environment, and a leaked repository holds nothing to steal.",
    analogy: "Instead of copying a house key for the courier, you tell the doorman to let in anyone wearing today's badge from one named company.",
    visuals: [
      {
        type: "sequence",
        title: "GitHub Actions signs in to Azure with OIDC",
        actors: ["Workflow job", "GitHub OIDC issuer", "Microsoft Entra ID", "Azure Resource Manager"],
        messages: [
          { from: 0, to: 1, label: "Request ID token (needs id-token: write)" },
          { from: 1, to: 0, label: "Signed token, subject repo:contoso/app:environment:production" },
          { from: 0, to: 2, label: "Exchange token for client ID" },
          { from: 2, to: 0, label: "Access token if issuer, subject and audience match" },
          { from: 0, to: 3, label: "Deploy Bicep with the access token" },
          { from: 3, to: 0, label: "Allowed only within the role's scope" },
        ],
      },
    ],
    keyPoints: [
      "A federated credential trusts one issuer, one exact subject and one audience.",
      "No client secret is stored in GitHub; tokens live for minutes.",
      "Give each environment its own identity, scoped to its own resource group.",
      "Bind the production credential to a protected environment with required reviewers.",
      "Granting role assignments from a pipeline needs extra rights; keep them constrained.",
    ],
    terms: [
      { term: "Workload identity federation", meaning: "Letting an external identity provider's token stand in for a secret when getting Entra ID tokens." },
      { term: "Federated credential", meaning: "A trust record on an app registration or managed identity: issuer, subject and audience." },
      { term: "Subject claim", meaning: "The part of the token that says which repository, branch or environment is asking." },
      { term: "Audience", meaning: "Who the token is for; for Azure it is api://AzureADTokenExchange." },
      { term: "Environment (GitHub)", meaning: "A named deployment target with protection rules such as required reviewers." },
    ],
    example: {
      lang: "yaml",
      code: "on: { push: { branches: [main] } }\npermissions: { id-token: write, contents: read }\njobs:\n  deploy:\n    runs-on: ubuntu-latest\n    environment: production\n    steps:\n      - uses: actions/checkout@v4\n      - uses: azure/login@v2\n        with:\n          client-id: ${{ vars.AZURE_CLIENT_ID }}\n          tenant-id: ${{ vars.AZURE_TENANT_ID }}\n          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}\n      - run: az deployment group create -g rg-app-prod -f infra/main.bicep -p infra/prod.bicepparam",
      caption: "The IDs are not secrets, so repository or environment variables are fine.",
    },
    pitfalls: [
      "A subject that does not match exactly, such as a branch subject when the job uses an environment, which fails with AADSTS700213.",
      "Forgetting permissions: id-token: write, so the job cannot request an OIDC token.",
      "Assigning Owner on the subscription to the deploy identity because it was quicker.",
    ],
    check: [
      { q: "A job declares environment: production. Which subject must the federated credential use?", a: "repo:OWNER/REPO:environment:production, because the environment claim replaces the branch in the subject." },
      { q: "Why is OIDC safer than a client secret stored in GitHub?", a: "There is no long-lived secret to leak or rotate; each token is short-lived and only valid for the matching repository context." },
      { q: "What is the smallest sensible role for a pipeline that deploys app resources into one resource group?", a: "Contributor on that resource group only, with a separate identity per environment." },
    ],
  },

  "azure-delivery/azure-progressive-release": {
    summary:
      "A progressive release moves one tested build through environments and then shifts live traffic to it in small, reversible steps. On Azure you do this with Container Apps revisions or App Service deployment slots, guarded by health checks and smoke tests. Database migrations are planned so the old and new versions can run side by side, which keeps rollback fast.",
    analogy: "It is like opening a new road lane by lane while the old road stays open, so you can close the new one the moment something goes wrong.",
    visuals: [
      {
        type: "flow",
        title: "One image, many environments",
        steps: [
          { label: "Build once", detail: "Image tagged with the commit SHA, pushed to ACR" },
          { label: "Dev", detail: "Deploy by digest, run tests" },
          { label: "Staging", detail: "Same digest, migrations, smoke tests" },
          { label: "Production at 10 percent", detail: "New revision or slot gets a slice of traffic" },
          { label: "Production at 100 percent", detail: "Promote when health gates stay green" },
        ],
      },
      {
        type: "compare",
        title: "Container Apps revisions or App Service slots",
        columns: [
          { title: "Container Apps revisions", points: ["Every template change creates a revision", "Multiple revision mode keeps old ones active", "Traffic split by weight or label", "Rollback: move traffic back to the old revision"] },
          { title: "App Service slots", points: ["Separate live apps with their own host names", "Standard tier or higher", "Swap staging into production after warm-up", "Rollback: swap again"] },
        ],
      },
    ],
    keyPoints: [
      "Promote the same image digest everywhere; only configuration changes per environment.",
      "Send a small share of traffic first and watch error rate and latency before going further.",
      "Health checks gate traffic automatically; smoke tests prove key journeys still work.",
      "Use expand and contract migrations so old and new code both work with the schema.",
      "Rollback should be one command that shifts traffic back, practised before you need it.",
    ],
    terms: [
      { term: "Immutable image", meaning: "A container image that is never rebuilt or changed once tested; referenced by digest." },
      { term: "Revision", meaning: "An immutable snapshot of a Container App's template, such as image and settings." },
      { term: "Deployment slot", meaning: "A live copy of an App Service app with its own host name, used for staging and swaps." },
      { term: "Smoke test", meaning: "A short automated check of the most important paths right after a deploy." },
      { term: "Expand and contract", meaning: "Changing a schema in backward-compatible steps across several releases." },
    ],
    pitfalls: [
      "Rebuilding the image for each environment, so production runs code that was never tested.",
      "Running a destructive migration before the traffic shift, which makes rolling back the app useless.",
      "Leaving App Service slot settings that should stay with an environment unmarked, so they swap into production.",
    ],
    check: [
      { q: "Why deploy by image digest rather than a tag such as latest?", a: "A digest always points at the exact same bytes; a tag can be moved to a different image." },
      { q: "How do you roll back a Container App running in multiple revision mode?", a: "Set traffic back to 100 percent on the previous revision, which is still there." },
      { q: "You need to rename a column. What is the safe sequence?", a: "Add the new column, deploy code that writes both and reads the new one, backfill, then drop the old column in a later release." },
    ],
  },
};

export default explainers;
