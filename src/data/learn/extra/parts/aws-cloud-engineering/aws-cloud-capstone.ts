import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-cloud-capstone/aws-capstone-architecture": {
    plain: [
      "The capstone pulls the whole path together into one working service. People upload files, a worker processes each file, and the results are saved so the app can show them. You have built most pieces in earlier modules. Now you design them as one system, deploy it the way a team would, run it, break it, fix it and finally delete it.",
      "Design comes first because changes on paper are free. Moving a function out of a VPC after launch means a migration. Moving it on a diagram means an eraser. The design also tells you what to test later. If you write that files must be processed within five minutes, you will have to measure that.",
      "You produce five things in this milestone: a runtime and network diagram, a role and permission matrix, a data lifecycle table, a cost estimate and a short statement of recovery goals. Each fits on one page. Together they let a reviewer understand the service without opening the code.",
      "Keep the lab small and cheap. Use tiny synthetic text and CSV files, such as invoices for Contoso and Fabrikam, never real customer data. Everything in the core design stays on serverless services that cost little when idle. Anything expensive, such as a container cluster or a NAT gateway, appears only as a written design unless you choose to pay for it.",
    ],
    deepDive: [
      {
        heading: "Drawing the runtime and network diagram",
        body: "Draw boxes for every component and arrows for every call, and label each arrow with the protocol and the identity used. The client calls an API Gateway HTTP API, which invokes an API Lambda. That Lambda returns a presigned PUT URL. The client uploads to the uploads bucket. S3 sends an object-created notification for the incoming/ prefix to the files-work SQS queue, which needs a queue policy allowing the S3 service to send messages from that bucket. A Lambda event source mapping polls the queue and invokes the worker, which reads the object and writes to the DynamoDB results table. After a set number of failed receives, SQS moves a message to files-dlq.\n\nNote what is not there. The Lambdas run outside any VPC, so there are no subnets, NAT gateway or endpoints to pay for. If a later version needs a private database, add a VPC with gateway endpoints for S3 and DynamoDB and draw that change explicitly.",
        bullets: ["Every arrow: protocol plus calling role", "Mark trust boundaries: internet, AWS public endpoints, your account", "Show the failure path to the DLQ, not just the happy path"],
      },
      {
        heading: "The role and permission matrix",
        body: "List every principal as a row: the API Lambda role, the worker role, the CI deploy role, the human operator role and the S3 service writing to SQS. For each, list actions and exact resource ARNs. The API role needs s3:PutObject on incoming/* (to sign upload URLs) and dynamodb:GetItem on the results table. The worker needs s3:GetObject on incoming/*, the SQS receive, delete and get-attributes actions on files-work, and dynamodb:PutItem on the results table. The deploy role needs CloudFormation plus the create and update actions for the stack's resources, ideally limited by a permissions boundary.\n\nThen add a column for how you will test each row: a call that should succeed and one that should be denied. A denied call in CloudTrail or an AccessDenied error is your evidence that least privilege holds.",
        visual: {
          type: "tree",
          title: "Principals and their permissions",
          root: "files-lab account",
          children: [
            { label: "API Lambda role", children: ["s3:PutObject on incoming/*", "dynamodb:GetItem on files-results"] },
            { label: "Worker role", children: ["s3:GetObject on incoming/*", "sqs:ReceiveMessage, DeleteMessage, GetQueueAttributes", "dynamodb:PutItem on files-results"] },
            { label: "S3 service principal", children: ["sqs:SendMessage on files-work", "Condition: aws:SourceArn is the uploads bucket"] },
            { label: "CI deploy role", children: ["Trusted only from repo main via OIDC", "CloudFormation and stack resource actions"] },
            { label: "Operator role", children: ["Read logs and metrics", "Redrive DLQ, update alias, restore table"] },
          ],
        },
      },
      {
        heading: "Data lifecycle and retention",
        body: "Write one row per kind of data: raw uploads, results, logs, invocation logs if you use Bedrock, and backups. For each, state where it lives, who reads it, how long you keep it and how it is deleted. A sensible lab default: uploads under incoming/ expire after 7 days through an S3 lifecycle rule; noncurrent object versions expire after 3 days; incomplete multipart uploads are aborted after 1 day; results in DynamoDB carry an expires_at attribute used by TTL after 90 days; Lambda log groups keep 14 days.\n\nVersioning on the uploads bucket protects against accidental overwrites and deletes, which supports your RPO. DynamoDB point-in-time recovery, with a recovery period you choose up to 35 days, protects the results table. Encrypt everything at rest; SSE-S3 and the DynamoDB default AWS owned key cost nothing extra.",
        bullets: ["S3 lifecycle per prefix", "Noncurrent versions expire, or versioning quietly doubles storage", "DynamoDB TTL for results, PITR for mistakes", "Set log retention on every log group"],
      },
      {
        heading: "Estimating cost, including the quiet items",
        body: "Start from a usage profile, for example 10,000 files a month, 200 KB each, 2 seconds of worker time at 512 MB. Multiply by prices from the AWS pricing pages or the AWS Pricing Calculator: Lambda requests and GB-seconds, SQS requests, S3 storage and requests, DynamoDB on-demand writes and reads, API Gateway requests. At this size the variable cost is small.\n\nThe surprises are the fixed or slowly growing costs. A NAT gateway bills per hour and per GB processed even when idle. An Application Load Balancer bills per hour. Public IPv4 addresses bill per hour. CloudWatch Logs storage grows forever unless you set retention. EBS and RDS snapshots, AWS Backup recovery points and old S3 versions keep billing after the lab is forgotten. Customer managed KMS keys have a monthly fee. List each one, either with a number or with design-only as the decision.",
      },
      {
        heading: "Stating SLO, RPO and RTO",
        body: "Pick targets you can measure with CloudWatch. SLO: 99 percent of uploaded files have a result within 5 minutes, measured over 28 days. Measure it with the SQS ApproximateAgeOfOldestMessage metric and a custom metric for end-to-end processing time that the worker publishes. RPO: no more than 5 minutes of results lost, met by DynamoDB PITR and S3 versioning. RTO: service restored within 1 hour after a bad release or data corruption, met by an alias rollback or a table restore you have rehearsed.\n\nWrite down how each will be proved in the operations milestone. A goal with no test is only a wish.",
        bullets: ["SLO: 99 percent of files within 5 minutes", "RPO: 5 minutes", "RTO: 1 hour", "Each with a named metric or drill as evidence"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Fixed costs to keep or design away",
        columns: [
          { title: "Keep in the lab", points: ["S3 storage with lifecycle rules", "DynamoDB on demand", "Lambda and SQS per request", "Log groups with 14-day retention"] },
          { title: "Design only by default", points: ["NAT gateway", "Application Load Balancer", "ECS Fargate service running all day", "Customer managed KMS keys"] },
          { title: "Watch after teardown", points: ["Snapshots and backup points", "Noncurrent S3 versions", "Log groups created outside the stack", "Public IPv4 addresses"] },
        ],
      },
    ],
    examples: [
      {
        title: "A one-page cost estimate for the lab month",
        explanation: "Step 1: write the usage profile: 10,000 files, 200 KB each, 2 s at 512 MB per file, 20,000 API calls. Step 2: compute units: about 2 GB uploaded, 10,000 GB-seconds of worker time, roughly 30,000 SQS requests including receives and deletes, 10,000 DynamoDB writes. Step 3: multiply by current Region prices from the pricing pages, labelled with the date you checked. Step 4: add fixed items as a separate list, each marked included or design-only. Step 5: set an AWS Budgets alert at twice the estimate.",
        code: {
          lang: "text",
          code: "Variable (monthly, lab)        units              price source\nLambda worker compute          10,000 GB-s        Lambda pricing\nLambda + API requests          30,000 requests    Lambda / API Gateway\nSQS requests                   ~30,000            SQS pricing\nS3 storage (7-day expiry)      ~0.5 GB average    S3 pricing\nDynamoDB on-demand writes      10,000             DynamoDB pricing\nFixed or growing\nNAT gateway                    design-only        VPC pricing\nCloudWatch Logs                14-day retention   CloudWatch pricing\nBudget alert                   2 x estimate       AWS Budgets",
        },
      },
      {
        title: "Writing the matrix row for the worker and testing it",
        explanation: "Step 1: list what the worker does: read the uploaded object, take and delete queue messages, write one result. Step 2: map each to an action and exact ARN. Step 3: write the policy. Step 4: test a permitted call (process a sample file) and a forbidden one (from a test event, try to delete the object). Expected evidence: the result item exists, and the delete attempt logs AccessDenied. Record both in the matrix.",
        code: {
          lang: "yaml",
          code: "- Effect: Allow\n  Action: s3:GetObject\n  Resource: !Sub \"${UploadsBucket.Arn}/incoming/*\"\n- Effect: Allow\n  Action: [sqs:ReceiveMessage, sqs:DeleteMessage, sqs:GetQueueAttributes]\n  Resource: !GetAtt WorkQueue.Arn\n- Effect: Allow\n  Action: dynamodb:PutItem\n  Resource: !GetAtt ResultsTable.Arn",
        },
      },
    ],
    cheatSheet: [
      "Deliverables: diagram, role matrix, lifecycle table, cost estimate, SLO/RPO/RTO",
      "Lambdas outside a VPC need no NAT gateway to reach S3, SQS or DynamoDB",
      "S3 to SQS notifications need a queue policy for s3.amazonaws.com with aws:SourceArn",
      "Expire noncurrent versions and abort incomplete multipart uploads in lifecycle rules",
      "CloudWatch Logs groups never expire by default: set retention on each one",
      "Quiet costs: NAT, load balancers, public IPv4, logs, snapshots, backups, KMS keys",
      "Every target needs evidence: a metric, a query or a timed drill",
    ],
    quiz: [
      {
        q: "The worker only talks to S3, SQS and DynamoDB. A teammate wants it in a private subnet with a NAT gateway. What is the strongest objection for this lab?",
        options: ["Lambda cannot run in a VPC", "The NAT gateway adds an hourly and per-GB cost and buys no security the design needs", "SQS does not work from a VPC", "Private subnets cannot reach DynamoDB at all"],
        answer: 1,
        why: "All three services are reachable from Lambda without a VPC; a NAT gateway only adds standing cost here.",
      },
      {
        q: "Which lifecycle rule stops versioning from quietly doubling storage?",
        options: ["Expire noncurrent object versions after a few days", "Turn on Transfer Acceleration", "Enable Object Lock", "Disable encryption"],
        answer: 0,
        why: "Overwrites and deletes keep old versions until a noncurrent-version expiration rule removes them.",
      },
      {
        q: "Which metric best supports an SLO that files are processed within 5 minutes?",
        options: ["Lambda Duration average", "S3 BucketSizeBytes", "DynamoDB ConsumedWriteCapacityUnits", "SQS ApproximateAgeOfOldestMessage plus a custom end-to-end time metric"],
        answer: 3,
        why: "Queue age shows waiting time and a custom metric covers upload to result, which is what the SLO measures.",
      },
      {
        q: "Which item should a role and permission matrix contain for each principal?",
        options: ["Only the managed policy names", "The person who wrote the code", "Actions, exact resource ARNs, and a test that should succeed and one that should be denied", "The Region list"],
        answer: 2,
        why: "Exact actions and resources make review possible, and paired tests turn the matrix into evidence.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the data lifecycle table for the four data types in the service: raw uploads, results, worker logs and old object versions.",
        hint: "For each: location, retention, deletion mechanism.",
        solution: "Raw uploads   | S3 incoming/        | 7 days  | lifecycle expiration\nOld versions  | S3 noncurrent       | 3 days  | noncurrent version expiration\nResults       | DynamoDB files-results | 90 days | TTL on expires_at\nWorker logs   | CloudWatch Logs     | 14 days | log group retention\nRecovery      | S3 versioning + DynamoDB PITR cover the RPO",
      },
      {
        level: "medium",
        task: "Draft the role and permission matrix for the API Lambda, including one allowed and one denied test call.",
        hint: "The API signs upload URLs and reads results. Signing a URL needs the signer to hold the permission the URL grants.",
        solution: "Principal: API Lambda role\nAllow s3:PutObject on arn:aws:s3:::files-lab-uploads-ACCOUNT/incoming/*\nAllow dynamodb:GetItem on the files-results table ARN\nAllow logs:CreateLogStream, logs:PutLogEvents on its log group\nTest allowed: PUT to the presigned URL returns 200\nTest denied: presigned PUT to results/x.txt returns 403 AccessDenied",
      },
      {
        level: "hard",
        task: "A reviewer asks you to add a private PostgreSQL database for reports. Update the design and list every new cost and permission.",
        hint: "The worker would need VPC access. Think about how it still reaches S3, SQS and DynamoDB without a NAT gateway.",
        solution: "Network: VPC with two private subnets in two AZs, no NAT gateway.\nWorker Lambda in the VPC with a security group allowed to the DB port.\nGateway endpoints for S3 and DynamoDB (no hourly charge).\nInterface endpoint for SQS (hourly per AZ plus per GB), or move the\nreport write to a second Lambda inside the VPC fed by the first.\nDB credentials in Secrets Manager; worker gets GetSecretValue on one secret.\nNew costs: DB instance hours, storage, backups and snapshots,\ninterface endpoint hours, Secrets Manager secret.\nRecovery: automated backups give point-in-time restore for the DB.",
      },
    ],
    faq: [
      {
        q: "Do I have to pay to complete the capstone?",
        a: "The core serverless design costs very little at lab scale, but it is not guaranteed to be free, because Free Tier rules change. Set a budget alert, keep files tiny, and treat NAT gateways, load balancers and container services as design-only unless you choose to pay.",
      },
      {
        q: "Which diagram tool should I use?",
        a: "Any tool that exports an image or text works. A text format such as Mermaid or a draw.io file kept in the repository is easiest to review and version alongside the code.",
      },
      {
        q: "Why not run the worker on ECS from the start?",
        a: "Lambda with SQS is simpler and cheaper for short jobs. The container option is designed in the next milestone for files that need more than Lambda's 15-minute limit or special libraries.",
      },
    ],
  },

  "aws-cloud-capstone/aws-capstone-delivery": {
    plain: [
      "In this milestone you build the service for real, but never by clicking in the console. Every resource lives in a template in your repository. One command creates the whole stack, and one command deletes it. That is what makes it a disposable lab: you can tear it down at night and rebuild it in minutes.",
      "The deploy runs from GitHub Actions. Instead of storing AWS access keys as GitHub secrets, the workflow proves who it is with a short-lived token from GitHub. AWS checks that the token came from your repository and branch, then hands back temporary credentials that expire in about an hour. Nothing long-lived can leak.",
      "A deploy is not finished when the stack turns green. You then send sample files through the pipeline and check the results. One good file, the same file again and one broken file show, in a single run, that processing works, duplicates are ignored and failures reach the dead-letter queue.",
      "Two extensions round it off. A small API lets a client ask for an upload link and read a result, and nothing else. A written design shows how the worker would run as a container on ECS Fargate if files ever need more time or memory than Lambda allows.",
    ],
    deepDive: [
      {
        heading: "Writing the stack",
        body: "Use one primary tool, CloudFormation or CDK, as in the infrastructure module. The stack contains: the uploads bucket with versioning, encryption, public access block, lifecycle rules and an SQS notification for the incoming/ prefix; the files-work queue with a redrive policy to files-dlq and maxReceiveCount of 5; a queue policy that allows the S3 service to send from that bucket only; the worker function, a published version and a live alias; an event source mapping on the alias with ReportBatchItemFailures; the results table on demand with PITR and TTL; log groups with retention; roles; and a CloudWatch alarm on DLQ depth.\n\nGive the bucket a name that includes the account ID, because bucket names are global. Set the queue visibility timeout to at least six times the function timeout. Tag the stack with project and env so tags propagate to resources that support them.",
        bullets: ["Bucket: versioned, encrypted, private, lifecycle", "Queue: redrive to DLQ after 5 receives", "Worker: alias live, partial batch responses", "Table: on demand, PITR, TTL", "Alarm: DLQ visible messages above 0"],
      },
      {
        heading: "Deploying from CI with OIDC",
        body: "Create the IAM OIDC identity provider for token.actions.githubusercontent.com once in the sandbox account, outside the app stack. Create a deploy role whose trust policy allows sts:AssumeRoleWithWebIdentity from that provider, with conditions that aud equals sts.amazonaws.com and sub matches your repository on main, or a protected GitHub environment such as lab.\n\nThe workflow needs permissions id-token: write and contents: read. It runs aws-actions/configure-aws-credentials with role-to-assume set to the role ARN, then validates and deploys. Run cfn-lint or cdk synth on pull requests with no AWS access at all; only the main-branch job gets the deploy role. After the deploy, the same job runs the smoke test and fails the run if the expected items are missing.",
        visual: {
          type: "flow",
          title: "CI stages for the capstone",
          steps: [
            { label: "Pull request", detail: "Lint, unit tests with the fake model, template validation" },
            { label: "Merge to main", detail: "Job requests an OIDC token" },
            { label: "Assume deploy role", detail: "Trust checks repo and branch" },
            { label: "Deploy stack", detail: "Change set executed; rollback on failure" },
            { label: "Smoke test", detail: "Three sample files, expected results checked" },
          ],
        },
      },
      {
        heading: "Sample events and what they prove",
        body: "Keep fixtures in the repository under samples/: invoice-contoso.csv (valid), the same file uploaded again under the same key, and invoice-broken.csv with a missing column. The worker derives file_id from the bucket, key and version ID or ETag, so a duplicate delivery of the same object produces the same file_id.\n\nAfter upload, expect: one item for the good file with status processed; a log line for the duplicate saying it was skipped by the conditional write; and the broken file's message in files-dlq after five receives, with the DLQ alarm in ALARM. Because waiting for five receives takes time, the smoke test can poll for up to a few minutes, or you can lower maxReceiveCount in the lab stage. Record the outputs as evidence. You can also invoke the worker locally with a saved SQS test event before any cloud deploy.",
      },
      {
        heading: "Adding a scoped API",
        body: "Add an API Gateway HTTP API with two routes. POST /uploads returns a presigned PUT URL for incoming/ plus a new file_id, valid for a few minutes. GET /results/{file_id} reads one item from the results table. Protect the routes with a JWT authorizer from your identity provider, or IAM authorization for a machine client; for a lab, an authorizer pointing at a test Amazon Cognito user pool works.\n\nThe API role holds only s3:PutObject on incoming/* and dynamodb:GetItem on the table. It cannot list the bucket, read other users' files or delete anything. Add a route throttle so a runaway client cannot flood the queue. Test it: a request without a token gets 401, a valid request returns a URL, and a PUT to the URL after it expires gets 403.",
      },
      {
        heading: "Designing the container option",
        body: "Lambda stops a function after 15 minutes and limits memory and temporary storage. If some files need longer processing or a large native library, design a worker that runs as an ECS service on Fargate. The task polls files-work with long polling, processes, writes the result and deletes the message. Its task role carries the same permissions as the Lambda worker; its execution role only pulls the image from ECR and writes logs.\n\nScale the service on queue depth with Application Auto Scaling target tracking, using a custom metric such as backlog per task, and allow a minimum of zero tasks out of hours. Running in a VPC brings back the network costs: use public subnets with public IPs (public IPv4 is billed hourly) or private subnets with VPC endpoints, and avoid a NAT gateway if you can. Write this as a design document with a cost line, rather than deploying it, unless you choose to pay.",
        bullets: ["Task role: app permissions; execution role: pull image and write logs", "Scale on queue backlog, minimum zero", "Visibility timeout longer than the longest job", "Network choice decides the fixed cost"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Worker runtime choices",
        columns: [
          { title: "Lambda worker (deployed)", points: ["Up to 15 minutes per invocation", "Scales with the event source mapping", "No VPC needed", "Pay per request and GB-second"] },
          { title: "ECS Fargate worker (designed)", points: ["Long-running jobs and big libraries", "Scales on queue backlog", "Needs VPC subnets and a network plan", "Pay per vCPU and GB per second while tasks run"] },
        ],
      },
    ],
    examples: [
      {
        title: "The deploy job in GitHub Actions",
        explanation: "Step 1: create the OIDC provider and deploy role once. Step 2: store the role ARN as a repository variable, not a secret, because it is not sensitive. Step 3: the job requests an ID token, assumes the role, packages and deploys. Step 4: the smoke test script uploads the samples and checks DynamoDB. Expected evidence: the run log shows an assumed-role session name, the stack update completes, and the smoke test passes. Rollback: CloudFormation rolls back a failed update by itself; for a bad but successful deploy, revert the commit and let CI redeploy.",
        code: {
          lang: "yaml",
          code: "permissions: { id-token: write, contents: read }\njobs:\n  deploy:\n    if: github.ref == 'refs/heads/main'\n    runs-on: ubuntu-latest\n    environment: lab\n    steps:\n      - uses: actions/checkout@v7\n      - uses: aws-actions/configure-aws-credentials@v6\n        with: { role-to-assume: \"${{ vars.DEPLOY_ROLE_ARN }}\", aws-region: eu-west-1 }\n      - run: aws sts get-caller-identity\n      - run: ./scripts/deploy.sh\n      - run: ./scripts/smoke_test.sh",
        },
      },
      {
        title: "The idempotent write in the worker",
        explanation: "Step 1: build file_id from the bucket, key and version ID so the same object always gives the same ID. Step 2: write the result with a condition that no item with that ID exists yet. Step 3: if the condition fails, log a duplicate and treat the message as done, so it is deleted from the queue. Step 4: any other error is reported as a batch item failure so SQS retries only that message. Evidence: sending the same message twice leaves one item and one duplicate log line.",
        code: {
          lang: "python",
          code: "from botocore.exceptions import ClientError\n\ndef save_result(table, file_id: str, result: dict) -> bool:\n    try:\n        table.put_item(\n            Item={\"file_id\": file_id, **result},\n            ConditionExpression=\"attribute_not_exists(file_id)\",\n        )\n        return True\n    except ClientError as e:\n        if e.response[\"Error\"][\"Code\"] == \"ConditionalCheckFailedException\":\n            print({\"fileId\": file_id, \"event\": \"duplicate_skipped\"})\n            return False\n        raise",
        },
      },
    ],
    cheatSheet: [
      "Build: aws cloudformation package, then aws cloudformation deploy with --capabilities CAPABILITY_NAMED_IAM",
      "Teardown: empty the versioned bucket, then aws cloudformation delete-stack",
      "OIDC trust: aud = sts.amazonaws.com, sub = repo:ORG/REPO:ref:refs/heads/main",
      "Workflow needs permissions id-token: write; no AWS keys in GitHub secrets",
      "Visibility timeout at least 6 times the function timeout",
      "Event source mapping: FunctionResponseTypes ReportBatchItemFailures",
      "Samples: valid file, duplicate, broken file; expect 1 item, 1 skip log, 1 DLQ message",
    ],
    quiz: [
      {
        q: "Which trust policy condition stops other GitHub repositories from assuming your deploy role?",
        options: ["aud equals sts.amazonaws.com", "A condition on aws:SourceIp", "sub matching repo:ORG/REPO:ref:refs/heads/main or your environment", "A long session duration"],
        answer: 2,
        why: "aud is the same for every GitHub workflow; sub names the repository and branch or environment.",
      },
      {
        q: "The worker timeout is 2 minutes and the queue visibility timeout is 30 seconds. What happens?",
        options: ["Messages reappear while still being processed, causing duplicate work", "Lambda refuses to create the mapping", "Messages go straight to the DLQ", "Nothing; the settings are unrelated"],
        answer: 0,
        why: "The message becomes visible again after 30 seconds and another invocation picks it up; AWS recommends at least six times the function timeout.",
      },
      {
        q: "Why does the API role get s3:PutObject on incoming/* but no s3:GetObject?",
        options: ["Presigned URLs cannot be used for downloads", "GetObject is not supported in policies", "The role needs GetObject only in the console", "The API only issues upload links and reads results from DynamoDB, so it never needs to read files"],
        answer: 3,
        why: "Least privilege grants only what the routes do, and a presigned URL can only grant what its signer holds.",
      },
      {
        q: "When is the ECS Fargate worker the better choice?",
        options: ["For every file, because containers are always cheaper", "When processing a file can take longer than Lambda's 15-minute limit", "When you want to avoid IAM roles", "When files are under 1 KB"],
        answer: 1,
        why: "Long jobs or heavy native dependencies are the usual reasons to move off Lambda.",
      },
      {
        q: "delete-stack fails on the uploads bucket. What is the right fix for a disposable lab?",
        options: ["Delete the bucket's policy", "Empty the bucket, including all object versions, then delete the stack again", "Disable versioning and wait", "Change the bucket name"],
        answer: 1,
        why: "CloudFormation cannot delete a bucket with objects or versions; emptying it is part of the teardown script.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the trust policy condition block for a deploy role used only by the main branch of fabrikam/files-lab.",
        hint: "Use StringEquals for both the aud and sub keys of token.actions.githubusercontent.com.",
        solution: "\"Condition\": {\n  \"StringEquals\": {\n    \"token.actions.githubusercontent.com:aud\": \"sts.amazonaws.com\",\n    \"token.actions.githubusercontent.com:sub\": \"repo:fabrikam/files-lab:ref:refs/heads/main\"\n  }\n}",
      },
      {
        level: "medium",
        task: "Write a smoke test that uploads the three sample files and checks the results table has an item for the good file.",
        hint: "Use aws s3 cp, wait, then aws dynamodb get-item. Exit non-zero on failure so CI stops.",
        solution: "set -euo pipefail\nB=files-lab-uploads-$ACCOUNT_ID\naws s3 cp samples/invoice-contoso.csv s3://$B/incoming/invoice-contoso.csv\naws s3 cp samples/invoice-contoso.csv s3://$B/incoming/invoice-contoso.csv\naws s3 cp samples/invoice-broken.csv s3://$B/incoming/invoice-broken.csv\nsleep 60\nID=$(python scripts/file_id.py $B incoming/invoice-contoso.csv)\naws dynamodb get-item --table-name files-results \\\n  --key \"{\\\"file_id\\\":{\\\"S\\\":\\\"$ID\\\"}}\" | grep -q processed",
      },
      {
        level: "hard",
        task: "Write a teardown script that empties the versioned bucket, deletes the stack, then lists any resources still tagged project=files-lab.",
        hint: "Object versions and delete markers both need deleting. The Resource Groups Tagging API can search by tag.",
        solution: "import boto3, subprocess, sys\nbucket = sys.argv[1]\nboto3.resource(\"s3\").Bucket(bucket).object_versions.delete()\nsubprocess.run([\"aws\", \"cloudformation\", \"delete-stack\", \"--stack-name\", \"files-lab\"], check=True)\nsubprocess.run([\"aws\", \"cloudformation\", \"wait\", \"stack-delete-complete\",\n                \"--stack-name\", \"files-lab\"], check=True)\nleft = boto3.client(\"resourcegroupstaggingapi\").get_resources(\n    TagFilters=[{\"Key\": \"project\", \"Values\": [\"files-lab\"]}])\nprint([r[\"ResourceARN\"] for r in left[\"ResourceTagMappingList\"]] or \"clean\")",
      },
    ],
    faq: [
      {
        q: "CloudFormation or CDK for the capstone?",
        a: "Either works. CDK writes CloudFormation for you from code and helps with repeated patterns; plain CloudFormation is easier to read in a review. Use the tool you practised in the infrastructure module.",
      },
      {
        q: "Can I test without deploying to AWS?",
        a: "Yes for the code. Run the worker with saved test events, use the fake model for any Bedrock call, and mock AWS calls with the moto library or DynamoDB local. The IAM, notification and queue wiring can only be proved in a real account.",
      },
      {
        q: "Why keep the OIDC provider outside the app stack?",
        a: "The provider and deploy role must exist before CI can deploy anything, and deleting the app stack in teardown should not lock CI out of the account.",
      },
    ],
  },

  "aws-cloud-capstone/aws-capstone-operations": {
    plain: [
      "A service that deploys is only half done. It also has to be run by tired people at odd hours. This milestone checks that you can see what happened to any single file, that the system copes with duplicates and failures, that you can undo a bad release or bad data, and that you can switch it all off.",
      "You will break things on purpose. That sounds strange, but it is the only way to know your alarms, logs and recovery steps really work. A recovery plan that has never been tried is a guess. One that you have timed with a stopwatch is evidence.",
      "Every task ends with proof you can show someone: a query result, an alarm history, a command output, a screenshot of the bill. Together these make your capstone report. Someone reading it should be able to trust that the service works without having to rebuild it.",
      "The last step is cleanup, and it matters as much as the rest. Leftover snapshots, log groups and idle resources are how small labs turn into surprise bills. You finish by searching for anything still tagged with the project and checking the next day's costs.",
    ],
    deepDive: [
      {
        heading: "Correlating logs for one file",
        body: "Have the API, the worker and any other step write one JSON line per event with the same fields: fileId, step, outcome and durationMs, plus the Lambda request ID that CloudWatch adds. The fileId is created when the upload URL is issued, or derived from the object, and travels in the S3 key or metadata.\n\nThen one CloudWatch Logs Insights query across both log groups, filtered by fileId, shows the whole story in time order: URL issued, object received, processing started, result written. You can also turn on Lambda active tracing to see timings per call in X-Ray, but logs with a shared ID are enough for this milestone. Save the query in Logs Insights so you can reuse it during an incident.",
        bullets: ["Same fileId in every log line", "Structured JSON so fields can be filtered", "Query both log groups together", "Save the query for incident use"],
      },
      {
        heading: "Proving duplicates are ignored",
        body: "SQS standard queues deliver at least once, and S3 notifications can occasionally repeat, so duplicates will happen. The worker handles them with a conditional write: the result is stored only if no item with that file_id exists. A failed condition means the work was already done, so the worker logs duplicate_skipped and lets the message be deleted.\n\nTo show it, send the same S3 event body to the queue twice with aws sqs send-message, or re-upload the same version. Evidence: one item in DynamoDB, two log lines for the fileId with outcomes processed and duplicate_skipped, and an unchanged processedAt timestamp. If the worker had side effects such as sending email, they also need the guard, for example by recording the side effect in the same conditional write.",
      },
      {
        heading: "Failing a delivery and replaying it",
        body: "Deploy a worker version that throws for files whose name contains broken, and upload one. Watch it happen: the Lambda Errors metric rises, the message returns after each visibility timeout, and after five receives SQS moves it to files-dlq. Your alarm on the DLQ's ApproximateNumberOfMessagesVisible goes to ALARM and notifies you through SNS.\n\nDiagnose with the saved Logs Insights query. Fix the code or roll back. Only then replay: aws sqs start-message-move-task with the DLQ ARN as source moves the messages back to the queue they came from, at a rate you can limit. Evidence: the alarm history, the error log line, the move task status, and the result item appearing after replay. Remember the DLQ's own retention period; messages older than it are deleted for good.",
        visual: {
          type: "sequence",
          title: "A failed message and its replay",
          actors: ["files-work", "Worker", "files-dlq", "Operator"],
          messages: [
            { from: 0, to: 1, label: "Deliver message, receive count 1" },
            { from: 1, to: 0, label: "Reports failure; message reappears after timeout" },
            { from: 0, to: 2, label: "After 5 receives, moved to DLQ" },
            { from: 2, to: 3, label: "Alarm: DLQ depth above 0" },
            { from: 3, to: 2, label: "Fix released, start-message-move-task" },
            { from: 2, to: 0, label: "Message returned to source queue and processed" },
          ],
        },
      },
      {
        heading: "Rolling back a release or restoring data",
        body: "Show at least one of these, timed against your RTO. Release rollback: the event source mapping points at the live alias. Publish a bad version, move live to it, watch errors rise, then run aws lambda update-alias to point live back at the previous version. New invocations use the old code straight away. If you used CodeDeploy or weighted aliases in the release module, an alarm can roll back automatically.\n\nData restore: with PITR on, a bad batch job that overwrote results can be undone. Restore the table to a time just before the mistake as a new table, compare, then copy the correct items back or point the app at the restored table through configuration. For files, restore an overwritten object by copying a previous version back over it. Write down the start and end time of each drill; that is your measured RTO.",
        bullets: ["Rollback: update-alias to the last good version", "PITR restores to a new table, never in place", "S3: copy a previous version back to the key", "Record start and end times as RTO evidence"],
      },
      {
        heading: "Tearing down and checking the bill",
        body: "Run your teardown script: empty the versioned bucket, delete the stack, wait for completion. Then look for what the stack did not own: log groups that Lambda created before the stack declared them, the CI artifact bucket, DynamoDB restore tables from drills, on-demand backups, and any resources you made by hand. Search by tag with the Resource Groups Tagging API, and check log groups by name prefix.\n\nCost data lags by up to a day. The next day, open Cost Explorer, filter by the project cost allocation tag (activated in the Billing console) and by service, and confirm charges stop. Keep the budget alert until the month ends. Evidence: the empty tag search, the empty log group listing and a screenshot of the daily cost graph flattening.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Capstone evidence pack",
        root: "Capstone report",
        children: [
          { label: "Design", children: ["Runtime and network diagram", "Role and permission matrix", "Cost breakdown with fixed costs"] },
          { label: "Delivery", children: ["CI run log with OIDC session", "Build and teardown commands", "Sample event results"] },
          { label: "Reliability", children: ["Duplicate skipped log lines", "DLQ alarm history and replay", "Timed rollback or restore"] },
          { label: "Operations", children: ["Saved Logs Insights query", "SLO dashboard over the test period"] },
          { label: "Cleanup", children: ["Empty tag search", "Next-day cost graph"] },
        ],
      },
    ],
    examples: [
      {
        title: "Following one file through the logs",
        explanation: "A user says their file never got a result. Step 1: get the fileId from the API response the client stored. Step 2: open CloudWatch Logs Insights, select the API and worker log groups, and run the saved query with that ID. Step 3: read the outcome column: URL issued, then processing started three times with error, then nothing. Step 4: check files-dlq; the message is there. Step 5: the error line shows a missing column, so the fix is in parsing, followed by a replay.",
        code: {
          lang: "text",
          code: "fields @timestamp, @log, step, outcome, durationMs, error\n| filter fileId = \"f-2026-12-01-0042\"\n| sort @timestamp asc\n| limit 50",
        },
      },
      {
        title: "A timed rollback drill",
        explanation: "Step 1: note the current live version, say 7. Step 2: publish version 8 with a deliberate bug and move live to it; record the time. Step 3: upload a sample; the Errors alarm fires within a few minutes. Step 4: roll back and record the time. Step 5: replay the DLQ and confirm results. In this run the alarm took 4 minutes and the rollback 1 minute, well inside a 1-hour RTO. Write those numbers in the report.",
        code: {
          lang: "bash",
          code: "aws lambda get-alias --function-name files-worker --name live \\\n  --query FunctionVersion            # \"7\"\naws lambda update-alias --function-name files-worker \\\n  --name live --function-version 8   # bad release, 10:02\n# ... alarm fires 10:06 ...\naws lambda update-alias --function-name files-worker \\\n  --name live --function-version 7   # rolled back, 10:07\naws sqs start-message-move-task \\\n  --source-arn arn:aws:sqs:eu-west-1:<account-id>:files-dlq",
        },
      },
    ],
    cheatSheet: [
      "Log one JSON line per step with fileId, step, outcome, durationMs",
      "Idempotency: ConditionExpression attribute_not_exists(file_id)",
      "Alarm on files-dlq ApproximateNumberOfMessagesVisible above 0",
      "Replay: aws sqs start-message-move-task --source-arn DLQ_ARN (fix the bug first)",
      "Rollback: aws lambda update-alias --name live --function-version LAST_GOOD",
      "PITR restore always creates a new table: compare, then copy back or switch config",
      "Cleanup proof: empty tag search, no project log groups, flat next-day cost",
    ],
    quiz: [
      {
        q: "Ten messages sit in files-dlq because of a parsing bug. What is the right order?",
        options: ["Replay now, then fix", "Delete the DLQ to clear the alarm", "Fix or roll back the worker, confirm with one sample, then replay the DLQ", "Raise maxReceiveCount to 50"],
        answer: 2,
        why: "Replaying before the fix only sends the messages back to the DLQ after more failed attempts.",
      },
      {
        q: "What is the strongest evidence that the worker is idempotent?",
        options: ["The code has a comment saying so", "One item, a processed and a duplicate_skipped log line for the same fileId, and an unchanged timestamp", "The queue is a FIFO queue", "Lambda reported no errors"],
        answer: 1,
        why: "Observable outcomes from a real duplicate delivery prove the behaviour; settings and comments do not.",
      },
      {
        q: "You restore the results table with PITR. Users still see the bad data. Why?",
        options: ["PITR restores to a new table, and the app still reads the original", "PITR only restores indexes", "The restore needs a Lambda rollback too", "PITR takes 24 hours to apply"],
        answer: 0,
        why: "A restore never overwrites the source table, so you must copy items back or switch the app's table name.",
      },
      {
        q: "The stack is deleted but costs continue the next day. What is the most likely cause?",
        options: ["CloudFormation charges for deleted stacks", "Lambda bills for old versions", "SQS charges for empty queues", "Resources outside the stack remain, such as log groups, restore tables, snapshots or the artifact bucket"],
        answer: 3,
        why: "Anything created by hand, by drills or by services before the stack declared it survives stack deletion.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Send the same message to files-work twice and collect the evidence that only one result was stored.",
        hint: "Use a saved S3 event body as the message. Then query the table and the logs.",
        solution: "Q=$(aws sqs get-queue-url --queue-name files-work --query QueueUrl --output text)\naws sqs send-message --queue-url $Q --message-body file://samples/s3-event.json\naws sqs send-message --queue-url $Q --message-body file://samples/s3-event.json\n# Evidence: one item from get-item for the fileId,\n# and Logs Insights shows outcome processed then duplicate_skipped.",
      },
      {
        level: "medium",
        task: "Create a CloudWatch alarm that fires when any message is visible in files-dlq and notifies an SNS topic.",
        hint: "Namespace AWS/SQS, metric ApproximateNumberOfMessagesVisible, dimension QueueName.",
        solution: "aws cloudwatch put-metric-alarm --alarm-name files-dlq-not-empty \\\n  --namespace AWS/SQS --metric-name ApproximateNumberOfMessagesVisible \\\n  --dimensions Name=QueueName,Value=files-dlq \\\n  --statistic Maximum --period 60 --evaluation-periods 1 \\\n  --threshold 0 --comparison-operator GreaterThanThreshold \\\n  --treat-missing-data notBreaching \\\n  --alarm-actions arn:aws:sns:eu-west-1:ACCOUNT_ID:files-ops",
      },
      {
        level: "hard",
        task: "Run a data-restore drill: corrupt three result items, restore the table to a time before the change, copy the three correct items back, and record your RTO.",
        hint: "Note the time before corrupting. PITR restores to a new table; then use get-item from the restored table and put-item into the live one.",
        solution: "T0=$(date -u +%Y-%m-%dT%H:%M:%SZ)   # before corruption\n# corrupt 3 items with update-item, record start time\naws dynamodb restore-table-to-point-in-time \\\n  --source-table-name files-results --target-table-name files-results-r1 \\\n  --restore-date-time $T0\naws dynamodb wait table-exists --table-name files-results-r1\n# for each of the 3 file_ids: get-item from files-results-r1,\n# put-item the same Item into files-results\n# verify, record end time: RTO = end - start\naws dynamodb delete-table --table-name files-results-r1   # cleanup",
      },
    ],
    faq: [
      {
        q: "How long should the capstone take?",
        a: "Plan about 18 hours: 4 for the design, 8 for delivery and 6 for operations. Drills that wait on retries and alarms take wall-clock time, so start them early and write up while you wait.",
      },
      {
        q: "Which AWS certification fits after this path?",
        a: "Certification is optional. As of December 2026, AWS lists associate exams such as Solutions Architect, Developer and CloudOps Engineer, the DevOps Engineer professional exam, and Security specialty; Advanced Networking specialty retires on 31 December 2026. Several exams are being updated, so check aws.amazon.com/certification for current versions before you book.",
      },
      {
        q: "What if I cannot use a real AWS account?",
        a: "Run the worker locally against moto or DynamoDB local, simulate duplicates and failures with saved events, and write the alarm, replay and restore steps as a runbook with the exact commands. Mark that evidence as simulated in your report.",
      },
      {
        q: "Do I need X-Ray tracing to pass?",
        a: "No. Structured logs with a shared fileId meet the correlation goal. Tracing is a useful extra when you want per-call timings across services.",
      },
    ],
  },
};

export default extra;
