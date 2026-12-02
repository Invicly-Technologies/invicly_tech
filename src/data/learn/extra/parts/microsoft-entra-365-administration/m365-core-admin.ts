import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "m365-core-admin/m365-admin-centre": {
    plain: [
      "Microsoft 365 is a bundle of services: email, Teams, file storage, Office apps and more. Your company's copy of it is called a tenant. The Microsoft 365 admin center, at admin.microsoft.com, is the main website an administrator uses to look after that tenant. You sign in with an admin account, not your everyday account.",
      "Think of the admin center as a front desk. It handles the common jobs: adding users, giving them licences, adding your company's web domain, checking whether Microsoft's services are working, and asking Microsoft for help. For deeper jobs, such as mailbox rules or Teams meeting settings, it sends you to a separate admin center for that service.",
      "A licence is a paid seat for a product, such as Microsoft 365 Business Premium. Each user needs the right licence to get a mailbox, Teams or Office apps. You can see how many seats you bought and how many are in use, so you know when to buy more or free some up.",
      "When something stops working, the first stop is Service health. It lists problems Microsoft already knows about. If Exchange Online has an incident, there is no point resetting a user's password. The Message center is the noticeboard next to it, where Microsoft announces changes and retirements in advance.",
      "If you do not have a work tenant, you can practise with a free trial of Microsoft 365 Business Premium or Microsoft 365 E5, which usually runs for 30 days. Use a test domain or the onmicrosoft.com name you are given. Never practise on your employer's real tenant.",
    ],
    deepDive: [
      {
        heading: "Service health and the Message center",
        body: "Service health shows each service, such as Exchange Online, Microsoft Teams or SharePoint Online, with a status. An incident means users are clearly affected. An advisory means a smaller problem with limited impact. Each item has an ID such as EX123456, a start time, a list of what users may see and regular updates. You can report an issue if you think Microsoft has missed something.\n\nThe Message center lists planned changes: new features, settings that will switch on by default and things being retired. Many items have an Act by date. Good teams assign one person to read the feed weekly, tag relevant posts and plan any work. You can set email digests and choose which services you follow so the list stays useful.",
        bullets: ["Incident: clear user impact", "Advisory: limited or partial impact", "Message center: planned change, with dates", "Both can be read through Microsoft Graph"],
      },
      {
        heading: "Domains and the DNS records they need",
        body: "Every tenant starts with a name like contoso.onmicrosoft.com. To use contoso.com for email and sign-in, you add it under Settings > Domains. Microsoft gives you a TXT record with a value such as MS=ms12345678. You publish it at your DNS host, then press Verify. Microsoft checks DNS and, if it finds the record, marks the domain as yours.\n\nAfter verification, the wizard lists records each service needs. For Exchange Online that is an MX record pointing to your tenant's mail endpoint, an autodiscover CNAME so Outlook finds settings, and an SPF TXT record. Some DNS hosts can be set up automatically. The domain page later reports records that are missing or wrong, which is the fastest check when mail stops arriving after a DNS change.",
        visual: {
          type: "sequence",
          title: "Domain verification conversation",
          actors: ["Admin", "Admin center", "DNS host"],
          messages: [
            { from: 0, to: 1, label: "Add contoso.com" },
            { from: 1, to: 0, label: "Publish TXT MS=ms12345678" },
            { from: 0, to: 2, label: "Create TXT record" },
            { from: 0, to: 1, label: "Verify" },
            { from: 1, to: 2, label: "Look up TXT record" },
            { from: 2, to: 1, label: "Record found" },
            { from: 1, to: 0, label: "Domain verified, add service records" },
          ],
        },
      },
      {
        heading: "Licences: seats, usage location and groups",
        body: "Billing > Licenses shows each product you own, how many seats you bought and how many are assigned. Assigning a licence to a user turns on the services in it, such as a mailbox. A licence can only be assigned if the user has a usage location, which is a country code like GB or US, because some services differ by country.\n\nAssigning licences one by one gets messy. Group-based licensing in Microsoft Entra ID assigns a licence to every member of a group, and removes it when they leave the group. It needs a qualifying plan such as Microsoft Entra ID P1, which is included in Microsoft 365 Business Premium and E3. You can also switch off single services inside a licence, for example to hold back an app during a pilot.",
        bullets: ["Seats bought vs seats used: check before hiring waves", "Usage location must be set first", "Group-based licensing scales better", "Removing a licence starts a grace period before data loss"],
      },
      {
        heading: "Support requests and service-specific admin centres",
        body: "If Service health shows nothing and you cannot fix the problem, open a request from Support or the Help and support pane. Describe the problem, add the affected users, times in UTC, error text and what you already tried. Good evidence gets faster answers. Only some admin roles can open requests.\n\nThe main admin center links to the specialist consoles. Exchange admin center handles mailboxes, mail flow and message trace. Teams admin center handles meeting, messaging and calling policies. SharePoint admin center handles sites and sharing. The Microsoft Entra admin center handles identity, roles and Conditional Access. Intune handles devices. Microsoft Defender and Microsoft Purview handle security and compliance. Learning which console owns which job is half the skill.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Main admin center or a service console?",
        columns: [
          { title: "Microsoft 365 admin center", points: ["Add users and reset passwords", "Assign licences", "Add and verify domains", "Service health and support"] },
          { title: "Service admin centres", points: ["Exchange: mail flow, message trace", "Teams: meeting and messaging policies", "SharePoint: sharing and sites", "Entra and Intune: sign-in and devices"] },
        ],
      },
    ],
    examples: [
      {
        title: "Monday morning: is it us or Microsoft?",
        explanation: "At 08:40 several staff at Contoso say Teams chats will not load. Step 1: open Health > Service health. Step 2: find Microsoft Teams. It shows an incident, TM123456, started at 07:55 UTC, affecting message loading for some users. Step 3: post a short note to staff with the incident ID and a workaround if one is listed. Step 4: follow the incident to get updates rather than opening a ticket. Step 5: after it is resolved, read the post-incident report and note the downtime in your log. No user accounts were touched.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"ServiceHealth.Read.All\"\nGet-MgServiceAnnouncementIssue -Filter \"isResolved eq false\" |\n  Select-Object Id, Service, Classification, Title, StartDateTime",
        },
      },
      {
        title: "Licence check before a hiring wave",
        explanation: "Fabrikam will hire 12 people next month. Step 1: open Billing > Licenses and find Microsoft 365 Business Premium. It shows 50 bought and 46 assigned, so 4 are free. Step 2: list licensed users who are blocked from sign-in, since leavers sometimes keep seats. You find 3. Step 3: confirm with HR, then remove their licences after their data is handed over. Step 4: now 7 seats are free, so buy 5 more. Step 5: record the numbers and the date so the next review has a baseline.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"User.Read.All\",\"Organization.Read.All\"\nGet-MgSubscribedSku | Select-Object SkuPartNumber, ConsumedUnits\nGet-MgUser -All -Filter \"accountEnabled eq false\" -Property DisplayName,AssignedLicenses |\n  Where-Object { $_.AssignedLicenses.Count -gt 0 } |\n  Select-Object DisplayName",
        },
      },
    ],
    cheatSheet: [
      "Main admin center: admin.microsoft.com; sign in with a separate admin account",
      "Health > Service health for incidents; Health > Message center for planned changes",
      "Settings > Domains: verify with a TXT value like MS=ms12345678, then add MX, CNAME, SPF",
      "Set usage location before assigning a licence",
      "Billing > Licenses shows seats bought and seats assigned per product",
      "Use group-based licensing (needs Entra ID P1 or a plan that includes it)",
      "Exchange, Teams, SharePoint, Entra, Intune, Defender, Purview each have their own admin center",
      "Graph: Get-MgServiceAnnouncementHealthOverview, Get-MgSubscribedSku",
    ],
    quiz: [
      {
        q: "Users cannot send mail. Service health shows an active Exchange Online incident. What is the best next step?",
        options: ["Reset all user passwords", "Tell users about the incident and follow its updates", "Remove and re-add the domain", "Open a high-priority support request straight away"],
        answer: 1,
        why: "The problem is already known to Microsoft, so communicate and track the incident rather than changing your tenant.",
      },
      {
        q: "What proves to Microsoft that you own contoso.com?",
        options: ["An MX record", "An autodiscover CNAME", "A TXT record with the MS= value you were given", "An SPF record"],
        answer: 2,
        why: "Verification checks for the unique TXT value; the other records are added after verification for services to work.",
      },
      {
        q: "A licence assignment fails. Which missing user property is the most common cause?",
        options: ["Job title", "Manager", "Mobile phone", "Usage location"],
        answer: 3,
        why: "Licences cannot be assigned until the user has a usage location set.",
      },
      {
        q: "Where do you change the default sharing link type for files?",
        options: ["SharePoint admin center", "Microsoft 365 admin center billing page", "Exchange admin center", "Message center"],
        answer: 0,
        why: "Sharing for SharePoint and OneDrive is set in the SharePoint admin center.",
      },
      {
        q: "What is the Message center mainly for?",
        options: ["Live outages", "Planned changes, new features and retirements", "User chat messages", "Support ticket replies"],
        answer: 1,
        why: "Live outages appear in Service health; the Message center announces planned changes ahead of time.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "In a trial tenant, open Service health and the Message center. Write down one advisory or incident and one Message center post with an Act by date, if any.",
        hint: "Both pages are under Health in the left menu. Use Show all if the menu is collapsed.",
        solution: "Example notes:\n- Service health: Exchange Online advisory EX123456, some users see delays, started 09:10 UTC.\n- Message center: MC123456, new default setting for Teams meetings, Act by 2027-01-15.\n- Owner for follow-up: IT lead.",
      },
      {
        level: "medium",
        task: "Add a test domain you control (or describe the steps on paper if you have none). List the DNS records you would publish before and after verification.",
        hint: "Verification needs one record. Mail needs three more.",
        solution: "Before verification:\n  TXT  @  MS=ms12345678\nAfter verification (mail):\n  MX     @             contoso-com.mail.protection.outlook.com (value from wizard)\n  CNAME  autodiscover  autodiscover.outlook.com\n  TXT    @             v=spf1 include:spf.protection.outlook.com -all\nCheck the domain page reports no missing records.\nRollback: remove the records and the domain if unused.",
      },
      {
        level: "hard",
        task: "Write a read-only Graph PowerShell report that lists every product SKU with seats bought, seats used and seats free, sorted by fewest free.",
        hint: "PrepaidUnits.Enabled is the bought count; ConsumedUnits is the used count.",
        solution: "Connect-MgGraph -Scopes \"Organization.Read.All\"\nGet-MgSubscribedSku | ForEach-Object {\n  [pscustomobject]@{\n    Sku    = $_.SkuPartNumber\n    Bought = $_.PrepaidUnits.Enabled\n    Used   = $_.ConsumedUnits\n    Free   = $_.PrepaidUnits.Enabled - $_.ConsumedUnits\n  }\n} | Sort-Object Free | Format-Table",
      },
    ],
    faq: [
      { q: "Do I need a Global Administrator account for daily admin work?", a: "No. Use narrower roles such as User Administrator, License Administrator or Service Support Administrator for daily work, and keep Global Administrator for rare tasks." },
      { q: "Can I practise without paying?", a: "Yes. Microsoft offers time-limited trials of business plans. You can also follow the steps on paper with synthetic data and screenshots from the documentation." },
      { q: "Why does my verified domain still show a warning?", a: "Verification only proves ownership. The warning usually means service records such as MX, autodiscover or SPF are missing or have the wrong value." },
      { q: "Does removing a licence delete the user's mailbox at once?", a: "No. There is a grace period, typically 30 days, before mailbox data is removed, but users lose access straight away, so hand over data first." },
    ],
  },

  "m365-core-admin/exchange-online-admin": {
    plain: [
      "Exchange Online is Microsoft's cloud email service. Each licensed user gets a mailbox with mail, a calendar and contacts. As an admin you create mailboxes, change addresses, set up shared inboxes and lists, and decide who may open or send from someone else's mailbox.",
      "A mailbox can have more than one address. The main one is the primary address. Extra ones are aliases. Mail sent to an alias lands in the same inbox. This is handy when someone changes their name, or when you want sales@contoso.com to reach one person for now.",
      "When several people answer the same inbox, use a shared mailbox. Nobody signs in to it directly. Instead you give people permission, and it appears in their Outlook. A distribution list is different: it has no inbox, it just copies each message to its members.",
      "When someone says an email never arrived, message trace tells you what happened. It shows whether Microsoft received the message, delivered it, marked it as spam, quarantined it or failed to deliver it. That turns guessing into facts.",
      "SPF, DKIM and DMARC are DNS records that help other mail systems trust mail from your domain and reject fakes. Add them in stages. If you switch on strict rules too soon, real mail from forgotten systems can be blocked.",
    ],
    deepDive: [
      {
        heading: "Mailboxes, aliases and recipients",
        body: "Exchange calls anything that can receive mail a recipient. User mailboxes belong to licensed users. Shared mailboxes, room mailboxes and equipment mailboxes have no licence by default and nobody signs in to them. Mail users and mail contacts point to addresses outside your organisation.\n\nEach mailbox has a list of proxy addresses. The one written SMTP in capitals is the primary address used when sending; lower-case smtp entries are aliases that only receive. When a person changes their name, add the new address, make it primary and keep the old one as an alias so mail sent to it still arrives. You can make these changes in the Exchange admin center under Recipients > Mailboxes, or with Set-Mailbox in Exchange Online PowerShell.",
        bullets: ["SMTP: primary, used to send", "smtp: alias, receive only", "Shared mailbox: free up to 50 GB, no archive", "Room mailbox: books meeting rooms"],
      },
      {
        heading: "Delegation: Full Access, Send As and Send on Behalf",
        body: "Delegation lets one person work with another mailbox. Full Access lets them open the mailbox and read everything, but not send from it. Send As lets them send mail that looks exactly like it came from the mailbox. Send on Behalf shows both names, such as Ana on behalf of Sales. Most shared mailboxes need Full Access plus Send As.\n\nFull Access granted with automapping makes the mailbox appear in the user's Outlook after a while, often within an hour. Permissions on a group are possible but automapping does not work through groups. Record who has access and why, and review it, since shared mailboxes often collect people who left the team long ago.",
        visual: {
          type: "compare",
          title: "Three delegation rights",
          columns: [
            { title: "Full Access", points: ["Open and read the mailbox", "Cannot send by itself", "Add-MailboxPermission", "Automapping into Outlook"] },
            { title: "Send As", points: ["Sender looks like the mailbox", "No sign of the real sender", "Add-RecipientPermission", "Common for shared inboxes"] },
            { title: "Send on Behalf", points: ["Shows delegate on behalf of owner", "Visible to recipients", "Set-Mailbox -GrantSendOnBehalfTo", "Common for assistants"] },
          ],
        },
      },
      {
        heading: "Tracing a message",
        body: "In the Exchange admin center, go to Mail flow > Message trace and search by sender, recipient and time. In PowerShell, use Get-MessageTraceV2, which replaced the older Get-MessageTrace. It covers the last 90 days, returns the last 48 hours if you give no dates, and allows up to 10 days per query.\n\nRead the status. Delivered means it reached the mailbox, so look at the user's rules, Junk folder or Focused Inbox. FilteredAsSpam or Quarantined means a filter caught it; check the quarantine in Microsoft Defender. Failed means delivery was attempted and refused, and the detail often names the reason. No result at all usually means the message never reached Microsoft, so the sender's side or DNS is the place to look.",
        bullets: ["Delivered: check user rules and Junk", "Quarantined: check Defender quarantine", "Failed: read the detail event", "No result: check sender and MX record", "Times are shown in UTC"],
      },
      {
        heading: "SPF, DKIM and DMARC in stages",
        body: "SPF is a TXT record listing who may send as your domain, such as v=spf1 include:spf.protection.outlook.com -all. Add every other sender, like a newsletter or billing tool. Keep one SPF record only and stay under 10 DNS lookups.\n\nDKIM adds a signature to each message. For a custom domain, run Get-DkimSigningConfig to see the two CNAME values for selector1 and selector2, publish them, then turn signing on in the Defender portal or with Set-DkimSigningConfig. Do not guess the CNAME targets; Microsoft has more than one format.\n\nDMARC is a TXT record at _dmarc.contoso.com. Start with p=none and a rua address to receive reports. Read the reports for a few weeks, fix or add missing senders, then move to p=quarantine and finally p=reject. Keep a rollback: lowering the policy back to p=none takes effect as DNS caches expire.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Message trace status and where to look next",
        root: "Message trace result",
        children: [
          { label: "Delivered", children: ["Inbox rules", "Junk Email folder", "Focused or Other tab"] },
          { label: "FilteredAsSpam or Quarantined", children: ["Defender quarantine", "Anti-spam policy", "Release if safe"] },
          { label: "Failed", children: ["Trace detail event", "Recipient or transport rule", "Non-delivery report"] },
          { label: "No result", children: ["Wrong time window", "Sender never sent", "MX record or sender DNS"] },
        ],
      },
    ],
    examples: [
      {
        title: "Name change without losing mail",
        explanation: "Ana Lopez marries and becomes Ana Silva. Step 1: in the Exchange admin center, open her mailbox and add ana.silva@contoso.com. Step 2: make it the primary address. Step 3: keep ana.lopez@contoso.com as an alias so old contacts still reach her. Step 4: update her display name and, in Entra, her user principal name if your policy requires it, and tell her to sign in with the new name. Step 5: check with Get-EXOMailbox that both addresses are listed. Rollback: switch the primary back.",
        code: {
          lang: "powershell",
          code: "Connect-ExchangeOnline -UserPrincipalName admin@contoso.com\nSet-Mailbox -Identity ana.lopez@contoso.com `\n  -EmailAddresses @{Add=\"SMTP:ana.silva@contoso.com\"}\nGet-EXOMailbox -Identity ana.silva@contoso.com |\n  Select-Object -ExpandProperty EmailAddresses",
        },
      },
      {
        title: "Staging DMARC for fabrikam.com",
        explanation: "Week 1: confirm SPF lists Microsoft 365 and the billing tool, and enable DKIM for fabrikam.com. Week 1: publish _dmarc.fabrikam.com as v=DMARC1; p=none; rua=mailto:dmarc@fabrikam.com. Weeks 2 to 4: reports show a survey tool sending as fabrikam.com and failing. Configure that tool to sign with DKIM for your domain, or move it to a subdomain. Week 5: change to p=quarantine; pct=25. Week 7: p=quarantine at 100 percent. Week 9: p=reject. Evidence at each step: the aggregate reports show the pass rate for each source.",
        code: {
          lang: "text",
          code: "fabrikam.com         TXT  \"v=spf1 include:spf.protection.outlook.com include:billing.example.com -all\"\n_dmarc.fabrikam.com  TXT  \"v=DMARC1; p=none; rua=mailto:dmarc@fabrikam.com\"\n# later\n_dmarc.fabrikam.com  TXT  \"v=DMARC1; p=quarantine; pct=25; rua=mailto:dmarc@fabrikam.com\"\n# finally\n_dmarc.fabrikam.com  TXT  \"v=DMARC1; p=reject; rua=mailto:dmarc@fabrikam.com\"",
        },
      },
    ],
    cheatSheet: [
      "Connect: Connect-ExchangeOnline (ExchangeOnlineManagement module)",
      "Alias: Set-Mailbox -EmailAddresses @{Add=\"smtp:alias@contoso.com\"}",
      "Shared mailbox: New-Mailbox -Shared; no licence needed up to 50 GB",
      "Full Access: Add-MailboxPermission; Send As: Add-RecipientPermission",
      "Trace: Get-MessageTraceV2, 90 days back, 10 days per query",
      "One SPF record per domain, maximum 10 DNS lookups",
      "DKIM: read Selector1CNAME and Selector2CNAME from Get-DkimSigningConfig",
      "DMARC: p=none, then quarantine, then reject",
    ],
    quiz: [
      {
        q: "A team needs a single inbox that four people read and reply from as the team. What should you create?",
        options: ["A distribution list", "A shared mailbox with Full Access and Send As", "Four aliases on one user's mailbox", "A mail contact"],
        answer: 1,
        why: "A shared mailbox gives one inbox; Full Access lets them read it and Send As lets replies come from the team address.",
      },
      {
        q: "Message trace shows Delivered, but the user cannot find the email. Where do you look next?",
        options: ["The MX record", "The DMARC policy", "The user's inbox rules and Junk folder", "The SPF record"],
        answer: 2,
        why: "Delivered means it reached the mailbox, so something inside the mailbox moved or hid it.",
      },
      {
        q: "Why should DMARC start with p=none?",
        options: ["It blocks spoofed mail immediately", "Microsoft requires it for DKIM", "It is the only value that sends reports", "It collects reports without affecting delivery"],
        answer: 3,
        why: "p=none lets you see every source sending as your domain before you enforce anything.",
      },
      {
        q: "A domain has two SPF TXT records. What is the result?",
        options: ["SPF evaluation fails with a permanent error", "Receivers combine them", "Only the first is used", "DKIM takes over automatically"],
        answer: 0,
        why: "SPF allows only one record; more than one causes a permanent error, so merge them into one.",
      },
      {
        q: "Which permission makes recipients see 'Ana on behalf of Sales'?",
        options: ["Full Access", "Send on Behalf", "Send As", "Owner"],
        answer: 1,
        why: "Send on Behalf shows both the delegate and the mailbox; Send As hides the delegate.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "In a trial tenant, create a shared mailbox called Support and give a test user Full Access and Send As. Confirm it appears in their Outlook on the web.",
        hint: "Exchange admin center > Recipients > Mailboxes > Add a shared mailbox. Then Manage mailbox delegation.",
        solution: "New-Mailbox -Shared -Name \"Support\" -Alias support\nAdd-MailboxPermission -Identity support -User test1 -AccessRights FullAccess\nAdd-RecipientPermission -Identity support -Trustee test1 -AccessRights SendAs -Confirm:$false\n# Evidence: Get-MailboxPermission support shows test1 with FullAccess\n# Cleanup: Remove-Mailbox support",
      },
      {
        level: "medium",
        task: "Send a test message from an outside address to a test user, then trace it with PowerShell and record its status and Message trace ID.",
        hint: "Use -RecipientAddress and a StartDate an hour ago. Times are in UTC.",
        solution: "Get-MessageTraceV2 -RecipientAddress test1@contoso.com `\n  -StartDate (Get-Date).AddHours(-1) -EndDate (Get-Date) |\n  Select-Object Received, SenderAddress, Subject, Status, MessageTraceId\n# Expected: Status Delivered (or FilteredAsSpam if caught)\n# For detail: Get-MessageTraceDetailV2 -MessageTraceId <id> -RecipientAddress test1@contoso.com",
      },
      {
        level: "hard",
        task: "Write a staged email authentication plan for contoso.com that also sends mail through a marketing tool. Include records, dates, evidence and rollback.",
        hint: "Order: SPF, DKIM, DMARC none, review, quarantine with pct, reject.",
        solution: "Day 0: SPF v=spf1 include:spf.protection.outlook.com include:mkt.example.com -all\nDay 0: DKIM CNAMEs from Get-DkimSigningConfig; enable signing\nDay 1: _dmarc TXT v=DMARC1; p=none; rua=mailto:dmarc@contoso.com\nDays 1-28: review reports; set up DKIM in the marketing tool\nDay 29: p=quarantine; pct=25 if all known sources pass\nDay 43: p=quarantine (100 percent)\nDay 57: p=reject\nEvidence: report pass rates per source each step\nRollback: set p=none; wait for DNS TTL",
      },
    ],
    faq: [
      { q: "Does a shared mailbox need a licence?", a: "Not usually. It needs one if it grows past 50 GB, needs an online archive, or needs certain hold features." },
      { q: "What is the difference between a distribution list and a Microsoft 365 group?", a: "A distribution list only forwards mail to members. A Microsoft 365 group adds a shared inbox, calendar, files and can back a Team." },
      { q: "Is Get-MessageTrace still the right cmdlet?", a: "No. Microsoft replaced it with Get-MessageTraceV2 and Get-MessageTraceDetailV2, which use a 10-day window per query over 90 days of data." },
      { q: "Will DMARC stop all phishing?", a: "No. It stops others from sending as your exact domain. Look-alike domains and compromised accounts need other defences." },
    ],
  },

  "m365-core-admin/teams-admin-basics": {
    plain: [
      "Microsoft Teams is where people chat, meet and share files. Admins decide what people may do in it, using policies. A policy is a named set of settings. A meeting policy might say whether meetings can be recorded. A messaging policy might say whether people can delete sent messages.",
      "Every Teams setting starts with a built-in policy called Global (Org-wide default). Everyone gets it unless something else is assigned. You can create your own policies and give them to a person, or to a whole group so new members pick it up automatically.",
      "Before changing things for everyone, test with a small pilot group. Create a new policy, assign it to the pilot group, and ask those users to try it. If it works, roll it wider. If not, remove the assignment and they fall back to the default.",
      "People outside your company can join your work in two ways. Guest access adds them to a team as guests, so they see channels and files. External access lets your users chat, call and meet people in another organisation, but those people never enter your teams.",
      "To practise you need a Microsoft 365 plan that includes Teams, such as a Business Premium trial. If you have none, you can still plan policies on paper and compare them with the setting names listed in Microsoft's documentation.",
    ],
    deepDive: [
      {
        heading: "Meeting and messaging policies",
        body: "In the Teams admin center, meeting policies sit under Meetings > Meeting policies and messaging policies under Messaging > Messaging policies. Meeting policies cover the meetings a user organises: whether recording and transcription are allowed, who can bypass the lobby, whether anonymous people can join and who can present. Messaging policies cover chat behaviour: editing and deleting sent messages, read receipts, Giphy and memes, and chat with people outside.\n\nA meeting policy follows the organiser, not the attendee. If the organiser's policy blocks recording, nobody in that meeting can record, even if their own policy allows it. This explains many confused support calls. Keep the number of custom policies small, name them by purpose, and document what each one changes from the default.",
        bullets: ["Meeting policy follows the organiser", "Messaging policy follows the user", "Name policies by purpose, e.g. Pilot-NoRecording", "Keep the Global policy sensible for everyone"],
      },
      {
        heading: "How assignment and precedence work",
        body: "A user can receive a policy three ways. A direct assignment to the user always wins. Otherwise, a group assignment applies; if the user is in several groups with policies of the same type, the one with the highest rank (rank 1 first) wins. If neither applies, the Global policy is used.\n\nGroup assignment suits pilots and departments: add a person to the group and the policy follows. It works with security groups, distribution lists and Microsoft 365 groups, but nested group members do not inherit. Changes can take hours to reach users, so plan for that. Get-CsUserPolicyAssignment shows the policy a user has and where it came from, which is the quickest proof during troubleshooting.",
        visual: {
          type: "flow",
          title: "Rolling a policy out safely",
          steps: [
            { label: "Copy", detail: "Duplicate the Global policy as a new named policy" },
            { label: "Change", detail: "Edit only the settings you need" },
            { label: "Assign to pilot", detail: "Group assignment, rank 1" },
            { label: "Test", detail: "Pilot users try real meetings and chats" },
            { label: "Widen or roll back", detail: "Assign wider, or remove the assignment" },
          ],
        },
      },
      {
        heading: "Guest access versus external access",
        body: "Guest access is for working together over time. The guest is invited into a team and gets a guest account in your Microsoft Entra ID. They can see channels, files and apps the team allows. Turning it on involves Teams settings, Entra external collaboration settings and SharePoint sharing settings, so all three must agree.\n\nExternal access, sometimes called federation, is for talking. Your users can find people in other Teams organisations, chat, call and invite them to meetings. Nothing is added to your directory. You can allow all external domains, allow only a list, or block a list. Choose guest access when the outsider needs your files and channels; choose external access when a chat or meeting is enough. Shared channels, which use B2B direct connect, are a third option for cross-organisation channels.",
      },
      {
        heading: "Testing as a pilot user",
        body: "A policy is not finished until you have seen it work. Create two test accounts: one in the pilot group, one outside. Wait for the policy to apply, then sign in as each and try the setting you changed, such as starting a recording or deleting a message. Write down what each account sees.\n\nIf the pilot user does not see the change, check in this order: is the assignment there; does a direct assignment override the group; has enough time passed; is the user signed in to a fresh session? Sign out and back in, or use a private browser window. Record the evidence with screenshots and the output of Get-CsUserPolicyAssignment. To roll back, remove the group assignment; users return to the Global policy.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Teams admin center areas for this topic",
        root: "Teams admin center",
        children: [
          { label: "Meetings", children: ["Meeting policies", "Meeting settings"] },
          { label: "Messaging", children: ["Messaging policies"] },
          { label: "Users", children: ["Guest access", "External access", "Policy assignment per user"] },
          { label: "Group policy assignment", children: ["Group, policy type, rank"] },
        ],
      },
    ],
    examples: [
      {
        title: "Pilot: disable recording for the legal team",
        explanation: "Contoso's legal team must not record meetings. Step 1: create a meeting policy called Legal-NoRecording with cloud recording off. Step 2: assign it to the Legal security group at rank 1. Step 3: wait, then sign in as a pilot lawyer and start a meeting: the Record option is missing. Step 4: sign in as a non-legal test user: Record is still there. Step 5: check Get-CsUserPolicyAssignment for the lawyer shows the group as the source. Rollback: Remove-CsGroupPolicyAssignment for that group and policy type.",
        code: {
          lang: "powershell",
          code: "Connect-MicrosoftTeams\nNew-CsTeamsMeetingPolicy -Identity \"Legal-NoRecording\" -AllowCloudRecording $false\nNew-CsGroupPolicyAssignment -GroupId \"<legal-group-id>\" `\n  -PolicyType TeamsMeetingPolicy -PolicyName \"Legal-NoRecording\" -Rank 1\n# Rollback\n# Remove-CsGroupPolicyAssignment -GroupId \"<legal-group-id>\" -PolicyType TeamsMeetingPolicy",
        },
      },
      {
        title: "Choosing guest or external access for Fabrikam",
        explanation: "Contoso works with Fabrikam. Case 1: Fabrikam's account manager only needs weekly calls and quick chats. External access is enough; add fabrikam.com to the allowed domains if you use an allow list. Case 2: Fabrikam's designers need to edit files in a project team for six months. Use guest access: invite them to the team, check that Entra and SharePoint sharing allow existing or new guests, and set an access review or expiry. Write down the choice and who owns the relationship, so guests are removed when the project ends.",
      },
    ],
    cheatSheet: [
      "Precedence: direct assignment, then group by rank, then Global (Org-wide default)",
      "Meeting policy follows the organiser; messaging policy follows the user",
      "New-CsTeamsMeetingPolicy / New-CsTeamsMessagingPolicy create custom policies",
      "New-CsGroupPolicyAssignment -GroupId -PolicyType -PolicyName -Rank",
      "Get-CsUserPolicyAssignment shows effective policy and its source",
      "Guest access: outsider joins your team; external access: chat and meet only",
      "Policy changes can take hours; test with a fresh sign-in",
    ],
    quiz: [
      {
        q: "A user has a direct meeting policy and is in a group with a rank 1 meeting policy. Which applies?",
        options: ["The group policy", "The Global policy", "The direct assignment", "Whichever was created last"],
        answer: 2,
        why: "Direct assignments always beat group assignments.",
      },
      {
        q: "The organiser's policy blocks recording, but an attendee's allows it. Can the attendee record?",
        options: ["Yes, attendee policy wins", "No, the organiser's meeting policy controls the meeting", "Only if they are in the same tenant", "Only after the meeting ends"],
        answer: 1,
        why: "Meeting policies apply to meetings the user organises.",
      },
      {
        q: "A supplier needs chat and calls only, no access to files. What do you use?",
        options: ["External access", "Guest access", "A shared mailbox", "A new member account"],
        answer: 0,
        why: "External access allows chat, calls and meetings without adding the person to your directory or teams.",
      },
      {
        q: "Why use a custom policy for a pilot instead of editing Global?",
        options: ["Global cannot be edited", "Custom policies apply instantly", "Custom policies are free", "Editing Global changes every user at once"],
        answer: 3,
        why: "Global applies to everyone without another assignment, so a test change there is not a pilot.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a messaging policy called Pilot-NoGiphy that turns off Giphy, and assign it directly to one test user.",
        hint: "Teams admin center > Messaging > Messaging policies > Add.",
        solution: "New-CsTeamsMessagingPolicy -Identity \"Pilot-NoGiphy\" -AllowGiphy $false\nGrant-CsTeamsMessagingPolicy -Identity test1@contoso.com -PolicyName \"Pilot-NoGiphy\"\n# Evidence (after it applies): GIF button missing for test1\n# Rollback: Grant-CsTeamsMessagingPolicy -Identity test1@contoso.com -PolicyName $null",
      },
      {
        level: "medium",
        task: "Assign the same policy to a pilot group instead, remove the direct assignment, and prove the user now gets it through the group.",
        hint: "Get-CsUserPolicyAssignment shows a PolicySource.",
        solution: "Grant-CsTeamsMessagingPolicy -Identity test1@contoso.com -PolicyName $null\nNew-CsGroupPolicyAssignment -GroupId \"<pilot-group-id>\" `\n  -PolicyType TeamsMessagingPolicy -PolicyName \"Pilot-NoGiphy\" -Rank 1\nGet-CsUserPolicyAssignment -Identity test1@contoso.com -PolicyType TeamsMessagingPolicy |\n  Select-Object -ExpandProperty PolicySource\n# Expect AssignmentType Group with the pilot group ID",
      },
      {
        level: "hard",
        task: "Write a decision table for four collaboration requests (supplier chat, partner co-editing, one-off webinar attendee, joint channel between two companies) choosing external access, guest access, anonymous join or shared channels, with the settings each needs.",
        hint: "Think about whether the outsider needs files, persistence and an account in your directory.",
        solution: "Supplier chat -> External access; allow supplier domain\nPartner co-editing -> Guest access; Entra guest invite, SharePoint allows guests, access review\nWebinar attendee -> Anonymous join allowed in meeting policy, lobby on\nJoint channel -> Shared channel; B2B direct connect trust both sides\nRecord: owner, end date, review date for each",
      },
    ],
    faq: [
      { q: "How long does a Teams policy take to apply?", a: "Often within a few hours, sometimes longer. Plan pilots with time to wait, and test with a fresh sign-in." },
      { q: "Can I assign a policy to a group with nested groups?", a: "Only direct members of the group receive group-assigned Teams policies, so nested members do not inherit it." },
      { q: "Do guests need a licence?", a: "Guests use Teams under your organisation's licensing terms and do not need their own Teams licence for basic guest access, but some advanced features may be licensed differently." },
      { q: "What is the Global policy?", a: "The built-in default, shown as Global (Org-wide default). Anyone without another assignment gets it." },
    ],
  },

  "m365-core-admin/sharepoint-onedrive-admin": {
    plain: [
      "SharePoint stores files for teams and projects in places called sites. OneDrive is each person's own file space, and it is built on SharePoint too. When you create a team in Teams, a SharePoint site is created behind it to hold the team's files.",
      "Admins decide how widely files can be shared. At the top is an organisation setting: maybe only staff, maybe guests you already know, maybe anyone with a link. Each site can be the same or stricter. It can never be looser than the organisation setting.",
      "A sharing link is how one file reaches someone. The safest kind works only for specific people you name. Anyone links work for whoever has the link, like a spare key under the mat, so many organisations turn them off or make them expire.",
      "When someone leaves, their OneDrive does not vanish at once. By default it is kept for 30 days and their manager is given access, so important files can be moved. After that it is deleted, unless a retention policy says otherwise.",
      "Deleted files go to a recycle bin and can be brought back for up to 93 days. A whole library or OneDrive can be rolled back to an earlier time within the last 30 days, which helps after mass deletion or ransomware.",
    ],
    deepDive: [
      {
        heading: "Organisation and site sharing limits",
        body: "In the SharePoint admin center, Policies > Sharing sets the organisation level for SharePoint and for OneDrive. The options, from widest to narrowest, are Anyone, New and existing guests, Existing guests, and Only people in your organization. OneDrive can be the same or stricter than SharePoint. Each site can then be set the same or stricter than the organisation.\n\nUse the levels deliberately. A common pattern is New and existing guests for the organisation, then Only people in your organization for HR and finance sites. You can also limit sharing to allowed domains, stop guests resharing, and set expiry on Anyone links. In PowerShell, Set-SPOTenant sets the organisation level and Set-SPOSite sets one site.",
        bullets: ["Anyone: ExternalUserAndGuestSharing", "New and existing guests: ExternalUserSharingOnly", "Existing guests: ExistingExternalUserSharingOnly", "Only your org: Disabled"],
      },
      {
        heading: "Links scoped to named recipients",
        body: "There are three main link types. Specific people links work only for the named people, who must sign in or prove who they are with a one-time code. People in your organization links work for any signed-in colleague. Anyone links work for whoever holds the link, without signing in.\n\nSet the default link type to Specific people so the safe choice is the easy choice. With PowerShell that is Set-SPOTenant -DefaultSharingLinkType Direct. If Anyone links are allowed, set an expiry, such as 30 days, and consider view-only. Remember that a specific-people link forwarded to someone else will not work for them, which is the point. Sharing reports and the site's Manage access pane show what links exist.",
        visual: {
          type: "compare",
          title: "Sharing link types",
          columns: [
            { title: "Specific people", points: ["Only named recipients", "Recipient must verify identity", "Safe default", "Forwarding does not grant access"] },
            { title: "People in your organization", points: ["Any signed-in staff member", "Not for guests", "Handy for internal notices", "Can spread widely"] },
            { title: "Anyone", points: ["No sign-in needed", "Works for whoever has it", "Set an expiry date", "Often disabled"] },
          ],
        },
      },
      {
        heading: "Group-connected sites and ownership",
        body: "When someone creates a team in Teams, or a Microsoft 365 group, a team site is created and connected to the group. The group's owners become site owners and its members become site members. Manage membership in the group, not in the site's permissions page, or the two will drift apart.\n\nGive every site at least two owners so it never becomes orphaned when one person leaves. Deleting the group also deletes the site; the group can be restored for 30 days, which brings the site back. Communication sites and classic team sites are not group-connected, so their permissions are managed in SharePoint groups instead. Site owners decide who gets in; admins set the outer rules.",
      },
      {
        heading: "OneDrive for leavers and restoring content",
        body: "When a user account is deleted, their OneDrive is kept for the retention period, 30 days by default, and their manager gets an email with access. Admins can change the period, from 30 days up to 10 years, in the SharePoint admin center or with Set-SPOTenant -OrphanedPersonalSitesRetentionPeriod. Microsoft has changed how long unlicensed OneDrive accounts can be kept free, so check current terms before keeping many.\n\nFor restores, deleted files go to the site recycle bin, then a second-stage bin, for 93 days in total. Files Restore rolls a OneDrive or library back to any point in the last 30 days. Deleted sites go to Deleted sites and can be restored with Restore-SPODeletedSite within 93 days. A retention policy in Microsoft Purview can keep content longer, but it is not a backup you can restore with one click.",
        bullets: ["Default leaver retention: 30 days", "Recycle bins: 93 days total", "Files Restore: last 30 days", "Deleted sites: 93 days", "Retention is not backup"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Where to restore deleted content",
        root: "Something was deleted",
        children: [
          { label: "A few files", children: ["Site or OneDrive recycle bin", "Second-stage recycle bin"] },
          { label: "Many files or ransomware", children: ["Files Restore", "Restore this library or Restore your OneDrive"] },
          { label: "A whole site", children: ["SharePoint admin center > Deleted sites", "Restore-SPODeletedSite"] },
          { label: "A group-connected site", children: ["Restore the Microsoft 365 group within 30 days"] },
          { label: "A leaver's OneDrive", children: ["Manager access during retention", "Restore the deleted user or site in time"] },
        ],
      },
    ],
    examples: [
      {
        title: "Offboarding Ben's OneDrive",
        explanation: "Ben leaves Contoso on Friday. Prerequisites: SharePoint Administrator role and Ben's manager set in Entra. Step 1: block Ben's sign-in and revoke sessions. Step 2: tell his manager, Carla, what to expect. Step 3: delete Ben's account. Carla receives an email with a link to Ben's OneDrive. Step 4: Carla moves project files into the team site within the 30-day window. Step 5: evidence: the files appear in the team site and the OneDrive shows in Deleted sites after the period ends. Rollback within 30 days: restore Ben's account.",
      },
      {
        title: "Locking down the HR site",
        explanation: "The organisation allows new and existing guests, but HR documents must stay internal. Step 1: in the SharePoint admin center, open the HR site and set sharing to Only people in your organization. Step 2: check it has two owners. Step 3: test as an HR member by trying to share a file with a guest address: the option is refused. Step 4: confirm the default link type is Specific people. Rollback: set the site back to the previous level.",
        code: {
          lang: "powershell",
          code: "Connect-SPOService -Url https://contoso-admin.sharepoint.com\nSet-SPOSite -Identity https://contoso.sharepoint.com/sites/HR -SharingCapability Disabled\nGet-SPOSite -Identity https://contoso.sharepoint.com/sites/HR |\n  Select-Object Url, SharingCapability, Owner",
        },
      },
    ],
    cheatSheet: [
      "Site sharing can be equal to or stricter than the organisation, never looser",
      "OneDrive sharing can be equal to or stricter than SharePoint",
      "Default link: Set-SPOTenant -DefaultSharingLinkType Direct (specific people)",
      "Manage group-connected site access through the Microsoft 365 group",
      "Leaver OneDrive: 30 days by default, manager gets access",
      "Recycle bins keep items 93 days; Files Restore covers the last 30 days",
      "Restore a deleted site: Restore-SPODeletedSite within 93 days",
      "Give every site at least two owners",
    ],
    quiz: [
      {
        q: "The organisation allows Existing guests. A site owner wants Anyone links. What happens?",
        options: ["The site can allow Anyone links", "Anyone links work only on that site", "The site cannot be looser than the organisation", "SharePoint asks for admin approval"],
        answer: 2,
        why: "Site settings can only match or narrow the organisation setting.",
      },
      {
        q: "A specific-people link is forwarded to someone not named. What can they do?",
        options: ["Nothing; the link will not work for them", "Open it read-only", "Open it after signing in with any account", "Edit the file"],
        answer: 0,
        why: "Specific-people links only work for the named recipients after they verify who they are.",
      },
      {
        q: "How should you remove a member from a team's connected SharePoint site?",
        options: ["Delete them from site permissions", "Change the site's sharing capability", "Move the site to a hub", "Remove them from the Microsoft 365 group"],
        answer: 3,
        why: "Membership of a group-connected site comes from the Microsoft 365 group.",
      },
      {
        q: "What is the default OneDrive retention for deleted users?",
        options: ["7 days", "30 days", "93 days", "1 year"],
        answer: 1,
        why: "The default is 30 days, and admins can lengthen it.",
      },
      {
        q: "Ransomware encrypted thousands of files in one library yesterday. Best first tool?",
        options: ["Recycle bin, one file at a time", "Delete and recreate the site", "Files Restore to a time before the attack", "Change the sharing level"],
        answer: 2,
        why: "Files Restore rolls back a whole library or OneDrive to a point within the last 30 days.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "In a trial tenant, check the organisation sharing level for SharePoint and OneDrive and the default link type. Write them down.",
        hint: "SharePoint admin center > Policies > Sharing, or Get-SPOTenant.",
        solution: "Get-SPOTenant | Select-Object SharingCapability, OneDriveSharingCapability, DefaultSharingLinkType\n# Example evidence:\n# SharingCapability          ExternalUserSharingOnly\n# OneDriveSharingCapability  ExistingExternalUserSharingOnly\n# DefaultSharingLinkType     Direct",
      },
      {
        level: "medium",
        task: "Delete a test file and a test folder from a site, restore them from the recycle bin, then delete a test site and restore it.",
        hint: "Site contents > Recycle bin for files. SharePoint admin center > Deleted sites for the site.",
        solution: "1. Delete file and folder in Documents\n2. Site > Recycle bin > select > Restore\n3. Evidence: items back in Documents with original paths\n4. Admin center > Active sites > delete test site\nGet-SPODeletedSite\nRestore-SPODeletedSite -Identity https://contoso.sharepoint.com/sites/TestSite\n5. Evidence: site listed in Active sites again",
      },
      {
        level: "hard",
        task: "Write a leaver runbook for OneDrive that covers manager access, a longer retention period for executives, licence removal timing and what happens if no manager is set.",
        hint: "Retention period is tenant-wide; consider a Purview retention policy for executives instead.",
        solution: "1. Confirm manager in Entra; if none, set secondary owner in OneDrive settings\n2. Block sign-in, revoke sessions, convert mailbox if needed\n3. Delete user; manager gets access email\n4. Manager moves files within the retention window (tenant default, e.g. 90 days)\n5. Executives: Purview retention policy on their OneDrive accounts\n6. Evidence: files in team site, ticket closed with list\n7. Rollback: restore user within 30 days",
      },
    ],
    faq: [
      { q: "Is OneDrive just SharePoint?", a: "Under the surface, yes. Each OneDrive is a personal SharePoint site, which is why many settings and restore tools are shared." },
      { q: "Can I turn off Anyone links completely?", a: "Yes. Set the organisation level to New and existing guests or narrower, and Anyone links can no longer be created." },
      { q: "Does the recycle bin count as a backup?", a: "No. It protects against recent mistakes. For long-term protection you need retention policies or a separate backup service." },
      { q: "What if a site has no owners left?", a: "An admin can add a new owner in the SharePoint admin center. Requiring two owners for every site prevents this." },
    ],
  },
};

export default extra;
