import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "entra-application-identity/entra-app-registration": {
    plain: [
      "Apps need identities too. When a developer wants their app to let people sign in with a work account, or to read data from Microsoft Graph, they register the app in Microsoft Entra ID. Registering gives the app a client ID, a list of addresses it may send users back to, and a list of permissions it asks for.",
      "Registering creates two things. The application object is the master definition, kept in the tenant where the app was registered. The service principal is a local copy in each tenant that uses the app. When a SaaS company's app is used by your staff, the company owns the application object, and your tenant holds the service principal.",
      "Signing in and calling APIs use two standards. OpenID Connect (OIDC) signs the user in and gives the app an ID token, which says who the user is. OAuth 2.0 gives the app an access token, which it shows to an API like Graph to prove it is allowed to call it.",
      "Permissions come in two kinds. Delegated permissions let the app act for a signed-in user, and it can never do more than that user can. Application permissions let the app act alone, with no user, often across the whole tenant. Because application permissions are powerful, only an admin can approve them. This approval is called consent.",
    ],
    deepDive: [
      {
        heading: "Three IDs that are easy to mix up",
        body: "A registered app has an application (client) ID, which is the same in every tenant and is what the app sends when it signs in. The application object also has its own object ID, used when you edit the registration through Graph, for example with Update-MgApplication. Each service principal has another object ID, used for consent grants, app role assignments and Enterprise applications settings.\n\nScripts fail in confusing ways when these are swapped. A good habit is to name variables clearly, such as appId, appObjectId and spObjectId, and print all three after creating an app. Sign-in logs show the client ID as Application ID, so that is the one to search for when tracing a sign-in.",
        bullets: ["Client ID (appId): same everywhere, used at sign-in", "App object ID: edits the registration", "Service principal object ID: consent, roles, assignments", "Sign-in logs show the client ID"],
      },
      {
        heading: "Redirect URIs and platforms",
        body: "A redirect URI is where Entra sends the browser after sign-in, carrying an authorization code or token. Entra compares it exactly with the list on the registration, so a missing trailing slash or a different port causes error AADSTS50011, which says the redirect URI does not match.\n\nYou add redirect URIs per platform. Web is for server-side apps that can keep a credential. Single-page application is for browser apps using the authorization code flow with PKCE. Mobile and desktop is for public clients that cannot keep a secret. Redirect URIs must use HTTPS, with an exception for http://localhost during development. Remove localhost and test URIs before an app goes to production, and never add wildcard-like catch-all addresses.",
      },
      {
        heading: "What is inside the tokens",
        body: "Tokens from Entra are JSON Web Tokens (JWTs): three base64url parts, a header, a payload of claims, and a signature. Paste a test token into a decoder such as jwt.ms to read it; never paste production tokens into tools you do not control.\n\nIn an ID token, aud is the client app's ID, and claims like name, preferred_username, oid (the user's object ID) and tid (the tenant) describe the user. In an access token, aud is the API, for example Microsoft Graph, and scp lists delegated scopes or roles lists application permissions. Access tokens usually last between 60 and 90 minutes; the app uses a refresh token to get a new one. APIs must check signature, issuer, audience and expiry before trusting any claim.",
        visual: {
          type: "compare",
          title: "ID token versus access token",
          columns: [
            { title: "ID token (OIDC)", points: ["For the client app", "aud = the app's client ID", "Says who signed in", "Never sent to an API"] },
            { title: "Access token (OAuth 2.0)", points: ["For the resource API", "aud = the API", "scp or roles = what is allowed", "Sent as a Bearer header"] },
          ],
        },
      },
      {
        heading: "Delegated versus application permissions, and consent",
        body: "Delegated permissions are the intersection of what the app was granted and what the user can do. If an app has Mail.Read delegated, it reads only the signed-in user's mailbox. Application permissions have no user: Mail.Read as an application permission reads every mailbox in the tenant unless you limit it further with Exchange Online RBAC for applications.\n\nConsent records that the permission was approved. Users may consent to some low-risk delegated permissions, depending on your user consent settings. Admin consent is required for all application permissions and for higher-impact delegated ones. Turn on the admin consent workflow so users can request an app instead of being stuck, and review grants regularly under the app's Permissions tab in Enterprise applications.",
        bullets: ["Delegated: app plus user, limited by the user", "Application: app alone, tenant-wide by default", "Admin consent required for all application permissions", "Restrict user consent; enable the admin consent workflow"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Where each app setting lives",
        root: "An app in Entra ID",
        children: [
          { label: "App registrations (application object)", children: ["Redirect URIs and platforms", "Certificates and secrets", "API permissions requested", "Expose an API and app roles"] },
          { label: "Enterprise applications (service principal)", children: ["Users and groups assigned", "Permissions consented", "Single sign-on and provisioning", "Sign-in and audit logs"] },
        ],
      },
    ],
    examples: [
      {
        title: "Fixing a redirect URI mismatch",
        explanation: "A developer at Fabrikam runs their app on https://localhost:5001 and sees AADSTS50011. Step 1: the error shows the redirect URI the app sent: https://localhost:5001/signin-oidc. Step 2: the registration lists https://localhost:5000/signin-oidc under Web. Step 3: add the correct URI under the same platform and save. Evidence: the next sign-in returns to the app and the sign-in log shows success for that Application ID. Cleanup: remove the old URI if no one uses it, and remove localhost entries before production.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"Application.ReadWrite.All\"\n$app = Get-MgApplication -Filter \"appId eq '<client-id>'\"\n$app.Web.RedirectUris\nUpdate-MgApplication -ApplicationId $app.Id -Web @{\n  RedirectUris = @(\"https://localhost:5001/signin-oidc\")\n}",
        },
      },
      {
        title: "Reading delegated and application tokens",
        explanation: "Two synthetic access tokens for Microsoft Graph, decoded. The first has scp with User.Read Mail.Read and an oid for a user: a delegated token, so the app sees only that user's mail. The second has roles with Mail.Read and no scp: an application token, so it can read every mailbox. Step 1: check aud is Graph in both. Step 2: look for scp or roles. Step 3: in Enterprise applications, open each app's Permissions tab to confirm who granted the consent and when.",
        code: {
          lang: "text",
          code: "// delegated (payload, trimmed)\n{ \"aud\": \"https://graph.microsoft.com\", \"tid\": \"<tenant-id>\",\n  \"oid\": \"<user-object-id>\", \"scp\": \"User.Read Mail.Read\" }\n\n// application (payload, trimmed)\n{ \"aud\": \"https://graph.microsoft.com\", \"tid\": \"<tenant-id>\",\n  \"oid\": \"<sp-object-id>\", \"roles\": [\"Mail.Read\"] }",
        },
      },
    ],
    cheatSheet: [
      "Application object: one per app, home tenant; service principal: one per tenant that uses it",
      "Client ID = appId; it is the same in every tenant",
      "AADSTS50011 = redirect URI does not match the registration",
      "ID token aud = client app; access token aud = the API",
      "scp claim = delegated permissions; roles claim = application permissions",
      "Application permissions always need admin consent",
      "Create a service principal from a registration: New-MgServicePrincipal -AppId",
    ],
    quiz: [
      {
        q: "Your tenant uses a SaaS app published by another company. What does your tenant contain?",
        options: ["The application object", "A service principal", "Both the application object and a copy of its secrets", "Nothing; SaaS apps are outside Entra"],
        answer: 1,
        why: "The publisher keeps the application object; each customer tenant gets a service principal.",
      },
      {
        q: "An app needs to read every user's calendar overnight with no one signed in. Which permission type fits?",
        options: ["Delegated Calendars.Read", "User consent to Calendars.Read", "No permission; Graph allows it by default", "Application Calendars.Read with admin consent"],
        answer: 3,
        why: "With no user present, the app must use an application permission, which needs admin consent.",
      },
      {
        q: "Which claim in a Graph access token lists delegated permissions?",
        options: ["scp", "roles", "aud", "amr"],
        answer: 0,
        why: "Delegated scopes are in scp; application permissions appear in roles.",
      },
      {
        q: "A user sees AADSTS50011 after signing in. What is the most likely fix?",
        options: ["Grant admin consent", "Reset the user's MFA", "Add the exact redirect URI the app sends to the registration", "Create a new client secret"],
        answer: 2,
        why: "50011 means the redirect URI in the request is not registered on the app.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "In a lab tenant, find one app under App registrations and its matching entry under Enterprise applications. Write down its client ID and both object IDs.",
        hint: "The client ID is the same in both views; the object IDs differ.",
        solution: "Connect-MgGraph -Scopes \"Application.Read.All\"\n$app = Get-MgApplication -Top 1\n$sp  = Get-MgServicePrincipal -Filter \"appId eq '$($app.AppId)'\"\n\"appId:       $($app.AppId)\"\n\"appObjectId: $($app.Id)\"\n\"spObjectId:  $($sp.Id)\"",
      },
      {
        level: "medium",
        task: "Register a single-tenant web app with a localhost redirect URI, add the delegated User.Read permission for Graph, and grant consent. Then clean up.",
        hint: "Use the portal: App registrations, New registration, then API permissions.",
        solution: "1. App registrations > New registration > Single tenant\n2. Redirect URI: Web, https://localhost:5001/signin-oidc\n3. API permissions > Add > Microsoft Graph > Delegated > User.Read\n4. Grant admin consent for the tenant\n5. Evidence: Enterprise applications shows the app; Permissions tab lists User.Read\n6. Audit log: Consent to application entry\n7. Cleanup: delete the registration (also removes the service principal)",
      },
      {
        level: "hard",
        task: "List every service principal in your tenant that holds an application permission on Microsoft Graph, with the permission names, so you can review them.",
        hint: "App role assignments live on the Graph service principal; map appRoleId to the role value.",
        solution: "Connect-MgGraph -Scopes \"Application.Read.All\"\n$graph = Get-MgServicePrincipal -Filter \"appId eq '00000003-0000-0000-c000-000000000000'\"\n$roles = @{}; $graph.AppRoles | ForEach-Object { $roles[$_.Id] = $_.Value }\nGet-MgServicePrincipalAppRoleAssignedTo -ServicePrincipalId $graph.Id -All |\n  Select-Object PrincipalDisplayName,\n    @{n=\"Permission\";e={$roles[$_.AppRoleId]}} |\n  Sort-Object PrincipalDisplayName",
      },
    ],
    faq: [
      { q: "Do I need an app registration for every SaaS app?", a: "Not usually. Gallery SaaS apps are added as enterprise applications, which creates a service principal for the publisher's app. You register an app yourself when you build it or need a custom integration." },
      { q: "Is OAuth 2.0 the same as OpenID Connect?", a: "No. OAuth 2.0 is about authorization: getting access tokens to call APIs. OpenID Connect is a layer on top that adds sign-in and the ID token." },
      { q: "What does single-tenant versus multitenant mean?", a: "A single-tenant app accepts sign-ins only from its home tenant. A multitenant app can be used by other Entra tenants, each of which gets its own service principal after consent." },
      { q: "Can I see who consented to an app?", a: "Yes. The app's Permissions tab in Enterprise applications shows admin and user consent, and the audit logs record each Consent to application event with the actor." },
    ],
  },

  "entra-application-identity/entra-enterprise-apps": {
    plain: [
      "Most companies use dozens of online tools: payroll, chat, design, ticketing. Without single sign-on (SSO), each has its own password, and when someone leaves you must remember to close every account. With SSO, the app trusts Microsoft Entra ID to sign users in, so one account, one set of security rules and one place to switch access off.",
      "In Entra, each of these apps appears as an enterprise application. Many popular apps are in the app gallery with ready-made settings. For others, you create your own application and enter the details by hand.",
      "SSO usually uses SAML or OpenID Connect. Both do the same job: Entra checks the user, then sends the app a signed message saying who they are. The app checks the signature and lets them in. You copy a few values between Entra and the app so they recognise each other.",
      "Two more jobs complete the setup. Assignment decides who may use the app. Provisioning with SCIM creates and removes accounts in the app automatically, so a new hire has access on day one and a leaver loses it straight away. Finally, SAML apps rely on a certificate that expires, so someone must watch the date.",
    ],
    deepDive: [
      {
        heading: "Adding the app and choosing SAML or OIDC",
        body: "In the Entra admin center go to Entra ID, Enterprise apps, New application. Search the gallery first; gallery entries pre-fill SSO settings and often support provisioning. If the app is not listed, choose Create your own application and the option for a non-gallery app.\n\nPick the protocol the app supports. Use OIDC for modern web apps; it is built on an app registration, so you set a redirect URI and the app reads an ID token. Use SAML when the vendor only offers SAML, which is common for business SaaS. Some gallery apps use other methods, such as password-based SSO, where Entra stores and fills credentials; treat that as a last resort.\n\nLab note: you need a tenant (a free trial works) and a test app. For SAML without a real vendor, a design-only walkthrough with a synthetic metadata file teaches the same fields.",
      },
      {
        heading: "Configuring SAML SSO",
        body: "Open the app, choose Single sign-on, then SAML. Box 1 holds the app's Identifier (Entity ID), Reply URL (Assertion Consumer Service URL), and optional Sign on URL and Relay State. The vendor gives you these, often in a metadata file you can upload. Box 2 holds Attributes and Claims: by default the NameID is the user principal name, plus email and name claims. Match what the app uses as its unique user key.\n\nBox 3 holds the SAML signing certificate; download the Federation Metadata XML or the certificate. Box 4 lists Entra's Login URL and Microsoft Entra Identifier, which you paste into the app's SSO settings. Then use Test single sign-on with a test user. Evidence: the user lands signed in, and the sign-in log shows the app with status success.",
        visual: {
          type: "flow",
          title: "Values exchanged when setting up SAML",
          steps: [
            { label: "App to Entra", detail: "Entity ID and Reply URL (ACS)" },
            { label: "Entra claims", detail: "NameID and attributes the app expects" },
            { label: "Entra to app", detail: "Login URL, Entra Identifier, signing certificate" },
            { label: "Test", detail: "Test single sign-on with a pilot user" },
          ],
        },
      },
      {
        heading: "Assignment and consent review",
        body: "Under Properties, set Assignment required to Yes. Then only users and groups listed under Users and groups can sign in or get tokens; everyone else gets an error saying they are not assigned. Assign groups rather than individuals so joiners and leavers flow through group membership. Group assignment needs Microsoft Entra ID P1, and nested group membership is not used for assignment.\n\nSet Visible to users to control whether the app shows in My Apps. For OIDC or apps that call Graph, open the Permissions tab to review what was consented, by whom, and whether the access is delegated or application. Remove grants the app does not need. Review assignments on a schedule, or with access reviews if you have P2 or Entra ID Governance.",
        bullets: ["Assignment required = Yes", "Assign groups, not people", "Group assignment needs P1; nested groups are ignored", "Review the Permissions tab for consent grants"],
      },
      {
        heading: "Provisioning with SCIM",
        body: "SSO signs users in, but the account in the app may still need to exist. Automatic provisioning uses SCIM, a standard REST API the app exposes, to create, update and disable accounts. In the app's Provisioning page, set the mode to Automatic, enter the app's SCIM tenant URL and secret token from the vendor, and test the connection.\n\nAttribute mappings say which Entra fields fill which app fields, and scoping says whether to sync only assigned users and groups. Use Provision on demand to push one test user and read the step-by-step result. The first cycle processes everyone in scope, then incremental cycles run about every 40 minutes. When a user is unassigned or disabled, the next cycle disables them in the app. Provisioning logs show each action and any errors.",
        visual: {
          type: "cycle",
          title: "Provisioning lifecycle for one user",
          steps: [
            { label: "Assigned", detail: "User or group added to the app" },
            { label: "Create", detail: "SCIM POST creates the account" },
            { label: "Update", detail: "Changed attributes sent by PATCH" },
            { label: "Unassigned or disabled", detail: "Next cycle detects it" },
            { label: "Deactivate", detail: "Account disabled in the app" },
          ],
        },
      },
      {
        heading: "Tracking signing certificate expiry",
        body: "Entra signs SAML responses with a certificate that, when created in the portal, is valid for three years by default. When it expires, sign-ins break for everyone. Under SAML Certificates, add notification email addresses, ideally a shared team mailbox rather than one person, so reminders arrive before expiry.\n\nTo roll over: create a new certificate in Entra, but do not make it active yet. Send the new certificate or updated metadata to the app, or upload it yourself if the app allows two certificates. At an agreed time, make the new certificate active in Entra, test sign-in, then remove the old one. If the app accepts only one certificate, schedule a short window and update both sides together. Keep an inventory of SAML apps with their expiry dates.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What makes an enterprise app safe to use",
        layers: [
          { label: "Monitoring", detail: "Sign-in and provisioning logs, certificate expiry" },
          { label: "Provisioning", detail: "SCIM creates and disables accounts" },
          { label: "Assignment", detail: "Only assigned groups can sign in" },
          { label: "Conditional Access", detail: "MFA or device rules for the app" },
          { label: "SSO", detail: "SAML or OIDC trust with Entra" },
        ],
      },
    ],
    examples: [
      {
        title: "Connecting a fictional ticketing app with SAML",
        explanation: "Contoso adds HelpNest, a fictional non-gallery ticketing app. Step 1: Create your own application, name HelpNest (lab). Step 2: from HelpNest's admin page copy Entity ID https://helpnest.example.com/saml and ACS https://helpnest.example.com/saml/acs into Box 1. Step 3: keep NameID as user.userprincipalname. Step 4: download the certificate and paste the Login URL and Entra Identifier into HelpNest. Step 5: set Assignment required to Yes and assign HelpNest-Users. Evidence: a test user reaches HelpNest signed in; an unassigned user gets an AADSTS50105 not assigned error. Rollback: switch HelpNest back to local login and delete the app.",
      },
      {
        title: "Building a certificate expiry inventory",
        explanation: "You want one list of every SAML signing certificate and its end date so none surprise you. The script below reads service principals with SAML SSO and their key credentials, then sorts by end date. Run it monthly, or turn it into an alert for anything expiring within 60 days.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"Application.Read.All\"\nGet-MgServicePrincipal -All |\n  Where-Object PreferredSingleSignOnMode -eq \"saml\" | ForEach-Object {\n    $sp = $_\n    $sp.KeyCredentials | Where-Object Usage -eq \"Verify\" | ForEach-Object {\n      [pscustomobject]@{ App = $sp.DisplayName; Ends = $_.EndDateTime;\n        DaysLeft = ($_.EndDateTime - (Get-Date)).Days }\n    }\n  } | Sort-Object Ends",
        },
      },
    ],
    cheatSheet: [
      "Add apps in Entra ID, Enterprise apps, New application; check the gallery first",
      "SAML needs Entity ID and Reply URL (ACS) to match exactly on both sides",
      "Set Assignment required to Yes and assign groups, not individuals",
      "AADSTS50105 = user is not assigned to the app",
      "SCIM cycles: full first run, then incremental about every 40 minutes",
      "Use Provision on demand to test one user and read each step",
      "Portal-created SAML signing certificates last three years by default",
      "Add a shared mailbox to certificate notification emails",
    ],
    quiz: [
      {
        q: "Assignment required is set to No. Who can sign in to the app?",
        options: ["Only assigned users", "Any user in the tenant", "Only admins", "Nobody until a group is assigned"],
        answer: 1,
        why: "With assignment not required, any tenant user can sign in; set it to Yes to restrict access.",
      },
      {
        q: "Which value tells Entra where to post the SAML response?",
        options: ["Entity ID", "Relay State", "Login URL", "Reply URL (ACS)"],
        answer: 3,
        why: "The Assertion Consumer Service URL is the app endpoint that receives the response.",
      },
      {
        q: "A user was removed from the app's assigned group. What does SCIM provisioning do?",
        options: ["Deletes the user from Entra", "Nothing; SCIM only creates accounts", "Disables the user's account in the app on the next cycle", "Resets the user's password"],
        answer: 2,
        why: "Provisioning follows scope; leaving scope triggers a deactivation in the target app.",
      },
      {
        q: "What is the safest certificate rollover order?",
        options: ["Create new cert, give it to the app, make it active, test, remove old", "Delete old cert, create new cert, test", "Wait for expiry, then create a new cert", "Make a new cert active, then tell the vendor"],
        answer: 0,
        why: "Staging the new certificate on both sides first avoids a sign-in outage.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List enterprise apps in a lab tenant that do not require assignment.",
        hint: "The service principal property is AppRoleAssignmentRequired.",
        solution: "Connect-MgGraph -Scopes \"Application.Read.All\"\nGet-MgServicePrincipal -All -Filter \"tags/any(t:t eq 'WindowsAzureActiveDirectoryIntegratedApp')\" |\n  Where-Object { -not $_.AppRoleAssignmentRequired } |\n  Select-Object DisplayName, AppId",
      },
      {
        level: "medium",
        task: "Configure a non-gallery SAML app with placeholder values, assign one group, and record the evidence of a blocked unassigned user. You may do this design-only if you lack a test app.",
        hint: "Without a real app the SSO test fails at the app, but the assignment check still happens in Entra.",
        solution: "1. Enterprise apps > New > Create your own > SAML Test (lab)\n2. Entity ID https://sso.example.com/sp ; ACS https://sso.example.com/acs\n3. Properties: Assignment required = Yes\n4. Users and groups: add SAML-Test-Users\n5. Sign in as an unassigned user via My Apps or the app URL\n6. Evidence: AADSTS50105 in the sign-in log for that user\n7. Cleanup: delete the enterprise app and the test group",
      },
      {
        level: "hard",
        task: "Plan a SAML signing certificate rollover for an app that accepts only one certificate, with a timeline, communication, test steps and rollback.",
        hint: "Entra lets you keep the old certificate and switch back to it if the new one fails.",
        solution: "T-30 days: create new inactive cert in Entra; download it\nT-14: agree a 15-minute window with the vendor or app admin\nT-1: tell the service desk; prepare test users\nT0: make the new cert active in Entra; upload it to the app\nT0+5: test sign-in with two users; check sign-in logs\nRollback: make the old cert active again and restore it in the app\nT+7: delete the old cert; update the inventory",
      },
    ],
    faq: [
      { q: "Do I need a paid licence for enterprise app SSO?", a: "Basic SSO for gallery and custom apps is available on the free tier for user assignments. Group-based assignment and Conditional Access for apps need Entra ID P1; access reviews need P2 or Entra ID Governance." },
      { q: "SAML or OIDC: which should I choose?", a: "Use whatever the app supports best. For apps you build, use OIDC. For SaaS vendors that offer only SAML, SAML is fine and well supported." },
      { q: "Does SSO remove the need for provisioning?", a: "Not always. Some apps create accounts at first sign-in, but they cannot disable them when someone leaves. SCIM provisioning handles creation and removal." },
      { q: "What if the app does not support SCIM?", a: "Check whether the vendor offers another import, use an API with a script, or keep a manual joiner and leaver checklist and review assignments regularly." },
    ],
  },

  "entra-application-identity/entra-workload-identity": {
    plain: [
      "People sign in with passwords and passkeys. Software needs to sign in too: a nightly script that reads users, a web app that writes to storage, a pipeline that deploys to Azure. The identity used by software is called a workload identity.",
      "The old way was a client secret, a long password for the app stored in a config file. Secrets leak: into code repositories, screenshots, chat messages and tutorials. A certificate is better, because the private key can stay in a key vault. But both still expire and need replacing.",
      "Better still is no stored credential at all. A managed identity is an identity Azure gives to a resource such as a VM or a function app; Azure handles its credentials. Workload identity federation lets a trusted outside system, such as GitHub Actions, swap its own short-lived token for an Entra token.",
      "Whatever the credential, give the workload only the permissions it needs. A script that reads one SharePoint site does not need access to every site. And when a credential must be replaced, add the new one first, switch over, check it works, then remove the old one.",
    ],
    deepDive: [
      {
        heading: "Secrets, certificates and federation compared",
        body: "A client secret is a string the app sends with its client ID. Anyone who copies it can act as the app until it expires or is deleted. The portal lets you pick a lifetime of up to 24 months; shorter is safer. A certificate credential works differently: the app signs a short assertion with its private key, and Entra checks it with the public key you uploaded. The private key never travels, and it can live in Azure Key Vault or a hardware module.\n\nFederated identity credentials remove stored secrets entirely. You tell Entra to trust tokens from an issuer, such as https://token.actions.githubusercontent.com, with a specific subject, such as repo:contoso/payroll:environment:prod, and the audience api://AzureADTokenExchange. An app or user-assigned managed identity can hold up to 20 federated credentials. Admins can also enforce app management policies that block secrets or cap their lifetime.",
        bullets: ["Secret: copyable, max 24 months in the portal", "Certificate: private key stays put; still expires", "Federation: issuer, subject and audience must match", "App management policies can block new secrets"],
      },
      {
        heading: "Managed identities first",
        body: "If code runs on Azure, a managed identity is usually the answer. A system-assigned identity is created with one resource and deleted with it. A user-assigned identity is a separate Azure resource you can attach to several resources and keep across rebuilds. Either way, the code asks the local Azure endpoint for a token and gets one without any secret, and libraries like DefaultAzureCredential do this for you.\n\nAzure RBAC roles for Azure resources are assigned in the Azure portal or CLI. Microsoft Graph permissions for a managed identity cannot be granted in the portal's API permissions page; you assign the Graph app role to the identity's service principal with Microsoft Graph PowerShell or the Graph API. Managed identity sign-ins appear in their own tab of the sign-in logs.",
        visual: {
          type: "compare",
          title: "System-assigned versus user-assigned",
          columns: [
            { title: "System-assigned", points: ["Created with one resource", "Deleted with that resource", "One identity per resource", "Simplest for a single app"] },
            { title: "User-assigned", points: ["Standalone Azure resource", "Shared by several resources", "Survives redeploys", "Pre-grant permissions before deploy"] },
          ],
        },
      },
      {
        heading: "Granting narrow Graph permissions",
        body: "Start from the task, not the error message. List the exact API calls the workload makes, then look up the least-privileged permission for each in the Graph API reference, which lists permissions from least to most privileged per call. Reading groups needs GroupMember.Read.All or Group.Read.All, not Directory.ReadWrite.All.\n\nSome services offer resource-scoped permissions. Sites.Selected grants nothing until an admin allows the app on specific SharePoint sites. For mail, calendars and contacts, Exchange Online RBAC for applications can limit an app permission to a set of mailboxes. Record each granted permission, its reason and its owner, and review service principals with application permissions regularly. Conditional Access for workload identities, which can limit service principals by location, needs Workload Identities Premium.",
        bullets: ["Read the permissions table for each Graph call", "Prefer Read over ReadWrite, and specific over Directory", "Sites.Selected for named SharePoint sites", "Exchange RBAC for applications for named mailboxes"],
      },
      {
        heading: "Rolling over a credential",
        body: "Apps can hold several secrets or certificates at once, which is what makes a zero-downtime rollover possible. Step 1: add the new credential with a clear display name and end date. Step 2: store it where the workload reads it, such as Key Vault, and deploy. Step 3: check the service principal sign-in logs; each entry shows a credential key ID, so you can confirm the workload now uses the new one. Step 4: after a safe overlap, remove the old credential by its key ID.\n\nRollback is easy while both exist: point the workload back at the old one. Set a reminder well before each expiry, or better, automate rotation. Every rotation is an audit event on the application, so you have evidence of who changed it and when.",
      },
      {
        heading: "Avoiding long-lived tokens and secrets in tutorials",
        body: "Many leaks start as a demo. When you write or follow a tutorial, use placeholders such as the client ID in angle brackets, never real values, and read secrets from environment variables or a key vault. Prefer interactive sign-in or a managed identity in examples so readers never create a secret at all.\n\nAccess tokens from Entra are short-lived, typically about an hour, and refresh tokens are bound to the client. Do not try to stretch them; let the library fetch new tokens. Do not paste tokens into chat, tickets or public decoders. If a secret is exposed, treat it as compromised: delete it from the app at once, create a replacement, and check sign-in logs for use from unexpected IP addresses.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Picking a credential for a workload",
        steps: [
          { label: "Runs on Azure?", detail: "Yes: use a managed identity" },
          { label: "Runs in a trusted OIDC issuer?", detail: "GitHub, Kubernetes, another cloud: federate" },
          { label: "Neither?", detail: "Use a certificate kept in a key vault" },
          { label: "Last resort", detail: "Short-lived secret, rotated and monitored" },
        ],
      },
    ],
    examples: [
      {
        title: "Giving a managed identity one Graph permission",
        explanation: "Contoso's report function app has a system-assigned managed identity and needs to read group names. Step 1: find the identity's service principal and the Graph service principal. Step 2: find the Group.Read.All app role on Graph. Step 3: assign it. Evidence: the identity's Permissions tab in Enterprise applications (filter by Managed identities) lists Group.Read.All, and the function's next call returns 200. Rollback: Remove-MgServicePrincipalAppRoleAssignment with the assignment ID.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"Application.Read.All\",\"AppRoleAssignment.ReadWrite.All\"\n$mi    = Get-MgServicePrincipal -Filter \"displayName eq 'func-contoso-reports'\"\n$graph = Get-MgServicePrincipal -Filter \"appId eq '00000003-0000-0000-c000-000000000000'\"\n$role  = $graph.AppRoles | Where-Object { $_.Value -eq \"Group.Read.All\" -and $_.AllowedMemberTypes -contains \"Application\" }\nNew-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $mi.Id `\n  -PrincipalId $mi.Id -ResourceId $graph.Id -AppRoleId $role.Id",
        },
      },
      {
        title: "Rolling a client secret with overlap",
        explanation: "A legacy script at Fabrikam still uses a secret that expires next month. Step 1: add a new secret valid for six months with a dated name. Step 2: store it in Key Vault and update the script's configuration. Step 3: run the script, then check service principal sign-ins for the new credential key ID. Step 4: after a week, remove the old secret by its key ID. Longer term, move the script to a certificate or a managed identity so the cycle ends.",
        code: {
          lang: "powershell",
          code: "Connect-MgGraph -Scopes \"Application.ReadWrite.All\"\n$app = Get-MgApplication -Filter \"appId eq '<client-id>'\"\n$new = Add-MgApplicationPassword -ApplicationId $app.Id -PasswordCredential @{\n  displayName = \"rotated-2026-12\"; endDateTime = (Get-Date).AddMonths(6) }\n# store $new.SecretText in Key Vault now; it is shown only once\n$app.PasswordCredentials | Select-Object DisplayName, KeyId, EndDateTime\n# after verifying sign-ins with the new key:\nRemove-MgApplicationPassword -ApplicationId $app.Id -KeyId \"<old-key-id>\"",
        },
      },
    ],
    cheatSheet: [
      "Order of preference: managed identity, federation, certificate, short-lived secret",
      "Federation trust = issuer + subject + audience api://AzureADTokenExchange",
      "Up to 20 federated credentials per app or user-assigned managed identity",
      "Grant Graph app roles to managed identities with New-MgServicePrincipalAppRoleAssignment",
      "Sites.Selected limits SharePoint access to sites you name",
      "Rollover: add new, deploy, verify key ID in sign-in logs, remove old",
      "A leaked secret is compromised: delete it, replace it, check sign-ins",
    ],
    quiz: [
      {
        q: "A GitHub Actions workflow deploys to Azure. Which credential avoids storing any secret in GitHub?",
        options: ["A client secret in repository secrets", "A certificate in the repository", "A federated identity credential", "A user's password"],
        answer: 2,
        why: "Federation exchanges GitHub's short-lived OIDC token for an Entra token with no stored secret.",
      },
      {
        q: "An app only needs to read files in one SharePoint site. Which Graph permission fits best?",
        options: ["Sites.Selected, with access granted to that site", "Sites.ReadWrite.All", "Files.ReadWrite.All", "Directory.Read.All"],
        answer: 0,
        why: "Sites.Selected grants nothing until an admin allows specific sites, so access stays narrow.",
      },
      {
        q: "What is the correct first step in rolling over a certificate credential?",
        options: ["Delete the old certificate", "Wait until it expires", "Disable the service principal", "Add the new certificate alongside the old one"],
        answer: 3,
        why: "Apps can hold several credentials, so adding the new one first avoids downtime.",
      },
      {
        q: "Why choose a user-assigned managed identity over a system-assigned one?",
        options: ["It needs no permissions", "It can be shared and survives when a resource is rebuilt", "It works outside Azure without federation", "It never appears in logs"],
        answer: 1,
        why: "User-assigned identities are standalone resources, so permissions persist across redeploys.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List every app registration whose secrets or certificates expire in the next 60 days.",
        hint: "Check both PasswordCredentials and KeyCredentials EndDateTime values.",
        solution: "Connect-MgGraph -Scopes \"Application.Read.All\"\n$limit = (Get-Date).AddDays(60)\nGet-MgApplication -All | ForEach-Object {\n  $a = $_\n  @($a.PasswordCredentials) + @($a.KeyCredentials) |\n    Where-Object { $_.EndDateTime -lt $limit } |\n    ForEach-Object { [pscustomobject]@{ App = $a.DisplayName; Ends = $_.EndDateTime } }\n} | Sort-Object Ends",
      },
      {
        level: "medium",
        task: "Add a federated credential so GitHub Actions in repo contoso/payroll, environment prod, can sign in as a lab app. Show the workflow login step.",
        hint: "Subject format: repo:OWNER/REPO:environment:NAME; the workflow needs id-token: write.",
        solution: "az ad app federated-credential create --id <client-id> --parameters '{\n  \"name\": \"gh-payroll-prod\",\n  \"issuer\": \"https://token.actions.githubusercontent.com\",\n  \"subject\": \"repo:contoso/payroll:environment:prod\",\n  \"audiences\": [\"api://AzureADTokenExchange\"] }'\n# workflow: permissions: id-token: write\n# - uses: azure/login@v2\n#   with: { client-id: ..., tenant-id: ..., subscription-id: ... }",
      },
      {
        level: "hard",
        task: "Write a rollover plan for an app with one certificate used by three servers, including verification and rollback.",
        hint: "Use the credential key ID in service principal sign-in logs to see which servers have switched.",
        solution: "1. Generate new cert in Key Vault; upload public part to the app\n2. Note new and old key IDs; both active\n3. Deploy new cert to server 1; check SP sign-ins show the new key ID\n4. Repeat for servers 2 and 3\n5. Wait one full job cycle; confirm no sign-ins use the old key ID\n6. Remove old cert from the app; record audit entry\nRollback: redeploy old cert to any failing server while it still exists\nNext: plan a move to managed identity or federation",
      },
    ],
    faq: [
      { q: "Can a managed identity be used outside Azure?", a: "Not directly; it only works from Azure resources. For workloads elsewhere, use workload identity federation with a trusted issuer, or a certificate as a fallback." },
      { q: "Why can I not add Graph permissions to a managed identity in the portal?", a: "Managed identities have no app registration page with API permissions. You assign Graph app roles to their service principal with PowerShell or the Graph API instead." },
      { q: "How long should a client secret last?", a: "As short as you can manage operationally, often six months or less, and never longer than the 24 months the portal allows. Better still, replace it with a certificate, managed identity or federation." },
      { q: "Do workload identities need a licence?", a: "App registrations, managed identities and federation do not need a premium licence. Extra controls such as Conditional Access for workload identities need Workload Identities Premium." },
    ],
  },
};

export default extra;
