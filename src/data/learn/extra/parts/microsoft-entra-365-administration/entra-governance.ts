import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "entra-governance/entra-pim-access-reviews": {
    plain: [
      "Admin rights are dangerous when they sit on an account all the time. If that account is phished, the attacker gets the rights too. Privileged Identity Management, or PIM, fixes this by making roles eligible. You hold the right to use a role, but it is switched off until you ask for it.",
      "When you need the role, you activate it in PIM. You may have to pass MFA, type a reason, and wait for someone to approve. The role then works for a few hours and switches itself off. Every step is logged, so you can later show who had power and why.",
      "Access also creeps. People change jobs, projects end, guests stay forever. An access review asks someone, such as a group owner or a manager, to confirm every few months that each person still needs access. Anyone who is denied, or not reviewed, can be removed automatically.",
      "Entitlement management goes one step earlier. Instead of IT adding people to five groups by hand, you build an access package, such as Project Falcon member, holding the groups, apps and sites. People request it, an approver says yes, and it expires on a set date.",
      "These features need Microsoft Entra ID P2 or Microsoft Entra ID Governance licences. A Microsoft 365 E5 developer or trial tenant often includes P2. Without one, you can still design the settings on paper using the tables in this article.",
    ],
    deepDive: [
      {
        heading: "Designing PIM role settings",
        body: "Each role in PIM has settings for activation and assignment. Activation settings include the maximum duration (default 8 hours, often reduced to 1 to 4 for powerful roles), whether MFA or an authentication context is required, whether a justification and a ticket number are required, and whether approval is needed and by whom. Assignment settings say whether eligible and active assignments may be permanent or must expire.\n\nA practical baseline: Global Administrator and Privileged Role Administrator need approval and 1 hour; workload roles such as Exchange Administrator need MFA and justification but no approval; Global Reader can be active for auditors. Eligible assignments expire after 6 or 12 months and must be renewed. Emergency access accounts stay permanently active and are excluded from approval chains.",
        bullets: ["Shorter activation for more powerful roles", "Approval only where the extra delay is worth it", "Eligibility expires and is renewed on review", "Alerts warn about roles assigned outside PIM"],
      },
      {
        heading: "Groups in PIM and the help desk",
        body: "PIM can also manage membership or ownership of a security group, sometimes called PIM for Groups. You make a person eligible to join a group, and the group in turn holds roles or app access. This is useful when one activation should grant several things at once, such as an Intune role plus access to a support app.\n\nFor a help desk, make the team eligible for narrow roles, such as Helpdesk Administrator scoped to an administrative unit, rather than giving everyone User Administrator. Activation then becomes a normal part of a shift, and the audit log shows exactly which engineer had which right when a password was reset.",
      },
      {
        heading: "Access reviews that actually remove access",
        body: "An access review has a scope (members of a group, guests in all Microsoft 365 groups, users of an app, or holders of a role), reviewers (group owners, managers, named people, or the users themselves), a recurrence (weekly to annually) and a duration. The settings that matter most are auto-apply results and what happens if reviewers do not respond: no change, remove access, approve access, or take recommendations.\n\nReviewers need help to decide. Turn on decision helpers, which show whether the person signed in during the last 30 days. Send reminders. Write a short instruction for reviewers: approve only if you know the person and their current need. Then report on results: how many were reviewed, removed and ignored. A review where everyone is approved and nothing is applied is theatre.",
        visual: {
          type: "cycle",
          title: "Quarterly guest review cycle",
          steps: [
            { label: "Start", detail: "Review opens for guests in Teams groups" },
            { label: "Notify", detail: "Owners get mail and reminders" },
            { label: "Decide", detail: "Approve or deny with sign-in hints" },
            { label: "Apply", detail: "Denied and unreviewed guests removed" },
            { label: "Report", detail: "Counts shared with security lead" },
          ],
        },
      },
      {
        heading: "Access packages and reviewer duties",
        body: "In entitlement management you create a catalog, such as Sales, add resources (groups, Teams, apps, SharePoint sites), then build access packages from those resources. Each package has policies: who can request (staff, specific groups, or users from connected organisations such as a partner), who approves, whether a justification is needed, how long access lasts, and whether recurring reviews apply.\n\nWrite down reviewer duties as part of the design. The first approver is usually the sponsor or manager who knows the business need; the second may be the resource owner. Approvers should check identity, purpose and end date. When a partner's contract ends, external users who lose their last package can be blocked and later removed automatically, which keeps guests from lingering.",
        bullets: ["Catalog = container owned by a team", "Access package = bundle plus policies", "Connected organisation = known partner domain", "Set an end date on every package"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Access package anatomy",
        layers: [
          { label: "Catalog: Sales", detail: "Owned by the sales operations lead" },
          { label: "Access package: Falcon partner", detail: "What people ask for" },
          { label: "Resources", detail: "Falcon team, Falcon SharePoint site, CRM app role" },
          { label: "Policy", detail: "Fabrikam users may request, sponsor approves, 90 days" },
          { label: "Review", detail: "Sponsor confirms every 30 days" },
        ],
      },
    ],
    examples: [
      {
        title: "Make an admin eligible instead of permanent",
        explanation: "Lab tenant with Entra ID P2 trial. Prerequisites: Privileged Role Administrator and a test user, lee@contoso.example. Steps: 1. In the Entra admin center open ID Governance, Privileged Identity Management, Microsoft Entra roles. 2. Open Roles, Exchange Administrator, Settings, and set activation to 2 hours with MFA and justification. 3. Add an eligible assignment for Lee that ends in 180 days. 4. Remove any active assignment Lee had. 5. Sign in as Lee, open My roles and activate. Evidence: an activation record in PIM audit history and Lee's role showing an end time. Rollback: remove the eligible assignment. The same step in PowerShell is below.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"RoleEligibilitySchedule.ReadWrite.Directory\"\n$role = Get-MgRoleManagementDirectoryRoleDefinition -Filter \"displayName eq 'Exchange Administrator'\"\n$user = Get-MgUser -UserId \"lee@contoso.example\"\nNew-MgRoleManagementDirectoryRoleEligibilityScheduleRequest -BodyParameter @{\n  Action = \"adminAssign\"; Justification = \"CHG-104 make eligible\"\n  PrincipalId = $user.Id; RoleDefinitionId = $role.Id; DirectoryScopeId = \"/\"\n  ScheduleInfo = @{ StartDateTime = (Get-Date).ToUniversalTime()\n    Expiration = @{ Type = \"afterDuration\"; Duration = \"P180D\" } }\n}",
        },
      },
      {
        title: "Design a quarterly guest access review",
        explanation: "Design-only or lab. Goal: guests in Microsoft 365 groups are confirmed every quarter by the group owner. Scope: guest users in all Microsoft 365 groups. Reviewers: group owners, falling back to the IT governance team. Duration: 14 days. If reviewers do not respond: remove access. Auto-apply: on. Decision helper: on. Evidence in a lab: owners receive the review email, results appear in the review history, and denied guests are removed from the group after the review ends. Rollback: re-add a wrongly removed guest and record why. The JSON shape below is a simplified view of the Graph access review definition.",
        code: {
          lang: "json",
          code: "{\n  \"displayName\": \"Quarterly guest review - M365 groups\",\n  \"reviewers\": \"group owners, fallback: IT governance group\",\n  \"settings\": {\n    \"instanceDurationInDays\": 14,\n    \"defaultDecisionEnabled\": true,\n    \"defaultDecision\": \"Deny\",\n    \"autoApplyDecisionsEnabled\": true,\n    \"recommendationsEnabled\": true,\n    \"recurrence\": { \"type\": \"absoluteMonthly\", \"interval\": 3 }\n  }\n}",
        },
      },
    ],
    cheatSheet: [
      "PIM path: Entra admin center, ID Governance, Privileged Identity Management.",
      "Default max activation is 8 hours; shorten it for Global Administrator.",
      "Keep 2 emergency access accounts permanently active and excluded from approval.",
      "Access reviews: set 'if reviewers don't respond' and turn on auto-apply.",
      "Access package = catalog resources + request policy + approval + expiry.",
      "Licences: Entra ID P2 or Entra ID Governance for PIM, reviews and access packages.",
      "PIM alerts flag roles assigned outside PIM and unused eligible roles.",
    ],
    quiz: [
      {
        q: "An admin needs Exchange Administrator twice a month. What is the best PIM setup?",
        options: ["Permanent active assignment", "Eligible assignment with short activation and MFA", "Global Administrator eligible", "A shared admin account"],
        answer: 1,
        why: "Eligible access gives the right only when needed, with checks and a log.",
      },
      {
        q: "Reviewers ignore an access review. Which setting decides what happens to their users?",
        options: ["Decision helpers", "Review duration", "Recurrence", "If reviewers don't respond"],
        answer: 3,
        why: "That setting chooses no change, remove, approve or take recommendations.",
      },
      {
        q: "A partner needs a team, a site and an app role for 90 days. Which feature fits best?",
        options: ["An access package in entitlement management", "A PIM eligible role", "A dynamic group", "A Conditional Access policy"],
        answer: 0,
        why: "Access packages bundle resources with request, approval and expiry rules.",
      },
      {
        q: "Which accounts should normally stay permanently active Global Administrators?",
        options: ["All IT staff", "The CIO", "Emergency access accounts", "Service accounts"],
        answer: 2,
        why: "Break-glass accounts must work even when PIM or MFA is unavailable.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a PIM settings table for three roles: Global Administrator, User Administrator, Global Reader.",
        hint: "Columns: assignment type, max activation, MFA, approval.",
        solution: "Global Administrator: eligible, 1 h, MFA, approval by 2 named approvers\nUser Administrator: eligible, 4 h, MFA, justification, no approval\nGlobal Reader: active for auditors, expires after 90 days\nEmergency accounts: 2 permanent Global Administrators, monitored",
      },
      {
        level: "medium",
        task: "Design an access review for members of the Finance-Admins group: scope, reviewer, recurrence, defaults and what you will report.",
        hint: "Who actually knows whether each person still works in finance admin?",
        solution: "Scope: all members of Finance-Admins\nReviewer: each member's manager; fallback: finance director\nRecurrence: quarterly, 10 days\nNo response: remove access; auto-apply on; decision helpers on\nReport: reviewed, approved, denied, not reviewed, removed counts",
      },
      {
        level: "hard",
        task: "Design an access package for Fabrikam contractors on Project Falcon, including reviewer duties and what happens at contract end.",
        hint: "Think connected organisation, approval stages, expiry and guest clean-up.",
        solution: "Catalog: Projects (owner: PMO)\nPackage: Falcon contractor = Falcon team + Falcon site (members) + timesheet app role\nWho can request: users from connected organisation fabrikam.example\nApproval: stage 1 Contoso sponsor (checks purpose, end date); stage 2 none\nRequire justification; expiry 90 days; renewal by request\nReview: sponsor every 30 days, no response = remove\nWhen last package ends: block guest sign-in, remove guest after 30 days",
      },
    ],
    faq: [
      { q: "Does every user need a P2 licence for PIM?", a: "Licensing is based on the users who benefit, such as eligible admins and reviewed users. Check the current Entra ID Governance licensing page for your scenario." },
      { q: "What if PIM is down when I need a role?", a: "That is why emergency access accounts are permanently active, stored safely and monitored. Use them only for genuine emergencies and record each use." },
      { q: "Can guests review their own access?", a: "Yes, self-review is an option, but it is weak evidence. Prefer a sponsor or group owner who knows whether the work continues." },
    ],
  },

  "entra-governance/entra-hybrid-and-external-id": {
    plain: [
      "Many companies have run Windows Server Active Directory, or AD DS, for years. Their staff accounts live there. When they adopt Microsoft 365, they do not want to create every account again. Hybrid identity copies the accounts from AD DS into Microsoft Entra ID and keeps them in step.",
      "Two tools do the copying. Microsoft Entra Connect Sync is a full program installed on a Windows server. Microsoft Entra Cloud Sync uses a small agent on-premises and is configured from the cloud. Both copy users and groups; they differ in features and in how much you run yourself.",
      "Users also need to sign in. With password hash sync the cloud checks a protected copy of the password. With pass-through authentication the cloud asks an on-premises agent to check it. With federation, often AD FS, the company's own servers handle sign-in completely.",
      "Not everyone is staff. A partner who edits a shared document can be invited as a B2B guest. They use their own work account or email, and you control what they can reach. Customers signing up to your own app are different again: they belong in Microsoft Entra External ID, in a separate external tenant.",
      "Hybrid labs need a Windows Server domain controller, which you can run as a virtual machine. If you do not have one, use the tabletop exercise in this article, which rehearses a sync conflict and a cutover on paper.",
    ],
    deepDive: [
      {
        heading: "How sync matches and who owns which attribute",
        body: "Sync links each AD object to an Entra object through a source anchor, by default the ms-DS-ConsistencyGuid attribute based on the object GUID. When an AD user is first synced and a cloud user already exists with the same UPN or primary SMTP address, sync can soft match them and take over the cloud user. Once linked, AD DS is the source of authority: most attributes must be changed on-premises.\n\nConnect Sync runs a delta cycle every 30 minutes by default; you can force one on the server with Start-ADSyncSyncCycle -PolicyType Delta. Cloud Sync runs on its own schedule and offers on-demand provisioning for one user, which is handy for testing. Filtering by OU or group decides which objects are copied at all. Keep service accounts and admin accounts out of sync where you can.",
        bullets: ["Source anchor links AD and Entra objects", "Soft match on UPN or proxy address", "Synced attributes are edited on-premises", "Filter by OU to keep scope small"],
      },
      {
        heading: "Choosing a hybrid sign-in method",
        body: "Password hash sync is the recommended default. It is simple, it keeps working if on-premises servers fail, and it lets ID Protection detect leaked credentials. Pass-through authentication suits organisations that must validate passwords on-premises; it needs at least two or three agents for resilience, and sign-in stops if all agents are unreachable. Federation with AD FS gives full on-premises control but adds servers, certificates and a public endpoint to run.\n\nSeamless single sign-on can sit on top of PHS or PTA for domain-joined PCs on the company network. Many companies move from federation to cloud authentication using staged rollout, which lets you move pilot groups first and check sign-ins before converting the domain. You can also enable PHS alongside federation as a backup.",
        visual: {
          type: "compare",
          title: "Hybrid sign-in options",
          columns: [
            { title: "Password hash sync", points: ["Cloud checks the password", "Works if on-premises is down", "Enables leaked-credential detection", "Fewest servers"] },
            { title: "Pass-through auth", points: ["Agents check against AD DS", "On-premises password rules apply live", "Needs several agents", "Sign-in fails if agents are down"] },
            { title: "Federation", points: ["AD FS handles sign-in", "Full on-premises control", "Servers, certificates, public endpoint", "Most to run and patch"] },
          ],
        },
      },
      {
        heading: "B2B guests and cross-tenant access",
        body: "B2B collaboration adds an outside person to your workforce tenant as a user with user type Guest. They redeem an invitation and sign in with their home Entra account, a Microsoft account, a one-time email passcode or a configured social or SAML provider. You govern guests with external collaboration settings (who can invite, which domains are allowed), cross-tenant access settings (which organisations, and whether to trust their MFA and device claims), Conditional Access and access reviews.\n\nB2B direct connect is a separate trust used for Teams shared channels; those users do not appear as guests in your directory. Note that guests may need licences for some features, and Entra ID Governance features for guests are billed on monthly active users.",
        bullets: ["Restrict invitations to named domains if possible", "Trust partner MFA only for known partners", "Review guests quarterly", "Remove guests when projects end"],
      },
      {
        heading: "External ID for customers",
        body: "When you build an app for the public, such as an online shop or a booking portal, customer accounts should not live in your staff tenant. Microsoft Entra External ID lets you create an external tenant for them, with self-service sign-up user flows, email and password or one-time passcode sign-in, social providers such as Google or Facebook, and company branding. Your app registers in that tenant and uses standard OpenID Connect.\n\nAzure AD B2C, the older product, is no longer available for new customers, though existing tenants are supported. New projects should use External ID. Pricing is based on monthly active users with a free allowance; check the current pricing page before you commit, and test in a free external tenant first.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Rehearsing a duplicate UPN sync conflict",
        actors: ["AD DS", "Sync engine", "Entra ID", "Admin"],
        messages: [
          { from: 0, to: 1, label: "New user ana@contoso.example, ImmutableId A" },
          { from: 1, to: 2, label: "Export user with UPN ana@contoso.example" },
          { from: 2, to: 1, label: "Conflict: cloud-only user already has this UPN" },
          { from: 1, to: 3, label: "Sync error reported in Connect Health" },
          { from: 3, to: 2, label: "Confirm cloud user is the same person, check data" },
          { from: 3, to: 1, label: "Allow soft match or rename the duplicate, rerun sync" },
        ],
      },
    ],
    examples: [
      {
        title: "Tabletop: duplicate UPN conflict",
        explanation: "Tenant-free. Scenario: HR created ana@contoso.example in AD DS, but the help desk had already made a cloud-only Ana with the same UPN and a mailbox. Step 1: find the error in the sync errors view or with the query below. Step 2: decide whether the two are the same person. If yes, let sync soft match so the AD account takes over the cloud account, keeping the mailbox. If not, rename one UPN. Step 3: rerun a delta sync. Evidence: the user now shows On-premises sync enabled = Yes and no provisioning error. Rollback: if the wrong objects matched, stop sync scope for that OU and open a support case before deleting anything.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"User.Read.All\"\nGet-MgUser -All -Property displayName,userPrincipalName,onPremisesSyncEnabled,onPremisesProvisioningErrors |\n  Where-Object { $_.OnPremisesProvisioningErrors.Count -gt 0 } |\n  Select-Object DisplayName, UserPrincipalName, OnPremisesSyncEnabled\n# On the Connect Sync server, after fixing the data:\n# Start-ADSyncSyncCycle -PolicyType Delta",
        },
      },
      {
        title: "Tabletop: move from AD FS to cloud authentication",
        explanation: "Design-only. Contoso uses AD FS and wants fewer servers. Step 1: enable password hash sync while still federated, so hashes are already in Entra. Step 2: use staged rollout to move a pilot group of 20 users to PHS. Step 3: check sign-in logs for the pilot: authentication method and success. Step 4: expand group by group. Step 5: convert the domain from federated to managed during a quiet window. Evidence: sign-ins show cloud authentication and AD FS sees no traffic. Rollback: remove users from staged rollout, or convert the domain back to federated, before AD FS is retired.",
      },
    ],
    cheatSheet: [
      "Connect Sync: full engine on Windows Server; Cloud Sync: light agent, configured in the cloud.",
      "Force a Connect Sync delta cycle: Start-ADSyncSyncCycle -PolicyType Delta.",
      "Synced users: change attributes in AD DS, not in Entra.",
      "PHS is the recommended default and enables leaked-credential detection.",
      "Use staged rollout to pilot cloud authentication before converting a federated domain.",
      "Partners = B2B guests in your tenant; customers = External ID external tenant.",
      "Azure AD B2C is closed to new customers; start new customer apps on External ID.",
    ],
    quiz: [
      {
        q: "Which hybrid sign-in method lets users sign in to the cloud even if every on-premises server is down?",
        options: ["Pass-through authentication", "Federation with AD FS", "Password hash sync", "Seamless SSO alone"],
        answer: 2,
        why: "With PHS the cloud verifies the password itself.",
      },
      {
        q: "A help-desk admin changes a synced user's department in Entra. What happens?",
        options: ["The change is kept and written back to AD", "Entra blocks the change or the next sync overwrites it", "The user is unsynced", "The user becomes cloud-only"],
        answer: 1,
        why: "AD DS is the source of authority for synced attributes.",
      },
      {
        q: "Which tool is easier to make highly available with several lightweight agents?",
        options: ["Microsoft Entra Cloud Sync", "Microsoft Entra Connect Sync", "AD FS", "Exchange hybrid"],
        answer: 0,
        why: "Cloud Sync supports multiple active agents configured from the cloud.",
      },
      {
        q: "A booking website needs thousands of customers to sign up with email. What should you use?",
        options: ["B2B guests in the workforce tenant", "Cloud-only member users", "Entitlement management", "An External ID external tenant"],
        answer: 3,
        why: "External tenants are built for customer sign-up and sign-in.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Classify each person: new employee in an AD-based company; designer from a partner agency; customer of the company's app.",
        hint: "Synced member, B2B guest, or External ID customer.",
        solution: "New employee: synced member user (created in AD DS)\nPartner designer: B2B guest in the workforce tenant\nApp customer: account in an External ID external tenant",
      },
      {
        level: "medium",
        task: "List the checks you would make before choosing Cloud Sync over Connect Sync for a company with two forests after a merger.",
        hint: "Features you rely on today, and how many servers you want to run.",
        solution: "1. List features in use: writeback types, custom rules, attribute filtering\n2. Compare them with the current Cloud Sync feature table\n3. Check forest connectivity (Cloud Sync handles disconnected forests)\n4. Plan 2+ agents per forest for availability\n5. Check object counts and group sizes against limits\n6. Pilot one OU with on-demand provisioning",
      },
      {
        level: "hard",
        task: "Write a cutover runbook outline from Connect Sync to Cloud Sync for one OU, including verification and rollback.",
        hint: "Avoid both engines exporting the same objects at once.",
        solution: "Prep: back up Connect Sync config; note object counts for OU=Sales\n1. Install 2 Cloud Sync agents; create config scoped to OU=Sales (not enabled)\n2. Change Connect Sync filtering to exclude OU=Sales; run a delta, confirm no deletes\n   (keep the accidental-delete threshold on)\n3. Enable Cloud Sync config; run on-demand for 3 users\n4. Verify: users unchanged in Entra, sign-in works, no provisioning errors\n5. Watch for 48 hours\nRollback: disable Cloud Sync config, re-include OU in Connect Sync, delta sync",
      },
    ],
    faq: [
      { q: "Can Connect Sync and Cloud Sync run at the same time?", a: "Yes, in the same tenant, as long as each object is synced by only one of them. Scope them to different OUs or forests." },
      { q: "Do guests need a licence?", a: "Many basic collaboration features work without one, but some features are licensed per monthly active user. Check current External ID and Entra licensing pages for your case." },
      { q: "Is AD FS required for single sign-on?", a: "No. Password hash sync or pass-through authentication with seamless SSO, or Entra-joined devices, give single sign-on without AD FS." },
      { q: "What happened to Azure AD B2C?", a: "It is no longer sold to new customers. Existing B2C tenants keep working, and new customer projects should use Microsoft Entra External ID." },
    ],
  },

  "entra-governance/entra-risk-response": {
    plain: [
      "Microsoft Entra ID Protection watches sign-ins and accounts for signs of attack. It looks at things like sign-ins from anonymous networks, impossible travel between two countries, or a password that appeared in a leak. Each clue is a risk detection.",
      "Risk comes in two kinds. Sign-in risk is about one sign-in: was this really the user? User risk is about the account: has it probably been taken over? Both get a level of low, medium or high.",
      "You can let policies react for you. A Conditional Access policy can say: if sign-in risk is medium or high, ask for MFA. Another can say: if user risk is high, require a secure password change. If the real user passes these checks, the risk is cleared without a help-desk call.",
      "When an account is truly compromised, an admin runs a short incident. Contain it by revoking sessions. Recover it by resetting the password and removing anything the attacker added. Verify that new sign-ins are clean. Write down what happened.",
      "Full risk reports and risk-based policies need Microsoft Entra ID P2. Without it, you can practise the response steps in a free lab tenant with a normal test user, and use the synthetic risk records in this article.",
    ],
    deepDive: [
      {
        heading: "Reading risk detections",
        body: "In the Entra admin center, ID Protection has three main reports: Risky users, Risky sign-ins and Risk detections. Each detection has a type, a level, a timing (real-time during sign-in, or offline, found later) and a source. Examples include anonymous IP address, atypical travel, unfamiliar sign-in properties, malicious IP address, password spray, leaked credentials and anomalous token.\n\nRead detections together with the sign-in logs. A single anonymous-IP sign-in followed by successful MFA from the user's usual phone may be a privacy VPN. Atypical travel plus a new inbox rule plus an MFA method added from the same IP is a compromise. The level alone does not decide; the surrounding evidence does. Leaked credentials detection needs password hash sync for hybrid users.",
        bullets: ["Real-time detections can trigger policies at sign-in", "Offline detections arrive later and raise user risk", "Risk states: at risk, remediated, dismissed, confirmed compromised", "Combine with audit and mailbox evidence"],
      },
      {
        heading: "Risk-based Conditional Access",
        body: "Microsoft recommends building risk policies in Conditional Access. A common pair is: all users, sign-in risk medium and high, grant access with MFA and sign-in frequency set to every time; and all users, user risk high, grant access with a secure password change plus MFA. Exclude emergency access accounts and roll out in report-only mode first to see who would be affected.\n\nSelf-remediation only works if users are already registered for MFA, and for password change they need self-service password reset; for hybrid users that requires password writeback. Users who cannot self-remediate are blocked and need the help desk. Newer options, such as requiring risk remediation, may also be available; check the current docs for your tenant.",
        visual: {
          type: "flow",
          title: "How a risky sign-in self-remediates",
          steps: [
            { label: "Sign-in", detail: "From a new country at 02:00" },
            { label: "Detect", detail: "Real-time sign-in risk: medium" },
            { label: "Policy", detail: "Conditional Access requires MFA" },
            { label: "User passes MFA", detail: "Number match on known phone" },
            { label: "Risk remediated", detail: "Sign-in allowed and logged" },
          ],
        },
      },
      {
        heading: "Contain and recover",
        body: "Containment comes first. Revoke the user's sessions so refresh tokens and session cookies stop working; consider blocking sign-in during the investigation; and if a device is involved, ask the endpoint team about isolation. Revocation is not instant everywhere: an access token already issued may stay valid until it expires, typically around an hour, unless the service supports continuous access evaluation.\n\nRecovery removes the attacker's foothold. Reset the password, or let the user do a secure reset. Review authentication methods and remove any the user did not add. Check mailbox inbox rules, forwarding and delegates. Review app consents granted by the user. Check whether the account added other users to groups or roles. Then re-enable sign-in and ask the user to re-register MFA if needed.",
        bullets: ["Revoke sessions, block sign-in if needed", "Reset password", "Remove unknown MFA methods", "Remove rules, forwarding, delegates", "Review app consents and group changes"],
      },
      {
        heading: "Verify and close",
        body: "Verification proves the fix worked. Check that new sign-ins come from the user's known device and location and pass MFA. Confirm no new risk detections appear over the following days. Check the user's risk state is remediated, or dismissed by an admin with a recorded reason. Re-run the mailbox and audit checks to make sure no new rules or consents appeared.\n\nUse admin actions carefully. Confirm user compromised sets user risk to high and feeds Microsoft's models; use it when you are sure. Dismiss user risk clears the risk when you are sure activity was safe; do not use it just to silence the report. Write a short record: timeline, actions, evidence of verification and lessons, such as enabling number matching or blocking legacy authentication.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Risk response loop",
        steps: [
          { label: "Detect", detail: "ID Protection raises risk" },
          { label: "Automate", detail: "Risk policy asks for MFA or reset" },
          { label: "Investigate", detail: "Admin reads unresolved risky users" },
          { label: "Respond", detail: "Revoke, recover, verify" },
          { label: "Improve", detail: "Tune policies and training" },
        ],
      },
    ],
    examples: [
      {
        title: "Incident drill with synthetic risk data",
        explanation: "Tenant-free or lab. Synthetic record: user omar@contoso.example, user risk high, detections leaked credentials (offline) and atypical travel from 203.0.113.50 at 03:10 UTC. Step 1: review sign-ins: one success from 203.0.113.50 using a legacy client. Step 2: contain: revoke sessions and block sign-in. Step 3: recover: reset the password, remove an unknown phone method added at 03:14, delete an inbox rule forwarding to an outside address. Step 4: verify: unblock, Omar signs in from his laptop with MFA, risk state shows remediated. Step 5: lesson: block legacy authentication with Conditional Access.",
        code: {
          lang: "json",
          code: "{\n  \"userPrincipalName\": \"omar@contoso.example\",\n  \"riskLevel\": \"high\",\n  \"riskState\": \"atRisk\",\n  \"detections\": [\n    { \"type\": \"leakedCredentials\", \"timing\": \"offline\", \"detectedUtc\": \"2026-11-21T01:00Z\" },\n    { \"type\": \"atypicalTravel\", \"timing\": \"offline\", \"ip\": \"203.0.113.50\", \"detectedUtc\": \"2026-11-21T03:10Z\" }\n  ],\n  \"authMethodAdded\": { \"type\": \"phone\", \"timeUtc\": \"2026-11-21T03:14Z\", \"ip\": \"203.0.113.50\" }\n}",
        },
      },
      {
        title: "Contain, recover and verify in PowerShell",
        explanation: "Lab tenant with a test user. Prerequisites: permissions to update users and authentication methods, and Exchange Online PowerShell for mailbox checks. The script blocks sign-in, revokes sessions, lists methods and inbox rules for review, and later re-enables the account. Expected evidence: sign-in logs show failures while blocked, then successful MFA sign-ins after re-enable. Rollback: set AccountEnabled back to true if you blocked the wrong user.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"User.ReadWrite.All\",\"User.RevokeSessions.All\",\"UserAuthenticationMethod.ReadWrite.All\"\n$id = (Get-MgUser -UserId \"omar@contoso.example\").Id\nUpdate-MgUser -UserId $id -AccountEnabled:$false\nRevoke-MgUserSignInSession -UserId $id\nGet-MgUserAuthenticationPhoneMethod -UserId $id   # remove unknown ones after review\nConnect-ExchangeOnline\nGet-InboxRule -Mailbox \"omar@contoso.example\" | Select-Object Name, ForwardTo, RedirectTo\n# After password reset and clean-up:\nUpdate-MgUser -UserId $id -AccountEnabled:$true",
        },
      },
    ],
    cheatSheet: [
      "Sign-in risk = this sign-in; user risk = this account. Levels: low, medium, high.",
      "Build risk policies in Conditional Access, report-only first, exclude break-glass accounts.",
      "Users must be registered for MFA (and SSPR) to self-remediate.",
      "Revoke-MgUserSignInSession with the user object ID invalidates refresh tokens and sessions.",
      "Recover: reset password, remove unknown MFA methods, rules, forwarding, consents.",
      "Confirm compromised only when sure; dismiss risk only with a recorded reason.",
      "Leaked-credentials detection for hybrid users needs password hash sync.",
    ],
    quiz: [
      {
        q: "A password for one of your users appears in a public leak. Which risk rises?",
        options: ["Sign-in risk", "Device risk", "Application risk", "User risk"],
        answer: 3,
        why: "Leaked credentials concern the account, so they raise user risk.",
      },
      {
        q: "What is the usual grant control for a medium or high sign-in risk policy?",
        options: ["Require MFA", "Block all access", "Require a compliant device", "Require terms of use"],
        answer: 0,
        why: "MFA lets the real user prove themselves and remediate sign-in risk.",
      },
      {
        q: "After revoking sessions, why might the attacker still read mail for a short time?",
        options: ["Revocation takes 24 hours", "Revocation only affects Teams", "Already issued access tokens can last until expiry", "The password was not changed"],
        answer: 2,
        why: "Access tokens are not recalled unless the service supports continuous access evaluation.",
      },
      {
        q: "Which step belongs to recovery rather than containment?",
        options: ["Revoking sessions", "Removing an attacker-added MFA method", "Blocking sign-in", "Isolating the device"],
        answer: 1,
        why: "Recovery removes the attacker's foothold after the account is contained.",
      },
      {
        q: "When is Dismiss user risk the right action?",
        options: ["When you are sure the activity was safe", "To stop alert emails", "Before resetting the password", "Whenever risk is low"],
        answer: 0,
        why: "Dismiss clears risk and should be used only with evidence that the activity was legitimate.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Sort these into sign-in risk or user risk: anonymous IP sign-in; leaked credentials; atypical travel on one sign-in; admin confirmed compromised.",
        hint: "Is it about one event or about the account?",
        solution: "Anonymous IP sign-in: sign-in risk\nLeaked credentials: user risk\nAtypical travel: sign-in risk (also raises user risk)\nConfirmed compromised: user risk (set to high)",
      },
      {
        level: "medium",
        task: "Describe two risk-based Conditional Access policies for a 300-person company, including exclusions and rollout.",
        hint: "One for sign-in risk, one for user risk.",
        solution: "Policy 1: all users except break-glass; sign-in risk medium+high;\n  grant: require MFA; session: sign-in frequency every time\nPolicy 2: all users except break-glass; user risk high;\n  grant: require MFA and password change\nRollout: report-only 2 weeks, review results, check MFA and SSPR\n  registration rates, then turn on for a pilot group, then all",
      },
      {
        level: "hard",
        task: "Write the verification checklist you run before closing a compromised-account incident.",
        hint: "Prove the attacker is out and nothing they changed remains.",
        solution: "1. New sign-ins: known device, usual location, MFA satisfied\n2. No new risk detections for 72 hours\n3. Risk state remediated or dismissed with reason\n4. Auth methods: only methods the user confirms\n5. No inbox rules, forwarding or delegates added by attacker\n6. No new app consents or group/role changes from the account\n7. Audit log reviewed for the incident window\n8. Record timeline, evidence and lessons",
      },
    ],
    faq: [
      { q: "Can I use ID Protection without P2?", a: "With Entra ID Free or P1 you see limited risk information. Full reports, risk-based Conditional Access conditions and detailed detections need P2." },
      { q: "Should risky users be blocked automatically?", a: "Usually it is better to require MFA or a secure password change so real users can fix it themselves. Blocking suits very high-value accounts or users who cannot self-remediate." },
      { q: "Does resetting the password sign the attacker out?", a: "Not always straight away. Revoke sessions as well, and remove any MFA methods or app consents the attacker added." },
    ],
  },
};

export default extra;
