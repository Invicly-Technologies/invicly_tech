import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "entra-admin-capstone/entra-capstone-design": {
    plain: [
      "In this capstone you run IT for a made-up company called Contoso Studio. It has 40 people: designers, a finance team, a small help desk, one IT admin and an outside contractor. Your first job is to decide who should get what, before you create a single account.",
      "Start with personas. A persona is a typical role, such as Designer or Finance staff. For each one you list the groups they join, the licence they need, the apps and sites they use, the device they work on and any admin role they hold. Put this in a table called the role-and-access matrix.",
      "Next, draw a tenant and service map. It shows the tenant name, the custom domain contoso.example, and which admin centre controls what: Entra for identities and Conditional Access, Exchange for mail, Teams and SharePoint for collaboration, Intune for devices.",
      "Then write your licence assumptions. Many small companies choose Microsoft 365 Business Premium, which includes Entra ID P1 and Intune. Some features, such as Privileged Identity Management, need Entra ID P2 or Entra ID Governance on top. Writing this down stops you designing around features you do not own.",
      "Finally, plan for the worst day: every admin is locked out. Two emergency access accounts, kept safe and watched closely, are your way back in. If you have no tenant, you can do the whole design with mock data files and still finish the capstone.",
    ],
    deepDive: [
      {
        heading: "Building the role-and-access matrix",
        body: "Rows are personas; columns are the things access is made of. A good set of columns is: security group, membership type (assigned or dynamic), licence, Teams and sites, enterprise apps, device type and compliance policy, Conditional Access policies that apply, admin role and how it is activated, owner who approves, and review date.\n\nKeep the rule one persona, one primary group. Licences, apps, Teams and policies are then assigned to that group, so a joiner needs one membership change and a mover needs a swap. Dynamic groups help when HR data such as department is reliable, for example user.department -eq \"Finance\"; dynamic membership needs Entra ID P1. Guests sit in their own group that is never used for broad access.",
        bullets: ["One persona, one primary group", "Everything else hangs off the group", "Owner and review date on every row", "Guests in a separate, narrow group"],
      },
      {
        heading: "Tenant and service map",
        body: "The service map answers where is that setting and who may change it. Draw the tenant at the top with its initial domain (contoso.onmicrosoft.com) and custom domain. Underneath, list each admin centre, the settings you will use there, and the narrow role that manages them.\n\nThe map also records boundaries. Azure subscriptions, if any, use Azure RBAC, not Entra directory roles. Exchange, Teams and SharePoint have their own workload admin roles. Intune settings are managed by the Intune Administrator. When the incident milestone asks who can fix a problem, the map gives the answer.",
        visual: {
          type: "tree",
          title: "Contoso Studio service map",
          root: "Tenant contoso.onmicrosoft.com + contoso.example",
          children: [
            { label: "Entra admin center", children: ["Users, groups, guests", "Conditional Access", "Auth methods", "Roles: User Admin, CA Admin"] },
            { label: "Microsoft 365 admin center", children: ["Licences, billing", "Service health", "Domains"] },
            { label: "Exchange admin center", children: ["Mailboxes, shared mailboxes", "Role: Exchange Admin"] },
            { label: "Teams and SharePoint admin centers", children: ["Teams policies, guest access", "Sharing limits, site owners"] },
            { label: "Intune admin center", children: ["Enrolment, compliance", "Configuration, apps", "Role: Intune Admin"] },
          ],
        },
      },
      {
        heading: "Licence assumptions to write down",
        body: "State the plan and what it gives you, and check it against Microsoft's current service descriptions before relying on it. A typical small-business assumption: Microsoft 365 Business Premium for all staff, which includes Exchange Online, SharePoint, OneDrive, Entra ID P1 (Conditional Access, dynamic groups), Intune and Defender for Business, for organisations up to 300 users. In some regions Teams is sold separately, so confirm how Teams is licensed for you.\n\nList the gaps too. PIM and access reviews need Entra ID P2 or Entra ID Governance. Copilot needs its own add-on. Guests are billed through Entra External ID's monthly active user model once linked to a subscription; a small number of guests is usually covered at no charge, but check current terms. If you are on a trial, note its end date.",
        bullets: ["Plan name, user cap, included features", "Gaps: P2, Copilot, extra add-ons", "Teams licensing by region", "Trial end date, if any"],
      },
      {
        heading: "Emergency recovery plan",
        body: "Create two cloud-only accounts on the onmicrosoft.com domain with the Global Administrator role permanently assigned. Give each a phishing-resistant method, such as a FIDO2 security key or passkey stored in separate safes, because mandatory MFA now applies to admin portals for these accounts too. Exclude them from Conditional Access policies that could lock everyone out, but not from monitoring.\n\nSet an alert on any sign-in by these accounts, for example a Log Analytics alert or a scheduled review of sign-in logs. Test sign-in every quarter and record it. Write down who may use them, when, and what to do afterwards: rotate credentials, review what was changed and explain why the accounts were used.",
        bullets: ["Two accounts, cloud-only, onmicrosoft.com", "Phishing-resistant MFA, keys stored apart", "Excluded from CA, included in alerts", "Quarterly test, written procedure"],
      },
      {
        heading: "The tenant-free version",
        body: "If you cannot get a tenant or licences, you can still complete every deliverable. Write the matrix and map as tables. Create mock Graph data: JSON files shaped like real responses, with a value array of users, groups and memberships using fake names at contoso.example. Write synthetic sign-in records that copy the shape of the signIns resource: userPrincipalName, appDisplayName, status.errorCode, conditionalAccessStatus and deviceDetail.isCompliant.\n\nYour scripts then read these files instead of calling Graph, so the planning, evidence and analysis skills are the same. Mark every output as synthetic. If you later qualify for a Microsoft 365 developer sandbox or start a trial, you can rerun the same scripts against the real API.",
        bullets: ["Mock users.json and groups.json in Graph shape", "Synthetic signins.json with error codes", "Same scripts, file input instead of API", "Label all evidence as synthetic"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Three Contoso personas side by side",
        columns: [
          { title: "Designer", points: ["Group: Staff-Design (dynamic)", "Business Premium; Design Team and site", "Company Windows laptop, compliant", "No admin role"] },
          { title: "Help desk", points: ["Group: IT-Helpdesk (assigned)", "Business Premium; IT Team", "Compliant laptop required for admin portals", "Eligible: Helpdesk Administrator"] },
          { title: "Contractor guest", points: ["Group: Guests-Design (assigned)", "No licence; one site only", "Own device, browser only", "No role; review every 90 days"] },
        ],
      },
    ],
    examples: [
      {
        title: "Two rows of the role-and-access matrix",
        explanation: "Finance staff: group Staff-Finance, dynamic on department Finance; Business Premium via group; Finance Team, Finance site, accounting SaaS app via SSO; company laptop with Intune compliance policy; CA01 require MFA, CA02 require compliant device; no admin role; owner Finance lead; review every 6 months. IT admin: group IT-Admins, assigned; same licence; separate cloud-only admin account adm.lee@contoso.example with no mailbox; roles User Administrator, Groups Administrator, Intune Administrator, Conditional Access Administrator, eligible not permanent where P2 exists; phishing-resistant MFA; owner Managing director; review every 3 months.",
      },
      {
        title: "Mock Graph data for the tenant-free version",
        explanation: "A minimal users.json in the same shape Graph returns. Scripts read it with ConvertFrom-Json and treat it as the tenant. Add groups.json and memberships the same way.",
        code: {
          lang: "json",
          code: "{\n  \"value\": [\n    { \"id\": \"11111111-0000-0000-0000-000000000001\", \"displayName\": \"Ada Test\",\n      \"userPrincipalName\": \"ada.test@contoso.example\", \"department\": \"Design\",\n      \"employeeId\": \"E1001\", \"userType\": \"Member\", \"accountEnabled\": true },\n    { \"id\": \"11111111-0000-0000-0000-000000000002\", \"displayName\": \"Ben Test\",\n      \"userPrincipalName\": \"ben.test@contoso.example\", \"department\": \"Finance\",\n      \"employeeId\": \"E1002\", \"userType\": \"Member\", \"accountEnabled\": true },\n    { \"id\": \"11111111-0000-0000-0000-000000000003\", \"displayName\": \"Dana (Fabrikam)\",\n      \"userPrincipalName\": \"dana_fabrikam.example#EXT#@contoso.onmicrosoft.com\",\n      \"userType\": \"Guest\", \"accountEnabled\": true }\n  ]\n}",
        },
      },
    ],
    cheatSheet: [
      "Deliverables: matrix, service map, licence assumptions, recovery plan, JML checklist.",
      "One persona, one primary group; licences, apps and policies hang off the group.",
      "Dynamic groups and Conditional Access need Entra ID P1. PIM needs P2 or Entra ID Governance.",
      "Business Premium covers up to 300 users and includes Entra ID P1 and Intune.",
      "Emergency accounts: two, cloud-only, onmicrosoft.com, phishing-resistant MFA, alerted.",
      "Admins use a separate admin account with no mailbox for privileged work.",
      "Tenant-free: users.json, groups.json, signins.json in Graph shape, marked synthetic.",
    ],
    quiz: [
      {
        q: "Why design access per persona rather than per person?",
        options: ["Personas are required by Microsoft licensing", "Access follows group membership, so joiners and movers need only one change", "Personas make sign-in faster", "Individual access cannot be audited"],
        answer: 1,
        why: "Group-based access means a role change is a membership swap, not dozens of edits.",
      },
      {
        q: "Contoso uses Business Premium only. Which feature should the design NOT assume?",
        options: ["Conditional Access", "Intune compliance policies", "Privileged Identity Management", "Dynamic security groups"],
        answer: 2,
        why: "PIM needs Entra ID P2 or Entra ID Governance, which Business Premium does not include.",
      },
      {
        q: "Which is correct for emergency access accounts?",
        options: ["Federated through on-premises AD for central control", "Excluded from sign-in alerts to reduce noise", "Shared password with the whole IT team", "Cloud-only on the onmicrosoft.com domain with phishing-resistant MFA"],
        answer: 3,
        why: "They must work when everything else fails and must be both strongly protected and closely watched.",
      },
      {
        q: "In the tenant-free version, what replaces live Graph calls?",
        options: ["JSON files shaped like Graph responses, read by the same scripts", "Screenshots from documentation", "Nothing; the capstone cannot be done", "A spreadsheet of real employee data"],
        answer: 0,
        why: "Mock data in Graph shape lets the same planning and analysis logic run without a tenant.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the persona list for Contoso Studio with one sentence on what each needs.",
        hint: "Include the people who are easy to forget: help desk, IT admin and guest.",
        solution: "Designer: Teams, Design site, design apps, company laptop.\nFinance staff: Finance site, accounting app, stricter device rules.\nHelp desk: reset passwords and methods for staff, no tenant-wide roles.\nIT admin: separate admin account, narrow roles, phishing-resistant MFA.\nContractor guest: one shared site, no licence, 90-day review.\nEmergency access (2): break-glass only, alerted on use.",
      },
      {
        level: "medium",
        task: "Write the licence assumptions section for Contoso, including at least two gaps and how the design handles them.",
        hint: "Compare what Business Premium includes with what the design wants.",
        solution: "Plan: Microsoft 365 Business Premium x 40 (cap 300 users).\nIncluded: Exchange, SharePoint, OneDrive, Entra ID P1, Intune, Defender for Business.\nTeams: confirm whether included in our region's SKU.\nGap 1: PIM and access reviews (P2). Handling: permanent narrow roles,\n  separate admin accounts, quarterly manual review.\nGap 2: Copilot. Handling: out of scope; readiness review only.\nGuests: within free external-user allowance; recheck yearly.",
      },
      {
        level: "hard",
        task: "Write a reversible Conditional Access rollout plan for requiring compliant devices for Finance staff.",
        hint: "Report-only, pilot group, exclusions, success criteria, rollback.",
        solution: "1 Create CA02 targeting Staff-Finance-Pilot; exclude both emergency accounts.\n2 Grant: require device marked as compliant. State: Report-only for 7 days.\n3 Review report-only results in sign-in logs; fix non-compliant pilot devices.\n4 Success: zero unexpected reportOnlyFailure for compliant users.\n5 Switch to On for the pilot; after 7 clean days, change target to Staff-Finance.\nRollback: set CA02 back to Report-only (one change, recorded in audit log).",
      },
    ],
    faq: [
      { q: "Do I need a paid tenant to do this capstone?", a: "No. The design milestone is all paper, and the later milestones have a tenant-free version using mock Graph data and synthetic logs. A trial or a developer sandbox, if you qualify, lets you try it for real." },
      { q: "Why do admins need a separate account?", a: "So the account that reads mail and browses the web never holds admin roles. Phishing a normal account then does not hand over the tenant." },
      { q: "Should I use dynamic groups everywhere?", a: "Only where the source data, such as department, is reliable. Bad HR data makes dynamic groups add or remove people by mistake." },
      { q: "Is this capstone aligned with a certification?", a: "It overlaps with SC-300 (Identity and Access Administrator) and MD-102 (Endpoint Administrator), which are optional follow-ons. Check their current status and study guides on learn.microsoft.com/credentials before you book." },
    ],
  },

  "entra-admin-capstone/entra-capstone-pilot": {
    plain: [
      "Now you build a small piece of the design for real. Create three test employees, for example ada.test, ben.test and cara.test at contoso.example, and invite one guest, dana from fabrikam.example. Use a lab or trial tenant. Never use real staff accounts for testing.",
      "Add each test user to their persona group. Because licences, the Team and the SharePoint site are assigned to the group, the user gets everything in one step. Give the guest access to one site only. Wait a little: mailboxes and OneDrive can take some time to appear after a licence is assigned.",
      "Each test user signs in for the first time, ideally with a Temporary Access Pass, and registers a strong method such as a passkey or the Authenticator app. Then they open Teams, Outlook and their site. You check the sign-in logs to see that MFA happened and that the expected Conditional Access policies applied.",
      "Run one small automation, such as a script that compares the Design group's members with the HR list and prints differences. Run it with -WhatIf first, save the plan, then apply it. Keep it narrow: one group, least scopes, reversible.",
      "Record evidence for every step: what you did, when, to which object, and what you saw. If you have no tenant, do the same with mock JSON users and a synthetic sign-in log; the thinking is identical.",
    ],
    deepDive: [
      {
        heading: "Prerequisites and pilot setup",
        body: "You need: a lab or trial tenant with your custom test domain or the onmicrosoft.com domain; licences for three users (for example a Business Premium trial); a separate admin account with User Administrator, Groups Administrator and Teams Administrator roles; Graph PowerShell installed; and the design matrix from milestone one.\n\nCreate the persona groups first, then assign the licence to each group, for example from Billing, Licenses in the Microsoft 365 admin center (the menu location moves occasionally, so check the current group-based licensing docs). Create the Design Team, which also creates a Microsoft 365 group and a SharePoint site, and add the Staff-Design security group's users as members. For the guest, invite dana@fabrikam.example from Entra ID, Users, Invite external user, and add them to Guests-Design, which has access to one site only. Check the Teams and SharePoint guest settings allow this before inviting.",
        bullets: ["Lab tenant, trial licences, separate admin", "Groups and group licences before users", "Team creates a Microsoft 365 group and site", "Guest gets one site, nothing else"],
      },
      {
        heading: "What a successful onboarding looks like",
        body: "Check each service separately, because they provision independently. Entra ID: the user exists, is in the right group, has the licence through the group (not direct) and has registered a strong method. Exchange Online: a mailbox exists and can send to another test user. Teams: the user sees the Design Team and can post. SharePoint and OneDrive: the user opens the Design site and their OneDrive loads. Intune: if the user has a test device, it enrols and reports compliant.\n\nFor the guest, success is narrower: they redeem the invitation, open the one shared site and cannot see other sites or the Team list. Write each check as pass or fail with a timestamp.",
        visual: {
          type: "layers",
          title: "Onboarding checks, one per service",
          layers: [
            { label: "Entra ID", detail: "Group, inherited licence, strong method" },
            { label: "Exchange Online", detail: "Mailbox exists, test mail delivered" },
            { label: "Teams", detail: "Team visible, post works" },
            { label: "SharePoint and OneDrive", detail: "Site opens, OneDrive provisioned" },
            { label: "Intune", detail: "Device enrolled and compliant" },
          ],
        },
      },
      {
        heading: "Reviewing pilot sign-ins",
        body: "Open Entra admin center, Monitoring and health, Sign-in logs and filter by user and the last 24 hours. For each sign-in check: status, the application, the Authentication details tab (which method satisfied MFA) and the Conditional Access tab (which policies applied and their result). Report-only policies show what would have happened, which is useful for the reversible rollout.\n\nExport the filtered entries as JSON or CSV for your evidence folder, or read them with Get-MgAuditLogSignIn, which needs AuditLog.Read.All and Entra ID P1 or P2 in the tenant. Free tenants keep sign-in logs for 7 days and P1 or P2 tenants for 30 days, so export evidence promptly. Remove personal details you do not need before sharing.",
        bullets: ["Filter: user, time, application", "Check Authentication details and Conditional Access tabs", "Report-only results show future impact", "Export promptly; retention is short"],
      },
      {
        heading: "One scoped automation",
        body: "Pick one task that is useful and low risk, for example syncing the Staff-Design group with an HR CSV. Scope it tightly: one group ID, scopes GroupMember.ReadWrite.All and User.Read.All, and a dry-run mode. Run with -WhatIf and save the output as the plan. After approval, run for real and save the rollback inventory.\n\nThe evidence is: the plan, the approval note, the inventory and a Graph read showing the final membership. Then run it again and show it makes no changes. That second run proves idempotency, which is the main lesson of the automation module.",
        bullets: ["One group, least scopes", "Plan, approve, apply, inventory", "Second run shows no changes"],
      },
      {
        heading: "Cleanup and the tenant-free version",
        body: "At the end of the pilot, either keep the test users for the incident milestone or clean up: remove licences by removing group membership, delete test users (they stay soft-deleted for 30 days), remove the guest and delete test Teams. If you started a trial, note when it ends and remove any payment method you do not want charged.\n\nWithout a tenant, the pilot becomes a simulation. Provision means adding objects to users.json and memberships.json with a script. Sign-ins come from a synthetic signins.json with a mix of success and failure. Your evidence is the script output and your analysis, clearly labelled synthetic.",
        bullets: ["Keep or delete test users deliberately", "Remove the guest and test Teams", "Watch trial end dates", "Simulation: same steps on JSON files"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Pilot loop",
        steps: [
          { label: "Provision", detail: "Test users and guest" },
          { label: "Use", detail: "Sign in, open Teams, mail and site" },
          { label: "Observe", detail: "Sign-in and audit logs" },
          { label: "Adjust", detail: "Fix group, policy or setting" },
          { label: "Record", detail: "Evidence with time and object ID" },
        ],
      },
    ],
    examples: [
      {
        title: "Summarise synthetic pilot sign-ins",
        explanation: "Works with an exported or synthetic signins.json in Graph shape. It groups results per user so you can see at a glance who succeeded, who needed MFA and which policies failed. Expected evidence: a small table per user.",
        code: {
          lang: "powershell",
          code: "$log = (Get-Content .\\signins.json | ConvertFrom-Json).value\n$log | ForEach-Object {\n  [pscustomobject]@{\n    User   = $_.userPrincipalName\n    Time   = $_.createdDateTime\n    App    = $_.appDisplayName\n    Error  = $_.status.errorCode\n    CA     = $_.conditionalAccessStatus\n    Failed = ($_.appliedConditionalAccessPolicies |\n              Where-Object result -eq 'failure').displayName -join '; '\n  }\n} | Sort-Object User, Time | Format-Table -AutoSize",
        },
      },
      {
        title: "Evidence log for the pilot",
        explanation: "One row per step keeps the pilot auditable. Example rows: 2026-11-24 09:02, adm.lee, created ada.test (object 1111...0001), expected user exists, result pass. 09:05, added ada.test to Staff-Design, expected inherited licence, result pass after 6 minutes. 09:40, ada.test first sign-in with Temporary Access Pass, expected passkey registered, result pass. 10:15, dana invited as guest, expected only Design site visible, result fail: guest saw the Team list; fixed by removing Guests-Design from the Team, retested pass. Failures and fixes are the most valuable rows.",
      },
    ],
    cheatSheet: [
      "Test users: ada.test, ben.test, cara.test at contoso.example; guest dana at fabrikam.example.",
      "Assign licences to groups; check the user's licence shows as inherited.",
      "Mailbox and OneDrive can take time to provision after licensing.",
      "Sign-in logs: Entra admin center, Monitoring and health, Sign-in logs.",
      "Get-MgAuditLogSignIn needs AuditLog.Read.All and Entra ID P1 or P2.",
      "Sign-in log retention: 7 days Free, 30 days P1 or P2. Export evidence early.",
      "Automation proof: plan, approval, inventory, and a second run with no changes.",
    ],
    quiz: [
      {
        q: "A new test user has no mailbox ten minutes after being licensed. What is the most likely reason?",
        options: ["The user needs Global Administrator", "Mailbox provisioning has not finished yet", "Guests block mailbox creation", "Conditional Access deleted it"],
        answer: 1,
        why: "Licences trigger provisioning in each service, which can take a while.",
      },
      {
        q: "Which sign-in log tab shows which policy blocked or allowed access?",
        options: ["Basic info", "Location", "Conditional Access", "Additional details"],
        answer: 2,
        why: "The Conditional Access tab lists each applied policy and its result.",
      },
      {
        q: "What proves the pilot automation is idempotent?",
        options: ["A second run that reports no changes", "It finished without errors once", "It ran as Global Administrator", "It used application permissions"],
        answer: 0,
        why: "Idempotent means a repeat run reaches the same state without making changes.",
      },
      {
        q: "The guest can see the whole Team list. What is the best fix?",
        options: ["Delete the guest and give up on sharing", "Make the guest a member user", "Turn off all guest access tenant-wide", "Remove the guest from the Team and share only the one site"],
        answer: 3,
        why: "The design gives guests one site; remove the extra access and keep guest sharing working.",
      },
      {
        q: "Why should evidence exports happen soon after the pilot?",
        options: ["Exports cost money after a week", "Sign-in logs are retained for a limited time, as little as 7 days on Free", "Graph deletes test users after a day", "Evidence must be in the same timezone"],
        answer: 1,
        why: "Log retention is short, so late exports may find nothing.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the pass or fail checklist for one test employee across Entra ID, Exchange Online, Teams, SharePoint and OneDrive, and Intune.",
        hint: "One observable check per service.",
        solution: "Entra ID: in Staff-Design; licence shows Inherited; passkey registered.\nExchange: mailbox exists; test mail to ben.test delivered.\nTeams: Design Team visible; test post appears.\nSharePoint/OneDrive: Design site opens; OneDrive loads.\nIntune: test device enrolled; compliance state Compliant.",
      },
      {
        level: "medium",
        task: "Create a synthetic signins.json with three entries: a success with MFA, a failure with error 500121 and a report-only failure for a compliant-device policy.",
        hint: "Copy the shape of the signIns resource and keep values fake.",
        solution: "{ \"value\": [\n { \"userPrincipalName\": \"ada.test@contoso.example\", \"status\": { \"errorCode\": 0 },\n   \"conditionalAccessStatus\": \"success\", \"authenticationRequirement\": \"multiFactorAuthentication\" },\n { \"userPrincipalName\": \"ben.test@contoso.example\", \"status\": { \"errorCode\": 500121 },\n   \"conditionalAccessStatus\": \"notApplied\" },\n { \"userPrincipalName\": \"cara.test@contoso.example\", \"status\": { \"errorCode\": 0 },\n   \"conditionalAccessStatus\": \"success\", \"appliedConditionalAccessPolicies\": [\n   { \"displayName\": \"CA02 Require compliant device\", \"result\": \"reportOnlyFailure\" } ] }\n] }",
      },
      {
        level: "hard",
        task: "Write a scoped automation that adds missing HR-listed users to Staff-Design, with a dry run, and say what evidence you save.",
        hint: "Reuse an idempotent add function and Compare-Object.",
        solution: "Connect-MgGraph -Scopes 'GroupMember.ReadWrite.All','User.Read.All'\n$g = (Get-MgGroup -Filter \"displayName eq 'Staff-Design'\").Id\n$have = Get-MgGroupMember -GroupId $g -All | ForEach-Object { $_.Id }\n$want = Import-Csv .\\hr-design.csv | ForEach-Object { (Get-MgUser -UserId $_.Upn).Id }\n$add = $want | Where-Object { $_ -notin $have }\n$add | ForEach-Object { Add-IvGroupMember -UserId $_ -GroupId $g -WhatIf }  # save as plan\n# After approval: run without -WhatIf, save returned objects as inventory,\n# then run again and save the empty plan as idempotency proof. Disconnect-MgGraph.",
      },
    ],
    faq: [
      { q: "How do I get a tenant for the pilot?", a: "Use a Microsoft 365 trial or, if you qualify, a Microsoft 365 developer sandbox. If neither is possible, run the tenant-free simulation with mock data." },
      { q: "Should the guest get a licence?", a: "Usually not. Guests use the host's services without a licence for basic collaboration; check current External ID billing if you add many guests or premium features." },
      { q: "What is a Temporary Access Pass?", a: "A time-limited passcode an admin issues so a new user can sign in once and register a strong method such as a passkey. It must be enabled in the authentication methods policy first." },
    ],
  },

  "entra-admin-capstone/entra-capstone-incident": {
    plain: [
      "On Monday morning cara.test says she cannot open Outlook. The error page shows a code and a correlation ID. Your job is to find out why, fix it properly and prove it is fixed, without giving her more access than she needs.",
      "Open the sign-in logs and find her entry using the time or the correlation ID. Look at three things: the error code, the Conditional Access tab and the device details. Error 53003 means a Conditional Access policy blocked her. If the device shows as not compliant, the policy did its job and the real problem is the device.",
      "Fix the cause with the smallest change and the lowest role that can make it. If her laptop is missing a required update, fix the laptop and let Intune re-check it. Do not exclude her from the policy, and do not make her an admin to get her working.",
      "Later that week ben.test leaves the company. Offboarding means blocking access, handing over his mail and files to his manager, transferring his Team ownership, removing his device from management and finally removing licences. Check each service on its own, then write a short handover note.",
      "If you have no tenant, do the same work with a synthetic sign-in log and mock user data. The diagnosis and the checklist are the parts that matter.",
    ],
    deepDive: [
      {
        heading: "Reading a denied sign-in",
        body: "Gather the facts first: user, approximate time, app, device and the correlation ID from the error page. In the sign-in logs, filter by user and time, then open the failed entry. Common codes are 50126 (wrong username or password), 50053 (account locked), 50057 (account disabled), 500121 (MFA step failed or not completed), 53000 (device not compliant or not managed for a policy that requires it) and 53003 (blocked by Conditional Access).\n\nThe Conditional Access tab lists each policy with Success, Failure, Not applied or a report-only result. The policy with Failure is your lead. The Device info section shows whether the device is Entra joined, managed and compliant. Together they usually point to one cause: the user, the method, the device or the policy design.",
        bullets: ["53003: blocked by Conditional Access", "53000: device compliance required", "500121: MFA not completed", "50057: account disabled", "Correlation ID matches the log entry"],
        visual: {
          type: "compare",
          title: "Three causes, three different fixes",
          columns: [
            { title: "Policy match", points: ["Error 53003, a policy shows Failure", "Check assignments and conditions", "Fix: correct the policy scope if it is wrong", "Role: Conditional Access Administrator"] },
            { title: "MFA failure", points: ["Error 500121", "User lost phone or denied prompt", "Fix: Temporary Access Pass, re-register method", "Role: Authentication Administrator"] },
            { title: "Device compliance", points: ["isCompliant false in Device info", "Intune shows the failing setting", "Fix: remediate device, re-check compliance", "Role: Intune Administrator"] },
          ],
        },
      },
      {
        heading: "Fixing with minimum privilege",
        body: "Use the service map from milestone one to choose the least role that can make the fix, and activate it only for the task if PIM is available. A device problem is an Intune task; a lost authenticator is an Authentication Administrator task for a non-admin user; only a genuine policy design error should change Conditional Access, and that change should be reviewed by a second person.\n\nAvoid the shortcuts. Excluding the user from the policy removes protection permanently and is easy to forget. Turning the policy to report-only for everyone hides the problem across the company. If an emergency exception is truly needed, add the user to a named exception group with an end date and an owner, record it, and remove it once the cause is fixed.",
        bullets: ["Pick the role from the service map", "Second-person review for policy changes", "No permanent exclusions", "Time-boxed exception group if unavoidable"],
      },
      {
        heading: "Verifying the fix",
        body: "A fix is not finished until you see it in the evidence. Ask the user to sign in again and find the new log entry: status success, the same policy now showing Success, and the device marked compliant. In Intune, the device's compliance status should read Compliant with a recent check-in time.\n\nSave the before and after entries side by side. If the policy itself changed, also save the Entra audit log entry for the update, which shows who changed what and when. These three records, failure, change and success, are the core of the incident evidence pack.",
        bullets: ["New log entry shows success", "Same policy now Success", "Audit log shows any policy change", "Before, change, after side by side"],
      },
      {
        heading: "Safe offboarding across services",
        body: "Follow the joiner, mover, leaver checklist. Entra ID: block sign-in, revoke sessions, record and remove group memberships and roles, remove authentication methods if the device is lost. Exchange Online: convert the mailbox to shared and grant the manager Full Access, or set forwarding if policy allows, and add an auto-reply; a shared mailbox up to 50 GB needs no licence. Teams: transfer ownership of any team where ben.test is the only owner. SharePoint and OneDrive: give the manager access to the OneDrive and reassign site ownership; OneDrive is kept for the retention period after deletion, 30 days by default. Intune: retire a personal device or wipe a company one.\n\nOnly after mail and files are handled, remove the licence by removing the group. Delete the account at the end of your retention period.",
        visual: {
          type: "flow",
          title: "Leaver order of operations",
          steps: [
            { label: "Block and revoke", detail: "Entra ID" },
            { label: "Record access", detail: "Groups, roles, owned Teams and sites" },
            { label: "Hand over data", detail: "Shared mailbox, OneDrive access, owners" },
            { label: "Retire or wipe devices", detail: "Intune" },
            { label: "Remove licence", detail: "Group removal after data is safe" },
            { label: "Delete later", detail: "After retention period" },
          ],
        },
      },
      {
        heading: "Writing the handover",
        body: "The handover note is for the manager and the next admin. Keep it to one page. Include: who left and when; what was blocked and when; where mail now lives and who can open it; where files now live and for how long; which Teams and sites changed owner; what happened to each device; which licences were freed; the inventory file location; and how to reverse each step if the departure is cancelled.\n\nAdd the verification results per service with a timestamp, and any open items, such as a shared password the leaver knew that must be rotated. Close the ticket only when every service shows a pass.",
        bullets: ["Who, when, what was blocked", "Mail, files, Teams, sites, devices", "Licences freed", "Rollback steps and inventory location", "Open items and owners"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Fixing cara.test's denied sign-in",
        actors: ["cara.test", "Help desk", "Intune", "Entra ID"],
        messages: [
          { from: 0, to: 3, label: "Sign in to Outlook from laptop" },
          { from: 3, to: 0, label: "Blocked: 53003, CA02 requires compliant device" },
          { from: 0, to: 1, label: "Ticket with correlation ID" },
          { from: 1, to: 2, label: "Check device: BitLocker off, non-compliant" },
          { from: 1, to: 0, label: "Turn on BitLocker, then Sync in Company Portal" },
          { from: 2, to: 3, label: "Device reported compliant" },
          { from: 0, to: 3, label: "Sign in again: success, CA02 Success" },
        ],
      },
    ],
    examples: [
      {
        title: "Triage a synthetic sign-in log",
        explanation: "The script reads synthetic failures and suggests the likely owner of the fix. It does not change anything. Expected evidence: a list of failed sign-ins with a cause and the team that should act.",
        code: {
          lang: "powershell",
          code: "$map = @{ 53003='Conditional Access: check failed policy'; 53000='Intune: device compliance'\n          500121='Auth methods: MFA not completed'; 50057='Entra: account disabled'\n          50126='User: wrong password'; 50053='Entra: account locked' }\n$log = (Get-Content .\\signins.json | ConvertFrom-Json).value\n$log | Where-Object { $_.status.errorCode -ne 0 } | ForEach-Object {\n  $code = [int]$_.status.errorCode\n  $failed = ($_.appliedConditionalAccessPolicies | Where-Object result -eq 'failure').displayName\n  [pscustomobject]@{ User=$_.userPrincipalName; Code=$code\n    Cause= $map[$code] ?? 'Look up code'; Policy=$failed -join '; '\n    Compliant=$_.deviceDetail.isCompliant }\n} | Format-Table -AutoSize",
        },
      },
      {
        title: "Offboarding ben.test with service checks",
        explanation: "The Entra steps reuse the offboarding function from the automation module; the mail step uses Exchange Online PowerShell. After running, verify each service: Get-MgUser shows AccountEnabled False; Get-EXOMailbox shows RecipientTypeDetails SharedMailbox; Teams admin center shows a new owner for Finance Team; the manager opens ben.test's OneDrive link; Intune shows the device as retired. Then remove the licence group and write the handover.",
        code: {
          lang: "powershell",
          code: "Disable-IvLeaver -UserId $benId -WhatIf     # review plan, then run without -WhatIf\nConnect-ExchangeOnline\nSet-Mailbox -Identity ben.test@contoso.example -Type Shared\nAdd-MailboxPermission -Identity ben.test@contoso.example `\n  -User mia.manager@contoso.example -AccessRights FullAccess -AutoMapping $true\nSet-MailboxAutoReplyConfiguration -Identity ben.test@contoso.example `\n  -AutoReplyState Enabled -InternalMessage 'Ben has left. Please contact Mia.'\nGet-EXOMailbox -Identity ben.test@contoso.example | Select-Object RecipientTypeDetails\nDisconnect-ExchangeOnline -Confirm:$false",
        },
      },
    ],
    cheatSheet: [
      "Start with the log: error code, Conditional Access tab, device info, correlation ID.",
      "53003 = blocked by CA; 53000 = compliance required; 500121 = MFA not completed.",
      "Fix the cause, not the policy: device issues are Intune tasks.",
      "No permanent exclusions; use a time-boxed exception group with an owner.",
      "Leaver order: block, revoke, record, hand over, retire device, unlicense, delete later.",
      "Shared mailbox up to 50 GB needs no licence; convert before removing the licence.",
      "Transfer Teams ownership before the leaver's account is deleted.",
      "Optional follow-ons: SC-300 and MD-102. MS-102 retired 30 Nov 2026; check AB-650.",
    ],
    quiz: [
      {
        q: "A sign-in shows 53003 and the compliant-device policy as Failure. The device is non-compliant because BitLocker is off. What is the right fix?",
        options: ["Exclude the user from the policy", "Turn on BitLocker and let Intune re-check compliance", "Set the policy to report-only for everyone", "Give the user the Intune Administrator role"],
        answer: 1,
        why: "The policy worked; fixing the device removes the cause without weakening protection.",
      },
      {
        q: "A user lost their phone and gets error 500121. Who should fix it, with which step?",
        options: ["Global Administrator deletes the account", "Conditional Access Administrator disables MFA", "Authentication Administrator issues a Temporary Access Pass so the user can re-register", "Exchange Administrator resets the mailbox"],
        answer: 2,
        why: "The least role that can restore a non-admin's methods is Authentication Administrator.",
      },
      {
        q: "Why convert the leaver's mailbox to shared before removing the licence?",
        options: ["Shared mailboxes are faster", "Licences cannot be removed from user mailboxes", "It deletes old mail automatically", "Shared mailboxes up to 50 GB need no licence, so the mail stays available"],
        answer: 3,
        why: "Removing the licence first would put the mailbox on the path to deletion.",
      },
      {
        q: "Which record proves a Conditional Access policy was changed during the incident?",
        options: ["The Entra audit log entry for the policy update", "The user's sign-in log only", "The Intune device list", "The Microsoft 365 service health page"],
        answer: 0,
        why: "Audit logs record who changed which configuration and when.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Given a synthetic entry with errorCode 50057, state the cause, the role to fix it and how to verify.",
        hint: "50057 concerns the account itself.",
        solution: "Cause: the account is disabled (AccountEnabled false).\nFirst check why: is the user a leaver? If disabled by mistake,\nUser Administrator re-enables it in Entra ID.\nVerify: new sign-in entry with errorCode 0; audit log shows the update.",
      },
      {
        level: "medium",
        task: "Write the joiner, mover, leaver checklist for Contoso covering Entra ID, Exchange Online, Teams, SharePoint and OneDrive, and Intune.",
        hint: "One or two lines per event per service is enough; focus on groups.",
        solution: "Joiner: create user, add persona group (licence, Team, site), TAP for first sign-in,\n  enrol device, verify mailbox, Team, site, compliance.\nMover: swap persona group, check Team and site membership, re-check device policy,\n  review any admin roles, verify old access removed.\nLeaver: block, revoke, record groups and roles, shared mailbox + manager access,\n  transfer Teams ownership, OneDrive access to manager, retire or wipe device,\n  remove licence group, delete after retention, write handover.",
      },
      {
        level: "hard",
        task: "Write the handover note for ben.test's departure, including rollback.",
        hint: "Who, what, where, owners, devices, licences, rollback, open items.",
        solution: "Leaver: ben.test, Finance, last day 2026-11-27. Sign-in blocked 17:05, sessions revoked.\nMail: shared mailbox; Mia (manager) has Full Access; auto-reply on.\nFiles: Mia has OneDrive access; kept 30 days after deletion (default retention).\nTeams: Finance Team owner changed to Mia. Sites: Finance site owner Mia.\nDevice: company laptop wiped 17:20; removed from Intune.\nLicence: freed after removal from Staff-Finance on 2026-11-28.\nRollback: inventory-ben.json; re-enable, re-add groups, set mailbox type Regular, relicense.\nOpen: rotate the shared bank-portal password Ben knew (owner: Mia, due 2026-11-29).",
      },
    ],
    faq: [
      { q: "Should I ever exclude a user from Conditional Access to fix a ticket?", a: "Only as a short, recorded exception through a named group with an owner and end date. Fix the underlying cause and remove the exception." },
      { q: "What is the difference between retire and wipe in Intune?", a: "Retire removes company data, apps and management from the device but keeps personal data. Wipe resets the device to factory settings, which suits company-owned devices." },
      { q: "How long can I restore a deleted user?", a: "Deleted users stay in the Entra recycle bin for 30 days and can be restored with their group memberships in that time. After that they are gone for good." },
      { q: "Which certifications fit after this capstone?", a: "Optional follow-ons are SC-300 for identity and MD-102 for endpoints, both active when this was written. MS-102 retired on 30 November 2026, and Microsoft points to AB-650 as its successor, so check learn.microsoft.com/credentials for current status first." },
    ],
  },
};

export default extra;
