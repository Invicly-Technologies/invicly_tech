import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "intune-endpoint-admin/entra-device-states": {
    plain: [
      "Microsoft Entra ID keeps a list of people, and it can also keep a list of devices. When a laptop or phone gets a record there, we say it has a device identity. That record lets Entra recognise the device when someone signs in from it.",
      "There are three ways a device can be known. Registered usually means a personal phone or laptop where you added your work account. Joined means a company Windows PC where you sign in with your work account. Hybrid joined means an older company PC joined to the office network domain and also known to Entra.",
      "Having a device identity is not the same as being managed. Management means Intune can push settings and check the device. A device can be known to Entra but not managed. It can also be managed but used by a person who failed to sign in properly.",
      "So for any problem, ask three questions. Is the person who they say they are? Does Entra know this device, and how? Is Intune managing it, and does it pass the checks? Each answer comes from a different place.",
      "You can practise with a Windows 11 virtual machine and a trial tenant. Join the VM to Entra in Settings, then look it up in the Entra admin center. If you have no tenant, read the synthetic dsregcmd output in this article and match each line to a state.",
    ],
    deepDive: [
      {
        heading: "Registered, joined and hybrid joined in detail",
        body: "Microsoft Entra registered devices are typically personal. The user signs in to the device with their own account and adds a work account in Settings or by installing Company Portal or the Microsoft Authenticator app. It works on Windows, macOS, iOS and Android.\n\nMicrosoft Entra joined devices are company-owned Windows devices. The person signs in to Windows with their Entra account, and single sign-on to cloud apps works through a Primary Refresh Token. No on-premises domain controller is needed, which suits cloud-first organisations and remote staff.\n\nMicrosoft Entra hybrid joined devices are joined to an on-premises Active Directory domain and also registered in Entra. People sign in with their AD account. Directory synchronisation, normally Microsoft Entra Connect Sync configured for hybrid join, brings the device object into Entra. It suits organisations that still rely on Group Policy or on-premises resources.",
        bullets: ["Registered: bring your own device", "Joined: cloud-first company Windows", "Hybrid joined: existing AD estates", "All three can be managed by Intune"],
      },
      {
        heading: "Separating identity, management and sign-in",
        body: "Three different systems answer three different questions. Entra device identity answers: which device is this, and is it trusted? Intune answers: what settings does it have, and does it meet our rules? User authentication answers: who is using it, and did they pass MFA?\n\nThe Entra device record has columns for each. Join type shows the identity state. MDM shows whether a management service, such as Microsoft Intune, controls it. Compliant shows Intune's last result. A personal phone may be registered with MDM set to None, which means Conditional Access can see it but cannot count it as compliant. A joined PC with MDM set to Microsoft Intune can be marked compliant. When someone says the device is fine, ask which of these three they mean.",
        visual: {
          type: "tree",
          title: "Columns in the Entra device list and what they tell you",
          root: "Entra device record",
          children: [
            { label: "Join type", children: ["Microsoft Entra registered", "Microsoft Entra joined", "Microsoft Entra hybrid joined"] },
            { label: "MDM", children: ["Microsoft Intune", "None"] },
            { label: "Compliant", children: ["Yes", "No", "N/A when unmanaged"] },
            { label: "Activity", children: ["Last sign-in time", "Owner or registered user"] },
          ],
        },
      },
      {
        heading: "Finding a device in Entra and on the device",
        body: "In the Microsoft Entra admin center, open Devices > All devices and search by name. Open the device to see its Device ID, join type, owner, MDM, compliance and activity. Names can repeat, so the Device ID is the reliable key.\n\nOn Windows, run dsregcmd /status in a command prompt. AzureAdJoined : YES means Entra joined. DomainJoined : YES as well means hybrid joined. WorkplaceJoined : YES under User State means a work account was registered. DeviceId should match the ID in the portal. AzureAdPrt : YES means the user has a Primary Refresh Token, so single sign-on should work. With Microsoft Graph PowerShell, Get-MgDevice shows TrustType, where Workplace means registered, AzureAd means joined and ServerAd means hybrid joined.",
        bullets: ["Device ID beats display name", "dsregcmd still uses AzureAd labels", "TrustType: Workplace, AzureAd, ServerAd", "Look for duplicates after re-imaging"],
      },
      {
        heading: "Matching state to scenario",
        body: "Choose the state from ownership and dependencies. A new company laptop for a remote salesperson with no office servers should be Entra joined, ideally set up with Autopilot. A contractor's own MacBook that needs Outlook and Teams should be registered, with app protection policies rather than full device control. A finance PC that needs on-premises file shares and Group Policy today can be hybrid joined, with a plan to move to Entra joined later.\n\nAvoid mixing states on the same device. A Windows PC that is already Entra joined should not also add the same account as a registered work account. If a device shows both, clean up the extra registration. Write the chosen state for each device type into your standards so help desk staff know what normal looks like.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Choosing a device identity state",
        steps: [
          { label: "Who owns it?", detail: "Personal leads to registered" },
          { label: "Company Windows device?", detail: "Prefer Entra joined" },
          { label: "Needs on-premises AD today?", detail: "Hybrid joined as a bridge" },
          { label: "Plan management", detail: "Enrol in Intune for company devices" },
          { label: "Record the standard", detail: "Write it down for help desk" },
        ],
      },
    ],
    examples: [
      {
        title: "Two devices, both called LAPTOP-ANA",
        explanation: "Ana's laptop was reset and set up again. The Entra device list now shows two LAPTOP-ANA entries. Step 1: on the laptop, run dsregcmd /status and note the DeviceId. Step 2: in Entra, open both entries and compare IDs. The one with the matching ID and a recent sign-in is current; the other has activity from six weeks ago. Step 3: disable the stale one first and wait a few days for complaints. Step 4: then delete it. Rollback: re-enable the disabled object if something breaks.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"Device.Read.All\"\nGet-MgDevice -Filter \"displayName eq 'LAPTOP-ANA'\" |\n  Select-Object DisplayName, DeviceId, TrustType, IsManaged, IsCompliant,\n    ApproximateLastSignInDateTime",
        },
      },
      {
        title: "Reading three dsregcmd outputs",
        explanation: "Device A shows AzureAdJoined : YES and DomainJoined : NO, so it is Entra joined. Device B shows AzureAdJoined : YES and DomainJoined : YES, so it is hybrid joined. Device C shows AzureAdJoined : NO, DomainJoined : NO and, under User State, WorkplaceJoined : YES, so the user registered a work account on a personal PC. Only A and B are company-joined; whether any of them is managed is a separate check in Intune.",
        code: {
          lang: "text",
          code: "A:  AzureAdJoined : YES   DomainJoined : NO\nB:  AzureAdJoined : YES   DomainJoined : YES\nC:  AzureAdJoined : NO    DomainJoined : NO    WorkplaceJoined : YES",
        },
      },
    ],
    cheatSheet: [
      "Registered = personal device with a work account added",
      "Joined = company Windows signing in with an Entra account",
      "Hybrid joined = on-premises AD domain plus Entra; needs sync",
      "Identity (Entra), management (Intune) and sign-in (user) are separate checks",
      "dsregcmd /status: AzureAdJoined, DomainJoined, WorkplaceJoined, AzureAdPrt",
      "Get-MgDevice TrustType: Workplace, AzureAd, ServerAd",
      "Use Device ID, not name, to match records",
    ],
    quiz: [
      {
        q: "A contractor adds their work account to a personal iPhone. What is the device state?",
        options: ["Microsoft Entra joined", "Microsoft Entra registered", "Microsoft Entra hybrid joined", "Not in Entra at all"],
        answer: 1,
        why: "Personal devices with a work account added are registered.",
      },
      {
        q: "dsregcmd shows AzureAdJoined : YES and DomainJoined : YES. What does that mean?",
        options: ["Registered only", "Joined to on-premises AD only", "Two duplicate device objects", "Hybrid joined"],
        answer: 3,
        why: "Being joined to both the on-premises domain and Entra is hybrid join.",
      },
      {
        q: "An Entra joined device shows MDM: None. What is true?",
        options: ["It has a device identity but Intune does not manage it", "It cannot be signed in to", "It is hybrid joined", "It is automatically compliant"],
        answer: 0,
        why: "Join type and management are separate; MDM None means no management service controls it.",
      },
      {
        q: "Two device objects share a name. Which field reliably tells them apart?",
        options: ["Display name", "Operating system", "Device ID", "Owner"],
        answer: 2,
        why: "The Device ID is unique; names and owners can repeat after a reset.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Run dsregcmd /status on a Windows machine (or read the synthetic output in this article) and write down the join state and Device ID.",
        hint: "Look at the Device State section first, then User State.",
        solution: "Device State: AzureAdJoined YES, DomainJoined NO -> Entra joined\nDeviceId: 1a2b3c4d-0000-0000-0000-000000000001\nUser State: WorkplaceJoined NO\nSSO State: AzureAdPrt YES -> single sign-on available",
      },
      {
        level: "medium",
        task: "In a trial tenant, join a Windows 11 VM to Entra, then find it in the Entra admin center and confirm join type, owner and Device ID match.",
        hint: "Settings > Accounts > Access work or school > Connect > Join this device to Microsoft Entra ID.",
        solution: "1. VM: Settings > Accounts > Access work or school > Connect\n2. Choose Join this device to Microsoft Entra ID; sign in as test1\n3. dsregcmd /status -> AzureAdJoined YES, note DeviceId\n4. Entra admin center > Devices > All devices > search VM name\n5. Evidence: Join type Microsoft Entra joined, same Device ID, owner test1\nCleanup: disconnect in Settings, then delete the device object",
      },
      {
        level: "hard",
        task: "Write a read-only Graph PowerShell report that counts devices by TrustType and lists devices with no sign-in in 90 days as stale candidates.",
        hint: "ApproximateLastSignInDateTime can be compared with (Get-Date).AddDays(-90).",
        solution: "Connect-MgGraph -Scopes \"Device.Read.All\"\n$all = Get-MgDevice -All\n$all | Group-Object TrustType | Select-Object Name, Count\n$cut = (Get-Date).AddDays(-90)\n$all | Where-Object { $_.ApproximateLastSignInDateTime -lt $cut } |\n  Select-Object DisplayName, DeviceId, TrustType, ApproximateLastSignInDateTime\n# Review with owners, disable first, delete later",
      },
    ],
    faq: [
      { q: "Is Entra joined the same as Intune enrolled?", a: "No. Joining gives the device an identity in Entra. Enrolling in Intune gives it management. Automatic enrolment often does both during setup, but they are separate steps." },
      { q: "Why does dsregcmd still say AzureAd?", a: "The tool kept its older field names after Azure AD was renamed Microsoft Entra ID. AzureAdJoined means Entra joined." },
      { q: "Should new company PCs be hybrid joined?", a: "Microsoft recommends Entra join for new Windows devices where possible. Use hybrid join only when you still depend on on-premises AD features." },
      { q: "Is it safe to delete a device in Entra?", a: "Deleting can break sign-in and single sign-on on that device. Disable stale objects first and delete them only after confirming nothing depends on them." },
    ],
  },

  "intune-endpoint-admin/intune-managed-devices": {
    plain: [
      "Microsoft Intune is a cloud service that looks after company devices. Once a device is enrolled, Intune can send it settings, check that it is safe, install apps and, if it is lost, wipe company data. Intune needs a licence, which comes with plans such as Microsoft 365 Business Premium, E3 and E5.",
      "Enrolment is the step where a device signs up with Intune. How you do it depends on the platform and who owns the device. A company PC might enrol automatically when someone signs in. A personal phone might enrol through the Company Portal app with lighter controls.",
      "Windows Autopilot makes new company PCs set themselves up. The PC's hardware details are registered in advance. When a new employee turns it on and signs in, it joins Entra, enrols in Intune and installs the required apps. IT never has to touch it.",
      "Intune has two kinds of policy that sound alike. Configuration profiles change settings, such as turning on disk encryption. Compliance policies check settings, such as whether encryption is on, and mark the device compliant or not. Other services, like Conditional Access, use that result.",
      "Never send a change to every device at once. Start with a few IT devices, then a pilot group of volunteers, then everyone. You can practise with an Intune trial and a Windows 11 virtual machine. Without a tenant, design the rings on paper.",
    ],
    deepDive: [
      {
        heading: "Choosing an enrolment method",
        body: "Start with two questions: which platform, and who owns the device? For company Windows PCs, use Windows Autopilot for new devices or automatic enrolment when users join a device to Entra; hybrid joined PCs can enrol through Group Policy or co-management with Configuration Manager. For company iPhones, iPads and Macs, use Automated Device Enrollment through Apple Business Manager, which makes enrolment mandatory and removable only by IT. For personal Apple devices, use user enrolment or Company Portal. For Android, Android Enterprise offers fully managed, dedicated and corporate-owned work profile modes for company devices, and personally owned work profile for personal ones.\n\nFor personal devices that you do not want to enrol at all, app protection policies can protect company data inside apps like Outlook without managing the device.",
        visual: {
          type: "tree",
          title: "Enrolment methods by platform",
          root: "Intune enrolment",
          children: [
            { label: "Windows", children: ["Windows Autopilot", "Automatic enrolment on Entra join", "Group Policy or co-management for hybrid"] },
            { label: "iOS, iPadOS, macOS", children: ["Automated Device Enrollment via Apple Business Manager", "User enrolment or Company Portal for personal"] },
            { label: "Android", children: ["Fully managed", "Dedicated", "Corporate-owned work profile", "Personally owned work profile"] },
            { label: "No enrolment", children: ["App protection policies only"] },
          ],
        },
      },
      {
        heading: "How Autopilot works",
        body: "Autopilot relies on knowing a device before it is unboxed. The hardware hash, a fingerprint of the device, is registered with your tenant by the reseller, the OEM or an admin who collects it with the Get-WindowsAutopilotInfo script. You place registered devices in a group and assign an Autopilot deployment profile to it.\n\nIn user-driven mode the employee turns the PC on, connects to the internet and signs in with their work account. The device recognises its profile, skips consumer setup screens, joins Entra, enrols in Intune and shows the Enrollment Status Page while required apps and policies install. Pre-provisioning lets IT or a partner do the device part in advance. A newer option, Windows Autopilot device preparation, can work without pre-registering hashes. Check current Microsoft guidance to decide which fits.",
        bullets: ["Hardware hash registered first", "Profile assigned to a device group", "User-driven is the common mode", "Enrollment Status Page blocks until ready"],
      },
      {
        heading: "Configuration profiles and compliance policies",
        body: "Configuration profiles apply settings. The settings catalog lists thousands of Windows, macOS and mobile settings in one searchable place. Templates cover common needs like Wi-Fi, VPN and certificates. Endpoint security policies cover BitLocker, firewall and Microsoft Defender Antivirus.\n\nCompliance policies check conditions and produce a result. Common checks are BitLocker on, Secure Boot on, a minimum OS version, a device password and Defender antivirus running. Each policy has actions for noncompliance: mark noncompliant straight away or after a grace period, email the user, or later retire the device. Tenant-wide compliance settings matter too: Mark devices with no compliance policy assigned as defaults to Compliant, which many organisations change to Not compliant so unassigned devices do not slip through. Make sure every compliance check has a matching configuration profile that makes it true.",
        visual: {
          type: "compare",
          title: "Configuration profile vs compliance policy",
          columns: [
            { title: "Configuration profile", points: ["Changes a setting on the device", "Example: turn BitLocker on", "Result: success, error or conflict", "Does not affect access directly"] },
            { title: "Compliance policy", points: ["Checks a condition on the device", "Example: is BitLocker on?", "Result: compliant or not compliant", "Feeds Conditional Access"] },
          ],
        },
      },
      {
        heading: "Deploying apps through test rings",
        body: "Intune can deploy Microsoft 365 Apps, Microsoft Store apps, Win32 apps packaged as .intunewin files with the Win32 Content Prep Tool, line-of-business apps and mobile store apps. Each assignment is Required (installs automatically), Available (offered in Company Portal) or Uninstall.\n\nRings are just groups. Create Ring 0 IT, Ring 1 Pilot and Ring 2 Broad as Entra groups. Assign a new app or policy to Ring 0, watch the device install status and errors for a day or two, then add Ring 1, then Ring 2. For Windows updates, update rings or Windows Autopatch apply the same idea with deferral days. Assignment filters can narrow a ring further, for example only corporate-owned devices. Keep the previous app version available until the new one is proven, so rollback is a reassignment, not a rebuild.",
        bullets: ["Rings are Entra groups", "Required, Available, Uninstall", "Watch install status before widening", "Keep a rollback version"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What Intune delivers to an enrolled device",
        layers: [
          { label: "Apps", detail: "Required or available, assigned by ring" },
          { label: "Compliance policies", detail: "Checks that produce compliant or not" },
          { label: "Configuration profiles", detail: "Settings catalog, templates, endpoint security" },
          { label: "Enrolment", detail: "The device is registered with Intune" },
          { label: "Device identity", detail: "Entra registered, joined or hybrid joined" },
        ],
      },
    ],
    examples: [
      {
        title: "Rolling out BitLocker to Contoso laptops",
        explanation: "Prerequisites: Intune licences, Entra joined test laptops, groups Ring0-IT, Ring1-Pilot and Ring2-All. Step 1: create an endpoint security disk encryption policy for BitLocker and assign it to Ring0-IT. Step 2: create a compliance policy requiring BitLocker, with a 3-day grace period, assigned to the same ring. Step 3: after a sync, check the device shows encryption on and compliant. Step 4: add Ring1-Pilot, wait a week, review errors such as TPM issues. Step 5: add Ring2-All. Rollback: remove the ring assignment; recovery keys stay escrowed in Entra.",
      },
      {
        title: "Collecting an Autopilot hash in a lab",
        explanation: "To test Autopilot in a Windows 11 VM, collect its hardware hash. Step 1: on the VM, open PowerShell as administrator and install the community script from the PowerShell Gallery. Step 2: export the hash to a CSV. Step 3: in the Intune admin center, go to Devices > Windows > Enrollment > Devices and import the CSV. Step 4: create a group for the device and assign a user-driven profile. Step 5: reset the VM and watch it pick up the profile at setup. Cleanup: delete the Autopilot record and the device objects.",
        code: {
          lang: "powershell",
          code: "Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned\nInstall-Script -Name Get-WindowsAutopilotInfo -Force\nGet-WindowsAutopilotInfo -OutputFile C:\\Temp\\AutopilotHWID.csv",
        },
      },
    ],
    cheatSheet: [
      "Intune needs a licence (Intune Plan 1 in Business Premium, E3, E5); trials exist",
      "Windows: Autopilot or automatic enrolment; Apple: ADE via Apple Business Manager",
      "Android Enterprise: fully managed, dedicated, corporate work profile, personal work profile",
      "Configuration profiles set things; compliance policies check things",
      "Change 'no compliance policy assigned' default from Compliant to Not compliant",
      "App assignment intents: Required, Available, Uninstall",
      "Rings: IT, pilot, broad; widen only after checking reports",
    ],
    quiz: [
      {
        q: "Which enrolment method makes a company iPhone's management mandatory from first boot?",
        options: ["Company Portal user enrolment", "App protection policies", "Automated Device Enrollment via Apple Business Manager", "Entra registration"],
        answer: 2,
        why: "Automated Device Enrollment ties the device to your organisation so enrolment happens at setup and cannot simply be removed by the user.",
      },
      {
        q: "What must happen before a new PC can use a classic Autopilot profile?",
        options: ["Its hardware hash is registered with the tenant", "It is joined to on-premises AD", "A custom image is installed", "The user installs Company Portal"],
        answer: 0,
        why: "Classic Autopilot recognises the device by its registered hardware hash.",
      },
      {
        q: "A compliance policy requires BitLocker, but nothing turns BitLocker on. What happens?",
        options: ["Intune turns it on automatically", "The policy is ignored", "Devices become compliant after the grace period", "Devices without BitLocker are marked not compliant"],
        answer: 3,
        why: "Compliance only checks; you need a configuration or endpoint security policy to enable BitLocker.",
      },
      {
        q: "What is the safest first assignment for a new app?",
        options: ["All devices as Required", "A small IT ring", "All users as Available", "No assignment, install by hand"],
        answer: 1,
        why: "A small ring limits harm if the app or its settings are wrong.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Design three ring groups for a 200-person company and say who goes in each and how long each ring waits.",
        hint: "Ring 0 is IT, ring 1 a few volunteers from each department.",
        solution: "Ring0-IT: 5 IT devices, wait 2 days\nRing1-Pilot: 20 volunteers across departments, wait 7 days\nRing2-All: everyone else\nGate: no new critical errors or tickets before widening",
      },
      {
        level: "medium",
        task: "In an Intune trial, create a Windows compliance policy requiring a minimum OS version and BitLocker, assign it to a test group, and record the device's compliance result.",
        hint: "Devices > Compliance > Create policy > Windows 10 and later.",
        solution: "1. Devices > Compliance > Create policy, Windows 10 and later\n2. Device Health: Require BitLocker\n3. Device Properties: Minimum OS version, e.g. 10.0.22631\n4. Actions: Mark noncompliant after 1 day\n5. Assign to Ring0-IT; sync the test device\n6. Evidence: device > Device compliance shows per-setting results\nRollback: remove the assignment",
      },
      {
        level: "hard",
        task: "Write a read-only Graph PowerShell report of managed Windows devices that are not compliant, with last sync time and the matching Entra device ID.",
        hint: "Get-MgDeviceManagementManagedDevice has ComplianceState, LastSyncDateTime and AzureAdDeviceId.",
        solution: "Connect-MgGraph -Scopes \"DeviceManagementManagedDevices.Read.All\"\nGet-MgDeviceManagementManagedDevice -All `\n  -Filter \"operatingSystem eq 'Windows' and complianceState eq 'noncompliant'\" |\n  Select-Object DeviceName, UserPrincipalName, ComplianceState,\n    LastSyncDateTime, AzureAdDeviceId |\n  Sort-Object LastSyncDateTime",
      },
    ],
    faq: [
      { q: "Can I try Intune for free?", a: "Microsoft offers time-limited trials of Intune and of Microsoft 365 plans that include it. Use a lab tenant and virtual machines rather than personal devices." },
      { q: "Should I enrol personal phones?", a: "Often not. App protection policies can protect company data in Outlook and Teams without managing the whole phone, which many staff prefer." },
      { q: "What is the Enrollment Status Page?", a: "A screen during first setup that keeps the user waiting until required apps and policies are installed, so they start on a ready device." },
      { q: "Does a configuration profile make a device compliant?", a: "Indirectly. It sets the setting; a separate compliance policy checks it and reports the result." },
    ],
  },

  "intune-endpoint-admin/conditional-access-intune": {
    plain: [
      "Conditional Access is the Microsoft Entra feature that decides whether a sign-in is allowed. One of its strongest rules is: only allow devices that Intune says are compliant. That way, company data only reaches laptops and phones that meet your security rules.",
      "Conditional Access does not inspect the device itself. Intune checks the device and writes a simple yes or no onto the device's record in Entra. At sign-in, Conditional Access reads that yes or no. If it says no, or the device is unknown, access is blocked.",
      "Problems often come from the three views disagreeing. The laptop says it is fine, Intune says it is compliant, but the sign-in is still blocked. The fix is to compare the same device ID in each place and check how fresh each result is.",
      "A forced check-in, called a sync, often clears a stale result. You can start one from the Intune admin center, from the Company Portal app, or from Windows Settings. Then wait a few minutes and try the sign-in again.",
      "Conditional Access needs Microsoft Entra ID P1, and Intune needs its own licence. Both come with Microsoft 365 Business Premium, E3 and E5 and their trials. Without a tenant, follow the synthetic sign-in logs in this article step by step.",
    ],
    deepDive: [
      {
        heading: "Requiring a compliant device safely",
        body: "Build the policy in the Entra admin center under Conditional Access. Users: a pilot group first, and always exclude your emergency access accounts. Target resources: start with one app, such as Office 365. Conditions: optionally limit to Windows and macOS at first. Grant: Require device to be marked as compliant. You can combine it with Require multifactor authentication.\n\nSet the policy to Report-only. For a week, read the sign-in logs and the Conditional Access insights workbook to see who would have been blocked. Fix those devices, then switch the policy On for the pilot, and later widen it. Mobile devices need thought: browsers on unmanaged phones cannot pass a device check, so plan app protection policies for them. Rollback is setting the policy back to Report-only or Off.",
        bullets: ["Exclude emergency access accounts", "Start in Report-only", "Pilot group before all users", "Plan for unmanaged mobile devices"],
      },
      {
        heading: "Following compliance into a sign-in",
        body: "Trace the path in order. First, Intune: the device's Device compliance page shows each policy and setting with its result and the last check-in time. Second, Entra: the device object shows Compliant Yes or No and MDM Microsoft Intune. Third, the sign-in log: open the failed sign-in, then the Device info tab. It shows Device ID, join type, Compliant and Managed. The Conditional Access tab shows which policy failed and which grant control was not met.\n\nA common failure code is 53000, meaning the device is not in the required compliant state. If Device ID is blank, the device was not identified. On Windows, Edge signed in with the work profile passes device identity; Chrome needs Microsoft's sign-in extension or the matching browser policy. Many third-party browsers and private windows will not pass it at all.",
        visual: {
          type: "flow",
          title: "Tracing a blocked sign-in",
          steps: [
            { label: "Sign-in log", detail: "Failure code, Device ID, policy that failed" },
            { label: "Entra device", detail: "Same Device ID? Compliant and MDM columns" },
            { label: "Intune device", detail: "Per-setting results and last check-in" },
            { label: "Device itself", detail: "dsregcmd /status and Company Portal" },
            { label: "Fix and sync", detail: "Correct the setting, then force a check-in" },
          ],
        },
      },
      {
        heading: "Why the views disagree",
        body: "Most mismatches fall into a few groups. Timing: the device fixed a setting but has not checked in, so Intune and Entra still show the old result. Grace period: Intune shows In grace period, which counts as compliant until it ends. Identity: the device was reset and re-enrolled, so the sign-in uses a new Device ID while you look at an old object with the same name. Context: the user signed in from a browser or app that did not pass device identity, so Entra saw no device at all. Assignment: no compliance policy targets the device, and the tenant setting treats that as compliant or not compliant depending on your choice.\n\nWrite down the Device ID from the sign-in log first; every other check should use that ID.",
        bullets: ["Stale result: sync", "New Device ID: clean up duplicates", "Blank device: wrong browser or app", "No policy assigned: check tenant default"],
      },
      {
        heading: "Forcing a check-in and verifying",
        body: "Windows devices check in with Intune regularly, roughly every eight hours once enrolment settles, so waiting can be slow. Force a sync from the Intune admin center (device > Sync), from Company Portal (Settings > Sync), or in Windows Settings under Accounts > Access work or school > Info > Sync. With Graph PowerShell, Sync-MgDeviceManagementManagedDevice does the same.\n\nAfter syncing, confirm in order: Intune shows the new compliance result and a fresh last check-in time; the Entra device shows Compliant Yes; a new sign-in succeeds and its log shows the policy as Success. Keep the before and after evidence in the ticket. If the device stays noncompliant, the per-setting view tells you which rule is failing, which is the real fix.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Common causes of a compliance mismatch",
        root: "Blocked but should be allowed",
        children: [
          { label: "Timing", children: ["Device not synced since fix", "Result not yet written to Entra"] },
          { label: "Identity", children: ["Re-enrolled, new Device ID", "Duplicate stale object"] },
          { label: "Sign-in context", children: ["Browser without device identity", "Private browsing window"] },
          { label: "Policy", children: ["Failing setting, e.g. BitLocker off", "No compliance policy assigned"] },
        ],
      },
    ],
    examples: [
      {
        title: "Ana is blocked after a laptop rebuild",
        explanation: "Ana's sign-in to Outlook fails with 53000. Step 1: the sign-in log shows Device ID ...0042, Compliant No. Step 2: in Entra there are two LAPTOP-ANA objects: ...0001 (Compliant Yes, last sign-in a month ago) and ...0042 (Compliant No). Step 3: Intune shows ...0042 enrolled today with BitLocker Not compliant because encryption is still running. Step 4: wait for encryption to finish, then Sync. Step 5: Intune shows Compliant, Entra shows Yes, Ana's next sign-in succeeds. Step 6: disable the stale ...0001 object.",
        code: {
          lang: "text",
          code: "Sign-in log (synthetic)\n09:14 UTC  ana@contoso.com  Exchange Online  Failure 53000\n  DeviceId ...0042  Compliant No  Managed Yes\n  CA010 Require compliant device: Failure\n09:52 UTC  ana@contoso.com  Exchange Online  Success\n  DeviceId ...0042  Compliant Yes  Managed Yes\n  CA010 Require compliant device: Success",
        },
      },
      {
        title: "Blocked in Firefox, fine in Edge",
        explanation: "Ben can open SharePoint in Edge but not in Firefox on the same compliant Entra joined laptop. Step 1: the failed sign-in shows a blank Device ID. Step 2: the successful sign-in from Edge shows the correct Device ID and Compliant Yes. Step 3: conclusion: the device is fine; Firefox did not pass device identity. Step 4: either enable Firefox's Windows single sign-on option through policy, which supports Entra device identity, or tell users to use Edge for company apps. No change to Intune or Conditional Access is needed.",
      },
    ],
    cheatSheet: [
      "Grant control: Require device to be marked as compliant",
      "Intune evaluates; Entra stores isCompliant; Conditional Access reads it at sign-in",
      "Error 53000: device is not in the required compliant state",
      "Blank Device ID in sign-in log = device not identified",
      "Force sync: Intune > device > Sync, or Company Portal, or Access work or school",
      "Always match by Device ID across device, Intune and Entra",
      "Start in Report-only; exclude emergency access accounts",
    ],
    quiz: [
      {
        q: "Which service decides whether the device is compliant?",
        options: ["Conditional Access", "The sign-in log", "Microsoft Intune", "Exchange Online"],
        answer: 2,
        why: "Intune evaluates compliance policies and writes the result to Entra for Conditional Access to read.",
      },
      {
        q: "A failed sign-in shows no Device ID. What is the most likely cause?",
        options: ["The browser or app did not pass device identity", "BitLocker is off", "The user is not licensed", "The policy is in report-only mode"],
        answer: 0,
        why: "A blank Device ID means Entra could not identify the device in that sign-in.",
      },
      {
        q: "A user fixed the failing setting ten minutes ago, but is still blocked. Best next step?",
        options: ["Delete the device in Entra", "Turn the Conditional Access policy off", "Re-enrol the device", "Force a device sync and retry after the result updates"],
        answer: 3,
        why: "The result is stale until the device checks in and Intune updates Entra.",
      },
      {
        q: "Why must you match Device IDs rather than names?",
        options: ["Names are hidden in logs", "Rebuilt devices can leave duplicate objects with the same name", "Intune does not store names", "Conditional Access ignores names and IDs"],
        answer: 1,
        why: "After a reset, a new device object can share the old name, so only the ID identifies the right record.",
      },
      {
        q: "What should every new compliance-based Conditional Access policy exclude?",
        options: ["All administrators", "All mobile devices", "Emergency access accounts", "Guest users"],
        answer: 2,
        why: "Emergency access accounts must still work if the policy or devices fail.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Read the synthetic sign-in log in the first worked example and answer: which device ID failed, which policy blocked it, and what changed before the success?",
        hint: "Compare the Compliant field in both entries.",
        solution: "Failed device: ...0042\nBlocking policy: CA010 Require compliant device\nChange: device became Compliant Yes (BitLocker finished, then sync)\nSame Device ID in both entries, so it is the same device record",
      },
      {
        level: "medium",
        task: "In a trial tenant, create a report-only policy that requires a compliant device for Office 365 for a pilot group, then sign in from a compliant and a noncompliant VM and read the report-only results.",
        hint: "In the sign-in log, open the Report-only tab for each sign-in.",
        solution: "1. Entra > Conditional Access > New policy\n2. Users: Pilot group; exclude emergency access accounts\n3. Target resources: Office 365\n4. Grant: Require device to be marked as compliant\n5. Enable policy: Report-only\n6. Sign in from each VM\n7. Evidence: Report-only tab shows Success for compliant, Failure for noncompliant\nCleanup: delete or turn off the policy",
      },
      {
        level: "hard",
        task: "Write a read-only Graph PowerShell check that takes a Device ID from a sign-in log and prints the Entra compliance flag next to Intune's compliance state and last sync time.",
        hint: "Entra: Get-MgDevice filtered on deviceId. Intune: Get-MgDeviceManagementManagedDevice filtered on azureADDeviceId.",
        solution: "param([string]$DeviceId)\nConnect-MgGraph -Scopes \"Device.Read.All\",\"DeviceManagementManagedDevices.Read.All\"\n$e = Get-MgDevice -Filter \"deviceId eq '$DeviceId'\"\n$i = Get-MgDeviceManagementManagedDevice -Filter \"azureADDeviceId eq '$DeviceId'\"\n[pscustomobject]@{\n  Name = $e.DisplayName; EntraCompliant = $e.IsCompliant\n  IntuneState = $i.ComplianceState; LastSync = $i.LastSyncDateTime\n}\n# Mismatch plus old LastSync -> force sync and recheck",
      },
    ],
    faq: [
      { q: "Does Conditional Access require Intune?", a: "Conditional Access itself needs Entra ID P1. The compliant device control needs a compliance result, which comes from Intune or a supported partner MDM." },
      { q: "How long until a fixed device is allowed?", a: "After the device syncs and Intune updates Entra, usually within minutes. Without a manual sync it can take hours." },
      { q: "What does In grace period mean?", a: "The device fails a check but the policy allows time to fix it. It counts as compliant until the grace period ends." },
      { q: "Can unmanaged phones still use email under this policy?", a: "Not through a policy that requires a compliant device. Many organisations add a separate policy using app protection for mobile apps instead." },
    ],
  },
};

export default extra;
