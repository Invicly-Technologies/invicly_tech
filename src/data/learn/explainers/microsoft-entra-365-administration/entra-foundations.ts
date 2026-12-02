import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "entra-foundations/entra-id-directory-map": {
    summary:
      "Microsoft Entra ID is Microsoft's cloud identity service: it holds the users, groups, devices and apps of an organisation and decides who can sign in to what. Each organisation gets its own copy, called a tenant, which Microsoft 365 and Azure subscriptions trust for sign-in. Knowing which admin centre controls which setting saves hours of clicking around.",
    analogy:
      "The tenant is the company's staff register and front desk; subscriptions are the services the company pays for, and each one checks the register before letting anyone in.",
    visuals: [
      {
        type: "tree",
        title: "One tenant, many things that trust it",
        root: "Entra tenant (contoso.onmicrosoft.com)",
        children: [
          { label: "Directory objects", children: ["Users and guests", "Groups", "Devices", "App registrations"] },
          { label: "Domains", children: ["contoso.onmicrosoft.com (initial)", "contoso.com (verified custom)"] },
          { label: "Microsoft 365 subscription", children: ["Licences for Exchange, Teams, SharePoint", "Intune and Entra ID P1 in some plans"] },
          { label: "Azure subscriptions", children: ["Resource groups and resources", "Billing container for cloud spend"] },
        ],
      },
      {
        type: "compare",
        title: "Active Directory Domain Services vs Microsoft Entra ID",
        columns: [
          { title: "AD DS (on-premises)", points: ["Domain controllers you run", "Kerberos, NTLM and LDAP", "Organisational units and Group Policy", "Built for a private network"] },
          { title: "Microsoft Entra ID (cloud)", points: ["Run by Microsoft as a service", "OAuth 2.0, OpenID Connect and SAML over HTTPS", "Flat directory; administrative units for scoping", "Built for sign-in from anywhere"] },
        ],
      },
    ],
    keyPoints: [
      "A tenant is one dedicated Entra directory; every user and app lives in exactly one home tenant.",
      "A domain is a name users sign in with; every tenant starts with a .onmicrosoft.com domain.",
      "A subscription is something you pay for: Microsoft 365 licences or an Azure billing container.",
      "Entra ID is not AD DS in the cloud: no OUs, no Group Policy, no LDAP by default.",
      "Identity lives at entra.microsoft.com, licences and billing at admin.microsoft.com, devices at intune.microsoft.com.",
    ],
    terms: [
      { term: "Tenant", meaning: "A dedicated instance of Entra ID that belongs to one organisation." },
      { term: "Initial domain", meaning: "The name.onmicrosoft.com domain created with the tenant; it cannot be removed." },
      { term: "Custom domain", meaning: "A domain you own, such as contoso.com, added and verified with a DNS record." },
      { term: "Subscription", meaning: "A paid agreement: Microsoft 365 licences, or an Azure container for resources and billing." },
      { term: "AD DS", meaning: "Active Directory Domain Services, the on-premises directory run on domain controllers." },
    ],
    pitfalls: [
      "Thinking an Azure subscription and a Microsoft 365 subscription are the same thing; they bill for different services.",
      "Hunting for a device setting in the Entra admin center when it lives in Intune.",
      "Creating a second tenant by accident when signing up for a trial with a new address.",
    ],
    check: [
      { q: "What is the difference between a tenant and a domain?", a: "The tenant is the directory itself; a domain is just a name that users in that tenant can sign in with." },
      { q: "Where would you go to set a device compliance policy?", a: "The Microsoft Intune admin center (intune.microsoft.com)." },
      { q: "Does Entra ID use organisational units and Group Policy?", a: "No. It has a flat directory; administrative units scope admin rights and Intune handles device policy." },
    ],
  },

  "entra-foundations/entra-tenant-safe-setup": {
    summary:
      "A safe lab starts with a tenant you can break without hurting real people, a custom domain you have proved you own, and admin accounts kept apart from everyday accounts. Two emergency access accounts protect you from locking everyone out. Before planning any feature, check which licences the tenant actually has.",
    analogy:
      "Emergency access accounts are the spare key in a sealed envelope in the office safe: almost never used, always checked, and opening it raises an alarm.",
    visuals: [
      {
        type: "flow",
        title: "Preparing a lab tenant",
        steps: [
          { label: "Get a tenant", detail: "Trial, developer sandbox or free Entra tenant" },
          { label: "Add a domain", detail: "Add contoso-lab.example and a TXT record" },
          { label: "Verify", detail: "Entra checks DNS and marks the domain verified" },
          { label: "Split accounts", detail: "Daily account plus a separate admin account" },
          { label: "Break-glass", detail: "Two cloud-only emergency Global Administrators" },
          { label: "Check licences", detail: "Licenses page in Entra or Billing in Microsoft 365" },
        ],
      },
    ],
    keyPoints: [
      "Never practise in a production tenant; use a trial, a developer sandbox if you qualify, or a free tenant.",
      "Domain ownership is proved with a DNS TXT (or MX) record that Microsoft gives you.",
      "Admins use a separate, unlicensed or lightly licensed admin account, not their mailbox account.",
      "Keep two cloud-only emergency accounts on the .onmicrosoft.com domain with phishing-resistant sign-in.",
      "Check licences before designing: many features need Entra ID P1 or P2.",
    ],
    terms: [
      { term: "Emergency access account", meaning: "A cloud-only Global Administrator kept for when normal admin sign-in fails; also called break-glass." },
      { term: "TXT record", meaning: "A DNS record holding text; Microsoft uses one like MS=ms12345678 to prove domain ownership." },
      { term: "Entra ID P1 / P2", meaning: "Paid Entra licence tiers; P1 adds Conditional Access and dynamic groups, P2 adds PIM and ID Protection." },
      { term: "Developer sandbox", meaning: "A test tenant from the Microsoft 365 Developer Program, now offered only to qualifying members." },
    ],
    pitfalls: [
      "Signing up for the lab with your work account, so the trial lands in your company tenant.",
      "Syncing emergency accounts from on-premises; they must be cloud-only so they work when sync or federation breaks.",
      "Creating emergency accounts and never testing them or alerting on their use.",
    ],
    check: [
      { q: "Why are emergency accounts placed on the .onmicrosoft.com domain?", a: "That domain never depends on your own DNS or federation, so the accounts still work if those fail." },
      { q: "How does Entra know you own contoso.com?", a: "You publish the TXT or MX value it gives you in the domain's DNS, then select Verify." },
    ],
  },

  "entra-foundations/entra-roles-vs-azure-rbac": {
    summary:
      "Three role systems decide who can change what. Microsoft Entra roles control the directory and Microsoft 365 services, Azure RBAC controls Azure resources such as virtual machines, and some services such as Exchange and Intune add their own role models on top. A simple who-can-do-what matrix keeps you from handing out Global Administrator by default.",
    visuals: [
      {
        type: "compare",
        title: "Entra roles vs Azure RBAC",
        columns: [
          { title: "Microsoft Entra roles", points: ["Manage users, groups, apps and Microsoft 365 services", "Scope: whole tenant or an administrative unit", "Examples: User Administrator, Exchange Administrator", "Assigned in the Entra admin center"] },
          { title: "Azure RBAC roles", points: ["Manage Azure resources and their access", "Scope: management group, subscription, resource group or resource", "Examples: Owner, Contributor, Reader", "Assigned in the Azure portal under Access control (IAM)"] },
        ],
      },
      {
        type: "layers",
        title: "Where each kind of role applies",
        layers: [
          { label: "Tenant directory", detail: "Entra roles: Global Administrator, User Administrator, Groups Administrator" },
          { label: "Microsoft 365 workloads", detail: "Exchange, SharePoint, Teams and Intune Administrator roles" },
          { label: "Service-native RBAC", detail: "Exchange role groups, Intune RBAC roles with scope tags" },
          { label: "Azure resources", detail: "Azure RBAC: Owner, Contributor, Reader at a chosen scope" },
        ],
      },
    ],
    keyPoints: [
      "Global Administrator can do almost everything in the tenant; keep it to a handful of people.",
      "Entra roles and Azure RBAC are separate: an Exchange Administrator cannot start a VM, and an Azure Owner cannot reset passwords.",
      "A Global Administrator can elevate to User Access Administrator over all Azure subscriptions, so treat it as Azure-powerful too.",
      "Workload roles such as Exchange Administrator or Intune Administrator cover one service only.",
      "Start from the task, then pick the least privileged built-in role that can do it.",
    ],
    terms: [
      { term: "Directory role", meaning: "An Entra role that grants permissions over directory objects or Microsoft 365 services." },
      { term: "Azure RBAC", meaning: "Role-based access control for Azure resources, assigned at a scope." },
      { term: "Scope", meaning: "The boundary a role assignment applies to, such as a tenant, administrative unit or resource group." },
      { term: "Global Reader", meaning: "An Entra role that can read nearly everything a Global Administrator can, but change nothing." },
      { term: "Least privilege", meaning: "Give each person only the access needed for the task, for only as long as needed." },
    ],
    pitfalls: [
      "Making every IT person a Global Administrator because it is quicker.",
      "Expecting Azure Owner on a subscription to grant any rights in Microsoft 365.",
      "Forgetting service-native roles, such as Exchange role groups, when reviewing who has access.",
    ],
    check: [
      { q: "Which role system would let someone delete a resource group?", a: "Azure RBAC, for example Owner or Contributor on that resource group or above." },
      { q: "Which read-only role suits an auditor who must see tenant settings?", a: "Global Reader." },
    ],
  },
};

export default explainers;
