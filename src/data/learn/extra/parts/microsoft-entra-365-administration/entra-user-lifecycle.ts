import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "entra-user-lifecycle/entra-user-and-group-admin": {
    plain: [
      "Most admin days start with people: someone new needs an account, a partner needs to see a document, a team needs a shared space. In Entra ID, each person is a user object with a name, a sign-in name and details such as department and job title.",
      "Users come in two flavours. Members belong to your organisation; you create them and set their password. Guests belong somewhere else; you invite them by email, and they sign in with their own work, school or personal account. When the partnership ends, you remove the guest and their real account is untouched.",
      "Groups save you from giving access one person at a time. A security group says 'these people may use this app or this file share'. A Microsoft 365 group is a shared workspace: it comes with a mailbox, a calendar, a SharePoint site, and can become a Teams team.",
      "Membership can be assigned or dynamic. Assigned means someone adds and removes people by hand. Dynamic means Entra reads a rule, such as 'department equals Sales', and keeps the list up to date by itself. Dynamic groups need an Entra ID P1 licence and tidy user data to work well.",
    ],
    deepDive: [
      {
        heading: "Creating member users properly",
        body: "In the Entra admin center go to Users, All users, New user, Create new user. The required fields are the user principal name (the sign-in name, such as anna.lee@contoso.com), a display name and a password. Fill in the properties that other systems rely on: first and last name, job title, department, manager, office location and usage location. Dynamic groups, address books, approval flows and licence assignment all read these.\n\nIn larger organisations users are not created by hand at all. They come from an HR system through inbound provisioning, or from AD DS through sync. Even then, you should know the manual path for test users and emergencies, and you should know which system is the source of truth for each attribute, so you do not edit a value that sync will overwrite tonight.",
        bullets: ["Required: UPN, display name, password", "Important: department, job title, manager, usage location", "Synced users: edit in the source, not in Entra", "Use clear naming for test users, such as test.joiner1"],
      },
      {
        heading: "Inviting guests with B2B collaboration",
        body: "Guests are invited from Users, New user, Invite external user, or by sharing a file or team, which creates the invitation for you. The guest gets an email, accepts it, and from then on signs in with their home account; your tenant holds a guest object with userType Guest and a UPN like sam_fabrikam.com#EXT#@contoso.onmicrosoft.com.\n\nControl who can invite guests under External Identities, External collaboration settings. A common setup allows only admins and users in the Guest Inviter role to invite, and limits invitations to approved partner domains. Guests see less of your directory than members do by default. Review guests regularly; access reviews, covered later in the path, can ask sponsors whether each guest still needs access.",
        visual: {
          type: "sequence",
          title: "How a guest invitation works",
          actors: ["Contoso admin", "Contoso tenant", "Guest (Fabrikam)"],
          messages: [
            { from: 0, to: 1, label: "Invite sam@fabrikam.com" },
            { from: 1, to: 2, label: "Invitation email with redemption link" },
            { from: 2, to: 1, label: "Accept and sign in with Fabrikam account" },
            { from: 1, to: 1, label: "Guest object marked as accepted" },
            { from: 0, to: 1, label: "Add guest to SG-Project-Apollo" },
          ],
        },
      },
      {
        heading: "Choosing a group type",
        body: "Use a security group when the purpose is access: assigning an app, a licence, a Conditional Access policy, an Intune policy or permissions on an Azure resource. Security groups can contain users, devices, service principals and other groups (nesting works for many, but not all, features, so check before relying on it).\n\nUse a Microsoft 365 group when people need to work together. Creating one provisions a group mailbox, a calendar, a SharePoint team site and a Planner plan, and you can turn it into a Teams team. Its members are users only. Owners can add members themselves, which takes load off IT.\n\nExchange also offers distribution lists and mail-enabled security groups for email-only needs; those are managed in the Exchange admin center.",
        bullets: ["Access and policy: security group", "Collaboration space: Microsoft 365 group", "Email-only list: distribution list in Exchange", "Role-assignable groups: special security groups for Entra roles"],
      },
      {
        heading: "Dynamic membership and its licence",
        body: "A dynamic group has a rule instead of a member list. Rules compare attributes with operators such as -eq, -ne, -startsWith, -contains and -in, joined with -and, -or and -not. For example: (user.department -eq \"Sales\") -and (user.accountEnabled -eq true). Device groups use device attributes, such as device.deviceOSType -eq \"Windows\". A group is either user-based or device-based, never both, and you cannot add members by hand.\n\nEntra re-evaluates rules when attributes change; large tenants can see delays of minutes or longer. Use Validate rules in the rule builder to test specific users before saving. Each user who is a member of a dynamic group needs an Entra ID P1 licence, which plans such as Microsoft 365 Business Premium and E3 include. Role-assignable groups cannot be dynamic.",
        bullets: ["Rule example: user.department -eq \"Sales\"", "User rules and device rules cannot be mixed", "Validate rules before saving", "Licence: Entra ID P1 for members of dynamic groups"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Choosing membership for a new group",
        steps: [
          { label: "Purpose", detail: "Access or collaboration?" },
          { label: "Group type", detail: "Security or Microsoft 365" },
          { label: "Reliable attribute?", detail: "Is department or location kept accurate?" },
          { label: "Licence?", detail: "Do members have Entra ID P1?" },
          { label: "Decide", detail: "Yes to both: dynamic. Otherwise: assigned with an owner" },
        ],
      },
    ],
    examples: [
      {
        title: "Creating a test member and a dynamic Sales group",
        explanation: "Prerequisites: a lab tenant with Entra ID P1 and an admin account with User Administrator. Step 1: create test.sales1 with department Sales. Step 2: create a dynamic security group with the Sales rule. Step 3: wait a few minutes and list members. Expected evidence: test.sales1 appears. Step 4: change the department to Marketing and confirm the user drops out. Cleanup: delete the group and the user. Tenant-free version: write the rule and predict membership for a CSV of five synthetic users.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"User.ReadWrite.All\",\"Group.ReadWrite.All\"\n$pw = @{ Password = \"<temp-password>\"; ForceChangePasswordNextSignIn = $true }\nNew-MgUser -DisplayName \"Test Sales 1\" -UserPrincipalName \"test.sales1@contoso.onmicrosoft.com\" `\n  -MailNickname \"test.sales1\" -Department \"Sales\" -UsageLocation \"GB\" `\n  -AccountEnabled -PasswordProfile $pw\n\n$g = New-MgGroup -DisplayName \"SG-All-Sales\" -MailEnabled:$false -MailNickname \"sg-all-sales\" `\n  -SecurityEnabled -GroupTypes \"DynamicMembership\" `\n  -MembershipRule '(user.department -eq \"Sales\") -and (user.accountEnabled -eq true)' `\n  -MembershipRuleProcessingState \"On\"\n\nGet-MgGroupMember -GroupId $g.Id | ForEach-Object { $_.AdditionalProperties.userPrincipalName }",
        },
      },
      {
        title: "Inviting a partner as a guest",
        explanation: "Contoso is working with Fabrikam on Project Apollo. Step 1: invite sam@fabrikam.com with a redirect to My Apps. Step 2: add the guest to the assigned security group SG-Project-Apollo, which grants the project site. Expected evidence: the guest shows userType Guest and, once Sam accepts, the invitation state changes to Accepted. Cleanup when the project ends: remove Sam from the group, then delete the guest object. Sam's Fabrikam account is not affected.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"User.Invite.All\",\"GroupMember.ReadWrite.All\"\n$inv = New-MgInvitation -InvitedUserEmailAddress \"sam@fabrikam.com\" `\n  -InvitedUserDisplayName \"Sam (Fabrikam)\" `\n  -InviteRedirectUrl \"https://myapps.microsoft.com\" -SendInvitationMessage:$true\n\n$grp = Get-MgGroup -Filter \"displayName eq 'SG-Project-Apollo'\"\nNew-MgGroupMember -GroupId $grp.Id -DirectoryObjectId $inv.InvitedUser.Id\n\nGet-MgUser -UserId $inv.InvitedUser.Id -Property UserType,ExternalUserState |\n  Select-Object UserType, ExternalUserState",
        },
      },
    ],
    cheatSheet: [
      "Member = belongs to your organisation. Guest = invited outsider using their own account.",
      "Security group: access, licences, policies. Microsoft 365 group: mailbox, site, Teams.",
      "Membership is assigned or dynamic, never both in one group.",
      "Dynamic rule example: (user.department -eq \"Sales\") -and (user.accountEnabled -eq true)",
      "Dynamic groups need Entra ID P1 for their members.",
      "Control who may invite guests: External Identities, External collaboration settings.",
      "Give every group a naming prefix and at least one owner.",
    ],
    quiz: [
      {
        q: "A contractor from Fabrikam needs access to one Contoso team for three months. What is the best approach?",
        options: ["Create a member account with a Contoso password", "Invite them as a guest and add them to the team's group", "Share your own account with them", "Create a shared mailbox for them"],
        answer: 1,
        why: "Guests keep their own credentials and can be removed cleanly when the work ends.",
      },
      {
        q: "Which group type automatically gets a SharePoint site and a shared mailbox?",
        options: ["Security group", "Distribution list", "Mail-enabled security group", "Microsoft 365 group"],
        answer: 3,
        why: "Microsoft 365 groups provision collaboration resources including a mailbox and a SharePoint site.",
      },
      {
        q: "A dynamic group rule uses user.department, but many users have an empty department. What happens?",
        options: ["Those users are silently left out of the group", "Entra fills in the department automatically", "The rule fails to save", "Those users are added by default"],
        answer: 0,
        why: "Rules only match the data present, so missing attributes mean missing members.",
      },
      {
        q: "What licence do members of dynamic groups need?",
        options: ["None", "Entra ID P1", "Entra ID P2 only", "Exchange Online Plan 2"],
        answer: 1,
        why: "Dynamic membership is an Entra ID P1 feature, included in plans such as Business Premium and E3.",
      },
      {
        q: "Can you add a person by hand to a dynamic group as an exception?",
        options: ["Yes, from the Members page", "Yes, but only owners can", "No, membership comes only from the rule", "Only for guest users"],
        answer: 2,
        why: "A dynamic group's members are calculated from the rule; to add an exception, change the rule or use another group.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each need, choose a group type: give 40 people access to an accounting app; create a project space with files, chat and a calendar; send newsletters to all staff by email.",
        hint: "Access, collaboration or email-only?",
        solution: "Accounting app access: security group (assigned to the enterprise app).\nProject space: Microsoft 365 group, then turn it into a Teams team.\nNewsletters: distribution list in Exchange (or a dynamic distribution group).",
      },
      {
        level: "medium",
        task: "Write a dynamic membership rule for all enabled members (not guests) in the London office who work in Finance.",
        hint: "Use userType, accountEnabled, department and officeLocation (physicalDeliveryOfficeName in rules).",
        solution: "(user.userType -eq \"Member\") and\n(user.accountEnabled -eq true) and\n(user.department -eq \"Finance\") and\n(user.physicalDeliveryOfficeName -eq \"London\")",
      },
      {
        level: "hard",
        task: "Tenant-free: given synthetic users anna (Sales, enabled), ben (Sales, disabled), cara (sales, enabled), dev (no department, enabled) and a guest erin (Sales), predict who joins the rule (user.department -eq \"Sales\") -and (user.accountEnabled -eq true). Then test in a lab if you can.",
        hint: "Think about disabled accounts, case sensitivity of -eq, empty values and guests.",
        solution: "anna: yes.\nben: no, account disabled.\ncara: yes, -eq string matching in dynamic rules is not case-sensitive.\ndev: no, department is empty.\nerin: yes if enabled, because the rule does not exclude guests.\nFix: add (user.userType -eq \"Member\") if guests should be left out.",
      },
    ],
    faq: [
      { q: "What is the difference between a guest and a member?", a: "A member belongs to your organisation and signs in with your credentials. A guest is invited from outside and signs in with their own account; by default guests also see less of your directory." },
      { q: "How long does a dynamic group take to update?", a: "Usually minutes, but large tenants or big rule changes can take longer. Plan onboarding so that access does not depend on an instant update." },
      { q: "Can a Microsoft 365 group contain devices?", a: "No. Microsoft 365 groups contain users only. Use a security group for devices, for example to target Intune policies." },
      { q: "Should I use groups or assign apps to users directly?", a: "Use groups. Direct assignments are hard to review and are often left behind when people change roles." },
    ],
  },

  "entra-user-lifecycle/entra-licenses-and-lifecycle": {
    plain: [
      "Admins often call the employee journey joiner, mover, leaver. A joiner needs an account, the right access and a licence on day one. A mover changes team and should gain new access and lose old access. A leaver must lose access quickly while their work is kept safe for others.",
      "The trick is to let groups do the work. If the Sales role group grants the Sales apps, the Sales SharePoint site and a Microsoft 365 licence, then onboarding a salesperson is mostly one step: add them to the group. Moving them out of Sales is another single step.",
      "Licences decide which services a user gets, such as a mailbox or Teams. You can assign them to each user, but assigning them to a group is easier to manage: everyone who joins the group gets the licence, everyone who leaves loses it. Group-based licensing needs Entra ID P1 or a plan that includes it.",
      "Leavers need a clear order. First stop new sign-ins, then end current sessions, then make sure mail and files are handed over, and only then remove licences. If you remove the licence first, the mailbox starts heading for deletion before anyone has saved what matters.",
    ],
    deepDive: [
      {
        heading: "Group-based licensing in practice",
        body: "In the Microsoft 365 admin center, open Billing, Licenses, pick a product and assign it to a group, or in the Entra admin center open the group and choose Licenses. You can switch off individual service plans inside a licence, for example giving Microsoft 365 E3 without Viva Engage.\n\nTwo things often go wrong. First, users need a usage location; group-based licensing falls back to the tenant's country if it is missing, but direct assignment fails. Second, a licence assignment can fail for a user, for example because no seats are left or because two products conflict. Failed users show an error state on the group's Licenses page. Check that page after every bulk change, and keep a few spare seats so joiners are not blocked.",
        bullets: ["Assign licences to role groups, not people", "Disable unneeded service plans per group", "Watch for errors: not enough seats, conflicting plans", "Get-MgSubscribedSku shows seats used and available"],
      },
      {
        heading: "Joiner and mover",
        body: "A joiner checklist: create the user (or let HR provisioning do it), fill in department, manager and usage location, add the user to the role group, and confirm the licence applied. Then give a temporary password or a Temporary Access Pass so they can register MFA on day one. Expected evidence: the account shows the licence, Exchange shows a mailbox, and the role group's apps appear in My Apps.\n\nA mover is not a joiner with extra steps. Remove the old role groups first, then add the new ones, so the person does not collect access over the years. Check for direct assignments, shared mailbox permissions and SharePoint sites they owned in the old role, and hand those to someone in the old team. Write down what changed so it can be reversed if HR made a mistake.",
      },
      {
        heading: "Leaver: block, revoke, hand over",
        body: "Start by setting the account to sign-in blocked (accountEnabled false). Then revoke sessions with Revoke sessions on the user's page or Revoke-MgUserSignInSession. This invalidates refresh tokens and session cookies, so apps must send the user back to Entra, where sign-in now fails. Access tokens already issued may keep working until they expire, by default within 60 to 90 minutes, though apps that support continuous access evaluation react sooner. Also disable their registered devices if company devices are not returned.\n\nNext, hand over data. In Exchange, convert the mailbox to a shared mailbox and give the manager Full Access; shared mailboxes under 50 GB need no licence unless they need an archive or hold. For OneDrive, give the manager access using the deleted-user flow in the Microsoft 365 admin center, or copy key files to a team site.",
        visual: {
          type: "compare",
          title: "Disable, revoke and delete compared",
          columns: [
            { title: "Disable account", points: ["Blocks new sign-ins", "Existing sessions may continue", "Fully reversible", "Licence and data untouched"] },
            { title: "Revoke sessions", points: ["Invalidates refresh tokens and cookies", "Forces apps back to Entra", "Access tokens may last 60 to 90 minutes", "Do it right after disabling"] },
            { title: "Delete user", points: ["Moves user to Deleted users", "Restorable for 30 days", "Starts OneDrive retention clock", "Do it last, after handover"] },
          ],
        },
      },
      {
        heading: "Retention after the user is gone",
        body: "Deletion is not the end of the data. A deleted user stays in Deleted users for 30 days and can be restored with all group memberships. After licence removal, Exchange keeps the mailbox for a grace period of about 30 days before it is removed, unless it was converted to a shared mailbox or is on hold. OneDrive is kept for the retention period set in the SharePoint admin center, 30 days by default and up to 3650 days, and the manager can be given access during that time.\n\nLegal or business rules may require longer retention. That is handled with Microsoft Purview retention policies or holds, covered later in the path. Agree the rules with your organisation before offboarding anyone, and record which ones you applied.",
        bullets: ["Deleted users: restorable for 30 days", "Mailbox: convert to shared before removing the licence", "OneDrive: default 30-day retention, configurable", "Longer needs: Purview retention or holds"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Offboarding across services",
        actors: ["Admin", "Entra ID", "Exchange Online", "SharePoint / OneDrive"],
        messages: [
          { from: 0, to: 1, label: "Block sign-in for leaver" },
          { from: 0, to: 1, label: "Revoke sign-in sessions" },
          { from: 0, to: 2, label: "Convert mailbox to shared, grant manager Full Access" },
          { from: 0, to: 3, label: "Grant manager access to OneDrive" },
          { from: 0, to: 1, label: "Remove from role groups (licence removed)" },
          { from: 0, to: 1, label: "Delete user after handover is confirmed" },
        ],
      },
    ],
    examples: [
      {
        title: "Licensing the Sales role group",
        explanation: "Prerequisites: a lab tenant with spare Microsoft 365 seats and Entra ID P1. Step 1: find the SKU ID. Step 2: assign it to SG-Role-Sales. Step 3: add a test user and wait a few minutes. Expected evidence: the user's Licenses page shows the product as inherited from the group, and the group's Licenses page shows no errors. Rollback: remove the licence from the group with -RemoveLicenses, which removes it from every member.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"Group.ReadWrite.All\",\"Organization.Read.All\"\nGet-MgSubscribedSku | Select-Object SkuPartNumber, SkuId, ConsumedUnits\n$sku = Get-MgSubscribedSku | Where-Object SkuPartNumber -eq \"SPB\"\n$grp = Get-MgGroup -Filter \"displayName eq 'SG-Role-Sales'\"\n\nSet-MgGroupLicense -GroupId $grp.Id -AddLicenses @(@{ SkuId = $sku.SkuId }) -RemoveLicenses @()\n\n# rollback\n# Set-MgGroupLicense -GroupId $grp.Id -AddLicenses @() -RemoveLicenses @($sku.SkuId)",
        },
      },
      {
        title: "Offboarding a test leaver",
        explanation: "Test user leaver1 is leaving; their manager is mgr1. Step 1: block sign-in. Step 2: revoke sessions. Step 3: in Exchange Online PowerShell, convert the mailbox to shared and grant the manager Full Access. Step 4: remove role groups, which removes the group licence. Expected evidence: sign-in logs show failures for leaver1 with an account disabled error, and mgr1 sees the shared mailbox in Outlook. Rollback within 30 days: re-enable the account and add the groups back.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"User.ReadWrite.All\",\"User.RevokeSessions.All\"\n$u = Get-MgUser -UserId \"leaver1@contoso.onmicrosoft.com\"\nUpdate-MgUser -UserId $u.Id -AccountEnabled:$false\nRevoke-MgUserSignInSession -UserId $u.Id\n\nConnect-ExchangeOnline\nSet-Mailbox -Identity \"leaver1@contoso.onmicrosoft.com\" -Type Shared\nAdd-MailboxPermission -Identity \"leaver1@contoso.onmicrosoft.com\" `\n  -User \"mgr1@contoso.onmicrosoft.com\" -AccessRights FullAccess -InheritanceType All",
        },
      },
    ],
    cheatSheet: [
      "Assign licences to role groups; set usage location on every user.",
      "Joiner: create, fill attributes, add to role group, confirm licence, help register MFA.",
      "Mover: remove old role groups first, then add new ones; check owned sites and mailboxes.",
      "Leaver order: block sign-in, revoke sessions, disable devices, hand over, remove licence, delete.",
      "Revoke-MgUserSignInSession invalidates refresh tokens; access tokens expire on their own.",
      "Set-Mailbox -Type Shared keeps a leaver's mail reachable; under 50 GB needs no licence.",
      "Deleted users can be restored for 30 days; OneDrive default retention is 30 days.",
    ],
    quiz: [
      {
        q: "What should you do first when an employee leaves unexpectedly?",
        options: ["Delete the user", "Remove all licences", "Block sign-in, then revoke sessions", "Convert the mailbox to shared"],
        answer: 2,
        why: "Stopping access comes first; data handover follows once access is closed.",
      },
      {
        q: "Why should the licence be removed only after the mailbox is handed over?",
        options: ["Removing it first starts the clock on mailbox deletion", "Licences cannot be removed from disabled users", "It would block the manager's sign-in", "It changes the user's UPN"],
        answer: 0,
        why: "Without a licence the mailbox enters a grace period and is later removed unless it was converted or held.",
      },
      {
        q: "A user still opens a web app ten minutes after you revoked their sessions. What is the likely reason?",
        options: ["Revoking failed", "An access token issued earlier is still valid until it expires", "Guests ignore revocation", "The app uses a shared mailbox"],
        answer: 1,
        why: "Revocation invalidates refresh tokens; existing access tokens can work until they expire unless the app supports continuous access evaluation.",
      },
      {
        q: "A mover from Sales to Finance still opens the Sales CRM a month later. What step was missed?",
        options: ["Assigning a Finance licence", "Removing the old Sales role group", "Revoking sessions", "Restoring the user"],
        answer: 1,
        why: "Movers should lose old role groups so access does not accumulate.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Put these leaver steps in the right order: delete user, revoke sessions, convert mailbox to shared, block sign-in, remove licence.",
        hint: "Stop access, then save data, then clean up.",
        solution: "1. Block sign-in\n2. Revoke sessions\n3. Convert mailbox to shared (and give the manager access)\n4. Remove licence\n5. Delete user",
      },
      {
        level: "medium",
        task: "Write a joiner checklist for a new Finance analyst at Contoso, listing each step and the evidence that proves it worked.",
        hint: "Account, attributes, role group, licence, mailbox, sign-in method.",
        solution: "Create user with UPN, department Finance, manager, usage location -> user visible in Entra.\nAdd to SG-Role-Finance -> listed in group members.\nLicence inherited from group -> Licenses page shows Assigned via group, no errors.\nMailbox exists -> appears in Exchange admin center, Mailboxes.\nApps visible -> Finance apps shown in My Apps.\nTemporary Access Pass issued -> MFA methods registered at first sign-in.",
      },
      {
        level: "hard",
        task: "Tenant-free: from this synthetic sign-in extract, decide whether the leaver's access was closed correctly and what to fix. 09:00 account disabled; 09:05 sessions revoked; 09:20 successful Exchange access via existing token; 09:40 failed sign-in, error 50057; 10:30 licence removed; 10:31 mailbox converted to shared.",
        hint: "Error 50057 means the account is disabled. Compare the licence and mailbox times.",
        solution: "Access: correct. Disable then revoke; the 09:20 success used a token issued before revocation.\n09:40 failure with 50057 proves the block works.\nProblem: licence removed before the mailbox was converted.\nRisk: mailbox entered the removal grace period first.\nFix: confirm the mailbox is now shared and intact; update the runbook so conversion happens before licence removal.",
      },
    ],
    faq: [
      { q: "Do I have to delete a leaver's account?", a: "Not immediately. Many organisations keep the account disabled for a period, convert the mailbox to shared and delete later. Follow your organisation's retention rules." },
      { q: "Does a shared mailbox need a licence?", a: "Not if it stays under 50 GB and needs no archive or litigation hold. Larger or held mailboxes need a licence." },
      { q: "Can I restore a user I deleted by mistake?", a: "Yes, within 30 days from Users, Deleted users. Group memberships and most settings come back with them." },
      { q: "What is a Temporary Access Pass?", a: "A time-limited passcode an admin issues so a new user can sign in and register MFA or a passkey without a password." },
    ],
  },

  "entra-user-lifecycle/entra-admin-delegation": {
    plain: [
      "As a company grows, the identity team cannot do every password reset itself. A help desk takes over the routine work. The question is how much power to give them. Too little and they cannot help users; too much and one stolen help-desk account can damage the whole tenant.",
      "Entra gives you three dials. The role sets what someone can do, for example reset passwords. The scope sets over whom, for example only staff in the London office. The time sets when, for example only for a few hours after the agent asks for it.",
      "The scope dial uses administrative units. An administrative unit is a container of users, groups or devices. You assign a role 'over' that unit, and the admin can act only on what is inside. It is similar to delegating an organisational unit in on-premises Active Directory.",
      "The time dial uses Privileged Identity Management, or PIM. Instead of holding a role all day, the agent is eligible for it and activates it when needed, with a reason. PIM needs Entra ID P2 or Entra ID Governance; administrative units need Entra ID P1 for each scoped admin.",
    ],
    deepDive: [
      {
        heading: "Picking built-in roles for a help desk",
        body: "Start from the tasks. Resetting passwords for ordinary users needs Helpdesk Administrator or Password Administrator. Password Administrator is narrower; Helpdesk Administrator can also invalidate refresh tokens and read more of the directory. Resetting or re-registering MFA methods needs Authentication Administrator. Assigning licences needs License Administrator. Managing group membership needs Groups Administrator, or simply making the agents owners of specific groups.\n\nThese roles are deliberately limited: a Helpdesk Administrator cannot reset the password of a Global Administrator or most other admins. That protects privileged accounts from a compromised help-desk account. Microsoft's least privileged roles by task page lists the smallest role for each job; read it before reaching for User Administrator.",
        bullets: ["Password resets: Password or Helpdesk Administrator", "MFA method resets: Authentication Administrator", "Licences: License Administrator", "Group changes: Groups Administrator or group ownership", "Privileged users: needs Privileged Authentication Administrator"],
      },
      {
        heading: "Scoping roles with administrative units",
        body: "Create an administrative unit under Roles and admins, Administrative units. Add users, groups or devices by hand, or use dynamic membership rules (which need P1 for the members). Then, inside the unit, open Roles and administrators, choose a role such as Helpdesk Administrator, and add the help-desk group or user.\n\nOnly some roles can be scoped to an administrative unit, mainly user, group, device, licence and authentication roles. Adding a group to a unit lets a Groups Administrator manage that group, but it does not put the group's members in the unit; add users separately. Restricted management administrative units go further and block even tenant-wide admins, except those scoped to the unit, from changing their members, which suits sensitive accounts such as executives.",
        visual: {
          type: "tree",
          title: "Administrative units at Contoso",
          root: "Contoso tenant",
          children: [
            { label: "AU London", children: ["Users: London staff", "Helpdesk Administrator: SG-Helpdesk-London"] },
            { label: "AU Manchester", children: ["Users: Manchester staff", "Helpdesk Administrator: SG-Helpdesk-Manchester"] },
            { label: "AU Executives (restricted)", children: ["Users: board members", "Only scoped admins can change them"] },
          ],
        },
      },
      {
        heading: "Eligible instead of permanent",
        body: "With PIM, a role assignment can be active or eligible. Active means the role works now. Eligible means the person may turn it on: they open My roles in PIM, choose Activate, give a reason and, if configured, pass MFA or wait for approval. The role then works for the set duration, such as four hours, and switches off by itself.\n\nEligible assignments can be scoped to an administrative unit, so you can combine all three dials. PIM also records every activation, which makes reviews easy. Keep the emergency access accounts permanent and active, and avoid making the help desk depend on approvals for routine work, or they will ask for permanent roles instead.",
      },
      {
        heading: "Reviewing who holds which role",
        body: "Roles drift. People change teams, contractors leave, someone grants a role for a one-off task. Review on a schedule. In the Entra admin center, Roles and admins lists each role with its number of assignments; open a role to see who holds it and at what scope. PIM shows eligible and active assignments separately. Access reviews for roles, a P2 feature, can ask each holder or their manager to confirm the need.\n\nWithout premium licences, a script that lists assignments, including those scoped to administrative units, compared with your role matrix, does the same job. Remove anything nobody can justify and record what you removed.",
        bullets: ["Review at least every quarter", "Include administrative unit scopes", "Compare reality with the role matrix", "Record every removal"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Three ways to give the help desk password resets",
        columns: [
          { title: "User Administrator, tenant", points: ["Resets most non-privileged users", "Also creates, deletes and edits users", "Applies to everyone in the tenant", "Too broad for routine resets"] },
          { title: "Helpdesk Administrator, tenant", points: ["Resets non-admin passwords", "Cannot edit most user properties", "Still every user in the tenant", "Fine for one small office"] },
          { title: "Helpdesk Administrator, AU, eligible", points: ["Resets only users in the AU", "Active only after activation", "Every activation logged", "Best fit for regional help desks"] },
        ],
      },
    ],
    examples: [
      {
        title: "Delegating London password resets",
        explanation: "Prerequisites: lab tenant with Entra ID P1 for the help-desk admins, a Privileged Role Administrator account, test users in London. Step 1: create the AU London. Step 2: add the London test users. Step 3: assign Helpdesk Administrator scoped to the AU to the help-desk account. Expected evidence: the assignment shows scope /administrativeUnits/ followed by the unit ID. Rollback: remove the role assignment, then delete the AU; users are not affected.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"AdministrativeUnit.ReadWrite.All\",\"RoleManagement.ReadWrite.Directory\"\n$au = New-MgDirectoryAdministrativeUnit -DisplayName \"AU London\"\n$u = Get-MgUser -UserId \"test.london1@contoso.onmicrosoft.com\"\nNew-MgDirectoryAdministrativeUnitMemberByRef -AdministrativeUnitId $au.Id `\n  -BodyParameter @{ \"@odata.id\" = \"https://graph.microsoft.com/v1.0/users/$($u.Id)\" }\n\n$role = Get-MgRoleManagementDirectoryRoleDefinition -Filter \"displayName eq 'Helpdesk Administrator'\"\n$hd = Get-MgUser -UserId \"adm-helpdesk1@contoso.onmicrosoft.com\"\nNew-MgRoleManagementDirectoryRoleAssignment -PrincipalId $hd.Id `\n  -RoleDefinitionId $role.Id -DirectoryScopeId \"/administrativeUnits/$($au.Id)\"",
        },
      },
      {
        title: "Testing the help-desk account",
        explanation: "Sign in as adm-helpdesk1 in a private browser window. Test 1: reset the password of test.london1. Expected: success, with a temporary password. Test 2: reset test.manchester1, who is outside the AU. Expected: the option is missing or the action fails with an authorisation error. Test 3: try to reset the password of a Global Administrator. Expected: denied. Record each result with a screenshot and the time. Then check the Entra audit logs: the successful reset appears with adm-helpdesk1 as the actor. If test 2 or 3 succeeds, the account holds a broader role somewhere; remove it.",
      },
    ],
    cheatSheet: [
      "Three dials: role (what), administrative unit (where), PIM eligibility (when).",
      "Password resets: Password Administrator or Helpdesk Administrator, not User Administrator.",
      "MFA method resets for users: Authentication Administrator.",
      "AU-scoped roles need Entra ID P1 for each scoped admin; PIM needs P2 or ID Governance.",
      "AU scope in Graph: DirectoryScopeId = /administrativeUnits/ followed by the unit ID.",
      "Adding a group to an AU does not add its members; add users separately.",
      "Test delegation with allowed and denied actions, and check the audit log.",
    ],
    quiz: [
      {
        q: "The London help desk should reset passwords only for London staff. What do you use?",
        options: ["A dynamic security group", "Helpdesk Administrator scoped to an administrative unit", "Global Reader", "A Conditional Access policy"],
        answer: 1,
        why: "Administrative units limit a role to the users inside them.",
      },
      {
        q: "Which role is the narrowest fit for resetting ordinary users' passwords?",
        options: ["User Administrator", "Global Administrator", "Privileged Role Administrator", "Password Administrator"],
        answer: 3,
        why: "Password Administrator can reset passwords for non-admins and does little else.",
      },
      {
        q: "What does an eligible role assignment mean?",
        options: ["The person can activate the role when needed, for a limited time", "The role is active permanently", "The role is waiting for a licence", "The role applies only to guests"],
        answer: 0,
        why: "Eligible roles are turned on through PIM for a set duration and switch off automatically.",
      },
      {
        q: "You added group SG-London to an AU, but the help desk still cannot reset London users' passwords. Why?",
        options: ["Groups cannot be in AUs", "The role needs approval", "Adding a group does not add its members; the users must be added to the AU", "Helpdesk Administrator cannot reset passwords"],
        answer: 2,
        why: "An AU's group member lets admins manage the group itself, not the users inside it.",
      },
      {
        q: "Why can a Helpdesk Administrator not reset a Global Administrator's password?",
        options: ["Global Administrators have no passwords", "To stop a compromised help-desk account taking over privileged accounts", "Because of a licence limit", "Because Global Administrators are guests"],
        answer: 1,
        why: "Reset rights are limited so lower roles cannot take over higher ones.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Match each help-desk task to the narrowest built-in role: reset a password; reset a lost phone's MFA registration; assign a Microsoft 365 licence; add a user to a project group.",
        hint: "Check Microsoft's least privileged roles by task page.",
        solution: "Reset password: Password Administrator (or Helpdesk Administrator).\nReset MFA registration: Authentication Administrator.\nAssign licence: License Administrator.\nAdd to project group: Groups Administrator, or make the agent an owner of that group.",
      },
      {
        level: "medium",
        task: "Design delegation for Fabrikam with offices in Leeds and Bristol, each with its own two-person help desk, plus a five-person board whose accounts must not be touched by the help desk.",
        hint: "One AU per office, a restricted management AU for the board, roles assigned to groups.",
        solution: "AU Leeds: Leeds users; SG-HD-Leeds holds Helpdesk Administrator (eligible) over it.\nAU Bristol: Bristol users; SG-HD-Bristol holds Helpdesk Administrator (eligible) over it.\nAU Board: restricted management; board users; only the identity lead's eligible role is scoped to it.\nRoles assigned to role-assignable groups for easy review.\nLicences: P1 for scoped admins; P2 or ID Governance for PIM.",
      },
      {
        level: "hard",
        task: "Tenant-free: this synthetic export lists role holders. Find the problems and propose fixes. helpdesk1 | Helpdesk Administrator | / | Active; helpdesk2 | User Administrator | /administrativeUnits/london | Eligible; helpdesk3 | Global Administrator | / | Active; leaver7 | Password Administrator | / | Active.",
        hint: "Check scope, role breadth, permanence and whether the person still works there.",
        solution: "helpdesk1: tenant-wide scope; rescope to the London AU and make it eligible.\nhelpdesk2: role broader than needed; switch to Helpdesk Administrator, keep AU scope.\nhelpdesk3: Global Administrator on a help-desk account; remove immediately, investigate why.\nleaver7: account belongs to a leaver; remove role, disable account, check audit logs.\nRecord each change and update the role matrix.",
      },
    ],
    faq: [
      { q: "Are administrative units the same as organisational units in AD DS?", a: "They play a similar role for delegation, but they are flat containers and do not apply policy. A user can be in several administrative units." },
      { q: "Do administrative units cost extra?", a: "Creating them is free, but each admin who holds a role scoped to an administrative unit needs an Entra ID P1 licence." },
      { q: "Can I use PIM without Entra ID P2?", a: "No. PIM needs Entra ID P2 or Entra ID Governance for the users who use it. Without it, assign narrow roles and review them by script." },
      { q: "Should roles go to users or groups?", a: "Groups are easier to review. Use role-assignable groups, which only privileged admins can change, for Entra role assignments." },
    ],
  },
};

export default extra;
