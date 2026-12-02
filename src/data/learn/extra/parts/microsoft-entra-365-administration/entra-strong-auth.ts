import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "entra-strong-auth/entra-auth-methods": {
    plain: [
      "Signing in is about proving you are really you. For years that meant a password, but passwords get guessed, reused on other sites and typed into fake login pages. Multifactor authentication (MFA) adds a second, different kind of proof, such as a tap on your phone, so a stolen password alone is not enough.",
      "Not all second factors are equal. A text message code can be read by someone who hijacks your phone number. An Authenticator code can be typed into a convincing fake page. A passkey is different: it is a secret stored on your phone, laptop or a small USB security key, and it only works with the real website. A fake site gets nothing.",
      "In Microsoft Entra ID, the admin decides which methods people may use in one place, the Authentication methods policy. You can turn a method on for everyone or only for a group, and turn weak methods off over time. Users then add their methods on their Security info page.",
      "People forget passwords and lose phones. Self-service password reset (SSPR) lets a user reset their own password after proving who they are with methods they registered earlier. When every method is lost, the help desk checks the person's identity and gives them a Temporary Access Pass, a short-lived code that lets them sign in once and set up new methods.",
    ],
    deepDive: [
      {
        heading: "Comparing the methods honestly",
        body: "Each method trades security against ease and cost. Passwords are free but weakest. SMS and voice calls work on any phone but are open to SIM swapping and interception, so treat them as a fallback. Microsoft Authenticator push notifications with number matching stop most accidental approvals, and its one-time codes work offline, but both can still be phished by a real-time proxy site that relays what you type.\n\nPhishing-resistant methods tie the proof to the genuine sign-in domain. Passkeys (FIDO2) on a security key or in Microsoft Authenticator, Windows Hello for Business and certificate-based authentication all fall in this group. They cost more to roll out: keys must be bought and posted, and Windows Hello needs managed Windows devices. A sensible target is phishing-resistant methods for admins first, then everyone, with Authenticator as the everyday baseline.",
        bullets: ["Weakest: password only", "Fallback only: SMS and voice", "Baseline: Authenticator push with number matching", "Strongest: passkeys, Windows Hello for Business, certificates", "Admins first, then all users"],
      },
      {
        heading: "Enrolling a passkey step by step",
        body: "Prerequisites: an Entra tenant (a free trial or developer tenant works), a test user, and either a FIDO2 security key or a phone with Microsoft Authenticator. Step 1: in the Microsoft Entra admin center go to Entra ID, Authentication methods, Policies, and enable Passkey (FIDO2) for a pilot group. Optionally restrict which key models are allowed. Step 2: sign in as the test user at the My Sign-ins Security info page and choose Add sign-in method, then Passkey. Step 3: follow the prompts to touch the key or confirm on the phone.\n\nEvidence: the passkey appears in the user's Security info list and in the user's Authentication methods blade, and the next sign-in offers Face, fingerprint, PIN or security key. Cleanup: delete the passkey from Security info and remove the test user from the pilot group. Synced passkeys stored by password managers have been arriving in Entra in stages, so check the current docs before relying on them.",
        visual: {
          type: "sequence",
          title: "What happens when a passkey signs in",
          actors: ["User", "Browser", "Entra ID", "Passkey"],
          messages: [
            { from: 0, to: 1, label: "Choose sign in with passkey" },
            { from: 2, to: 1, label: "Send a random challenge" },
            { from: 1, to: 3, label: "Ask to sign challenge for login.microsoftonline.com" },
            { from: 0, to: 3, label: "Unlock with PIN or fingerprint" },
            { from: 3, to: 1, label: "Return signature from private key" },
            { from: 1, to: 2, label: "Forward signature" },
            { from: 2, to: 1, label: "Check with stored public key; issue tokens" },
          ],
        },
      },
      {
        heading: "Authentication strengths",
        body: "A plain Conditional Access rule that says Require multifactor authentication accepts any second factor, including SMS. An authentication strength narrows that. Entra includes three built-in strengths: Multifactor authentication, Passwordless MFA, and Phishing-resistant MFA. You can also build a custom strength that lists the exact combinations you accept, for example only passkeys with specific key models.\n\nYou use a strength as a grant control in a Conditional Access policy, so it needs Microsoft Entra ID P1. A common design is a policy that requires Phishing-resistant MFA for all admin roles, and a second one that requires it for access to sensitive apps. If a user has no method that meets the strength, the sign-in fails, so check registration reports before you enforce.",
        bullets: ["Built-in: MFA, Passwordless MFA, Phishing-resistant MFA", "Custom strengths list allowed combinations", "Applied through Conditional Access grant controls", "Check who has a qualifying method before enforcing"],
      },
      {
        heading: "Self-service password reset",
        body: "SSPR is set up under Entra ID, Password reset. You choose who may use it (none, a selected group, or all), how many methods a user must pass (one or two), and which methods count, such as Authenticator, email, mobile phone or security questions. Users are asked to register when they next sign in. Admin accounts always get a stricter two-method policy that you cannot weaken.\n\nFor accounts synced from on-premises Active Directory, a cloud reset only helps if password writeback is enabled in Entra Connect or Cloud Sync, which needs P1. SSPR for cloud users is included in P1 and in some Microsoft 365 business plans. Test it with a pilot user: reset at the SSPR page, then confirm the reset appears in the audit logs under the Self-service Password Management category.",
      },
      {
        heading: "Planning account recovery",
        body: "Recovery is where attackers aim, because a help desk that resets MFA on request undoes all your strong methods. Write down the process before rollout. Require every user to register at least two methods so one loss is not an outage. Decide how the help desk verifies a caller: a manager confirmation, a video call against the HR photo, or Microsoft Entra Verified ID if you use it.\n\nOnce identity is confirmed, the agent issues a Temporary Access Pass with a short lifetime and one-time use, rather than resetting the password and reading it out. The user signs in, registers new methods, and the pass expires. Record each recovery in the ticket so it can be audited later.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Three common methods side by side",
        columns: [
          { title: "SMS code", points: ["Works on any phone", "Open to SIM swap", "Can be phished", "Keep as last-resort fallback"] },
          { title: "Authenticator push", points: ["Free app", "Number matching stops blind approvals", "Can be relayed by a proxy site", "Good everyday baseline"] },
          { title: "Passkey", points: ["Bound to the real domain", "Phishing-resistant", "Key or phone needed", "Target for admins and then everyone"] },
        ],
      },
    ],
    examples: [
      {
        title: "Recovering a user who lost their phone",
        explanation: "Sam at Contoso drops their phone in a lake. Step 1: Sam calls the help desk from a colleague's phone. Step 2: the agent verifies Sam with a video call against the HR photo and a manager confirmation. Step 3: the agent creates a one-time Temporary Access Pass valid for 60 minutes and reads it to Sam. Step 4: Sam signs in on a new phone, registers Authenticator and a passkey, and deletes the old phone's Authenticator entry. Evidence: the audit log shows the pass creation and the new method registrations. Cleanup: the pass expires on its own; the agent closes the ticket with the audit entry IDs.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"UserAuthenticationMethod.ReadWrite.All\"\n$body = @{ lifetimeInMinutes = 60; isUsableOnce = $true }\nNew-MgUserAuthenticationTemporaryAccessPassMethod -UserId \"sam@contoso.com\" -BodyParameter $body |\n  Select-Object TemporaryAccessPass, LifetimeInMinutes, IsUsableOnce",
        },
      },
      {
        title: "Checking who is ready for phishing-resistant MFA",
        explanation: "Before requiring the Phishing-resistant MFA strength for admins, you need to know who already has a qualifying method. Step 1: open Authentication methods, User registration details in the admin center, or query it with Microsoft Graph. Step 2: filter to admin accounts. Step 3: anyone without a passkey, Windows Hello for Business or certificate gets a key and a Temporary Access Pass to enrol. Step 4: only then switch the policy from report-only to on. Reading this report needs P1 or P2.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"AuditLog.Read.All\"\nGet-MgReportAuthenticationMethodUserRegistrationDetail -All |\n  Where-Object { $_.IsAdmin } |\n  Select-Object UserPrincipalName, IsMfaRegistered, MethodsRegistered",
        },
      },
    ],
    cheatSheet: [
      "Allowed methods live in Entra ID, Authentication methods, Policies",
      "Users add methods at the My Sign-ins Security info page",
      "Phishing-resistant: passkeys (FIDO2), Windows Hello for Business, certificate-based auth",
      "Built-in strengths: MFA, Passwordless MFA, Phishing-resistant MFA",
      "Authentication strengths are enforced through Conditional Access, which needs Entra ID P1",
      "Admins always need two methods to use SSPR; you cannot lower that",
      "Synced on-premises users need password writeback for cloud SSPR",
      "Recover a user with a short, one-time Temporary Access Pass, never a password read aloud",
    ],
    quiz: [
      {
        q: "Which method resists a real-time phishing proxy site?",
        options: ["SMS code", "Authenticator one-time code", "Passkey on a security key", "Voice call"],
        answer: 2,
        why: "A passkey signs a challenge only for the genuine domain, so a proxy site cannot reuse it.",
      },
      {
        q: "You want admins to use only phishing-resistant methods. What do you configure?",
        options: ["A Conditional Access policy requiring the Phishing-resistant MFA authentication strength", "Per-user MFA set to Enforced", "SSPR with two methods", "Security defaults"],
        answer: 0,
        why: "Authentication strengths limit which methods satisfy a policy; plain MFA accepts weaker factors.",
      },
      {
        q: "A synced user resets their password with SSPR but the old password still works on their domain PC. What is missing?",
        options: ["A passkey", "An authentication strength", "A Temporary Access Pass", "Password writeback"],
        answer: 3,
        why: "Without writeback, the new password is not written to on-premises Active Directory.",
      },
      {
        q: "What is the safest way for the help desk to restore access after identity checks?",
        options: ["Reset the password and read it out", "Issue a short, one-time Temporary Access Pass", "Disable MFA for the user for a day", "Add the user to the MFA exclusion group"],
        answer: 1,
        why: "The pass lets the user register new methods without weakening policy or exposing a lasting secret.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "In a trial or developer tenant, list which authentication methods are enabled in the Authentication methods policy and who each targets.",
        hint: "The policy has one configuration per method; each has a state and include targets.",
        solution: "Connect-MgGraph -Scopes \"Policy.Read.All\"\n$p = Get-MgPolicyAuthenticationMethodPolicy\n$p.AuthenticationMethodConfigurations |\n  Select-Object Id, State\n# Portal: Entra ID > Authentication methods > Policies",
      },
      {
        level: "medium",
        task: "Enable Passkey (FIDO2) for a group called Pilot-Passkeys, enrol a passkey for one test user, and prove it worked.",
        hint: "Enable the method for the group first, then sign in as the user and use Security info.",
        solution: "1. Entra ID > Authentication methods > Policies > Passkey (FIDO2)\n2. Enable, target group Pilot-Passkeys, save\n3. Sign in as the test user > Security info > Add sign-in method > Passkey\n4. Evidence: passkey listed under the user's Authentication methods\n5. Sign out, sign in again choosing passkey: no password asked\n6. Cleanup: remove the passkey and the user from the group",
      },
      {
        level: "hard",
        task: "Write a recovery runbook for a lost-device case that cannot be abused by a caller pretending to be the user.",
        hint: "Separate identity proof from credential issue, and keep audit evidence for each step.",
        solution: "1. Caller gives name and ticket; agent calls back on a number from HR records\n2. Second proof: manager confirms in Teams, or video check against HR photo\n3. Agent removes the lost device's Authenticator method\n4. Agent issues a one-time Temporary Access Pass, 60 minutes\n5. User registers two new methods, at least one passkey\n6. Agent records audit log entry IDs in the ticket\n7. Priority admins: two agents must approve step 4\n8. Monthly: review all pass issues against tickets",
      },
    ],
    faq: [
      { q: "Is SMS MFA still better than no MFA?", a: "Yes, much better. It stops most password spray and reuse attacks. It is just weaker than app or passkey methods, so treat it as a stepping stone or fallback." },
      { q: "Do passkeys replace passwords completely in Entra ID?", a: "They can for sign-in: a user with a passkey can sign in without typing a password. The account may still have a password, which you can keep long and unknown to the user." },
      { q: "Do I need a paid licence for MFA?", a: "Basic MFA through security defaults is free. Conditional Access, authentication strengths and the registration reports need Microsoft Entra ID P1 or P2, which you can try with a time-limited trial." },
      { q: "What is number matching in Authenticator?", a: "The sign-in screen shows a number and the user types it into the Authenticator prompt. It stops people from approving a prompt they did not start." },
    ],
  },

  "entra-strong-auth/entra-conditional-access": {
    plain: [
      "Conditional Access is a set of if-then rules for sign-ins. If this person, using this app, from this place or device, signs in, then require this. For example: if anyone signs in to any app, require MFA. Or: if someone signs in from a country you do not operate in, block it.",
      "Every policy has three parts. Assignments say who and what it covers, such as all users or a pilot group, and all apps or just Exchange Online. Conditions add details like device platform, location or risk. Controls say what happens: block, or grant access only if the user passes MFA or uses a compliant device.",
      "The danger is locking people out, including yourself. So you always exclude two emergency access accounts, sometimes called break-glass accounts. You also start every new policy in report-only mode. In that mode the policy only writes down what it would have done, and nobody is blocked.",
      "After a week or two of report-only results look right, you turn the policy on for a small pilot group, then for everyone. If something goes wrong, you switch the policy back to off or report-only. That single switch is your rollback, so know where it is before you need it.",
    ],
    deepDive: [
      {
        heading: "Signals, conditions and controls",
        body: "At each sign-in Entra collects signals: the user and their groups and roles, the target resource (an app or a user action like registering security info), the IP address and its named location, the device platform, whether the device is compliant or hybrid joined, the client app type, and, with P2, user and sign-in risk.\n\nA policy applies when its assignments and all its conditions match. Then its controls run. Grant controls are block access, or grant with requirements such as MFA, an authentication strength, a compliant device, a hybrid joined device or an approved client app. With several requirements you choose require all or require one. Session controls shape the session after sign-in, such as sign-in frequency or persistent browser session.",
        bullets: ["Signals: user, app, location, device, client app, risk", "Conditions narrow the policy; all must match", "Grant: block, or require one or all controls", "Session: sign-in frequency, persistent browser, app restrictions"],
      },
      {
        heading: "Assigning users and apps without gaps",
        body: "Assign broadly and exclude narrowly. A baseline policy should include All users and All resources, then exclude only what must be excluded: the emergency accounts, and perhaps a directory sync account if you use one. Targeting a small group for a baseline control leaves everyone else unprotected and new staff fall outside it.\n\nUse groups for pilots, rings and exceptions, and give each exception group an owner and an expiry. Name policies so their purpose is obvious, for example CA01 Require MFA for all users, CA02 Block legacy authentication, CA03 Require phishing-resistant MFA for admins. Keep one goal per policy; mixed policies are hard to reason about and hard to roll back. Guests and external users can be targeted separately when their controls differ.",
      },
      {
        heading: "Emergency access accounts",
        body: "Create at least two cloud-only accounts on the tenant's onmicrosoft.com domain, with the Global Administrator role assigned permanently. Exclude them from every Conditional Access policy. They should not belong to a person, should not be synced from on-premises, and should not depend on one phone or one person's Authenticator.\n\nMicrosoft now requires MFA for admin portals such as the Azure portal and the Entra admin center, so emergency accounts also need a strong method. The recommended choice is passkeys on FIDO2 security keys stored in separate safes. Alert on every sign-in by these accounts through a log alert, and test them on a schedule, for example every quarter, so you know they work before a real outage.",
        bullets: ["At least two, cloud-only, onmicrosoft.com domain", "Excluded from all Conditional Access policies", "Protected with passkeys on separate security keys", "Every sign-in raises an alert", "Tested on a regular schedule"],
      },
      {
        heading: "Report-only, pilot, enforce",
        body: "Create the policy with state Report-only. Each sign-in that matches now records Report-only: Success, Report-only: Failure, Report-only: User action required or Report-only: Not applied in the sign-in log's Conditional Access tab. The Conditional Access insights and reporting workbook totals these across users, which needs Log Analytics; without it, filter the sign-in logs directly.\n\nLook for users who would fail and why. Fix those first, for example by getting them registered for MFA. Then set the policy to On for a pilot group of IT staff and willing volunteers, then a wider ring, then all users. One caveat: report-only policies that require a compliant device can still prompt some macOS, iOS and Android users to pick a device certificate, so pilot those with a group.",
        visual: {
          type: "flow",
          title: "Rings from report-only to everyone",
          steps: [
            { label: "Report-only, all users", detail: "One to two weeks of evidence" },
            { label: "On, IT pilot", detail: "Ten to twenty people who can report issues" },
            { label: "On, ring 1", detail: "One department" },
            { label: "On, all users", detail: "Exclusions limited to break-glass" },
          ],
        },
      },
      {
        heading: "Enforcing and rolling back",
        body: "Before switching a policy on, write the rollback: the policy name and ID, who may change it, and the exact step (set state to Off or Report-only). Pick a quiet time and tell the service desk. After enforcing, watch sign-in failures for the policy's targets for the first hours.\n\nIf users are blocked unexpectedly, roll back first and investigate second. Changes to a policy apply to new sign-ins quickly, but users with existing sessions may need to sign in again. Every policy change is written to the audit logs under the Conditional Access category with old and new values, which is your evidence of what changed and when. Export policies to JSON before big changes so you can restore them exactly.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "A starter policy set",
        root: "Conditional Access baseline",
        children: [
          { label: "CA01 MFA for all users", children: ["All users, all resources", "Exclude break-glass"] },
          { label: "CA02 Block legacy authentication", children: ["Client apps: other clients", "Grant: block"] },
          { label: "CA03 Admins need phishing-resistant MFA", children: ["Directory roles", "Authentication strength"] },
          { label: "CA04 Compliant device for sensitive apps", children: ["Pilot group first", "Needs Intune"] },
        ],
      },
    ],
    examples: [
      {
        title: "Blocking legacy authentication at Fabrikam",
        explanation: "Legacy protocols like POP and IMAP with basic auth cannot do MFA, so attackers use them for password spraying. Step 1: create CA02 with Users All, exclude break-glass, Target resources All, Conditions Client apps Exchange ActiveSync clients and Other clients, Grant Block, state Report-only. Step 2: after a week, filter sign-in logs for Report-only: Failure on CA02; you find a scanner that sends email with SMTP basic auth. Step 3: move the scanner to a supported method, then set CA02 to On. Evidence: no new legacy successes in the logs. Rollback: set CA02 back to Report-only.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"Policy.ReadWrite.ConditionalAccess\"\n$id = (Get-MgIdentityConditionalAccessPolicy -Filter \"displayName eq 'CA02 Block legacy authentication'\").Id\n# enforce\nUpdate-MgIdentityConditionalAccessPolicy -ConditionalAccessPolicyId $id -State \"enabled\"\n# roll back\nUpdate-MgIdentityConditionalAccessPolicy -ConditionalAccessPolicyId $id -State \"enabledForReportingButNotEnforced\"",
        },
      },
      {
        title: "Backing up policies before a change",
        explanation: "Before editing several policies, export each to a JSON file named by its ID. If a change goes wrong, you can compare old and new versions and restore the old settings. Keep the export in a secured location, because policy files reveal your exclusions and named locations.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"Policy.Read.All\"\n$dir = \"./ca-backup-$(Get-Date -Format yyyyMMdd)\"\nNew-Item -ItemType Directory -Path $dir | Out-Null\nGet-MgIdentityConditionalAccessPolicy -All | ForEach-Object {\n  $_ | ConvertTo-Json -Depth 10 | Set-Content \"$dir/$($_.Id).json\"\n}",
        },
      },
    ],
    cheatSheet: [
      "Conditional Access needs Entra ID P1; security defaults must be turned off to use it",
      "Policy states: On, Off, Report-only (enabledForReportingButNotEnforced in Graph)",
      "Every matching policy applies; any block wins",
      "Include broadly, exclude narrowly, and give every exclusion group an owner",
      "Exclude two cloud-only break-glass accounts protected by passkeys on security keys",
      "Report-only results show in the sign-in log's Conditional Access tab",
      "Rollback = set the policy to Off or Report-only; changes are in the audit log",
    ],
    quiz: [
      {
        q: "Which policy state lets you see the effect of a policy without blocking anyone?",
        options: ["Off", "On", "Report-only", "Pilot"],
        answer: 2,
        why: "Report-only evaluates and logs the result but enforces nothing.",
      },
      {
        q: "One matching policy grants with MFA; another blocks access. What happens?",
        options: ["The user is blocked", "The user is asked for MFA and let in", "The newest policy wins", "The policy with fewer users wins"],
        answer: 0,
        why: "All matching policies apply together and a block control always wins.",
      },
      {
        q: "What is the best way to roll out a baseline MFA policy to a new tenant?",
        options: ["Include only the pilot group forever", "Turn it on for all users immediately", "Include all users in report-only, then enforce in rings", "Use per-user MFA instead"],
        answer: 2,
        why: "Report-only shows impact; rings limit the damage of surprises.",
      },
      {
        q: "Which accounts should be excluded from every Conditional Access policy?",
        options: ["All admins", "Two emergency access accounts", "All guests", "Service desk staff"],
        answer: 1,
        why: "Only break-glass accounts need blanket exclusion; everyone else stays protected.",
      },
      {
        q: "How do you find who changed a Conditional Access policy last week?",
        options: ["Sign-in logs", "The What If tool", "Message center", "Audit logs, Conditional Access category"],
        answer: 3,
        why: "Policy changes are audit events that record actor, time and old and new values.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List every Conditional Access policy in a lab tenant with its state, and find any that are still Off.",
        hint: "Use Get-MgIdentityConditionalAccessPolicy and select DisplayName and State.",
        solution: "Connect-MgGraph -Scopes \"Policy.Read.All\"\nGet-MgIdentityConditionalAccessPolicy -All |\n  Select-Object DisplayName, State |\n  Sort-Object State",
      },
      {
        level: "medium",
        task: "Design CA01 Require MFA for all users on paper: assignments, exclusions, conditions, controls, state, pilot plan and rollback.",
        hint: "Include broadly, exclude break-glass, start in report-only.",
        solution: "Users: All users; exclude BreakGlass1, BreakGlass2\nTarget resources: All resources\nConditions: none\nGrant: Require multifactor authentication\nState: Report-only for 14 days\nReview: Report-only: Failure and User action required in sign-in logs\nPilot: On for CA-Pilot-IT group (copy of policy), then all users\nRollback: set state to Report-only; owner IT security lead",
      },
      {
        level: "hard",
        task: "In a trial tenant with P1, create CA01 in report-only for a pilot group, sign in as a pilot user, find the report-only result, then enforce and roll back. Record evidence for each step.",
        hint: "Use the Graph example from the explainer; check the Conditional Access tab on the pilot user's sign-in.",
        solution: "1. Create two break-glass accounts; note their IDs\n2. New-MgIdentityConditionalAccessPolicy with state enabledForReportingButNotEnforced\n3. Sign in as pilot user; open sign-in log > Conditional Access tab\n4. Evidence: CA01 shows Report-only: User action required or Success\n5. Update state to enabled; sign in again; MFA prompt appears\n6. Update state back to enabledForReportingButNotEnforced\n7. Audit log: two Update conditional access policy entries\n8. Cleanup: delete the policy and test users",
      },
    ],
    faq: [
      { q: "What is the difference between security defaults and Conditional Access?", a: "Security defaults are a free on or off switch with fixed rules such as MFA registration for everyone. Conditional Access needs P1 and lets you write your own targeted policies. You cannot use both at once." },
      { q: "How long should a policy stay in report-only?", a: "Long enough to cover a normal business cycle, often one to two weeks, so you see monthly or weekly tasks too. Move on once the results are understood." },
      { q: "Can I test Conditional Access without a paid licence?", a: "Entra ID P2 and Microsoft 365 E5 trials include it for a limited time. Without one, design policies on paper and practise reading synthetic sign-in log entries." },
      { q: "Will a policy change kick users out immediately?", a: "Not always. Policies apply at token issue, so existing sessions may continue until the next sign-in or token refresh. Revoke sessions if you need an immediate effect." },
    ],
  },

  "entra-strong-auth/entra-signin-troubleshooting": {
    plain: [
      "When a user says they cannot get into Outlook or Teams, guessing wastes time. Microsoft Entra keeps a sign-in log: a record of every attempt to sign in, whether it worked, and why not. Most of the time the answer is in there.",
      "Each log entry has tabs. Basic info shows the time, app, IP address, status and an error code. Authentication details show which method was tried, such as a password then an Authenticator push, and whether each step worked. Device info shows the computer or phone and whether it was compliant. The Conditional Access tab shows which policies applied and their result.",
      "Error codes are the fastest clue. 50126 means the wrong password. 53003 means a Conditional Access policy blocked the sign-in. 53000 means the policy wanted a compliant device and this device was not. 500121 means the user started MFA but did not finish it.",
      "Once you think you know the cause, check it with the What If tool. You type in the user, app, platform and location, and it tells you which policies would apply. That way you test a fix before asking the user to try again.",
    ],
    deepDive: [
      {
        heading: "Opening and filtering the sign-in logs",
        body: "In the Microsoft Entra admin center go to Entra ID, Monitoring and health, Sign-in logs. You need a role such as Reports Reader, Security Reader or Global Reader. The default view is User sign-ins (interactive). Switch tabs to see non-interactive sign-ins (background token refreshes by apps), service principal sign-ins and managed identity sign-ins.\n\nFilter by the user, a time range around the report, and Status Failure or Interrupted. If the user saw an error page, ask for the Correlation ID or Request ID shown on it and filter on that. Retention is 7 days on the free tier and 30 days with P1 or P2, so export to Log Analytics or a storage account if you need more. Logs usually appear within a few minutes but can lag.",
        bullets: ["Roles: Reports Reader, Security Reader, Global Reader", "Filter: user, time, status, correlation ID", "Check non-interactive tab for app refresh failures", "Free: 7 days; P1 or P2: 30 days"],
      },
      {
        heading: "Reading the Conditional Access tab",
        body: "This tab lists every enabled and report-only policy evaluated for the sign-in. Each has a result. Success means the policy applied and its controls were satisfied. Failure means the policy applied and its controls were not met, which is how you find the blocking policy. Not applied means the assignments or conditions did not match. Report-only results appear with the Report-only prefix and never block.\n\nClick a policy to see which assignments and conditions matched and which controls were required versus satisfied. The top-level Conditional Access field on the entry summarises: success, failure or notApplied. A failure caused by a block control shows error 53003; a failure because the device was not compliant shows 53000.",
      },
      {
        heading: "Spotting a failed MFA challenge",
        body: "MFA problems usually show as a chain of entries. The first row often has status Interrupted with code 50074 or 50076: Entra asked for strong authentication. That is normal. The next row tells the real story. Success means the user completed MFA. Failure with 500121 means the challenge was not completed: the prompt timed out, the user denied it, or the number match was wrong.\n\nOpen Authentication details on that row. It lists each step, the method (for example Mobile app notification), and a result detail such as MFA denied; user declined the authentication, or MFA did not complete. A string of denied prompts the user did not start is a sign of MFA fatigue attacks with a stolen password: reset the password and revoke sessions.",
        visual: {
          type: "sequence",
          title: "A typical failed MFA sign-in in the log",
          actors: ["User", "Entra ID", "Authenticator"],
          messages: [
            { from: 0, to: 1, label: "Password correct (step 1 succeeded)" },
            { from: 1, to: 0, label: "Interrupt 50074: strong auth required" },
            { from: 1, to: 2, label: "Send push with number match" },
            { from: 2, to: 1, label: "No response or user declined" },
            { from: 1, to: 0, label: "Failure 500121: MFA not completed" },
          ],
        },
      },
      {
        heading: "Spotting a device compliance failure",
        body: "When a policy requires a compliant device, Entra checks the device's compliance state, which Microsoft Intune reports. On the failed entry, Device info shows the device ID, operating system, join type, and whether it is Compliant and Managed. If Compliant is No, or the device ID is empty, the policy fails with 53000.\n\nAn empty device ID often means the browser did not pass device identity: for example a private window, a browser without the right extension or account sign-in, or an unregistered device. If the device is known but not compliant, open it in Intune and check which compliance setting failed, such as an old OS version or BitLocker off. Fix the device and wait for it to check in again before the user retries.",
        bullets: ["Device info: Compliant and Managed flags", "Empty device ID: browser or registration problem", "Known but non-compliant: check Intune compliance details", "Retry after the device checks in"],
      },
      {
        heading: "Testing with the What If tool",
        body: "Go to Entra ID, Conditional Access, Policies, What If. Choose the user, the target app, and any conditions you want to simulate: IP address, country, device platform, client app, device state and risk levels. Run it. The tool returns Policies that will apply, with their controls, and Policies that will not apply, with the reason, such as user excluded or app not included.\n\nWhat If does not need a real sign-in and does not change anything, so it is safe in production. It is good for answering two questions: which policy is blocking this user, and will my proposed exclusion or change have the effect I want. It evaluates only Conditional Access, not passwords, MFA registration or Intune, so combine it with the logs.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Troubleshooting order for a blocked sign-in",
        steps: [
          { label: "Gather facts", detail: "User, time, app, device, correlation ID" },
          { label: "Find the entry", detail: "Filter sign-in logs, include non-interactive" },
          { label: "Read the error code", detail: "Credentials, MFA, policy or device" },
          { label: "Open the matching tab", detail: "Authentication, Device or Conditional Access" },
          { label: "Test the fix", detail: "What If, then a real retry" },
          { label: "Record evidence", detail: "Entry IDs and the change made" },
        ],
      },
    ],
    examples: [
      {
        title: "Synthetic case: blocked from abroad",
        explanation: "Priya at Contoso cannot reach SharePoint while at a conference. The synthetic log entry below shows error 53003 and a failure on CA05 Block outside allowed countries. Step 1: the Conditional Access tab confirms CA05 matched on location. Step 2: What If with Priya, SharePoint Online and country Portugal shows CA05 will apply. Step 3: with manager approval, add Priya to the CA05-Travel-Exception group, which has a seven-day expiry. Step 4: What If now lists CA05 under will not apply, reason user excluded. Evidence: next sign-in succeeds. Cleanup: remove Priya from the group on return.",
        code: {
          lang: "json",
          code: "{\n  \"userPrincipalName\": \"priya@contoso.com\",\n  \"appDisplayName\": \"Office 365 SharePoint Online\",\n  \"ipAddress\": \"192.0.2.44\",\n  \"location\": { \"countryOrRegion\": \"PT\" },\n  \"status\": { \"errorCode\": 53003, \"failureReason\": \"Access has been blocked by Conditional Access policies.\" },\n  \"conditionalAccessStatus\": \"failure\",\n  \"appliedConditionalAccessPolicies\": [\n    { \"displayName\": \"CA05 Block outside allowed countries\", \"result\": \"failure\" },\n    { \"displayName\": \"CA01 Require MFA for all users\", \"result\": \"success\" }\n  ]\n}",
        },
      },
      {
        title: "Synthetic case: non-compliant laptop",
        explanation: "Leo gets You can't get there from here on Outlook web. The entry shows error 53000; Device info lists LAPTOP-LEO07, Windows, Microsoft Entra joined, Managed Yes, Compliant No. Step 1: in Intune, the device's compliance shows BitLocker required: Not compliant. Step 2: Leo turns on BitLocker. Step 3: trigger a sync from Company Portal or Intune and wait for the state to change to Compliant. Evidence: a new sign-in shows CA04 result Success. No policy change was needed, so nothing to roll back.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"AuditLog.Read.All\"\nGet-MgAuditLogSignIn -Filter \"userPrincipalName eq 'leo@contoso.com' and status/errorCode eq 53000\" -Top 5 |\n  Select-Object CreatedDateTime,\n    @{n=\"Device\";e={$_.DeviceDetail.DisplayName}},\n    @{n=\"Compliant\";e={$_.DeviceDetail.IsCompliant}},\n    @{n=\"Managed\";e={$_.DeviceDetail.IsManaged}}",
        },
      },
    ],
    cheatSheet: [
      "Sign-in logs: Entra ID, Monitoring and health, Sign-in logs",
      "50126 bad password; 50053 locked; 50057 disabled",
      "50074 or 50076 = MFA interrupt; 500121 = MFA not completed",
      "53003 = blocked by Conditional Access; 53000 = device not compliant",
      "Policy result Failure on the Conditional Access tab = the policy that stopped the user",
      "Check non-interactive sign-ins for apps that fail in the background",
      "What If simulates Conditional Access only, and changes nothing",
    ],
    quiz: [
      {
        q: "A user's sign-in fails with 53003. What does it tell you?",
        options: ["The password was wrong", "A Conditional Access policy blocked the sign-in", "The account is disabled", "The user ignored the MFA prompt"],
        answer: 1,
        why: "53003 is the Conditional Access block code; the Conditional Access tab names the policy.",
      },
      {
        q: "An entry shows Interrupted with code 50074, followed by a success a minute later. What happened?",
        options: ["An attack was stopped", "The device was not compliant", "The user was asked for MFA and then completed it", "The policy is in report-only mode"],
        answer: 2,
        why: "50074 is a normal MFA interrupt; the next successful entry shows it was satisfied.",
      },
      {
        q: "The Conditional Access tab shows a policy with result Not applied. Why?",
        options: ["Its assignments or conditions did not match this sign-in", "It blocked the user", "It is turned off", "The user passed MFA"],
        answer: 0,
        why: "Not applied means the policy was evaluated but did not match; disabled policies are not listed at all.",
      },
      {
        q: "Which tool shows which policies would apply to a user signing in from a given country, without a real sign-in?",
        options: ["Message center", "Intune troubleshooting", "Audit logs", "What If"],
        answer: 3,
        why: "What If simulates Conditional Access evaluation from the details you enter.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For a test user in a lab tenant, find their last five failed sign-ins and the error codes.",
        hint: "Filter Status Failure in the portal, or use Get-MgAuditLogSignIn with a status filter.",
        solution: "Connect-MgGraph -Scopes \"AuditLog.Read.All\"\nGet-MgAuditLogSignIn -Filter \"userPrincipalName eq 'test1@contoso.onmicrosoft.com' and status/errorCode ne 0\" -Top 5 |\n  Select-Object CreatedDateTime, AppDisplayName,\n    @{n=\"Code\";e={$_.Status.ErrorCode}}",
      },
      {
        level: "medium",
        task: "Given three synthetic entries for one user (50074 Interrupted, 500121 Failure with result detail MFA denied, then 50126 Failure from another IP), explain what happened and what you would do.",
        hint: "Read them in time order and think about who started each attempt.",
        solution: "1. 50074: MFA was requested after a correct password\n2. 500121 MFA denied: the user declined a prompt\n3. 50126 from a new IP: someone is trying passwords\nLikely: password known to an attacker, user declined prompt\nActions: reset password, revoke sessions, check other sign-ins\nMove the user to a phishing-resistant method; record entry IDs",
      },
      {
        level: "hard",
        task: "A user is blocked from Teams on a phone only. Write the full diagnosis using logs, What If and Intune, and the evidence you expect at each step.",
        hint: "Compare the phone's entry with a working laptop entry; look at device platform and client app.",
        solution: "1. Find the phone sign-in: app Microsoft Teams, platform iOS\n2. Error 53000 or 53003? Note the failing policy\n3. If 53000: Device info shows Compliant No or empty device ID\n4. Intune: is the phone enrolled? which compliance rule fails?\n5. If 53003: open the policy; is iOS blocked by a platform condition?\n6. What If: user, Teams, platform iOS; confirm the matching policy\n7. Fix device or adjust policy via an approved exception group\n8. Evidence: new entry shows policy result Success",
      },
    ],
    faq: [
      { q: "Why can I not see sign-ins older than a week?", a: "On the free tier logs are kept for 7 days; P1 or P2 keeps 30 days. For longer history, send logs to Log Analytics, a storage account or a SIEM through diagnostic settings." },
      { q: "What is the difference between interactive and non-interactive sign-ins?", a: "Interactive sign-ins are ones the user typed or tapped through. Non-interactive ones are apps quietly refreshing tokens on the user's behalf. Background failures often show up only in the second list." },
      { q: "Where do I find the correlation ID?", a: "On the error page the user sees, often under More details or Troubleshooting details. Ask for a screenshot; the ID lets you find the exact log entry." },
      { q: "Can I read sign-in logs with PowerShell?", a: "Yes, with Get-MgAuditLogSignIn from the Microsoft Graph PowerShell SDK and the AuditLog.Read.All permission. Reading them through the API needs an Entra ID P1 or P2 licence in the tenant." },
    ],
  },
};

export default extra;
