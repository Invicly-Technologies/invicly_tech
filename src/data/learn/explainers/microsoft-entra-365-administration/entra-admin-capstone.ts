import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "entra-admin-capstone/entra-capstone-design": {
    summary:
      "The capstone starts on paper: you design identity and Microsoft 365 access for a fictional 40-person company, Contoso Studio. You turn job roles into personas, personas into groups, and groups into roles, licences, apps, devices and policies, and you plan how to get back in if every admin is locked out. The output is a role-and-access matrix, a tenant and service map and written licence assumptions that the pilot and incident milestones will test.",
    analogy:
      "It is the architect's drawing before the builders arrive: every door, key and fire exit is on paper first, because moving a wall later costs far more.",
    visuals: [
      {
        type: "flow",
        title: "From people to policies",
        steps: [
          { label: "Personas", detail: "Staff, finance, help desk, IT admin, contractor guest" },
          { label: "Groups", detail: "One security group per persona, dynamic where data is clean" },
          { label: "Licences and apps", detail: "Group-based licensing and app assignment" },
          { label: "Roles", detail: "Narrow admin roles, eligible through PIM where licensed" },
          { label: "Devices and policies", detail: "Intune compliance and Conditional Access" },
          { label: "Recovery", detail: "Two emergency access accounts, tested" },
        ],
      },
    ],
    keyPoints: [
      "Design from personas, not from individuals: access follows the group, people move between groups.",
      "Every row of the matrix needs a reason, an owner and a review date.",
      "Write licence assumptions down; Conditional Access needs Entra ID P1, PIM needs P2 or Entra ID Governance.",
      "Plan two cloud-only emergency access accounts with phishing-resistant sign-in, excluded from Conditional Access and monitored.",
      "Plan a tenant-free version: the same matrix and service map with mock Graph data and synthetic logs.",
    ],
    terms: [
      { term: "Persona", meaning: "A typical role, such as finance staff, used to design access for many people." },
      { term: "Role-and-access matrix", meaning: "A table of personas against groups, roles, licences, apps and devices." },
      { term: "Tenant and service map", meaning: "A diagram of the tenant, domains and which admin centre owns which setting." },
      { term: "Emergency access account", meaning: "A break-glass Global Administrator kept for lockouts only." },
      { term: "Joiner, mover, leaver (JML)", meaning: "The three lifecycle events every access design must handle." },
    ],
    pitfalls: [
      "Designing around named people, so the matrix breaks the first time someone changes job.",
      "Assuming features from a plan you have not checked, for example PIM on Business Premium.",
      "Forgetting the guest and the help desk, the two personas most likely to get too much access.",
    ],
    check: [
      { q: "Why do emergency access accounts use the onmicrosoft.com domain and cloud-only sign-in?", a: "So they still work if federation, on-premises sync or the custom domain fails." },
      { q: "Which plan feature does the design need for Conditional Access?", a: "Microsoft Entra ID P1, included for example in Microsoft 365 Business Premium, E3 and E5." },
      { q: "What makes a matrix row reviewable?", a: "It names the persona, the access, the reason, the owner who approves it and when it is next reviewed." },
    ],
  },

  "entra-admin-capstone/entra-capstone-pilot": {
    summary:
      "The pilot turns the design into a small, real setup: three test employees and one guest get accounts, groups, licences, a Team and a SharePoint site, and sign in for the first time. You then read the pilot sign-ins, run one tightly scoped automation and save evidence for every step, so you can show the onboarding works before anyone real depends on it.",
    analogy:
      "It is a dress rehearsal: the cast, the props and the lights are real, but the audience is three friends, so mistakes are cheap.",
    visuals: [
      {
        type: "sequence",
        title: "A test employee's first day",
        actors: ["Admin", "Entra ID", "Microsoft 365", "Test user"],
        messages: [
          { from: 0, to: 1, label: "Create ada.test and add to Staff-Design group" },
          { from: 1, to: 2, label: "Group-based licence assigned; mailbox and OneDrive provisioned" },
          { from: 0, to: 2, label: "Add Staff-Design to the Design Team and site" },
          { from: 3, to: 1, label: "First sign-in with Temporary Access Pass" },
          { from: 1, to: 3, label: "Register passkey or Authenticator, then MFA" },
          { from: 3, to: 2, label: "Opens Teams, mail and the Design site" },
          { from: 0, to: 1, label: "Review sign-in log and save evidence" },
        ],
      },
    ],
    keyPoints: [
      "Use obviously fake test users (ada.test, ben.test) in a lab or trial tenant, never real staff accounts.",
      "Assign licences and resources through groups so the pilot proves the design, not one-off clicks.",
      "Evidence is a screenshot or export with a time, an object ID and the expected result.",
      "The one automation must be scoped: a single group, read-only or reversible, with -WhatIf output saved.",
      "Tenant-free version: provision mock users in JSON and analyse synthetic sign-in records instead.",
    ],
    terms: [
      { term: "Pilot group", meaning: "A small set of test accounts that new policies and processes target first." },
      { term: "Temporary Access Pass", meaning: "A time-limited passcode for first sign-in and method registration." },
      { term: "Group-based licensing", meaning: "Licences assigned to a group and inherited by members." },
      { term: "Evidence log", meaning: "A record of each step with time, object, action and result." },
      { term: "B2B guest", meaning: "An external user invited into the tenant with their own identity." },
    ],
    pitfalls: [
      "Testing only with an admin account, which bypasses the policies normal users will meet.",
      "Forgetting that licence provisioning can take time, then debugging a mailbox that is simply not ready.",
      "Adding the guest to an Everyone-style group, so they see more than the one shared site.",
    ],
    check: [
      { q: "Why give the pilot users licences through a group?", a: "Because that is how real joiners will get them, so the pilot tests the actual design." },
      { q: "What should a sign-in evidence record show?", a: "The user, time, app, result, MFA detail and which Conditional Access policies applied." },
      { q: "What makes an automation scoped?", a: "It targets one named group or user list, uses least scopes, runs a dry run first and is reversible." },
    ],
  },

  "entra-admin-capstone/entra-capstone-incident": {
    summary:
      "The last milestone is a realistic bad day: a test user is denied sign-in, and later another test user leaves. You read the sign-in log to find the cause, fix it with the smallest change and the lowest role that can make it, then offboard the leaver across Entra ID, Exchange Online, Teams, SharePoint and OneDrive and Intune, verify each service and write a handover note.",
    analogy:
      "Like a mechanic, you read the warning code before touching anything, fix the one part that failed, and hand the owner a written note of what was done.",
    visuals: [
      {
        type: "flow",
        title: "From denied sign-in to verified fix",
        steps: [
          { label: "Collect", detail: "User, time, app, correlation ID" },
          { label: "Read the log", detail: "Error code, CA result, device state" },
          { label: "Find the cause", detail: "Policy, MFA failure or compliance" },
          { label: "Smallest fix", detail: "Lowest role, narrowest change" },
          { label: "Verify", detail: "User signs in; log shows success" },
          { label: "Record", detail: "Ticket notes and rollback" },
        ],
      },
      {
        type: "tree",
        title: "Offboarding touches every service",
        root: "Leaver ben.test",
        children: [
          { label: "Entra ID", children: ["Block sign-in", "Revoke sessions", "Remove groups and roles"] },
          { label: "Exchange Online", children: ["Convert to shared mailbox", "Grant manager access", "Set auto-reply"] },
          { label: "Teams", children: ["Transfer team ownership", "Check owned chats and meetings"] },
          { label: "SharePoint and OneDrive", children: ["Give manager OneDrive access", "Reassign site ownership"] },
          { label: "Intune", children: ["Retire or wipe devices", "Confirm device removed"] },
        ],
      },
    ],
    keyPoints: [
      "Start from the sign-in log entry, not from a guess: the error code and Conditional Access tab usually name the cause.",
      "Fix with the least privilege: a Conditional Access Administrator edits policies, an Authentication Administrator resets methods for non-admins.",
      "Never fix a denial by excluding the user from all policies or by making them an admin.",
      "Verify each service separately after offboarding; one green check in Entra does not prove the mailbox or device is handled.",
      "The handover note lists what was changed, where data now lives, who owns it and how to reverse it.",
    ],
    terms: [
      { term: "Correlation ID", meaning: "An ID shown on the error page that matches the sign-in log entry." },
      { term: "53003", meaning: "Sign-in error code meaning access was blocked by Conditional Access." },
      { term: "500121", meaning: "Error code meaning the MFA step failed or was not completed." },
      { term: "Retire versus wipe", meaning: "Retire removes company data and management; wipe resets the whole device." },
      { term: "Handover note", meaning: "A short record of changes, data locations, owners and rollback." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"userPrincipalName\": \"cara.test@contoso.example\",\n  \"createdDateTime\": \"2026-11-24T08:12:44Z\",\n  \"appDisplayName\": \"Office 365 Exchange Online\",\n  \"status\": { \"errorCode\": 53003, \"failureReason\": \"Access has been blocked by Conditional Access policies.\" },\n  \"conditionalAccessStatus\": \"failure\",\n  \"deviceDetail\": { \"operatingSystem\": \"Windows\", \"isCompliant\": false, \"isManaged\": true },\n  \"appliedConditionalAccessPolicies\": [\n    { \"displayName\": \"CA02 Require compliant device for staff\", \"result\": \"failure\" }\n  ]\n}",
      caption: "A synthetic sign-in record: CA02 blocked the user because the device is not compliant.",
    },
    pitfalls: [
      "Excluding the user from the policy to make the ticket go away, which removes protection for good.",
      "Deleting the leaver on day one, before mail and files are handed over.",
      "Checking only Entra ID and forgetting the phone still holds company mail.",
    ],
    check: [
      { q: "A log shows error 53003 and isCompliant false. Where do you fix it?", a: "In Intune: find why the device is non-compliant and fix the device or its settings, not the Conditional Access policy." },
      { q: "Why convert the mailbox before removing the licence?", a: "A shared mailbox under 50 GB needs no licence, so mail stays reachable after the licence is removed." },
      { q: "Name two things a handover note must include.", a: "Where the leaver's data now lives and who owns it, plus what was changed and how to reverse it." },
    ],
  },
};

export default explainers;
