import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-infrastructure-releases/aws-cloudformation-cdk": {
    plain: [
      "So far you may have built the file service by clicking in the console. That works once, but nobody can repeat it exactly, review it or undo it. Infrastructure as code, IaC for short, fixes this. You write down every bucket, queue, function and role in files, keep them in Git, and a tool makes AWS match the files.",
      "AWS CloudFormation is the built-in IaC service. You give it a template in YAML or JSON, and it creates all the resources as one group called a stack. When you change the template, CloudFormation works out the difference and updates only what changed. If something fails during an update, it puts the stack back the way it was.",
      "The AWS CDK, short for Cloud Development Kit, lets you write the same infrastructure in TypeScript, Python, Java, C# or Go. You get loops, functions and helpful defaults. The CDK then writes a CloudFormation template for you, a step called synthesis, and CloudFormation still does the real deploying. Terraform is a popular third-party tool that talks to AWS APIs directly and tracks resources in its own state file.",
      "In this path we use the CDK as the primary tool, but the habits are the same in all three: keep one tool in charge of each resource, preview every change before applying it, pass differences between dev and prod as parameters, and keep a teardown command for lab stacks.",
      "Cost note: CloudFormation and the CDK have no charge for AWS resources they manage; you pay for the resources. The lab stack in this module (S3, SQS, Lambda, DynamoDB on demand) costs very little at lab volume. Always run cdk destroy afterwards and check that buckets with data were emptied or deliberately kept.",
    ],
    deepDive: [
      {
        heading: "Templates, parameters and environments",
        body: "A CloudFormation template has Parameters (values supplied at deploy time), Resources (the only required section), Outputs (values you print or export) and optionally Conditions and Mappings. Each resource has a logical ID, the name in the template, and a physical ID, the real name in AWS. To deploy the same stack to dev and prod, pass a parameter like EnvName and use it for names, sizes and alarm thresholds. In the CDK, the usual pattern is one stack class instantiated twice with different props, or values read from context with -c env=dev. Do not copy the template per environment: copies drift apart and a fix reaches one but not the other. Keep secrets out of parameters; reference Secrets Manager or SSM Parameter Store instead.",
        bullets: ["Resources is the only required section", "Logical ID: name in the template; physical ID: name in AWS", "One stack definition, several parameter sets", "Reference secrets, never paste them in"],
      },
      {
        heading: "Previewing changes: change sets, cdk diff and terraform plan",
        body: "Before an update, CloudFormation can build a change set: a list of each resource action, Add, Modify or Remove, and for modifications whether the resource will be replaced. Replacement matters because some properties cannot change in place, for example a DynamoDB table's key schema or a resource's explicit name. CloudFormation then creates a new resource and deletes the old one, which for a table means data loss unless you planned for it. cdk diff shows the same kind of preview, plus IAM and security group changes in a separate table, and cdk deploy asks for approval when security-sensitive changes appear (controlled by --require-approval). terraform plan is the Terraform equivalent. Make the preview part of code review: paste it into the pull request.",
        visual: {
          type: "tree",
          title: "Reading a change set",
          root: "Change set for FileServiceDev",
          children: [
            { label: "Add", children: ["New DLQ queue", "New alarm"] },
            { label: "Modify, no replacement", children: ["Lambda memory 256 to 512", "Queue redrive policy"] },
            { label: "Modify, replacement True", children: ["Table key schema change", "Stop and plan a migration"] },
            { label: "Remove", children: ["Old test topic", "Check nothing still uses it"] },
          ],
        },
      },
      {
        heading: "Rollback, failure states and protecting data",
        body: "If a stack update fails, CloudFormation rolls back to the previous template and the stack ends in UPDATE_ROLLBACK_COMPLETE. You can also add rollback triggers: CloudWatch alarms that CloudFormation watches during the update and for a monitoring period afterwards; if an alarm fires, it rolls back. For debugging you can deploy with --disable-rollback, which keeps the successful parts so you can inspect the failure, then fix forward or call rollback-stack. A rare state, UPDATE_ROLLBACK_FAILED, needs continue-update-rollback, sometimes skipping a resource. Protect data with DeletionPolicy and UpdateReplacePolicy set to Retain or Snapshot on buckets, tables and databases, and turn on termination protection for long-lived stacks. In the CDK, use removalPolicy: RemovalPolicy.RETAIN for real data and DESTROY only for lab resources.",
        bullets: ["Default: automatic rollback on failure", "Rollback triggers: alarms watched during update", "DeletionPolicy Retain or Snapshot for stateful resources", "Termination protection blocks accidental stack deletes"],
      },
      {
        heading: "Stacks versus Terraform state, and drift",
        body: "CloudFormation stores state for you: the stack is the record of what it manages, and you cannot lose it. Terraform keeps state in a file you must store safely, usually an S3 bucket with versioning and encryption, with locking so two runs cannot write at once (recent Terraform versions support native S3 locking with use_lockfile; older setups use a DynamoDB table). Losing or corrupting state means Terraform no longer knows what it owns. Both tools suffer from drift when someone edits a resource by hand. CloudFormation drift detection compares live resources with the template; terraform plan shows drift as unexpected changes. The cure is the same: make the change in code, or import the hand-made resource so the tool owns it.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What sits under a CDK deploy",
        layers: [
          { label: "Your CDK app", detail: "TypeScript or Python constructs and props" },
          { label: "Synthesised template", detail: "cdk.out/FileServiceDev.template.json" },
          { label: "Bootstrap resources", detail: "Asset bucket, ECR repo and deploy roles" },
          { label: "CloudFormation stack", detail: "Change set, events, rollback" },
          { label: "AWS resources", detail: "S3, SQS, Lambda, DynamoDB, IAM" },
        ],
      },
    ],
    examples: [
      {
        title: "Define the file-processing stack in CDK (TypeScript)",
        explanation: "Prerequisites: Node.js, the CDK CLI via npx, an SSO profile for the sandbox and a one-time cdk bootstrap. Step 1: create the stack below. Step 2: run cdk diff and confirm four main resources plus IAM. Step 3: cdk deploy. Evidence: the stack shows CREATE_COMPLETE and an upload to the bucket creates a message on the queue. Cleanup: cdk destroy; the DESTROY removal policy and autoDeleteObjects make lab teardown clean, which you would not use for real data.",
        code: {
          lang: "typescript",
          code: "export class FileServiceStack extends Stack {\n  constructor(scope: Construct, id: string, props: StackProps & { env: string }) {\n    super(scope, id, props);\n    const dlq = new sqs.Queue(this, \"Dlq\");\n    const queue = new sqs.Queue(this, \"Jobs\", {\n      visibilityTimeout: Duration.seconds(60),\n      deadLetterQueue: { queue: dlq, maxReceiveCount: 3 },\n    });\n    const bucket = new s3.Bucket(this, \"Uploads\", {\n      removalPolicy: RemovalPolicy.DESTROY, autoDeleteObjects: true,\n    });\n    bucket.addEventNotification(s3.EventType.OBJECT_CREATED, new s3n.SqsDestination(queue));\n  }\n}",
        },
      },
      {
        title: "Preview and apply a CloudFormation update with a change set",
        explanation: "You change Lambda memory in template.yaml. Step 1: create a change set instead of updating directly. Step 2: describe it and check the Replacement column. Step 3: execute only if nothing important is replaced. Step 4: watch stack events. Evidence: status UPDATE_COMPLETE, or UPDATE_ROLLBACK_COMPLETE if it failed, with the reason in the events. Rollback is automatic; to abandon the change before running it, delete the change set.",
        code: {
          lang: "bash",
          code: "aws cloudformation create-change-set \\\n  --stack-name file-service-dev --change-set-name mem-512 \\\n  --template-body file://template.yaml \\\n  --parameters ParameterKey=EnvName,ParameterValue=dev \\\n  --capabilities CAPABILITY_IAM\naws cloudformation describe-change-set \\\n  --stack-name file-service-dev --change-set-name mem-512 \\\n  --query 'Changes[].ResourceChange.[Action,LogicalResourceId,Replacement]'\naws cloudformation execute-change-set \\\n  --stack-name file-service-dev --change-set-name mem-512\naws cloudformation describe-stack-events --stack-name file-service-dev --max-items 10",
        },
      },
    ],
    cheatSheet: [
      "cdk bootstrap once per account and Region, then cdk synth, cdk diff, cdk deploy, cdk destroy.",
      "Change set columns to read: Action, LogicalResourceId and Replacement.",
      "Replacement True on a stateful resource means plan a migration first.",
      "Set DeletionPolicy and UpdateReplacePolicy to Retain or Snapshot for data stores.",
      "Failed updates roll back by default; --disable-rollback keeps resources for debugging.",
      "Detect hand edits with CloudFormation drift detection or terraform plan.",
      "Terraform state: S3 bucket with versioning, encryption and locking.",
    ],
    quiz: [
      {
        q: "A change set shows Replacement: True for your DynamoDB table. What does that mean?",
        options: ["The table will get more capacity", "CloudFormation will create a new table and delete the old one", "Only the tags will change", "The table will be backed up automatically"],
        answer: 1,
        why: "Replacement creates a new physical resource and removes the old one, losing data unless retained.",
      },
      {
        q: "What does the CDK do with your TypeScript code before anything is deployed?",
        options: ["Calls AWS APIs directly, resource by resource", "Uploads it to Lambda", "Synthesises it into a CloudFormation template", "Converts it to Terraform HCL"],
        answer: 2,
        why: "CDK synthesis produces CloudFormation templates that CloudFormation then deploys.",
      },
      {
        q: "Where does Terraform track which real resources it manages?",
        options: ["In a state file, often stored in S3", "In CloudFormation stacks", "In AWS Config", "In the Git commit history"],
        answer: 0,
        why: "Terraform state maps code blocks to real resource IDs and must be stored and locked safely.",
      },
      {
        q: "Someone raised a queue's visibility timeout in the console. What happens on the next deploy?",
        options: ["The console change is copied into the template", "The deploy fails with a conflict", "Nothing, CloudFormation ignores console changes forever", "The deploy may reset it to the template value, because the code is the source of truth"],
        answer: 3,
        why: "IaC tools converge resources toward the code, so the manual change is drift and may be overwritten.",
      },
      {
        q: "How can CloudFormation roll back an update when the app breaks even though all resources were created fine?",
        options: ["It cannot", "With rollback triggers that watch CloudWatch alarms during and after the update", "By enabling termination protection", "By using a larger instance type"],
        answer: 1,
        why: "Rollback triggers roll the stack back if a named alarm goes into ALARM during the monitoring period.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a new CDK app, synthesise it and find the template file without deploying anything.",
        hint: "cdk init creates the project; cdk synth writes to cdk.out.",
        solution: "mkdir file-service && cd file-service\nnpx cdk init app --language typescript\nnpx cdk synth\nls cdk.out/   # FileServiceStack.template.json\n# No AWS resources were created; nothing to clean up except the folder.",
      },
      {
        level: "medium",
        task: "Add an EnvName parameter to a CloudFormation template, deploy dev and test stacks from the same file, and prove they are separate.",
        hint: "aws cloudformation deploy accepts --parameter-overrides; use the parameter in resource names or tags.",
        solution: "# template.yaml: Parameters: EnvName: {Type: String, AllowedValues: [dev, test]}\n# Queue: Properties: QueueName: !Sub file-jobs-${EnvName}\nfor e in dev test; do\n  aws cloudformation deploy --stack-name file-service-$e \\\n    --template-file template.yaml --parameter-overrides EnvName=$e\ndone\naws sqs list-queues --queue-name-prefix file-jobs-\n# Evidence: two queues. Cleanup: delete-stack for both stacks.",
      },
      {
        level: "hard",
        task: "Make a stack update fail on purpose and observe the rollback, then add a rollback trigger on an alarm.",
        hint: "Give a resource an invalid property value, such as a Lambda memory of 1 MB. For triggers use --rollback-configuration with the alarm ARN.",
        solution: "1. Set MemorySize: 1 in template.yaml and run aws cloudformation deploy.\n2. describe-stack-events shows UPDATE_FAILED on the function, then\n   UPDATE_ROLLBACK_COMPLETE for the stack. The old function is unchanged.\n3. Restore MemorySize and deploy with a trigger:\n   aws cloudformation update-stack --stack-name file-service-dev \\\n     --template-body file://template.yaml --capabilities CAPABILITY_IAM \\\n     --rollback-configuration 'RollbackTriggers=[{Arn=arn:aws:cloudwatch:eu-west-1:111122223333:alarm:worker-errors,Type=AWS::CloudWatch::Alarm}],MonitoringTimeInMinutes=10'\n4. Evidence: set the alarm state to ALARM with set-alarm-state during the window\n   and watch the stack roll back.",
      },
    ],
    faq: [
      { q: "Should I learn CloudFormation, CDK or Terraform first?", a: "Learn one well. If you only use AWS, the CDK or CloudFormation gives you managed state and automatic rollback; if your team uses several clouds, Terraform is common. Reading CloudFormation templates helps either way, because the CDK produces them." },
      { q: "Is the CDK free?", a: "Yes. The CDK and CloudFormation have no charge for AWS resource types; you pay for the resources they create and the small bootstrap bucket." },
      { q: "Why does cdk deploy ask me to confirm?", a: "By default it asks when a change widens security, such as new IAM permissions or security group rules. Review those changes, or set --require-approval never only in CI after a reviewed diff." },
    ],
  },

  "aws-infrastructure-releases/aws-oidc-ci-release": {
    plain: [
      "To deploy from CI, the pipeline needs AWS credentials. The old way was to create an IAM user, make an access key and paste it into GitHub secrets. That key never expires, works from anywhere and is easy to leak in a log. If someone steals it, they can use it until a person notices and deletes it.",
      "OpenID Connect, OIDC for short, removes the stored key. When a workflow runs, GitHub can issue it a signed token that says which repository, branch and environment the run belongs to. AWS checks the signature and the details, and if they match a role's rules, it hands back temporary credentials that expire in about an hour.",
      "You set this up once in AWS. Add GitHub as an identity provider in IAM, then create a deploy role whose trust policy says, in effect, only the main branch of example-org/file-service may assume me. The role's permissions say what a deploy may do, such as run CloudFormation.",
      "A good release workflow has stages. Validate on every pull request: lint, unit tests and cdk synth or cdk diff, with read-only access or none. Deploy only from main, inside a GitHub environment that can require a person to approve. After deploying, run smoke tests that call the service and fail the job if something is wrong.",
      "Cost note: GitHub Actions minutes are free for public repositories and limited on private plans; check your plan. On the AWS side, IAM, STS and OIDC have no charge. You can practise the trust policy logic with the IAM policy simulator or by reading the token claims, before you ever run a deploy.",
    ],
    deepDive: [
      {
        heading: "Creating the provider and the role",
        body: "The provider URL is https://token.actions.githubusercontent.com and the audience (client ID) is sts.amazonaws.com. You create it once per account in the IAM console or with aws iam create-open-id-connect-provider. AWS now validates GitHub's tokens using its trusted certificate authorities, so you no longer need to manage a thumbprint by hand. The deploy role has a trust policy with Action sts:AssumeRoleWithWebIdentity, the provider as federated principal, and two conditions: aud must equal sts.amazonaws.com, and sub must match the allowed repository context. Use StringEquals for an exact sub where you can; StringLike with a wildcard is fine only when the wildcard cannot widen the repository part. The role's permission policy should allow only what the deploy needs: with the CDK, permission to assume the bootstrap deploy roles is usually enough.",
        bullets: ["Provider URL: https://token.actions.githubusercontent.com", "Audience: sts.amazonaws.com", "Condition on aud and sub, always both", "Separate roles for validate and deploy"],
      },
      {
        heading: "Getting the sub claim right",
        body: "The sub claim's format depends on what triggered the job. A push to a branch gives repo:example-org/file-service:ref:refs/heads/main. A tag gives ref:refs/tags/v1.2.0. A pull request gives repo:example-org/file-service:pull_request. A job that names an environment gets repo:example-org/file-service:environment:lab, and the branch no longer appears. This is the most common cause of Not authorized to perform sts:AssumeRoleWithWebIdentity errors: the trust policy expects one shape and the token has another. To see the real value, print the claims in a test job or check the CloudTrail event for the failed AssumeRoleWithWebIdentity call. Organisations can customise the sub template through GitHub's API, which changes the format again, so check before copying an example.",
        visual: {
          type: "tree",
          title: "Which sub claim does my job send?",
          root: "Job trigger and settings",
          children: [
            { label: "Push to branch, no environment", children: ["repo:example-org/file-service:ref:refs/heads/main"] },
            { label: "Job with environment: lab", children: ["repo:example-org/file-service:environment:lab"] },
            { label: "Pull request", children: ["repo:example-org/file-service:pull_request"] },
            { label: "Tag push", children: ["repo:example-org/file-service:ref:refs/tags/v1.2.0"] },
          ],
        },
      },
      {
        heading: "Approvals and branch limits with environments",
        body: "A GitHub environment, such as lab or prod, is configured in the repository settings. It can require named reviewers before a job that uses it starts, add a wait timer, and restrict which branches or tags may deploy to it. Combine this with the AWS side: trust only the environment sub claim for the deploy role. Then the only way to get deploy credentials is to run a job in that environment, which only main can do and only after approval. Pull request jobs should use a different, read-only role, or none, because code in a pull request is not yet reviewed. Never give pull requests from forks access to deploy roles.",
        bullets: ["Required reviewers pause the job until approved", "Deployment branch rules limit who can target the environment", "Trust only environment:prod for the prod role", "Pull requests: read-only role or no AWS access"],
      },
      {
        heading: "Validation before and smoke tests after",
        body: "Validation catches problems before anything changes: formatting, unit tests, cdk synth (does the app even build a template), cdk-nag or cfn-lint for policy checks, and a cdk diff attached to the run for reviewers. Smoke tests prove the deploy worked: upload a tiny synthetic file to the lab bucket, wait for the worker to write a DynamoDB item, and check the result. Keep smoke tests short, under a couple of minutes, and make them clean up after themselves. If a smoke test fails, the job fails, and the next step is a rollback (redeploy the previous commit or shift an alias back) rather than a hand fix in the console.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "A release pipeline for the lab account",
        steps: [
          { label: "Pull request", detail: "Lint, tests, cdk synth, no deploy credentials" },
          { label: "Merge to main", detail: "Triggers the deploy workflow" },
          { label: "Approval", detail: "Environment lab requires one reviewer" },
          { label: "Assume role via OIDC", detail: "Trust matches environment:lab" },
          { label: "cdk deploy", detail: "CloudFormation updates the stack" },
          { label: "Smoke test", detail: "Upload sample, read result, fail on error" },
        ],
      },
    ],
    examples: [
      {
        title: "A trust policy for the lab deploy role",
        explanation: "Goal: only jobs running in the lab environment of example-org/file-service can assume the role. Step 1: create the OIDC provider in account 111122223333. Step 2: create the role with this trust policy. Step 3: attach a permissions policy limited to the CDK bootstrap roles. Evidence: a job in environment lab succeeds with aws sts get-caller-identity showing assumed-role/gha-deploy-lab; a job in another repository fails with AccessDenied. Rollback: delete the role and the provider.",
        code: {
          lang: "json",
          code: "{\n  \"Version\": \"2012-10-17\",\n  \"Statement\": [{\n    \"Effect\": \"Allow\",\n    \"Principal\": { \"Federated\": \"arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com\" },\n    \"Action\": \"sts:AssumeRoleWithWebIdentity\",\n    \"Condition\": {\n      \"StringEquals\": {\n        \"token.actions.githubusercontent.com:aud\": \"sts.amazonaws.com\",\n        \"token.actions.githubusercontent.com:sub\": \"repo:example-org/file-service:environment:lab\"\n      }\n    }\n  }]\n}",
        },
      },
      {
        title: "Deploy job with a smoke test",
        explanation: "This job runs after tests pass on main. It waits for approval via the lab environment, assumes the role, deploys, then uploads a synthetic file and checks that the worker wrote a result. Evidence: the job log shows the caller identity, CloudFormation UPDATE_COMPLETE and the smoke test item. If the smoke test fails, the job goes red and you roll back by re-running the workflow on the previous good commit.",
        code: {
          lang: "yaml",
          code: "deploy:\n  needs: test\n  if: github.ref == 'refs/heads/main'\n  environment: lab\n  permissions: { id-token: write, contents: read }\n  runs-on: ubuntu-latest\n  steps:\n    - uses: actions/checkout@v4\n    - uses: aws-actions/configure-aws-credentials@v6\n      with: { role-to-assume: \"arn:aws:iam::111122223333:role/gha-deploy-lab\", aws-region: eu-west-1 }\n    - run: npm ci && npx cdk deploy FileServiceLab --require-approval never\n    - run: |\n        aws s3 cp tests/sample.txt s3://example-lab-uploads/smoke-$GITHUB_RUN_ID.txt\n        sleep 20\n        aws dynamodb get-item --table-name file-results --key '{\"file_id\":{\"S\":\"smoke-'$GITHUB_RUN_ID'.txt\"}}' | grep -q processed",
        },
      },
    ],
    cheatSheet: [
      "Workflow needs permissions: id-token: write to request an OIDC token.",
      "Provider: token.actions.githubusercontent.com; audience: sts.amazonaws.com.",
      "Trust policy: condition on both aud and sub, prefer StringEquals.",
      "Jobs with an environment send sub repo:ORG/REPO:environment:NAME.",
      "Use aws-actions/configure-aws-credentials with role-to-assume and aws-region.",
      "Pull requests get a read-only role or none; deploy roles only for main and environments.",
      "Debug AssumeRoleWithWebIdentity failures by checking the sub claim in CloudTrail.",
    ],
    quiz: [
      {
        q: "A deploy job fails with Could not load credentials and no token. What is most likely missing?",
        options: ["A GitHub secret named AWS_SECRET_ACCESS_KEY", "permissions: id-token: write in the workflow", "An S3 bucket for logs", "A NAT gateway"],
        answer: 1,
        why: "Without id-token: write, the job cannot request an OIDC token from GitHub.",
      },
      {
        q: "Your trust policy allows sub repo:example-org/file-service:ref:refs/heads/main, but the job uses environment: lab and gets AccessDenied. Why?",
        options: ["The environment changes the sub claim to repo:example-org/file-service:environment:lab", "Environments are not supported with OIDC", "The aud claim is wrong", "The role has no permissions policy"],
        answer: 0,
        why: "When a job references an environment, the sub claim names the environment instead of the branch.",
      },
      {
        q: "Which trust condition is too broad?",
        options: ["sub equals repo:example-org/file-service:environment:prod", "aud equals sts.amazonaws.com", "sub like repo:example-org/*", "sub equals repo:example-org/file-service:ref:refs/heads/main"],
        answer: 2,
        why: "It lets every repository in the organisation assume the deploy role.",
      },
      {
        q: "How long do credentials from AssumeRoleWithWebIdentity last by default with configure-aws-credentials?",
        options: ["Forever, until revoked", "One week", "Five minutes", "About one hour"],
        answer: 3,
        why: "The default session is one hour, and it can be set within the role's maximum session duration.",
      },
      {
        q: "What is the job of a smoke test after deploy?",
        options: ["Measure full load capacity", "Quickly prove the main path works in the deployed environment", "Replace unit tests", "Delete old stacks"],
        answer: 1,
        why: "Smoke tests are short checks that the release actually serves its core function.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the sub claim value for: a push to main without an environment, a job with environment prod, and a pull request, for repository example-org/file-service.",
        hint: "The format is repo:ORG/REPO followed by ref, environment or pull_request.",
        solution: "Push to main: repo:example-org/file-service:ref:refs/heads/main\nEnvironment prod: repo:example-org/file-service:environment:prod\nPull request: repo:example-org/file-service:pull_request",
      },
      {
        level: "medium",
        task: "Create the GitHub OIDC provider and a deploy role in a sandbox account from the CLI, then confirm the role trust with get-role.",
        hint: "create-open-id-connect-provider takes --url and --client-id-list; create-role takes --assume-role-policy-document.",
        solution: "aws iam create-open-id-connect-provider \\\n  --url https://token.actions.githubusercontent.com \\\n  --client-id-list sts.amazonaws.com\naws iam create-role --role-name gha-deploy-lab \\\n  --assume-role-policy-document file://trust.json\naws iam get-role --role-name gha-deploy-lab \\\n  --query Role.AssumeRolePolicyDocument\n# Cleanup: delete-role, then delete-open-id-connect-provider with its ARN.",
      },
      {
        level: "hard",
        task: "Design a two-workflow setup: PR checks with no AWS deploy rights, and a main-branch deploy to lab with approval, smoke test and an automatic redeploy of the previous commit on failure.",
        hint: "Use separate roles, environment protection, and a job that runs if: failure() after the smoke test.",
        solution: "pr.yml: on pull_request; lint, test, cdk synth; no id-token permission.\ndeploy.yml: on push to main.\n  job test: unit tests.\n  job deploy: needs test, environment lab (1 reviewer, branch main only),\n    id-token: write, assume gha-deploy-lab (trust sub environment:lab),\n    cdk deploy, smoke test.\n  job rollback: needs deploy, if: failure(), environment lab,\n    checkout github.event.before (previous commit), cdk deploy.\nEvidence: a forced smoke test failure triggers rollback and the stack\nreturns to the previous template.",
      },
    ],
    faq: [
      { q: "Do I still need AWS access keys in GitHub secrets?", a: "No. With OIDC, you store only the role ARN, which is not secret. Delete old access keys once the OIDC role works." },
      { q: "Can I use OIDC with GitHub Enterprise Server or other CI tools?", a: "Yes, the same pattern works with any CI that issues OIDC tokens, such as GitLab. The provider URL and claim names differ, so read that tool's docs." },
      { q: "Why does my role assume work in one workflow but not another?", a: "The sub claim differs between triggers and environments. Compare the claim each job sends with the trust policy conditions." },
    ],
  },

  "aws-infrastructure-releases/aws-progressive-delivery": {
    plain: [
      "Even with good tests, some bugs only appear with real traffic. If you switch everyone to a new version at once, everyone meets the bug at once. Progressive delivery limits the damage. You send a small part of traffic, say 10 percent, to the new version, watch it, and only then move the rest.",
      "This first small step is called a canary, after the birds miners once carried to warn of bad air. A linear release moves traffic in equal steps, such as 10 percent every minute. Blue/green runs the old and new versions side by side and switches between them, which makes going back quick.",
      "On AWS, a Lambda alias is a name like live that points at a numbered version of your function. An alias can split traffic between two versions by weight, so live can send 90 percent to version 7 and 10 percent to version 8. AWS CodeDeploy, often set up through AWS SAM, can move those weights for you on a schedule.",
      "For containers on ECS, the default rolling update replaces tasks gradually. The deployment circuit breaker stops and rolls back a release whose tasks keep failing. ECS can also watch CloudWatch alarms during a deployment, and it offers blue/green, linear and canary strategies behind a load balancer.",
      "The hardest part is often the database. During a canary, old and new code run at the same time against the same data. Every schema change must work for both. Cost note: aliases and alarms cost little, but blue/green on ECS runs two sets of tasks for a while, so you pay double compute during the bake time.",
    ],
    deepDive: [
      {
        heading: "Lambda: versions, aliases and CodeDeploy",
        body: "Publishing a Lambda version freezes the code and configuration under a number. An alias points at one version and can add a second with a weight between 0 and 1 using AdditionalVersionWeights. Clients and event sources should call the alias ARN, never $LATEST, so moving the alias is the release. Doing weight changes by hand works for learning. In practice, AWS SAM's AutoPublishAlias and DeploymentPreference create a CodeDeploy application that shifts traffic with configurations such as Canary10Percent5Minutes, Linear10PercentEvery1Minute or AllAtOnce, watches the alarms you list, and rolls the alias back if one fires. Optional pre-traffic and post-traffic hooks are Lambda functions that run checks before and after the shift. Note that weighted routing is per invocation, so one user can hit both versions.",
        bullets: ["Call the alias ARN, never $LATEST, in production", "Weights apply per invocation, not per user", "SAM DeploymentPreference automates canary and rollback", "Hooks run checks before and after the shift"],
      },
      {
        heading: "ECS: rolling updates, circuit breaker and alarms",
        body: "An ECS service with the default ECS deployment controller does rolling updates, bounded by minimumHealthyPercent and maximumPercent. Turn on deploymentCircuitBreaker with enable and rollback set to true: if new tasks repeatedly fail to start or fail health checks, ECS marks the deployment failed and returns to the last completed deployment. The circuit breaker only sees task health, not business errors. For that, add CloudWatch alarms to the deployment configuration: if a named alarm goes into ALARM during the deployment, ECS can roll back too. For traffic-shifting releases, ECS supports blue/green deployments with a load balancer, and canary and linear variants that move a set percentage first and wait for a bake time. Earlier setups used CodeDeploy for this; check which your service uses before changing it.",
        visual: {
          type: "compare",
          title: "ECS release safety nets",
          columns: [
            { title: "Circuit breaker", points: ["Watches task launch and health checks", "Catches crashes and bad images", "Rolls back to last completed deployment", "No traffic split"] },
            { title: "Deployment alarms", points: ["Watches CloudWatch alarms you name", "Catches error rate or latency regressions", "Rolls back when an alarm fires", "Works with rolling updates"] },
            { title: "Blue/green or canary", points: ["New tasks behind a separate target group", "Shifts a share of traffic, then the rest", "Bake time before old tasks stop", "Fast switch back, double compute for a while"] },
          ],
        },
      },
      {
        heading: "Choosing gates that actually catch problems",
        body: "A gate is only as good as its alarm. Watch signals that the new version can break: error count or rate, p99 latency, throttles, and a business signal such as files processed per minute. For Lambda, alarm on the version-specific metric (the ExecutedVersion dimension or the alias with its version) so a bad canary is not hidden by the healthy majority. Size the bake time so the canary sees enough requests: 10 percent of 20 requests per minute is 2 requests per minute, so a 5-minute bake sees only about 10. Low-traffic services can add synthetic traffic with a CloudWatch Synthetics canary or a scheduled smoke test. Write the gate down: rollback if errors exceed 1 percent over 5 minutes, or if p99 rises by more than 30 percent.",
        bullets: ["Alarm on the new version's metrics, not the total", "Enough traffic in the bake window to be meaningful", "Include one business metric", "Write the rollback rule before the release"],
      },
      {
        heading: "Backward-compatible schema changes",
        body: "Rolling back code is easy; rolling back data is not. Use expand and contract. Release 1 expands: add the new column or attribute, make it optional, and write both the old and new fields. Backfill existing rows in the background. Release 2 switches reads to the new field, while still writing both. Release 3, once no running version reads the old field, contracts: stop writing it and drop it. At every step, the previous release still works, so a rollback never meets data it cannot read. In DynamoDB the same idea applies to attributes and to item shapes in a single-table design. Never combine a destructive migration with the code change that depends on it in one release.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The release loop with a tested rollback",
        steps: [
          { label: "Deploy new version", detail: "No traffic yet, smoke test passes" },
          { label: "Shift a small share", detail: "Canary 10 percent" },
          { label: "Bake and watch alarms", detail: "Errors, latency, business metric" },
          { label: "Promote or roll back", detail: "Automatic on alarm, recorded" },
          { label: "Review", detail: "Note timings, tune gates for next time" },
        ],
      },
    ],
    examples: [
      {
        title: "SAM template: canary for the file worker with an alarm gate",
        explanation: "Prerequisites: AWS SAM CLI and the sandbox profile. Step 1: add AutoPublishAlias and DeploymentPreference as below. Step 2: sam deploy creates a version, an alias live and a CodeDeploy deployment group. Step 3: deploy a change and watch CodeDeploy shift 10 percent, wait 5 minutes, then shift the rest. Evidence: CodeDeploy deployment history and the alias weights. Test the rollback by deploying a version that throws errors: the alarm fires and CodeDeploy moves the alias back. Cleanup: sam delete.",
        code: {
          lang: "yaml",
          code: "FileWorker:\n  Type: AWS::Serverless::Function\n  Properties:\n    Handler: app.handler\n    Runtime: python3.12\n    AutoPublishAlias: live\n    DeploymentPreference: { Type: Canary10Percent5Minutes, Alarms: [!Ref WorkerErrorsAlarm] }\nWorkerErrorsAlarm:\n  Type: AWS::CloudWatch::Alarm\n  Properties: { Namespace: AWS/Lambda, MetricName: Errors, Statistic: Sum, Period: 60,\n    EvaluationPeriods: 1, Threshold: 1, ComparisonOperator: GreaterThanOrEqualToThreshold,\n    Dimensions: [{ Name: FunctionName, Value: !Ref FileWorker }, { Name: Resource, Value: !Sub \"${FileWorker}:live\" }] }",
        },
      },
      {
        title: "Turn on the ECS circuit breaker and practise a rollback",
        explanation: "Prerequisites: an ECS service on Fargate from the runtime module. Step 1: enable the circuit breaker with rollback. Step 2: register a task definition revision that points at a missing image tag and update the service to it. Step 3: watch tasks fail to start. Evidence: the service deployment shows status FAILED, ECS rolls back, and service events mention the circuit breaker. Record how many minutes the rollback took. Cleanup: scale the lab service to zero or delete it.",
        code: {
          lang: "bash",
          code: "aws ecs update-service --cluster lab --service file-api \\\n  --deployment-configuration \\\n  'deploymentCircuitBreaker={enable=true,rollback=true},maximumPercent=200,minimumHealthyPercent=100'\n\n# release a broken revision on purpose\naws ecs update-service --cluster lab --service file-api \\\n  --task-definition file-api:13\n\naws ecs describe-services --cluster lab --services file-api \\\n  --query 'services[0].deployments[].[status,rolloutState,taskDefinition]'",
        },
      },
    ],
    cheatSheet: [
      "Lambda canary: update-alias with AdditionalVersionWeights={NEW=0.1}.",
      "SAM DeploymentPreference types include Canary10Percent5Minutes and Linear10PercentEvery1Minute.",
      "ECS circuit breaker: deploymentCircuitBreaker enable=true, rollback=true.",
      "ECS deployment alarms roll back on named CloudWatch alarms during a deployment.",
      "Gate on the new version's metrics: errors, p99 latency and one business metric.",
      "Expand, migrate, then contract: never drop a field in the release that stops using it.",
      "Practise rollback on purpose and record how long it took.",
    ],
    quiz: [
      {
        q: "A canary takes 10 percent of 20 requests per minute for 5 minutes. What is the risk?",
        options: ["Too much traffic for the new version", "The alarm sees only about 10 requests, too few to judge", "Lambda cannot split traffic below 50 percent", "Weights only work for container images"],
        answer: 1,
        why: "Low volume makes the gate weak; lengthen the bake or add synthetic traffic.",
      },
      {
        q: "What does the ECS deployment circuit breaker watch?",
        options: ["Whether new tasks start and pass health checks", "S3 bucket policy changes", "CloudTrail events", "The number of Git commits"],
        answer: 0,
        why: "It detects deployments whose tasks repeatedly fail to reach a healthy running state.",
      },
      {
        q: "Which migration step is safe while old and new versions run together?",
        options: ["Rename a column in place", "Drop the old column in the same release", "Change a field from string to number", "Add a new optional column and write both fields"],
        answer: 3,
        why: "Adding an optional field and dual-writing keeps the old version working.",
      },
      {
        q: "Why should production event sources call a Lambda alias rather than $LATEST?",
        options: ["$LATEST is slower", "Aliases are free and $LATEST is not", "Moving or weighting the alias controls the release and allows rollback", "$LATEST cannot be monitored"],
        answer: 2,
        why: "An alias is a stable pointer; shifting it releases or rolls back without changing callers.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the rollback rule for the file worker canary: which metrics, thresholds and bake time you would use, and why.",
        hint: "Include an error metric, a latency metric and one business signal.",
        solution: "Bake: 10 minutes at 10 percent (worker gets about 30 invocations per minute).\nRollback if, for the new version:\n- Errors over 1 percent of invocations in any 5-minute window, or\n- p99 duration above 2x the current version, or\n- Files processed per minute falls below 80 percent of normal.\nWhy: catches crashes, slowdowns and silent failures.",
      },
      {
        level: "medium",
        task: "Run a manual Lambda canary in a sandbox: publish two versions, send 20 percent to the new one, invoke the alias 50 times and count which version answered.",
        hint: "The function can return its version from the context object; invoke with the alias as the qualifier.",
        solution: "# handler returns context.function_version\naws lambda update-alias --function-name demo --name live \\\n  --function-version 1 --routing-config 'AdditionalVersionWeights={\"2\"=0.2}'\nfor i in $(seq 50); do\n  aws lambda invoke --function-name demo:live out.json >/dev/null\n  cat out.json; echo\ndone | sort | uniq -c\n# Evidence: roughly 40 from version 1 and 10 from version 2.\n# Rollback: update-alias --routing-config 'AdditionalVersionWeights={}'",
      },
      {
        level: "hard",
        task: "Plan a three-release migration that renames the DynamoDB attribute size to bytes while canary releases continue, and describe the rollback at each step.",
        hint: "Expand, migrate, contract. At each step ask: can the previous release still read and write?",
        solution: "Release A (expand): write both size and bytes; read size. Rollback: old code ignores bytes.\nBackfill: script copies size into bytes for old items, idempotent.\nRelease B (switch reads): read bytes, fall back to size; still write both.\n  Rollback to A works: size is still written.\nRelease C (contract): stop writing size, after B has run everywhere for a week.\n  Rollback to B works: B reads bytes.\nLater: remove size from items with a one-off cleanup job.",
      },
    ],
    faq: [
      { q: "What is the difference between canary and blue/green?", a: "Blue/green runs two full environments and switches traffic between them, often all at once. A canary sends a small share of traffic to the new version first and grows it step by step. Many tools combine the two." },
      { q: "Do I need CodeDeploy for Lambda canaries?", a: "No. You can change alias weights yourself, which is good for learning. CodeDeploy, usually via SAM, automates the schedule, alarm checks and rollback." },
      { q: "Can I roll back a database migration?", a: "Sometimes, but it is risky and slow. Design changes so the previous code still works with the new schema; then you only ever roll back code." },
      { q: "How small should the canary be?", a: "Small enough that a bug affects few users, large enough that your alarms see meaningful traffic. 5 to 10 percent with a 10 to 30 minute bake is a common start." },
    ],
  },
};

export default extra;
