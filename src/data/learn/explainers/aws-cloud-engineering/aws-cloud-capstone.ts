import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-cloud-capstone/aws-capstone-architecture": {
    summary:
      "The capstone starts on paper: before you deploy anything, you write down how a file moves through the service, who may touch what, how long data lives, what it costs and how fast you must recover. These design documents become the checklist you test against in the delivery and operations milestones. A reviewer should be able to read them and predict the bill, the blast radius of a leaked credential and the recovery time.",
    analogy:
      "It is the architect's drawing set for a house: floor plan, wiring diagram, key list and budget, all agreed before the first wall goes up.",
    visuals: [
      {
        type: "flow",
        title: "Ingestion and processing flow for one file",
        steps: [
          { label: "Request upload URL", detail: "Client calls the API; a Lambda returns a presigned S3 PUT URL" },
          { label: "Upload", detail: "File lands in the uploads bucket under incoming/" },
          { label: "Event", detail: "S3 sends an object-created notification to the files-work queue" },
          { label: "Process", detail: "Worker Lambda reads the file, extracts results" },
          { label: "Store", detail: "Conditional write of the result to DynamoDB, keyed by file_id" },
          { label: "Fail safely", detail: "After 5 failed receives the message moves to files-dlq" },
        ],
      },
      {
        type: "layers",
        title: "Runtime and network view",
        layers: [
          { label: "Clients", detail: "Call the HTTP API over HTTPS; upload straight to S3" },
          { label: "Edge of AWS", detail: "API Gateway HTTP API and the S3 regional endpoint" },
          { label: "Compute", detail: "API Lambda and worker Lambda, no VPC needed for this design" },
          { label: "Messaging", detail: "SQS files-work queue and files-dlq dead-letter queue" },
          { label: "Data", detail: "S3 uploads bucket (versioned, encrypted) and DynamoDB results table" },
          { label: "Operations", detail: "CloudWatch Logs, metrics and alarms, CloudTrail, AWS Budgets" },
        ],
      },
    ],
    keyPoints: [
      "Keep the Lambdas out of a VPC unless they must reach private resources; that avoids a NAT gateway, often the largest fixed cost in small labs.",
      "Write one role per component and list every action and resource in a matrix; the matrix is what you review and test.",
      "Define lifecycle rules per prefix: raw uploads expire, results keep longer, noncurrent versions expire after a few days.",
      "Estimate cost from usage numbers, then add the quiet costs: NAT, log storage, load balancers, public IPv4 addresses, snapshots and backups.",
      "State an SLO, an RPO and an RTO in numbers, because the operations milestone must prove you meet them.",
    ],
    terms: [
      { term: "Role and permission matrix", meaning: "A table of each principal, the actions it may perform and the exact resources, used to review least privilege." },
      { term: "Data lifecycle", meaning: "The rules for how long each kind of data is kept, where, and how it is deleted." },
      { term: "SLO", meaning: "Service level objective: a measurable target such as 99 percent of files processed within 5 minutes over 28 days." },
      { term: "RPO", meaning: "Recovery point objective: the most data, measured in time, you can afford to lose." },
      { term: "RTO", meaning: "Recovery time objective: the longest the service may be down before it is restored." },
    ],
    pitfalls: [
      "Putting the worker in a private subnet by habit, then paying for a NAT gateway around the clock just to reach S3, SQS and DynamoDB.",
      "Writing a cost estimate that covers requests and compute but forgets CloudWatch Logs storage, which never expires by default.",
      "Setting an RPO of zero without a design that can deliver it, such as versioning plus point-in-time recovery.",
    ],
    check: [
      { q: "Why does the client upload straight to S3 with a presigned URL instead of through the API?", a: "It keeps large files out of the API and Lambda payload limits, and the URL grants one PUT to one key for a short time." },
      { q: "Name three costs that keep running even when no files are processed.", a: "Any examples: NAT gateway hours, load balancer hours, public IPv4 addresses, log and snapshot storage, KMS customer managed keys." },
      { q: "What does an RTO of 1 hour commit you to?", a: "Restoring a working service within one hour of an outage, which you must show with a timed recovery test." },
    ],
  },

  "aws-cloud-capstone/aws-capstone-delivery": {
    summary:
      "This milestone turns the design into a stack that any CI run can build and tear down. You describe the bucket, queues, functions, table and roles in infrastructure as code, deploy them from GitHub Actions using short-lived OIDC credentials, and prove the pipeline works by sending sample files through it. Extensions add a scoped API and a written design for running the worker as a container.",
    visuals: [
      {
        type: "sequence",
        title: "A release from merge to verified stack",
        actors: ["GitHub Actions", "AWS STS", "CloudFormation", "Smoke test"],
        messages: [
          { from: 0, to: 1, label: "AssumeRoleWithWebIdentity with the OIDC token for main" },
          { from: 1, to: 0, label: "Temporary credentials for the deploy role, about 1 hour" },
          { from: 0, to: 2, label: "Package code to S3, then create and execute a change set" },
          { from: 2, to: 0, label: "Stack status UPDATE_COMPLETE, or rolls back on failure" },
          { from: 0, to: 3, label: "Upload three sample files to the uploads bucket" },
          { from: 3, to: 0, label: "Three items in DynamoDB, DLQ empty: job passes" },
        ],
      },
    ],
    keyPoints: [
      "One template or CDK app creates every resource, tagged with project and env, so build and teardown are single commands.",
      "The CI role trusts GitHub's OIDC provider only for your repository and branch or environment; no long-lived access keys exist.",
      "Set the queue visibility timeout to at least six times the worker's function timeout so in-flight messages do not reappear early.",
      "A sample event set with a good file, a duplicate and a broken file proves success, idempotency and the dead-letter path in one run.",
      "The API only issues presigned upload URLs and reads results by file_id; it never needs permission to delete anything.",
    ],
    terms: [
      { term: "Change set", meaning: "A CloudFormation preview of what an update will add, modify or replace before you execute it." },
      { term: "OIDC federation", meaning: "Letting an external identity provider, here GitHub Actions, exchange a signed token for temporary AWS credentials." },
      { term: "Event source mapping", meaning: "The Lambda resource that polls an SQS queue and invokes the function with batches of messages." },
      { term: "Smoke test", meaning: "A quick end-to-end check after deploy that the main path works." },
      { term: "Disposable lab", meaning: "An environment you can create and delete completely with scripted commands, leaving nothing billable behind." },
    ],
    example: {
      lang: "bash",
      code: "# build (from repo root, credentials for the sandbox account)\naws cloudformation package --template-file infra/stack.yaml \\\n  --s3-bucket <artifact-bucket> --output-template-file out.yaml\naws cloudformation deploy --template-file out.yaml --stack-name files-lab \\\n  --capabilities CAPABILITY_NAMED_IAM --tags project=files-lab env=lab\n# teardown: empty the versioned bucket first, then delete the stack\npython scripts/empty_bucket.py files-lab-uploads-<account-id>\naws cloudformation delete-stack --stack-name files-lab\naws cloudformation wait stack-delete-complete --stack-name files-lab",
      caption: "Build and teardown commands for the disposable lab. The bucket must be empty, including old versions, before the stack can delete it.",
    },
    pitfalls: [
      "Trusting token.actions.githubusercontent.com without a sub condition, which lets any repository on GitHub assume your deploy role.",
      "Leaving a function timeout of 5 minutes with the default 30-second queue visibility timeout, so every message is processed twice.",
      "Creating resources by hand during debugging and forgetting them, so the stack deletes cleanly but the bill does not stop.",
    ],
    check: [
      { q: "Which two claims should the deploy role's trust policy check?", a: "aud equal to sts.amazonaws.com and sub matching your repository and branch or environment, for example repo:ORG/REPO:ref:refs/heads/main." },
      { q: "Why might delete-stack fail on the uploads bucket?", a: "CloudFormation cannot delete a bucket that still holds objects or old versions, so you empty it first or set a retain policy deliberately." },
      { q: "What three sample files make a useful smoke test?", a: "A valid file, the same file again to test duplicates, and a malformed file that should end up in the dead-letter queue." },
    ],
  },

  "aws-cloud-capstone/aws-capstone-operations": {
    summary:
      "The last milestone proves the service can be run, not just deployed. You follow one file through every log, show that a duplicate message changes nothing, break a delivery on purpose and replay it, roll back a release or restore data within your stated RTO, and finally delete everything and check the bill. Each step produces evidence, such as a query result, a screenshot or a command output, that goes into your capstone report.",
    visuals: [
      {
        type: "cycle",
        title: "Fail, observe, fix, replay",
        steps: [
          { label: "Inject failure", detail: "Deploy a worker version that rejects one file type" },
          { label: "Observe", detail: "Errors metric rises, message lands in files-dlq, alarm fires" },
          { label: "Diagnose", detail: "Logs Insights query by file_id shows the error" },
          { label: "Fix or roll back", detail: "Point the live alias back to the good version" },
          { label: "Replay", detail: "Move DLQ messages back to files-work and confirm results" },
        ],
      },
    ],
    keyPoints: [
      "Log one JSON line per step with the same file_id, so a single CloudWatch Logs Insights query shows a file's whole journey.",
      "Idempotency comes from a conditional write such as attribute_not_exists(file_id), so a second delivery is detected and skipped.",
      "A dead-letter queue only helps if you alarm on its depth and know the replay command before you need it.",
      "Rollback is fastest when the trigger points at a Lambda alias; moving the alias back is one command and takes effect at once.",
      "Cleanup is not done until a tag search finds nothing and the next day's billing shows no new charges for the project.",
    ],
    terms: [
      { term: "Correlation ID", meaning: "An identifier, here file_id, written in every log line so you can join events across components." },
      { term: "Idempotent worker", meaning: "A worker that gives the same result whether a message is processed once or several times." },
      { term: "Redrive", meaning: "Moving messages from a dead-letter queue back to their source queue for another attempt." },
      { term: "Lambda alias", meaning: "A named pointer, such as live, to one published function version." },
      { term: "Point-in-time recovery", meaning: "DynamoDB continuous backups that let you restore a table to any second in the retention window, as a new table." },
    ],
    example: {
      lang: "bash",
      code: "# replay everything in the DLQ back to its source queue\naws sqs start-message-move-task \\\n  --source-arn arn:aws:sqs:eu-west-1:<account-id>:files-dlq\n# roll the worker back to version 7\naws lambda update-alias --function-name files-worker \\\n  --name live --function-version 7\n# restore results to a new table from just before a bad write\naws dynamodb restore-table-to-point-in-time \\\n  --source-table-name files-results --target-table-name files-results-restore \\\n  --restore-date-time 2026-12-01T10:15:00Z",
      caption: "Three recovery commands to rehearse before an incident. Placeholders stand in for your account and times.",
    },
    pitfalls: [
      "Replaying the DLQ before fixing the bug, so every message fails again and returns to the DLQ.",
      "Counting a restore as done when the new table exists; the app still points at the old table until you switch or copy back.",
      "Deleting the stack and assuming the bill stops, while log groups, snapshots or an artifact bucket created outside the stack remain.",
    ],
    check: [
      { q: "How do you show the worker is idempotent?", a: "Send the same message twice and show one result item, one log line saying the duplicate was skipped, and no change to the stored result." },
      { q: "Why does PITR restore to a new table?", a: "DynamoDB never overwrites the source; you compare the restored table, then copy the needed items back or switch the app's table name." },
      { q: "What evidence proves cleanup?", a: "Empty output from a tag-based resource search, no remaining project log groups or snapshots, and Cost Explorer showing no new project charges after a day." },
    ],
  },
};

export default explainers;
