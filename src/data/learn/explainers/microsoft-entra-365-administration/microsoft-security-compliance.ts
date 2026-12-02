import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "microsoft-security-compliance/microsoft-defender-basics": {
    summary:
      "Microsoft Defender is a family of products: Defender for Office 365 protects mail and collaboration, Defender for Endpoint protects devices, and Microsoft Defender XDR joins their alerts into incidents in one portal. An admin's daily job there is triage: decide whether an alert is real, how far it spread, and who needs to act. Good triage ends with either a documented close or an escalation that carries clear evidence.",
    analogy:
      "Defender XDR is like a building's security desk: the door sensors, cameras and mail-room scanner each raise their own alarms, and the desk groups related alarms into one case so a guard follows one story instead of ten beeps.",
    visuals: [
      {
        type: "tree",
        title: "What each Defender product watches",
        root: "Microsoft Defender XDR",
        children: [
          { label: "Defender for Office 365", children: ["Email and attachments", "Links in mail and Teams", "Phishing and impersonation"] },
          { label: "Defender for Endpoint", children: ["Windows, macOS, Linux, mobile", "Processes and files", "Isolate a device"] },
          { label: "Defender for Identity", children: ["On-premises AD signals", "Lateral movement"] },
          { label: "Defender for Cloud Apps", children: ["SaaS app activity", "Risky OAuth apps"] },
        ],
      },
      {
        type: "flow",
        title: "Triage one alert",
        steps: [
          { label: "Read", detail: "Title, severity, source product, time" },
          { label: "Scope", detail: "Which users, devices, mailboxes" },
          { label: "Classify", detail: "True positive, benign or false positive" },
          { label: "Contain", detail: "Only actions your role allows" },
          { label: "Close or escalate", detail: "With notes and evidence" },
        ],
      },
    ],
    keyPoints: [
      "Defender for Office 365 covers mail, links and attachments; Defender for Endpoint covers devices; Defender XDR correlates both into incidents.",
      "An incident groups related alerts, so triage the incident story, not each alert alone.",
      "Severity is the product's guess; your job is to confirm scope and impact with evidence.",
      "Plans differ: Defender for Office 365 Plan 1 and Plan 2, Defender for Endpoint Plan 1 and Plan 2. Check what the tenant actually has.",
      "Escalate with facts: affected accounts, devices, times in UTC, actions already taken and what you could not check.",
    ],
    terms: [
      { term: "Alert", meaning: "One detection raised by a Defender product, such as a malicious attachment delivered." },
      { term: "Incident", meaning: "A group of related alerts and evidence that Defender XDR treats as one attack story." },
      { term: "True positive", meaning: "The alert correctly flagged real malicious or unwanted activity." },
      { term: "Containment", meaning: "An action that stops spread, such as isolating a device or soft-deleting an email." },
      { term: "Advanced hunting", meaning: "A query tool in the Defender portal that searches raw events with KQL." },
      { term: "Automated investigation", meaning: "A Defender feature that inspects evidence and suggests or takes remediation actions." },
    ],
    example: {
      lang: "kql",
      code: "// Advanced hunting: who received mail from a suspicious sender in the last 7 days\nEmailEvents\n| where Timestamp > ago(7d)\n| where SenderFromAddress == \"billing@fabrikam-invoices.example\"\n| project Timestamp, RecipientEmailAddress, Subject, DeliveryAction, NetworkMessageId\n| order by Timestamp desc",
      caption: "Scope a phishing alert by finding every recipient, not just the one in the alert.",
    },
    pitfalls: [
      "Closing an alert because one recipient deleted the mail, without checking who else received it or clicked.",
      "Taking containment actions, such as isolating a server, without the authority or a business owner's agreement.",
      "Assuming every Defender feature is licensed; Plan 2 features like Threat Explorer and automated investigation may be missing.",
    ],
    check: [
      { q: "Which Defender product would raise an alert about a malicious link clicked in an email?", a: "Defender for Office 365, and Defender XDR would show it in an incident with any related device alerts." },
      { q: "What is the difference between an alert and an incident?", a: "An alert is one detection; an incident groups related alerts and evidence into one case to investigate." },
      { q: "What should an escalation note contain?", a: "Affected users and devices, UTC times, evidence seen, actions taken, open questions and the reason for escalating." },
    ],
  },

  "microsoft-security-compliance/microsoft-purview-basics": {
    summary:
      "Microsoft Purview holds the data controls of Microsoft 365: sensitivity labels mark and protect content, data loss prevention (DLP) stops risky sharing, retention keeps or deletes content on a schedule, audit records who did what, and eDiscovery finds and holds content for legal cases. Each control answers a different question, so mixing them up leaves gaps. Retention is a compliance rule, not a backup: it does not give you fast, point-in-time restore of a whole site or mailbox.",
    analogy:
      "Labels are the stamps on a folder, DLP is the guard at the door who reads the stamps, retention is the records office schedule, audit is the visitor log and eDiscovery is the lawyer's request to pull and freeze files.",
    visuals: [
      {
        type: "compare",
        title: "Which control answers which question",
        columns: [
          { title: "Protect and stop", points: ["Sensitivity label: how secret is this?", "Label can encrypt and add markings", "DLP: may this leave, and to whom?", "DLP can warn, block or allow override"] },
          { title: "Keep and find", points: ["Retention: how long must we keep it?", "Retention can also delete after a period", "eDiscovery: find, hold and export for a case", "Holds stop deletion during the case"] },
          { title: "Prove", points: ["Audit: who did what, when", "Audit Standard keeps 180 days", "Audit Premium keeps longer", "Search audit before evidence expires"] },
        ],
      },
      {
        type: "flow",
        title: "A contract's life at Contoso",
        steps: [
          { label: "Created", detail: "Sales drafts a contract in SharePoint" },
          { label: "Labelled", detail: "Confidential label applies encryption" },
          { label: "Shared", detail: "DLP warns on an external share" },
          { label: "Kept", detail: "Retention keeps it seven years" },
          { label: "Disputed", detail: "eDiscovery hold freezes it" },
        ],
      },
    ],
    keyPoints: [
      "Sensitivity labels classify and can protect content; DLP inspects content and controls where it goes.",
      "Retention keeps content for a set time or deletes it after a time; a hold in eDiscovery overrides deletion.",
      "Retention is not backup: it preserves items for compliance, but it is not a quick, full restore tool.",
      "Audit answers who did what; check how long your plan keeps audit records before an incident, not after.",
      "Start DLP in simulation mode, review matches, then turn on policy tips and finally blocking.",
    ],
    terms: [
      { term: "Sensitivity label", meaning: "A tag such as Confidential that can add encryption, headers and access limits to files and mail." },
      { term: "DLP policy", meaning: "Rules that detect sensitive data, such as card numbers, and warn, block or log when it is shared." },
      { term: "Retention policy", meaning: "A rule that keeps content for a period, deletes it after a period, or both." },
      { term: "Sensitive information type", meaning: "A pattern Purview can detect, such as a credit card number or passport number." },
      { term: "eDiscovery hold", meaning: "A preservation that stops content in chosen locations from being permanently deleted during a case." },
      { term: "Preservation Hold library", meaning: "A hidden SharePoint and OneDrive library where retained copies of changed or deleted files are kept." },
    ],
    pitfalls: [
      "Turning on a DLP policy in block mode on day one and stopping legitimate work such as payroll emails.",
      "Telling users that retention means IT can restore anything; retained copies are for compliance search, not quick restores.",
      "Publishing labels with encryption before checking that partners and shared mailboxes can still open the content.",
    ],
    check: [
      { q: "A user wants to stop card numbers being emailed outside the company. Label, DLP or retention?", a: "DLP, because it inspects content and controls where it is sent." },
      { q: "Why is retention not a backup?", a: "Retention preserves items for compliance and search; it does not provide a fast, point-in-time restore of a whole site or mailbox." },
      { q: "What overrides a retention policy that would delete content?", a: "A hold, such as an eDiscovery hold, which keeps the content until the hold is released." },
    ],
  },

  "microsoft-security-compliance/microsoft-admin-monitoring": {
    summary:
      "When something odd happens in a tenant, the answer is usually spread across several logs: the Purview unified audit log, Entra sign-in and audit logs, Intune device compliance and Microsoft 365 service health. Correlating means lining those records up by user, time and IDs to build one timeline. Because logs contain personal data, collect only what the question needs and store it carefully.",
    analogy:
      "It is like reconstructing a car accident from a dashcam, a parking camera and a toll receipt: each source has a different clock and view, and the story only appears when you line them up.",
    visuals: [
      {
        type: "layers",
        title: "Evidence sources for one incident",
        layers: [
          { label: "Service health", detail: "Was Microsoft having an outage at that time?" },
          { label: "Entra sign-in logs", detail: "Who signed in, from where, which policy applied" },
          { label: "Entra audit logs", detail: "Directory changes: users, groups, roles, apps" },
          { label: "Purview unified audit", detail: "Workload actions: mailbox, files, Teams, admin" },
          { label: "Intune compliance", detail: "Was the device compliant and when did it check in?" },
        ],
      },
      {
        type: "sequence",
        title: "Joining a sign-in to later actions",
        actors: ["Analyst", "Entra sign-in log", "Unified audit log", "Intune"],
        messages: [
          { from: 0, to: 1, label: "Find sign-in for user, note IP, device ID, time" },
          { from: 1, to: 0, label: "Success at 09:14 UTC, device ID d-102" },
          { from: 0, to: 2, label: "Search same user, 09:00 to 10:00 UTC" },
          { from: 2, to: 0, label: "New inbox rule at 09:16 from same IP" },
          { from: 0, to: 3, label: "Look up device d-102" },
          { from: 3, to: 0, label: "Compliant, last check-in 08:50" },
        ],
      },
    ],
    keyPoints: [
      "Use UTC for every time you write down; portals may show local time.",
      "Join records on stable values: user object ID or UPN, IP address, device ID, correlation ID and time window.",
      "Check service health before blaming a policy or a user: many 'incidents' are Microsoft outages.",
      "Know retention: Entra sign-in logs keep 7 days on the free tier and 30 days with P1 or P2; export earlier if you need more.",
      "Collect the minimum personal data, store it with restricted access and record who handled it.",
    ],
    terms: [
      { term: "Unified audit log", meaning: "The Purview audit log that records user and admin actions across Exchange, SharePoint, Teams, Entra and more." },
      { term: "Sign-in log", meaning: "Entra record of each authentication: user, app, IP, result and Conditional Access outcome." },
      { term: "Directory audit log", meaning: "Entra record of changes to users, groups, roles, apps and policies." },
      { term: "Correlation ID", meaning: "An identifier that links related records of one request across logs." },
      { term: "Service health", meaning: "The Microsoft 365 admin center view of current incidents and advisories for each service." },
      { term: "Chain of custody", meaning: "A record of who collected, moved or viewed evidence, and when." },
    ],
    example: {
      lang: "powershell",
      code: "# Read-only evidence pull for one user and one hour (lab tenant)\nConnect-MgGraph -Scopes \"AuditLog.Read.All\",\"Directory.Read.All\"\n$upn = \"megan@contoso.example\"\n$from = \"2026-11-20T09:00:00Z\"; $to = \"2026-11-20T10:00:00Z\"\nGet-MgAuditLogSignIn -Filter \"userPrincipalName eq '$upn' and createdDateTime ge $from and createdDateTime le $to\" |\n  Select-Object CreatedDateTime, IPAddress, AppDisplayName, ConditionalAccessStatus, CorrelationId\n\nConnect-ExchangeOnline\nSearch-UnifiedAuditLog -StartDate $from -EndDate $to -UserIds $upn -ResultSize 500 |\n  Select-Object CreationDate, Operations, RecordType",
      caption: "Pull sign-ins and workload actions for the same person and window, then line them up.",
    },
    pitfalls: [
      "Mixing local time and UTC, which shifts events by hours and creates false orders of events.",
      "Waiting too long: sign-in logs and audit records age out, so export what you need early.",
      "Copying whole log exports into chat or email instead of a restricted evidence folder.",
    ],
    check: [
      { q: "Which log tells you a new inbox forwarding rule was created?", a: "The Purview unified audit log (Exchange records such as New-InboxRule)." },
      { q: "Why check service health early?", a: "A Microsoft outage can explain failures, so you avoid changing policies or blaming users for nothing." },
      { q: "Name three values you can use to join records from different logs.", a: "User object ID or UPN, IP address, device ID, correlation ID and a tight time window." },
    ],
  },
};

export default explainers;
