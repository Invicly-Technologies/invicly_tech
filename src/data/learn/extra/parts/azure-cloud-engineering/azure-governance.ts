import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-governance/azure-rbac-scope": {
    plain: [
      "Once people and apps start using Azure, you need to control who can do what. Azure does this with role-based access control, or RBAC. Instead of listing every permission for every person, you give them a role, which is a named bundle of permissions, at a particular place in your Azure hierarchy.",
      "Every grant answers three questions. Who? That is the security principal: a user, a group, an app's identity or a managed identity. What? That is the role, such as Reader, which can look but not change. Where? That is the scope: a management group, a subscription, a resource group or one resource.",
      "Access flows downwards. If you are a Reader on a subscription, you can read every resource group and resource inside it. So a grant high up is very wide. The safe habit is to grant at the lowest level that still lets the person do their job.",
      "Azure roles are not the same as Microsoft Entra roles. Entra roles, such as Global Administrator or User Administrator, manage users, groups and tenant settings. Azure roles manage resources like VMs and storage. Someone can be all-powerful in one system and have no access at all in the other.",
    ],
    deepDive: [
      {
        heading: "Built-in roles you will use most",
        body: "Azure has hundreds of built-in roles, but a handful cover most needs. Reader can view everything at the scope but change nothing. Contributor can create, change and delete resources but cannot grant access to others. Owner can do everything, including assigning roles. User Access Administrator and Role Based Access Control Administrator manage role assignments without managing resources; the latter can be limited with conditions so it can only hand out certain roles.\n\nThen there are service-specific roles. Some are control plane, such as Virtual Machine Contributor, which manages VMs but not the network they connect to. Others are data plane, such as Storage Blob Data Reader or Key Vault Secrets User, which work on the data inside a resource. A good habit is to search the built-in list for the job, for example blob read, before reaching for Contributor.",
        bullets: ["Reader: look, no changes", "Contributor: manage resources, no access grants", "Owner: everything, including access grants", "Data roles: read or write the contents, such as blobs or secrets"],
      },
      {
        heading: "How Azure decides: actions, data actions and deny",
        body: "A role definition lists Actions (control-plane operations such as Microsoft.Storage/storageAccounts/write) and DataActions (data operations such as reading a blob), plus NotActions and NotDataActions that subtract from those lists. NotActions is not a deny: if another role allows the same operation, it is still allowed.\n\nWhen a request arrives, Azure Resource Manager collects every role assignment for the caller and the groups they belong to, at the target scope and every scope above it. If any of them allows the operation, it is allowed. The only thing that overrides an allow is a deny assignment, which Azure creates for features such as managed applications and deployment stacks; you cannot create one directly. This additive model is why removing one assignment does not always remove access: another assignment higher up may still allow it.",
        visual: {
          type: "flow",
          title: "How a permission check is evaluated",
          steps: [
            { label: "Get token", detail: "Caller's identity and group memberships" },
            { label: "Find deny assignments", detail: "If one matches, the request is blocked" },
            { label: "Collect role assignments", detail: "At the target scope and every scope above" },
            { label: "Match actions", detail: "Does any role's Actions or DataActions include the operation?" },
            { label: "Allow or 403", detail: "Allowed if any role matches, otherwise AuthorizationFailed" },
          ],
        },
      },
      {
        heading: "Checking effective access",
        body: "Two questions come up all the time: what can this person do, and who can do things here? The portal answers both under Access control (IAM) on any scope. Check access shows a principal's role assignments at that scope, including inherited ones, and Role assignments lists everyone with access there.\n\nThe CLI gives the same information in a form you can save. az role assignment list --scope with --include-inherited shows every assignment that applies at that scope. az role assignment list --assignee with --all shows where a principal has access across the subscription. Remember that group membership counts: a user with no direct assignments may still have access through a group, so check the groups too. New assignments usually apply within minutes; if a test still fails, sign out and back in to get a fresh token.",
        bullets: ["Portal: Access control (IAM), then Check access", "az role assignment list --scope ID --include-inherited", "az role assignment list --assignee ID --all", "Look at group memberships, not only direct grants"],
      },
      {
        heading: "Azure roles versus Entra roles",
        body: "Microsoft Entra roles are directory roles. They control the tenant: creating users, resetting passwords, registering apps, configuring Conditional Access. They are scoped to the whole tenant or to an administrative unit. Azure roles control resources and are scoped from management groups down to single resources.\n\nThe two meet in one place. A Global Administrator can switch on Access management for Azure resources, which gives them User Access Administrator at the root scope, so they can grant themselves Azure access. This is meant for recovery, for example when nobody has Owner on a subscription, and should be switched off again after use. For day-to-day work, use Azure roles for resource work and keep Entra roles for directory work. Privileged Identity Management can make both kinds just-in-time, but it needs a Microsoft Entra ID P2 or Entra ID Governance licence.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Picking a role for common jobs",
        root: "What does the person or app need?",
        children: [
          { label: "View settings and costs", children: ["Reader"] },
          { label: "Deploy and change resources", children: ["Contributor", "Or a service role such as Website Contributor"] },
          { label: "Read or write data inside a service", children: ["Storage Blob Data Reader or Contributor", "Key Vault Secrets User"] },
          { label: "Grant access to others", children: ["Role Based Access Control Administrator, with conditions", "Owner only when truly needed"] },
          { label: "Manage users and groups", children: ["An Entra role such as User Administrator"] },
        ],
      },
    ],
    examples: [
      {
        title: "Giving a support team read-only access to one app",
        explanation: "Contoso's support team needs to see the orders app's settings and logs but must not change them. Prerequisites: Owner or Role Based Access Control Administrator on rg-orders-prod, and an Entra group called orders-support. Steps: look up the group's object ID and the resource group's ID, assign Reader on the resource group to the group, then list the assignment. Evidence: a support engineer can open the app in the portal, but Save is greyed out and a change attempt returns AuthorizationFailed. Rollback: delete the assignment.",
        code: {
          lang: "bash",
          code: "RG_ID=$(az group show -n rg-orders-prod --query id -o tsv)\nGROUP_ID=$(az ad group show --group orders-support --query id -o tsv)\n\naz role assignment create --assignee-object-id \"$GROUP_ID\" \\\n  --assignee-principal-type Group --role Reader --scope \"$RG_ID\"\n\naz role assignment list --scope \"$RG_ID\" --include-inherited \\\n  --query \"[].{who:principalName, role:roleDefinitionName, scope:scope}\" -o table\n\n# Rollback\naz role assignment delete --assignee \"$GROUP_ID\" --role Reader --scope \"$RG_ID\"",
        },
      },
      {
        title: "Why does Alex still have access after we removed it?",
        explanation: "An engineer removes Alex's Contributor assignment on rg-lab-api, but Alex can still change resources. Listing assignments with inherited ones included shows the reason: the group platform-engineers, which Alex belongs to, holds Contributor on the whole subscription. Because RBAC is additive, the subscription-level grant still allows the action. The fix is either to remove Alex from the group or to narrow that group's assignment to the resource groups it really needs. The lesson is to check inherited and group-based assignments, not only direct ones.",
      },
    ],
    cheatSheet: [
      "Role assignment = principal (who) + role definition (what) + scope (where).",
      "Assign to groups or managed identities, not individual users.",
      "Contributor manages resources but cannot grant access; Owner can do both.",
      "Data access needs data roles, such as Storage Blob Data Reader or Key Vault Secrets User.",
      "RBAC is additive: any matching allow wins unless a deny assignment blocks it.",
      "az role assignment list --scope ID --include-inherited -o table shows who has access.",
      "Entra roles manage the directory; Azure roles manage resources. They are separate systems.",
    ],
    quiz: [
      {
        q: "Which role can create and delete resources but cannot give other people access?",
        options: ["Owner", "Contributor", "User Access Administrator", "Reader"],
        answer: 1,
        why: "Contributor excludes the Microsoft.Authorization write actions that grant access.",
      },
      {
        q: "An app's identity has Contributor on a storage account but gets 403 reading a blob with Entra auth. Why?",
        options: ["Contributor is too high", "Blob access needs a data-plane role such as Storage Blob Data Reader", "The storage account must be in another region", "Managed identities cannot read blobs"],
        answer: 1,
        why: "Contributor covers control-plane actions; reading blob data with Entra ID needs a role with DataActions.",
      },
      {
        q: "Where should you assign a role so a team can manage one app's resources only?",
        options: ["Tenant root management group", "The subscription", "The app's resource group", "Every individual user"],
        answer: 2,
        why: "The app's resource group is the narrowest scope that covers all of its resources.",
      },
      {
        q: "A user is Global Administrator in Entra ID. What Azure resource access do they have by default?",
        options: ["Owner on every subscription", "Reader on every subscription", "Contributor on resource groups they create", "None, unless an Azure role is assigned or they elevate access"],
        answer: 3,
        why: "Entra and Azure roles are separate; Global Administrators must elevate or be assigned an Azure role.",
      },
      {
        q: "You removed a user's direct Reader assignment but they can still read resources. What is the most likely cause?",
        options: ["An inherited or group-based assignment still grants access", "Role removal takes a week", "Reader cannot be removed", "The resource has a lock"],
        answer: 0,
        why: "RBAC adds up all assignments, including those on parent scopes and on groups the user belongs to.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each need, name the principal, role and scope: a group of auditors viewing everything in one subscription; a web app reading blobs in one storage account; a developer deploying into rg-lab-api.",
        hint: "Pick the narrowest scope and the least powerful role.",
        solution: "Auditors group, Reader, the subscription.\nWeb app's managed identity, Storage Blob Data Reader, the storage account (or container).\nDeveloper (ideally via a group), Contributor, rg-lab-api.",
      },
      {
        level: "medium",
        task: "In your lab, create an Entra security group (or use one you have), assign it Reader on rg-lab-api, and prove the assignment with an inherited listing. Then remove it. If you cannot create groups in your tenant, assign Reader to your own user on a test resource group instead.",
        hint: "az ad group create needs directory permission; az role assignment create needs Owner or an access-admin role on the group scope.",
        solution: "az group create -n rg-lab-api -l westeurope --tags env=lab\nGID=$(az ad group create --display-name lab-readers --mail-nickname lab-readers --query id -o tsv)\nRG_ID=$(az group show -n rg-lab-api --query id -o tsv)\naz role assignment create --assignee-object-id $GID --assignee-principal-type Group --role Reader --scope $RG_ID\naz role assignment list --scope $RG_ID --include-inherited -o table\naz role assignment delete --assignee $GID --role Reader --scope $RG_ID\naz ad group delete --group lab-readers",
      },
      {
        level: "hard",
        task: "Write a custom role called Lab VM Operator that can read VMs and start, restart and deallocate them in one resource group, but cannot create or delete them. Show the JSON and the command to create it.",
        hint: "Use Microsoft.Compute/virtualMachines/read, start/action, restart/action and deallocate/action, and set AssignableScopes to the resource group.",
        solution: "{\n  \"Name\": \"Lab VM Operator\",\n  \"Description\": \"Start, restart and deallocate VMs in rg-lab-api.\",\n  \"Actions\": [\"Microsoft.Compute/virtualMachines/read\",\n    \"Microsoft.Compute/virtualMachines/start/action\",\n    \"Microsoft.Compute/virtualMachines/restart/action\",\n    \"Microsoft.Compute/virtualMachines/deallocate/action\"],\n  \"NotActions\": [], \"DataActions\": [], \"NotDataActions\": [],\n  \"AssignableScopes\": [\"/subscriptions/<subscription-id>/resourceGroups/rg-lab-api\"]\n}\n// az role definition create --role-definition @lab-vm-operator.json",
      },
    ],
    faq: [
      {
        q: "How long does a new role assignment take to work?",
        a: "Usually a few minutes, sometimes longer at management group scope. If it still fails, sign out and in again so the client gets a fresh token.",
      },
      {
        q: "Should I give developers Owner on their subscription?",
        a: "Usually not. Contributor lets them build; Owner also lets them grant access to anyone, which is a security decision that should sit with fewer people.",
      },
      {
        q: "Can I block one action for one person with RBAC?",
        a: "Not with a role assignment, because RBAC only allows. You remove or narrow their roles, use a policy for what resources may look like, or use a lock to block deletes.",
      },
    ],
  },

  "azure-governance/azure-managed-identities": {
    plain: [
      "Apps often need to talk to other services: read files from storage, fetch a password from a vault, or connect to a database. The old way was to paste a key or connection string into the app's settings. Those secrets leak, expire and are painful to rotate.",
      "A managed identity removes that secret. Azure gives your app its own identity in Microsoft Entra ID and looks after the credentials behind it. When the app needs access, it asks the Azure platform it is running on for a short-lived token, and presents that token to the other service.",
      "There are two kinds. A system-assigned identity is switched on for one resource, such as a web app, and is deleted when that resource is deleted. A user-assigned identity is a separate Azure resource that you create once and attach to one or more apps.",
      "Having an identity does not grant any access on its own. You still give it a role on the target, such as Key Vault Secrets User on one vault. That keeps the app's access small and visible in the same place as everyone else's.",
    ],
    deepDive: [
      {
        heading: "System-assigned or user-assigned",
        body: "A system-assigned identity is the simplest choice: one switch on the resource, one principal, gone when the resource goes. That clean lifecycle is also its weakness. If you delete and recreate the app, for example during a redeploy from scratch, you get a brand new principal with no role assignments.\n\nA user-assigned identity is a resource of type Microsoft.ManagedIdentity/userAssignedIdentities. You create it first, grant it roles, then attach it to apps. It survives app rebuilds and can be shared, for example by every replica in a scale set or by several Container Apps that pull from the same registry. Creating the identity and its roles before the app also avoids a startup race where the app runs before its access exists. The trade-off is that sharing one identity across many apps widens what a single compromised app can reach, so share only when the apps truly need the same access.",
        visual: {
          type: "compare",
          title: "Choosing an identity type",
          columns: [
            { title: "System-assigned", points: ["Created by enabling it on one resource", "Deleted with that resource", "Cannot be shared", "Simple for a single app"] },
            { title: "User-assigned", points: ["Standalone resource you create first", "Survives app rebuilds", "Can be attached to many resources", "Roles can exist before the app starts"] },
          ],
        },
      },
      {
        heading: "Where the token comes from",
        body: "Your code never sees a password. On a VM, it calls the Instance Metadata Service at the link-local address 169.254.169.254, which is reachable only from inside that VM. On App Service and Azure Functions, the platform sets IDENTITY_ENDPOINT and IDENTITY_HEADER environment variables that point to a local token service. Container Apps work the same way.\n\nThe request names the resource the token is for, such as https://vault.azure.net for Key Vault or https://storage.azure.com for Storage. The local endpoint gets a token from Microsoft Entra ID for the identity and returns it. The app sends it as a bearer token, and the target service checks the signature and the caller's role assignments. You rarely write these calls yourself: the Azure Identity libraries handle the request, caching and refresh.",
        bullets: ["VMs: Instance Metadata Service at 169.254.169.254", "App Service and Functions: IDENTITY_ENDPOINT and IDENTITY_HEADER", "Token audience names the target service", "Azure Identity libraries cache and refresh tokens"],
      },
      {
        heading: "Granting data access: Storage and Key Vault",
        body: "Give the identity a data-plane role at the narrowest useful scope. For Blob Storage, Storage Blob Data Reader allows reading blobs and Storage Blob Data Contributor allows writing too; you can scope them to a single container. For Key Vault using the Azure RBAC permission model, which Microsoft recommends over the older access policies, Key Vault Secrets User lets the app read secret values, while Key Vault Secrets Officer can create and change secrets and suits a person or pipeline, not the app.\n\nIf your vault still uses access policies, role assignments have no effect on data access; you would add an access policy instead, or switch the vault to RBAC after recreating the needed grants. Once the identity has the role, remove any old connection string or key from app settings. For Storage, you can then disable shared key access on the account so keys cannot be used at all.",
        bullets: ["Storage Blob Data Reader: read blobs", "Key Vault Secrets User: read secret values", "Scope to one vault, account or container", "Remove old keys from settings once identity works"],
      },
      {
        heading: "DefaultAzureCredential and local development",
        body: "DefaultAzureCredential tries a chain of credential types in order and uses the first that works. In Python the chain starts with environment variables, then workload identity, then managed identity, and later developer tools such as the Azure CLI, Azure PowerShell and Azure Developer CLI. In Azure the managed identity is found; on your laptop your az login is used. The same code runs in both places.\n\nTwo details matter. If the app has a user-assigned identity, tell the credential which one, by passing managed_identity_client_id or setting AZURE_CLIENT_ID. And for production, Microsoft suggests a specific credential such as ManagedIdentityCredential, because a predictable credential is easier to debug and avoids slow fallbacks. Locally, your own user needs the same data role on the vault or storage account, ideally through a developer group, so you test real permissions rather than an admin's.",
      },
      {
        heading: "Replacing identities and cached tokens",
        body: "Plan for the identity changing. If you recreate a resource with a system-assigned identity, its principal ID changes, old role assignments point at a deleted principal, and the app fails with 403. Store role assignments in the same template as the app, or use a user-assigned identity, so a rebuild restores access automatically. Clean up orphaned assignments, which the portal shows as Identity not found.\n\nToken caching also affects changes. Apps cache tokens until shortly before they expire, and Microsoft documents that managed identity back-end services cache tokens per target resource for around 24 hours. So adding the identity to a group, or removing a role, may not take effect straight away. For urgent revocation, remove the identity from the resource or disable the app, and grant roles directly rather than through groups when changes must apply quickly.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "From secret in settings to managed identity",
        steps: [
          { label: "Enable identity", detail: "System- or user-assigned on the app" },
          { label: "Grant data role", detail: "For example Key Vault Secrets User on one vault" },
          { label: "Change code", detail: "Use DefaultAzureCredential and the vault URL" },
          { label: "Verify", detail: "App reads the secret; logs show no 403" },
          { label: "Remove old secret", detail: "Delete the connection string and rotate the old key" },
        ],
      },
    ],
    examples: [
      {
        title: "App Service reads a Key Vault secret with no secret in config",
        explanation: "Prerequisites: an App Service app (a Basic plan is enough; check current pricing), a key vault using the Azure RBAC permission model, and Owner or an access-admin role on the vault. Steps: enable the system-assigned identity, grant it Key Vault Secrets User on the vault, and set only the vault URL as an app setting. The app uses the Python code from the explainer. Evidence: the app logs show the secret was read, and the vault's role assignments list the app's principal. Rollback: delete the role assignment, then the lab resource group.",
        code: {
          lang: "bash",
          code: "PRINCIPAL=$(az webapp identity assign -g rg-lab-api -n app-lab-api \\\n  --query principalId -o tsv)\nKV_ID=$(az keyvault show -g rg-lab-api -n kv-lab-api --query id -o tsv)\n\naz role assignment create --assignee-object-id \"$PRINCIPAL\" \\\n  --assignee-principal-type ServicePrincipal \\\n  --role \"Key Vault Secrets User\" --scope \"$KV_ID\"\n\naz webapp config appsettings set -g rg-lab-api -n app-lab-api \\\n  --settings KEY_VAULT_URL=https://kv-lab-api.vault.azure.net/",
        },
      },
      {
        title: "A user-assigned identity for blob uploads, tested locally first",
        explanation: "A worker uploads reports to Blob Storage. The team creates a user-assigned identity id-report-worker and grants it Storage Blob Data Contributor on the reports container only. Before deploying, a developer with the same role on that container runs the code locally after az login, which proves the permissions with no Azure compute cost. In Azure, the app sets AZURE_CLIENT_ID to the identity's client ID so DefaultAzureCredential picks the right identity. Evidence: the blob appears in the container. A free local alternative for the storage side is the Azurite emulator, though it uses its own keys rather than Entra tokens.",
        code: {
          lang: "python",
          code: "# pip install azure-identity azure-storage-blob\nimport os\nfrom azure.identity import DefaultAzureCredential\nfrom azure.storage.blob import BlobServiceClient\n\naccount_url = os.environ[\"STORAGE_URL\"]  # https://stlabapi01.blob.core.windows.net\ncredential = DefaultAzureCredential()  # uses AZURE_CLIENT_ID in Azure if set\nservice = BlobServiceClient(account_url, credential=credential)\n\nblob = service.get_blob_client(container=\"reports\", blob=\"daily-2026-12-01.csv\")\nblob.upload_blob(b\"order_id,total\\n1001,25.00\\n\", overwrite=True)\nprint(\"Uploaded\", blob.url)",
        },
      },
    ],
    cheatSheet: [
      "System-assigned: tied to one resource. User-assigned: standalone, reusable, survives rebuilds.",
      "An identity has no access until you assign it a role on the target.",
      "Key Vault Secrets User reads secret values; Secrets Officer manages them.",
      "Storage Blob Data Reader or Contributor gives blob access; scope it to a container if you can.",
      "az webapp identity assign -g RG -n APP returns the principalId to use in role assignments.",
      "Set AZURE_CLIENT_ID when an app has a user-assigned identity and uses DefaultAzureCredential.",
      "Recreating a system-assigned identity creates a new principal; role assignments must be recreated.",
    ],
    quiz: [
      {
        q: "What does a managed identity remove from your app?",
        options: ["The need for any role assignments", "Stored secrets such as keys and connection strings", "The need for Microsoft Entra ID", "HTTPS between services"],
        answer: 1,
        why: "The app gets tokens from the platform instead of holding a long-lived secret; roles are still needed.",
      },
      {
        q: "Several Container Apps must pull from the same registry, and the access must exist before they start. Which identity fits best?",
        options: ["A user-assigned identity created and granted access first", "A system-assigned identity on each app", "An admin username and password on the registry", "A Global Administrator account"],
        answer: 0,
        why: "A user-assigned identity can be shared and granted roles before the apps exist.",
      },
      {
        q: "On an Azure VM, where does the app request a managed identity token?",
        options: ["login.microsoftonline.com with a stored password", "The Key Vault endpoint", "The Instance Metadata Service at 169.254.169.254", "The Azure portal"],
        answer: 2,
        why: "IMDS is a local, non-routable endpoint available only from inside the VM.",
      },
      {
        q: "An app was deleted and redeployed and now gets 403 from Key Vault. Its code is unchanged. What happened?",
        options: ["Key Vault was purged", "Tokens are never valid after redeploy", "The vault moved region", "Its system-assigned identity is new and has no role assignment"],
        answer: 3,
        why: "A recreated resource gets a new system-assigned principal, so old role assignments no longer apply.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each case say system- or user-assigned and why: a single web app reading one vault; ten VMs in a scale set reading the same storage container; a Container App that must pull its image at first start.",
        hint: "Think about lifecycle, sharing and whether access must exist before the resource.",
        solution: "Single web app: system-assigned, simplest and tied to the app.\nScale set: user-assigned, one identity shared by every instance.\nContainer App image pull: user-assigned, so the AcrPull role exists before the first start.",
      },
      {
        level: "medium",
        task: "Without any Azure compute, prove your code path locally: create a key vault in your lab group with RBAC, give your own user Key Vault Secrets Officer, add a secret, then run the explainer's Python code after az login. Expected evidence: the script prints the secret length. Cleanup: delete the group and purge the vault.",
        hint: "Key Vault charges per operation, which is tiny for a lab. Vault names are global and 3 to 24 characters. If secret set returns 403, wait a minute for the role to apply.",
        solution: "KV=kv-lab-api-$RANDOM\naz group create -n rg-lab-api -l westeurope --tags env=lab\naz keyvault create -g rg-lab-api -n $KV --enable-rbac-authorization true\nKV_ID=$(az keyvault show -n $KV --query id -o tsv)\nME=$(az ad signed-in-user show --query id -o tsv)\naz role assignment create --assignee $ME --role \"Key Vault Secrets Officer\" --scope $KV_ID\naz keyvault secret set --vault-name $KV --name payments-api-key --value demo-only\nKEY_VAULT_URL=https://$KV.vault.azure.net/ python read_secret.py\naz group delete -n rg-lab-api --yes\naz keyvault purge --name $KV",
      },
      {
        level: "hard",
        task: "Write a migration plan for an app whose Storage connection string sits in app settings, ending with shared key access disabled. Include verification and rollback.",
        hint: "Add identity access first, switch the code, verify, then remove the old path. Keep the key until you are sure.",
        solution: "1. Enable a managed identity on the app.\n2. Assign Storage Blob Data Contributor on the needed container.\n3. Deploy code using DefaultAzureCredential and the account URL.\n4. Verify: uploads succeed; storage logs show OAuth requests.\n5. Remove the connection string setting; rotate both account keys.\n6. Disable shared key access:\n   az storage account update -g RG -n ACCOUNT --allow-shared-key-access false\nRollback: re-enable shared key access and restore a new key in settings.",
      },
    ],
    faq: [
      {
        q: "Do managed identities cost anything?",
        a: "No. There is no charge for the identity itself; you pay only for the resources that use it.",
      },
      {
        q: "Can I use a managed identity from my laptop?",
        a: "No. Tokens are only issued to code running on the Azure resource. Locally, DefaultAzureCredential uses your own sign-in, such as az login, with the same code.",
      },
      {
        q: "Do I need to rotate a managed identity's credentials?",
        a: "No. Azure rotates the underlying credentials automatically. You only manage which roles the identity has.",
      },
      {
        q: "Can a managed identity reach services outside Azure?",
        a: "Only services that accept Microsoft Entra tokens. Some can trust it through workload identity federation; others still need a secret, which you would keep in Key Vault.",
      },
    ],
  },

  "azure-governance/azure-policy-and-locks": {
    plain: [
      "RBAC decides who may make changes. But even trusted people make mistakes: they create a database in the wrong country, forget a cost tag, or delete the wrong thing. Azure Policy and resource locks catch those mistakes.",
      "Azure Policy compares resources against rules. A rule might say every resource must have a cost-centre tag, or only West Europe and North Europe are allowed. When someone creates or updates a resource, policy checks it. Depending on the rule, it blocks the request, lets it through but reports it, or adjusts it, for example by adding a missing tag.",
      "Policy also scans what already exists and shows a compliance score, so you can see how many resources break a rule. That makes it safe to start with a rule that only reports, look at the results, and switch to blocking later.",
      "A resource lock is simpler. You put it on a resource, resource group or subscription, and it stops deletion (or, with ReadOnly, any change) by anyone, even an Owner, until the lock is removed. It turns a dangerous delete into a two-step, deliberate act.",
    ],
    deepDive: [
      {
        heading: "Definitions, initiatives and assignments",
        body: "A policy definition is a JSON rule with an if condition and a then effect. Azure ships hundreds of built-in definitions, such as Allowed locations, Require a tag on resources and Inherit a tag from the resource group if missing. Definitions take parameters, such as the list of allowed regions or the tag name.\n\nAn initiative, also called a policy set, groups several definitions, such as a security benchmark, so you assign them in one go. An assignment applies a definition or initiative at a scope with parameter values. Like RBAC, assignments are inherited downwards, and you can exclude child scopes. An assignment can also run with enforcement mode DoNotEnforce, which evaluates and reports compliance but never blocks or modifies, a useful way to trial a rule.",
        bullets: ["Definition: the rule and its effect", "Initiative: several definitions together", "Assignment: rule plus scope plus parameter values", "Exclusions and exemptions carve out exceptions"],
      },
      {
        heading: "Effects: deny, audit, modify and friends",
        body: "Deny rejects a create or update that breaks the rule, with the error RequestDisallowedByPolicy. Existing resources that break it are marked non-compliant but not changed. Audit allows the request and records a non-compliant result. Modify adds, replaces or removes tags and some properties during the request; it needs a managed identity on the assignment with a role such as Tag Contributor, and fixes existing resources only through a remediation task. Append adds fields, AuditIfNotExists and DeployIfNotExists look at a related resource, such as diagnostic settings, and DenyAction blocks specific actions such as delete.\n\nWhen several assignments apply, Azure evaluates them in a set order: Disabled first, then Append and Modify, then Deny, then Audit. This means a Modify policy that adds a missing tag runs before a Deny policy that requires the tag, so the two work well together.",
        visual: {
          type: "layers",
          title: "Order in which policy effects are evaluated",
          layers: [
            { label: "Disabled", detail: "Checked first; the rule is skipped." },
            { label: "Append and Modify", detail: "Request is changed, for example a tag added." },
            { label: "Deny", detail: "Changed request is checked; non-compliant requests stop." },
            { label: "Audit", detail: "Allowed request is logged as non-compliant if it breaks a rule." },
          ],
        },
      },
      {
        heading: "Requiring and inheriting tags",
        body: "Tag rules are the classic first policies. Require a tag on resource groups makes every new group carry, say, cost-centre. Inherit a tag from the resource group if missing then copies that value onto resources as they are created or updated. Together they give consistent cost reports with no extra effort for engineers.\n\nTwo details matter. Most tag definitions use the Indexed mode, which only evaluates resource types that support tags and location, so they do not break deployments of types that cannot be tagged. And existing resources are not fixed by Modify until you run a remediation task: az policy remediation create targets the assignment and processes existing non-compliant resources. Check the results in the compliance view, then repeat for other scopes.",
        bullets: ["Require on groups, inherit to resources", "Modify needs an assignment identity with a tag role", "Remediation tasks fix existing resources", "Use the same tag names your budgets and reports use"],
      },
      {
        heading: "Locks: CanNotDelete and ReadOnly",
        body: "Locks have two levels. CanNotDelete, shown as Delete in the portal, allows reads and changes but blocks deletion. ReadOnly blocks deletion and every change, which sounds safer but often breaks things: listing storage account keys is a POST action and is blocked, and some services cannot scale or update under a ReadOnly lock. Use CanNotDelete for production resources and shared infrastructure, and ReadOnly only where you understand the side effects.\n\nLocks are inherited, apply to everyone, and only affect the control plane. A lock on a storage account stops someone deleting the account, but not deleting blobs inside it; use soft delete and versioning for that. Creating and removing locks needs Microsoft.Authorization/locks permissions, which Owner and User Access Administrator have. A CanNotDelete lock on any resource in a group also blocks deleting the whole group.",
        bullets: ["CanNotDelete: change yes, delete no", "ReadOnly: no changes, can break normal operations", "Locks do not protect data inside a resource", "Owner or User Access Administrator manages locks"],
      },
      {
        heading: "Diagnosing and recovering from a blocked deployment",
        body: "When a deployment fails, read the error code first. RequestDisallowedByPolicy means a deny policy matched; the error details name the policy assignment and definition, and often the field that failed. ScopeLocked means a lock blocked the operation. AuthorizationFailed is RBAC, not policy.\n\nThen choose the right fix. Most of the time the template is wrong: change the region, add the tag, or pick an allowed SKU, and redeploy. If the resource genuinely needs an exception, create a policy exemption with a category (Waiver or Mitigated), a reason and an expiry date, scoped as narrowly as possible. Avoid deleting or loosening the assignment for everyone. For locks, remove the lock deliberately, do the change, and put it back. The Activity log keeps a record of the denied operations for later review.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Which guardrail fits the problem?",
        root: "What do you want to prevent or enforce?",
        children: [
          { label: "Who can act", children: ["Azure RBAC role assignments"] },
          { label: "What resources may look like", children: ["Policy with deny for hard rules", "Policy with audit to measure first"] },
          { label: "Missing or inconsistent settings", children: ["Policy with modify or deployIfNotExists", "Remediation task for existing resources"] },
          { label: "Accidental deletion", children: ["CanNotDelete lock", "Soft delete for data inside"] },
        ],
      },
    ],
    examples: [
      {
        title: "Requiring a cost-centre tag without breaking anyone",
        explanation: "Prerequisites: Owner or Resource Policy Contributor on the subscription (plus rights to assign roles for the modify identity). Week one: assign Require a tag on resource groups with tagName set to cost-centre and enforcement mode DoNotEnforce, and assign the inherit-tag policy with a system-assigned identity. Review the compliance view and tell teams which groups need the tag. Week two: switch the first assignment to Default enforcement, then run a remediation task for the inherit policy. Evidence: new untagged groups fail with RequestDisallowedByPolicy and resources show the inherited tag. Rollback: delete the assignments.",
        code: {
          lang: "bash",
          code: "SUB=/subscriptions/<subscription-id>\nREQ=$(az policy definition list --query \"[?displayName=='Require a tag on resource groups'].name | [0]\" -o tsv)\nINH=$(az policy definition list --query \"[?displayName=='Inherit a tag from the resource group if missing'].name | [0]\" -o tsv)\n\naz policy assignment create -n require-cc --policy $REQ --scope $SUB \\\n  --params '{\"tagName\":{\"value\":\"cost-centre\"}}' --enforcement-mode DoNotEnforce\n\naz policy assignment create -n inherit-cc --policy $INH --scope $SUB \\\n  --params '{\"tagName\":{\"value\":\"cost-centre\"}}' \\\n  --mi-system-assigned --location westeurope --identity-scope $SUB --role \"Tag Contributor\"\n\naz policy remediation create -n fix-inherit-cc --policy-assignment inherit-cc",
        },
      },
      {
        title: "A deployment blocked by policy and a lock",
        explanation: "An engineer deploys a storage account to eastus and the deployment fails with RequestDisallowedByPolicy. The error names the allowed-locations assignment on the Workloads management group. The engineer changes the template to westeurope and redeploys successfully; no exemption is needed. Later, cleanup of the old test group fails with ScopeLocked: a CanNotDelete lock sits on a shared key vault inside it. After confirming the vault is no longer used, the engineer removes the lock with az lock delete, deletes the group, and records the change in the team log.",
      },
    ],
    cheatSheet: [
      "Policy controls what resources look like; RBAC controls who can act; locks stop deletes or changes.",
      "Start new rules with audit or DoNotEnforce, read compliance, then enforce.",
      "Evaluation order: Disabled, then Append and Modify, then Deny, then Audit.",
      "Modify needs an assignment identity and a remediation task for existing resources.",
      "RequestDisallowedByPolicy = deny policy. ScopeLocked = lock. AuthorizationFailed = RBAC.",
      "az lock create -n keep -g RG --lock-type CanNotDelete protects a whole resource group.",
      "Prefer a narrow, expiring policy exemption over loosening an assignment for everyone.",
    ],
    quiz: [
      {
        q: "Which policy effect lets a request through but marks the resource non-compliant?",
        options: ["Deny", "Modify", "Disabled", "Audit"],
        answer: 3,
        why: "Audit records the result without blocking or changing the request.",
      },
      {
        q: "A Modify policy that adds a tag does not change resources that existed before it was assigned. What fixes them?",
        options: ["Reassigning RBAC roles", "A remediation task for the assignment", "A ReadOnly lock", "Deleting the policy definition"],
        answer: 1,
        why: "Modify acts on new requests; existing resources are fixed by a remediation task.",
      },
      {
        q: "Your deployment fails with ScopeLocked. What blocked it?",
        options: ["A resource lock on the resource or a parent", "A deny policy", "A missing role assignment", "An exhausted quota"],
        answer: 0,
        why: "ScopeLocked is the error returned when a lock prevents the operation.",
      },
      {
        q: "Why is ReadOnly often a poor choice for a production storage account?",
        options: ["It deletes data after 30 days", "It costs extra", "It blocks POST operations such as listing keys, breaking normal tooling", "It disables encryption"],
        answer: 2,
        why: "ReadOnly blocks all control-plane writes, including some actions that look like reads.",
      },
      {
        q: "A team has a valid reason to deploy one resource to a disallowed region for three months. What is the best fix?",
        options: ["Delete the allowed-locations assignment", "Make the team Owner", "Add a ReadOnly lock", "Create a scoped policy exemption with an expiry date"],
        answer: 3,
        why: "An exemption is narrow, documented and expires, leaving the rule in place for everyone else.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Classify each error and name the first thing you would check: RequestDisallowedByPolicy, ScopeLocked, AuthorizationFailed.",
        hint: "Policy, lock, RBAC.",
        solution: "RequestDisallowedByPolicy: a deny policy; read the assignment named in the error.\nScopeLocked: a lock; list locks on the resource and its parents.\nAuthorizationFailed: RBAC; list the caller's role assignments at the scope.",
      },
      {
        level: "medium",
        task: "In your lab group, assign Allowed locations with only westeurope, try to create a storage account in eastus, capture the error, then create it in westeurope. Cleanup: delete the assignment and the group. Allow a few minutes after assigning before testing.",
        hint: "Look up the definition name by display name; the parameter is listOfAllowedLocations.",
        solution: "RG_ID=$(az group create -n rg-lab-api -l westeurope --tags env=lab --query id -o tsv)\nDEF=$(az policy definition list --query \"[?displayName=='Allowed locations'].name | [0]\" -o tsv)\naz policy assignment create -n lab-locations --policy $DEF --scope $RG_ID \\\n  --params '{\"listOfAllowedLocations\":{\"value\":[\"westeurope\"]}}'\naz storage account create -n stlab$RANDOM -g rg-lab-api -l eastus --sku Standard_LRS\n# Expected: RequestDisallowedByPolicy naming lab-locations\naz storage account create -n stlab$RANDOM -g rg-lab-api -l westeurope --sku Standard_LRS\naz policy assignment delete -n lab-locations --scope $RG_ID\naz group delete -n rg-lab-api --yes",
      },
      {
        level: "hard",
        task: "Protect a lab key vault with a CanNotDelete lock, prove the resource group can no longer be deleted, then remove the lock and clean up. Record the error you see as evidence.",
        hint: "az lock create supports --resource, --resource-type and --resource-group; az lock delete takes the same arguments.",
        solution: "az group create -n rg-lab-api -l westeurope --tags env=lab\nKV=kv-lab-$RANDOM\naz keyvault create -g rg-lab-api -n $KV\naz lock create -n keep-kv --lock-type CanNotDelete -g rg-lab-api \\\n  --resource $KV --resource-type Microsoft.KeyVault/vaults\naz group delete -n rg-lab-api --yes   # Expected: fails with ScopeLocked\naz lock delete -n keep-kv -g rg-lab-api --resource $KV --resource-type Microsoft.KeyVault/vaults\naz group delete -n rg-lab-api --yes\naz keyvault purge --name $KV",
      },
    ],
    faq: [
      {
        q: "Does Azure Policy cost money?",
        a: "Policy evaluation of Azure resources is free. Some features built on it, such as guest configuration for machines outside Azure, can have charges.",
      },
      {
        q: "How long after assigning a policy does it start working?",
        a: "Usually within minutes for new requests. The first full compliance scan of existing resources can take longer; az policy state trigger-scan starts one on demand.",
      },
      {
        q: "Can a lock stop someone deleting files in a storage account?",
        a: "No. Locks apply to management operations on the account, not to the data. Use soft delete, versioning and RBAC data roles to protect blobs.",
      },
      {
        q: "Should I use policy or RBAC to stop people creating expensive VM sizes?",
        a: "Policy. RBAC decides whether someone may create VMs at all; a policy such as Allowed virtual machine size SKUs decides which sizes are acceptable.",
      },
    ],
  },
};

export default extra;
