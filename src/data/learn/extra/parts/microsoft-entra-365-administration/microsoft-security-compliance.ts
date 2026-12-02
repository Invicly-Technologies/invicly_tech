import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "microsoft-security-compliance/microsoft-defender-basics": {
    plain: [
      "Microsoft Defender is not one tool. It is a set of security products that each watch a different part of a company. Defender for Office 365 checks email, attachments and links. Defender for Endpoint watches laptops and servers. Other members watch on-premises Active Directory and cloud apps. Each product can raise an alert when it sees something bad.",
      "Microsoft Defender XDR is the place where these alerts meet. XDR stands for extended detection and response. It lives in the Defender portal at security.microsoft.com. It groups alerts that belong to the same attack into one incident, so a phishing email, a click and a strange process on the laptop show up as one story.",
      "Triage means sorting. When an alert arrives you ask four questions. Is it real? Who and what is affected? Is it still happening? Who needs to act? You answer with evidence from the portal, not with a guess based on the alert title.",
      "Most admins do not fix every alert themselves. A common job is to contain the obvious, write down what you found and hand the case to a security team or a partner. A good handover saves hours, because the next person does not have to repeat your checks.",
      "Defender features depend on licences. Microsoft 365 Business Premium includes Defender for Office 365 Plan 1 and Defender for Business, while E5 includes Plan 2 products. If you have no licence, you can still practise the triage method with a synthetic alert, as shown below.",
    ],
    deepDive: [
      {
        heading: "Defender for Office 365: the mail and collaboration layer",
        body: "Exchange Online Protection, which every Exchange Online tenant has, already filters spam and known malware. Defender for Office 365 adds more. Plan 1 adds Safe Attachments, which opens files in a sandbox before delivery, Safe Links, which checks a URL when the user clicks it, and stronger anti-phishing with impersonation protection. Plan 2 adds investigation tools: Threat Explorer, automated investigation and response, and attack simulation training.\n\nFor triage this means you can answer: who received this message, did anyone click, and was the message removed after delivery. Zero-hour auto purge (ZAP) can move a message out of inboxes after delivery when its verdict changes, which is why you often see a delivered message later marked as removed.",
        bullets: ["EOP: baseline spam and malware filtering", "Plan 1: Safe Attachments, Safe Links, anti-phishing", "Plan 2: Threat Explorer, automated investigation, attack simulation", "ZAP removes mail after delivery when the verdict changes"],
      },
      {
        heading: "Defender for Endpoint: the device layer",
        body: "Defender for Endpoint uses a sensor built into Windows, and an agent on macOS, Linux, iOS and Android. Devices are onboarded, often through Intune, and then send signals about processes, files, network connections and registry changes. Plan 1 gives next-generation antivirus, attack surface reduction rules and manual response actions. Plan 2 adds endpoint detection and response (EDR), the device timeline, automated investigation and advanced hunting.\n\nResponse actions include isolating a device from the network while keeping its connection to Defender, running an antivirus scan, collecting an investigation package and restricting app execution. Isolation is powerful: it can stop an attack but it also stops a person working. Agree in advance who may isolate which devices, especially servers.",
        visual: {
          type: "compare",
          title: "Defender for Endpoint Plan 1 and Plan 2",
          columns: [
            { title: "Plan 1", points: ["Next-generation antivirus", "Attack surface reduction rules", "Manual response actions", "Central management and reports"] },
            { title: "Plan 2", points: ["Everything in Plan 1", "EDR alerts and device timeline", "Automated investigation", "Advanced hunting with KQL"] },
          ],
        },
      },
      {
        heading: "Reading an incident in Defender XDR",
        body: "Open Incidents and alerts, then Incidents. Each incident has a severity, a status, an assigned person and a classification. Inside it, the Attack story shows the alerts in time order, and the Assets tabs list affected users, mailboxes and devices. The Evidence and response tab lists files, URLs, processes and emails with their verdicts and any automatic actions.\n\nWork top to bottom. Assign the incident to yourself so nobody duplicates work. Read the first alert to learn the entry point. Check every affected asset, not just the one in the title. Then set a classification: true positive, informational or expected activity, or false positive. Your notes in the incident comments become the audit trail for what you decided and why.",
        bullets: ["Assign before you investigate", "Start from the earliest alert", "Check all assets, not only the title", "Classify and comment before closing"],
      },
      {
        heading: "Escalation and roles",
        body: "Defender XDR supports Microsoft Defender XDR unified role-based access control, where you build custom roles with permissions such as security operations read or response actions, scoped to data sources. Older tenants may still use Entra roles such as Security Reader, Security Operator and Security Administrator. Use the narrowest role: a help-desk analyst who only reads alerts should not be able to release quarantined mail or isolate devices.\n\nEscalate when impact is unclear, when a privileged account or a server is involved, when data may have left the company, or when the needed action is beyond your role. An escalation is not a failure. It is a decision recorded with evidence. Include the incident ID, a one-line summary, the timeline in UTC, affected assets, actions taken, what you did not check and a suggested next step.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Phishing alert escalation at Contoso",
        actors: ["Defender XDR", "Help-desk admin", "Security team", "User"],
        messages: [
          { from: 0, to: 1, label: "Incident: phish delivered to 12 users, 1 click" },
          { from: 1, to: 0, label: "Hunt recipients, confirm ZAP removed 11 copies" },
          { from: 1, to: 3, label: "Ask the user who clicked what happened next" },
          { from: 3, to: 1, label: "Entered password on a fake page" },
          { from: 1, to: 2, label: "Escalate: possible credential theft, evidence attached" },
          { from: 2, to: 1, label: "Revoke sessions, reset password, watch sign-ins" },
        ],
      },
    ],
    examples: [
      {
        title: "Triage a synthetic malicious-attachment alert",
        explanation: "Lab or tenant-free. Prerequisites: a lab tenant with a Defender trial, or the synthetic record below. Step 1: read the alert: Safe Attachments detected malware in invoice-4471.docm sent to amir@contoso.example at 08:12 UTC. Step 2: scope it with advanced hunting or the record list: three recipients, all blocked, none delivered. Step 3: check the sender: an external domain seen for the first time. Step 4: classify as true positive, threat blocked. Step 5: add the sender to the tenant block list only if your process allows, and note it. Evidence expected: delivery action Blocked for all recipients. Cleanup: none, because nothing reached inboxes.",
        code: {
          lang: "json",
          code: "{\n  \"alertId\": \"da-000123\",\n  \"title\": \"Email messages containing malicious file removed after delivery\",\n  \"severity\": \"medium\",\n  \"source\": \"Defender for Office 365\",\n  \"timeUtc\": \"2026-11-20T08:12:44Z\",\n  \"sender\": \"accounts@fabrikam-billing.example\",\n  \"recipients\": [\"amir@contoso.example\", \"lee@contoso.example\", \"ola@contoso.example\"],\n  \"attachment\": \"invoice-4471.docm\",\n  \"deliveryAction\": \"Blocked\"\n}",
        },
      },
      {
        title: "Decide whether to isolate a laptop",
        explanation: "Defender for Endpoint raises a high-severity alert on LT-0219: an Office process started PowerShell with an encoded command. Step 1: open the device timeline and confirm the process chain: winword.exe then powershell.exe then a connection to an unknown IP. Step 2: check other devices for the same file hash with advanced hunting. Step 3: the laptop belongs to a single user and is not a server, so your runbook allows isolation; isolate it and tell the user. Step 4: escalate to the security team with the hash, IP and timeline. Rollback: release from isolation in the device page once the security team clears it.",
        code: {
          lang: "kql",
          code: "DeviceProcessEvents\n| where Timestamp > ago(1d)\n| where InitiatingProcessFileName =~ \"winword.exe\"\n| where FileName =~ \"powershell.exe\"\n| project Timestamp, DeviceName, AccountName, ProcessCommandLine, SHA256\n| order by Timestamp asc",
        },
      },
    ],
    cheatSheet: [
      "Defender portal: security.microsoft.com, then Incidents and alerts.",
      "Defender for Office 365 = mail, links, attachments, Teams. Defender for Endpoint = devices.",
      "Plan 2 adds Threat Explorer (Office 365) and EDR plus advanced hunting (Endpoint).",
      "Incident = related alerts grouped into one story; triage the incident, not each alert.",
      "Classify: true positive, informational or expected activity, or false positive.",
      "Write all times in UTC in notes and escalations.",
      "Isolation keeps the device connected to Defender but cuts its other network traffic.",
    ],
    quiz: [
      {
        q: "Which feature checks a link at the moment a user clicks it?",
        options: ["Safe Attachments", "Safe Links", "Zero-hour auto purge", "Attack surface reduction"],
        answer: 1,
        why: "Safe Links rewrites and checks URLs at click time; Safe Attachments handles files.",
      },
      {
        q: "An incident shows a phishing email, a click and a suspicious process on a laptop. Why are they together?",
        options: ["The user reported all three", "They have the same severity", "Advanced hunting merged them", "Defender XDR correlated related alerts into one incident"],
        answer: 3,
        why: "Defender XDR groups alerts that share entities and timing into one incident.",
      },
      {
        q: "A delivered message later shows as removed from inboxes. What most likely happened?",
        options: ["The user deleted it", "A retention policy deleted it", "Zero-hour auto purge moved it after the verdict changed", "Safe Links blocked the sender"],
        answer: 2,
        why: "ZAP acts after delivery when Microsoft updates a message's verdict.",
      },
      {
        q: "Which feature needs Defender for Endpoint Plan 2?",
        options: ["Next-generation antivirus", "Attack surface reduction rules", "EDR with the device timeline", "Manual device scans"],
        answer: 2,
        why: "EDR, the device timeline and advanced hunting are Plan 2 capabilities.",
      },
      {
        q: "When should a help-desk admin escalate rather than close?",
        options: ["When the alert severity is low", "When a privileged account may be involved", "When the user is on leave", "When the alert is older than a day"],
        answer: 1,
        why: "Privileged accounts, servers and possible data loss need the security team's decision.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "From the synthetic alert JSON in the first example, write a three-line triage note: what, who, and your classification.",
        hint: "Use the sender, the recipients count, the delivery action and UTC time.",
        solution: "What: malicious .docm attachment from accounts@fabrikam-billing.example at 08:12 UTC.\nWho: 3 recipients at contoso.example, none delivered (Blocked).\nClassification: true positive, threat blocked. No user action needed.",
      },
      {
        level: "medium",
        task: "Write an advanced hunting query that lists everyone who clicked a URL containing fabrikam-billing.example in the last 3 days.",
        hint: "Click events are in the UrlClickEvents table.",
        solution: "UrlClickEvents\n| where Timestamp > ago(3d)\n| where Url has \"fabrikam-billing.example\"\n| project Timestamp, AccountUpn, Url, ActionType, IsClickedThrough\n| order by Timestamp asc",
      },
      {
        level: "hard",
        task: "Write an escalation template for a possible credential theft incident, with the fields the security team needs.",
        hint: "Think about what they would otherwise have to ask you.",
        solution: "Incident ID and link\nOne-line summary\nTimeline (UTC): delivery, click, credential entry, first odd sign-in\nAffected users, devices, mailboxes\nEvidence: message ID, URL, IPs, sign-in log IDs\nActions taken and by whom (for example sessions revoked 10:05)\nNot yet checked (for example inbox rules, OAuth consents)\nSuggested next step and urgency",
      },
    ],
    faq: [
      { q: "Is Microsoft Defender XDR the same as Microsoft Defender Antivirus?", a: "No. Defender Antivirus is the antivirus built into Windows. Defender XDR is the portal and engine that correlates signals from several Defender products into incidents." },
      { q: "Can I learn Defender without paying?", a: "Microsoft offers time-limited trials for Defender products in a lab tenant. Without one, you can practise triage with synthetic alert records and the KQL examples on this page." },
      { q: "Who should be allowed to isolate devices?", a: "Only roles your runbook names, usually the security team or trained admins. Servers and shared devices often need a business owner's agreement first." },
      { q: "Should I close an alert that Defender already remediated?", a: "Check the scope first. If all copies were removed and nobody interacted with the threat, classify it and close it with a note." },
    ],
  },

  "microsoft-security-compliance/microsoft-purview-basics": {
    plain: [
      "Microsoft Purview is where Microsoft 365 keeps its data protection and compliance tools. It is reached at purview.microsoft.com. The tools look similar at first because they all deal with documents and email, but each answers a different question.",
      "A sensitivity label says how secret something is, like a Confidential stamp. It can also protect the file, for example by encrypting it so only staff can open it. Data loss prevention, or DLP, watches for sensitive data such as card numbers and warns or blocks when someone tries to share it in a risky way.",
      "Retention decides how long content is kept. A policy might say: keep finance records for seven years, then delete them. Audit records who did what, such as who shared a file or changed a mailbox. eDiscovery lets legal teams search, hold and export content for a case.",
      "People often think retention is a backup. It is not. Retention keeps copies so they can be found in a compliance search. It does not give you a quick button to put a whole site or mailbox back the way it was last Tuesday.",
      "Many Purview features need Microsoft 365 E3, E5 or add-on licences, and automatic labelling or longer audit retention need more. If you have no tenant, you can design policies on paper and test them against the synthetic records in the examples.",
    ],
    deepDive: [
      {
        heading: "Sensitivity labels: classify, then protect",
        body: "Labels are created in Purview and published to users through a label policy. A label can add a header, footer or watermark, apply encryption with chosen permissions, and, when enabled for containers, set privacy and sharing rules on Teams, Microsoft 365 groups and SharePoint sites. Users can apply labels by hand, a policy can set a default label, and with the right licence Purview can apply labels automatically when it finds sensitive information.\n\nEncryption is the part that breaks things. An encrypted file can only be opened by people the label allows, and some services and older apps cannot read encrypted content. Pilot with a small group, include a shared mailbox and an external partner in the test, and keep a simple label list: users stop reading after about five choices.",
        bullets: ["Example labels: Public, General, Confidential, Highly confidential", "Publish through a label policy to a pilot group first", "Encryption follows the file outside the company", "Container labels govern sites and teams, not the files inside"],
      },
      {
        heading: "DLP: detect, then decide",
        body: "A DLP policy has locations (Exchange, SharePoint, OneDrive, Teams chat, and Windows or macOS devices when onboarded), conditions (content contains a sensitive information type or a label, shared outside the organisation) and actions (log, show a policy tip, block, block with override). Sensitive information types match patterns plus checks, such as a credit card number with a valid checksum near words like card.\n\nRoll out in stages. Run the policy in simulation mode and read the matches. Tune false positives, such as test card numbers in a developer site. Then turn on policy tips so users learn. Only then block, and allow an override with a business reason for teams that truly need it. Every stage leaves alerts and activity you can review.",
        visual: {
          type: "flow",
          title: "Safe DLP rollout",
          steps: [
            { label: "Simulate", detail: "Policy runs, nothing is shown to users" },
            { label: "Tune", detail: "Remove false positives, adjust counts" },
            { label: "Tips", detail: "Users see warnings, nothing blocked" },
            { label: "Block with override", detail: "Business reason is recorded" },
            { label: "Review", detail: "Weekly look at matches and overrides" },
          ],
        },
      },
      {
        heading: "Retention, holds and why retention is not backup",
        body: "Retention policies apply to whole locations, such as all mailboxes. Retention labels apply to single items and can start counting from creation, last change or an event such as a contract ending. When retention is set to keep, a user can still delete or edit an item, but Purview silently keeps a copy: in the Recoverable Items folder for mail, and in the Preservation Hold library for SharePoint and OneDrive.\n\nThose copies are for compliance search and eDiscovery. They are not organised for restore, do not keep folder structure in a friendly way, and you cannot roll a site back to a point in time with them. For recovery use the native tools, such as OneDrive Restore, SharePoint site restore from the recycle bin, or Microsoft 365 Backup or a third-party backup product. Write both into your data plan.",
        bullets: ["Retain-then-delete is common for records", "Holds win over deletion", "Retention copies are found by search, not restored by date", "Backup is a separate product decision"],
      },
      {
        heading: "Audit and eDiscovery in practice",
        body: "Audit must be on for the unified audit log to record events; it is on by default in most tenants, but check. Audit Standard keeps records for 180 days. Audit Premium, part of E5 or add-ons, keeps many records for one year and can keep them up to ten years with an add-on, and records more detailed events such as mail items accessed.\n\neDiscovery works in cases. A case has members, holds on chosen mailboxes and sites, searches with keyword and date conditions, and exports. Only people with eDiscovery roles can create cases or see results, and those roles are powerful because they reveal content across the company. Keep membership small and review it.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Purview controls by job",
        root: "Microsoft Purview",
        children: [
          { label: "Information protection", children: ["Sensitivity labels", "Label policies", "Auto-labelling"] },
          { label: "Data loss prevention", children: ["Locations", "Sensitive information types", "Actions and overrides"] },
          { label: "Data lifecycle", children: ["Retention policies", "Retention labels", "Holds"] },
          { label: "Investigation", children: ["Audit", "eDiscovery cases", "Content search"] },
        ],
      },
    ],
    examples: [
      {
        title: "Design a policy set for a fictional contract flow",
        explanation: "Design-only, no tenant needed. Contoso sales store contracts in a Contracts site. Step 1: label: Confidential, encrypted for all Contoso staff, header 'Confidential'. Step 2: DLP: in Exchange and SharePoint, if content has the Confidential label and is shared externally, show a policy tip and require an override reason. Step 3: retention label 'Contract record': keep seven years from contract end, then review before deletion. Step 4: audit: confirm audit is on so shares and downloads are recorded. Step 5: eDiscovery: legal team only. Evidence to expect in a lab: the policy tip in Outlook and a DLP alert listing the override reason.",
      },
      {
        title: "Search the audit log for external sharing",
        explanation: "A manager asks who shared the Q4 pricing file outside the company last week. Prerequisites: the Audit Logs or View-Only Audit Logs role. Step 1: in Purview, open Audit, set the date range and activities such as sharing invitation created and anonymous link created. Step 2: filter on the file name. Step 3: export results. In PowerShell, use Search-UnifiedAuditLog as below. Evidence: records with the user, the target and the time. Note that Search-UnifiedAuditLog returns up to 5,000 records per call, so narrow the window.",
        code: {
          lang: "powershell",
          code: "Connect-ExchangeOnline\n$r = Search-UnifiedAuditLog -StartDate \"2026-11-16\" -EndDate \"2026-11-23\" `\n  -Operations SharingInvitationCreated,AnonymousLinkCreated `\n  -ObjectIds \"https://contoso.sharepoint.com/sites/Sales/Shared Documents/Q4-pricing.xlsx\" `\n  -ResultSize 5000\n$r | Select-Object CreationDate, UserIds, Operations | Format-Table",
        },
      },
    ],
    cheatSheet: [
      "Label = how sensitive; DLP = may it leave; retention = how long; audit = who did it; eDiscovery = find and hold.",
      "Purview portal: purview.microsoft.com.",
      "Roll out DLP: simulate, tune, tips, block with override, review.",
      "Retained copies: Recoverable Items for mail, Preservation Hold library for SharePoint and OneDrive.",
      "Holds beat deletion; release the hold when the case ends.",
      "Audit Standard keeps 180 days; Audit Premium keeps longer.",
      "Retention is not backup; plan restore separately.",
    ],
    quiz: [
      {
        q: "Which control can encrypt a document so only staff can open it, even after it leaves the company?",
        options: ["A sensitivity label", "A DLP policy", "A retention label", "An eDiscovery hold"],
        answer: 0,
        why: "Labels can apply encryption that travels with the file.",
      },
      {
        q: "A retention policy keeps mail for seven years. A user deletes an email. What happens?",
        options: ["It is gone forever", "The delete is blocked", "A copy is kept in Recoverable Items for compliance search", "It is moved to the user's archive"],
        answer: 2,
        why: "Users can delete, but retention keeps a hidden copy until the period ends.",
      },
      {
        q: "What is the safest first step for a new DLP policy?",
        options: ["Block all external sharing", "Turn on override for all users", "Apply it only to admins", "Run it in simulation mode and review matches"],
        answer: 3,
        why: "Simulation shows what would match without disrupting work.",
      },
      {
        q: "Why is retention not a backup?",
        options: ["It only covers email", "It cannot be applied to OneDrive", "It keeps copies for search, not for point-in-time restore", "It deletes data after 30 days"],
        answer: 2,
        why: "Retention serves compliance; restore needs native restore tools or a backup product.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each need, name the Purview control: stop card numbers in mail to outsiders; keep invoices seven years; find all mail about Project Falcon for a lawyer.",
        hint: "DLP, retention, eDiscovery, in some order.",
        solution: "Card numbers to outsiders: DLP policy.\nKeep invoices seven years: retention policy or label.\nProject Falcon mail for a lawyer: eDiscovery case with search and hold.",
      },
      {
        level: "medium",
        task: "Write a four-label taxonomy for a 200-person company, with one line on what each label does.",
        hint: "Keep it short and say which labels encrypt.",
        solution: "Public: no protection, footer 'Public'.\nGeneral: default label, no encryption.\nConfidential: header, encrypted for all staff.\nHighly confidential: encrypted for named groups, no external sharing.",
      },
      {
        level: "hard",
        task: "A user deleted a whole OneDrive folder two days ago and wants it back. Retention keeps OneDrive for 3 years. Explain the best recovery path and the role retention plays.",
        hint: "Think about the recycle bins and OneDrive Restore before compliance copies.",
        solution: "1. Check the user's OneDrive recycle bin, then the second-stage bin.\n2. Or use OneDrive Restore to roll back to a time before the delete (last 30 days).\n3. Retention copies in the Preservation Hold library are for compliance search;\n   use them only as a last resort, via an admin with access.\n4. Record the cause and consider a backup product for larger restores.",
      },
    ],
    faq: [
      { q: "Do sensitivity labels and retention labels conflict?", a: "No. They are different label types. A file can carry one sensitivity label and one retention label at the same time." },
      { q: "Does DLP read my email?", a: "DLP scans content automatically for patterns. Matches and alerts are visible to admins with DLP roles, so those roles should be limited." },
      { q: "Is audit turned on by default?", a: "For most tenants yes, but you should confirm it in Purview Audit or with Get-AdminAuditLogConfig in Exchange Online PowerShell before you need it." },
    ],
  },

  "microsoft-security-compliance/microsoft-admin-monitoring": {
    plain: [
      "When something goes wrong in Microsoft 365, the clues are rarely in one place. A sign-in lives in Entra. A changed mailbox rule lives in the Purview audit log. Whether a laptop was healthy lives in Intune. Whether Microsoft itself was broken lives in service health.",
      "Correlation means lining these clues up into one story. You pick a person and a time window, pull each log for that person and window, and sort everything by time. Shared values such as the user ID, IP address and device ID let you connect the records.",
      "Times trip people up. Portals often show your local time, but exports and APIs use UTC. Pick UTC for your notes and convert everything into it, or events will appear in the wrong order.",
      "Logs contain personal data: names, locations, IP addresses and what people opened. Only collect what the question needs, keep it in a folder with limited access, and write down who handled it. This protects the people involved and makes your findings easier to trust.",
      "If you have no tenant, you can practise with the synthetic CSV records in this article. The method is the same: filter, align, join, conclude.",
    ],
    deepDive: [
      {
        heading: "Know each source and how long it keeps data",
        body: "Entra sign-in logs show interactive and non-interactive sign-ins, service principal sign-ins and managed identity sign-ins, with the Conditional Access result for each. Entra audit logs show changes to users, groups, roles, apps and policies. Both keep 7 days on Entra ID Free and 30 days with P1 or P2; send them to a Log Analytics workspace or storage account with diagnostic settings if you need longer.\n\nThe Purview unified audit log covers workloads: Exchange, SharePoint, OneDrive, Teams, Power Platform and admin actions, kept 180 days on Audit Standard. Intune shows device compliance state and last check-in, and its own audit logs record admin changes. Service health in the Microsoft 365 admin center lists incidents and advisories per service, with history for recent days.",
        bullets: ["Sign-ins: who, where, which app, which policy", "Entra audit: directory changes", "Unified audit: workload actions", "Intune: device state and check-in", "Service health: Microsoft's side"],
      },
      {
        heading: "Joining records without fooling yourself",
        body: "Start with a precise question, such as: did anyone other than Megan use her account on 20 November? Then choose a window a little wider than the event, for example one hour either side. Pull each source for that user and window, normalise times to UTC and put everything in one table with columns for time, source, action, IP, device and correlation ID.\n\nJoin on the strongest key you have. The user object ID is better than a display name. A device ID is better than a device name, which can repeat. IP addresses help but mislead with shared office or VPN addresses and mobile networks. Correlation IDs connect records of the same request within Entra. When two events only match on time, say so in your notes; a coincidence is not proof.",
        visual: {
          type: "flow",
          title: "From question to timeline",
          steps: [
            { label: "Question", detail: "One user, one suspicion, one window" },
            { label: "Collect", detail: "Read-only pulls from each source" },
            { label: "Normalise", detail: "UTC times, same column names" },
            { label: "Join", detail: "Object ID, device ID, IP, correlation ID" },
            { label: "Conclude", detail: "State facts, confidence and gaps" },
          ],
        },
      },
      {
        heading: "Ruling out service incidents first",
        body: "Before you decide a policy broke sign-ins, open Health then Service health in the Microsoft 365 admin center. If there is an active incident for Exchange Online or Microsoft Entra at that time, your users may simply be affected by it. Note the incident ID, such as EX123456, in your timeline. You can also read issues through Microsoft Graph with the service communications API, which needs the ServiceHealth.Read.All permission.\n\nAlso check Message center for planned changes, such as a feature rollout, that may explain new behaviour. Ruling these out early saves you from rolling back a correct policy or blaming a user.",
      },
      {
        heading: "Privacy-aware evidence handling",
        body: "Treat log exports as personal data. Collect only the users, fields and window that answer the question. Store exports in a restricted location, such as a SharePoint library with unique permissions for the incident team, not in email or chat. Record a simple chain of custody: who exported what, when and where it is stored.\n\nShare conclusions, not raw logs, with managers. Redact IP addresses and unrelated users when writing a summary for a wider audience. Agree in advance how long incident evidence is kept, and delete it when that period ends. If an investigation may involve an employee's conduct, involve HR or legal before you look further, because local law may require it.",
        bullets: ["Minimum users, fields and time window", "Restricted storage with named access", "Chain of custody log", "Summaries redact unrelated personal data", "Delete evidence on schedule"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Where to look for each question",
        columns: [
          { title: "Entra logs", points: ["Did the sign-in succeed?", "Which Conditional Access policy applied?", "Who added a user to a role?", "Which app consent was granted?"] },
          { title: "Unified audit log", points: ["Who created an inbox rule?", "Who shared a file externally?", "Who changed a Teams setting?", "Who searched mailboxes?"] },
          { title: "Intune and health", points: ["Was the device compliant?", "When did it last check in?", "Was a Microsoft service degraded?", "Was a change announced?"] },
        ],
      },
    ],
    examples: [
      {
        title: "Build a timeline from synthetic records",
        explanation: "Tenant-free. You have three small CSV extracts for megan@contoso.example on 20 November. Step 1: convert the Intune time from local UTC+1 to UTC. Step 2: sort all rows by time. Step 3: read the story: a sign-in from an unfamiliar IP at 09:14, an inbox rule forwarding mail to an outside address two minutes later from the same IP, and Megan's own compliant laptop last seen at 08:50 from the office IP. Conclusion: the 09:14 session is likely not Megan, with high confidence because IP and timing match the rule creation. Escalate and revoke sessions.",
        code: {
          lang: "text",
          code: "timeUtc,source,action,ip,device\n2026-11-20T08:50Z,Intune,Check-in compliant,198.51.100.20,LT-0102\n2026-11-20T08:52Z,Entra sign-in,Success Outlook MFA,198.51.100.20,LT-0102\n2026-11-20T09:14Z,Entra sign-in,Success OfficeHome,203.0.113.77,(none)\n2026-11-20T09:16Z,Unified audit,New-InboxRule forward to ext,203.0.113.77,(none)\n2026-11-20T09:30Z,Service health,No active incidents,,",
        },
      },
      {
        title: "Ruling out an outage before touching policy",
        explanation: "At 14:00 UTC twenty users report Teams sign-in failures. Step 1: check Service health: an active incident TM654321, users may be unable to sign in to Teams desktop, started 13:40 UTC. Step 2: sample two sign-in logs: errors are on the service side, not Conditional Access failures. Step 3: decide: no policy change; post a status update to staff with the incident ID. Step 4: after Microsoft resolves it, confirm sign-ins succeed. Evidence: incident ID in your notes and successful sign-ins afterwards.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"ServiceHealth.Read.All\"\nGet-MgServiceAnnouncementIssue -Filter \"isResolved eq false\" |\n  Select-Object Id, Service, Title, StartDateTime | Format-Table",
        },
      },
    ],
    cheatSheet: [
      "Write every time in UTC; exports and APIs use UTC.",
      "Entra sign-in and audit logs: 7 days on Free, 30 days with P1 or P2.",
      "Unified audit log: Search-UnifiedAuditLog in Exchange Online PowerShell, 180 days on Audit Standard.",
      "Join on object ID, device ID, correlation ID; treat IP and time as weaker clues.",
      "Check Service health and Message center before changing policy.",
      "Store evidence in restricted storage, log who handled it, delete on schedule.",
    ],
    quiz: [
      {
        q: "A user says someone forwarded their mail outside. Where do you find who created the forwarding rule?",
        options: ["Entra sign-in logs", "Intune device logs", "Purview unified audit log", "Service health"],
        answer: 2,
        why: "Inbox rule changes are Exchange actions recorded in the unified audit log.",
      },
      {
        q: "Which value is the strongest key to join records about one person?",
        options: ["User object ID", "Display name", "Office IP address", "Device name"],
        answer: 0,
        why: "The object ID is unique and does not change when names change.",
      },
      {
        q: "A tenant has Entra ID P1. How far back can you see sign-in logs in the portal?",
        options: ["7 days", "30 days", "90 days", "One year"],
        answer: 1,
        why: "P1 and P2 tenants keep sign-in logs for 30 days unless exported elsewhere.",
      },
      {
        q: "Twenty users cannot sign in to Teams at once. What should you check first?",
        options: ["Service health", "Each user's licence", "DLP policies", "Retention policies"],
        answer: 0,
        why: "A wide, sudden failure often matches a Microsoft service incident.",
      },
      {
        q: "Which is good evidence practice?",
        options: ["Email full log exports to the manager", "Paste logs into a team chat", "Store exports in a restricted library and log access", "Keep evidence forever just in case"],
        answer: 2,
        why: "Restricted storage and a custody log protect privacy and the evidence.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Convert these local times (UTC+2) to UTC: 10:05, 23:40, 00:15 on 3 March.",
        hint: "Subtract two hours and watch the date change.",
        solution: "10:05 UTC+2 = 08:05 UTC on 3 March\n23:40 UTC+2 = 21:40 UTC on 3 March\n00:15 UTC+2 = 22:15 UTC on 2 March",
      },
      {
        level: "medium",
        task: "Write PowerShell that exports one user's Entra directory audit events for one day to a CSV, read-only.",
        hint: "Use Get-MgAuditLogDirectoryAudit and filter on initiatedBy and activityDateTime.",
        solution: "Connect-MgGraph -Scopes \"AuditLog.Read.All\"\n$upn = \"megan@contoso.example\"\n$f = \"initiatedBy/user/userPrincipalName eq '$upn' and activityDateTime ge 2026-11-20T00:00:00Z and activityDateTime lt 2026-11-21T00:00:00Z\"\nGet-MgAuditLogDirectoryAudit -Filter $f -All |\n  Select-Object ActivityDateTime, ActivityDisplayName, Result, CorrelationId |\n  Export-Csv .\\megan-dir-audit.csv -NoTypeInformation",
      },
      {
        level: "hard",
        task: "Write a one-page incident summary outline for managers that is privacy-aware, based on the first example's timeline.",
        hint: "Facts, impact, actions, confidence, no raw personal data of unrelated people.",
        solution: "Title and incident ID; date range in UTC\nWhat happened: one mailbox had a forwarding rule added by an unknown session\nImpact: mail possibly forwarded 09:16 to 10:05 UTC; data owner informed\nActions: sessions revoked, password reset, rule removed, MFA re-registered\nConfidence: high (same IP for sign-in and rule)\nGaps: whether forwarded mail was read externally\nEvidence location: restricted incident library (access: security team)\nNext review date and evidence deletion date",
      },
    ],
    faq: [
      { q: "Why can't I see sign-ins older than a month?", a: "Entra keeps sign-in logs for 30 days with P1 or P2, and 7 days on Free. Set up diagnostic settings to send them to Log Analytics or storage for longer retention." },
      { q: "Is Search-UnifiedAuditLog the only way to search audit records?", a: "No. You can use the Audit page in the Purview portal, which runs searches in the background and lets you export results; PowerShell is handy for repeatable searches." },
      { q: "Do I need permission to look at a colleague's logs?", a: "You need an admin role that grants log access, and many organisations also require a ticket or approval. Follow your policy and involve HR or legal for conduct cases." },
    ],
  },
};

export default extra;
