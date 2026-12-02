import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "entra-strong-auth/entra-auth-methods": {
    summary:
      "Authentication methods are the ways a user proves who they are in Microsoft Entra ID: a password, an Authenticator app prompt, a passkey, a text message and more. Some methods are far stronger than others, so you choose which ones to allow in the Authentication methods policy, require the strong ones with authentication strengths, and let users fix forgotten passwords with self-service password reset (SSPR). A good setup also plans how a user gets back in after losing a phone or key.",
    analogy: "A password is a house key anyone can copy; a passkey is a key cut for one door that refuses to work in a fake lock.",
    visuals: [
      {
        type: "layers",
        title: "Sign-in methods from weakest to strongest",
        layers: [
          { label: "Phishing-resistant", detail: "Passkeys (FIDO2), Windows Hello for Business, certificate-based auth" },
          { label: "Passwordless app sign-in", detail: "Microsoft Authenticator phone sign-in with number matching" },
          { label: "App-based MFA", detail: "Authenticator push or a one-time code with a password" },
          { label: "Phone-based MFA", detail: "SMS or voice call codes; can be intercepted or SIM-swapped" },
          { label: "Password only", detail: "Easy to guess, reuse, phish or spray" },
        ],
      },
      {
        type: "flow",
        title: "Bootstrapping a new user straight to a passkey",
        steps: [
          { label: "Issue a Temporary Access Pass", detail: "Short-lived code, usable once" },
          { label: "User signs in with the pass", detail: "No password needed on day one" },
          { label: "Register a passkey", detail: "In Security info, on a key or in Authenticator" },
          { label: "Register a backup method", detail: "Second passkey or Authenticator" },
          { label: "Pass expires", detail: "From now on the user signs in with the passkey" },
        ],
      },
    ],
    keyPoints: [
      "Manage which methods are allowed, and for whom, in the Authentication methods policy.",
      "Passkeys, Windows Hello for Business and certificate-based authentication resist phishing; SMS and voice do not.",
      "Authentication strengths let a Conditional Access policy demand a specific class of method, not just any MFA.",
      "SSPR lets users reset their own password after proving identity with registered methods; admins always need two.",
      "Plan recovery before rollout: a backup method per user and a help desk process using a Temporary Access Pass.",
    ],
    terms: [
      { term: "MFA", meaning: "Multifactor authentication: two or more different kinds of proof, such as something you know and something you have." },
      { term: "Passkey (FIDO2)", meaning: "A key pair bound to the real sign-in site; the private key never leaves the device or security key." },
      { term: "Authentication strength", meaning: "A named set of allowed method combinations that a Conditional Access policy can require." },
      { term: "SSPR", meaning: "Self-service password reset: users unlock or reset their own account without calling the help desk." },
      { term: "Temporary Access Pass", meaning: "A time-limited passcode an admin issues so a user can sign in and register methods." },
    ],
    pitfalls: [
      "Turning on SMS for everyone as the main method, then struggling to move users to stronger ones later.",
      "Rolling out passkeys with no second method per user, so a lost key becomes a help desk emergency.",
      "Letting the help desk reset MFA over a phone call without verifying the caller, which attackers exploit.",
    ],
    check: [
      { q: "Why is a passkey phishing-resistant while an Authenticator code is not?", a: "The passkey only signs a challenge for the real site's domain, so a fake site gets nothing usable. A code can be typed into a fake site and replayed." },
      { q: "What does an authentication strength add on top of 'require MFA'?", a: "It restricts which methods count, for example only phishing-resistant ones, instead of accepting any second factor." },
      { q: "How should a user with no working method get back in?", a: "After identity checks, the help desk issues a short-lived Temporary Access Pass so the user can register new methods." },
    ],
  },

  "entra-strong-auth/entra-conditional-access": {
    summary:
      "Conditional Access is the policy engine in Microsoft Entra ID that decides, at each sign-in, whether to allow access, ask for more proof or block. Each policy says who and what it applies to, under which conditions, and which controls to enforce. Rolling it out safely means excluding emergency accounts, testing in report-only mode with a pilot group, and keeping a quick way to switch a policy off.",
    analogy: "It is a building's security desk: it checks who you are, where you came from and what you are carrying, then waves you through, asks for ID or turns you away.",
    visuals: [
      {
        type: "flow",
        title: "How one Conditional Access policy is evaluated",
        steps: [
          { label: "Sign-in arrives", detail: "User, app, device, location, risk" },
          { label: "Assignments match?", detail: "Users and target resources, minus exclusions" },
          { label: "Conditions match?", detail: "Platform, location, client app, risk" },
          { label: "Apply grant control", detail: "Block, or require MFA, strength or compliant device" },
          { label: "Apply session control", detail: "Sign-in frequency, app restrictions" },
        ],
      },
      {
        type: "cycle",
        title: "Safe rollout loop",
        steps: [
          { label: "Design", detail: "One goal per policy, with exclusions written down" },
          { label: "Report-only", detail: "Policy logs what it would do; nothing is enforced" },
          { label: "Review results", detail: "Sign-in logs and the insights workbook" },
          { label: "Enforce for pilot", detail: "Small group, then wider rings" },
          { label: "Monitor and adjust", detail: "Turn off or edit if users are blocked" },
        ],
      },
    ],
    keyPoints: [
      "Conditional Access needs Microsoft Entra ID P1; security defaults are the free, fixed alternative and cannot run alongside it.",
      "All matching policies apply together: a block in any one wins, and every grant requirement must be met.",
      "Always exclude at least two cloud-only emergency access accounts and protect them with phishing-resistant methods.",
      "Run new policies in report-only mode first, then enforce for a pilot group before everyone.",
      "Rollback is setting the policy state back to off or report-only; record the policy ID so you can do it fast.",
    ],
    terms: [
      { term: "Signal", meaning: "A fact about the sign-in, such as user, app, device state, IP location or risk level." },
      { term: "Assignment", meaning: "Which users, groups, roles and target resources a policy includes or excludes." },
      { term: "Grant control", meaning: "What the user must satisfy to get in: MFA, an authentication strength, a compliant device, or block." },
      { term: "Report-only mode", meaning: "A policy state that evaluates and logs the result but enforces nothing." },
      { term: "Emergency access account", meaning: "A tightly guarded break-glass admin account excluded from policies so you cannot lock yourself out." },
    ],
    example: {
      lang: "powershell",
      code: "Connect-MgGraph -Scopes \"Policy.ReadWrite.ConditionalAccess\",\"Policy.Read.All\"\n$policy = @{\n  displayName = \"CA01 Require MFA for all users (pilot)\"\n  state       = \"enabledForReportingButNotEnforced\"   # report-only\n  conditions  = @{\n    users        = @{ includeGroups = @(\"<pilot-group-id>\"); excludeUsers = @(\"<breakglass1-id>\",\"<breakglass2-id>\") }\n    applications = @{ includeApplications = @(\"All\") }\n    clientAppTypes = @(\"all\")\n  }\n  grantControls = @{ operator = \"OR\"; builtInControls = @(\"mfa\") }\n}\nNew-MgIdentityConditionalAccessPolicy -BodyParameter $policy",
      caption: "Create a report-only MFA policy for a pilot group with two emergency accounts excluded.",
    },
    pitfalls: [
      "Creating a block policy for All users with no exclusions and locking every admin out, including yourself.",
      "Jumping straight from design to enforced for everyone without reading report-only results.",
      "Excluding a large group to fix one complaint, quietly leaving many users unprotected.",
    ],
    check: [
      { q: "Two policies match a sign-in: one requires MFA, the other requires a compliant device. What must the user do?", a: "Satisfy both, because every matching policy's grant controls must be met." },
      { q: "What does report-only mode change for users?", a: "Nothing is enforced. The result is only recorded in the sign-in logs for review." },
      { q: "Why keep two emergency access accounts rather than one?", a: "So one lost credential or failed method does not leave you with no way back into the tenant." },
    ],
  },

  "entra-strong-auth/entra-signin-troubleshooting": {
    summary:
      "When someone cannot sign in, the Microsoft Entra sign-in logs usually say why. Each entry records the user, app, device, location, the error code and which Conditional Access policies applied. Reading the Basic info, Authentication details, Device info and Conditional Access tabs in order, and testing with the What If tool, lets you tell a policy block from a failed MFA challenge or a non-compliant device.",
    analogy: "The sign-in log is the security desk's visitor book: every attempt, the reason it was refused and which rule the guard followed.",
    visuals: [
      {
        type: "tree",
        title: "Common reasons for a blocked sign-in",
        root: "Sign-in failed",
        children: [
          { label: "Credentials", children: ["50126 wrong username or password", "50053 account locked", "50057 account disabled"] },
          { label: "MFA challenge", children: ["50074 or 50076 MFA required (interrupt)", "500121 MFA not completed", "User denied or ignored the prompt"] },
          { label: "Conditional Access", children: ["53003 blocked by a policy", "Check the Conditional Access tab"] },
          { label: "Device", children: ["53000 device not compliant", "Device not registered or not recognised"] },
        ],
      },
    ],
    keyPoints: [
      "Start from the user's report: time, app, device and error text with its correlation ID.",
      "Filter sign-in logs by user and time, then open the failed entry; interrupt entries are often normal steps, not the root failure.",
      "The Conditional Access tab shows every evaluated policy with Success, Failure, Not applied or a report-only result.",
      "Device info shows whether the device was registered, compliant and managed when it signed in.",
      "The What If tool predicts which policies apply to a made-up sign-in, so you can test a fix before the user retries.",
    ],
    terms: [
      { term: "Sign-in log", meaning: "Record of each interactive and non-interactive sign-in, kept 7 days on the free tier and 30 days with P1 or P2." },
      { term: "Error code (AADSTS)", meaning: "A number explaining the failure, such as 53003 for a Conditional Access block." },
      { term: "Correlation ID", meaning: "An ID shown to the user and logged, used to find the exact entry." },
      { term: "Interrupt", meaning: "A sign-in step that paused for more input, like an MFA prompt; not always a real failure." },
      { term: "What If tool", meaning: "A Conditional Access tool that simulates a sign-in and lists which policies would apply." },
    ],
    example: {
      lang: "powershell",
      code: "Connect-MgGraph -Scopes \"AuditLog.Read.All\",\"Directory.Read.All\"\n$upn = \"alex@contoso.com\"\nGet-MgAuditLogSignIn -Filter \"userPrincipalName eq '$upn'\" -Top 10 |\n  Select-Object CreatedDateTime, AppDisplayName,\n    @{n=\"Error\";e={$_.Status.ErrorCode}},\n    @{n=\"Reason\";e={$_.Status.FailureReason}},\n    ConditionalAccessStatus",
      caption: "List a user's last ten sign-ins with error codes and the Conditional Access outcome.",
    },
    pitfalls: [
      "Reading only the first failed row; an MFA interrupt is often followed by the real error a few seconds later.",
      "Changing a policy before confirming which policy actually caused the failure.",
      "Forgetting non-interactive sign-ins, where background token refreshes from apps fail quietly.",
    ],
    check: [
      { q: "A failed sign-in shows error 53003. Where do you look next?", a: "The Conditional Access tab, to find the policy with result Failure and see which control it required." },
      { q: "What is the difference between 50074 and 500121?", a: "50074 means strong authentication was required, an interrupt; 500121 means the MFA challenge was attempted but not completed." },
      { q: "Why use What If before telling the user to retry?", a: "It shows whether your change makes the policies apply the way you expect, without needing a real sign-in." },
    ],
  },
};

export default explainers;
