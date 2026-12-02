import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-infrastructure-releases/aws-cloudformation-cdk": {
    summary:
      "Infrastructure as code means you describe your buckets, queues, functions and roles in files, and a tool creates and updates them for you. AWS CloudFormation deploys templates as stacks, and the AWS CDK lets you write the same thing in a programming language that it turns into a CloudFormation template. Pick one primary tool, always preview a change before applying it, and let failed updates roll back on their own.",
    analogy: "A template is a recipe and a stack is the meal: change the recipe, preview what will be different, then cook again instead of adding ingredients by hand.",
    visuals: [
      {
        type: "flow",
        title: "A safe CDK change from laptop to stack",
        steps: [
          { label: "Edit code", detail: "Add a DLQ to the file-processing queue" },
          { label: "cdk synth", detail: "Produces a CloudFormation template" },
          { label: "cdk diff", detail: "Shows resources added, changed or replaced" },
          { label: "cdk deploy", detail: "CloudFormation creates a change set and runs it" },
          { label: "Check stack events", detail: "UPDATE_COMPLETE or automatic rollback" },
        ],
      },
      {
        type: "compare",
        title: "CloudFormation, CDK and Terraform",
        columns: [
          { title: "CloudFormation", points: ["YAML or JSON templates", "State kept by AWS as a stack", "Change sets preview updates", "Automatic rollback on failure"] },
          { title: "AWS CDK", points: ["TypeScript, Python, Java, C# or Go", "Synthesises CloudFormation", "cdk diff previews updates", "Needs a one-time cdk bootstrap"] },
          { title: "Terraform", points: ["HCL files, many providers", "State file you store and lock", "terraform plan previews updates", "No automatic rollback; re-apply a fix"] },
        ],
      },
    ],
    keyPoints: [
      "Choose one primary IaC tool per workload; mixing tools on the same resources causes drift and fights.",
      "Preview every change: a change set, cdk diff or terraform plan, and look hard at any Replacement.",
      "Pass environment differences as parameters or context, never as copies of the template.",
      "CloudFormation rolls a failed update back to the last working state by default.",
      "Manual console edits create drift; detect it and fold the change back into code.",
    ],
    terms: [
      { term: "Stack", meaning: "A set of AWS resources CloudFormation creates, updates and deletes as one unit." },
      { term: "Change set", meaning: "A preview of exactly what a stack update will add, modify or replace." },
      { term: "Construct", meaning: "A CDK building block that produces one or more resources." },
      { term: "Bootstrap", meaning: "A one-time CDK setup that creates an asset bucket and deploy roles in an account and Region." },
      { term: "Drift", meaning: "A difference between the deployed resource and what the template says." },
      { term: "State file", meaning: "Terraform's record of which real resources match which code blocks." },
    ],
    example: {
      lang: "bash",
      code: "npx cdk bootstrap aws://111122223333/eu-west-1   # once per account and Region\nnpx cdk synth                 # write the template to cdk.out/\nnpx cdk diff FileServiceDev   # preview against the deployed stack\nnpx cdk deploy FileServiceDev -c env=dev\nnpx cdk destroy FileServiceDev  # lab cleanup",
      caption: "The everyday CDK loop for the lab stack, ending with cleanup.",
    },
    pitfalls: [
      "Renaming a resource's logical ID, which makes CloudFormation replace it and can delete data.",
      "Fixing something by hand in the console and then having the next deploy undo it.",
      "Deleting a stack that owns a bucket or table with real data and no retention policy set.",
    ],
    check: [
      { q: "What should you look for first in a change set or cdk diff?", a: "Any resource marked for replacement, because replacement creates a new resource and deletes the old one." },
      { q: "What happens if a CloudFormation stack update fails halfway?", a: "By default CloudFormation rolls the stack back to its last stable state." },
      { q: "Where does Terraform keep track of deployed resources, and why does it need locking?", a: "In a state file, usually in S3; locking stops two runs changing the same state at once." },
    ],
  },

  "aws-infrastructure-releases/aws-oidc-ci-release": {
    summary:
      "GitHub Actions can deploy to AWS without any stored access keys. Each workflow run asks GitHub for a signed OpenID Connect token, and AWS STS swaps it for short-lived credentials of an IAM role whose trust policy names the exact repository, branch or environment allowed. Add validation before deploy, a required approval for the environment and smoke tests after it, and CI becomes a safe, repeatable release path.",
    visuals: [
      {
        type: "sequence",
        title: "How a workflow gets AWS credentials with OIDC",
        actors: ["GitHub Actions job", "GitHub OIDC provider", "AWS STS", "Lab account"],
        messages: [
          { from: 0, to: 1, label: "Request ID token (needs id-token: write)" },
          { from: 1, to: 0, label: "Signed JWT with repo, ref and environment claims" },
          { from: 0, to: 2, label: "AssumeRoleWithWebIdentity with the token" },
          { from: 2, to: 0, label: "Trust policy checks aud and sub, returns temporary credentials" },
          { from: 0, to: 3, label: "cdk deploy, then smoke tests" },
        ],
      },
    ],
    keyPoints: [
      "No long-lived AWS access keys are stored in GitHub secrets.",
      "The role trust policy must check both aud (sts.amazonaws.com) and sub (repository plus branch or environment).",
      "A job that uses a GitHub environment gets a sub claim naming the environment, not the branch.",
      "Environment protection rules add required reviewers before the deploy job can start.",
      "Smoke tests after deploy give quick evidence that the release actually works.",
    ],
    terms: [
      { term: "OIDC", meaning: "OpenID Connect, a standard for signed identity tokens." },
      { term: "Identity provider", meaning: "An IAM entry that tells AWS to trust tokens from token.actions.githubusercontent.com." },
      { term: "sub claim", meaning: "The token field naming who is asking, such as repo:example-org/file-service:ref:refs/heads/main." },
      { term: "aud claim", meaning: "The intended audience of the token; sts.amazonaws.com for AWS." },
      { term: "Environment", meaning: "A GitHub deployment target that can require reviewers and limit branches." },
      { term: "Smoke test", meaning: "A short check after deploy that the main path works." },
    ],
    example: {
      lang: "yaml",
      code: "permissions:\n  id-token: write\n  contents: read\njobs:\n  deploy:\n    runs-on: ubuntu-latest\n    environment: lab\n    steps:\n      - uses: actions/checkout@v4\n      - uses: aws-actions/configure-aws-credentials@v6\n        with:\n          role-to-assume: arn:aws:iam::111122223333:role/gha-deploy-lab\n          aws-region: eu-west-1\n      - run: aws sts get-caller-identity",
      caption: "The minimum for OIDC: id-token write permission and the role to assume.",
    },
    pitfalls: [
      "A trust policy with sub set to repo:example-org/* lets any repository in the organisation deploy.",
      "Forgetting id-token: write, which gives a could not fetch token error.",
      "Matching sub on ref:refs/heads/main while the job uses an environment, so every assume fails.",
    ],
    check: [
      { q: "Which two token claims should the trust policy always check?", a: "aud must equal sts.amazonaws.com and sub must match the allowed repository and branch or environment." },
      { q: "Why is OIDC safer than storing an access key in GitHub secrets?", a: "Credentials are created per run, expire in about an hour and can only be obtained by the trusted repository context." },
      { q: "How do you require a human approval before production deploys?", a: "Put the deploy job in a GitHub environment with required reviewers, and trust only that environment's sub claim." },
    ],
  },

  "aws-infrastructure-releases/aws-progressive-delivery": {
    summary:
      "Progressive delivery sends a new version a small share of real traffic first, watches health metrics, and only then shifts the rest. On AWS, Lambda aliases can split traffic between two versions by weight, and ECS services can roll out with a deployment circuit breaker, CloudWatch alarms, or built-in blue/green and canary strategies. A release is only safe when the rollback is automatic, tested and does not depend on undoing a database change.",
    visuals: [
      {
        type: "flow",
        title: "A Lambda canary with an alarm gate",
        steps: [
          { label: "Publish version 8", detail: "Alias live still points at version 7" },
          { label: "Shift 10 percent", detail: "Alias routing sends 0.1 weight to version 8" },
          { label: "Bake 10 minutes", detail: "Watch errors and p99 duration alarms" },
          { label: "Alarm quiet?", detail: "Yes: shift to 100 percent. No: weight back to 0" },
          { label: "Record evidence", detail: "Alias config, alarm history, smoke test" },
        ],
      },
    ],
    keyPoints: [
      "A Lambda alias is a stable name; moving it or weighting it is the release, not redeploying code.",
      "The ECS deployment circuit breaker rolls back when new tasks keep failing to start or pass health checks.",
      "CloudWatch alarms turn health into an automatic go or no-go signal.",
      "Schema changes must work with both the old and new version at the same time (expand, then contract).",
      "Practise the rollback before you need it and record how long it took.",
    ],
    terms: [
      { term: "Canary", meaning: "A release that sends a small share of traffic to the new version first." },
      { term: "Alias", meaning: "A named pointer to a Lambda version, optionally split across two versions by weight." },
      { term: "Circuit breaker", meaning: "An ECS setting that stops a failing deployment and can roll back to the last good one." },
      { term: "Bake time", meaning: "How long you watch the new version before shifting more traffic." },
      { term: "Expand and contract", meaning: "Add new schema first, migrate, then remove the old shape in a later release." },
    ],
    example: {
      lang: "bash",
      code: "NEW=$(aws lambda publish-version --function-name file-worker \\\n  --query Version --output text)\n\n# 90 percent stays on version 7, 10 percent goes to the new version\naws lambda update-alias --function-name file-worker --name live \\\n  --function-version 7 \\\n  --routing-config \"AdditionalVersionWeights={$NEW=0.1}\"\n\n# promote: point at the new version and clear the split\naws lambda update-alias --function-name file-worker --name live \\\n  --function-version $NEW --routing-config 'AdditionalVersionWeights={}'",
      caption: "A manual Lambda canary; CodeDeploy or SAM can automate the same steps.",
    },
    pitfalls: [
      "Canarying too little traffic for too short a time, so the alarm never sees enough requests.",
      "Dropping a database column in the same release that stops using it, so rollback breaks.",
      "Alarms that watch the whole function instead of the new version, hiding a bad canary.",
    ],
    check: [
      { q: "What does AdditionalVersionWeights on a Lambda alias do?", a: "Sends the given share of invocations to a second version while the rest go to the alias's main version." },
      { q: "When does the ECS deployment circuit breaker trigger?", a: "When tasks in the new deployment repeatedly fail to reach a running, healthy state; with rollback on, ECS returns to the last completed deployment." },
      { q: "Why must a schema change be backward compatible during a canary?", a: "Old and new versions run at once and both must read and write the same data; rollback also needs the old version to keep working." },
    ],
  },
};

export default explainers;
