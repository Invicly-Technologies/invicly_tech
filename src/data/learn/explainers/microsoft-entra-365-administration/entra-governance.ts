import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "entra-governance/entra-pim-access-reviews": {
    summary:
      "Privileged Identity Management (PIM) turns standing admin rights into eligible ones: people activate a role only when they need it, for a limited time, with justification and sometimes approval. Access reviews ask named reviewers to confirm, on a schedule, that people still need their access, and entitlement management bundles groups, apps and sites into access packages that people request and that expire. Together they keep access small and provable, and they need Microsoft Entra ID P2 or Microsoft Entra ID Governance licences.",
    analogy:
      "PIM is a key cabinet that logs who took the master key and makes them bring it back by evening; access reviews are the yearly check of who still has a badge.",
    visuals: [
      {
        type: "sequence",
        title: "Activating an eligible role in PIM",
        actors: ["Admin", "PIM", "Approver", "Audit log"],
        messages: [
          { from: 0, to: 1, label: "Activate Exchange Administrator, 2 hours, ticket CHG-104" },
          { from: 1, to: 0, label: "Complete MFA" },
          { from: 1, to: 2, label: "Approval request with justification" },
          { from: 2, to: 1, label: "Approve" },
          { from: 1, to: 0, label: "Role active until 16:00 UTC" },
          { from: 1, to: 3, label: "Record request, approval and expiry" },
        ],
      },
      {
        type: "compare",
        title: "Three governance tools",
        columns: [
          { title: "PIM", points: ["Eligible instead of permanent roles", "Time-limited activation", "MFA, justification, approval", "Covers Entra roles, Azure roles and groups"] },
          { title: "Access reviews", points: ["Recurring check of access", "Reviewers: owners, managers or self", "Auto-apply removals", "Good for guests and admin roles"] },
          { title: "Entitlement management", points: ["Access packages of groups, apps, sites", "Request and approval policy", "Assignments expire", "Works for partner organisations"] },
        ],
      },
    ],
    keyPoints: [
      "Make admin roles eligible, not active, and keep only emergency access accounts permanently assigned.",
      "Require MFA and a justification on activation; require approval for the most powerful roles.",
      "Keep activation short, such as 1 to 4 hours, and set eligibility to expire and be renewed.",
      "Access reviews only work when reviewers know what they are approving and results are applied.",
      "Check licences first: PIM, access reviews and entitlement management need Entra ID P2 or ID Governance.",
    ],
    terms: [
      { term: "Eligible assignment", meaning: "A role a person may activate when needed, but does not hold until they do." },
      { term: "Active assignment", meaning: "A role the person holds right now, either permanently or for a set period." },
      { term: "Activation", meaning: "The act of turning an eligible role on for a limited time, with any required checks." },
      { term: "Access review", meaning: "A scheduled campaign where reviewers approve or deny each person's continued access." },
      { term: "Access package", meaning: "A bundle of resources people can request, with rules for approval and expiry." },
      { term: "Catalog", meaning: "A container of resources and access packages, often owned by one team." },
    ],
    pitfalls: [
      "Making every admin eligible but leaving no permanent, excluded emergency access account.",
      "Choosing reviewers who cannot judge the access, so they approve everything.",
      "Leaving 'If reviewers don't respond' set to no change, so ignored reviews remove nothing.",
    ],
    check: [
      { q: "What is the difference between eligible and active in PIM?", a: "Eligible means the person can activate the role when needed; active means they hold it now." },
      { q: "Which accounts should stay permanently active as Global Administrator?", a: "Only the emergency access (break-glass) accounts, kept few, monitored and excluded from risky policy changes." },
      { q: "Which licence do PIM and access reviews need?", a: "Microsoft Entra ID P2 or Microsoft Entra ID Governance for the users who benefit." },
    ],
  },

  "entra-governance/entra-hybrid-and-external-id": {
    summary:
      "Many companies still run on-premises Active Directory, so hybrid identity copies those users into Entra ID with Microsoft Entra Connect Sync or Microsoft Entra Cloud Sync and lets them sign in with the same password. People outside the company are handled differently: partners and contractors join your workforce tenant as B2B guests, while customers of your own apps belong in an External ID external tenant. Picking the right model up front avoids messy migrations later.",
    analogy:
      "Sync is a translator copying your staff list from the old office into the new one every half hour; B2B guests are visitors with day passes; External ID is a separate shop door for the public.",
    visuals: [
      {
        type: "compare",
        title: "Connect Sync and Cloud Sync",
        columns: [
          { title: "Entra Connect Sync", points: ["Full sync engine on a Windows server", "Rich custom rules and filtering", "Supports advanced writeback scenarios", "One active server, staging server for failover"] },
          { title: "Entra Cloud Sync", points: ["Light provisioning agent on-premises", "Configured from the cloud", "Several agents for high availability", "Good for disconnected forests and mergers"] },
        ],
      },
      {
        type: "tree",
        title: "Choosing an identity model",
        root: "Who needs access?",
        children: [
          { label: "Employees", children: ["Cloud-only users", "Synced from AD DS"] },
          { label: "Partners and contractors", children: ["B2B collaboration guests", "Cross-tenant access settings", "Access packages that expire"] },
          { label: "Customers of your app", children: ["External ID external tenant", "Self-service sign-up", "Social or email sign-in"] },
        ],
      },
    ],
    keyPoints: [
      "Hybrid sign-in options are password hash sync (PHS), pass-through authentication (PTA) and federation; PHS is simplest and also helps leaked-credential detection.",
      "Connect Sync is the full engine with more features; Cloud Sync is lighter and easier to make highly available. Check the current feature comparison before choosing.",
      "For synced users, AD DS is the source of truth: edit them on-premises, not in Entra.",
      "B2B guests live in your workforce tenant and sign in with their own organisation or email account.",
      "External ID external tenants are for customer-facing apps; Azure AD B2C is no longer sold to new customers.",
    ],
    terms: [
      { term: "Password hash sync (PHS)", meaning: "Sync copies a hash of the AD password hash to Entra so users sign in in the cloud with the same password." },
      { term: "Pass-through authentication (PTA)", meaning: "Entra passes the password to on-premises agents, which check it against AD DS." },
      { term: "Source anchor", meaning: "An immutable attribute, usually ms-DS-ConsistencyGuid, that links an AD object to its Entra object." },
      { term: "B2B collaboration", meaning: "Inviting outside users into your tenant as guests who use their own credentials." },
      { term: "Cross-tenant access settings", meaning: "Rules for which external organisations can collaborate with you and whose MFA you trust." },
      { term: "External tenant", meaning: "An External ID tenant that holds customer accounts for your own apps, separate from staff." },
    ],
    pitfalls: [
      "Editing a synced user's name in Entra and watching the next sync cycle overwrite it.",
      "Creating a cloud user and an AD user with the same UPN, causing a duplicate attribute conflict.",
      "Putting customer accounts in the workforce tenant as guests, mixing them with staff policies and licences.",
    ],
    check: [
      { q: "A synced user's job title is wrong. Where do you fix it?", a: "In on-premises AD DS, because it is the source of authority; the change flows to Entra on the next sync." },
      { q: "Which hybrid sign-in method keeps working if on-premises servers are down?", a: "Password hash sync, because the cloud can check the password itself." },
      { q: "A web shop needs customer sign-up with email or social accounts. Which model?", a: "Microsoft Entra External ID with an external tenant." },
    ],
  },

  "entra-governance/entra-risk-response": {
    summary:
      "Microsoft Entra ID Protection scores two kinds of risk: sign-in risk, the chance that one sign-in was not the real user, and user risk, the chance that the account itself is compromised. Risk-based Conditional Access policies can ask for MFA or a secure password change automatically, and admins handle the rest: revoke sessions, recover the account, then verify that the attacker is out. Full risk features need Microsoft Entra ID P2.",
    analogy:
      "Sign-in risk is a bank questioning one odd card payment; user risk is the bank deciding the card itself may be stolen and issuing a new one.",
    visuals: [
      {
        type: "flow",
        title: "Respond to a compromised account",
        steps: [
          { label: "Confirm", detail: "Read risk detections and sign-ins" },
          { label: "Contain", detail: "Revoke sessions, block sign-in if needed" },
          { label: "Recover", detail: "Reset password, re-register MFA, remove attacker changes" },
          { label: "Verify", detail: "New sign-ins clean, risk remediated" },
          { label: "Record", detail: "Timeline, actions, lessons" },
        ],
      },
      {
        type: "compare",
        title: "Sign-in risk and user risk",
        columns: [
          { title: "Sign-in risk", points: ["About one authentication", "Example: anonymous IP, atypical travel", "Real-time or offline detection", "Policy usually requires MFA"] },
          { title: "User risk", points: ["About the account over time", "Example: leaked credentials", "Rises from risky sign-ins too", "Policy requires a secure password change"] },
        ],
      },
    ],
    keyPoints: [
      "Configure risk-based policies in Conditional Access; the legacy risk policies inside ID Protection were set to retire on 1 October 2026.",
      "Users must be registered for MFA before risk policies can let them self-remediate.",
      "Revoking sessions invalidates refresh tokens, but issued access tokens may last until they expire unless the app supports continuous access evaluation.",
      "Recovery means removing what the attacker added: inbox rules, MFA methods, app consents and forwarding.",
      "Verify with fresh sign-in logs and a risk state of remediated or dismissed, not by hope.",
    ],
    terms: [
      { term: "Risk detection", meaning: "One suspicious signal, such as a sign-in from an anonymous IP address." },
      { term: "Risky user", meaning: "An account whose user risk level is low, medium or high and not yet remediated." },
      { term: "Confirm compromised", meaning: "Admin action that sets user risk to high so risk policies apply and models learn." },
      { term: "Dismiss user risk", meaning: "Admin action that clears risk when you are sure the activity was safe." },
      { term: "Revoke sessions", meaning: "Invalidates refresh tokens and session cookies so the user must sign in again." },
      { term: "Continuous access evaluation", meaning: "Lets supporting services reject tokens quickly after events such as revocation." },
    ],
    example: {
      lang: "powershell",
      code: "# Lab tenant: contain and inspect a risky user\nConnect-MgGraph -Scopes \"User.RevokeSessions.All\",\"IdentityRiskyUser.ReadWrite.All\",\"UserAuthenticationMethod.Read.All\"\n$u = Get-MgUser -UserId \"megan@contoso.example\"\nRevoke-MgUserSignInSession -UserId $u.Id\nGet-MgRiskyUser -Filter \"id eq '$($u.Id)'\" | Select-Object UserPrincipalName, RiskLevel, RiskState\nGet-MgUserAuthenticationMethod -UserId $u.Id | Select-Object Id, AdditionalProperties",
      caption: "Revoke, then check risk state and look for MFA methods the user did not add.",
    },
    pitfalls: [
      "Dismissing risk to stop alerts without checking for attacker changes such as inbox rules.",
      "Resetting the password but leaving an attacker's authenticator app registered.",
      "Turning on a high-risk block policy for everyone without excluding emergency access accounts.",
    ],
    check: [
      { q: "Which risk type comes from leaked credentials found online?", a: "User risk, because it concerns the account rather than one sign-in." },
      { q: "Why might a revoked user still read mail for a short time?", a: "Existing access tokens can stay valid until they expire unless the service supports continuous access evaluation." },
      { q: "Name two things to remove when recovering an account.", a: "Unknown MFA methods, suspicious inbox or forwarding rules, and unexpected app consents." },
    ],
  },
};

export default explainers;
