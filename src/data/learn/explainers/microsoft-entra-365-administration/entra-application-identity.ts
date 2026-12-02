import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "entra-application-identity/entra-app-registration": {
    summary:
      "Registering an app in Microsoft Entra ID creates an application object, the global definition of the app, in its home tenant. Each tenant that uses the app gets a service principal, the local identity that permissions, consent and sign-ins attach to. Apps then sign users in with OpenID Connect (OIDC) and call APIs with OAuth 2.0 access tokens, using either delegated permissions (acting for a user) or application permissions (acting as itself).",
    analogy: "The application object is a franchise's recipe book; each service principal is one local restaurant that follows it, with its own staff, licences and inspection records.",
    visuals: [
      {
        type: "compare",
        title: "Application object versus service principal",
        columns: [
          { title: "Application object", points: ["One per app, in its home tenant", "Found under App registrations", "Holds redirect URIs, credentials, permissions requested", "Identified by the application (client) ID"] },
          { title: "Service principal", points: ["One per tenant that uses the app", "Found under Enterprise applications", "Holds consent grants, assignments, sign-in logs", "Has its own object ID"] },
        ],
      },
      {
        type: "sequence",
        title: "Authorization code flow with OIDC",
        actors: ["User browser", "Web app", "Entra ID", "API"],
        messages: [
          { from: 1, to: 0, label: "Redirect to Entra with client ID and scopes" },
          { from: 0, to: 2, label: "User signs in and consents" },
          { from: 2, to: 0, label: "Redirect to registered URI with a code" },
          { from: 0, to: 1, label: "Deliver code" },
          { from: 1, to: 2, label: "Exchange code plus app credential" },
          { from: 2, to: 1, label: "ID token, access token, refresh token" },
          { from: 1, to: 3, label: "Call API with access token" },
        ],
      },
    ],
    keyPoints: [
      "An app registration creates one application object; every tenant using it gets its own service principal.",
      "Redirect URIs must exactly match what the app sends; Entra only returns codes and tokens to registered URIs.",
      "The ID token tells the app who signed in (OIDC); the access token lets it call an API (OAuth 2.0).",
      "Delegated permissions appear as scp in the token; application permissions appear as roles.",
      "Application permissions and high-impact delegated permissions need admin consent.",
    ],
    terms: [
      { term: "Application (client) ID", meaning: "The GUID that identifies an app everywhere, the same in every tenant." },
      { term: "Redirect URI", meaning: "The address where Entra sends the user back with a code or token after sign-in." },
      { term: "ID token", meaning: "A signed JWT for the client app describing the signed-in user." },
      { term: "Access token", meaning: "A short-lived token the app presents to an API; its audience is that API." },
      { term: "Delegated permission", meaning: "A scope the app uses on behalf of a signed-in user, limited by that user's own access." },
      { term: "Application permission", meaning: "An app role the app uses with no user present, often across the whole tenant." },
    ],
    example: {
      lang: "powershell",
      code: "Connect-MgGraph -Scopes \"Application.ReadWrite.All\"\n$app = New-MgApplication -DisplayName \"Contoso Expenses (lab)\" `\n  -SignInAudience \"AzureADMyOrg\" `\n  -Web @{ RedirectUris = @(\"https://localhost:5001/signin-oidc\") }\n$sp = New-MgServicePrincipal -AppId $app.AppId\n\"AppId (client ID): $($app.AppId)\"\n\"App object ID:     $($app.Id)\"\n\"SP object ID:      $($sp.Id)\"",
      caption: "Register a single-tenant web app and create its service principal; note the three different IDs.",
    },
    pitfalls: [
      "Mixing up the application object ID with the client ID or the service principal object ID in scripts.",
      "Granting an application permission such as User.ReadWrite.All when a delegated scope or a narrower permission would do.",
      "Sending an ID token to an API; APIs must accept only access tokens issued for their own audience.",
    ],
    check: [
      { q: "An app from another company is used in your tenant. Which object exists in your tenant?", a: "A service principal. The application object stays in the publisher's home tenant." },
      { q: "Which token should a web API validate?", a: "An access token whose audience (aud) is that API." },
      { q: "A token has a roles claim with Mail.Read and no scp claim. What kind of permission is it?", a: "An application permission: the app is acting as itself with no signed-in user." },
    ],
  },

  "entra-application-identity/entra-enterprise-apps": {
    summary:
      "Enterprise applications in Microsoft Entra ID are the service principals of apps your users sign in to, such as a SaaS tool from the app gallery. You configure single sign-on (SSO) with SAML or OIDC so users sign in with their Entra account, decide who may use the app through assignment, review what permissions were consented, and can provision accounts automatically with SCIM. SAML apps also depend on a signing certificate that expires and must be renewed on time.",
    analogy: "SSO is a staff badge accepted by every partner office: the office trusts the badge issuer instead of keeping its own list of passwords.",
    visuals: [
      {
        type: "sequence",
        title: "SAML SSO started at the app (SP-initiated)",
        actors: ["User", "SaaS app", "Entra ID"],
        messages: [
          { from: 0, to: 1, label: "Open the app" },
          { from: 1, to: 0, label: "Redirect with a SAML request" },
          { from: 0, to: 2, label: "Sign in, Conditional Access, assignment check" },
          { from: 2, to: 0, label: "Signed SAML response with claims" },
          { from: 0, to: 1, label: "Post response to the reply URL (ACS)" },
          { from: 1, to: 0, label: "Check signature; open session" },
        ],
      },
    ],
    keyPoints: [
      "Add gallery apps from the Entra app gallery, or create your own non-gallery app for anything else.",
      "SAML needs matching Identifier (Entity ID) and Reply URL (ACS) on both sides; OIDC apps use an app registration and redirect URI.",
      "Set Assignment required to Yes so only assigned users and groups can sign in.",
      "SCIM provisioning creates, updates and disables accounts in the app based on assignments and attribute mappings.",
      "Track SAML signing certificate expiry: add notification emails and roll the certificate before it expires.",
    ],
    terms: [
      { term: "Enterprise application", meaning: "The service principal view of an app in your tenant, where SSO, users and provisioning are managed." },
      { term: "SAML", meaning: "An XML-based SSO protocol where Entra sends a signed assertion to the app." },
      { term: "Entity ID and Reply URL", meaning: "The app's unique SAML identifier and the address that receives the SAML response." },
      { term: "Assignment", meaning: "Granting a user or group access to an enterprise app, optionally with an app role." },
      { term: "SCIM", meaning: "System for Cross-domain Identity Management: a standard REST API for provisioning users and groups." },
    ],
    pitfalls: [
      "Leaving Assignment required set to No, which lets every user in the tenant sign in to the app.",
      "Letting the SAML signing certificate expire, which breaks sign-in for everyone at once.",
      "Mapping the wrong unique identifier claim, so users get duplicate or mismatched accounts in the app.",
    ],
    check: [
      { q: "A SAML sign-in fails because the reply address does not match. Where is the mismatch?", a: "The Reply URL (ACS) configured in Entra differs from the one the app sends or expects." },
      { q: "What does SCIM add on top of SSO?", a: "It creates, updates and deactivates the user's account in the app automatically, instead of waiting for first sign-in or manual setup." },
      { q: "What happens if the SAML signing certificate expires?", a: "The app rejects the signed responses and every user's SSO fails until a new certificate is active on both sides." },
    ],
  },

  "entra-application-identity/entra-workload-identity": {
    summary:
      "A workload identity is the identity of software rather than a person: an app, a script, a pipeline or a container. It can prove itself with a client secret, a certificate, a managed identity or a federated credential. Prefer managed identities and federation because they remove stored secrets, grant only the narrow permissions a job needs, and plan how to roll any remaining credential before it expires.",
    analogy: "A secret is a spare key under the doormat; a certificate is a key kept in a safe; a managed identity or federation is a guard who already knows the worker by sight.",
    visuals: [
      {
        type: "compare",
        title: "Ways a workload proves who it is",
        columns: [
          { title: "Client secret", points: ["A password for the app", "Easy to leak in code or logs", "Expires; must be rotated", "Use only when nothing else works"] },
          { title: "Certificate", points: ["Private key signs an assertion", "Key can stay in Key Vault or an HSM", "Still expires and needs rollover", "Better than a secret"] },
          { title: "Managed identity or federation", points: ["No secret stored by you", "Azure or a trusted issuer vouches for the workload", "Tokens are short-lived", "First choice where available"] },
        ],
      },
      {
        type: "sequence",
        title: "GitHub Actions signing in with a federated credential",
        actors: ["Workflow", "GitHub OIDC issuer", "Entra ID", "Azure or Graph"],
        messages: [
          { from: 0, to: 1, label: "Request an OIDC token for this run" },
          { from: 1, to: 0, label: "Signed token: repo, branch or environment" },
          { from: 0, to: 2, label: "Exchange token for an Entra access token" },
          { from: 2, to: 0, label: "Issuer, subject and audience match: access token" },
          { from: 0, to: 3, label: "Call API with short-lived token" },
        ],
      },
    ],
    keyPoints: [
      "Use a managed identity for code running on Azure resources; Azure handles the credential for you.",
      "Use workload identity federation for GitHub Actions, Kubernetes or other clouds instead of stored secrets.",
      "When you must use a credential, prefer a certificate to a client secret and keep it in a key vault.",
      "Grant the narrowest Microsoft Graph permission, such as Sites.Selected instead of Sites.ReadWrite.All.",
      "Roll credentials by adding the new one, switching the workload, checking sign-ins, then removing the old one.",
    ],
    terms: [
      { term: "Workload identity", meaning: "An identity for software: an app registration's service principal, a managed identity or similar." },
      { term: "Managed identity", meaning: "An Entra identity for an Azure resource, system-assigned or user-assigned, with credentials Azure rotates." },
      { term: "Federated identity credential", meaning: "A trust rule letting tokens from an external issuer with a set subject be exchanged for Entra tokens." },
      { term: "Credential rollover", meaning: "Replacing an app credential with no outage by running old and new side by side for a while." },
      { term: "Sites.Selected", meaning: "A Graph permission that grants access only to SharePoint sites explicitly allowed for the app." },
    ],
    example: {
      lang: "python",
      code: "# Runs on an Azure VM, App Service or Function with a managed identity\nfrom azure.identity import DefaultAzureCredential\nimport requests\n\ncred = DefaultAzureCredential()   # finds the managed identity; no secret in code\ntoken = cred.get_token(\"https://graph.microsoft.com/.default\")\nr = requests.get(\n    \"https://graph.microsoft.com/v1.0/groups?$select=displayName&$top=5\",\n    headers={\"Authorization\": f\"Bearer {token.token}\"},\n)\nprint(r.status_code, [g[\"displayName\"] for g in r.json().get(\"value\", [])])",
      caption: "A managed identity calls Microsoft Graph with no stored credential; it needs Group.Read.All granted as an app role.",
    },
    pitfalls: [
      "Pasting a client secret into a tutorial, script or repository, where it lives on long after the demo.",
      "Granting Directory.ReadWrite.All to make an error go away instead of finding the narrow permission.",
      "Removing the old credential before confirming the workload signs in with the new one.",
    ],
    check: [
      { q: "A function app on Azure needs to read Graph. What credential should it use?", a: "A managed identity with only the Graph app role it needs." },
      { q: "What three values must match for a federated credential exchange?", a: "The issuer, the subject and the audience of the external token." },
      { q: "What is the safe order for rolling a certificate?", a: "Add the new certificate, deploy it to the workload, confirm successful sign-ins with it, then remove the old one." },
    ],
  },
};

export default explainers;
