import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "entra-foundations/entra-id-directory-map": {
    plain: [
      "Every time someone at a company opens Outlook, joins a Teams call or signs in to a web app, something has to check who they are. For organisations that use Microsoft 365, that something is Microsoft Entra ID. It is a cloud directory: a list of people, groups, devices and apps, plus the rules for who may sign in to what.",
      "Each organisation gets its own private copy of Entra ID, called a tenant. Think of it as the company's own room in a very large building. Users in one tenant cannot see users in another unless someone invites them in as guests.",
      "A tenant can have several domains. A domain is just the name after the @ sign. Every tenant starts with a name like contoso.onmicrosoft.com, and you can add a domain you own, such as contoso.com, so that people sign in as anna@contoso.com.",
      "Subscriptions are what the company pays for. A Microsoft 365 subscription buys licences for mail, Teams, SharePoint and more. An Azure subscription is a container for cloud resources like virtual machines and their bill. Both trust the same tenant to say who is signing in.",
      "There is not one admin website but several. The Entra admin center handles identity, the Microsoft 365 admin center handles licences, billing and service health, and each big service, such as Exchange, Teams, SharePoint and Intune, has its own admin centre for deeper settings.",
    ],
    deepDive: [
      {
        heading: "Entra ID and AD DS solve different problems",
        body: "Active Directory Domain Services (AD DS) was built for offices where computers sat on one private network. Domain controllers answer Kerberos and NTLM sign-ins, apps query the directory over LDAP, and Group Policy pushes settings to domain-joined PCs. Objects sit in a tree of organisational units.\n\nMicrosoft Entra ID was built for sign-in over the internet. Apps talk to it with web protocols: OAuth 2.0 and OpenID Connect for modern apps, SAML for many older SaaS apps. There are no domain controllers to patch, no OUs and no Group Policy. Device settings move to Intune, and admin scoping uses administrative units instead of OUs. Many companies run both and synchronise users from AD DS to Entra ID; that hybrid setup is covered later in the path.",
        bullets: ["AD DS: Kerberos, NTLM, LDAP, OUs, Group Policy", "Entra ID: OAuth 2.0, OIDC, SAML over HTTPS", "Device policy in the cloud: Intune, not Group Policy", "Hybrid: sync from AD DS to Entra ID"],
      },
      {
        heading: "Tenant, domain and subscription, precisely",
        body: "A tenant is identified by a tenant ID, a GUID such as 00000000-0000-0000-0000-000000000000, and by its initial .onmicrosoft.com domain. The tenant ID never changes, which is why apps and scripts often use it rather than a domain name.\n\nA tenant can hold many verified custom domains. Each user has one user principal name (UPN), such as anna@contoso.com, built from one of those domains.\n\nSubscriptions come in two kinds that people often mix up. Microsoft 365 subscriptions are licence bundles assigned to users. Azure subscriptions hold resources and receive a bill; each one trusts exactly one tenant for identity, but a tenant can have many Azure subscriptions, or none at all.",
        visual: {
          type: "layers",
          title: "From the person to the bill",
          layers: [
            { label: "User", detail: "anna@contoso.com, a member of the tenant" },
            { label: "Domain", detail: "contoso.com, verified in the tenant" },
            { label: "Tenant", detail: "Contoso directory, tenant ID GUID" },
            { label: "Subscriptions", detail: "Microsoft 365 licences and Azure billing containers" },
          ],
        },
      },
      {
        heading: "The admin centres and what lives where",
        body: "Microsoft splits administration across portals. The Microsoft Entra admin center (entra.microsoft.com) holds users, groups, roles, app registrations, enterprise apps, authentication methods, Conditional Access and sign-in logs. The Microsoft 365 admin center (admin.microsoft.com) holds licences, billing, domains, service health, the message center and support requests, plus simple user tasks.\n\nDeeper service settings live in their own centres: Exchange (admin.exchange.microsoft.com) for mail flow and mailboxes, Teams (admin.teams.microsoft.com) for meeting and messaging policies, SharePoint (the tenant-admin.sharepoint.com site) for sharing and sites, Intune (intune.microsoft.com) for devices and apps, Defender (security.microsoft.com) and Purview (purview.microsoft.com) for security and compliance. The Azure portal (portal.azure.com) manages Azure resources and also shows Entra settings.",
        bullets: ["Identity and sign-in: entra.microsoft.com", "Licences, billing, health: admin.microsoft.com", "Devices: intune.microsoft.com", "Security: security.microsoft.com", "Compliance: purview.microsoft.com"],
      },
      {
        heading: "Finding a setting you have never seen",
        body: "When you do not know where a setting lives, ask what kind of thing it changes. If it changes who someone is or how they sign in, start in Entra. If it changes what a user can do inside one service, start in that service's admin centre. If it changes a laptop or phone, start in Intune. If it changes money or licences, start in the Microsoft 365 admin center.\n\nBoth Entra and Microsoft 365 admin centres have a search box at the top that finds settings and pages by name. The Microsoft 365 admin center also links to every other admin centre under Admin centers in the left menu, after you select Show all.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "What happens when Anna opens Outlook on the web",
        steps: [
          { label: "Browser", detail: "Anna opens outlook.office.com" },
          { label: "Redirect", detail: "Outlook sends her to Entra ID to sign in" },
          { label: "Home realm", detail: "Entra finds her tenant from contoso.com" },
          { label: "Check", detail: "Password, MFA and Conditional Access policies" },
          { label: "Token", detail: "Entra issues a token for Exchange Online" },
          { label: "Mailbox", detail: "Exchange checks her licence and opens the mailbox" },
        ],
      },
    ],
    examples: [
      {
        title: "Mapping a help-desk ticket to the right admin centre",
        explanation: "Three tickets arrive at Contoso. Ticket 1: a new starter cannot sign in. Sign-in is identity, so open the Entra admin center, find the user and check the sign-in logs. Ticket 2: a sales manager wants a shared mailbox for orders. That is a mail object, so use the Exchange admin center. Ticket 3: a laptop keeps showing as non-compliant. That is device state, so start in the Intune admin center under Devices. Asking what kind of thing the request changes picks the console every time.",
      },
      {
        title: "Reading tenant facts with Microsoft Graph PowerShell",
        explanation: "In a lab tenant, install the Microsoft Graph PowerShell SDK and connect with read-only scopes. Get-MgOrganization shows the tenant ID and display name, Get-MgDomain lists every domain with its verified flag, and Get-MgSubscribedSku shows licence bundles and how many are used. Expected evidence: the .onmicrosoft.com domain appears with IsInitial set to True. Nothing is changed, so no cleanup is needed beyond Disconnect-MgGraph.",
        code: {
          lang: "powershell",
          code: "Install-Module Microsoft.Graph -Scope CurrentUser\nConnect-MgGraph -Scopes \"Organization.Read.All\",\"Domain.Read.All\"\n\nGet-MgOrganization | Select-Object Id, DisplayName\nGet-MgDomain | Select-Object Id, IsVerified, IsInitial, IsDefault\nGet-MgSubscribedSku | Select-Object SkuPartNumber, ConsumedUnits\n\nDisconnect-MgGraph",
        },
      },
    ],
    cheatSheet: [
      "Tenant = one Entra directory; identified by a tenant ID (GUID) and a .onmicrosoft.com domain.",
      "Identity, groups, roles, Conditional Access and sign-in logs: entra.microsoft.com.",
      "Licences, billing, domains, service health and support: admin.microsoft.com.",
      "Devices, compliance and app deployment: intune.microsoft.com.",
      "Azure resources and Azure RBAC: portal.azure.com.",
      "Entra ID speaks OAuth 2.0, OIDC and SAML; AD DS speaks Kerberos, NTLM and LDAP.",
      "Microsoft 365 subscription = licences; Azure subscription = resources plus a bill.",
    ],
    quiz: [
      {
        q: "Which statement about a tenant is true?",
        options: ["It is the same as an Azure subscription", "It is a dedicated Entra directory for one organisation", "It is a DNS domain such as contoso.com", "It is a Microsoft 365 licence"],
        answer: 1,
        why: "A tenant is the organisation's own instance of Entra ID; domains and subscriptions attach to it.",
      },
      {
        q: "A colleague wants to change how long deleted mailbox items are kept. Where should they start?",
        options: ["Microsoft Intune admin center", "Azure portal, Access control (IAM)", "Exchange admin center", "Entra admin center, Groups"],
        answer: 2,
        why: "Mailbox behaviour is an Exchange Online setting, so it lives in the Exchange admin center.",
      },
      {
        q: "Which feature of AD DS has no direct equivalent inside Entra ID?",
        options: ["Users", "Groups", "Group Policy", "Sign-in auditing"],
        answer: 2,
        why: "Entra ID has no Group Policy; device settings are delivered by Intune instead.",
      },
      {
        q: "What does every new tenant get automatically?",
        options: ["A domain ending in .onmicrosoft.com", "An Azure subscription with credit", "A verified custom domain", "Entra ID P2 licences"],
        answer: 0,
        why: "The initial .onmicrosoft.com domain is created with the tenant and cannot be removed.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Sort these tasks into the admin centre where you would start: reset a password, buy more licences, block USB storage on laptops, check whether Exchange has an outage.",
        hint: "Ask what kind of thing each task changes: identity, money, a device, or service status.",
        solution: "Reset a password: Entra admin center (or Microsoft 365 admin center, Users).\nBuy licences: Microsoft 365 admin center, Billing.\nBlock USB storage: Intune admin center, configuration profile.\nExchange outage: Microsoft 365 admin center, Service health.",
      },
      {
        level: "medium",
        task: "Explain to a new colleague the difference between contoso.com, the Contoso tenant and Contoso's Microsoft 365 Business Premium subscription, in three sentences.",
        hint: "One is a name, one is a directory, one is something paid for.",
        solution: "contoso.com is a domain: a name users sign in with, proved by a DNS record.\nThe Contoso tenant is the Entra directory that holds users, groups, devices and apps.\nMicrosoft 365 Business Premium is a subscription: licences the tenant buys and assigns to users.",
      },
      {
        level: "hard",
        task: "Without a tenant, build a one-page service map for a 20-person company that uses Microsoft 365, one Azure subscription and AD DS for an old file server. Show which directory each sign-in uses and which console manages each item.",
        hint: "Draw the tenant in the middle. Put AD DS on the side with a sync arrow. Attach each workload and its console.",
        solution: "Centre: Entra tenant contoso.onmicrosoft.com, domain contoso.com (Entra admin center).\nLeft: AD DS on a domain controller, users synced to Entra (Connect Sync or Cloud Sync).\nFile server: Kerberos sign-in against AD DS (Active Directory tools).\nMail, Teams, SharePoint: Entra sign-in; Exchange, Teams, SharePoint admin centres.\nLaptops: Entra joined or hybrid joined, managed in Intune.\nAzure subscription: trusts the tenant; Azure portal and Azure RBAC.\nLicences and billing: Microsoft 365 admin center.",
      },
    ],
    faq: [
      { q: "Is Azure AD the same as Microsoft Entra ID?", a: "Yes. Microsoft renamed Azure Active Directory to Microsoft Entra ID in 2023. Features and APIs stayed the same; older articles and scripts still use the old name." },
      { q: "Can one company have more than one tenant?", a: "Yes, and it happens often after mergers or by accident during trial sign-ups. Each tenant is separate, so users, licences and policies do not carry across without extra setup." },
      { q: "Do I need an Azure subscription to use Entra ID?", a: "No. Every Microsoft 365 customer already has a tenant. An Azure subscription is only needed if you want to run Azure resources." },
      { q: "Which admin centre should a beginner learn first?", a: "Start with the Microsoft 365 admin center for licences and service health, then the Entra admin center for users, groups and sign-in. The service centres come next." },
    ],
  },

  "entra-foundations/entra-tenant-safe-setup": {
    plain: [
      "Admin work is learned by doing, and doing means making mistakes. So you need a lab tenant: a separate Entra directory with fake users, where a wrong click locks out nobody real. Never practise on your employer's tenant.",
      "There are a few ways to get one. Microsoft 365 trials, such as Business Premium or E5, usually last about a month and may ask for a payment method. The Microsoft 365 Developer Program sandbox is free but now only for qualifying members. A free Azure account also creates an Entra tenant with the Free tier.",
      "Next, add a domain you control. Entra gives you a DNS record to publish, usually a TXT record that starts with MS=. When Entra sees it, the domain is verified and users can sign in with it. If you own no domain, stay on .onmicrosoft.com; that is fine for a lab.",
      "Then split your accounts. Your everyday account reads mail and browses the web. Your admin account does admin work and nothing else. That way a phishing email opened in your inbox does not hand over admin rights.",
      "Finally, create two emergency access accounts. These are spare Global Administrators for the day when MFA, federation or a bad policy blocks every other admin. They are kept cloud-only, protected with strong sign-in such as a passkey, watched with alerts and tested on a schedule.",
    ],
    deepDive: [
      {
        heading: "Choosing a lab tenant",
        body: "Pick the option that gives you the features you plan to practise. A free Entra tenant, created with a free Azure account, has users, groups and basic sign-in logs, but no Conditional Access, dynamic groups or PIM, and no Exchange or Teams. A Microsoft 365 Business Premium trial adds Exchange, Teams, SharePoint, Intune and Entra ID P1. An E5 trial adds Entra ID P2, which brings PIM and ID Protection.\n\nThe Microsoft 365 Developer Program used to hand out free E5 sandboxes to anyone; today only qualifying members, such as some Visual Studio subscribers, get one. Check the program page for the current rules. If none of these work for you, every lab in this path has a tenant-free version using synthetic records, and you can still learn the design and the evidence to expect.",
        bullets: ["Free Entra tier: users, groups, basic logs", "Business Premium trial: Microsoft 365 apps, Intune, Entra ID P1", "E5 trial: adds Entra ID P2 (PIM, ID Protection)", "Trials are time-limited; note the end date", "No tenant: use the synthetic-record labs"],
      },
      {
        heading: "Verifying a custom domain",
        body: "In the Entra admin center, go to Identity, Settings, Domain names, then Add custom domain. Enter a domain you control, for example contoso-lab.example. Entra shows a TXT value such as MS=ms12345678 (an MX alternative is also offered). Add that record at your DNS host, wait for it to appear, then select Verify.\n\nThe record proves you control the domain. Once verified, you can make it the default for new users and, later, add the extra records Microsoft 365 needs for mail, such as MX, SPF and autodiscover. Keep the verification record in place; removing it does not unverify the domain, but it is useful evidence. To check propagation before clicking Verify, query DNS yourself.",
        visual: {
          type: "sequence",
          title: "Domain verification handshake",
          actors: ["Admin", "Entra ID", "DNS host"],
          messages: [
            { from: 0, to: 1, label: "Add custom domain contoso-lab.example" },
            { from: 1, to: 0, label: "Publish TXT MS=ms12345678" },
            { from: 0, to: 2, label: "Create TXT record at the zone apex" },
            { from: 0, to: 1, label: "Select Verify" },
            { from: 1, to: 2, label: "Look up TXT records" },
            { from: 1, to: 0, label: "Domain marked verified" },
          ],
        },
      },
      {
        heading: "Separate admin accounts and delegated partners",
        body: "Give each administrator two identities: anna@contoso.com for daily work and something like adm-anna@contoso.onmicrosoft.com for admin tasks. The admin account usually needs no mailbox, so it needs no Microsoft 365 licence, and Conditional Access can demand stronger sign-in for it. Use it from a trusted device and sign out when done.\n\nSome organisations let an outside IT provider manage the tenant. Microsoft's Granular Delegated Admin Privileges (GDAP) lets a partner hold specific roles for a fixed time rather than permanent Global Administrator. If a partner relationship exists, review it under Partner relationships in the Microsoft 365 admin center, and remove any you do not recognise.",
        bullets: ["Daily account: mail, Teams, web browsing", "Admin account: admin portals only, no mailbox", "Name admin accounts so they stand out in logs", "Partners: prefer GDAP with time limits"],
      },
      {
        heading: "Emergency access accounts done properly",
        body: "Microsoft recommends at least two emergency access accounts. Make them cloud-only on the .onmicrosoft.com domain, so a DNS or federation outage cannot block them. Give them a permanent Global Administrator assignment, not an eligible one, so no extra activation step can fail.\n\nBecause Microsoft now requires MFA for admin portals, protect these accounts with a phishing-resistant method such as a FIDO2 passkey or certificate-based authentication, kept in a safe place by different people. Exclude at least one from Conditional Access policies that could lock it out, and document why. Then set an alert on any sign-in by these accounts, for example a Log Analytics alert on the sign-in logs, and test them every few months.",
        bullets: ["Two or more accounts, cloud-only", "Permanent Global Administrator", "Passkey or certificate, stored securely", "Alert on every sign-in; test on a schedule"],
      },
      {
        heading: "Checking which licences you have",
        body: "Many features depend on licences, so check before you design. In the Microsoft 365 admin center, Billing then Licenses (or Your products) lists each subscription and how many seats are assigned. In the Entra admin center, the Overview page shows the tenant's Entra edition, such as Free, P1 or P2. With Graph PowerShell, Get-MgSubscribedSku lists each SKU part number and the seats used.\n\nRead SKU names carefully. SPB is Microsoft 365 Business Premium, ENTERPRISEPREMIUM is Office 365 E5, and SPE_E5 is Microsoft 365 E5. The service plans inside each SKU tell you whether it includes AAD_PREMIUM (P1) or AAD_PREMIUM_P2.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Everyday account vs admin account vs emergency account",
        columns: [
          { title: "Everyday", points: ["anna@contoso.com", "Licensed with mailbox", "No admin roles", "Normal MFA"] },
          { title: "Admin", points: ["adm-anna@contoso.onmicrosoft.com", "Usually no licence", "Narrow roles, ideally eligible", "Strong MFA, trusted device"] },
          { title: "Emergency", points: ["Cloud-only .onmicrosoft.com", "Permanent Global Administrator", "Passkey or certificate in a safe", "Alert on every use"] },
        ],
      },
    ],
    examples: [
      {
        title: "Verifying contoso-lab.example step by step",
        explanation: "Prerequisites: a lab tenant, a domain you own and access to its DNS. Step 1: in Entra, Domain names, add contoso-lab.example. Step 2: copy the TXT value. Step 3: create the TXT record at the zone apex (host @) with a TTL of 3600. Step 4: query DNS until the value appears. Step 5: select Verify. Expected evidence: Status shows Verified. Rollback: remove the domain in Entra (only possible when no users, groups or apps use it), then delete the DNS record.",
        code: {
          lang: "bash",
          code: "# check that the TXT record is visible before clicking Verify\ndig +short TXT contoso-lab.example\n# expected output includes:\n# \"MS=ms12345678\"\n\n# Windows alternative\nnslookup -type=TXT contoso-lab.example",
        },
      },
      {
        title: "Creating an emergency access account in a lab",
        explanation: "Step 1: create the user breakglass1@contoso.onmicrosoft.com with a long random password stored in a sealed record. Step 2: assign Global Administrator as an active, permanent assignment. Step 3: sign in once, register a FIDO2 passkey, and store the key securely. Step 4: exclude the account from your lab Conditional Access policies and note why. Step 5: confirm a sign-in shows up in the sign-in logs and triggers your alert. Repeat for breakglass2. Cleanup in a lab: delete the accounts when the tenant expires.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"User.ReadWrite.All\"\n$pw = @{ Password = \"<long-random-value>\"; ForceChangePasswordNextSignIn = $false }\nNew-MgUser -DisplayName \"Emergency access 1\" `\n  -UserPrincipalName \"breakglass1@contoso.onmicrosoft.com\" `\n  -MailNickname \"breakglass1\" -AccountEnabled `\n  -PasswordProfile $pw\n# Assign Global Administrator in Entra: Roles and admins, Global Administrator, Add assignments",
        },
      },
    ],
    cheatSheet: [
      "Never practise in production; use a trial, a qualifying developer sandbox or a free tenant.",
      "Domain proof: add the MS=ms######## TXT record, then select Verify.",
      "Admins: separate admin account, no mailbox, strong MFA, trusted device.",
      "Keep at least two cloud-only emergency Global Administrators on .onmicrosoft.com.",
      "Protect emergency accounts with a passkey or certificate; alert on every sign-in.",
      "Licences: Microsoft 365 admin center, Billing, Licenses; or Get-MgSubscribedSku.",
      "Entra ID P1: Conditional Access, dynamic groups. P2: PIM, ID Protection.",
    ],
    quiz: [
      {
        q: "Why should emergency access accounts use the .onmicrosoft.com domain?",
        options: ["It is cheaper", "It cannot depend on your DNS or a federation service", "Only that domain can hold Global Administrator", "It hides the account from sign-in logs"],
        answer: 1,
        why: "The initial domain is managed by Microsoft, so outages in your DNS or federation cannot stop these accounts signing in.",
      },
      {
        q: "Which DNS record type does Entra most often ask for to verify a domain?",
        options: ["CNAME", "A", "SRV", "TXT"],
        answer: 3,
        why: "Entra provides a TXT value such as MS=ms12345678; an MX record is offered as an alternative.",
      },
      {
        q: "An admin reads mail and approves invoices with the same account that holds User Administrator. What is the main risk?",
        options: ["A phishing email can capture an account that holds admin rights", "The mailbox will run out of space", "Licences will be counted twice", "Sign-in logs stop working"],
        answer: 0,
        why: "Everyday activity is where phishing happens, so keeping admin rights on a separate account limits the damage.",
      },
      {
        q: "Which licence tier do you need for Privileged Identity Management?",
        options: ["Entra ID Free", "Entra ID P1", "Entra ID P2 or Entra ID Governance", "Any Office 365 plan"],
        answer: 2,
        why: "PIM is part of Entra ID P2 and Entra ID Governance, which E5 plans include.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write down the three accounts a lab administrator called Ben should have, with a sample name and purpose for each.",
        hint: "Daily work, admin work, and the spare key.",
        solution: "ben@contoso.com: daily mail, Teams and browsing, no admin roles.\nadm-ben@contoso.onmicrosoft.com: admin portals only, narrow roles.\nbreakglass1@contoso.onmicrosoft.com: shared emergency Global Administrator, kept sealed.",
      },
      {
        level: "medium",
        task: "Your lab tenant shows SPB with 25 seats. List three features you can practise and one you cannot, and say why.",
        hint: "SPB is Microsoft 365 Business Premium. Which Entra tier does it include?",
        solution: "SPB = Microsoft 365 Business Premium, which includes Entra ID P1 and Intune.\nCan practise: Conditional Access, dynamic groups, Intune compliance policies.\nCannot practise: PIM, because it needs Entra ID P2 or Entra ID Governance.\nOption: add an E5 or Entra ID P2 trial, or use the design-only PIM lab.",
      },
      {
        level: "hard",
        task: "Write a one-page emergency access runbook: who holds the credentials, how the accounts are protected, how use is detected, how often they are tested, and what to do after use.",
        hint: "Think of a fire alarm: who has the key, what rings when it is used, and how you reset afterwards.",
        solution: "Accounts: breakglass1 and breakglass2 on contoso.onmicrosoft.com, cloud-only.\nRoles: permanent Global Administrator.\nProtection: FIDO2 passkeys, each held by a different named person in a safe.\nPolicy: excluded from lockout-prone CA policies, recorded in the CA register.\nDetection: alert on any sign-in to the security mailbox and on-call phone.\nTesting: sign in every 90 days, record date and tester.\nAfter use: review logs, rotate the password, re-register keys if exposed, write an incident note.",
      },
    ],
    faq: [
      { q: "Can I get a free Microsoft 365 tenant for practice?", a: "Sometimes. The Developer Program sandbox is free for qualifying members, and trials are free for a limited time. A free Azure account gives a free Entra tenant without Microsoft 365 services." },
      { q: "Do I need to own a domain for the labs?", a: "No. You can do almost every lab with the .onmicrosoft.com domain. A cheap domain only helps you practise verification and mail DNS records." },
      { q: "Should emergency accounts have MFA?", a: "Yes. Microsoft now enforces MFA for admin portals, so give them a phishing-resistant method such as a FIDO2 passkey or certificate, stored securely." },
      { q: "How many Global Administrators should a tenant have?", a: "As few as possible: Microsoft suggests fewer than five, plus the emergency accounts. Most admin work can use narrower roles." },
    ],
  },

  "entra-foundations/entra-roles-vs-azure-rbac": {
    plain: [
      "In a Microsoft cloud, the question 'is this person an admin?' has no single answer. There are several role systems, each guarding a different set of doors. Mixing them up is how people end up with far more power than they need.",
      "Microsoft Entra roles guard the directory and Microsoft 365 services. A User Administrator can create users and reset passwords. An Exchange Administrator can manage mailboxes. Global Administrator can do nearly everything in the tenant.",
      "Azure RBAC, which stands for role-based access control, guards Azure resources such as virtual machines, storage accounts and databases. Its common roles are Owner, Contributor and Reader, and you choose where they apply: a whole subscription, one resource group or a single resource.",
      "Some services add a third layer of their own. Exchange Online has role groups, and Intune has its own RBAC roles with scope tags. These let you narrow access further inside one service.",
      "The safest habit is to start from the task. Write down what the person must do, find the smallest built-in role that allows it, and record it in a who-can-do-what matrix so anyone can check it later.",
    ],
    deepDive: [
      {
        heading: "Common Entra directory roles",
        body: "Entra has dozens of built-in roles; you will use a small set most of the time. Global Administrator manages everything and can assign any role. Privileged Role Administrator manages role assignments and PIM. User Administrator creates and manages users and groups and resets passwords for non-admins. Helpdesk Administrator and Password Administrator reset passwords for non-admins with fewer other rights. Groups Administrator manages groups and group settings. License Administrator assigns licences. Authentication Administrator manages sign-in methods for non-admins. Conditional Access Administrator manages Conditional Access policies. Security Administrator manages security settings across Microsoft 365. Global Reader sees almost everything a Global Administrator sees, but changes nothing.\n\nThe Entra admin center lists every role under Roles and admins, with a description and the exact permissions each one grants.",
        bullets: ["Everything: Global Administrator", "Role assignments: Privileged Role Administrator", "Users and groups: User Administrator, Groups Administrator", "Passwords: Helpdesk or Password Administrator", "Read-only audit: Global Reader"],
      },
      {
        heading: "How Azure RBAC differs",
        body: "Azure RBAC answers a different question: who can do what to which Azure resource. A role assignment has three parts: a security principal (user, group, service principal or managed identity), a role definition (Owner, Contributor, Reader, User Access Administrator or a specific role such as Virtual Machine Contributor), and a scope. Scopes nest: management group, subscription, resource group, resource. An assignment at a higher scope is inherited by everything below it.\n\nThe two systems meet in one place. A Global Administrator can switch on Access management for Azure resources in the tenant properties, which grants them User Access Administrator at the root scope of every subscription. That is why Global Administrator must be treated as powerful over Azure too, and why the toggle should be switched off again after use.",
        visual: {
          type: "tree",
          title: "Azure RBAC scope inheritance",
          root: "Management group: Contoso",
          children: [
            { label: "Subscription: Production", children: ["Resource group: rg-web", "Resource group: rg-data"] },
            { label: "Subscription: Lab", children: ["Resource group: rg-sandbox", "Reader here sees only rg-sandbox"] },
          ],
        },
      },
      {
        heading: "Workload and service-native roles",
        body: "Each Microsoft 365 workload has an Entra role that grants full admin rights inside that service: Exchange Administrator, SharePoint Administrator, Teams Administrator and Intune Administrator. These are tenant-wide within their service.\n\nSome services go further with their own role models. Exchange Online uses role groups such as Organization Management, Recipient Management and Help Desk, managed in the Exchange admin center under Roles. Intune has its own RBAC with roles such as Help Desk Operator and Read Only Operator, plus scope tags and groups that limit which devices an admin can see. Defender XDR and Purview also offer their own role assignments. When you review who has access, include these service-native roles, not just Entra roles.",
        bullets: ["Exchange: role groups, for example Recipient Management", "Intune: RBAC roles plus scope tags", "Defender and Purview: own role assignment pages", "Review all layers in access reviews"],
      },
      {
        heading: "Building a who-can-do-what matrix",
        body: "A role matrix is a table. Rows are tasks or personas, columns are the systems they touch, and each cell names the least privileged role, the scope, and whether the assignment is permanent or eligible. For example: help desk, reset non-admin passwords, Helpdesk Administrator, scoped to the London administrative unit, eligible. Cloud team, deploy web apps, Contributor on rg-web, permanent. Mail team, create shared mailboxes, Exchange Recipient Management, permanent.\n\nUse Microsoft's page of least privileged roles by task to fill each cell. Review the matrix when people join, move or leave, and compare it with the actual assignments under Roles and admins and in each Azure scope. Any gap between plan and reality is a finding.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Who can change what",
        columns: [
          { title: "Global Administrator", points: ["Users, groups, apps", "Every Microsoft 365 service", "Can grant itself Azure access", "Keep to a few people"] },
          { title: "User Administrator", points: ["Create and edit users", "Manage groups", "Reset non-admin passwords", "No mailbox or Azure rights"] },
          { title: "Azure Contributor", points: ["Create and change Azure resources", "Only within its scope", "Cannot grant access to others", "No Entra or Microsoft 365 rights"] },
        ],
      },
    ],
    examples: [
      {
        title: "Picking roles for a small IT team",
        explanation: "Contoso has four IT staff. Priya runs identity: User Administrator and Groups Administrator, with Global Administrator only as an eligible role. Tom handles mail: Exchange Recipient Management role group, because he only creates mailboxes and distribution lists. Lena manages laptops: Intune Administrator, or an Intune RBAC role scoped to the London devices. Sam deploys web apps: Contributor on rg-web in Azure, with no Entra role at all. The matrix shows that nobody needs permanent Global Administrator, and only the two emergency accounts hold it.",
      },
      {
        title: "Listing who holds which Entra role",
        explanation: "To check reality against the matrix, list active role assignments with Graph PowerShell. Connect with read-only scopes, read every assignment, and resolve role and user names. Expected evidence: a table of role names and user principal names. Anyone holding a role that is not in the matrix is a finding to review. Azure assignments are listed separately with az role assignment list in the Azure CLI.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"RoleManagement.Read.Directory\",\"User.Read.All\"\n$roles = Get-MgRoleManagementDirectoryRoleDefinition -All\nGet-MgRoleManagementDirectoryRoleAssignment -All | ForEach-Object {\n  $role = $roles | Where-Object Id -eq $_.RoleDefinitionId\n  $user = Get-MgUser -UserId $_.PrincipalId -ErrorAction SilentlyContinue\n  [pscustomobject]@{\n    Role  = $role.DisplayName\n    User  = $user.UserPrincipalName\n    Scope = $_.DirectoryScopeId\n  }\n} | Sort-Object Role | Format-Table",
        },
      },
    ],
    cheatSheet: [
      "Entra roles: directory and Microsoft 365. Azure RBAC: Azure resources. Separate systems.",
      "Azure RBAC = principal + role + scope; scopes inherit downwards.",
      "Global Administrator can elevate to User Access Administrator over all Azure subscriptions.",
      "Read-only auditing: Global Reader in Entra, Reader in Azure.",
      "Exchange role groups and Intune RBAC add finer, service-native control.",
      "Microsoft suggests fewer than five Global Administrators.",
      "Pick roles by task: check the least privileged roles by task page.",
    ],
    quiz: [
      {
        q: "Sam is Owner of an Azure subscription. Can Sam reset Anna's password in Entra ID?",
        options: ["Yes, Owner includes all tenant rights", "Only if Anna has an Azure resource", "No, Azure roles do not grant Entra directory rights", "Yes, but only with MFA"],
        answer: 2,
        why: "Azure RBAC and Entra roles are separate systems; Owner applies only to Azure resources in its scope.",
      },
      {
        q: "Which role suits an auditor who must review tenant settings without changing them?",
        options: ["Global Reader", "Security Administrator", "User Administrator", "Contributor"],
        answer: 0,
        why: "Global Reader can read most settings a Global Administrator can see but cannot change them.",
      },
      {
        q: "An assignment of Reader at a resource group gives access to what?",
        options: ["The whole subscription", "That resource group and everything inside it", "Only resources created after the assignment", "All Microsoft 365 data"],
        answer: 1,
        why: "Azure RBAC assignments are inherited by every resource below the chosen scope.",
      },
      {
        q: "Tom only creates shared mailboxes and distribution lists. What is the least privileged fit?",
        options: ["Global Administrator", "Exchange Administrator", "Exchange Recipient Management role group", "SharePoint Administrator"],
        answer: 2,
        why: "Recipient Management covers creating and managing mail recipients without full Exchange admin rights.",
      },
      {
        q: "Why is Global Administrator powerful over Azure as well as Microsoft 365?",
        options: ["It is automatically Owner of every subscription", "It can elevate itself to User Access Administrator at root scope", "Azure uses Entra roles for every resource", "It is not; the two never connect"],
        answer: 1,
        why: "The Access management for Azure resources setting lets a Global Administrator grant itself User Access Administrator at root.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each task, name the role system (Entra, Azure RBAC or service-native): create a user; restart a VM; give a user Send As on a shared mailbox; assign an Intune compliance policy to London devices only.",
        hint: "Is the thing a directory object, an Azure resource or something inside one service?",
        solution: "Create a user: Entra role (User Administrator).\nRestart a VM: Azure RBAC (Virtual Machine Contributor at the VM or group).\nSend As on a mailbox: Exchange (Recipient Management or Exchange Administrator).\nLondon-only Intune policy: Intune RBAC with a scope tag.",
      },
      {
        level: "medium",
        task: "Build a role matrix for four personas at Fabrikam: help desk, identity lead, mail admin and cloud developer. Give role, scope and permanent or eligible.",
        hint: "Start from tasks. Only the identity lead might ever need Global Administrator, and then only as eligible.",
        solution: "Persona | Role | Scope | Type\nHelp desk | Helpdesk Administrator | Administrative unit: Staff | Eligible\nIdentity lead | User Administrator; Global Administrator | Tenant | Permanent; Eligible\nMail admin | Exchange Recipient Management | Exchange org | Permanent\nCloud developer | Contributor | Resource group rg-dev | Permanent\nEmergency | Global Administrator | Tenant | Permanent (two accounts)",
      },
      {
        level: "hard",
        task: "Using synthetic data or a lab tenant, export all active Entra role assignments and compare them with your matrix. Report any assignment not in the matrix and propose a fix.",
        hint: "Use the Graph PowerShell listing from the worked example, export to CSV and compare row by row.",
        solution: "Run the listing script and pipe to Export-Csv roles-actual.csv.\nLoad the matrix as roles-planned.csv with Role and User columns.\nCompare-Object (Import-Csv roles-actual.csv) (Import-Csv roles-planned.csv) -Property Role,User\n'<=' rows are unplanned assignments: findings.\nExample finding: dev1 holds Global Administrator.\nFix: replace with Application Administrator as eligible, remove Global Administrator, record the change.",
      },
    ],
    faq: [
      { q: "Is Global Administrator the same as Azure Owner?", a: "No. Global Administrator controls the tenant and Microsoft 365; Owner controls Azure resources at a scope. A Global Administrator can elevate into Azure access, which is why it must be guarded." },
      { q: "Can I create my own Entra roles?", a: "Yes, custom Entra roles exist for some permissions, such as app and user management, and need Entra ID P1. Most teams manage well with built-in roles." },
      { q: "Where do I find which role can do a task?", a: "Microsoft publishes a page called least privileged roles by task. Search it for the task, then check the role's permissions under Roles and admins." },
    ],
  },
};

export default extra;
