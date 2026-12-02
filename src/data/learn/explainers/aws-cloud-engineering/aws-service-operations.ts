import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-service-operations/aws-cloudwatch-cloudtrail-config": {
    summary:
      "CloudWatch, CloudTrail and AWS Config answer three different questions during an incident. CloudWatch shows how the service behaved (metrics, logs and traces), CloudTrail shows who called which AWS API and when, and Config shows how a resource's settings changed over time. Used together on one timeline, they turn a vague outage into a clear story with a cause.",
    analogy:
      "CloudWatch is the patient's heart monitor, CloudTrail is the visitor log at the ward door, and Config is the before-and-after photos of the room.",
    visuals: [
      {
        type: "compare",
        title: "Three tools, three questions",
        columns: [
          { title: "CloudWatch", points: ["How is the service behaving?", "Metrics, logs, alarms and traces", "Seconds to minutes of delay", "Retention you choose per log group"] },
          { title: "CloudTrail", points: ["Who called which API, and from where?", "Management events recorded by default", "Event history keeps 90 days", "A trail stores events longer in S3"] },
          { title: "AWS Config", points: ["What did this resource look like before?", "Configuration items per change", "Resource timeline and relationships", "Must be turned on and costs per item"] },
        ],
      },
      {
        type: "flow",
        title: "Investigating the synthetic incident",
        steps: [
          { label: "Alarm fires", detail: "Queue age rises above 5 minutes" },
          { label: "Metrics and logs", detail: "Worker errors start at 14:05 with AccessDenied" },
          { label: "CloudTrail", detail: "PutRolePolicy by the deploy role at 14:04" },
          { label: "Config", detail: "Role policy lost s3:GetObject" },
          { label: "Fix and prevent", detail: "Restore policy, add a test and an alarm" },
        ],
      },
    ],
    keyPoints: [
      "Start from the symptom in CloudWatch, then look for the change that caused it.",
      "CloudTrail answers who and when; Config answers what changed and what it looked like before.",
      "Event history is free for 90 days of management events; data events need a trail and cost extra.",
      "Write every finding on one timeline with UTC times, so tools with different delays line up.",
      "Finish each incident with an alarm or test that would have caught it earlier.",
    ],
    terms: [
      { term: "Metric", meaning: "A number measured over time, such as Lambda Errors per minute." },
      { term: "Logs Insights", meaning: "The CloudWatch query language for searching and counting log lines." },
      { term: "Management event", meaning: "A CloudTrail record of a control-plane call, such as creating or changing a resource." },
      { term: "Data event", meaning: "A CloudTrail record of data access, such as S3 GetObject; off by default." },
      { term: "Configuration item", meaning: "A Config snapshot of one resource's settings at one point in time." },
      { term: "Alarm", meaning: "A CloudWatch rule that changes state when a metric crosses a threshold." },
    ],
    example: {
      lang: "bash",
      code: "# Who changed IAM role policies in the last hour?\naws cloudtrail lookup-events \\\n  --lookup-attributes AttributeKey=EventName,AttributeValue=PutRolePolicy \\\n  --start-time \"$(date -u -d '-1 hour' +%FT%TZ)\" \\\n  --query 'Events[].[EventTime,Username,EventName]' --output table\n\n# What did the role look like before and after?\naws configservice get-resource-config-history \\\n  --resource-type AWS::IAM::Role --resource-id <role-id> --limit 2",
      caption: "lookup-events reads the free 90-day event history. Config needs its recorder turned on before the incident.",
    },
    pitfalls: [
      "Turning on Config after the incident: it cannot show history it never recorded.",
      "Searching CloudTrail in the wrong Region; most events are recorded in the Region where the call happened.",
      "Keeping logs forever by default; new log groups never expire unless you set retention.",
    ],
    check: [
      { q: "Which tool tells you which IAM principal deleted a bucket policy?", a: "CloudTrail, through the DeleteBucketPolicy management event and its userIdentity field." },
      { q: "Why might Config show nothing for a resource that clearly changed?", a: "The Config recorder was off, or it was not recording that resource type or Region." },
      { q: "What alarm would have caught the queue backlog earlier?", a: "An alarm on the SQS ApproximateAgeOfOldestMessage metric, for example above 300 seconds for 5 minutes." },
    ],
  },

  "aws-service-operations/aws-kms-and-secrets": {
    summary:
      "AWS KMS holds encryption keys and decides who may use them, while Secrets Manager and Parameter Store hold the values your code needs, such as database passwords and API keys. Every read of an encrypted secret depends on three things: the store's own permission, the IAM policy of the caller and the KMS key policy. Rotation replaces a secret on a schedule so a leaked value stops working.",
    analogy:
      "KMS is the locksmith who keeps the master keys, and Secrets Manager is the locked cabinet whose lock the locksmith controls.",
    visuals: [
      {
        type: "sequence",
        title: "A worker reads a database password",
        actors: ["Worker role", "Secrets Manager", "KMS"],
        messages: [
          { from: 0, to: 1, label: "GetSecretValue lab/db (IAM allows it)" },
          { from: 1, to: 2, label: "Decrypt the secret's data key for this caller" },
          { from: 2, to: 1, label: "Key policy and IAM allow kms:Decrypt: data key" },
          { from: 1, to: 0, label: "AWSCURRENT secret value" },
        ],
      },
    ],
    keyPoints: [
      "Every KMS key has exactly one key policy; IAM policies only count if the key policy allows the account to use IAM.",
      "Customer managed keys give you control of the policy, rotation and deletion; AWS managed keys do not.",
      "Secrets Manager adds rotation, versioning and cross-account sharing; Parameter Store is cheaper and good for config.",
      "Rotation keeps old and new versions side by side through staging labels, so clients can switch without downtime.",
      "Deleting a KMS key is final after a 7 to 30 day waiting period, so disable it first and watch for errors.",
    ],
    terms: [
      { term: "KMS key", meaning: "A logical key in KMS; the key material never leaves the service unencrypted." },
      { term: "Key policy", meaning: "The resource policy attached to a KMS key that says who may use and manage it." },
      { term: "Envelope encryption", meaning: "Encrypting data with a data key, then encrypting that data key with a KMS key." },
      { term: "SecureString", meaning: "A Parameter Store parameter encrypted with a KMS key." },
      { term: "Staging label", meaning: "A tag on a secret version, such as AWSCURRENT, AWSPENDING or AWSPREVIOUS." },
    ],
    example: {
      lang: "bash",
      code: "aws secretsmanager create-secret --name lab/db \\\n  --kms-key-id alias/lab-secrets \\\n  --secret-string '{\"username\":\"app\",\"password\":\"example-only\"}'\n\naws secretsmanager get-secret-value --secret-id lab/db \\\n  --query SecretString --output text\n\naws ssm put-parameter --name /lab/api-url --type String \\\n  --value https://api.example.com",
      caption: "Use placeholder values only. A secret encrypted with a customer managed key also needs kms:Decrypt for the reader.",
    },
    pitfalls: [
      "Granting secretsmanager:GetSecretValue but forgetting kms:Decrypt on the customer managed key.",
      "Rotating a single shared database user while long-lived connections still use the old password.",
      "Putting secrets in Lambda environment variables or in Git instead of reading them from a store.",
    ],
    check: [
      { q: "A role can call GetSecretValue but gets AccessDeniedException from KMS. What is missing?", a: "Permission to use the KMS key: kms:Decrypt in the role's IAM policy, allowed by the key policy." },
      { q: "When would you pick Parameter Store over Secrets Manager?", a: "For plain configuration or secrets that do not need managed rotation, where a free standard parameter is enough." },
      { q: "Which staging label marks the version clients should use?", a: "AWSCURRENT." },
    ],
  },

  "aws-service-operations/aws-security-posture-services": {
    summary:
      "AWS has four detective services that look at different risks. GuardDuty spots suspicious activity, Inspector finds software vulnerabilities, Macie finds sensitive data in S3, and Security Hub brings findings and best-practice checks into one place. A defender's job is to turn their many findings into a short, ordered list of fixes.",
    analogy:
      "GuardDuty is the burglar alarm, Inspector is the building inspector, Macie checks which drawers hold passports, and Security Hub is the front desk that collects every report.",
    visuals: [
      {
        type: "tree",
        title: "Which service looks at what",
        root: "Detective services",
        children: [
          { label: "GuardDuty", children: ["Threats and odd behaviour", "CloudTrail, VPC flow and DNS logs", "Optional S3, EKS, runtime and malware plans"] },
          { label: "Inspector", children: ["Known vulnerabilities (CVEs)", "EC2, ECR images and Lambda", "Network reachability"] },
          { label: "Macie", children: ["Sensitive data in S3", "Bucket security and access", "Managed and custom data identifiers"] },
          { label: "Security Hub CSPM", children: ["Best-practice controls", "Aggregates findings from the others", "Standards such as AWS FSBP and CIS"] },
        ],
      },
    ],
    keyPoints: [
      "GuardDuty needs no agents for its foundational sources and does not change your resources.",
      "Inspector scores each vulnerability, with extra weight when the resource is reachable from the internet.",
      "Macie charges by data inspected, so scope jobs to the buckets that matter.",
      "Security Hub CSPM uses AWS Config to run most of its controls, so Config must be recording.",
      "Prioritise by severity, exposure and data sensitivity together, not by severity alone.",
    ],
    terms: [
      { term: "Finding", meaning: "A record of one detected issue, with a type, severity and affected resource." },
      { term: "Finding type", meaning: "GuardDuty's name for what it saw, such as Recon:EC2/PortProbeUnprotectedPort." },
      { term: "CVE", meaning: "A public identifier for a known software vulnerability." },
      { term: "Control", meaning: "A Security Hub CSPM check of one best practice, such as S3 buckets blocking public access." },
      { term: "Suppression rule", meaning: "A filter that hides expected findings so real ones stand out." },
    ],
    example: {
      lang: "bash",
      code: "# Generate harmless sample findings in a lab account\nDET=$(aws guardduty list-detectors --query 'DetectorIds[0]' --output text)\naws guardduty create-sample-findings --detector-id \"$DET\" \\\n  --finding-types Recon:EC2/PortProbeUnprotectedPort\n\n# List finding IDs to inspect\naws guardduty list-findings --detector-id \"$DET\" --max-results 5",
      caption: "Sample findings are marked as samples, so you can practise triage without a real attack.",
    },
    pitfalls: [
      "Enabling every service in every Region without a plan, then ignoring thousands of findings.",
      "Treating a sample or expected finding as noise forever instead of writing a clear suppression rule.",
      "Forgetting that each service has a free trial (often 30 days) and then a usage-based monthly charge.",
    ],
    check: [
      { q: "Which service would tell you an ECR image contains a library with a known CVE?", a: "Amazon Inspector." },
      { q: "Which service would flag that a bucket holds files with credit card numbers?", a: "Amazon Macie." },
      { q: "Why rank an internet-facing critical CVE above an internal one?", a: "Because exposure makes it far more likely to be exploited, so the real risk is higher." },
    ],
  },

  "aws-service-operations/aws-finops-in-practice": {
    summary:
      "FinOps is the habit of looking at cloud spend as often as you look at errors. With cost allocation tags and Cost Explorer you can see what each service and team costs, anomaly detection warns you about surprises, and right-sizing plus commitments such as Savings Plans lower the steady part of the bill.",
    analogy:
      "Tags are labels on every receipt, Cost Explorer is the spreadsheet of receipts, and anomaly detection is the bank text that says your card was used somewhere odd.",
    visuals: [
      {
        type: "cycle",
        title: "The FinOps loop for one workload",
        steps: [
          { label: "Tag", detail: "project, env and owner on every resource" },
          { label: "See", detail: "Cost Explorer grouped by tag and service" },
          { label: "Alert", detail: "Budgets and anomaly detection" },
          { label: "Optimise", detail: "Delete idle, right-size, scale with demand" },
          { label: "Commit", detail: "Savings Plans for the steady baseline" },
        ],
      },
    ],
    keyPoints: [
      "User-defined tags only show in billing after you activate them as cost allocation tags.",
      "NAT gateway data processing, log ingestion and idle resources are common hidden costs.",
      "Gateway endpoints for S3 and DynamoDB carry traffic without NAT charges.",
      "Commit only to the usage you are sure of; keep spiky or short-lived load on demand.",
      "Compute Savings Plans apply to EC2, Fargate and Lambda, across Regions and instance families.",
    ],
    terms: [
      { term: "Cost allocation tag", meaning: "A resource tag activated in Billing so costs can be grouped by it." },
      { term: "Cost Explorer", meaning: "The AWS tool for charting and filtering past and forecast spend." },
      { term: "Cost anomaly detection", meaning: "A free feature that learns your normal spend and alerts on unusual jumps." },
      { term: "Right-sizing", meaning: "Matching instance or function size to the load it really handles." },
      { term: "Savings Plan", meaning: "A 1 or 3 year commitment to spend a set amount per hour in return for lower rates." },
    ],
    example: {
      lang: "bash",
      code: "aws ce get-cost-and-usage \\\n  --time-period Start=2026-11-01,End=2026-12-01 \\\n  --granularity MONTHLY --metrics UnblendedCost \\\n  --group-by Type=TAG,Key=project\n# Each Cost Explorer API request is billed (0.01 USD at the time of writing)",
      caption: "Group last month's spend by the project tag. The end date is exclusive.",
    },
    pitfalls: [
      "Buying a 3-year commitment for a workload that may be redesigned next quarter.",
      "Leaving a NAT gateway in a lab VPC that nobody uses; it charges every hour.",
      "Expecting new tags to label old costs automatically; plan tags before you deploy.",
    ],
    check: [
      { q: "You tagged resources with project=files but Cost Explorer cannot group by it. Why?", a: "The tag has not been activated as a cost allocation tag, or it was activated less than about a day ago." },
      { q: "Which cost often grows when a private Lambda reads from S3 through NAT?", a: "NAT gateway data processing charges; an S3 gateway endpoint avoids them." },
    ],
  },
};

export default explainers;
