import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-governance/azure-rbac-scope": {
    summary:
      "Azure role-based access control (RBAC) decides who can do what to Azure resources. Every grant is a role assignment made of three parts: a security principal (who), a role definition (what actions) and a scope (where). Assignments are inherited downwards, and they are separate from Microsoft Entra directory roles, which control users, groups and tenant settings rather than resources.",
    analogy:
      "A role assignment is a key card: the person, the kind of doors it opens, and which floor of the building it works on.",
    visuals: [
      {
        type: "layers",
        title: "Inheritance down the scopes",
        layers: [
          { label: "Management group", detail: "Reader here can read every subscription below." },
          { label: "Subscription", detail: "Contributor here can change every resource group." },
          { label: "Resource group", detail: "The usual scope for a team or an app." },
          { label: "Resource", detail: "Narrowest scope, for example one storage account." },
        ],
      },
      {
        type: "compare",
        title: "Azure roles versus Microsoft Entra roles",
        columns: [
          { title: "Azure RBAC roles", points: ["Control Azure resources", "Owner, Contributor, Reader, data roles", "Scoped to management group down to resource", "Managed with az role assignment"] },
          { title: "Microsoft Entra roles", points: ["Control the directory and tenant", "Global Administrator, User Administrator", "Scoped to the tenant or an administrative unit", "Managed in the Entra admin center or Graph"] },
        ],
      },
    ],
    keyPoints: [
      "Assign roles to groups or managed identities, not to individual users, so access follows team membership.",
      "Pick the narrowest scope and the least powerful role that still does the job.",
      "Permissions add up: if any assignment allows an action, it is allowed, unless a deny assignment blocks it.",
      "Control-plane roles (Contributor) manage a resource; data-plane roles (Storage Blob Data Reader) read its contents.",
      "Being a Global Administrator in Entra does not by itself give access to subscriptions.",
    ],
    terms: [
      { term: "Security principal", meaning: "The identity being granted access: a user, group, service principal or managed identity." },
      { term: "Role definition", meaning: "A named list of allowed actions, such as Reader or Contributor." },
      { term: "Scope", meaning: "Where the assignment applies: management group, subscription, resource group or resource." },
      { term: "Role assignment", meaning: "The link of one principal, one role and one scope." },
      { term: "Data action", meaning: "A permission on data inside a resource, such as reading a blob." },
      { term: "Deny assignment", meaning: "A rule that blocks actions even if a role allows them; created by Azure features, not by you directly." },
    ],
    example: {
      lang: "bash",
      code: "RG_ID=$(az group show --name rg-lab-api --query id -o tsv)\nGROUP_ID=$(az ad group show --group \"lab-readers\" --query id -o tsv)\n\naz role assignment create --assignee-object-id \"$GROUP_ID\" \\\n  --assignee-principal-type Group --role \"Reader\" --scope \"$RG_ID\"\n\n# What can this group do, including inherited assignments?\naz role assignment list --assignee \"$GROUP_ID\" --all --include-inherited -o table",
      caption: "Give a group read access to one resource group, then list its effective assignments.",
    },
    pitfalls: [
      "Granting Owner at subscription scope because it was quicker, which also lets the person grant access to others.",
      "Giving Contributor on a storage account and expecting the app to read blobs with its identity; that needs a data role.",
      "Testing straight after assigning a role; changes can take a few minutes to apply, and cached tokens may need a fresh sign-in.",
    ],
    check: [
      { q: "What three things make up a role assignment?", a: "A security principal, a role definition and a scope." },
      { q: "Which role lets someone manage resources but not grant access to others?", a: "Contributor." },
      { q: "Does the Entra User Administrator role allow creating a VM?", a: "No. It is a directory role; creating VMs needs an Azure role such as Contributor at a suitable scope." },
    ],
  },

  "azure-governance/azure-managed-identities": {
    summary:
      "A managed identity is an identity in Microsoft Entra ID that Azure creates and looks after for a resource such as an App Service app, a VM or a Container App. Your code asks the local Azure platform for a token instead of storing a password, connection string or key. You then give that identity an Azure role on the target, such as Key Vault Secrets User, so the app has exactly the access it needs.",
    analogy:
      "Instead of handing your app a copied office key, the building recognises the app by its staff badge and opens only the doors on its list.",
    visuals: [
      {
        type: "sequence",
        title: "App Service reads a Key Vault secret with its managed identity",
        actors: ["App code", "Local identity endpoint", "Microsoft Entra ID", "Key Vault"],
        messages: [
          { from: 0, to: 1, label: "Ask for a token for vault.azure.net" },
          { from: 1, to: 2, label: "Request token for the app's identity" },
          { from: 2, to: 1, label: "Return access token" },
          { from: 1, to: 0, label: "Hand back the token" },
          { from: 0, to: 3, label: "GET secret with bearer token" },
          { from: 3, to: 0, label: "Check RBAC, return secret value" },
        ],
      },
    ],
    keyPoints: [
      "System-assigned identities are created with a resource and deleted with it; user-assigned identities are separate resources you can share.",
      "The platform rotates the underlying credentials for you; no secret appears in code or app settings.",
      "An identity can do nothing until you assign it a role on the target, usually a data-plane role.",
      "DefaultAzureCredential uses your developer sign-in locally and the managed identity in Azure, with the same code.",
      "Replacing a system-assigned identity creates a new principal, so its role assignments must be recreated.",
    ],
    terms: [
      { term: "Managed identity", meaning: "An Entra identity for an Azure resource whose credentials Azure manages." },
      { term: "System-assigned", meaning: "An identity tied to one resource's lifecycle." },
      { term: "User-assigned", meaning: "A standalone identity resource that can be attached to one or more resources." },
      { term: "Principal ID", meaning: "The object ID of the identity's service principal, used in role assignments." },
      { term: "Access token", meaning: "A short-lived signed token that proves identity to a service such as Key Vault." },
      { term: "DefaultAzureCredential", meaning: "An Azure SDK class that tries several credential sources in order." },
    ],
    example: {
      lang: "python",
      code: "# pip install azure-identity azure-keyvault-secrets\nimport os\nfrom azure.identity import DefaultAzureCredential\nfrom azure.keyvault.secrets import SecretClient\n\nvault_url = os.environ[\"KEY_VAULT_URL\"]  # https://kv-lab-api.vault.azure.net/\ncredential = DefaultAzureCredential()\nclient = SecretClient(vault_url=vault_url, credential=credential)\n\nsecret = client.get_secret(\"payments-api-key\")\nprint(\"Read secret, length:\", len(secret.value))",
      caption: "The same code works on your laptop (Azure CLI sign-in) and in Azure (managed identity).",
    },
    pitfalls: [
      "Enabling the identity but forgetting the role assignment, then reading a 403 Forbidden as a network problem.",
      "Granting Key Vault Administrator or Owner when the app only needs Key Vault Secrets User.",
      "Deleting and recreating a resource with a system-assigned identity and losing all of its access silently.",
    ],
    check: [
      { q: "When should you choose a user-assigned identity?", a: "When several resources need the same access, or when the identity and its role assignments must survive the resource being recreated." },
      { q: "The app gets a token but Key Vault returns 403. What is missing?", a: "A role assignment, such as Key Vault Secrets User, for the identity on the vault (or the vault uses access policies instead of RBAC)." },
    ],
  },

  "azure-governance/azure-policy-and-locks": {
    summary:
      "Azure Policy checks the properties of resources against rules, for example that every resource has a cost-centre tag or lives in an allowed region. Depending on the effect, it can block a request (deny), only report it (audit) or change it (modify). Resource locks are a separate guardrail that stop deletion or changes even by people whose role allows them, which makes them a good last line of defence for important resources.",
    analogy:
      "RBAC decides who may enter the kitchen, policy is the house rules about what can be cooked, and a lock is the cover over the gas tap.",
    visuals: [
      {
        type: "flow",
        title: "Guardrails on a create or update request (simplified)",
        steps: [
          { label: "Request", detail: "PUT a storage account in rg-lab-api" },
          { label: "RBAC", detail: "Is the caller allowed this action at this scope?" },
          { label: "Locks", detail: "Is a lock on the resource or a parent blocking it?" },
          { label: "Azure Policy", detail: "Modify fixes the request; deny rejects it; audit only records it" },
          { label: "Resource provider", detail: "Creates or updates the resource" },
        ],
      },
      {
        type: "compare",
        title: "Three common policy effects",
        columns: [
          { title: "Deny", points: ["Blocks the create or update", "Error RequestDisallowedByPolicy", "Use for hard rules such as regions", "Existing resources are only reported"] },
          { title: "Audit", points: ["Allows the request", "Marks the resource non-compliant", "Safe first step for a new rule", "Shows impact before you enforce"] },
          { title: "Modify", points: ["Adds or changes tags or properties", "Needs a managed identity on the assignment", "Fixes existing resources with a remediation task", "Good for inheriting tags"] },
        ],
      },
    ],
    keyPoints: [
      "Policy is about what resources look like; RBAC is about who can act. You usually need both.",
      "Start new rules with audit, check the compliance results, then switch to deny.",
      "There are two lock levels: CanNotDelete (shown as Delete in the portal) and ReadOnly.",
      "Locks are inherited by child resources and apply to everyone, including Owners, until removed.",
      "ReadOnly locks can break normal operations, such as listing storage keys, so prefer CanNotDelete.",
    ],
    terms: [
      { term: "Policy definition", meaning: "A rule written in JSON with a condition and an effect." },
      { term: "Initiative", meaning: "A group of policy definitions assigned together, also called a policy set." },
      { term: "Assignment", meaning: "A definition or initiative applied at a scope, with parameter values." },
      { term: "Effect", meaning: "What happens on a match: deny, audit, modify, append, deployIfNotExists and others." },
      { term: "Exemption", meaning: "A recorded, optionally time-limited exception for a scope or resource." },
      { term: "Resource lock", meaning: "A CanNotDelete or ReadOnly setting that blocks changes regardless of role." },
    ],
    example: {
      lang: "bash",
      code: "RG_ID=$(az group show --name rg-lab-api --query id -o tsv)\nDEF=$(az policy definition list \\\n  --query \"[?displayName=='Allowed locations'].name | [0]\" -o tsv)\n\naz policy assignment create --name allowed-locations \\\n  --policy \"$DEF\" --scope \"$RG_ID\" \\\n  --params '{\"listOfAllowedLocations\":{\"value\":[\"westeurope\",\"northeurope\"]}}'\n\naz lock create --name keep-kv --lock-type CanNotDelete \\\n  --resource-group rg-lab-api --resource-type Microsoft.KeyVault/vaults \\\n  --resource kv-lab-api",
      caption: "Restrict regions for one resource group and protect a key vault from deletion.",
    },
    pitfalls: [
      "Assigning a deny policy at a management group without testing it in audit mode first, and blocking every team's deployments.",
      "Forgetting that a CanNotDelete lock on a resource also stops its resource group from being deleted.",
      "Expecting a new assignment to act instantly; it can take a while to take effect and compliance results lag further.",
    ],
    check: [
      { q: "A deployment fails with RequestDisallowedByPolicy. Where do you find which rule blocked it?", a: "In the error details, which name the policy assignment and definition; the Activity log and the Policy compliance view show the same." },
      { q: "Can an Owner delete a resource that has a CanNotDelete lock?", a: "Not until the lock is removed. Owners can remove locks, but the lock forces a deliberate extra step." },
      { q: "Which effect would you use to copy a cost-centre tag from the resource group to resources?", a: "Modify, for example with the built-in policy that inherits a tag from the resource group if missing." },
    ],
  },
};

export default explainers;
