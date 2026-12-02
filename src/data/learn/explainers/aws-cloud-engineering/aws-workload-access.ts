import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-workload-access/aws-policy-walkthrough": {
    summary:
      "Every AWS request is checked against all the policies that apply to it: identity policies on the caller, resource policies on the target, organization guardrails, permissions boundaries and session policies. An explicit deny anywhere wins, an allow is needed from the right places, and anything not allowed is implicitly denied. Learning that order lets you read an AccessDenied message and point at the policy that caused it.",
    analogy:
      "Getting into a concert needs a valid ticket (identity policy), your name on the door list if the venue keeps one (resource policy), and no ban from security (explicit deny); any single ban beats every ticket.",
    visuals: [
      {
        type: "flow",
        title: "How AWS decides one request",
        steps: [
          { label: "Start: deny by default", detail: "Nothing is allowed unless a policy allows it." },
          { label: "Any explicit deny?", detail: "In any applicable policy. If yes: denied." },
          { label: "Organization guardrails", detail: "SCPs and RCPs must allow the action." },
          { label: "Resource or identity allow", detail: "Same account: either can allow. Cross account: both must." },
          { label: "Boundaries and session policy", detail: "If present, they must also allow it." },
          { label: "Allowed", detail: "Every applicable layer permitted the request." },
        ],
      },
    ],
    keyPoints: [
      "Explicit deny beats any allow, in any policy type.",
      "With no matching allow, the result is an implicit deny.",
      "Within one account, an allow in either the identity policy or the resource policy is usually enough; across accounts both sides must allow.",
      "A role's trust policy only controls who may assume the role; its permission policies control what the session can do.",
      "Session policies and permissions boundaries can only narrow access, never widen it.",
    ],
    terms: [
      { term: "Identity-based policy", meaning: "A policy attached to a user, group or role that says what it can do." },
      { term: "Resource-based policy", meaning: "A policy on a resource, such as a bucket policy, that names who can use it." },
      { term: "Trust policy", meaning: "The resource policy on a role that says which principals may assume it." },
      { term: "Session policy", meaning: "An optional policy passed when assuming a role that further limits that session." },
      { term: "Implicit deny", meaning: "The default result when no policy allows the request." },
      { term: "Explicit deny", meaning: "A Deny statement that matches the request; it overrides every allow." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"Version\": \"2012-10-17\",\n  \"Statement\": [{\n    \"Effect\": \"Allow\",\n    \"Principal\": { \"Service\": \"lambda.amazonaws.com\" },\n    \"Action\": \"sts:AssumeRole\"\n  }]\n}",
      caption: "A trust policy that lets the Lambda service assume the worker role. It grants no S3 or SQS access by itself.",
    },
    pitfalls: [
      "Adding more Allow statements to fix a denial that is caused by an explicit deny or an SCP.",
      "Editing a role's permission policy when the problem is its trust policy, or the other way round.",
      "Forgetting the KMS key policy when an encrypted S3 object or SQS message is denied.",
    ],
    check: [
      { q: "An identity policy allows s3:GetObject but the bucket policy explicitly denies it. Result?", a: "Denied. An explicit deny anywhere overrides every allow." },
      { q: "A role's trust policy allows your CI to assume it, but the role has no permission policies. What can the session do?", a: "Nothing, apart from calls that need no permission such as sts:GetCallerIdentity. Trust only controls who can assume the role." },
      { q: "An AccessDenied message ends with 'because no identity-based policy allows the s3:PutObject action'. What do you change?", a: "Add an allow for s3:PutObject on that bucket's objects to the caller's identity policy (or the role's policy)." },
    ],
  },

  "aws-workload-access/aws-human-and-workload-roles": {
    summary:
      "Different callers need different kinds of identity. People sign in through IAM Identity Center and get a permission set per account; services running on AWS use roles attached to the Lambda function, ECS task or EC2 instance; CI systems outside AWS swap a signed OIDC token for a short role session. Root is kept for the few tasks only root can do, and IAM users with access keys are retired.",
    analogy:
      "Staff carry personal badges, delivery robots get a fixed key for one door, and the visiting contractor gets a one-day pass after showing ID at reception.",
    visuals: [
      {
        type: "compare",
        title: "Three kinds of caller, three kinds of identity",
        columns: [
          { title: "People", points: ["IAM Identity Center user or group", "Permission set assigned per account", "Sign-in with MFA, short sessions", "Roles named AWSReservedSSO_..."] },
          { title: "Workloads on AWS", points: ["Lambda execution role", "ECS task role (plus execution role)", "EC2 instance profile", "Credentials delivered automatically"] },
          { title: "CI outside AWS", points: ["IAM OIDC identity provider", "Role trusts the provider's tokens", "Conditions pin repo and branch", "No stored secret in the CI system"] },
        ],
      },
    ],
    keyPoints: [
      "A permission set is a template; Identity Center creates a matching role in each account it is assigned to.",
      "Give each workload its own role with only the actions and resources it needs.",
      "For ECS, the task role is what your code uses; the task execution role is what ECS uses to pull images and write logs.",
      "GitHub Actions can assume an AWS role with OIDC, so no AWS keys live in repository secrets.",
      "Replace IAM users with access keys by moving people to Identity Center and code to roles, then delete the keys.",
    ],
    terms: [
      { term: "Permission set", meaning: "A reusable set of policies in Identity Center that becomes a role in each assigned account." },
      { term: "Execution role", meaning: "The role a Lambda function assumes to call other AWS services." },
      { term: "Task role", meaning: "The role an ECS task's containers use for AWS API calls." },
      { term: "Instance profile", meaning: "A container for a role that attaches it to an EC2 instance." },
      { term: "OIDC federation", meaning: "Trusting tokens from an external identity provider, such as GitHub, to assume a role." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"Effect\": \"Allow\",\n  \"Principal\": { \"Federated\": \"arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com\" },\n  \"Action\": \"sts:AssumeRoleWithWebIdentity\",\n  \"Condition\": {\n    \"StringEquals\": {\n      \"token.actions.githubusercontent.com:aud\": \"sts.amazonaws.com\",\n      \"token.actions.githubusercontent.com:sub\": \"repo:example-org/filesvc:ref:refs/heads/main\"\n    }\n  }\n}",
      caption: "Trust policy statement for a CI deploy role: only workflows on main in one repository can assume it.",
    },
    pitfalls: [
      "Using a wildcard such as repo:example-org/* in the OIDC sub condition, which lets any repository in the organisation deploy.",
      "Giving the ECS task execution role the application's permissions, or the task role the image-pull permissions.",
      "Sharing one broad role across every Lambda function, so a bug in one can touch all data.",
    ],
    check: [
      { q: "Your Lambda function gets AccessDenied writing to DynamoDB. Which role do you inspect?", a: "The function's execution role." },
      { q: "Why is OIDC better than storing an access key in GitHub secrets?", a: "Each run gets short-lived credentials tied to the repo and branch, and there is no permanent key to leak or rotate." },
      { q: "Name two tasks that still require the root user.", a: "For example: closing a standalone account, changing its root email or password, activating IAM access to Billing, or restoring IAM permissions if every admin locked themselves out." },
    ],
  },

  "aws-workload-access/aws-account-guardrails": {
    summary:
      "As usage grows, one sandbox account becomes many accounts grouped in AWS Organizations. Organizational units (OUs) group accounts, service control policies (SCPs) set the maximum permissions anyone in those accounts can have, and AWS Control Tower sets up a landing zone with logging, security accounts and ready-made controls. Separate sandbox, dev and prod accounts give hard boundaries for blast radius and billing.",
    analogy:
      "Organizations is the building, OUs are floors, SCPs are the rules taped to each floor's door, and Control Tower is the contractor who fits the standard locks, cameras and fire alarms.",
    visuals: [
      {
        type: "tree",
        title: "A small landing zone for the sample service",
        root: "Organization root (management account)",
        children: [
          { label: "Security OU", children: ["Log Archive account", "Audit account"] },
          { label: "Sandbox OU", children: ["Personal sandbox accounts", "Region-restricting SCP"] },
          { label: "Workloads OU: NonProd", children: ["filesvc-dev account"] },
          { label: "Workloads OU: Prod", children: ["filesvc-prod account", "Stricter SCPs"] },
        ],
      },
    ],
    keyPoints: [
      "Accounts are the strongest isolation boundary in AWS; use separate accounts for sandbox, dev and prod.",
      "SCPs never grant permissions; they only cap what IAM policies in member accounts can allow.",
      "SCPs do not apply to the management account or to service-linked roles, so keep workloads out of the management account.",
      "Control Tower builds a landing zone with Log Archive and Audit accounts, Account Factory and preventive and detective controls.",
      "Test a new SCP on a test OU before attaching it widely; a bad deny can lock everyone out.",
    ],
    terms: [
      { term: "AWS Organizations", meaning: "Service that groups AWS accounts for central billing and policy." },
      { term: "Management account", meaning: "The account that created the organization; it pays the bill and is not limited by SCPs." },
      { term: "Organizational unit (OU)", meaning: "A folder of accounts that policies can be attached to." },
      { term: "Service control policy (SCP)", meaning: "An organization policy that sets the maximum permissions for member accounts." },
      { term: "Landing zone", meaning: "A pre-configured multi-account setup with identity, logging and guardrails." },
      { term: "Control", meaning: "A Control Tower rule: preventive (SCP or RCP), detective (Config rule) or proactive (CloudFormation hook)." },
    ],
    pitfalls: [
      "Running applications in the management account, where SCPs cannot protect them.",
      "Attaching an untested deny SCP at the organization root and blocking every account at once.",
      "Expecting an SCP that allows s3:* to give users S3 access; they still need an IAM allow.",
    ],
    check: [
      { q: "An SCP allows only ec2:* and s3:*. A user in a member account has AdministratorAccess. Can they create an SQS queue?", a: "No. The SCP sets the maximum, and SQS is not within it." },
      { q: "Why should the management account not host workloads?", a: "SCPs do not apply there, and it holds powerful organization-wide permissions, so a compromise has the largest blast radius." },
      { q: "What two shared accounts does Control Tower create for the Security OU?", a: "A Log Archive account for central logs and an Audit account for security tooling and cross-account access." },
    ],
  },
};

export default explainers;
