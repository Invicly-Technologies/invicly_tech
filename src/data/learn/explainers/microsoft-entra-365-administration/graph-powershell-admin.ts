import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "graph-powershell-admin/microsoft-graph-permissions": {
    summary:
      "Microsoft Graph is the single web API in front of Microsoft Entra ID and Microsoft 365, so users, groups, sign-ins and licences can all be read with one kind of request. Every call needs a permission, granted either on behalf of a signed-in person (delegated) or to an app running on its own (application). A good reader asks for the smallest permission, pages through large results and backs off politely when Graph says it is busy.",
    analogy:
      "Graph is a library front desk: a delegated permission is a member borrowing with their own card, an application permission is the archive's own staff badge, and paging is collecting a long order one trolley at a time.",
    visuals: [
      {
        type: "compare",
        title: "Delegated versus application permissions",
        columns: [
          { title: "Delegated", points: ["A person signs in", "Access is the overlap of the permission and that person's rights", "Users or admins can consent, depending on the permission", "Good for admin tools and Graph Explorer"] },
          { title: "Application", points: ["No person signs in", "Access is whatever the permission allows, tenant-wide", "Always needs admin consent", "Good for scheduled jobs; guard the credential"] },
        ],
      },
      {
        type: "sequence",
        title: "Reading every user, one page at a time",
        actors: ["Script", "Microsoft Graph"],
        messages: [
          { from: 0, to: 1, label: "GET /users?$select=id,displayName&$top=999" },
          { from: 1, to: 0, label: "200: value[...] plus @odata.nextLink" },
          { from: 0, to: 1, label: "GET the nextLink URL exactly as given" },
          { from: 1, to: 0, label: "429 Too Many Requests, Retry-After: 10" },
          { from: 0, to: 1, label: "Wait 10 seconds, send the same request again" },
          { from: 1, to: 0, label: "200: last page, no nextLink, so stop" },
        ],
      },
    ],
    keyPoints: [
      "Pick the narrowest permission that does the job: User.Read.All to read users, not Directory.ReadWrite.All.",
      "Delegated access can never exceed what the signed-in admin could do in the portal; application access can.",
      "Admin consent is a tenant-wide grant. Review who granted what under Enterprise applications.",
      "Follow @odata.nextLink until it disappears; never build page URLs yourself.",
      "On HTTP 429, wait for the Retry-After value, then retry. The Graph SDKs do this for you.",
    ],
    terms: [
      { term: "Microsoft Graph", meaning: "The REST API at graph.microsoft.com for Entra ID and Microsoft 365 data." },
      { term: "Scope", meaning: "A named permission such as User.Read.All that a token carries." },
      { term: "Admin consent", meaning: "An administrator approving a permission for the whole tenant." },
      { term: "@odata.nextLink", meaning: "The URL for the next page of results; absent on the last page." },
      { term: "Throttling", meaning: "Graph refusing extra requests for a while, signalled by HTTP 429." },
      { term: "Graph Explorer", meaning: "A browser tool for trying Graph requests with delegated permissions." },
    ],
    example: {
      lang: "powershell",
      code: "# Read-only session with the smallest scopes needed\nConnect-MgGraph -Scopes 'User.Read.All','Group.Read.All'\n(Get-MgContext).Scopes   # confirm what the token holds\n\n# -All follows @odata.nextLink for you\n$users = Get-MgUser -All -Property Id,DisplayName,UserPrincipalName,AccountEnabled |\n  Select-Object Id,DisplayName,UserPrincipalName,AccountEnabled\n$users.Count\n\nDisconnect-MgGraph",
      caption: "Read all users with delegated, read-only scopes, then sign out.",
    },
    pitfalls: [
      "Granting Directory.ReadWrite.All or an application permission because a forum post said so, when a read-only delegated scope was enough.",
      "Reading only the first page and reporting 100 users when the tenant has 1,400.",
      "Logging full responses or tokens, which spreads personal data and secrets into log files.",
    ],
    check: [
      { q: "A delegated call with User.ReadWrite.All is made by a help-desk admin. Can it change a Global Administrator's profile?", a: "No. Delegated access is limited to what the signed-in admin's own role allows, whatever the scope says." },
      { q: "How do you know you have reached the last page?", a: "The response has no @odata.nextLink property." },
      { q: "What should a script do when it gets HTTP 429?", a: "Wait for the number of seconds in the Retry-After header, then send the same request again." },
    ],
  },

  "graph-powershell-admin/microsoft-admin-dry-run": {
    summary:
      "Onboarding and offboarding scripts touch real accounts, so they must be safe to run twice, show their plan before acting and leave a record of what changed. Microsoft Graph PowerShell plus the built-in ShouldProcess support gives you a -WhatIf dry run, a confirmation prompt and a natural place to write a rollback inventory.",
    analogy:
      "It is like a surgeon's checklist: confirm the patient, mark the site, get a second signature, and note every instrument used so the count can be checked afterwards.",
    visuals: [
      {
        type: "flow",
        title: "A safe change run",
        steps: [
          { label: "Read input", detail: "CSV row or ticket for one person" },
          { label: "Read current state", detail: "Look up user, groups and licences" },
          { label: "Plan", detail: "List only the differences" },
          { label: "Approve", detail: "A second person checks the -WhatIf plan" },
          { label: "Apply", detail: "Run each step through ShouldProcess" },
          { label: "Record", detail: "Write before and after values to an inventory" },
        ],
      },
    ],
    keyPoints: [
      "Connect with the fewest scopes the run needs and check them with Get-MgContext.",
      "Idempotent means check first, then act: adding a member who is already in the group should be a no-op, not an error.",
      "Add [CmdletBinding(SupportsShouldProcess)] so -WhatIf and -Confirm work for free.",
      "Approval should happen on the dry-run output, not on the script source.",
      "Write a rollback inventory (what was there before, what you changed) as you go, not afterwards.",
    ],
    terms: [
      { term: "Idempotent", meaning: "Running it again gives the same end state and makes no extra changes." },
      { term: "Dry run", meaning: "A run that prints what it would do without changing anything." },
      { term: "ShouldProcess", meaning: "The PowerShell method that powers -WhatIf and -Confirm." },
      { term: "Rollback inventory", meaning: "A record of prior values so each change can be reversed." },
      { term: "Least scopes", meaning: "Requesting only the Graph permissions the run actually uses." },
    ],
    example: {
      lang: "powershell",
      code: "function Add-IvGroupMember {\n  [CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'Medium')]\n  param([string]$UserId, [string]$GroupId)\n  $current = Get-MgGroupMember -GroupId $GroupId -All | Select-Object -ExpandProperty Id\n  if ($UserId -in $current) { Write-Verbose 'Already a member'; return }\n  if ($PSCmdlet.ShouldProcess(\"group $GroupId\", \"add user $UserId\")) {\n    New-MgGroupMember -GroupId $GroupId -DirectoryObjectId $UserId\n    [pscustomobject]@{ Action='AddMember'; UserId=$UserId; GroupId=$GroupId; Undo='Remove-MgGroupMemberByRef' }\n  }\n}\n# Dry run first:  Add-IvGroupMember -UserId $u -GroupId $g -WhatIf",
      caption: "Check, then act; -WhatIf prints the plan and the returned object feeds the rollback inventory.",
    },
    pitfalls: [
      "Calling New-MgGroupMember blindly, so a re-run fails halfway and leaves the person partly onboarded.",
      "Deleting the user as the first offboarding step, which loses the easy undo and starts the 30-day soft-delete clock early.",
      "Running with a Global Administrator session for convenience instead of the scopes the task needs.",
    ],
    check: [
      { q: "What makes an add-to-group step idempotent?", a: "It reads current membership first and skips the add when the user is already a member." },
      { q: "Which attribute lets a function support -WhatIf?", a: "[CmdletBinding(SupportsShouldProcess)], with the change wrapped in $PSCmdlet.ShouldProcess(...)." },
      { q: "What should a rollback inventory row contain?", a: "The object, the action taken, the value before and after, the time, the operator and the command that undoes it." },
    ],
  },

  "graph-powershell-admin/adjacent-microsoft-admin-services": {
    summary:
      "An identity admin soon gets pulled into services that sit next to Entra ID: Power Platform environments and data policies, Microsoft 365 Copilot readiness, and Entra network access products. Each one relies on the same users, groups and permissions, so mistakes in identity or sharing show up there too.",
    analogy:
      "Identity is the building's key system; Power Platform, Copilot and network access are new wings that reuse the same keys, so a badly cut key opens more doors than before.",
    visuals: [
      {
        type: "tree",
        title: "Where each adjacent service is managed",
        root: "Adjacent admin services",
        children: [
          { label: "Power Platform admin center", children: ["Environments", "Data policies (DLP) for connectors", "Managed Environments"] },
          { label: "Microsoft 365 admin center", children: ["Copilot licences", "Copilot settings and readiness"] },
          { label: "SharePoint admin center and Purview", children: ["Oversharing reports", "Sensitivity labels", "Restricted access controls"] },
          { label: "Entra admin center", children: ["Global Secure Access", "Internet Access and Private Access", "Agent and workload identities"] },
        ],
      },
      {
        type: "compare",
        title: "Power Platform data policy connector groups",
        columns: [
          { title: "Business", points: ["Approved for company data", "Can share data with other Business connectors", "Example: SharePoint, Outlook"] },
          { title: "Non-business", points: ["Default group for new connectors", "Cannot be combined with Business in one app or flow", "Example: personal social apps"] },
          { title: "Blocked", points: ["Cannot be used at all in scope", "Some Microsoft connectors cannot be blocked", "Example: unknown file-sharing services"] },
        ],
      },
    ],
    keyPoints: [
      "Separate Power Platform work into environments (default, sandbox, production, developer) and protect each with a data policy.",
      "Copilot returns only what a user can already open, so fix oversharing before you assign licences.",
      "Copilot needs a qualifying Microsoft 365 base licence plus the paid Microsoft 365 Copilot add-on for in-app use.",
      "Global Secure Access is Entra's network access service: Internet Access for web traffic and Private Access for internal apps.",
      "Treat agent and app identities like admin accounts: owner, narrow permissions, review date.",
    ],
    terms: [
      { term: "Environment", meaning: "A Power Platform container for apps, flows and data with its own security." },
      { term: "Data policy (DLP)", meaning: "Rules that decide which connectors may be used together in an environment." },
      { term: "Oversharing", meaning: "Content readable by far more people than need it, often via broad links." },
      { term: "Global Secure Access", meaning: "The Entra service behind Internet Access and Private Access." },
      { term: "Grounding", meaning: "Copilot fetching tenant content the user can access to build an answer." },
    ],
    pitfalls: [
      "Letting everyone build in the default environment with no data policy, then finding flows copying mail to personal storage.",
      "Assigning Copilot licences before checking sites shared with Everyone except external users.",
      "Treating network access products as a VPN replacement without first planning Conditional Access and client rollout.",
    ],
    check: [
      { q: "Why review data permissions before a Copilot rollout?", a: "Copilot can surface any file the user can already reach, so old broad sharing becomes easy to find." },
      { q: "A flow uses SharePoint (Business) and a personal social connector (Non-business). What happens?", a: "The data policy blocks the flow because it mixes the two groups." },
      { q: "Which Entra product family secures access to internal apps without a classic VPN?", a: "Microsoft Entra Private Access, part of Global Secure Access." },
    ],
  },
};

export default explainers;
