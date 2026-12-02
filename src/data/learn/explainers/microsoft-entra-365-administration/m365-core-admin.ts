import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "m365-core-admin/m365-admin-centre": {
    summary:
      "The Microsoft 365 admin center (admin.microsoft.com) is the front desk for a tenant: it shows service health and upcoming changes, holds your domains, assigns licences and is where you open support requests. Deeper settings for mail, Teams, SharePoint, identity and devices live in service-specific admin centres that the main center links to. Knowing which console owns a task saves time and stops you changing the wrong thing.",
    analogy: "The admin center is the reception desk of an office building; each service admin center is a department with its own staff and keys.",
    visuals: [
      {
        type: "tree",
        title: "Where Microsoft 365 admin tasks live",
        root: "Microsoft 365 admin center",
        children: [
          { label: "Health", children: ["Service health", "Message center"] },
          { label: "Settings", children: ["Domains", "Org settings"] },
          { label: "Billing and users", children: ["Licences", "Active users"] },
          { label: "Support", children: ["Help and support", "Service requests"] },
          { label: "Service admin centres", children: ["Exchange", "Teams", "SharePoint", "Entra", "Intune"] },
        ],
      },
      {
        type: "flow",
        title: "Adding a custom domain",
        steps: [
          { label: "Add domain", detail: "Settings > Domains > Add domain, e.g. contoso.com" },
          { label: "Prove ownership", detail: "Publish the MS=ms... TXT record at your DNS host" },
          { label: "Verify", detail: "Microsoft finds the TXT record and marks the domain verified" },
          { label: "Add service records", detail: "MX, autodiscover CNAME and SPF TXT for mail" },
          { label: "Check health", detail: "The domain page reports missing or wrong records" },
        ],
      },
    ],
    keyPoints: [
      "Check Service health before troubleshooting: the problem may be Microsoft's, not yours.",
      "The Message center announces changes and retirements weeks ahead; assign someone to read it.",
      "A domain must be verified with a TXT record before users or mail can use it.",
      "A user needs a usage location before a licence can be assigned.",
      "Mailbox, Teams policy, sharing and device settings belong in their own admin centres.",
    ],
    terms: [
      { term: "Tenant", meaning: "Your organisation's own instance of Microsoft 365 and Microsoft Entra ID." },
      { term: "Service health", meaning: "Page showing current incidents and advisories for each Microsoft 365 service." },
      { term: "Message center", meaning: "Feed of planned changes, new features and retirements for your tenant." },
      { term: "SKU", meaning: "A licence product, such as Microsoft 365 Business Premium, with a number of seats." },
      { term: "Usage location", meaning: "The country set on a user, required before a licence can be assigned." },
      { term: "Service request", meaning: "A support ticket opened with Microsoft from the admin center." },
    ],
    example: {
      lang: "powershell",
      code: "Connect-MgGraph -Scopes \"ServiceHealth.Read.All\",\"Organization.Read.All\"\n# Services that are not healthy right now\nGet-MgServiceAnnouncementHealthOverview |\n  Where-Object Status -ne \"serviceOperational\" |\n  Select-Object Service, Status\n# Licence seats bought and used\nGet-MgSubscribedSku |\n  Select-Object SkuPartNumber, ConsumedUnits,\n    @{n=\"Enabled\";e={$_.PrepaidUnits.Enabled}}",
      caption: "Read service health and licence counts with the Microsoft Graph PowerShell SDK.",
    },
    pitfalls: [
      "Opening a support ticket for an outage that is already listed in Service health.",
      "Assigning licences one user at a time instead of through groups, then losing track of who has what.",
      "Deleting a verified domain while users, groups or aliases still use it.",
    ],
    check: [
      { q: "Users report Outlook errors. What do you check first in the admin center?", a: "Health > Service health, to see whether Microsoft has an active incident for Exchange Online." },
      { q: "Why does a licence assignment fail with a location error?", a: "The user has no usage location set, and licences cannot be assigned without one." },
      { q: "Where do you change who can share files with guests?", a: "In the SharePoint admin center, not the main Microsoft 365 admin center." },
    ],
  },

  "m365-core-admin/exchange-online-admin": {
    summary:
      "Exchange Online runs your organisation's mailboxes in the cloud. Admins create and change mailboxes, add aliases, set up shared mailboxes and distribution lists, grant delegated access and trace messages that went missing. They also publish SPF, DKIM and DMARC records in stages so other mail systems can trust mail from your domain.",
    analogy: "SPF is the list of approved post offices, DKIM is a wax seal on each letter, and DMARC tells receivers what to do when the seal or post office is wrong.",
    visuals: [
      {
        type: "compare",
        title: "Three ways to share mail",
        columns: [
          { title: "Shared mailbox", points: ["One inbox many people read", "No sign-in of its own", "No licence needed up to 50 GB", "Access via Full Access and Send As"] },
          { title: "Distribution list", points: ["An address that copies mail to members", "No inbox or stored mail", "Good for announcements", "Members get their own copy"] },
          { title: "Microsoft 365 group", points: ["Shared inbox, calendar and files", "Backs a Team or SharePoint site", "Owners manage membership", "Good for project teams"] },
        ],
      },
      {
        type: "flow",
        title: "Staged email authentication rollout",
        steps: [
          { label: "SPF with ~all", detail: "List every system that sends as your domain" },
          { label: "Enable DKIM", detail: "Publish two CNAMEs, then turn signing on" },
          { label: "DMARC p=none", detail: "Collect reports, change nothing yet" },
          { label: "Fix unknown senders", detail: "Add or remove sources the reports reveal" },
          { label: "Tighten", detail: "Move to p=quarantine, then p=reject" },
        ],
      },
    ],
    keyPoints: [
      "An alias is an extra address on the same mailbox; it does not create a new mailbox.",
      "Full Access lets someone open a mailbox; Send As and Send on Behalf control how they send.",
      "Message trace shows whether Microsoft received, delivered, filtered or failed a message.",
      "SPF allows at most 10 DNS lookups; too many includes break it.",
      "Start DMARC at p=none and only tighten once reports show all real senders pass.",
    ],
    terms: [
      { term: "Alias (proxy address)", meaning: "An extra email address that delivers to an existing mailbox." },
      { term: "Shared mailbox", meaning: "A mailbox many users open with their own accounts, with no password of its own." },
      { term: "Send As", meaning: "Permission to send mail that looks exactly like it came from the mailbox." },
      { term: "SPF", meaning: "DNS TXT record listing the servers allowed to send mail for a domain." },
      { term: "DKIM", meaning: "A digital signature added to outgoing mail, checked with a public key in DNS." },
      { term: "DMARC", meaning: "DNS policy telling receivers how to treat mail that fails SPF and DKIM alignment." },
    ],
    example: {
      lang: "powershell",
      code: "Connect-ExchangeOnline -UserPrincipalName admin@contoso.com\n# Add an alias to an existing mailbox\nSet-Mailbox -Identity ana -EmailAddresses @{Add=\"ana.lopez@contoso.com\"}\n# Create a shared mailbox and give Ana access\nNew-Mailbox -Shared -Name \"Sales\" -Alias sales\nAdd-MailboxPermission -Identity sales -User ana -AccessRights FullAccess\nAdd-RecipientPermission -Identity sales -Trustee ana -AccessRights SendAs -Confirm:$false",
      caption: "Uses the ExchangeOnlineManagement module with a lab tenant and fictional users.",
    },
    pitfalls: [
      "Publishing a second SPF record instead of editing the first; two SPF records make SPF fail.",
      "Jumping straight to DMARC p=reject and blocking a forgotten sender such as a billing system.",
      "Converting a shared mailbox to a user mailbox and back without checking licence and size limits.",
    ],
    check: [
      { q: "A team wants one inbox that several people answer. Which object fits best?", a: "A shared mailbox, with Full Access and Send As granted to the team members." },
      { q: "Why start DMARC with p=none?", a: "It produces reports about who sends as your domain without affecting delivery, so you can fix senders first." },
      { q: "What does message trace tell you?", a: "Whether Exchange Online received a message and what happened to it: delivered, failed, quarantined or filtered as spam." },
    ],
  },

  "m365-core-admin/teams-admin-basics": {
    summary:
      "Teams behaviour is controlled by policies: meeting policies decide things like recording and lobby rules, and messaging policies decide things like editing, deleting and GIFs. Policies are assigned to users directly, through groups, or fall back to the org-wide default. For people outside your company, guest access adds them into your teams, while external access lets you chat and meet with other organisations without adding them.",
    analogy: "Guest access hands a visitor a building pass; external access is a phone line between two separate buildings.",
    visuals: [
      {
        type: "layers",
        title: "Which policy a user actually gets",
        layers: [
          { label: "Direct assignment", detail: "Assigned to the user; always wins" },
          { label: "Group assignment, rank 1", detail: "Highest-ranked group the user is in" },
          { label: "Group assignment, lower ranks", detail: "Used only if no higher rank applies" },
          { label: "Global (Org-wide default)", detail: "Applies when nothing else does" },
        ],
      },
      {
        type: "compare",
        title: "Guest access versus external access",
        columns: [
          { title: "Guest access", points: ["Person is added to your team", "Gets a guest account in your Entra ID", "Can use channels and team files", "You can review and remove them"] },
          { title: "External access", points: ["Chat, call and meet across organisations", "No account in your directory", "Cannot see your teams or files", "Controlled by allowed or blocked domains"] },
        ],
      },
    ],
    keyPoints: [
      "Edit a custom policy for a pilot instead of changing the Global policy everyone gets.",
      "A direct assignment beats any group assignment; group assignments are ordered by rank.",
      "Policy changes can take several hours to reach users, so plan test time.",
      "Use guest access for ongoing shared work, external access for quick contact.",
    ],
    terms: [
      { term: "Meeting policy", meaning: "Settings for meetings a user organises, such as recording, transcription and lobby." },
      { term: "Messaging policy", meaning: "Settings for chat and channel messages, such as editing, deleting and GIFs." },
      { term: "Global (Org-wide default)", meaning: "The built-in policy that applies when no other is assigned." },
      { term: "Group policy assignment", meaning: "Assigning a policy to a group so its members inherit it, ordered by rank." },
      { term: "Guest access", meaning: "Adding an outside person to your teams as a guest user." },
      { term: "External access", meaning: "Federation that lets users talk to people in other organisations without adding them." },
    ],
    example: {
      lang: "powershell",
      code: "Connect-MicrosoftTeams\nNew-CsTeamsMeetingPolicy -Identity \"Pilot-NoRecording\" -AllowCloudRecording $false\n# Assign to the pilot group at rank 1\nNew-CsGroupPolicyAssignment -GroupId \"<pilot-group-id>\" `\n  -PolicyType TeamsMeetingPolicy -PolicyName \"Pilot-NoRecording\" -Rank 1\n# Confirm what one pilot user receives and where it came from\nGet-CsUserPolicyAssignment -Identity ana@contoso.com -PolicyType TeamsMeetingPolicy",
      caption: "Uses the MicrosoftTeams PowerShell module in a lab tenant.",
    },
    pitfalls: [
      "Changing the Global policy to test something and affecting every user at once.",
      "Expecting a group assignment to work while the user also has a direct assignment that overrides it.",
      "Turning on guest access in Teams but forgetting that Entra and SharePoint sharing settings also apply.",
    ],
    check: [
      { q: "A user is in two groups with different meeting policies. Which applies?", a: "The policy from the group with the higher rank (lower rank number), unless the user has a direct assignment." },
      { q: "A partner needs to work in a shared channel's files for months. Guest or external access?", a: "Guest access, because external access cannot reach your teams or files." },
      { q: "You assigned a policy ten minutes ago and the pilot user sees no change. Is it broken?", a: "Not necessarily; policy changes can take hours to apply. Confirm the assignment with Get-CsUserPolicyAssignment and wait." },
    ],
  },

  "m365-core-admin/sharepoint-onedrive-admin": {
    summary:
      "SharePoint holds team and project files in sites, and OneDrive holds each person's own files. Admins set the outer sharing limit for the whole organisation, then sites can be equal or stricter, never looser. Admins also decide what happens to a leaver's OneDrive and know how to bring back deleted files and sites.",
    analogy: "The organisation sharing setting is the front gate; each site can lock its own door tighter but cannot leave it wider than the gate.",
    visuals: [
      {
        type: "layers",
        title: "Sharing settings narrow from top to bottom",
        layers: [
          { label: "Organisation (SharePoint)", detail: "Anyone, new and existing guests, existing guests, or only your org" },
          { label: "Organisation (OneDrive)", detail: "Same or stricter than SharePoint" },
          { label: "Site", detail: "Same or stricter than the organisation" },
          { label: "Link", detail: "Specific people, people in your org, or anyone" },
        ],
      },
      {
        type: "flow",
        title: "What happens to a leaver's OneDrive",
        steps: [
          { label: "User deleted", detail: "Account removed in Entra or the admin center" },
          { label: "Manager gets access", detail: "Manager, or a secondary owner, is emailed a link" },
          { label: "Retention period", detail: "Default 30 days, adjustable by admins" },
          { label: "Moved to deleted sites", detail: "Restorable for a limited time" },
          { label: "Permanently removed", detail: "Unless a retention policy still holds it" },
        ],
      },
    ],
    keyPoints: [
      "Set the organisation sharing limit first; sites and OneDrive cannot exceed it.",
      "Make specific-people links the default so files go only to named recipients.",
      "A group-connected site's owners and members come from its Microsoft 365 group.",
      "Copy what a leaver's manager needs before the OneDrive retention period ends.",
      "Recycle bins keep deleted items for 93 days; Files Restore can roll back 30 days.",
    ],
    terms: [
      { term: "Sharing capability", meaning: "The widest kind of external sharing allowed at the organisation or site level." },
      { term: "Specific-people link", meaning: "A sharing link that works only for the people named when it was created." },
      { term: "Group-connected site", meaning: "A team site created with a Microsoft 365 group, often by creating a Team." },
      { term: "OneDrive retention for deleted users", meaning: "How long a deleted user's OneDrive is kept before it is removed." },
      { term: "Site recycle bin", meaning: "Two-stage bin that holds deleted files and folders for up to 93 days." },
    ],
    example: {
      lang: "powershell",
      code: "Connect-SPOService -Url https://contoso-admin.sharepoint.com\n# Allow sharing only with guests already in the directory\nSet-SPOTenant -SharingCapability ExistingExternalUserSharingOnly\n# Default new links to specific people\nSet-SPOTenant -DefaultSharingLinkType Direct\n# Keep leavers' OneDrive for 180 days\nSet-SPOTenant -OrphanedPersonalSitesRetentionPeriod 180\n# List deleted sites that can still be restored\nGet-SPODeletedSite",
      caption: "Uses the SharePoint Online Management Shell against a lab tenant.",
    },
    pitfalls: [
      "Loosening a site's sharing and then wondering why it is still blocked: the organisation limit wins.",
      "Removing a user from a group-connected site in site permissions instead of from the Microsoft 365 group.",
      "Assuming the OneDrive retention period is a backup; after it ends the data is gone unless a retention policy holds it.",
    ],
    check: [
      { q: "The organisation allows existing guests only. Can a site owner allow Anyone links?", a: "No. A site can be the same or stricter than the organisation setting, never looser." },
      { q: "Who can reach a deleted user's OneDrive by default?", a: "Their manager, who is given access automatically; if no manager is set, a secondary owner if configured." },
      { q: "A whole library was encrypted by ransomware yesterday. Which tool helps most?", a: "Files Restore (Restore this library), which rolls the library back to a time in the last 30 days." },
    ],
  },
};

export default explainers;
