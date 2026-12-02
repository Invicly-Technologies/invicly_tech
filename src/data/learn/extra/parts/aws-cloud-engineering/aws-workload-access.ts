import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-workload-access/aws-policy-walkthrough": {
    plain: [
      "In AWS, nothing is allowed by default. Every time someone or something calls an AWS API, such as reading a file from S3, AWS collects every policy that applies to that request and decides yes or no. A policy is a small JSON document listing actions, resources and whether they are allowed or denied.",
      "Policies can sit in several places. Identity policies are attached to the caller, such as a role. Resource policies are attached to the thing being used, such as a bucket policy on S3. Organization policies, called SCPs, set outer limits for whole accounts.",
      "The rules are simple to remember. First, an explicit Deny anywhere wins, no matter how many allows exist. Second, if no policy says Allow, the answer is no; this is called an implicit deny. Third, when several layers apply, each limiting layer must leave room for the action.",
      "Roles add one more piece. A role has a trust policy that says who may become the role, and permission policies that say what the role can do once assumed. Mixing these two up is one of the most common beginner mistakes.",
      "When access fails, AWS returns an AccessDenied error. Newer messages often name the policy type that caused it, for example 'no identity-based policy allows' or 'explicit deny in a service control policy'. Read that sentence carefully; it tells you where to look.",
    ],
    deepDive: [
      {
        heading: "Anatomy of a request and a policy statement",
        body: "A request carries a principal (who is calling, for example the worker role session), an action (s3:GetObject), a resource (arn:aws:s3:::filesvc-uploads/in/report.csv) and context such as source IP, time, tags and whether MFA was used. AWS matches this request context against every statement in every applicable policy.\n\nA statement has Effect (Allow or Deny), Action, Resource and optionally Condition. Resource policies also have Principal, because they must say who they apply to. Wildcards are allowed: s3:Get* matches every S3 action starting with Get. Conditions use keys such as aws:SourceIp, aws:PrincipalTag/team or s3:prefix. A statement only counts when every part matches, including all its conditions.",
        bullets: ["Principal: who", "Action: which API call", "Resource: which ARN", "Condition: when and under which context", "Effect: Allow or Deny"],
      },
      {
        heading: "Identity and resource policies together",
        body: "Inside a single account, AWS takes the union of identity-based and resource-based allows: if either allows the action and nothing denies it, the request succeeds. That is why a bucket policy alone can grant a role in the same account read access. There are exceptions involving permissions boundaries and session policies, which can still cut that access back.\n\nAcross accounts, the rule changes. The caller's account must allow the action in an identity policy, and the resource's account must allow the caller in a resource policy. Both sides have to agree. Services such as KMS add another twist: a key policy must allow use of the key, so reading an object encrypted with a customer managed key needs both S3 permissions and kms:Decrypt permitted by the key policy.",
        visual: {
          type: "compare",
          title: "Same account versus cross account",
          columns: [
            { title: "Same account", points: ["Identity OR resource policy can allow", "Explicit deny still wins", "Boundaries and session policies can narrow it", "Example: bucket policy grants a local role"] },
            { title: "Cross account", points: ["Identity policy in caller account must allow", "Resource policy in owner account must allow", "Either side can deny", "Example: dev role reading a prod bucket"] },
          ],
        },
      },
      {
        heading: "Role trust, sessions and session policies",
        body: "Assuming a role is itself an API call: sts:AssumeRole for AWS principals, sts:AssumeRoleWithWebIdentity for OIDC tokens and sts:AssumeRoleWithSAML for SAML. For it to work, the role's trust policy must allow the caller. When the caller is an IAM principal in another account, its own identity policy must also allow sts:AssumeRole on that role ARN.\n\nThe result is a session with temporary credentials. Its permissions are those of the role's permission policies, limited further by any session policy passed in the AssumeRole call, by the role's permissions boundary and by SCPs. Session policies are handy when a broad role is shared but one script should only touch one prefix. They can never add access the role does not already have.",
        visual: {
          type: "sequence",
          title: "Assuming a role with a session policy",
          actors: ["Caller", "AWS STS", "Role", "Amazon S3"],
          messages: [
            { from: 0, to: 1, label: "AssumeRole(RoleArn, session policy: only in/ prefix)" },
            { from: 1, to: 2, label: "Check trust policy allows the caller" },
            { from: 1, to: 0, label: "Temporary credentials for the session" },
            { from: 0, to: 3, label: "GetObject in/report.csv: allowed by role and session policy" },
            { from: 0, to: 3, label: "GetObject out/result.json: denied, outside session policy" },
          ],
        },
      },
      {
        heading: "Reading denied-access evidence",
        body: "Start with the error text. Many services now say who was denied, which action, which resource and which policy type was responsible, such as 'because no identity-based policy allows', 'with an explicit deny in a resource-based policy' or 'with an explicit deny in a service control policy'. Then confirm the caller with sts get-caller-identity, because the wrong role is a frequent cause.\n\nNext, look for the event in CloudTrail. Event history shows management events for 90 days; data events such as S3 object reads only appear if a trail or event data store records them. The record shows errorCode AccessDenied, the userIdentity ARN, the request parameters and the source IP. Finally, test fixes safely with the IAM policy simulator or aws iam simulate-principal-policy, and use IAM Access Analyzer to validate policy syntax.",
        bullets: ["Error text: action, resource, policy type", "get-caller-identity: right principal?", "CloudTrail: errorCode, userIdentity, parameters", "Policy simulator: test before changing", "Check KMS key policies and VPC endpoint policies too"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Policy types that can apply to one request",
        layers: [
          { label: "SCPs and RCPs", detail: "Organization limits on principals and resources" },
          { label: "Resource-based policy", detail: "Bucket, queue, key or role trust policy" },
          { label: "Identity-based policy", detail: "Attached to the user, group or role" },
          { label: "Permissions boundary", detail: "Maximum for that user or role" },
          { label: "Session policy", detail: "Passed at AssumeRole time for one session" },
        ],
      },
    ],
    examples: [
      {
        title: "Tracing the worker's AccessDenied on S3",
        explanation: "The Lambda worker fails with AccessDenied when reading in/report.csv. Step 1: the log line says the assumed-role filesvc-worker is not authorized to perform s3:GetObject 'because no identity-based policy allows the s3:GetObject action'. Step 2: open the worker role's policy; it allows s3:GetObject on arn:aws:s3:::filesvc-uploads but not on the objects. Step 3: object actions need the object ARN, so the resource should be arn:aws:s3:::filesvc-uploads/in/*. Step 4: simulate the fixed policy, deploy it and re-run. Evidence: the simulator says allowed and the next invocation succeeds.",
        code: {
          lang: "bash",
          code: "aws iam simulate-principal-policy \\\n  --policy-source-arn arn:aws:iam::111122223333:role/filesvc-worker \\\n  --action-names s3:GetObject \\\n  --resource-arns arn:aws:s3:::filesvc-uploads/in/report.csv \\\n  --query \"EvaluationResults[].[EvalActionName,EvalDecision]\"\n# Before fix: implicitDeny   After fix: allowed",
        },
      },
      {
        title: "An explicit deny that no allow can fix",
        explanation: "An admin can list the bucket but cannot download any object, even with AdministratorAccess. Step 1: the error says 'with an explicit deny in a resource-based policy'. Step 2: the bucket policy has a Deny for s3:GetObject when aws:SecureTransport is false, plus a second Deny for any principal not using the filesvc VPC endpoint. Step 3: the admin's laptop is outside the VPC, so the second Deny matches. Step 4: decide whether that is intended. Usually it is, and the fix is to read from inside the VPC, not to weaken the policy. Evidence: CloudTrail shows the denied call with the laptop's public source IP and no vpcEndpointId.",
        code: {
          lang: "json",
          code: "{\n  \"Effect\": \"Deny\",\n  \"Principal\": \"*\",\n  \"Action\": \"s3:GetObject\",\n  \"Resource\": \"arn:aws:s3:::filesvc-uploads/*\",\n  \"Condition\": { \"StringNotEquals\": { \"aws:SourceVpce\": \"vpce-0abc1234def567890\" } }\n}",
        },
      },
    ],
    cheatSheet: [
      "Explicit deny > allow > implicit deny (the default)",
      "Same account: identity OR resource policy can allow. Cross account: both must allow",
      "Trust policy = who can assume the role; permission policies = what the session can do",
      "Session policies and boundaries only narrow permissions",
      "Bucket actions use arn:aws:s3:::bucket; object actions use arn:aws:s3:::bucket/key",
      "aws iam simulate-principal-policy tests a principal's policies without making the call",
      "Encrypted data with a customer managed key also needs the KMS key policy to allow use",
    ],
    quiz: [
      {
        q: "A role's identity policy allows sqs:SendMessage and the queue has no resource policy. Both are in the same account and no SCP blocks it. Result?",
        options: ["Denied, because the queue needs a resource policy", "Allowed", "Denied, because of the implicit deny", "Allowed only with MFA"],
        answer: 1,
        why: "In the same account, an identity policy allow is enough when nothing explicitly denies the action.",
      },
      {
        q: "What does a role's trust policy control?",
        options: ["Which resources the role can access", "How long credentials last", "Which principals can assume the role", "Which Regions the role works in"],
        answer: 2,
        why: "The trust policy is the role's resource policy and names who may call AssumeRole on it.",
      },
      {
        q: "A session policy allows s3:* but the role's permission policy only allows s3:GetObject. What can the session do in S3?",
        options: ["Only s3:GetObject", "All S3 actions", "No S3 actions", "s3:GetObject and s3:PutObject"],
        answer: 0,
        why: "Effective session permissions are the intersection of the role's policies and the session policy.",
      },
      {
        q: "An error says 'with an explicit deny in a service control policy'. Who can fix it?",
        options: ["You, by attaching AdministratorAccess", "The bucket owner, by editing the bucket policy", "Nobody; SCP denies are permanent", "An Organizations administrator, by changing the SCP or the account's OU"],
        answer: 3,
        why: "SCPs are managed in the organization's management or delegated admin account, not in the member account.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write an identity policy that lets the worker role read objects under in/ and write objects under out/ in the filesvc-uploads bucket, and nothing else.",
        hint: "Use object ARNs with prefixes; GetObject and PutObject are object actions.",
        solution: "{\n  \"Version\": \"2012-10-17\",\n  \"Statement\": [\n    { \"Effect\": \"Allow\", \"Action\": \"s3:GetObject\",\n      \"Resource\": \"arn:aws:s3:::filesvc-uploads/in/*\" },\n    { \"Effect\": \"Allow\", \"Action\": \"s3:PutObject\",\n      \"Resource\": \"arn:aws:s3:::filesvc-uploads/out/*\" }\n  ]\n}",
      },
      {
        level: "medium",
        task: "Create a test role that trusts your own account, attach the policy above, assume it with a session policy that only allows the in/ prefix, and prove that writing to out/ is denied.",
        hint: "aws sts assume-role takes --policy with an inline JSON session policy; export the returned credentials before testing.",
        solution: "aws sts assume-role --role-arn arn:aws:iam::111122223333:role/filesvc-test \\\n  --role-session-name sp-test --policy file://only-in.json \\\n  --query Credentials > creds.json\n# export AccessKeyId, SecretAccessKey, SessionToken from creds.json as AWS_* vars\naws s3 cp s3://filesvc-uploads/in/report.csv .         # works\naws s3 cp report.csv s3://filesvc-uploads/out/x.csv    # AccessDenied\n# Cleanup: unset the AWS_* vars, delete creds.json and the test role.",
      },
      {
        level: "hard",
        task: "Given a denied cross-account read (dev role in 444455556666 reading s3://filesvc-prod-results in 111122223333), list every policy you must check and the CloudTrail evidence you would collect.",
        hint: "Think about both accounts, organization policies and encryption.",
        solution: "Caller side: dev role identity policy allows s3:GetObject on the prod object ARN;\nno permissions boundary or session policy blocks it; SCPs on the dev OU allow it.\nResource side: prod bucket policy names the dev role ARN as Principal;\nno Deny matches (VPC endpoint, TLS, org ID conditions); RCPs allow it.\nEncryption: KMS key policy in prod allows kms:Decrypt for the dev role,\nand the dev role's policy allows kms:Decrypt on that key ARN.\nEvidence: CloudTrail data event in prod with errorCode AccessDenied,\nuserIdentity.arn of the dev session, and the error message naming the policy type.",
      },
    ],
    faq: [
      {
        q: "Why does AWS deny by default?",
        a: "It is safer: a forgotten or mistyped policy fails closed rather than open. You add exactly the access you need.",
      },
      {
        q: "Do I need both an identity policy and a bucket policy?",
        a: "Within one account, one of them is enough if nothing denies the request. Across accounts, you need both.",
      },
      {
        q: "What is the difference between a permissions boundary and an SCP?",
        a: "A boundary limits one user or role and is set in that account. An SCP limits every principal in the member accounts it is attached to and is managed by the organization.",
      },
    ],
  },

  "aws-workload-access/aws-human-and-workload-roles": {
    plain: [
      "Not every caller is a person. In the sample service, you sign in to look at logs, a Lambda function reads uploaded files, and GitHub Actions deploys new versions. Each of these needs access, but each should get it in a different way.",
      "People use IAM Identity Center. You create users or groups, define permission sets such as ReadOnly or Admin, and assign them to accounts. Signing in gives a short session, and removing an assignment takes access away everywhere at once.",
      "Code running on AWS uses roles that are attached to the compute. A Lambda function has an execution role, an ECS task has a task role, and an EC2 instance has an instance profile. AWS delivers fresh temporary credentials to the code automatically, so you never paste keys into code or environment variables.",
      "CI systems outside AWS, like GitHub Actions, use federation. GitHub signs a short token that says which repository and branch is running. AWS checks the signature and conditions in the role's trust policy, then hands back a short role session.",
      "Root stays locked away for the handful of jobs only root can do. Old IAM users with access keys are moved to one of the three patterns above, and then their keys are deleted.",
    ],
    deepDive: [
      {
        heading: "Permission sets in IAM Identity Center",
        body: "A permission set is a template made of AWS managed policies, customer managed policy references, an inline policy and optionally a permissions boundary. When you assign a user or group to an account with a permission set, Identity Center creates a role in that account whose name is AWSReservedSSO_, then the permission set name and a random suffix, and lets the user assume it from the access portal or CLI.\n\nKeep the list short and job-based: ReadOnly for most people, Developer for the dev account, Admin only for a few people and preferably only in sandbox and dev. Assign groups rather than individuals so joiners and leavers are handled in one place. The session duration is set per permission set, from one hour by default up to twelve. Do not edit the AWSReservedSSO roles directly; change the permission set and let Identity Center update every account.",
        bullets: ["Assign groups, not individuals", "One permission set per job, not per person", "Shorter sessions for powerful sets", "Edit the permission set, never the generated role"],
      },
      {
        heading: "Roles for Lambda, ECS and EC2",
        body: "Each compute service gets credentials to your code in its own way, but the idea is the same: the service assumes a role you chose and the SDK picks up the credentials. A Lambda function's execution role must trust lambda.amazonaws.com; logs need the AWSLambdaBasicExecutionRole managed policy or equivalent. An ECS task has two roles. The task execution role is used by ECS itself to pull images from ECR and send logs to CloudWatch. The task role is used by your containers for application calls such as SQS or DynamoDB.\n\nOn EC2, a role is attached through an instance profile and the SDK reads credentials from the instance metadata service. Require IMDSv2, which needs a session token, to reduce the risk of credential theft through server-side request forgery. In every case, one workload gets one role scoped to its own resources.",
        visual: {
          type: "compare",
          title: "ECS task role versus task execution role",
          columns: [
            { title: "Task execution role", points: ["Used by the ECS agent and Fargate", "Pulls images from ECR", "Writes container logs to CloudWatch", "Reads secrets injected at start"] },
            { title: "Task role", points: ["Used by your application code", "Calls SQS, S3, DynamoDB and so on", "Scoped to this service's resources", "Seen by the SDK as container credentials"] },
          ],
        },
      },
      {
        heading: "Federating GitHub Actions with OIDC",
        body: "First, create an IAM OIDC identity provider for https://token.actions.githubusercontent.com with audience sts.amazonaws.com. Next, create a deploy role whose trust policy allows sts:AssumeRoleWithWebIdentity from that provider, with conditions on the aud claim and the sub claim, such as repo:example-org/filesvc:ref:refs/heads/main or repo:example-org/filesvc:environment:prod. Then give the role only the deployment permissions it needs.\n\nIn the workflow, grant permissions id-token: write, and use the aws-actions/configure-aws-credentials action with role-to-assume and aws-region. The action requests a token from GitHub, calls STS and exports temporary credentials for the next steps. No AWS secret is stored in GitHub. Pin the action to a release tag or, better, a full commit SHA.",
        visual: {
          type: "sequence",
          title: "A GitHub Actions run assuming an AWS role",
          actors: ["Workflow job", "GitHub OIDC issuer", "AWS STS", "AWS services"],
          messages: [
            { from: 0, to: 1, label: "Request ID token (audience sts.amazonaws.com)" },
            { from: 1, to: 0, label: "Signed JWT with sub repo:example-org/filesvc:ref:refs/heads/main" },
            { from: 0, to: 2, label: "AssumeRoleWithWebIdentity(role, token)" },
            { from: 2, to: 0, label: "Temporary credentials if trust conditions match" },
            { from: 0, to: 3, label: "Deploy calls signed with the session" },
          ],
        },
      },
      {
        heading: "Root-only tasks and retiring IAM user keys",
        body: "A few tasks still need the root user: changing a standalone account's root email, password or root access keys; closing or reopening a standalone account; restoring IAM permissions when every administrator has been locked out; activating IAM access to the Billing console; enabling S3 MFA delete; editing an S3 bucket policy or SQS queue policy that denies all principals; signing up for AWS GovCloud (US); and registering as a seller in the Reserved Instance Marketplace. In an organization, several of these can be done centrally from the management account instead.\n\nTo retire IAM users with keys, list keys and when they were last used, find what uses each one, move that caller to Identity Center, a workload role or OIDC, deactivate the key, wait to see if anything breaks, then delete it.",
        bullets: ["aws iam list-access-keys --user-name NAME", "aws iam get-access-key-last-used --access-key-id ID", "Deactivate before deleting", "Credential report: aws iam generate-credential-report"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Identities in the sample service",
        root: "filesvc access",
        children: [
          { label: "People (Identity Center)", children: ["Developers group: Developer in dev", "Operators group: ReadOnly in prod", "Admins group: Admin in sandbox"] },
          { label: "Workloads (roles)", children: ["filesvc-worker Lambda execution role", "filesvc-api ECS task role", "filesvc-api ECS task execution role"] },
          { label: "CI (OIDC)", children: ["filesvc-deploy-dev role, branch main", "filesvc-deploy-prod role, environment prod"] },
          { label: "Root", children: ["Locked away, MFA, root-only tasks"] },
        ],
      },
    ],
    examples: [
      {
        title: "Giving the Lambda worker its own role",
        explanation: "The worker reads uploads from S3, consumes the SQS queue and writes results to DynamoDB. Step 1: create a role that trusts lambda.amazonaws.com. Step 2: attach AWSLambdaBasicExecutionRole for logs. Step 3: add an inline policy with s3:GetObject on the in/ prefix, the SQS consume actions on the one queue, and dynamodb:PutItem on the one table. Step 4: set the role on the function. Evidence: the function's CloudWatch logs show successful processing, and an attempt to read another bucket fails with AccessDenied. Cleanup: delete the role when the lab stack is removed.",
        code: {
          lang: "bash",
          code: "aws iam create-role --role-name filesvc-worker \\\n  --assume-role-policy-document file://trust-lambda.json\naws iam attach-role-policy --role-name filesvc-worker \\\n  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole\naws iam put-role-policy --role-name filesvc-worker \\\n  --policy-name filesvc-worker-data --policy-document file://worker-data.json\naws lambda update-function-configuration --function-name filesvc-worker \\\n  --role arn:aws:iam::111122223333:role/filesvc-worker",
        },
      },
      {
        title: "A GitHub workflow that deploys with OIDC",
        explanation: "You want pushes to main to deploy to the dev account without stored keys. Step 1: create the OIDC provider and the filesvc-deploy-dev role with the trust conditions shown in this topic's explainer. Step 2: add the workflow below. Step 3: push to main. Evidence: the job log shows the get-caller-identity output with assumed-role/filesvc-deploy-dev, and a push from another branch fails at the credentials step because the sub claim does not match. Cleanup: delete the role and provider when the sandbox is retired.",
        code: {
          lang: "yaml",
          code: "on: { push: { branches: [main] } }\npermissions:\n  id-token: write\n  contents: read\njobs:\n  deploy:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: aws-actions/configure-aws-credentials@v4  # pin a commit SHA in real use\n        with:\n          role-to-assume: arn:aws:iam::111122223333:role/filesvc-deploy-dev\n          aws-region: eu-west-1\n      - run: aws sts get-caller-identity",
        },
      },
    ],
    cheatSheet: [
      "People: Identity Center permission sets. Workloads: attached roles. CI: OIDC federation",
      "Permission set becomes an AWSReservedSSO_* role in each assigned account",
      "Lambda: execution role trusts lambda.amazonaws.com",
      "ECS: task role for your code, task execution role for image pulls and logs",
      "EC2: instance profile plus IMDSv2 required",
      "GitHub OIDC: provider token.actions.githubusercontent.com, aud sts.amazonaws.com, pin sub",
      "Workflow needs permissions id-token: write",
      "Retire keys: find last use, move caller, deactivate, then delete",
    ],
    quiz: [
      {
        q: "Your ECS container cannot pull its image from ECR. Which role do you fix?",
        options: ["The task role", "The task execution role", "The EC2 instance profile", "The Identity Center permission set"],
        answer: 1,
        why: "ECS uses the task execution role to pull images and write logs; the task role is for application calls.",
      },
      {
        q: "Which trust policy condition stops other repositories from assuming your GitHub deploy role?",
        options: ["aud equals sts.amazonaws.com", "aws:SourceIp equals GitHub's IP range", "sub equals repo:example-org/filesvc:ref:refs/heads/main", "aws:MultiFactorAuthPresent is true"],
        answer: 2,
        why: "The sub claim names the repository and ref; aud alone is the same for every GitHub workflow.",
      },
      {
        q: "Which task requires the root user of a standalone account?",
        options: ["Creating an S3 bucket", "Enabling IAM Identity Center", "Creating a budget", "Changing the account's root email address"],
        answer: 3,
        why: "Standalone accounts need root credentials to change the root email, password or root keys.",
      },
      {
        q: "What is the best replacement for a developer's IAM user with access keys?",
        options: ["An Identity Center user with a permission set and an SSO CLI profile", "A second IAM user for backup", "Rotating the keys monthly", "Sharing a CI role with the developer"],
        answer: 0,
        why: "Identity Center gives the developer MFA sign-in and short-lived credentials with no permanent key.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Find every IAM user in the sandbox that still has an access key and when each key was last used.",
        hint: "Generate and download the credential report; it is a CSV.",
        solution: "aws iam generate-credential-report\naws iam get-credential-report --query Content --output text | base64 -d > report.csv\n# Columns: user, access_key_1_active, access_key_1_last_used_date, ...\n# Every row with access_key_1_active=true is a key to retire.",
      },
      {
        level: "medium",
        task: "Create a ReadOnly permission set, assign it to a Developers group in the sandbox account, and sign in from the CLI with it.",
        hint: "Use the Identity Center console: Permission sets, then AWS accounts > Assign users or groups. Then add a new SSO profile.",
        solution: "Console: IAM Identity Center > Permission sets > Create > Predefined: ReadOnlyAccess,\nsession duration 1 hour.\nAWS accounts > sandbox > Assign users or groups > Developers > ReadOnlyAccess.\nCLI: aws configure sso (choose the ReadOnlyAccess role, profile sandbox-ro)\naws sso login --profile sandbox-ro\naws sts get-caller-identity --profile sandbox-ro   # AWSReservedSSO_ReadOnlyAccess_...\naws s3 mb s3://should-fail-<random> --profile sandbox-ro   # AccessDenied",
      },
      {
        level: "hard",
        task: "Set up GitHub OIDC for a test repository so only the main branch can assume a role that may run aws s3 ls, then prove a feature branch is refused.",
        hint: "Create the provider, a role with sts:AssumeRoleWithWebIdentity trust and StringEquals on aud and sub, and the workflow with id-token: write.",
        solution: "1. IAM > Identity providers > Add: OpenID Connect,\n   URL https://token.actions.githubusercontent.com, audience sts.amazonaws.com.\n2. Role gh-test trusting that provider, conditions:\n   aud = sts.amazonaws.com, sub = repo:example-org/oidc-test:ref:refs/heads/main.\n3. Attach a policy allowing s3:ListAllMyBuckets only.\n4. Workflow on push (all branches) with configure-aws-credentials and aws s3 ls.\n5. Push to main: job succeeds. Push to feature/x: credentials step fails with\n   'Not authorized to perform sts:AssumeRoleWithWebIdentity'.\n6. Cleanup: delete role gh-test, the provider and the test workflow.",
      },
    ],
    faq: [
      {
        q: "Can I use IAM Identity Center without AWS Organizations?",
        a: "An account instance of Identity Center exists for some application use cases, but assigning permission sets to AWS accounts needs the organization instance, which uses AWS Organizations.",
      },
      {
        q: "Does GitHub OIDC work with other CI systems?",
        a: "Yes, the same pattern works for GitLab, Bitbucket and others that issue OIDC tokens. Only the provider URL, audience and claim names change.",
      },
      {
        q: "Is it bad to give a Lambda function AdministratorAccess in a sandbox?",
        a: "It works, but it hides mistakes that will break later in dev and prod, and any bug or injected code gets full control. Practise least privilege from the start.",
      },
    ],
  },

  "aws-workload-access/aws-account-guardrails": {
    plain: [
      "A single sandbox account is fine for learning. Once real work starts, you want several accounts: one per person to experiment, one for development and one for production. Separate accounts keep mistakes, bills and permissions apart in a way policies inside one account cannot.",
      "AWS Organizations ties these accounts together. One account becomes the management account. It pays one combined bill and can create new accounts. Accounts are grouped into organizational units, or OUs, which work like folders.",
      "Service control policies, or SCPs, are rules attached to the organization, an OU or an account. They set the most that anyone in those accounts can do. An SCP can say 'nobody may use Regions outside the EU' or 'nobody may turn off CloudTrail'. SCPs never give access on their own; IAM policies still have to allow things.",
      "AWS Control Tower builds this setup for you. It creates a landing zone: a Security OU with a Log Archive account and an Audit account, central logging, Identity Center, and a catalogue of controls you can switch on per OU. Account Factory then creates new accounts with the same baseline.",
      "You do not need all of this on day one. A good path is: one sandbox, then Organizations with a few OUs and SCPs, then Control Tower when you have several teams or environments.",
    ],
    deepDive: [
      {
        heading: "Organizations, OUs and policy inheritance",
        body: "An organization has one root, which contains accounts and OUs, and OUs can be nested. Policies attached higher up apply to everything below. For SCPs, an action is available in an account only if every level from the root down to the account allows it. When SCPs are first enabled, the AWS managed FullAWSAccess policy is attached everywhere, so nothing changes until you add restrictions.\n\nTwo styles exist. A deny list keeps FullAWSAccess and adds Deny statements for specific things, which is easy to maintain. An allow list replaces FullAWSAccess with explicit Allow statements, which is strict but needs updating whenever a team adopts a new service. Most organizations use deny lists. Organizations also supports resource control policies (RCPs), which cap what can be done to resources such as S3 buckets and KMS keys, plus tag, backup and AI opt-out policies.",
        bullets: ["Root > OUs > accounts", "SCP must allow at every level", "FullAWSAccess attached by default", "Deny-list SCPs are easiest to maintain", "RCPs limit access to resources, SCPs limit principals"],
      },
      {
        heading: "Writing a Region-restricting SCP",
        body: "A common first guardrail limits work to approved Regions. The SCP denies every action where aws:RequestedRegion is not in the list. Global services such as IAM, Organizations, Route 53, CloudFront, STS's global endpoint, Support and billing tools send their requests to us-east-1 or have no Region, so the statement uses NotAction to exempt them, otherwise the console breaks. AWS publishes an example of this SCP; start from it rather than writing your own list from memory.\n\nYou can also exempt a break-glass role with a condition on aws:PrincipalARN, so a platform team can still fix things. Remember the limits: SCPs do not apply to the management account or service-linked roles, and they have a maximum size, so keep them compact. Attach to a test OU, move one sandbox account into it, test normal tasks, then roll out.",
        visual: {
          type: "flow",
          title: "Rolling out a new SCP safely",
          steps: [
            { label: "Draft from AWS example", detail: "Deny outside eu-west-1, eu-west-2" },
            { label: "Attach to test OU", detail: "Not the root" },
            { label: "Move one sandbox in", detail: "Run normal lab tasks" },
            { label: "Check denials", detail: "CloudTrail errors and console pages" },
            { label: "Attach to target OUs", detail: "Sandbox and workloads" },
          ],
        },
      },
      {
        heading: "What SCPs never do",
        body: "SCPs set a ceiling, not a floor. They never grant permission, so a user with no IAM policies has no access even if the SCP allows everything. They only affect IAM users and roles in member accounts, including the member account's root user, but not the management account, not service-linked roles and not principals from outside the organization who reach your resources through a resource policy. That last gap is what RCPs help close.\n\nSCPs also do not log or alert. A denied call appears in CloudTrail like any other AccessDenied, with the message naming the SCP as the cause. Pair preventive SCPs with detective controls such as AWS Config rules and Security Hub to catch things SCPs cannot express, such as an unencrypted volume that was created before the rule existed.",
        bullets: ["Never grant permissions", "Do not affect the management account", "Do not affect service-linked roles", "Do not limit external principals (use RCPs)", "Do not detect existing misconfigurations"],
      },
      {
        heading: "Control Tower and the account plan",
        body: "Control Tower sets up a landing zone in your chosen home Region: it creates the Security OU with Log Archive and Audit accounts, configures organization-wide CloudTrail and AWS Config, sets up Identity Center, and lets you enable controls. Preventive controls are implemented as SCPs or RCPs, detective controls as Config rules, and proactive controls as CloudFormation hooks that check resources before creation. Account Factory provisions new accounts into an OU with the baseline applied.\n\nControl Tower itself has no separate charge, but the services it turns on, especially AWS Config and log storage, do cost money. For learning, a design-only exercise works well: draw the OU tree, list the controls per OU and write the SCPs, then apply only the SCPs in a small test organization. A typical plan: sandbox accounts per person with a monthly budget, a shared dev account, a prod account with stricter controls, plus the Security accounts.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Account lifecycle in a landing zone",
        steps: [
          { label: "Request", detail: "Team asks for an account" },
          { label: "Provision", detail: "Account Factory into the right OU" },
          { label: "Baseline", detail: "Logging, controls, budgets, access" },
          { label: "Operate", detail: "Workloads run under guardrails" },
          { label: "Close", detail: "Remove access, close account" },
        ],
      },
    ],
    examples: [
      {
        title: "A Region-restricting SCP for sandboxes",
        explanation: "You want sandbox accounts to use only two EU Regions. Step 1: start from the AWS example SCP that denies all actions outside approved Regions. Step 2: trim the NotAction list to the global services you need and set your Regions. Step 3: create the policy and attach it to a Test OU containing one sandbox. Step 4: try to create an SQS queue in us-west-2; expect AccessDenied naming an explicit deny in a service control policy. Step 5: confirm IAM, Billing and the console still work, then attach to the Sandbox OU. Rollback: detach the policy.",
        code: {
          lang: "json",
          code: "{\n  \"Version\": \"2012-10-17\",\n  \"Statement\": [{\n    \"Sid\": \"DenyOutsideApprovedRegions\",\n    \"Effect\": \"Deny\",\n    \"NotAction\": [\"iam:*\", \"organizations:*\", \"route53:*\", \"cloudfront:*\",\n      \"sts:*\", \"support:*\", \"budgets:*\", \"ce:*\", \"health:*\"],\n    \"Resource\": \"*\",\n    \"Condition\": { \"StringNotEquals\": {\n      \"aws:RequestedRegion\": [\"eu-west-1\", \"eu-west-2\"] } }\n  }]\n}",
        },
      },
      {
        title: "Creating an OU and attaching a guardrail from the CLI",
        explanation: "Working from the management account with an admin permission set. Step 1: find the root ID. Step 2: create a Sandbox OU. Step 3: create the SCP from the file above. Step 4: attach it to the OU and move the sandbox account in. Evidence: list-policies-for-target shows both FullAWSAccess and the new SCP. Cleanup for a lab organization: detach and delete the policy, move the account back to the root and delete the OU.",
        code: {
          lang: "bash",
          code: "ROOT=$(aws organizations list-roots --query \"Roots[0].Id\" --output text)\nOU=$(aws organizations create-organizational-unit --parent-id \"$ROOT\" \\\n  --name Sandbox --query OrganizationalUnit.Id --output text)\nPOL=$(aws organizations create-policy --name sandbox-regions \\\n  --type SERVICE_CONTROL_POLICY --description \"EU Regions only\" \\\n  --content file://scp-regions.json --query Policy.PolicySummary.Id --output text)\naws organizations attach-policy --policy-id \"$POL\" --target-id \"$OU\"\naws organizations move-account --account-id 444455556666 \\\n  --source-parent-id \"$ROOT\" --destination-parent-id \"$OU\"\naws organizations list-policies-for-target --target-id \"$OU\" \\\n  --filter SERVICE_CONTROL_POLICY",
        },
      },
    ],
    cheatSheet: [
      "Accounts are the strongest isolation boundary: separate sandbox, dev and prod",
      "SCPs cap permissions for member accounts; they never grant any",
      "SCPs skip the management account and service-linked roles",
      "Region guardrail: Deny with NotAction for global services and aws:RequestedRegion",
      "Test SCPs on a test OU before attaching to the root or busy OUs",
      "Control Tower: landing zone, Log Archive and Audit accounts, controls, Account Factory",
      "Control types: preventive (SCP/RCP), detective (Config rule), proactive (CloudFormation hook)",
    ],
    quiz: [
      {
        q: "What happens if an SCP allows s3:* but a user has no IAM policies?",
        options: ["The user has full S3 access", "The user has read-only S3 access", "The user has no access", "The user has access only in the management account"],
        answer: 2,
        why: "SCPs never grant permissions; an IAM allow is still required.",
      },
      {
        q: "Which principal is not affected by SCPs?",
        options: ["A role in the management account", "The root user of a member account", "An Identity Center role in a member account", "A Lambda execution role in a member account"],
        answer: 0,
        why: "SCPs do not apply to users or roles in the management account.",
      },
      {
        q: "Why does a Region-restricting SCP use NotAction for services such as IAM and CloudFront?",
        options: ["Those services are free", "Those services cannot be denied by SCPs", "Those services only exist in the EU", "They are global and their requests use us-east-1 or no Region, so a plain deny would break them"],
        answer: 3,
        why: "Global services would be blocked by an aws:RequestedRegion condition unless they are exempted.",
      },
      {
        q: "In Control Tower, a detective control is implemented as what?",
        options: ["A service control policy", "An AWS Config rule", "A CloudFormation hook", "A permission set"],
        answer: 1,
        why: "Detective controls use AWS Config rules to report non-compliant resources.",
      },
      {
        q: "Where should application workloads run in a landing zone?",
        options: ["In the management account, to keep things simple", "In the Log Archive account", "In member accounts under a workloads OU", "In the Audit account"],
        answer: 2,
        why: "Member accounts are governed by SCPs and keep workloads away from the powerful management and security accounts.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Draw the OU tree and account list for the sample service: two developers, one shared dev environment and one production environment.",
        hint: "Include the Security OU accounts that Control Tower would create.",
        solution: "Root (management account: billing and org admin only)\n  Security OU: Log Archive, Audit\n  Sandbox OU: sandbox-alice, sandbox-bob\n  Workloads OU\n    NonProd OU: filesvc-dev\n    Prod OU: filesvc-prod",
      },
      {
        level: "medium",
        task: "Write an SCP for the Prod OU that denies stopping or deleting CloudTrail trails and disabling GuardDuty detectors, except for a role named platform-breakglass.",
        hint: "Use a Deny with a condition ArnNotLike on aws:PrincipalARN.",
        solution: "{\n  \"Version\": \"2012-10-17\",\n  \"Statement\": [{\n    \"Effect\": \"Deny\",\n    \"Action\": [\"cloudtrail:StopLogging\", \"cloudtrail:DeleteTrail\",\n      \"guardduty:DeleteDetector\", \"guardduty:UpdateDetector\"],\n    \"Resource\": \"*\",\n    \"Condition\": { \"ArnNotLike\": {\n      \"aws:PrincipalARN\": \"arn:aws:iam::*:role/platform-breakglass\" } }\n  }]\n}",
      },
      {
        level: "hard",
        task: "In a lab organization, apply the Region SCP to a Test OU with one sandbox account, prove it blocks us-west-2 but allows eu-west-1 and IAM, then roll it back.",
        hint: "Run commands with a profile for the sandbox account, and read the AccessDenied message text.",
        solution: "Management profile: create Test OU, attach scp-regions.json, move sandbox in.\nSandbox profile:\n  aws sqs create-queue --queue-name t --region us-west-2   # AccessDenied ... service control policy\n  aws sqs create-queue --queue-name t --region eu-west-1   # works\n  aws iam list-roles --max-items 1                          # works (exempted)\n  aws sqs delete-queue --queue-url <url> --region eu-west-1\nRollback (management profile): detach-policy, move-account back to root,\ndelete-policy, delete-organizational-unit.",
      },
    ],
    faq: [
      {
        q: "Does AWS Control Tower cost money?",
        a: "There is no charge for Control Tower itself, but it enables services such as AWS Config, CloudTrail and S3 log storage that are billed. For practice, design the landing zone on paper and only apply SCPs in a small test organization.",
      },
      {
        q: "Can I move an existing account into an organization?",
        a: "Yes. The management account sends an invitation and the account accepts it. Control Tower can then enroll the account into a governed OU.",
      },
      {
        q: "How many accounts should a small team start with?",
        a: "A common minimum is a management account, a sandbox per person or a shared sandbox, one dev account and one prod account, plus Log Archive and Audit if you use Control Tower.",
      },
      {
        q: "Can an SCP lock me out completely?",
        a: "It can block member accounts, but not the management account, which can always detach the policy. That is one reason to keep management account access tightly controlled and never deploy workloads there.",
      },
    ],
  },
};

export default extra;
