import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-service-operations/aws-cloudwatch-cloudtrail-config": {
    plain: [
      "When something breaks in AWS, you need answers to three questions. What is the service doing right now? Who changed something? What exactly changed? AWS gives you one tool for each. CloudWatch collects numbers and log lines from your running service. CloudTrail records every call made to the AWS APIs. AWS Config keeps a history of how each resource was set up.",
      "In this lab we use one made-up incident in the file-processing service. Files land in S3, a message goes to an SQS queue, and a Lambda worker reads the file and writes a result to DynamoDB. At 14:05 UTC the worker starts failing, the queue fills up, and users stop seeing results. Nothing in the code changed.",
      "CloudWatch shows the symptom: worker errors jump and the oldest message in the queue gets older every minute. The worker's logs show AccessDenied when it reads from S3. CloudTrail shows that at 14:04 a deploy role called PutRolePolicy on the worker's role. Config shows the role's policy before and after, and the s3:GetObject permission is gone.",
      "Put these facts on one timeline and the story is clear: a deploy removed a permission, the worker could not read files, and the queue backed up. You restore the policy, replay the stuck messages, and add an alarm and a test so the same mistake is caught in minutes next time.",
    ],
    deepDive: [
      {
        heading: "CloudWatch: metrics, logs and traces",
        body: "Metrics are numbers over time. AWS services publish many for free: Lambda sends Errors, Throttles and Duration, and SQS sends ApproximateAgeOfOldestMessage and ApproximateNumberOfMessagesVisible. Your own code can publish custom metrics too. Logs are the text your code prints; for Lambda, each function writes to a log group named /aws/lambda/ followed by the function name. Logs Insights lets you query those lines, for example to count errors per minute.\n\nTraces follow one request across services. AWS X-Ray collects them and the CloudWatch console shows the trace map; new instrumentation is usually done with OpenTelemetry. Traces tell you where time went, which logs alone often cannot.\n\nAn alarm watches one metric (or a metric math expression) and moves between OK, ALARM and INSUFFICIENT_DATA. Actions such as an SNS notification run when the state changes.",
        bullets: ["New log groups never expire unless you set retention", "Logs Insights bills by data scanned, so narrow the time range", "Alarm on the user's pain: queue age, error rate, latency", "Composite alarms combine several alarms to cut noise"],
      },
      {
        heading: "CloudTrail: the API audit record",
        body: "Every console click, CLI command and SDK call becomes an API request, and CloudTrail records it as an event. Each event has the time, the event name such as PutRolePolicy, the caller in userIdentity, the source IP address, the request parameters and any error code. Calls made by AWS services on your behalf appear too, with the service as the caller.\n\nEvent history is on by default and keeps 90 days of management events per Region, which you can search for free in the console or with lookup-events. To keep events longer, or to record data events such as S3 GetObject or Lambda Invoke, you create a trail that writes to an S3 bucket, or use CloudTrail Lake. Data events are charged per event, so enable them only for the buckets or functions you need.\n\nEvents usually arrive within about five minutes, so a very recent change may not be visible yet.",
        bullets: ["Management events: create, change and delete resources", "Data events: object reads and writes, function invokes; extra cost", "IAM and other global services log to US East (N. Virginia)", "Look for errorCode AccessDenied to find failed attempts"],
      },
      {
        heading: "AWS Config: what the resource looked like",
        body: "Config keeps a configuration item each time a recorded resource changes. A configuration item holds the full settings of that resource at that moment, its relationships to other resources and a link to the CloudTrail event that caused the change. In the console, the resource timeline shows these items in order, so you can compare the role policy at 14:00 with the one at 14:05.\n\nConfig only knows what it recorded. You must turn on the configuration recorder in each Region and choose which resource types to record. Recording can be continuous or daily, and you pay per configuration item, so very busy resources can cost more than expected.\n\nConfig rules check resources against a rule, for example that every S3 bucket blocks public access. Rule results are a useful early warning: a rule turning noncompliant is often the first sign of a risky change.",
        visual: {
          type: "layers",
          title: "Which layer each tool sees",
          layers: [
            { label: "User experience", detail: "Results stop appearing; CloudWatch alarm on queue age" },
            { label: "Application behaviour", detail: "Errors, logs and traces in CloudWatch" },
            { label: "Resource settings", detail: "Role policy versions in AWS Config" },
            { label: "Control-plane actions", detail: "PutRolePolicy event in CloudTrail" },
          ],
        },
      },
      {
        heading: "Building the timeline and closing the loop",
        body: "Write a timeline as a table with UTC time, source, fact and link to the evidence. Start with the first user-visible symptom, then work backwards to the change, then forwards to recovery. Keep facts separate from guesses: mark a line as a hypothesis until a log, event or configuration item proves it.\n\nA useful timeline answers: when did impact start and end, what changed just before, who or what made the change, how was it detected, and how was it fixed. The gap between the change and detection is the detection time; shorten it with better alarms.\n\nFinish with actions that make the next incident smaller: an alarm on the right metric, a pipeline check that runs a smoke test after IAM changes, a Config rule, or retention settings so the evidence is still there when you need it.",
        bullets: ["Use UTC everywhere", "Link each fact to a log query, event ID or configuration item", "Measure time to detect and time to recover", "Every action item has an owner and a date"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "How the bad change spread",
        actors: ["Deploy role", "IAM", "Lambda worker", "SQS queue"],
        messages: [
          { from: 0, to: 1, label: "14:04 PutRolePolicy without s3:GetObject" },
          { from: 2, to: 3, label: "14:05 Receive message for new file" },
          { from: 2, to: 2, label: "GetObject fails: AccessDenied" },
          { from: 3, to: 2, label: "Message returns after visibility timeout" },
          { from: 3, to: 3, label: "Oldest message age keeps rising" },
        ],
      },
    ],
    examples: [
      {
        title: "Finding the first error with Logs Insights",
        explanation: "Step 1: open CloudWatch Logs Insights and pick the log group /aws/lambda/file-worker. Step 2: set the time range to 13:30 to 15:00 UTC. Step 3: run the query below, which counts lines containing AccessDenied in one-minute bins. Step 4: read the first non-zero bin: 14:05. Step 5: open one matching line to get the request ID and the S3 key, and add both to the timeline as evidence.",
        code: {
          lang: "sql",
          code: "fields @timestamp, @requestId, @message\n| filter @message like /AccessDenied/\n| stats count(*) as errors by bin(1m)\n| sort @timestamp asc",
        },
      },
      {
        title: "Adding the alarm that would have caught it",
        explanation: "The queue backlog started at 14:05 but a user noticed at 14:40. Step 1: pick the metric that shows user pain, ApproximateAgeOfOldestMessage for the jobs queue. Step 2: choose a threshold, 300 seconds, since a normal file is processed in under 30. Step 3: require 5 one-minute periods to avoid noise. Step 4: send the alarm to an SNS topic the on-call person subscribes to. Expected evidence: after the next bad change, the alarm moves to ALARM within about 10 minutes. Cleanup: delete the alarm and topic when the lab ends.",
        code: {
          lang: "bash",
          code: "aws cloudwatch put-metric-alarm --alarm-name jobs-queue-age \\\n  --namespace AWS/SQS --metric-name ApproximateAgeOfOldestMessage \\\n  --dimensions Name=QueueName,Value=jobs \\\n  --statistic Maximum --period 60 --evaluation-periods 5 \\\n  --threshold 300 --comparison-operator GreaterThanThreshold \\\n  --alarm-actions arn:aws:sns:eu-west-1:111122223333:oncall",
        },
      },
    ],
    cheatSheet: [
      "CloudWatch = behaviour, CloudTrail = who called which API, Config = resource settings over time",
      "CloudTrail event history: 90 days of management events per Region, free",
      "Data events (S3 objects, Lambda invokes) need a trail or CloudTrail Lake and cost extra",
      "Config shows nothing for periods when its recorder was off",
      "aws logs put-retention-policy --log-group-name /aws/lambda/file-worker --retention-in-days 14",
      "Alarm states: OK, ALARM, INSUFFICIENT_DATA",
      "SQS backlog signal: ApproximateAgeOfOldestMessage",
    ],
    quiz: [
      {
        q: "A Lambda worker suddenly gets AccessDenied reading S3. Which tool shows who changed its role?",
        options: ["CloudWatch metrics", "CloudTrail", "S3 server access logs", "Cost Explorer"],
        answer: 1,
        why: "CloudTrail records the IAM API call, such as PutRolePolicy, with the caller's identity.",
      },
      {
        q: "You need to see the full role policy as it was before the change. Where do you look?",
        options: ["CloudWatch Logs Insights", "The Lambda console", "IAM Access Analyzer", "AWS Config resource timeline"],
        answer: 3,
        why: "Config stores a configuration item for each change, including the earlier policy document.",
      },
      {
        q: "Which metric best shows that users are waiting for their files to be processed?",
        options: ["ApproximateAgeOfOldestMessage on the queue", "Lambda Duration average", "S3 BucketSizeBytes", "DynamoDB ConsumedWriteCapacityUnits"],
        answer: 0,
        why: "The age of the oldest message is how long the longest-waiting job has been stuck.",
      },
      {
        q: "How long does free CloudTrail event history keep management events?",
        options: ["7 days", "30 days", "90 days", "Forever"],
        answer: 2,
        why: "Event history keeps 90 days; keep longer with a trail to S3 or CloudTrail Lake.",
      },
      {
        q: "Your new Lambda log group has grown for two years. What did the team forget?",
        options: ["To enable data events", "To set a retention period", "To turn on X-Ray", "To add a Config rule"],
        answer: 1,
        why: "Log groups keep data forever by default, so storage cost keeps growing until retention is set.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "In a sandbox account, list the last 10 management events in your Region and identify the caller of each.",
        hint: "Use lookup-events with --max-results and a --query on EventName and Username.",
        solution: "aws cloudtrail lookup-events --max-results 10 \\\n  --query 'Events[].[EventTime,EventName,Username]' --output table\n# Evidence: a table of recent calls, including your own CLI calls",
      },
      {
        level: "medium",
        task: "Reproduce the synthetic incident: remove s3:GetObject from a lab worker role, upload a file, then find the error in logs, the change in CloudTrail and the before and after policy in Config. Restore the policy afterwards.",
        hint: "Turn on the Config recorder for IAM roles before you make the change, or there will be no history.",
        solution: "1. Enable Config recording (include AWS::IAM::Role)\n2. Save the current inline policy with aws iam get-role-policy\n3. put-role-policy with s3:GetObject removed; upload test.txt\n4. Logs Insights: filter @message like /AccessDenied/\n5. lookup-events AttributeValue=PutRolePolicy\n6. Config console: resource timeline for the role, compare items\n7. Rollback: put-role-policy with the saved document\n8. Cleanup: stop the recorder if you do not need it",
      },
      {
        level: "hard",
        task: "Write a one-page incident report for the synthetic incident with a UTC timeline, time to detect, time to recover, root cause and three action items.",
        hint: "Detection time is from the change to the first alert or human report; recovery time ends when the queue age is back to normal.",
        solution: "14:04 PutRolePolicy by ci-deploy (CloudTrail event ID)\n14:05 First AccessDenied in /aws/lambda/file-worker\n14:40 User report; on-call starts (detect = 36 min)\n14:52 Config diff confirms s3:GetObject removed\n14:55 Policy restored; 15:10 queue age under 60 s (recover = 66 min)\nRoot cause: IaC change dropped a statement; no post-deploy test\nActions: queue-age alarm (owner, date); smoke test after IAM\nchanges (owner, date); 30-day retention on worker logs (owner, date)",
      },
    ],
    faq: [
      {
        q: "Is CloudTrail turned on by default?",
        a: "Yes. Event history records management events for 90 days in every account. A trail is only needed to keep events longer, send them to S3 or record data events.",
      },
      {
        q: "Do I need both CloudTrail and Config?",
        a: "They complement each other. CloudTrail shows the call that made a change; Config shows the resulting settings and history, and can check them against rules.",
      },
      {
        q: "Why does my Logs Insights query cost money?",
        a: "Logs Insights charges by the amount of log data scanned. Pick only the log groups you need and the shortest useful time range.",
      },
    ],
  },

  "aws-service-operations/aws-kms-and-secrets": {
    plain: [
      "Your worker needs a database password. Writing it in code or Git means anyone who sees the code sees the password, and changing it means a new release. A secret store solves this: the password lives in one protected place, and the worker asks for it at run time, using its IAM role to prove who it is.",
      "AWS has two stores. Secrets Manager is built for secrets: it keeps versions, can rotate a password on a schedule, and costs a small amount per secret each month. Parameter Store, part of Systems Manager, is built for configuration: standard parameters are free, and a SecureString parameter keeps a value encrypted.",
      "Both stores encrypt values with AWS KMS, the Key Management Service. KMS holds keys that never leave it in plain form. Each key has a key policy, a document that says who may use or manage it. If the policy says no, nobody can decrypt, even an administrator with broad IAM permissions.",
      "Rotation means replacing a secret regularly. If an old password leaks, it soon stops working. Secrets Manager rotates by calling a Lambda function that creates a new password, sets it in the database, tests it and then marks it as current. Clients that fetch the secret each time, or cache it briefly, never notice.",
    ],
    deepDive: [
      {
        heading: "KMS keys and key policies",
        body: "There are three kinds of KMS key owners. AWS owned keys are used by services behind the scenes and you never see them. AWS managed keys, with aliases such as aws/secretsmanager or aws/ssm, are created for you in your account; you can see them but not change their policy. Customer managed keys are yours: you write the key policy, turn rotation on or off, and schedule deletion. They cost a monthly fee per key plus a small charge per request.\n\nEvery KMS key has exactly one key policy. The default policy contains a statement that trusts the account itself, which lets IAM policies grant use of the key. Remove that statement and IAM policies alone no longer work; only principals named in the key policy can use the key. Separate key administrators (who manage the key) from key users (who encrypt and decrypt).",
        bullets: ["Key users: kms:Encrypt, kms:Decrypt, kms:GenerateDataKey", "Key admins: kms:Put*, kms:Enable*, kms:ScheduleKeyDeletion", "Automatic rotation keeps old material, so old data still decrypts", "Deletion waits 7 to 30 days; disable the key first to test impact"],
      },
      {
        heading: "Envelope encryption in one picture",
        body: "KMS can encrypt at most 4 KB directly, so services use envelope encryption. They ask KMS for a data key with GenerateDataKey. KMS returns the data key twice: once in plain form and once encrypted under your KMS key. The service encrypts the data locally with the plain data key, throws the plain copy away and stores the encrypted data key next to the data.\n\nTo read the data, the service sends the encrypted data key to KMS, which checks permissions and returns the plain data key. This is why reading a secret encrypted with a customer managed key needs kms:Decrypt: the permission check happens at that moment, for that caller. It also means disabling the key instantly blocks every future read, a useful emergency switch.",
        visual: {
          type: "flow",
          title: "Envelope encryption step by step",
          steps: [
            { label: "GenerateDataKey", detail: "KMS returns plain and encrypted data key" },
            { label: "Encrypt locally", detail: "Service encrypts the secret with the plain key" },
            { label: "Discard plain key", detail: "Only the encrypted data key is stored" },
            { label: "Decrypt request", detail: "Encrypted key goes back to KMS with caller identity" },
            { label: "Permission check", detail: "Key policy and IAM decide; data key returned or denied" },
          ],
        },
      },
      {
        heading: "Secrets Manager or Parameter Store",
        body: "Secrets Manager stores values up to 64 KB, keeps versions with staging labels, supports managed rotation, resource policies for cross-account access and replication to other Regions. It charges per secret per month and per API call. Services such as Amazon RDS can manage a database's master password in Secrets Manager for you.\n\nParameter Store has standard parameters (free, up to 4 KB, up to 10,000 per Region) and advanced parameters (paid, up to 8 KB, with policies such as expiry). It organises values in paths such as /prod/files/api-url, which makes IAM permissions by path easy. It has no built-in rotation. A common split is configuration and low-risk values in Parameter Store, and anything that must rotate in Secrets Manager.\n\nIn Lambda, the AWS Parameters and Secrets Lambda Extension caches values locally, which cuts both latency and API cost.",
        bullets: ["Need rotation: Secrets Manager", "Plain config or feature flags: Parameter Store String", "Small encrypted value, no rotation: SecureString", "Cache values; do not call the store on every request"],
      },
      {
        heading: "Rotation without downtime",
        body: "A rotation Lambda runs four steps. createSecret makes a new value and stores it with the AWSPENDING label. setSecret applies it to the database or service. testSecret logs in with it. finishSecret moves AWSCURRENT to the new version, and the old one gets AWSPREVIOUS. If a step fails, AWSCURRENT stays on the old version and clients keep working.\n\nThe risky part is clients that hold the old password. The single-user strategy changes one user's password, so a long-lived connection pool may break when it reconnects with a stale cached value. The alternating-users strategy keeps two database users and switches between them, so the previous credentials still work until the next rotation. Either way, clients should re-fetch the secret when a login fails.\n\nYou set a schedule with rotation rules, such as every 30 days, and can trigger rotation at once with rotate-secret.",
        bullets: ["AWSPENDING: being created and tested", "AWSCURRENT: what clients should use", "AWSPREVIOUS: the last good version, for rollback", "Retry with a fresh fetch on authentication errors"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Secrets Manager and Parameter Store",
        columns: [
          { title: "Secrets Manager", points: ["Per-secret monthly charge", "Values up to 64 KB", "Managed rotation with Lambda", "Versions with staging labels", "Cross-account and multi-Region"] },
          { title: "Parameter Store", points: ["Standard parameters free", "4 KB standard, 8 KB advanced", "No built-in rotation", "Hierarchical paths", "SecureString uses KMS"] },
        ],
      },
    ],
    examples: [
      {
        title: "Debugging an AccessDenied on a secret",
        explanation: "The worker logs AccessDeniedException when it calls GetSecretValue for lab/db. Step 1: read the message. If it names kms:Decrypt, the store allowed the call but KMS refused. Step 2: check the secret's key with describe-secret; it shows KmsKeyId alias/lab-secrets, a customer managed key. Step 3: read the key policy. The default account statement is there, so IAM can grant use. Step 4: add kms:Decrypt on that key ARN to the worker's role policy. Expected evidence: the next invocation reads the secret and CloudTrail shows a successful Decrypt by the worker role.",
        code: {
          lang: "bash",
          code: "aws secretsmanager describe-secret --secret-id lab/db \\\n  --query KmsKeyId\naws kms get-key-policy --key-id alias/lab-secrets \\\n  --policy-name default --output text\n# Add to the worker role policy:\n# {\"Effect\":\"Allow\",\"Action\":\"kms:Decrypt\",\n#  \"Resource\":\"arn:aws:kms:eu-west-1:111122223333:key/<key-id>\"}",
        },
      },
      {
        title: "Reading a secret safely from Python",
        explanation: "The worker reads the secret once per cold start and keeps it in memory, instead of on every message. If the database rejects the password, it fetches again, because rotation may have just changed it. This keeps API calls low and survives rotation. Prerequisites: boto3, a role with secretsmanager:GetSecretValue on the secret and kms:Decrypt on its key.",
        code: {
          lang: "python",
          code: "import json, boto3\n\nsm = boto3.client(\"secretsmanager\")\n_cache = None\n\ndef db_credentials(refresh: bool = False) -> dict:\n    global _cache\n    if _cache is None or refresh:\n        value = sm.get_secret_value(SecretId=\"lab/db\")[\"SecretString\"]\n        _cache = json.loads(value)\n    return _cache\n\n# On a login failure: creds = db_credentials(refresh=True)",
        },
      },
    ],
    cheatSheet: [
      "Every KMS key has exactly one key policy; IAM only works if the key policy trusts the account",
      "Reading a secret under a customer managed key needs kms:Decrypt as well",
      "KMS key deletion waiting period: 7 to 30 days (default 30); disable first",
      "Staging labels: AWSPENDING, AWSCURRENT, AWSPREVIOUS",
      "Rotation steps: createSecret, setSecret, testSecret, finishSecret",
      "aws ssm get-parameter --name /lab/token --with-decryption",
      "Standard parameters: free, 4 KB; advanced: paid, 8 KB, policies",
    ],
    quiz: [
      {
        q: "An admin with AdministratorAccess cannot decrypt with a KMS key. What is the most likely cause?",
        options: ["KMS is down in the Region", "The key policy does not trust the account or the admin", "The admin needs MFA for every KMS call", "The key is an AWS managed key"],
        answer: 1,
        why: "IAM permissions only apply to a KMS key when its key policy allows the account to delegate through IAM.",
      },
      {
        q: "Which store gives managed rotation of a database password?",
        options: ["Parameter Store standard parameter", "S3 with SSE-KMS", "Secrets Manager", "Lambda environment variables"],
        answer: 2,
        why: "Secrets Manager runs rotation through a Lambda function or the owning service.",
      },
      {
        q: "During rotation, which label do clients read by default?",
        options: ["AWSCURRENT", "AWSPENDING", "AWSPREVIOUS", "LATEST"],
        answer: 0,
        why: "GetSecretValue returns the AWSCURRENT version unless you ask for another stage or version.",
      },
      {
        q: "Why do services use envelope encryption with KMS?",
        options: ["KMS keys expire after one day", "It avoids paying for KMS", "It makes keys visible to the application", "KMS encrypts at most 4 KB directly and large data is encrypted locally with a data key"],
        answer: 3,
        why: "A data key encrypts the bulk data locally; KMS only protects the small data key.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Store a placeholder API URL in Parameter Store as a String and a placeholder token as a SecureString, then read both back.",
        hint: "SecureString needs --with-decryption on read.",
        solution: "aws ssm put-parameter --name /lab/api-url --type String \\\n  --value https://api.example.com\naws ssm put-parameter --name /lab/token --type SecureString \\\n  --value example-token\naws ssm get-parameter --name /lab/token --with-decryption \\\n  --query Parameter.Value --output text\n# Cleanup: aws ssm delete-parameters --names /lab/api-url /lab/token",
      },
      {
        level: "medium",
        task: "Create a customer managed key with an alias, create a secret encrypted with it, and show that a role without kms:Decrypt cannot read the secret.",
        hint: "Give the test role only secretsmanager:GetSecretValue first, then add kms:Decrypt and try again.",
        solution: "KEY=$(aws kms create-key --query KeyMetadata.KeyId --output text)\naws kms create-alias --alias-name alias/lab-secrets --target-key-id $KEY\naws secretsmanager create-secret --name lab/db --kms-key-id alias/lab-secrets \\\n  --secret-string '{\"password\":\"example-only\"}'\n# As the test role: get-secret-value -> AccessDeniedException (kms)\n# Add kms:Decrypt on the key ARN -> call succeeds\n# Cleanup: delete-secret --force-delete-without-recovery,\n#          kms schedule-key-deletion --pending-window-in-days 7",
      },
      {
        level: "hard",
        task: "Design zero-downtime rotation for the worker's database password. Choose single-user or alternating users, and describe what the worker does when a login fails.",
        hint: "Think about connections opened before rotation and cached values in warm Lambda environments.",
        solution: "Strategy: alternating users (app_a, app_b) so old creds stay valid\nuntil the next rotation.\nSchedule: rotation rules every 30 days; alarm on rotation failure.\nWorker: cache secret per environment; on auth error, refetch\nAWSCURRENT once and retry; then fail the message to the DLQ.\nTest: rotate-secret in staging while sending load; expect zero\nfailed messages and a new AWSCURRENT version.\nRollback: move AWSCURRENT back to the AWSPREVIOUS version.",
      },
    ],
    faq: [
      {
        q: "Is it safe to put secrets in Lambda environment variables?",
        a: "They are encrypted at rest, but anyone who can view the function configuration can read them, and changing one means updating the function. A secret store with IAM access and rotation is safer.",
      },
      {
        q: "Does KMS key rotation re-encrypt my old data?",
        a: "No. Automatic rotation adds new key material for new encryptions and keeps the old material so existing data still decrypts. The key ID and ARN stay the same.",
      },
      {
        q: "Can I practise this without an AWS bill?",
        a: "Parameter Store standard parameters are free. For KMS and Secrets Manager, a local emulator such as LocalStack, or the moto library in Python tests, lets you rehearse the calls offline.",
      },
    ],
  },

  "aws-service-operations/aws-security-posture-services": {
    plain: [
      "Detective services watch your account and report problems as findings. Each finding says what was seen, which resource is involved and how serious it looks. They do not fix anything themselves. Your job is to read the findings, decide which matter most and fix those first.",
      "GuardDuty watches activity. It reads CloudTrail events, network flow data and DNS lookups and flags things like a role being used from an unusual country, or an instance talking to a known bad address. Inspector looks for known weaknesses in software on EC2 instances, in container images and in Lambda functions.",
      "Macie looks inside S3 for sensitive data such as names, credit card numbers or keys, and reports buckets that are public or shared. Security Hub CSPM (the service long known as Security Hub) runs best-practice checks across your account and collects findings from the other services into one list.",
      "Lots of findings arrive at once, so you need a way to rank them. Ask three questions for each: how bad is it, can an attacker reach it, and what data could they get? A critical flaw on an internet-facing server with customer data comes first. A low finding on an internal test box can wait.",
    ],
    deepDive: [
      {
        heading: "GuardDuty: threat detection",
        body: "GuardDuty analyses foundational sources on its own: CloudTrail management events, VPC Flow Logs and Route 53 Resolver DNS query logs. You do not need to turn those logs on yourself, and GuardDuty does not change your resources. Optional protection plans add more coverage: S3 Protection for object access, EKS Protection, Runtime Monitoring with an agent, Malware Protection for EC2 volumes and S3 uploads, RDS Protection for login activity and Lambda Protection for function network activity.\n\nA finding type reads like a sentence: ThreatPurpose:ResourceType/ThreatFamily. UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration.OutsideAWS means instance role credentials were used from outside AWS, which is serious. Each finding has a numeric severity mapped to a label from low upward. Findings go to EventBridge, so you can alert or start automated containment.",
        bullets: ["Enable per Region; use a delegated admin account in an organisation", "Practise with create-sample-findings", "Suppression rules hide known, expected behaviour", "Typical containment: revoke sessions, isolate the instance, snapshot for forensics"],
      },
      {
        heading: "Inspector and Macie: weaknesses and sensitive data",
        body: "Amazon Inspector scans EC2 instances, container images in ECR and Lambda functions for known vulnerabilities, listed as CVEs. It scans again when a new CVE is published or the software changes. Each finding gets an Inspector score that adjusts the base severity using context such as network reachability, so the same CVE can rank higher on an exposed instance.\n\nAmazon Macie inventories your S3 buckets and reports their security posture, such as public access or sharing with other accounts. It finds sensitive data with managed data identifiers (common types like credit card numbers and credentials) and custom identifiers you define with a pattern. Automated sensitive data discovery samples objects across buckets; discovery jobs scan chosen buckets in depth. Because Macie charges by data inspected, start with sampling and target jobs where risk is highest.",
        bullets: ["Inspector fix: patch, rebuild the image, update the package", "Macie fix: block public access, move or delete data, tighten the bucket policy", "Both send findings to EventBridge and Security Hub CSPM"],
      },
      {
        heading: "Security Hub CSPM: one place for posture",
        body: "Security Hub CSPM runs controls from standards such as AWS Foundational Security Best Practices, CIS AWS Foundations Benchmark, PCI DSS and NIST. Most controls use service-linked AWS Config rules, so Config must be recording for them to work. It also receives findings from GuardDuty, Inspector, Macie and partner tools, and normalises them into the AWS Security Finding Format (ASFF).\n\nUse a single administrator account and an aggregation Region to see every account and Region in one view. Each finding has a workflow status: NEW, NOTIFIED, SUPPRESSED or RESOLVED. Automation rules can change severity or suppress findings that match criteria, and EventBridge can send findings to a ticket system.\n\nAWS has also released a newer AWS Security Hub that correlates signals into exposure findings and uses the OCSF format. Check which one your organisation uses before building automation, because the formats differ.",
        visual: {
          type: "flow",
          title: "From finding to fix",
          steps: [
            { label: "Collect", detail: "GuardDuty, Inspector, Macie into Security Hub CSPM" },
            { label: "Filter", detail: "Suppress expected findings with clear rules" },
            { label: "Rank", detail: "Severity, exposure, data sensitivity" },
            { label: "Assign", detail: "Ticket with owner and due date" },
            { label: "Fix and verify", detail: "Finding moves to RESOLVED after re-check" },
          ],
        },
      },
      {
        heading: "Prioritising a remediation list",
        body: "Severity alone gives a poor order. A practical score combines four factors: severity of the issue, exposure (internet-facing or internal), sensitivity of reachable data, and whether there is evidence of active abuse. Active abuse, such as a GuardDuty finding of credentials used outside AWS, always goes to the top and is handled as an incident, not a backlog item.\n\nGroup findings by root cause. Fifty Inspector findings may come from one outdated base image; rebuilding that image closes all of them. Twenty failed controls may come from one IaC module; fixing the module stops new ones.\n\nSet targets by priority, for example: incidents now, critical exposed issues within 2 days, high within 2 weeks, the rest in normal sprints. Track the count of open findings over time as a simple health metric.",
        bullets: ["Active threat: incident response, now", "Critical and exposed: days", "High or sensitive data: weeks", "Fix the source (image, module), not each copy"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Where each finding comes from",
        columns: [
          { title: "Behaviour signals", points: ["GuardDuty", "Something is happening now", "Credentials used oddly", "Calls to bad domains"] },
          { title: "Weakness signals", points: ["Inspector and Security Hub CSPM", "Something could be exploited", "Unpatched CVEs", "Risky settings such as public buckets"] },
          { title: "Data signals", points: ["Macie", "What is at stake", "Personal or card data in S3", "Who can reach the bucket"] },
        ],
      },
    ],
    examples: [
      {
        title: "Ranking five findings in the file-processing account",
        explanation: "The list has: A) GuardDuty, credentials of the worker role used outside AWS; B) Inspector, critical CVE in a library in the public API container; C) Macie, uploads bucket has files with personal data and is not public; D) Security Hub CSPM control, S3 access logging disabled on a log bucket; E) Inspector, medium CVE on an internal build instance. Order: A first, as an incident (rotate and revoke the role sessions, find the leak). B second: critical and internet-facing; rebuild the image. C third: sensitive data, so confirm encryption and tight access, and add a lifecycle rule. E and D go into the normal backlog.",
      },
      {
        title: "Practising triage with sample findings",
        explanation: "Prerequisites: a lab account; GuardDuty has a 30-day free trial, then charges by data analysed. Step 1: enable GuardDuty in one Region. Step 2: create sample findings. Step 3: list them and read one; sample findings carry a sample flag in their details. Step 4: write a short triage note: what it means, affected resource, priority, first action. Cleanup: archive the samples and disable GuardDuty if you do not want charges after the trial.",
        code: {
          lang: "bash",
          code: "aws guardduty create-detector --enable\nDET=$(aws guardduty list-detectors --query 'DetectorIds[0]' --output text)\naws guardduty create-sample-findings --detector-id $DET\nIDS=$(aws guardduty list-findings --detector-id $DET \\\n  --max-results 3 --query 'FindingIds' --output text)\naws guardduty get-findings --detector-id $DET --finding-ids $IDS \\\n  --query 'Findings[].[Type,Severity]' --output table\n# Cleanup: aws guardduty delete-detector --detector-id $DET",
        },
      },
    ],
    cheatSheet: [
      "GuardDuty = threats, Inspector = CVEs, Macie = sensitive S3 data, Security Hub CSPM = controls plus aggregation",
      "GuardDuty reads CloudTrail, VPC flow and DNS data itself; no log setup needed",
      "Security Hub CSPM needs AWS Config recording for most controls",
      "Rank by severity x exposure x data sensitivity; active abuse is an incident",
      "Fix the root cause (base image, IaC module) to close many findings at once",
      "Use a delegated administrator account to see all accounts in an organisation",
    ],
    quiz: [
      {
        q: "Which service reports that an instance is calling a known cryptocurrency mining domain?",
        options: ["Amazon Inspector", "Amazon Macie", "AWS Config", "Amazon GuardDuty"],
        answer: 3,
        why: "GuardDuty analyses DNS and network activity for threat behaviour.",
      },
      {
        q: "Most Security Hub CSPM controls show no results. What should you check first?",
        options: ["That AWS Config is recording resources", "That Macie is enabled", "That CloudTrail data events are on", "That Inspector has scanned EC2"],
        answer: 0,
        why: "Security Hub CSPM uses service-linked Config rules for most controls.",
      },
      {
        q: "Forty Inspector findings share the same base container image. What is the best fix?",
        options: ["Suppress them all", "Patch each running task by hand", "Rebuild from an updated base image and redeploy", "Disable Inspector for ECR"],
        answer: 2,
        why: "Fixing the shared source closes every finding and stops new ones.",
      },
      {
        q: "Which finding should be handled as an incident rather than a backlog item?",
        options: ["S3 access logging disabled", "Role credentials used from outside AWS", "Medium CVE on an internal host", "Bucket without a lifecycle rule"],
        answer: 1,
        why: "It is evidence of possible active abuse, so containment comes first.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Match each problem to a service: unpatched OpenSSL in a container image; passport scans in a bucket; login to RDS from an unusual source; security group open to the world on port 22.",
        hint: "Think behaviour, weakness or data.",
        solution: "OpenSSL CVE in image -> Amazon Inspector\nPassport scans in S3 -> Amazon Macie\nUnusual RDS login -> GuardDuty RDS Protection\nPort 22 open to 0.0.0.0/0 -> Security Hub CSPM control (FSBP)",
      },
      {
        level: "medium",
        task: "Write a suppression rule policy for a GuardDuty finding that is expected in your lab (for example port probes on a honeypot instance tagged role=honeypot). Explain why it is safe.",
        hint: "Narrow the rule by finding type and a resource tag, never by type alone.",
        solution: "Filter name: honeypot-port-probes, action: ARCHIVE\nCriteria: type = Recon:EC2/PortProbeUnprotectedPort\n  AND resource.instanceDetails.tags.value = honeypot\nWhy safe: limited to one finding type on instances deliberately\nexposed; any other instance or finding type still alerts.\nReview the rule every quarter.",
      },
      {
        level: "hard",
        task: "Design an automated response: when GuardDuty reports instance credential exfiltration for the worker role, contain it within minutes and notify on-call.",
        hint: "EventBridge rule on the finding type, then a Lambda or Step Functions workflow.",
        solution: "EventBridge rule: source aws.guardduty, detail.type prefix\n  UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration\nTarget: Step Functions workflow\n 1. Attach a deny-all policy with aws:TokenIssueTime condition\n    (revokes older sessions) to the role\n 2. Notify on-call through SNS with the finding link\n 3. Snapshot affected volumes for forensics\nTest with a sample finding in the lab; record timing evidence.",
      },
    ],
    faq: [
      {
        q: "Do I need all four services?",
        a: "Not on day one. GuardDuty and Security Hub CSPM give the widest coverage for the effort; add Inspector when you run instances, containers or functions, and Macie when S3 holds personal or regulated data.",
      },
      {
        q: "Are these services free?",
        a: "Each has a free trial, often 30 days, then charges based on usage such as events analysed, resources scanned or data inspected. Check the usage page in each console before the trial ends.",
      },
      {
        q: "Will GuardDuty slow down my workload?",
        a: "No for the foundational sources: it reads copies of logs independently. Runtime Monitoring uses an agent, which has a small footprint on the host.",
      },
    ],
  },

  "aws-service-operations/aws-finops-in-practice": {
    plain: [
      "Cloud bills grow quietly. A forgotten test server, logs kept forever or traffic through a NAT gateway can each add a surprising amount. FinOps is the practice of making cost visible to the people who build and run the service, so they can make sensible trade-offs, just as they do with speed and reliability.",
      "The first step is knowing who spent what. Tags are labels such as project=files or env=prod that you put on resources. Once you activate them as cost allocation tags in the Billing console, Cost Explorer can split the bill by project, team or environment.",
      "The second step is catching surprises early. AWS Budgets sends an alert when actual or forecast spend crosses a limit. Cost Anomaly Detection learns what normal looks like for a service or tag and tells you when spend jumps, even if you are still under budget.",
      "The third step is paying less for the same work: delete what is idle, shrink what is too big, scale with demand, and for the steady baseline buy a commitment such as a Savings Plan, which gives a lower rate in return for promising a set spend per hour for one or three years.",
    ],
    deepDive: [
      {
        heading: "Tags and Cost Explorer",
        body: "Pick a small tag set and enforce it: project, env and owner are enough to start. Apply tags in your IaC so every resource gets them, and use tag policies in AWS Organizations to standardise spelling. User-defined tags must be activated as cost allocation tags in Billing and Cost Management; they can take up to 24 hours to appear. Billing also lets you request a backfill of tag data for past months, but untagged resources stay untagged.\n\nCost Explorer shows the last 13 months by default and a forecast. Group by service, then by usage type to see what really drives the cost: for example NatGateway-Bytes, TimedStorage-ByteHrs or DataProcessing-Bytes. Filter by the project tag to see one workload. Remember that some costs, like data transfer, cannot be tagged and land in the untagged bucket.",
        bullets: ["Activate tags before you need the report", "Group by usage type to find the real driver", "Cost categories group accounts and tags into business views", "The Cost Explorer API charges per request"],
      },
      {
        heading: "Budgets and anomaly detection",
        body: "Budgets compare spend to a number you choose. Set alerts at actual and forecasted thresholds, for example 80 percent forecast and 100 percent actual, and send them to email or an SNS topic. Budget actions can apply an IAM policy or stop instances when a limit is crossed, which suits sandbox accounts.\n\nCost Anomaly Detection uses machine learning to learn normal spend patterns. You create a monitor, for example for all AWS services or for one cost allocation tag, and an alert subscription with a threshold in dollars or percent. Alerts arrive individually or as daily or weekly summaries, and each anomaly shows the likely root cause: the service, account, Region and usage type. The feature itself has no charge.\n\nBudgets catch slow growth past a limit; anomaly detection catches sudden jumps well below it. Use both.",
        visual: {
          type: "compare",
          title: "Budgets and anomaly detection",
          columns: [
            { title: "AWS Budgets", points: ["You set a fixed limit", "Alerts on actual or forecast", "Good for sandbox caps", "Can trigger budget actions"] },
            { title: "Cost Anomaly Detection", points: ["Learns normal patterns", "Alerts on unusual jumps", "Shows likely root cause", "No charge for the feature"] },
          ],
        },
      },
      {
        heading: "Hidden costs in a running workload",
        body: "NAT gateways charge per hour and per GB processed. A private Lambda or container that downloads from S3 through NAT pays for every byte; an S3 or DynamoDB gateway endpoint carries that traffic at no charge. CloudWatch Logs charges for ingestion and storage, and log groups never expire by default, so set retention and avoid debug logging in production. Public IPv4 addresses are charged per hour, including idle Elastic IPs.\n\nIdle resources are the classic waste: load balancers with no targets, unattached EBS volumes, old snapshots, stopped instances with large disks, and forgotten dev environments. Over-provisioned resources are the next: instances at 5 percent CPU, Lambda functions with far more memory than they use. AWS Compute Optimizer gives right-sizing recommendations for EC2, Auto Scaling groups, EBS, Lambda and more.\n\nFinally, scale with demand: queue-based scaling for workers, schedules that turn off non-production environments at night.",
        bullets: ["NAT data processing: use gateway endpoints for S3 and DynamoDB", "Logs: set retention, sample debug logs", "Idle: load balancers, EBS volumes, snapshots, Elastic IPs", "Right-size with Compute Optimizer, then re-check"],
      },
      {
        heading: "Commitments versus on demand",
        body: "On demand is flexible: you pay only for what runs. Commitments trade flexibility for a lower rate. Compute Savings Plans apply to EC2, Fargate and Lambda in any Region and instance family. EC2 Instance Savings Plans give a deeper discount but lock to one instance family in one Region. SageMaker AI Savings Plans cover SageMaker usage. You commit to a dollar amount per hour for 1 or 3 years, paid all upfront, partially upfront or with no upfront payment.\n\nThe rule of thumb: commit only to the baseline you are confident will run for the whole term, after right-sizing. Look at the lowest hourly spend over recent months, not the average. Leave spikes and experiments on demand, and use Spot for interruptible batch work. The Billing console shows Savings Plans recommendations, utilisation and coverage so you can see whether the commitment is fully used.",
        bullets: ["Right-size first, commit second", "Commit to the floor, not the average", "Track utilisation (is it used?) and coverage (how much is covered?)", "Spot suits retryable batch jobs"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Layers of a workload's spend",
        layers: [
          { label: "Spikes", detail: "Batch runs, launches: on demand or Spot" },
          { label: "Daily variation", detail: "Scale with demand; on demand" },
          { label: "Steady baseline", detail: "Runs 24/7: candidate for Savings Plans" },
          { label: "Waste", detail: "Idle and oversized: remove before anything else" },
        ],
      },
    ],
    examples: [
      {
        title: "Finding why the lab bill doubled",
        explanation: "The files project cost 40 USD last month and 85 USD this month. Step 1: Cost Explorer, filter project=files, group by service. EC2-Other grew most. Step 2: group by usage type: NatGateway-Bytes went from 20 GB to 900 GB. Step 3: check the worker; a new feature downloads every source file from S3 through the NAT gateway. Step 4: add an S3 gateway endpoint to the private route tables. Expected evidence: NatGateway-Bytes falls within a day or two, and the worker still works. Rollback: remove the endpoint route if anything breaks.",
        code: {
          lang: "bash",
          code: "aws ec2 create-vpc-endpoint --vpc-id vpc-0abc1234 \\\n  --vpc-endpoint-type Gateway \\\n  --service-name com.amazonaws.eu-west-1.s3 \\\n  --route-table-ids rtb-0private1 rtb-0private2",
        },
      },
      {
        title: "Comparing a Savings Plan with on demand (illustrative rates)",
        explanation: "Workload A runs 24/7 with a steady 1.00 USD per hour of Fargate on demand. Workload B is a nightly batch, 4 hours a day at 3.00 USD per hour. Assume a 1-year Compute Savings Plan gives a 30 percent discount (rates are made up for the exercise). For A, commit 0.70 USD per hour: it covers the full 1.00 USD of on-demand usage, saving about 0.30 x 8,760 = 2,628 USD a year. For B, a commitment would sit unused 20 hours a day, so keep it on demand or move it to Spot. Commit to the floor (A), not the peak.",
      },
    ],
    cheatSheet: [
      "Activate user-defined tags as cost allocation tags; allow up to 24 hours",
      "Group by usage type to see drivers such as NatGateway-Bytes",
      "Budgets = fixed limits; Cost Anomaly Detection = unusual jumps, no charge",
      "S3 and DynamoDB gateway endpoints avoid NAT data processing charges",
      "Set log retention; log groups never expire by default",
      "Compute Savings Plans cover EC2, Fargate and Lambda across Regions",
      "Right-size first, then commit to the lowest steady hourly spend",
    ],
    quiz: [
      {
        q: "Your Cost Explorer report shows most spend under EC2-Other with usage type NatGateway-Bytes. What is a likely fix?",
        options: ["Buy an EC2 Instance Savings Plan", "Turn off Cost Explorer", "Add a gateway endpoint for S3 or DynamoDB", "Increase Lambda memory"],
        answer: 2,
        why: "Traffic to S3 or DynamoDB through NAT is charged per GB; gateway endpoints carry it without that charge.",
      },
      {
        q: "Which tool alerts you to a sudden spend jump even when you are under budget?",
        options: ["Cost Anomaly Detection", "AWS Budgets", "Compute Optimizer", "Trusted Advisor"],
        answer: 0,
        why: "It learns normal patterns and flags unusual increases regardless of a fixed limit.",
      },
      {
        q: "How much should you commit with a Savings Plan?",
        options: ["Your peak hourly spend", "Your average hourly spend", "Twice your current spend", "Your steady minimum after right-sizing"],
        answer: 3,
        why: "Committing to the floor keeps the plan fully used while spikes stay on demand.",
      },
      {
        q: "Which Savings Plan type also covers AWS Lambda?",
        options: ["EC2 Instance Savings Plans", "Compute Savings Plans", "SageMaker AI Savings Plans", "Reserved Instances"],
        answer: 1,
        why: "Compute Savings Plans apply to EC2, Fargate and Lambda usage.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a monthly cost budget of 10 USD for your sandbox account with an email alert at 80 percent of forecast spend.",
        hint: "Use the Budgets console or aws budgets create-budget with a notification.",
        solution: "Console: Billing and Cost Management > Budgets > Create budget\nType: Cost budget, monthly, amount 10 USD\nAlert: Forecasted, threshold 80%, email you@example.com\nEvidence: budget listed with status OK and one alert configured",
      },
      {
        level: "medium",
        task: "Find the top three usage types for one project tag last month with the CLI.",
        hint: "Filter on the tag and group by USAGE_TYPE.",
        solution: "aws ce get-cost-and-usage \\\n  --time-period Start=2026-11-01,End=2026-12-01 \\\n  --granularity MONTHLY --metrics UnblendedCost \\\n  --filter '{\"Tags\":{\"Key\":\"project\",\"Values\":[\"files\"]}}' \\\n  --group-by Type=DIMENSION,Key=USAGE_TYPE \\\n  --query 'ResultsByTime[0].Groups[].[Keys[0],Metrics.UnblendedCost.Amount]' \\\n  --output text | sort -k2 -nr | head -3",
      },
      {
        level: "hard",
        task: "Write a cost review for the file-processing service: list five likely cost drivers, the metric or report that shows each, and one action for each.",
        hint: "Include NAT, logs, idle resources, right-sizing and commitments.",
        solution: "1 NAT bytes | usage type NatGateway-Bytes | S3/DynamoDB endpoints\n2 Log storage | CloudWatch Logs stored bytes | 14-30 day retention\n3 Idle LB/EBS | Cost Explorer by resource, Trusted Advisor | delete\n4 Oversized Lambda | Compute Optimizer | lower memory, retest\n5 Steady Fargate | lowest hourly spend over 3 months | Compute SP\nAlso: anomaly monitor on project=files, budget alert at 80% forecast",
      },
    ],
    faq: [
      {
        q: "Why does my tag not show in Cost Explorer?",
        a: "User-defined tags must be activated as cost allocation tags in the Billing console, and data can take up to 24 hours to appear. Costs from before tagging stay untagged unless you request a backfill.",
      },
      {
        q: "Is Cost Explorer free?",
        a: "Viewing Cost Explorer in the console has no charge. API requests through the CLI or SDKs are billed per request, so cache results in scripts.",
      },
      {
        q: "Savings Plans or Reserved Instances?",
        a: "For compute, Savings Plans are simpler and more flexible. Reserved Instances still matter for services that Savings Plans do not cover, such as some database services.",
      },
    ],
  },
};

export default extra;
