import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const EN = "https://learn.microsoft.com/en-us/entra";

const path: LearningPath = {
  slug: "microsoft-entra-365-administration",
  title: "Microsoft Entra & Microsoft 365 Administration",
  tagline: "Onboard people, secure sign-in and run Microsoft 365 day to day.",
  description:
    "Learn to administer identity and Microsoft 365 for a fictional company: users, groups and licences, strong sign-in and Conditional Access, single sign-on for apps, Exchange Online, Teams, SharePoint and OneDrive, Intune devices, Defender and Purview, privileged access, and automation with Microsoft Graph and PowerShell. Modules 1–2 are for beginners, modules 3–7 are intermediate, and modules 8–10 cover advanced administration. You need only basic ideas of accounts, groups, passwords and DNS; cloud identity is introduced from scratch, and Cyber Security Fundamentals covers identity and access concepts. Labs use an isolated test tenant, and every lab has a tenant-free version with synthetic records when you have no access or licence.",
  level: "Beginner → Intermediate",
  category: "Security",
  icon: "shield",
  outcomes: [
    "Administer users, groups, licences and admin roles with least privilege",
    "Roll out MFA, passwordless sign-in and Conditional Access safely, and troubleshoot blocked sign-ins",
    "Connect SaaS apps with single sign-on and manage app and workload identities",
    "Run Exchange Online, Teams, SharePoint, OneDrive and Intune for a small organisation",
    "Use audit evidence, automate onboarding and offboarding with Graph, and document runbooks",
  ],
  tools: ["Microsoft Entra admin center", "Microsoft 365 admin center", "Exchange Online", "Microsoft Teams", "SharePoint", "OneDrive", "Microsoft Intune", "Microsoft Defender", "Microsoft Purview", "PowerShell", "Microsoft Graph"],
  modules: [
    {
      key: "entra-foundations",
      title: "Tenants and administration boundaries",
      summary: "Beginner. What Entra ID and the admin centres are, a safe lab tenant, and which kind of role controls what. Prerequisites: basic accounts, groups, passwords and DNS.",
      links: [L("Invicly: Cyber Security Fundamentals", "/learn/paths/cyber-security-fundamentals/"), L("Microsoft Entra documentation", `${EN}/`)],
      topics: [
        { key: "entra-id-directory-map", title: "Microsoft Entra ID and the admin centres", hours: 2, goal: "Explain Entra ID, tenants, domains and subscriptions and find where identity, device and service settings live.", subtopics: ["Compare Entra ID and AD DS", "Define tenant, domain and subscription", "Tour the Entra admin center", "Tour the Microsoft 365 admin center", "Find device and service settings"], links: [L("What is Microsoft Entra ID", `${EN}/fundamentals/what-is-entra`), L("Microsoft 365 admin center overview", "https://learn.microsoft.com/en-us/microsoft-365/admin/admin-overview/admin-center-overview")] },
        { key: "entra-tenant-safe-setup", title: "Set up a lab tenant and safe admin access", hours: 2.5, goal: "Prepare a lab tenant with a verified domain, separate admin accounts and emergency access, and check licences.", subtopics: ["Get a lab or trial tenant", "Verify a custom domain", "Use separate admin accounts", "Create emergency access accounts", "Check which licences you have"], links: [L("Add a custom domain", `${EN}/fundamentals/add-custom-domain`), L("Emergency access accounts", `${EN}/identity/role-based-access-control/security-emergency-access`), L("Microsoft 365 Developer Program", "https://developer.microsoft.com/en-us/microsoft-365/dev-program")] },
        { key: "entra-roles-vs-azure-rbac", title: "Entra roles, Azure RBAC and Microsoft 365 roles", hours: 2, goal: "Use a role matrix to say who can change identities, subscriptions, mailboxes and device policy.", subtopics: ["List common Entra directory roles", "Contrast Azure RBAC", "List workload admin roles", "Build a who-can-do-what matrix", "Prefer least privilege"], links: [L("Microsoft Entra built-in roles", `${EN}/identity/role-based-access-control/permissions-reference`), L("Azure roles vs Microsoft Entra roles", "https://learn.microsoft.com/en-us/azure/role-based-access-control/rbac-and-directory-admin-roles")] },
      ],
    },
    {
      key: "entra-user-lifecycle",
      title: "Users, groups and access",
      summary: "Beginner. Users, guests and groups, joiner-mover-leaver with licences, and delegating admin work narrowly.",
      links: [L("Manage users", `${EN}/fundamentals/how-to-create-delete-users`)],
      topics: [
        { key: "entra-user-and-group-admin", title: "Manage Entra users, guests and groups", hours: 3, goal: "Create members and guests and manage security and Microsoft 365 groups with assigned or dynamic membership.", subtopics: ["Create member users", "Invite guest users", "Compare security and Microsoft 365 groups", "Use assigned and dynamic membership", "Check licence needs for dynamic groups"], links: [L("Learn about groups", `${EN}/fundamentals/concept-learn-about-groups`), L("Dynamic membership rules", `${EN}/identity/users/groups-dynamic-membership`)] },
        { key: "entra-licenses-and-lifecycle", title: "Joiner, mover and leaver with licences", hours: 3, goal: "Map a new hire, a role change and a departure to groups, licences, handover, session revocation and retention.", subtopics: ["Assign licences through groups", "Onboard a new hire", "Move a user between roles", "Revoke sessions for a leaver", "Hand over mailbox and files"], links: [L("Group-based licensing", "https://learn.microsoft.com/en-us/microsoft-365/admin/manage/manage-group-licenses"), L("Revoke user access", `${EN}/identity/users/users-revoke-access`)] },
        { key: "entra-admin-delegation", title: "Delegate administration with narrow roles", hours: 2.5, goal: "Give a help desk exactly the access it needs with built-in roles, administrative units and eligible access.", subtopics: ["Pick built-in roles for help desk", "Scope roles with administrative units", "Use eligible instead of permanent access", "Review who holds which role", "Test the help-desk account"], links: [L("Administrative units", `${EN}/identity/role-based-access-control/administrative-units`), L("Least privileged roles by task", `${EN}/identity/role-based-access-control/delegate-by-task`)] },
      ],
    },
    {
      key: "entra-strong-auth",
      title: "Sign-in security and recovery",
      summary: "Intermediate. MFA and passwordless methods, a safe Conditional Access rollout, and troubleshooting blocked sign-ins.",
      links: [L("Authentication methods", `${EN}/identity/authentication/overview-authentication`)],
      topics: [
        { key: "entra-auth-methods", title: "MFA, passkeys and self-service password reset", hours: 3, goal: "Choose and enrol authentication methods, set authentication strengths and configure self-service password reset.", subtopics: ["Compare MFA methods", "Enrol a passkey", "Set authentication strengths", "Configure self-service password reset", "Plan account recovery"], links: [L("Authentication methods", `${EN}/identity/authentication/overview-authentication`), L("Passkeys in Entra ID", `${EN}/identity/authentication/how-to-authentication-passkeys-fido2`), L("Self-service password reset", `${EN}/identity/authentication/concept-sspr-howitworks`)] },
        { key: "entra-conditional-access", title: "Roll out Conditional Access safely", hours: 3.5, goal: "Design, pilot in report-only mode and enforce Conditional Access policies with exclusions and rollback.", subtopics: ["Read signals, conditions and controls", "Assign users and apps", "Exclude emergency accounts", "Pilot in report-only mode", "Enforce and roll back"], links: [L("What is Conditional Access", `${EN}/identity/conditional-access/overview`), L("Plan a Conditional Access deployment", `${EN}/identity/conditional-access/plan-conditional-access`)] },
        { key: "entra-signin-troubleshooting", title: "Troubleshoot blocked sign-ins from logs", hours: 2.5, goal: "Find why a sign-in failed: a policy match, a failed MFA challenge or a non-compliant device.", subtopics: ["Open the sign-in logs", "Read the Conditional Access tab", "Spot a failed MFA challenge", "Spot a device compliance failure", "Use the What If tool"], links: [L("Sign-in logs", `${EN}/identity/monitoring-health/concept-sign-ins`), L("Troubleshoot Conditional Access with What If", `${EN}/identity/conditional-access/what-if-tool`)] },
      ],
    },
    {
      key: "entra-application-identity",
      title: "SaaS SSO and app access",
      summary: "Intermediate. App registrations and service principals, enterprise app single sign-on, and workload identities.",
      links: [L("Microsoft identity platform", `${EN}/identity-platform/`)],
      topics: [
        { key: "entra-app-registration", title: "App registrations, service principals and OAuth tokens", hours: 3, goal: "Explain app objects and service principals, redirect URIs, OAuth 2.0 and OIDC tokens, and delegated versus app permissions.", subtopics: ["Compare application and service principal objects", "Set redirect URIs", "Read ID and access tokens", "Compare delegated and app permissions", "Grant consent"], links: [L("Application and service principal objects", `${EN}/identity-platform/app-objects-and-service-principals`), L("Permissions and consent", `${EN}/identity-platform/permissions-consent-overview`)] },
        { key: "entra-enterprise-apps", title: "Single sign-on for an enterprise app", hours: 3, goal: "Set up SAML or OIDC SSO for a sample app with assignment, consent review, SCIM provisioning and certificate tracking.", subtopics: ["Add an enterprise app", "Configure SAML or OIDC SSO", "Assign users and groups", "Provision with SCIM", "Track signing certificate expiry"], links: [L("Enterprise apps SSO", `${EN}/identity/enterprise-apps/what-is-single-sign-on`), L("App provisioning with SCIM", `${EN}/identity/app-provisioning/user-provisioning`)] },
        { key: "entra-workload-identity", title: "Workload identities and credential rollover", hours: 2.5, goal: "Choose certificates, managed identities or federated credentials for workloads and plan a credential rollover.", subtopics: ["Compare secrets, certificates and federation", "Use managed identities where possible", "Grant narrow Graph permissions", "Roll over a credential", "Avoid long-lived tokens"], links: [L("Workload identities", `${EN}/workload-id/workload-identities-overview`), L("Workload identity federation", `${EN}/workload-id/workload-identity-federation`)] },
      ],
    },
    {
      key: "m365-core-admin",
      title: "Productivity service administration",
      summary: "Intermediate. The Microsoft 365 admin center, Exchange Online, Teams, and SharePoint and OneDrive.",
      links: [L("Microsoft 365 documentation", "https://learn.microsoft.com/en-us/microsoft-365/")],
      topics: [
        { key: "m365-admin-centre", title: "Run Microsoft 365 from the admin center", hours: 2, goal: "Manage service health, domains, licences and support, and know which tasks need a service-specific console.", subtopics: ["Check service health and message center", "Add and check domains", "Assign and review licences", "Open a support request", "Find service-specific admin centres"], links: [L("Microsoft 365 admin center overview", "https://learn.microsoft.com/en-us/microsoft-365/admin/admin-overview/admin-center-overview"), L("Service health", "https://learn.microsoft.com/en-us/microsoft-365/enterprise/view-service-health")] },
        { key: "exchange-online-admin", title: "Exchange Online mailboxes and email authentication", hours: 3.5, goal: "Manage mailboxes, aliases, groups and delegation, trace messages, and plan SPF, DKIM and DMARC in stages.", subtopics: ["Manage mailboxes and aliases", "Create shared mailboxes and lists", "Delegate mailbox access", "Trace a message", "Stage SPF, DKIM and DMARC"], links: [L("Exchange Online admin", "https://learn.microsoft.com/en-us/exchange/exchange-online"), L("Email authentication in Microsoft 365", "https://learn.microsoft.com/en-us/defender-office-365/email-authentication-about")] },
        { key: "teams-admin-basics", title: "Teams meeting, messaging and external access policies", hours: 2.5, goal: "Configure Teams policies and choose between guest access and external access for a collaboration need.", subtopics: ["Assign meeting policies", "Assign messaging policies", "Compare guest and external access", "Assign policies to groups", "Test as a pilot user"], links: [L("Teams admin center", "https://learn.microsoft.com/en-us/microsoftteams/manage-teams-in-modern-portal"), L("Guest vs external access", "https://learn.microsoft.com/en-us/microsoftteams/communicate-with-users-from-other-organizations")] },
        { key: "sharepoint-onedrive-admin", title: "SharePoint and OneDrive sharing and lifecycle", hours: 3, goal: "Design site ownership and sharing limits, manage OneDrive for leavers, and restore deleted content.", subtopics: ["Set organisation sharing limits", "Use specific-people links", "Understand group-connected sites", "Retain a leaver's OneDrive", "Restore files and sites"], links: [L("Sharing and permissions", "https://learn.microsoft.com/en-us/sharepoint/turn-external-sharing-on-or-off"), L("OneDrive retention for deleted users", "https://learn.microsoft.com/en-us/sharepoint/retention-and-deletion")] },
      ],
    },
    {
      key: "intune-endpoint-admin",
      title: "Device enrolment and compliance",
      summary: "Intermediate. Device identity states, Intune enrolment and policy, and device compliance inside Conditional Access.",
      links: [L("Microsoft Intune documentation", "https://learn.microsoft.com/en-us/intune/")],
      topics: [
        { key: "entra-device-states", title: "Registered, joined and hybrid joined devices", hours: 2, goal: "Tell device identity states apart and separate device identity from Intune management and user sign-in.", subtopics: ["Compare registered and joined", "Explain hybrid joined", "Separate identity from management", "Find a device in Entra", "Match state to scenario"], links: [L("What is a device identity", `${EN}/identity/devices/overview`)] },
        { key: "intune-managed-devices", title: "Enrol and manage devices with Intune", hours: 3.5, goal: "Enrol devices and roll out configuration, compliance and apps in test rings, with Autopilot concepts.", subtopics: ["Choose an enrolment method", "Explain Autopilot", "Create configuration profiles", "Create compliance policies", "Deploy apps in test rings"], links: [L("What is Microsoft Intune", "https://learn.microsoft.com/en-us/intune/fundamentals/what-is-intune"), L("Windows Autopilot overview", "https://learn.microsoft.com/en-us/autopilot/overview")] },
        { key: "conditional-access-intune", title: "Device compliance in Conditional Access", hours: 2.5, goal: "Trace a compliance result into a Conditional Access decision and resolve disagreements between device, Intune and Entra.", subtopics: ["Require a compliant device", "Follow compliance into sign-in", "Compare device, Intune and Entra views", "Force a device check-in", "Resolve a mismatch"], links: [L("Require compliant devices", `${EN}/identity/conditional-access/policy-all-users-device-compliance`), L("Device compliance in Intune", "https://learn.microsoft.com/en-us/intune/device-security/compliance/overview")] },
      ],
    },
    {
      key: "microsoft-security-compliance",
      title: "Operate security and data controls",
      summary: "Intermediate. Defender roles and alert triage, Purview data controls, and correlating admin evidence.",
      links: [L("Microsoft Defender XDR", "https://learn.microsoft.com/en-us/defender-xdr/"), L("Microsoft Purview", "https://learn.microsoft.com/en-us/purview/")],
      topics: [
        { key: "microsoft-defender-basics", title: "Microsoft Defender products and alert triage", hours: 3, goal: "Explain what each Defender product covers and triage and escalate a synthetic alert.", subtopics: ["Map Defender for Office 365", "Map Defender for Endpoint", "Use the Defender XDR portal", "Triage an alert", "Escalate with evidence"], links: [L("What is Microsoft Defender XDR", "https://learn.microsoft.com/en-us/defender-xdr/microsoft-365-defender"), L("Investigate incidents", "https://learn.microsoft.com/en-us/defender-xdr/investigate-incidents")] },
        { key: "microsoft-purview-basics", title: "Purview labels, DLP, retention and eDiscovery", hours: 3, goal: "Compare sensitivity labels, DLP, retention, audit and eDiscovery and explain why retention is not backup.", subtopics: ["Apply sensitivity labels", "Write a DLP policy", "Set retention policies", "Search the audit log", "Separate retention from backup"], links: [L("Sensitivity labels", "https://learn.microsoft.com/en-us/purview/sensitivity-labels"), L("Data loss prevention", "https://learn.microsoft.com/en-us/purview/dlp-learn-about-dlp"), L("Retention policies", "https://learn.microsoft.com/en-us/purview/retention")] },
        { key: "microsoft-admin-monitoring", title: "Correlate audit, sign-in and device evidence", hours: 2.5, goal: "Combine audit records, sign-ins, device compliance and service health into a clear, privacy-aware incident timeline.", subtopics: ["Search unified audit logs", "Join sign-ins to audit events", "Add device compliance", "Rule out service incidents", "Handle evidence with care"], links: [L("Audit log search", "https://learn.microsoft.com/en-us/purview/audit-search"), L("Entra audit logs", `${EN}/identity/monitoring-health/concept-audit-logs`)] },
      ],
    },
    {
      key: "entra-governance",
      title: "Hybrid and privileged administration",
      summary: "Advanced. PIM, access reviews and entitlement management, hybrid identity and External ID, and identity risk response.",
      links: [L("Microsoft Entra ID Governance", `${EN}/id-governance/`)],
      topics: [
        { key: "entra-pim-access-reviews", title: "PIM, access reviews and entitlement management", hours: 3, goal: "Design time-limited elevation, recurring access reviews and access packages with clear reviewer duties.", subtopics: ["Make roles eligible in PIM", "Require approval and justification", "Schedule access reviews", "Build an access package", "Check licence prerequisites"], links: [L("What is Privileged Identity Management", `${EN}/id-governance/privileged-identity-management/pim-configure`), L("Access reviews", `${EN}/id-governance/access-reviews-overview`)] },
        { key: "entra-hybrid-and-external-id", title: "Hybrid identity, B2B guests and External ID", hours: 3, goal: "Compare Connect Sync and Cloud Sync and hybrid sign-in options, and choose B2B or External ID for outside users.", subtopics: ["Compare Connect Sync and Cloud Sync", "Pick a hybrid sign-in method", "Invite B2B guests", "Use External ID for customers", "Rehearse a sync conflict"], links: [L("Hybrid identity", `${EN}/identity/hybrid/whatis-hybrid-identity`), L("Microsoft Entra External ID", `${EN}/external-id/external-identities-overview`)] },
        { key: "entra-risk-response", title: "Respond to risky users and sign-ins", hours: 2.5, goal: "Use risk signals and risk-based policies and run an incident: revoke, recover the account and verify.", subtopics: ["Read user and sign-in risk", "Apply risk-based policies", "Revoke sessions", "Recover the account", "Verify after the change"], links: [L("What is ID Protection", `${EN}/id-protection/overview-identity-protection`), L("Investigate risk", `${EN}/id-protection/howto-identity-protection-investigate-risk`)] },
      ],
    },
    {
      key: "graph-powershell-admin",
      title: "Auditable administration automation",
      summary: "Advanced. Microsoft Graph permissions and queries, safe PowerShell onboarding and offboarding, and adjacent admin services.",
      links: [L("Microsoft Graph documentation", "https://learn.microsoft.com/en-us/graph/"), L("Microsoft Graph PowerShell", "https://learn.microsoft.com/en-us/powershell/microsoftgraph/overview")],
      topics: [
        { key: "microsoft-graph-permissions", title: "Read directory data with Microsoft Graph", hours: 3, goal: "Query users and groups through Graph with the right permissions, consent, paging and throttling handling.", subtopics: ["Use Graph Explorer", "Pick delegated or app permissions", "Grant admin consent", "Page through results", "Handle throttling"], links: [L("Graph permissions overview", "https://learn.microsoft.com/en-us/graph/permissions-overview"), L("Paging Graph data", "https://learn.microsoft.com/en-us/graph/paging"), L("Graph throttling", "https://learn.microsoft.com/en-us/graph/throttling")] },
        { key: "microsoft-admin-dry-run", title: "Safe PowerShell onboarding and offboarding", hours: 3.5, goal: "Write idempotent onboarding and offboarding scripts with a dry-run plan, approval and rollback inventory.", subtopics: ["Connect with least scopes", "Make each step idempotent", "Print a dry-run plan", "Require approval", "Record a rollback inventory"], links: [L("Microsoft Graph PowerShell", "https://learn.microsoft.com/en-us/powershell/microsoftgraph/overview"), L("ShouldProcess and -WhatIf", "https://learn.microsoft.com/en-us/powershell/scripting/learn/deep-dives/everything-about-shouldprocess")] },
        { key: "adjacent-microsoft-admin-services", title: "Power Platform, Copilot and adjacent admin services", hours: 2, goal: "Map Power Platform environments and connector policies, Copilot prerequisites and data access, and related Entra products.", subtopics: ["Manage Power Platform environments", "Set connector (DLP) policies", "Check Copilot prerequisites", "Review data permissions first", "Place Entra network access products"], links: [L("Power Platform admin", "https://learn.microsoft.com/en-us/power-platform/admin/admin-documentation"), L("Microsoft 365 Copilot enablement", "https://learn.microsoft.com/en-us/copilot/adopt/enablement-resources"), L("Global Secure Access", `${EN}/global-secure-access/overview-what-is-global-secure-access`)] },
      ],
    },
    {
      key: "entra-admin-capstone",
      title: "Capstone: manage a fictional organisation",
      summary: "Advanced. Design, pilot and run identity and Microsoft 365 for a small company, with a tenant-free version. Optional follow-ons: SC-300 and MD-102 (MS-102 retired in November 2026; check its replacement on Microsoft Learn).",
      links: [L("Microsoft credentials", "https://learn.microsoft.com/en-us/credentials/"), L("Invicly: Microsoft Azure Cloud Engineering", "/learn/paths/azure-cloud-engineering/")],
      topics: [
        { key: "entra-capstone-design", title: "Capstone: design identity for a fictional company", hours: 4, goal: "Map personas to groups, roles, licences, devices and emergency recovery in a role-and-access matrix.", subtopics: ["Define personas", "Build the role-and-access matrix", "Choose licences", "Plan devices and policies", "Plan emergency recovery"] },
        { key: "entra-capstone-pilot", title: "Capstone: pilot onboarding with test employees", hours: 6, goal: "Provision test employees and a guest, give them collaboration resources, review pilot sign-ins and run one scoped automation.", subtopics: ["Provision test users and a guest", "Assign groups, licences and sites", "Review pilot sign-ins", "Run one scoped automation", "Record evidence"] },
        { key: "entra-capstone-incident", title: "Capstone: fix a denied sign-in and offboard a user", hours: 4, goal: "Diagnose and fix a denied sign-in with minimum privilege, then offboard a test user and document the handover.", subtopics: ["Diagnose the denied sign-in", "Fix it with minimum privilege", "Offboard a test user", "Verify every service", "Write the handover"] },
      ],
    },
  ],
};

export default path;
