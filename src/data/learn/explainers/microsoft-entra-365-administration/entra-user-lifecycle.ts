import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "entra-user-lifecycle/entra-user-and-group-admin": {
    summary:
      "Entra ID holds two kinds of people: members, who belong to your organisation, and guests, who are invited from outside and keep signing in with their own account. Groups bundle people so you grant access, licences and policies once instead of user by user. Choosing the right group type and membership style decides how much manual work you do later.",
    analogy:
      "Assigned membership is a guest list you write by hand; dynamic membership is a rule at the door such as 'everyone from the Sales department'.",
    visuals: [
      {
        type: "compare",
        title: "Security groups vs Microsoft 365 groups",
        columns: [
          { title: "Security group", points: ["Grants access to apps, files and resources", "Members: users, devices, service principals, groups", "Used for licences and Conditional Access", "No mailbox or site of its own"] },
          { title: "Microsoft 365 group", points: ["Collaboration: shared mailbox, calendar, SharePoint site", "Members: users only", "Can become a Microsoft Teams team", "Has owners who can manage members"] },
        ],
      },
      {
        type: "tree",
        title: "People and groups in the directory",
        root: "Contoso tenant",
        children: [
          { label: "Users", children: ["Members: anna@contoso.com", "Guests: sam_fabrikam.com#EXT#@contoso.onmicrosoft.com"] },
          { label: "Security groups", children: ["Assigned: SG-Finance-App", "Dynamic: SG-All-Sales"] },
          { label: "Microsoft 365 groups", children: ["Project Apollo (team, site, mailbox)"] },
        ],
      },
    ],
    keyPoints: [
      "Create members for staff; invite guests for partners so they keep their own credentials.",
      "Use security groups to grant access; use Microsoft 365 groups for teams that work together.",
      "Assigned membership is edited by hand; dynamic membership follows a rule on user or device attributes.",
      "Dynamic groups need Entra ID P1 for the users they cover, and clean attributes such as department.",
      "Give every group a clear name and at least one owner.",
    ],
    terms: [
      { term: "Member user", meaning: "An account that belongs to your organisation, with userType Member." },
      { term: "Guest user", meaning: "An outside person invited through B2B collaboration, with userType Guest." },
      { term: "Security group", meaning: "A group used to grant access to resources, licences and policies." },
      { term: "Microsoft 365 group", meaning: "A collaboration group with a shared mailbox, calendar and SharePoint site." },
      { term: "Dynamic membership", meaning: "Membership calculated from a rule, such as user.department -eq \"Sales\"." },
    ],
    example: {
      lang: "text",
      code: "Dynamic rule for all enabled Sales staff in the UK:\n\n(user.department -eq \"Sales\") -and (user.country -eq \"United Kingdom\") -and (user.accountEnabled -eq true)",
      caption: "Membership updates automatically when HR data changes the department or country.",
    },
    pitfalls: [
      "Building dynamic rules on attributes nobody keeps up to date, so people silently fall out of groups.",
      "Leaving groups without owners, so nobody can say who should be in them.",
      "Creating member accounts for contractors who already have their own company account; invite them as guests.",
    ],
    check: [
      { q: "A partner needs to open one SharePoint site. Member or guest?", a: "Guest. They sign in with their own organisation's account and you can remove access cleanly." },
      { q: "Can a dynamic group also have members added by hand?", a: "No. Membership is either assigned or dynamic, never both." },
      { q: "Which group type creates a mailbox and a SharePoint site?", a: "A Microsoft 365 group." },
    ],
  },

  "entra-user-lifecycle/entra-licenses-and-lifecycle": {
    summary:
      "Every employee goes through three moments: joining, moving to a new role, and leaving. If groups drive access and licences, each moment becomes a small set of group changes plus a few service steps. Leaving needs the most care: block sign-in, revoke sessions, hand over mail and files, and keep data for as long as the rules require.",
    visuals: [
      {
        type: "cycle",
        title: "Joiner, mover, leaver",
        steps: [
          { label: "Joiner", detail: "Create account, add to role groups, licence via group" },
          { label: "Working", detail: "Access follows group membership" },
          { label: "Mover", detail: "Swap old role groups for new ones, review leftovers" },
          { label: "Leaver", detail: "Block sign-in, revoke sessions, hand over data" },
          { label: "Retention", detail: "Keep mailbox and files as policy requires, then delete" },
        ],
      },
      {
        type: "flow",
        title: "Safe order for a leaver",
        steps: [
          { label: "Block sign-in", detail: "Set account disabled" },
          { label: "Revoke sessions", detail: "Invalidate refresh tokens and browser sessions" },
          { label: "Disable devices", detail: "Stop registered devices getting new tokens" },
          { label: "Hand over", detail: "Shared mailbox and OneDrive access for the manager" },
          { label: "Remove licences", detail: "After data is safe, free the seats" },
        ],
      },
    ],
    keyPoints: [
      "Group-based licensing assigns licences to everyone in a group; it needs Entra ID P1 or a plan that includes it.",
      "Users need a usage location before a licence can be assigned.",
      "A mover keeps nothing from the old role by default: remove old groups, add new ones.",
      "Revoking sessions stops new tokens, but an access token already issued can work until it expires, by default 60 to 90 minutes.",
      "Hand over mail and files before removing licences or deleting the user.",
    ],
    terms: [
      { term: "Group-based licensing", meaning: "Assigning licences to a group so members get them automatically." },
      { term: "Usage location", meaning: "The country of a user, required for licence assignment because services vary by country." },
      { term: "Revoke sessions", meaning: "Invalidate a user's refresh tokens and session cookies so they must sign in again." },
      { term: "Shared mailbox", meaning: "A mailbox several people can open; a leaver's mailbox can be converted to one." },
      { term: "Soft delete", meaning: "A deleted user stays in Deleted users for 30 days and can be restored." },
    ],
    pitfalls: [
      "Removing the licence first, which starts the clock on deleting the mailbox before anyone has handed it over.",
      "Only disabling the account and forgetting to revoke sessions, so open sessions keep working.",
      "Treating a mover as a joiner and adding new groups without removing the old ones.",
    ],
    check: [
      { q: "Why must you set usage location before licensing a user?", a: "Some services are not available in every country, so Microsoft needs it before it can assign a licence." },
      { q: "What should happen to a leaver's mailbox before their licence is removed?", a: "Convert it to a shared mailbox or hand it over, so the data stays reachable." },
    ],
  },

  "entra-user-lifecycle/entra-admin-delegation": {
    summary:
      "Delegation means giving each admin the smallest role that covers their job, over the smallest set of users, for the shortest time. Entra does this with built-in roles, administrative units that limit a role to some users or groups, and eligible assignments that are activated only when needed. A help desk that resets passwords for one office is the classic example.",
    analogy:
      "An administrative unit is a key that opens only the London office doors; an eligible assignment is a key you sign out from reception for an hour.",
    visuals: [
      {
        type: "layers",
        title: "Three ways to narrow admin access",
        layers: [
          { label: "What: the role", detail: "Helpdesk Administrator instead of User or Global Administrator" },
          { label: "Where: the scope", detail: "Administrative unit London instead of the whole tenant" },
          { label: "When: the time", detail: "Eligible in PIM, activated for a few hours with a reason" },
        ],
      },
      {
        type: "sequence",
        title: "A help-desk reset inside an administrative unit",
        actors: ["Help-desk agent", "Entra ID", "User in London AU"],
        messages: [
          { from: 0, to: 1, label: "Activate eligible Helpdesk Administrator role" },
          { from: 1, to: 0, label: "Role active for 4 hours" },
          { from: 0, to: 1, label: "Reset password for user in London AU" },
          { from: 1, to: 2, label: "Temporary password set, change at next sign-in" },
          { from: 0, to: 1, label: "Try to reset a user outside the AU" },
          { from: 1, to: 0, label: "Denied: outside the role's scope" },
        ],
      },
    ],
    keyPoints: [
      "Pick the role from the task: Helpdesk or Password Administrator for resets, not User Administrator.",
      "Administrative units restrict some roles to the users, groups or devices inside the unit.",
      "Each admin with an AU-scoped role needs an Entra ID P1 licence; eligible access through PIM needs P2 or Entra ID Governance.",
      "Help-desk roles cannot reset passwords of most other admins; that protects privileged accounts.",
      "Test delegation by signing in as the help-desk account and trying both allowed and denied actions.",
    ],
    terms: [
      { term: "Administrative unit", meaning: "An Entra container of users, groups or devices that limits where a role applies." },
      { term: "Helpdesk Administrator", meaning: "Built-in role that resets passwords and invalidates refresh tokens for non-admins and some limited admins." },
      { term: "Eligible assignment", meaning: "A role a person may activate when needed, rather than holding it all the time." },
      { term: "Active assignment", meaning: "A role that is in effect now, either permanently or until an end date." },
      { term: "PIM", meaning: "Privileged Identity Management, the Entra feature for eligible, time-limited and approved role activation." },
    ],
    pitfalls: [
      "Giving the help desk User Administrator because it was the first role that worked.",
      "Scoping a role to an administrative unit but leaving the users outside the unit, so the help desk cannot do its job.",
      "Never reviewing role holders, so people keep roles years after changing jobs.",
    ],
    check: [
      { q: "Which two settings narrow where and when a help-desk role applies?", a: "An administrative unit scope (where) and an eligible assignment through PIM (when)." },
      { q: "Can a Helpdesk Administrator reset a Global Administrator's password?", a: "No. That needs a more privileged role such as Privileged Authentication Administrator." },
    ],
  },
};

export default explainers;
