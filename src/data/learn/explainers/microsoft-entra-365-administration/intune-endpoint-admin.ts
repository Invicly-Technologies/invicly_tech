import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "intune-endpoint-admin/entra-device-states": {
    summary:
      "A device can have its own identity in Microsoft Entra ID in three ways: Microsoft Entra registered (usually personal devices), Microsoft Entra joined (company Windows devices that sign in with Entra accounts) and Microsoft Entra hybrid joined (joined to on-premises Active Directory and to Entra). Device identity is separate from Intune management and from the user's own sign-in. Keeping those three apart is the key to troubleshooting device access.",
    analogy: "Device identity is the car's registration plate, Intune is the service garage that checks it, and the user's sign-in is the driver's licence.",
    visuals: [
      {
        type: "compare",
        title: "The three device identity states",
        columns: [
          { title: "Entra registered", points: ["Personal or BYOD devices", "Windows, macOS, iOS, Android", "User signs in with a local or personal account", "Work account added to the device"] },
          { title: "Entra joined", points: ["Company-owned Windows devices", "User signs in with an Entra account", "No on-premises AD needed", "Often set up with Autopilot"] },
          { title: "Entra hybrid joined", points: ["Joined to on-premises AD and Entra", "User signs in with an AD account", "Needs directory sync", "Common for existing estates"] },
        ],
      },
      {
        type: "layers",
        title: "Three separate questions about one laptop",
        layers: [
          { label: "User authentication", detail: "Who is signing in, and did they pass MFA?" },
          { label: "Device management", detail: "Is it enrolled in Intune, and is it compliant?" },
          { label: "Device identity", detail: "Does Entra know this device, and how is it joined?" },
        ],
      },
    ],
    keyPoints: [
      "Registered suits personal devices; joined suits company-owned cloud-first Windows devices.",
      "Hybrid joined devices exist in both on-premises AD and Entra ID.",
      "A device can have an Entra identity without being managed by Intune.",
      "Run dsregcmd /status on Windows to see the join state from the device's view.",
      "In the Entra admin center, the Devices list shows join type, MDM and compliance columns.",
    ],
    terms: [
      { term: "Device identity", meaning: "An object in Entra ID representing a device, with its own ID and join type." },
      { term: "Microsoft Entra registered", meaning: "A device with a work account added, but owned and signed in to by the user personally." },
      { term: "Microsoft Entra joined", meaning: "A Windows device whose sign-in is an Entra account, owned by the organisation." },
      { term: "Microsoft Entra hybrid joined", meaning: "A device joined to on-premises AD and also registered in Entra ID." },
      { term: "MDM", meaning: "Mobile device management: a service, such as Intune, that applies settings to enrolled devices." },
      { term: "Primary Refresh Token (PRT)", meaning: "A token on joined or registered Windows devices that enables single sign-on." },
    ],
    example: {
      lang: "text",
      code: "C:\\> dsregcmd /status\n+-------------------------------------+\n| Device State                        |\n+-------------------------------------+\n        AzureAdJoined : YES\n     EnterpriseJoined : NO\n         DomainJoined : NO\n...\n             DeviceId : 1a2b3c4d-0000-0000-0000-000000000001\n...\n          AzureAdPrt : YES",
      caption: "Trimmed output from an Entra joined Windows device. The tool still uses the old AzureAd names.",
    },
    pitfalls: [
      "Assuming a registered device is managed; registration alone applies no Intune policy.",
      "Deleting a device object in Entra to fix a problem and breaking the user's sign-in on that device.",
      "Mixing up DomainJoined (on-premises AD) with AzureAdJoined in dsregcmd output.",
    ],
    check: [
      { q: "A company Windows laptop signs in with an Entra account and has no on-premises domain. Which state is it?", a: "Microsoft Entra joined." },
      { q: "Can a device have an Entra identity but no Intune management?", a: "Yes. Identity and management are separate; the MDM column will be empty or None." },
      { q: "What does dsregcmd /status show when a device is hybrid joined?", a: "Both AzureAdJoined : YES and DomainJoined : YES." },
    ],
  },

  "intune-endpoint-admin/intune-managed-devices": {
    summary:
      "Microsoft Intune manages devices by enrolling them and then sending them policies and apps. You choose an enrolment method per platform and ownership, use Windows Autopilot to set up new company PCs without imaging, and deliver configuration profiles, compliance policies and apps. Rolling each change out through test rings keeps a bad setting from reaching every device at once.",
    analogy: "Enrolment is signing a device up to a club; configuration profiles are the house rules, compliance policies are the membership checks, and test rings are trying a new rule on one table before the whole room.",
    visuals: [
      {
        type: "flow",
        title: "Windows Autopilot user-driven setup",
        steps: [
          { label: "Device registered", detail: "Hardware hash uploaded by vendor, partner or admin" },
          { label: "Profile assigned", detail: "Autopilot profile targets the device group" },
          { label: "User unboxes", detail: "Connects to the internet and signs in with work account" },
          { label: "Entra join and Intune enrol", detail: "Happens automatically during setup" },
          { label: "Enrollment Status Page", detail: "Waits for required apps and policies" },
          { label: "Desktop ready", detail: "User starts work on a managed device" },
        ],
      },
      {
        type: "cycle",
        title: "Test ring rollout for any change",
        steps: [
          { label: "IT ring", detail: "A few admin devices first" },
          { label: "Pilot ring", detail: "Volunteers from each team" },
          { label: "Broad ring", detail: "Everyone else" },
          { label: "Review", detail: "Check reports, errors and tickets, then plan the next change" },
        ],
      },
    ],
    keyPoints: [
      "Pick enrolment by platform and ownership: corporate devices get full management, personal ones lighter controls.",
      "Autopilot registers hardware so a new PC configures itself at first sign-in.",
      "Configuration profiles set things up; compliance policies check things and report a result.",
      "Assign changes to an IT ring, then a pilot ring, then everyone.",
      "Intune needs a licence such as Intune Plan 1, included in Microsoft 365 Business Premium, E3 and E5.",
    ],
    terms: [
      { term: "Enrolment", meaning: "Registering a device with Intune so it can receive policies and apps." },
      { term: "Windows Autopilot", meaning: "A service that sets up new Windows PCs for work from the factory image at first sign-in." },
      { term: "Configuration profile", meaning: "An Intune policy that applies settings, such as Wi-Fi, BitLocker or restrictions." },
      { term: "Compliance policy", meaning: "Rules a device must meet, such as encryption and minimum OS version, to be marked compliant." },
      { term: "Enrollment Status Page", meaning: "A screen during setup that holds the user until required apps and policies install." },
      { term: "Assignment", meaning: "Targeting a policy or app to a group as required, available or uninstall." },
    ],
    pitfalls: [
      "Assigning a new profile to All devices on day one instead of an IT ring.",
      "Creating a configuration profile and a compliance policy that disagree, so devices fail checks they were never told to meet.",
      "Forgetting that Autopilot needs the hardware hash registered before the device is unboxed.",
    ],
    check: [
      { q: "What is the difference between a configuration profile and a compliance policy?", a: "A configuration profile applies settings; a compliance policy checks conditions and marks the device compliant or not." },
      { q: "Why use test rings?", a: "So a faulty setting or app reaches a few devices first and can be fixed before it affects everyone." },
      { q: "What does Autopilot remove the need for?", a: "Building and deploying a custom image to each new PC; the device configures itself from the factory install." },
    ],
  },

  "intune-endpoint-admin/conditional-access-intune": {
    summary:
      "Conditional Access can require that a device is marked as compliant before granting access. Intune evaluates the device against compliance policies and writes the result to the device object in Microsoft Entra ID; at sign-in, Conditional Access reads that result. When the device, Intune and Entra disagree, you trace the same device ID through each view and force a fresh check-in.",
    visuals: [
      {
        type: "sequence",
        title: "From compliance check to access decision",
        actors: ["Device", "Intune", "Entra ID", "App"],
        messages: [
          { from: 0, to: 1, label: "Check in and report settings" },
          { from: 1, to: 0, label: "Compliance result: compliant or not" },
          { from: 1, to: 2, label: "Write isCompliant to device object" },
          { from: 0, to: 2, label: "User signs in, device ID sent" },
          { from: 2, to: 0, label: "Conditional Access checks flag; token or block" },
          { from: 0, to: 3, label: "Call app with token if granted" },
        ],
      },
      {
        type: "compare",
        title: "Three views of the same device",
        columns: [
          { title: "Device", points: ["dsregcmd /status for join state", "Company Portal shows status", "Settings > Access work or school", "Can sync on demand"] },
          { title: "Intune", points: ["Compliance state per policy", "Last check-in time", "Per-setting results", "Sync action"] },
          { title: "Entra", points: ["Device object and ID", "Compliant and MDM columns", "Sign-in log Device info", "Conditional Access result"] },
        ],
      },
    ],
    keyPoints: [
      "Conditional Access does not check the device itself; it trusts the compliance flag Intune wrote to Entra.",
      "The sign-in log must show a device ID; if it is empty, the device was not identified at all.",
      "Match the device ID across the device, Intune and Entra before changing anything.",
      "Force a check-in with Sync from Intune or Company Portal, then retry after the result updates.",
      "Pilot the policy in report-only mode and exclude emergency access accounts.",
    ],
    terms: [
      { term: "Require device to be marked as compliant", meaning: "A Conditional Access grant control that only allows devices Intune reports as compliant." },
      { term: "Compliance state", meaning: "Intune's result for a device: compliant, not compliant, in grace period or not evaluated." },
      { term: "Check-in (sync)", meaning: "When a device contacts Intune to receive policies and report status." },
      { term: "Report-only mode", meaning: "A Conditional Access state that logs what would happen without enforcing it." },
      { term: "Stale device", meaning: "An old device object left behind after a reset or re-enrolment." },
    ],
    example: {
      lang: "text",
      code: "Sign-in log entry (synthetic)\nUser:        ana@contoso.com\nApplication: Office 365 Exchange Online\nStatus:      Failure  53000\nReason:      Device is not in required device state: compliant\nDevice info: DeviceId 1a2b3c4d-...-0001, Join type Microsoft Entra joined,\n             Compliant No, Managed Yes\nCA policy:   CA010 Require compliant device  ->  Failure (grant control not satisfied)",
      caption: "Read the device ID, the compliant flag and the policy that failed.",
    },
    pitfalls: [
      "Signing in from a browser that does not pass device identity, so the device appears unknown.",
      "Looking at a stale device object with the same name instead of the one whose ID is in the sign-in log.",
      "Turning the policy on for all users without report-only testing and an emergency access exclusion.",
    ],
    check: [
      { q: "Where does Conditional Access get the compliance result?", a: "From the compliant flag on the device object in Entra ID, which Intune sets." },
      { q: "The sign-in log shows no device ID. What does that mean?", a: "The device was not identified, often because of the browser or app used, so it cannot count as compliant." },
      { q: "Intune shows compliant but sign-in is still blocked. What do you check first?", a: "That the device ID in the sign-in log matches the device Intune evaluated, and when the device last checked in." },
    ],
  },
};

export default explainers;
