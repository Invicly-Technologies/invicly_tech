import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "graph-powershell-admin/microsoft-graph-permissions": {
    plain: [
      "Most of what you click in the Entra and Microsoft 365 admin centres is stored behind one web API called Microsoft Graph. You send a request such as GET https://graph.microsoft.com/v1.0/users and get back JSON. Learning Graph means you can answer questions like who has no manager or which guests never signed in, without clicking through hundreds of pages.",
      "Graph never trusts a request on its own. Each request carries a token, and the token lists permissions, also called scopes. User.Read.All lets you read every user. Group.Read.All lets you read groups. Anything with ReadWrite can change data, so ask for it only when you really need to change something.",
      "There are two ways to hold a permission. With delegated permissions you sign in yourself, and Graph lets you do only what both the scope and your own admin role allow. With application permissions a script signs in as itself with a certificate or secret and gets the scope across the whole tenant. Application permissions always need an administrator to grant admin consent.",
      "Big lists come back in pages. A response holds a value array and, if more remain, an @odata.nextLink URL. You keep calling that URL until it is gone. If you send too many requests, Graph answers 429 Too Many Requests with a Retry-After header saying how many seconds to wait. Patient scripts wait and try again.",
      "Start safely in Graph Explorer, a free web tool that signs you in with delegated permissions. Use a lab or trial tenant, not production, and use read-only scopes until you understand the results.",
    ],
    deepDive: [
      {
        heading: "How effective access is worked out",
        body: "For a delegated call, Graph checks two things: the scope in the token and the signed-in user's rights. The result is the overlap. A User Administrator holding a token with User.ReadWrite.All still cannot reset a Global Administrator's password, because the role does not allow it. That overlap is why delegated tools are safer for people doing interactive work.\n\nFor an application call there is no user, so the app gets the full reach of the granted application permission. User.ReadWrite.All as an application permission can edit any user in the tenant. Protect such apps like admin accounts: give them an owner, use a certificate or managed identity instead of a client secret where possible, and review their consent grants. Some APIs let you narrow application access further, for example Exchange application access policies or RBAC for applications, and Sites.Selected for SharePoint.",
        bullets: ["Delegated: scope AND user role", "Application: scope only, tenant-wide", "Prefer Read over ReadWrite, specific over Directory.*", "Review grants in Entra admin center, Enterprise applications, Permissions"],
        visual: {
          type: "layers",
          title: "What a delegated request must pass",
          layers: [
            { label: "Token is valid", detail: "Signed by Entra ID, not expired, right audience" },
            { label: "Scope present", detail: "For example User.Read.All was consented" },
            { label: "User role allows it", detail: "Directory role or ownership covers the target" },
            { label: "Licence or feature allows it", detail: "For example sign-in logs via API need Entra ID P1 or P2" },
            { label: "Data returned", detail: "Only the properties you asked for with $select" },
          ],
        },
      },
      {
        heading: "Consent: who can approve what",
        body: "Consent is the record that a permission was approved. Low-risk delegated permissions such as User.Read (read your own profile) can be approved by users, if the tenant's user consent settings allow it. High-privilege delegated permissions and all application permissions need admin consent, given by a role such as Privileged Role Administrator, Cloud Application Administrator or Application Administrator, depending on the permission.\n\nWhen you run Connect-MgGraph -Scopes the first time, you see a consent prompt for the Microsoft Graph Command Line Tools app. Granting it for your organisation applies to everyone who uses that app, so read the list before ticking the box. Many tenants turn off user consent and use the admin consent workflow, where users request access and a reviewer approves it.",
        bullets: ["User consent: only low-risk scopes, if allowed", "Admin consent: tenant-wide, recorded on the service principal", "Admin consent workflow lets users request instead of being blocked silently"],
      },
      {
        heading: "Paging, $select and $filter",
        body: "Large collections are paged. For users the default page size is 100 and $top can raise it to 999. Each page includes @odata.nextLink while more data remains. Treat that link as opaque: call it exactly, because it contains a skip token you must not edit.\n\nAsk only for what you need. $select=id,displayName,userPrincipalName shrinks responses and avoids pulling personal data you have no reason to hold. $filter narrows results on the server, for example accountEnabled eq false. Some richer queries, such as $count or filtering on certain properties, are advanced queries that need the header ConsistencyLevel: eventual plus $count=true. In Graph PowerShell, -All follows nextLink for you, and -ConsistencyLevel eventual with -CountVariable handles the advanced case.",
        bullets: ["Default users page: 100; $top up to 999", "Follow @odata.nextLink as given", "$select reduces data and risk", "Advanced queries: ConsistencyLevel eventual and $count"],
      },
      {
        heading: "Throttling and quotas",
        body: "Graph protects itself with limits per app, per tenant and per service. When you cross one, it returns HTTP 429 and usually a Retry-After header in seconds. The correct response is to wait that long and resend the same request. If there is no header, back off exponentially: 2, 4, 8 seconds and so on. The Microsoft Graph SDKs and the PowerShell SDK include a retry handler that already does this.\n\nTo avoid throttling, reduce calls rather than retrying harder. Use $select, filter on the server, use delta queries to fetch only changes since last time, and bundle up to 20 requests in one JSON batch call. Run large reports outside office hours and cache results you will read again.",
        bullets: ["429 means wait, not fail", "Honour Retry-After exactly", "Batch up to 20 requests per $batch call", "Delta queries fetch only what changed"],
      },
      {
        heading: "Logs that do not leak",
        body: "Admin scripts are often run again months later, so their logs become evidence. Make them useful and safe. Record the request path, status code, request-id header, item counts and timings. Do not record bearer tokens, client secrets, full response bodies or personal fields you did not need. If you must identify a person, log the object ID rather than the name and email.\n\nThe request-id and client-request-id values let Microsoft support find your call if something goes wrong, so they are worth keeping. Store logs where only admins can read them, and set a retention period that matches your organisation's policy.",
        bullets: ["Keep: path, status, request-id, counts, time", "Drop: tokens, secrets, full bodies", "Prefer object IDs over names in logs"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "From first query to scheduled report",
        steps: [
          { label: "Graph Explorer", detail: "Try the query in a lab tenant" },
          { label: "PowerShell, delegated", detail: "Connect-MgGraph with read scopes" },
          { label: "Add paging and $select", detail: "Use -All and -Property" },
          { label: "App registration", detail: "Certificate, application permission, admin consent" },
          { label: "Schedule and log", detail: "Redacted logs with request-id" },
        ],
      },
    ],
    examples: [
      {
        title: "Find disabled accounts that still hold licences",
        explanation: "Prerequisites: Graph PowerShell installed (Install-Module Microsoft.Graph -Scope CurrentUser) and a lab tenant. The script reads only. Expected evidence: a CSV listing object IDs and licence counts. Cleanup: Disconnect-MgGraph and delete the CSV when the review is done.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes 'User.Read.All'\n$disabled = Get-MgUser -All -Filter 'accountEnabled eq false' `\n  -Property Id,UserPrincipalName,AssignedLicenses\n$disabled |\n  Where-Object { $_.AssignedLicenses.Count -gt 0 } |\n  Select-Object Id,UserPrincipalName,@{n='Licences';e={$_.AssignedLicenses.Count}} |\n  Export-Csv .\\disabled-with-licences.csv -NoTypeInformation\nDisconnect-MgGraph",
        },
      },
      {
        title: "Handle paging and throttling with raw requests",
        explanation: "Sometimes you need the raw REST call, for example for a beta property. Invoke-MgGraphRequest reuses your Graph session. This loop follows nextLink and waits when it gets a 429. In real runs the SDK retries for you; the loop shows what that means.",
        code: {
          lang: "powershell",
          code: "$uri = 'https://graph.microsoft.com/v1.0/groups?$select=id,displayName&$top=999'\n$all = @()\nwhile ($uri) {\n  try {\n    $page = Invoke-MgGraphRequest -Method GET -Uri $uri\n    $all += $page.value\n    $uri = $page.'@odata.nextLink'\n  } catch {\n    $wait = $_.Exception.Response.Headers.RetryAfter.Delta.TotalSeconds\n    if (-not $wait) { throw }\n    Start-Sleep -Seconds $wait\n  }\n}\n\"Groups: $($all.Count)\"",
        },
      },
    ],
    cheatSheet: [
      "Connect-MgGraph -Scopes 'User.Read.All' starts a delegated session with one scope.",
      "(Get-MgContext).Scopes shows the permissions your current token holds.",
      "Get-MgUser -All follows @odata.nextLink; without -All you get the first page only.",
      "Delegated access = scope AND the signed-in user's role. Application access = scope only.",
      "HTTP 429: wait Retry-After seconds, then resend. Never hammer.",
      "Use $select (or -Property) to fetch only the fields you need.",
      "Advanced queries need ConsistencyLevel: eventual and $count=true.",
      "Graph Explorer: developer.microsoft.com/graph/graph-explorer",
    ],
    quiz: [
      {
        q: "A scheduled script runs at night with nobody signed in. Which permission type does it need?",
        options: ["Delegated permission with user consent", "Application permission with admin consent", "No permission, because it runs on a server", "A Global Administrator's password stored in the script"],
        answer: 1,
        why: "Unattended scripts have no user, so they use application permissions, which always require admin consent.",
      },
      {
        q: "Your first call returns 100 users and an @odata.nextLink. What does that mean?",
        options: ["The tenant has exactly 100 users", "The token expired", "More results exist; call the nextLink URL", "You must add $count=true"],
        answer: 2,
        why: "nextLink means another page is waiting; keep calling it until it is absent.",
      },
      {
        q: "Which is the narrowest permission for listing users' names and UPNs?",
        options: ["Directory.ReadWrite.All", "User.ReadWrite.All", "Directory.Read.All", "User.Read.All"],
        answer: 3,
        why: "User.Read.All reads user objects and nothing else; the others are broader or allow writes.",
      },
      {
        q: "Graph returns 429 with Retry-After: 30. What is the right response?",
        options: ["Wait 30 seconds and resend the same request", "Retry immediately in a tight loop", "Switch to an application permission", "Lower $top to 1 and continue at once"],
        answer: 0,
        why: "Retry-After tells you exactly how long to wait before trying the same request again.",
      },
      {
        q: "What should a redacted admin log keep?",
        options: ["The bearer token, for replay", "Full JSON bodies of every response", "Request path, status code and request-id", "Users' display names and phone numbers"],
        answer: 2,
        why: "Path, status and request-id are enough to trace a call without leaking secrets or personal data.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "In Graph Explorer, signed in to a lab tenant, list users showing only displayName and userPrincipalName. Then open the Modify permissions tab and note which permission the call needed.",
        hint: "Use $select in the query string.",
        solution: "GET https://graph.microsoft.com/v1.0/users?$select=displayName,userPrincipalName\nModify permissions shows User.ReadBasic.All, User.Read.All or Directory.Read.All;\nconsent to User.Read.All if none is granted. Expected: 200 OK with a value array.",
      },
      {
        level: "medium",
        task: "Write a PowerShell command that counts all guest users using an advanced query, without downloading every user.",
        hint: "Filter on userType and request a count with eventual consistency.",
        solution: "Connect-MgGraph -Scopes 'User.Read.All'\nGet-MgUser -Filter \"userType eq 'Guest'\" -ConsistencyLevel eventual `\n  -CountVariable guestCount -Top 1 -Property Id | Out-Null\n\"Guests: $guestCount\"\nDisconnect-MgGraph",
      },
      {
        level: "hard",
        task: "Design the permissions for a nightly job that reports group memberships to a CSV. Say which app type, permission, credential and log fields you would use, and how you would prove it cannot change data.",
        hint: "Think application permission, read-only, certificate, and a consent review.",
        solution: "App registration owned by the IT lead; certificate credential (no client secret).\nApplication permission: GroupMember.Read.All only; admin consent recorded.\nNo ReadWrite scopes, so writes return 403; prove it with one test write in the lab.\nLogs: path, status, request-id, item counts, duration; no tokens or bodies.\nReview the grant and certificate expiry every quarter.",
      },
    ],
    faq: [
      { q: "Do I need a paid licence to use Microsoft Graph?", a: "No, Graph itself is free to call. Some data behind it needs licences, for example reading sign-in logs through the API needs Microsoft Entra ID P1 or P2 in the tenant." },
      { q: "Should I still use the AzureAD or MSOnline PowerShell modules?", a: "No. Both are retired. Use the Microsoft Graph PowerShell SDK (the Microsoft.Graph module) instead." },
      { q: "What is the difference between v1.0 and beta?", a: "v1.0 is the supported, stable API for production scripts. Beta has newer features that can change or disappear, so avoid it for anything you rely on." },
      { q: "Why does Graph Explorer show data I did not expect to see?", a: "It uses your own account with delegated permissions, so it shows what your role can see. Use a lab tenant and a non-admin test account to check what normal users see." },
    ],
  },

  "graph-powershell-admin/microsoft-admin-dry-run": {
    plain: [
      "When someone joins, an admin creates their account, adds groups, gives licences and sets up mail. When they leave, the admin does the reverse. Doing this by hand is slow and easy to get wrong, so many teams use a PowerShell script. A script repeats mistakes as fast as it repeats good work, though, so it must be built carefully.",
      "Safe scripts follow a few rules. They connect with only the permissions they need. Each step checks the current state before changing it, so running the script twice does no harm. This property is called idempotency.",
      "Before changing anything, the script prints a plan: what it would create, add or remove. PowerShell has this built in. If your function declares SupportsShouldProcess, you can run it with -WhatIf to see the plan, or -Confirm to be asked before each change.",
      "A second person reads the plan and approves it. Then the script runs for real and writes a rollback inventory: a file listing each change, what was there before, and the command that undoes it. If something goes wrong, you can reverse exactly what happened.",
      "Practise in a lab or trial tenant with fake users such as ada.test@contoso.example. If you have no tenant, run the same logic against a JSON file of mock users and groups; the planning and inventory parts work the same way.",
    ],
    deepDive: [
      {
        heading: "Connect with least scopes",
        body: "Write down the operations first, then choose scopes. Creating users and setting properties needs User.ReadWrite.All. Adding group members needs GroupMember.ReadWrite.All. Assigning a licence directly needs User.ReadWrite.All or LicenseAssignment.ReadWrite.All, but group-based licensing means you only change group membership. Revoking sessions needs User.RevokeSessions.All or User.ReadWrite.All.\n\nThe signed-in admin also needs a matching role, such as User Administrator plus Groups Administrator, ideally activated through PIM for the session. After connecting, check (Get-MgContext).Scopes and stop the script if anything extra or missing appears. Disconnect at the end so the token does not linger in the session.",
        bullets: ["Onboard: User.ReadWrite.All, GroupMember.ReadWrite.All", "Offboard: add User.RevokeSessions.All", "Prefer group-based licensing over direct assignment", "Fail fast if scopes differ from the plan"],
      },
      {
        heading: "Making each step idempotent",
        body: "An idempotent step reads, compares and only then writes. For a new user, look up the UPN first; if it exists, compare its properties and update only what differs. For group membership, read the members and skip users already present. For removal, skip if the user is already gone.\n\nAlso decide what counts as the same object. Use a stable key such as employeeId rather than the display name, because names change. Make the script stop on unexpected states, for example two accounts with the same employeeId, instead of guessing. A re-run after a failure should continue from where it stopped and finish with the same end state.",
        bullets: ["Read, compare, then write", "Match on a stable key such as employeeId", "Stop on ambiguity; do not guess", "Re-runs finish the job without duplicates"],
        visual: {
          type: "cycle",
          title: "The idempotent step loop",
          steps: [
            { label: "Desired state", detail: "From the HR row or ticket" },
            { label: "Read actual state", detail: "Query Graph" },
            { label: "Compare", detail: "Find the difference, if any" },
            { label: "Apply difference", detail: "Through ShouldProcess" },
            { label: "Verify", detail: "Read again and confirm" },
          ],
        },
      },
      {
        heading: "Dry runs with ShouldProcess",
        body: "Add [CmdletBinding(SupportsShouldProcess)] to an advanced function and wrap each change in if ($PSCmdlet.ShouldProcess(target, action)). Running with -WhatIf prints lines like What if: Performing the operation \"add user\" on target \"group Sales\" and changes nothing. Running with -Confirm asks before each change.\n\nSet ConfirmImpact to High on destructive actions such as disabling or deleting an account; PowerShell then prompts automatically when $ConfirmPreference is at its default of High. -WhatIf flows down to cmdlets that support it, but Graph SDK cmdlets do not all honour -WhatIf themselves, so always guard the Graph call with your own ShouldProcess check. For approvals, capture the -WhatIf output to a file and attach it to the ticket.",
        bullets: ["-WhatIf: show plan, change nothing", "-Confirm: prompt per change", "ConfirmImpact High for disable or delete", "Guard every Graph write with ShouldProcess"],
      },
      {
        heading: "Approval and the rollback inventory",
        body: "Approval works best on evidence, not trust. The requester runs the dry run, saves the plan and a second admin compares it with the HR request. Only then is the real run allowed, ideally by a different person or by a pipeline that requires an approver.\n\nDuring the real run, append one row per change to a CSV or JSON file: time, operator, object ID, action, value before, value after and the undo command. Store it with the ticket. For offboarding, the inventory also lists group memberships, licences, mailbox delegates and owned Teams, so an accidental leaver can be restored quickly within the 30-day soft-delete window.",
        bullets: ["Plan file attached to the ticket", "Second person approves", "One inventory row per change", "Include the undo command"],
      },
      {
        heading: "A safe offboarding order",
        body: "Order matters because some steps are hard to reverse. A safe sequence is: block sign-in (AccountEnabled false), revoke sessions, record and remove group memberships, hand mail and files to the manager, then remove licences once data is handled. Delete the account last, after the retention period your policy sets.\n\nRevoke-MgUserSignInSession invalidates refresh tokens, but access tokens already issued can stay valid until they expire, by default 60 to 90 minutes, unless the app supports continuous access evaluation. Mail handover is done in Exchange Online, for example converting the mailbox to a shared mailbox with Set-Mailbox -Type Shared from the ExchangeOnlineManagement module before removing the licence.",
        bullets: ["Block, revoke, record, hand over, unlicense, delete", "Revocation is not instant for issued access tokens", "Convert mailbox before removing the licence", "Soft-deleted users can be restored for 30 days"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Who does what in an approved run",
        actors: ["Requester", "Script", "Approver", "Graph"],
        messages: [
          { from: 0, to: 1, label: "Run with -WhatIf for HR ticket 1042" },
          { from: 1, to: 3, label: "Read current user, groups and licences" },
          { from: 1, to: 0, label: "Plan: 1 user, 3 groups, 0 removals" },
          { from: 0, to: 2, label: "Attach plan to ticket for review" },
          { from: 2, to: 1, label: "Approved: run for real" },
          { from: 1, to: 3, label: "Apply changes via ShouldProcess" },
          { from: 1, to: 2, label: "Rollback inventory saved to ticket" },
        ],
      },
    ],
    examples: [
      {
        title: "Onboarding plan from a CSV row",
        explanation: "Input is a CSV row with employeeId, name, department and UPN. The function looks up the user by employeeId and creates them only if missing. Run it with -WhatIf first; the output is the plan an approver reviews. Cleanup in the lab: Remove-MgUser on the test object.",
        code: {
          lang: "powershell",
          code: "function New-IvUser {\n  [CmdletBinding(SupportsShouldProcess)]\n  param([pscustomobject]$Row)\n  $existing = Get-MgUser -Filter \"employeeId eq '$($Row.EmployeeId)'\" -ConsistencyLevel eventual -CountVariable c\n  if ($existing) { Write-Verbose \"$($Row.Upn) exists\"; return $existing }\n  if ($PSCmdlet.ShouldProcess($Row.Upn, 'create user')) {\n    New-MgUser -AccountEnabled -DisplayName $Row.Name -MailNickname $Row.Alias `\n      -UserPrincipalName $Row.Upn -EmployeeId $Row.EmployeeId -Department $Row.Dept `\n      -PasswordProfile @{ ForceChangePasswordNextSignIn = $true; Password = $Row.TempPassword }\n  }\n}\nImport-Csv .\\joiners.csv | ForEach-Object { New-IvUser -Row $_ -WhatIf }",
        },
      },
      {
        title: "Offboarding with a rollback inventory",
        explanation: "The function records memberships before removing them, disables sign-in and revokes sessions. ConfirmImpact High makes PowerShell prompt by default. Expected evidence: a JSON file with prior groups and the undo commands, and the user showing AccountEnabled false.",
        code: {
          lang: "powershell",
          code: "function Disable-IvLeaver {\n  [CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'High')]\n  param([string]$UserId)\n  $groups = Get-MgUserMemberOf -UserId $UserId -All |\n    Where-Object { $_.AdditionalProperties.'@odata.type' -eq '#microsoft.graph.group' }\n  $inv = [ordered]@{ UserId=$UserId; At=(Get-Date).ToString('o'); By=(Get-MgContext).Account;\n    Groups=$groups.Id; Undo='Update-MgUser -AccountEnabled:$true; re-add Groups' }\n  if ($PSCmdlet.ShouldProcess($UserId, 'block sign-in, revoke sessions, remove groups')) {\n    $inv | ConvertTo-Json | Set-Content \".\\inventory-$UserId.json\"\n    Update-MgUser -UserId $UserId -AccountEnabled:$false\n    Revoke-MgUserSignInSession -UserId $UserId | Out-Null\n    $groups | ForEach-Object { Remove-MgGroupMemberByRef -GroupId $_.Id -DirectoryObjectId $UserId }\n  }\n}",
        },
      },
    ],
    cheatSheet: [
      "[CmdletBinding(SupportsShouldProcess)] gives your function -WhatIf and -Confirm.",
      "if ($PSCmdlet.ShouldProcess($target, $action)) { ... } wraps every write.",
      "ConfirmImpact = 'High' prompts by default for destructive steps.",
      "Update-MgUser -UserId $id -AccountEnabled:$false blocks sign-in.",
      "Revoke-MgUserSignInSession -UserId $id invalidates refresh tokens.",
      "Remove-MgGroupMemberByRef -GroupId $g -DirectoryObjectId $u removes a member.",
      "Match people on employeeId, not display name.",
      "Inventory row: time, operator, object, action, before, after, undo.",
    ],
    quiz: [
      {
        q: "What does idempotent mean for an onboarding script?",
        options: ["It runs faster the second time", "Running it again reaches the same end state without duplicates or errors", "It can only run once per user", "It needs no permissions"],
        answer: 1,
        why: "Idempotent steps check state first, so repeated runs make no extra changes.",
      },
      {
        q: "Which switch shows what a ShouldProcess-enabled function would change without changing anything?",
        options: ["-Verbose", "-Force", "-WhatIf", "-ErrorAction Stop"],
        answer: 2,
        why: "-WhatIf prints the planned operations and skips them.",
      },
      {
        q: "Which offboarding step should normally come first?",
        options: ["Delete the user object", "Remove all licences", "Block sign-in and revoke sessions", "Remove the user's OneDrive"],
        answer: 2,
        why: "Blocking access first stops misuse while keeping data and an easy undo.",
      },
      {
        q: "Why match users on employeeId instead of displayName?",
        options: ["employeeId is stable and unique; names change and repeat", "displayName cannot be filtered in Graph", "employeeId is required by Exchange", "displayName is encrypted"],
        answer: 0,
        why: "A stable, unique key prevents updating or creating the wrong account.",
      },
      {
        q: "After Revoke-MgUserSignInSession, a user's open app keeps working for a while. Why?",
        options: ["The command failed silently", "Revocation needs a Global Administrator", "The mailbox is still licensed", "Already-issued access tokens stay valid until they expire unless the app supports continuous access evaluation"],
        answer: 3,
        why: "Revocation invalidates refresh tokens; short-lived access tokens can still run out their lifetime.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Turn a plain function that adds a user to a group into one that supports -WhatIf.",
        hint: "Add the CmdletBinding attribute and one if statement.",
        solution: "function Add-Member {\n  [CmdletBinding(SupportsShouldProcess)]\n  param($UserId, $GroupId)\n  if ($PSCmdlet.ShouldProcess($GroupId, \"add $UserId\")) {\n    New-MgGroupMember -GroupId $GroupId -DirectoryObjectId $UserId\n  }\n}",
      },
      {
        level: "medium",
        task: "Without a tenant, write a dry-run planner that compares a desired group list with a mock current state in JSON and prints adds and removes.",
        hint: "Compare-Object on two arrays of group names.",
        solution: "$current = (Get-Content .\\mock-user.json | ConvertFrom-Json).groups\n$desired = 'All Staff','Sales','Sales Leads'\nCompare-Object $current $desired | ForEach-Object {\n  $op = if ($_.SideIndicator -eq '=>') { 'ADD' } else { 'REMOVE' }\n  \"$op $($_.InputObject)\"\n}\n# Run twice: same output, nothing applied",
      },
      {
        level: "hard",
        task: "Write the restore steps for an offboarded user from the inventory JSON in example two, and say what cannot be restored by the script.",
        hint: "Re-enable, re-add groups; think about tokens, deleted data and licences.",
        solution: "$inv = Get-Content .\\inventory-$id.json | ConvertFrom-Json\nUpdate-MgUser -UserId $inv.UserId -AccountEnabled:$true\n$inv.Groups | ForEach-Object { New-MgGroupMember -GroupId $_ -DirectoryObjectId $inv.UserId }\n# Group-based licences return with the groups.\n# Not restored: revoked sessions (user signs in again), MFA methods if removed,\n# mailbox changes made in Exchange, and anything past the 30-day soft-delete window.",
      },
    ],
    faq: [
      { q: "Do Microsoft Graph cmdlets support -WhatIf on their own?", a: "Not reliably. Wrap each Graph write in your own ShouldProcess check so -WhatIf always works." },
      { q: "Should I delete leavers straight away?", a: "Usually not. Block sign-in, hand over data and keep the account for your retention period. Deleted users can only be restored for 30 days." },
      { q: "Where should the script run from?", a: "From a managed admin workstation or a pipeline with an approval step, using a signed script and a certificate-based app for unattended runs." },
      { q: "Can I practise without a Microsoft 365 tenant?", a: "Yes. Put mock users and groups in JSON files and point your planner at them. The compare, plan and inventory logic is the same; only the read and write calls differ." },
    ],
  },

  "graph-powershell-admin/adjacent-microsoft-admin-services": {
    plain: [
      "Identity admins rarely stay inside the Entra admin center. People build apps and automations in Power Platform, ask for Microsoft 365 Copilot, and need secure access to internal apps from home. All of these depend on the users, groups and permissions you already manage.",
      "Power Platform covers Power Apps, Power Automate, Copilot Studio and related tools. Work is grouped into environments, which are containers with their own data and security. Data policies, often called DLP policies, decide which connectors can be used together, so a flow cannot quietly copy company mail into a personal storage account.",
      "Microsoft 365 Copilot answers questions using content the user can already open: mail, chats, files and meetings. It does not change permissions. That is good news and a warning: if a salary spreadsheet is shared with everyone, Copilot can find it for anyone who asks. Clean up sharing before you switch it on.",
      "Copilot in the Microsoft 365 apps needs a paid Microsoft 365 Copilot licence on top of a qualifying base licence. If you have no budget or tenant, you can still do the design work: list sites, owners and sharing links from mock data and decide what to fix.",
      "On the network side, Microsoft Entra offers Global Secure Access, which includes Microsoft Entra Internet Access and Microsoft Entra Private Access. It uses a client on the device and applies Conditional Access to network traffic. These are licensed separately, so plan them on paper first.",
    ],
    deepDive: [
      {
        heading: "Power Platform environments",
        body: "Every tenant has a default environment that all licensed users can create in. Additional environments come in types such as production, sandbox, developer and trial. Each environment can have a Dataverse database and a security group that limits who can access it.\n\nA common pattern is: keep the default environment for personal productivity with a strict data policy, give each team or project a sandbox for building, and move tested solutions into a production environment owned by IT. Managed Environments add governance features such as sharing limits and usage insights; check the current licensing on the Power Platform admin documentation before planning around them. Environment creation can be restricted to admins in the tenant settings, which stops sprawl.",
        bullets: ["Default: everyone, strict policy", "Sandbox and developer: building and testing", "Production: owned, backed up, monitored", "Restrict who can create environments", "Use a security group per environment"],
      },
      {
        heading: "Connector data policies",
        body: "A data policy puts each connector into one of three groups: Business, Non-business or Blocked. An app or flow can use connectors from Business or from Non-business, but not both together. Blocked connectors cannot be used at all within the policy's scope. New connectors fall into the default group you choose, usually Non-business.\n\nPolicies can apply to all environments, selected ones, or all except some. Where several policies apply, the most restrictive result wins. Start with a tenant-wide baseline that blocks clearly risky connectors, then add per-environment policies for teams with special needs. Test with a sample flow in a sandbox: a flow that mixes SharePoint and a Non-business connector should be suspended or refuse to save, which is your evidence.",
        bullets: ["Three groups: Business, Non-business, Blocked", "No mixing Business with Non-business", "Most restrictive policy wins", "Set the default group for new connectors"],
        visual: {
          type: "flow",
          title: "Rolling out a data policy",
          steps: [
            { label: "Inventory", detail: "List connectors in use per environment" },
            { label: "Classify", detail: "Business, Non-business or Blocked" },
            { label: "Pilot", detail: "Apply to one sandbox and test flows" },
            { label: "Communicate", detail: "Tell makers what changes and why" },
            { label: "Apply widely", detail: "Tenant baseline plus exceptions" },
          ],
        },
      },
      {
        heading: "Copilot prerequisites and data readiness",
        body: "Before assigning Microsoft 365 Copilot licences, check: users have a qualifying base plan, such as a Microsoft 365 E3, E5, Business Standard or Business Premium licence; they have Entra ID accounts, Exchange Online mailboxes and OneDrive; and the Microsoft 365 Apps are on a supported update channel. Microsoft's enablement page lists the current requirements, so check it rather than relying on old lists.\n\nThe bigger task is data readiness. Copilot respects existing permissions, so review sites shared with large groups, anyone links and stale guest access. SharePoint Advanced Management reports, data access governance reports and Microsoft Purview sensitivity labels help find and protect sensitive content. Pilot with a small group, review what they can surface, and expand gradually.",
        bullets: ["Qualifying base licence plus Copilot add-on", "Mailbox and OneDrive present", "Find broad sharing and anyone links first", "Label sensitive content with Purview", "Pilot group before wide rollout"],
      },
      {
        heading: "Entra network access and agent identities",
        body: "Global Secure Access is Microsoft's security service edge offering inside Entra. Microsoft Entra Internet Access filters and protects traffic to the internet and Microsoft 365. Microsoft Entra Private Access gives users access to internal apps without a traditional VPN, using connectors in your network. Both use the Global Secure Access client on devices and bring Conditional Access to network paths. They are licensed separately or through the Microsoft Entra Suite.\n\nMicrosoft is also adding identity features for AI agents, under the name Microsoft Entra Agent ID, so agents get their own identities instead of borrowing a person's. These features are changing quickly; check the current Entra documentation for status. The admin rule stays the same as for any workload identity: an owner, narrow permissions, short-lived credentials and regular review.",
        bullets: ["Internet Access: web and SaaS traffic", "Private Access: internal apps without VPN", "Client on device plus Conditional Access", "Agents get their own identities; review like apps"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What Copilot can reach, top to bottom",
        layers: [
          { label: "User prompt", detail: "In Teams, Word, Outlook or Copilot Chat" },
          { label: "Copilot service", detail: "Builds the answer" },
          { label: "Microsoft Graph search", detail: "Grounding on tenant content" },
          { label: "User's existing permissions", detail: "Sites, files, mail, chats the user can open" },
          { label: "Labels and policies", detail: "Sensitivity labels, DLP, restricted access" },
        ],
      },
    ],
    examples: [
      {
        title: "Design a data policy for Contoso's environments",
        explanation: "Contoso has three environments: Default, Sales Sandbox and Finance Production. Design only, no licence needed. Default: Business group holds SharePoint, OneDrive, Outlook and Teams; everything else Non-business; known file-sharing and social connectors Blocked. Sales Sandbox: same, plus Dataverse and the HTTP connector moved to Blocked. Finance Production: only approved connectors in Business and new connectors Blocked by default. Evidence: a table of connector per group per environment, signed off by the data owner.",
      },
      {
        title: "Copilot oversharing review with mock data",
        explanation: "Without a tenant, export-like data is enough to practise. The script reads a mock CSV of sites, their sharing scope and whether they hold sensitive data, then lists sites to fix before a Copilot pilot. In a real tenant the input would come from SharePoint admin reports.",
        code: {
          lang: "powershell",
          code: "# mock-sites.csv: Url,Owner,SharedWith,Sensitive\n$sites = Import-Csv .\\mock-sites.csv\n$risky = $sites | Where-Object {\n  $_.SharedWith -in 'Everyone except external users','Anyone link' -and $_.Sensitive -eq 'yes'\n}\n$risky | Select-Object Url,Owner,SharedWith |\n  Export-Csv .\\fix-before-copilot.csv -NoTypeInformation\n\"Sites to fix: $($risky.Count) of $($sites.Count)\"",
        },
      },
    ],
    cheatSheet: [
      "Power Platform admin center: admin.powerplatform.microsoft.com",
      "Data policy groups: Business, Non-business, Blocked. No mixing Business with Non-business.",
      "Restrict environment creation to admins to stop sprawl.",
      "Copilot shows only what the user can already open. Fix sharing first.",
      "Copilot in apps needs a qualifying base licence plus the Microsoft 365 Copilot add-on.",
      "Global Secure Access = Entra Internet Access + Entra Private Access.",
      "Treat agent and app identities like admins: owner, least privilege, review date.",
    ],
    quiz: [
      {
        q: "A flow uses Outlook (Business) and a social media connector (Non-business). What does the data policy do?",
        options: ["Allows it with a warning", "Blocks it because it mixes the two groups", "Moves Outlook to Non-business", "Asks the user for consent"],
        answer: 1,
        why: "Data policies forbid combining Business and Non-business connectors in one app or flow.",
      },
      {
        q: "What is the most important step before a Microsoft 365 Copilot pilot?",
        options: ["Buy Copilot licences for everyone", "Turn off Conditional Access", "Review and fix broad sharing of sensitive content", "Move all files into one site"],
        answer: 2,
        why: "Copilot respects existing permissions, so oversharing becomes easy to discover.",
      },
      {
        q: "Which product gives access to internal apps without a traditional VPN?",
        options: ["Microsoft Entra Private Access", "Microsoft Entra Internet Access", "Power Platform Managed Environments", "Microsoft Purview"],
        answer: 0,
        why: "Private Access is the Global Secure Access component for private, internal apps.",
      },
      {
        q: "Who can create apps in the default Power Platform environment?",
        options: ["Only Global Administrators", "Only Power Platform administrators", "Nobody until IT enables it", "All licensed users in the tenant"],
        answer: 3,
        why: "The default environment is open to every licensed user, which is why it needs a strict data policy.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List three connectors you would put in each data policy group for a small office that uses Microsoft 365 only.",
        hint: "Business is for company data services.",
        solution: "Business: SharePoint, Outlook (Office 365 Outlook), Microsoft Teams.\nNon-business: RSS, MSN Weather, Bing Search.\nBlocked: personal file-sharing (for example Dropbox), X (Twitter), HTTP with Microsoft Entra ID (until reviewed).",
      },
      {
        level: "medium",
        task: "Write a Copilot readiness checklist of six items for a 50-person company, covering licences, accounts and data.",
        hint: "Split into technical prerequisites and data readiness.",
        solution: "1 Every pilot user has a qualifying base licence.\n2 Each has a mailbox and OneDrive provisioned.\n3 Microsoft 365 Apps on a supported update channel.\n4 Sites shared with Everyone except external users reviewed.\n5 Anyone links on sensitive sites removed; guests reviewed.\n6 Sensitivity labels applied to HR and finance content; pilot group of 5 chosen.",
      },
      {
        level: "hard",
        task: "Design a review record for an AI agent identity that reads a SharePoint list and posts to Teams. Include owner, permissions, credential and review cadence.",
        hint: "Treat it like any workload identity and use resource-scoped permissions.",
        solution: "Name: agent-sales-digest; owner: Sales operations lead; backup owner: IT admin.\nPermissions: Sites.Selected granted on the one sales site (read);\n  ChannelMessage.Send (delegated, via the Teams bot) or a Teams webhook.\nCredential: managed identity or certificate, no client secret; rotate yearly.\nConditional Access for workload identities if licensed; sign-in logs reviewed monthly.\nAccess review every quarter; disable if owner leaves.",
      },
    ],
    faq: [
      { q: "Is Microsoft 365 Copilot Chat the same as Microsoft 365 Copilot?", a: "No. Copilot Chat is available to Entra ID users and is grounded on the web by default. The paid Microsoft 365 Copilot licence adds grounding on your work data inside the apps." },
      { q: "Can Copilot see files a user cannot open?", a: "No. It works within the user's existing permissions, which is why oversharing matters so much." },
      { q: "Do I need Power Platform licences to set data policies?", a: "Data policies are set by admins in the Power Platform admin center. Makers need the right Power Apps or Power Automate licences to build, and some premium features need extra licences." },
      { q: "Does Global Secure Access replace Conditional Access?", a: "No. It extends Conditional Access to network traffic. Your identity policies still do the main work." },
    ],
  },
};

export default extra;
