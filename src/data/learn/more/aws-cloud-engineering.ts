import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const D = "https://docs.aws.amazon.com";

const path: LearningPath = {
  slug: "aws-cloud-engineering",
  title: "AWS Cloud Engineering",
  tagline: "Build, run and recover a real service on AWS, one lab at a time.",
  description:
    "Learn AWS hands-on by growing one sample file-processing service: uploads land in S3, events go through a queue to a worker, results go to a database, and everything is deployed with infrastructure as code. You will secure a sandbox account, compare runtime and data services, connect them privately, automate releases with GitHub Actions and short-lived credentials, observe and secure the service, and prove recovery and rollback. Modules 1–2 are for beginners, modules 3–7 are intermediate, and modules 8–12 cover advanced build and operations. You need basic command-line and Git skills; Linux Administration, Computer Networking and AWS Solutions Architect – Associate give deeper context, and Full DevOps with Python is a good follow-on. Every lab has a budget alert and a cleanup step, and higher-cost services have a local, Free Tier or design-only alternative.",
  level: "Beginner → Intermediate",
  category: "DevOps & Cloud",
  icon: "cloud",
  outcomes: [
    "Secure an AWS sandbox account with budgets, short-lived credentials and least-privilege roles",
    "Build an event-driven file-processing service with S3, SQS, Lambda and DynamoDB",
    "Compare EC2, containers and serverless, and choose managed data services for given constraints",
    "Automate infrastructure and releases with CloudFormation or CDK and GitHub Actions OIDC",
    "Observe, secure and cost-tune a workload with CloudWatch, CloudTrail and Config",
    "Demonstrate a restore, a replay and a release rollback with evidence",
  ],
  tools: ["AWS Management Console", "AWS CLI", "IAM Identity Center", "Amazon S3", "AWS Lambda", "Amazon ECS", "Amazon SQS", "Amazon EventBridge", "Amazon CloudWatch", "AWS CloudFormation", "AWS CDK", "GitHub Actions"],
  modules: [
    {
      key: "aws-sandbox",
      title: "Accounts and cloud foundations",
      summary: "Beginner. How AWS is laid out, a sandbox account with a safe sign-in and budget, and CLI access with temporary credentials. Prerequisite: basic command line and Git.",
      links: [L("Invicly: Linux Administration (RHCSA-style)", "/learn/paths/linux-administration/"), L("Invicly: Computer Networking", "/learn/paths/computer-networking/"), L("Getting started with AWS", `${D}/getting-started/`)],
      topics: [
        { key: "aws-cloud-engineering-map", title: "Find your way around AWS infrastructure and the console", hours: 2, goal: "Explain Regions, Availability Zones and edge locations, tell regional from global services, and split responsibility with AWS.", subtopics: ["Explain Regions and Availability Zones", "Place edge locations", "Tell regional, zonal and global services apart", "Split the shared responsibility model", "Switch Region in the console"], links: [L("AWS Regions", `${D}/global-infrastructure/latest/regions/aws-regions.html`), L("Shared responsibility model", "https://aws.amazon.com/compliance/shared-responsibility-model/")] },
        { key: "aws-sandbox-root-and-cost", title: "Lock down a new AWS account and cap lab costs", hours: 2.5, goal: "Secure the root user with MFA, sign in without it day to day, set a budget alert and prove a lab has been cleaned up.", subtopics: ["Add MFA to the root user", "Pick an admin sign-in path", "Create a budget with email alerts", "Tag lab resources for cost tracking", "Check cleanup with Tag Editor and billing"], links: [L("Root user best practices", `${D}/IAM/latest/UserGuide/root-user-best-practices.html`), L("Managing costs with AWS Budgets", `${D}/cost-management/latest/userguide/budgets-managing-costs.html`), L("AWS Free Tier", "https://aws.amazon.com/free/")] },
        { key: "aws-cli-sts-context", title: "AWS CLI profiles, temporary credentials and caller identity", hours: 2.5, goal: "Sign in to the CLI with IAM Identity Center, confirm who and where you are with STS, and explain how SDKs find credentials.", subtopics: ["Configure an SSO profile", "Run sts get-caller-identity", "Set and override the Region", "Follow the credential provider chain", "Avoid long-lived access keys"], links: [L("Configure the CLI with IAM Identity Center", `${D}/cli/latest/userguide/cli-configure-sso.html`), L("Credential provider chain", `${D}/sdkref/latest/guide/standardized-credentials.html`), L("GetCallerIdentity", `${D}/STS/latest/APIReference/API_GetCallerIdentity.html`)] },
      ],
    },
    {
      key: "aws-workload-access",
      title: "Identity and guardrails",
      summary: "Beginner. How IAM decides allow or deny, roles for people, workloads and CI, and account-level guardrails.",
      links: [L("IAM user guide", `${D}/IAM/latest/UserGuide/`)],
      topics: [
        { key: "aws-policy-walkthrough", title: "Trace an AWS request through IAM policy evaluation", hours: 3, goal: "Follow one request through identity, resource and session policies and explain an AccessDenied from its evidence.", subtopics: ["Order explicit deny, allow and implicit deny", "Combine identity and resource policies", "Read a role trust policy", "Apply session policies", "Read an AccessDenied message"], links: [L("Policy evaluation logic", `${D}/IAM/latest/UserGuide/reference_policies_evaluation-logic.html`), L("Troubleshoot access denied", `${D}/IAM/latest/UserGuide/troubleshoot_access-denied.html`)] },
        { key: "aws-human-and-workload-roles", title: "Separate access for people, workloads and CI on AWS", hours: 2.5, goal: "Give people permission sets, give services workload roles, give CI a federated role, and keep root for root-only tasks.", subtopics: ["Assign Identity Center permission sets", "Attach roles to Lambda, ECS and EC2", "Federate CI with OIDC", "List the root-only tasks", "Retire IAM users with access keys"], links: [L("Permission sets", `${D}/singlesignon/latest/userguide/permissionsetsconcept.html`), L("IAM roles", `${D}/IAM/latest/UserGuide/id_roles.html`), L("Tasks that require root", `${D}/IAM/latest/UserGuide/id_root-user.html`)] },
        { key: "aws-account-guardrails", title: "Grow from one sandbox to a multi-account landing zone", hours: 2.5, goal: "Explain how Organizations, SCPs and Control Tower turn one sandbox into a governed set of accounts.", subtopics: ["Group accounts in OUs", "Write a Region-restricting SCP", "Explain what SCPs never grant", "Set up a landing zone with Control Tower", "Plan sandbox, dev and prod accounts"], links: [L("Service control policies", `${D}/organizations/latest/userguide/orgs_manage_policies_scps.html`), L("What is AWS Control Tower", `${D}/controltower/latest/userguide/what-is-control-tower.html`)] },
      ],
    },
    {
      key: "aws-app-networking",
      title: "Connect private and public services",
      summary: "Intermediate. VPC traffic paths, private access to AWS APIs, and edge and hybrid connectivity.",
      links: [L("Invicly: Computer Networking", "/learn/paths/computer-networking/"), L("Amazon VPC user guide", `${D}/vpc/latest/userguide/`)],
      topics: [
        { key: "aws-vpc-traffic-path", title: "Follow a packet through public and private VPC subnets", hours: 3.5, goal: "Build or diagram a VPC with public and private subnets and trace traffic through routes, security groups, NACLs and NAT.", subtopics: ["Plan CIDR blocks and subnets", "Read route tables", "Compare security groups and NACLs", "Route egress through NAT", "Estimate NAT gateway cost"], links: [L("How Amazon VPC works", `${D}/vpc/latest/userguide/how-it-works.html`), L("NAT gateways", `${D}/vpc/latest/userguide/vpc-nat-gateway.html`), L("Security groups", `${D}/vpc/latest/userguide/vpc-security-groups.html`)] },
        { key: "aws-private-aws-apis", title: "Call AWS APIs privately with VPC endpoints", hours: 3, goal: "Choose gateway or interface endpoints and fix a private call broken by policy, routing, DNS or a security group.", subtopics: ["Add an S3 gateway endpoint", "Add an interface endpoint", "Turn on private DNS", "Write an endpoint policy", "Diagnose a failing private call"], links: [L("PrivateLink concepts", `${D}/vpc/latest/privatelink/concepts.html`), L("Gateway endpoints", `${D}/vpc/latest/privatelink/gateway-endpoints.html`)] },
        { key: "aws-edge-and-hybrid", title: "Choose load balancers, DNS, CDN and hybrid links on AWS", hours: 3, goal: "Trace traffic scenarios through ALB, NLB, Route 53, CloudFront, WAF, Transit Gateway, VPN and Direct Connect and pick one per case.", subtopics: ["Compare ALB and NLB", "Route with Route 53 policies", "Cache and protect with CloudFront and WAF", "Join VPCs with Transit Gateway", "Compare Site-to-Site VPN and Direct Connect"], links: [L("How Elastic Load Balancing works", `${D}/elasticloadbalancing/latest/userguide/how-elastic-load-balancing-works.html`), L("What is CloudFront", `${D}/AmazonCloudFront/latest/DeveloperGuide/Introduction.html`), L("What is Transit Gateway", `${D}/vpc/latest/tgw/what-is-transit-gateway.html`)] },
      ],
    },
    {
      key: "aws-runtime-platforms",
      title: "Compare EC2, containers and serverless",
      summary: "Intermediate. Running EC2 fleets, containers on ECS and Fargate, when EKS pays off, and a small Lambda API.",
      links: [L("Invicly: Kubernetes Administrator (CKA)", "/learn/paths/kubernetes-cka/"), L("Choosing an AWS container service", `${D}/decision-guides/latest/decision-guides/choosing-aws-container-service.html`)],
      topics: [
        { key: "aws-ec2-fleet-operation", title: "Run a self-healing EC2 fleet behind a load balancer", hours: 3.5, goal: "Launch instances from a template into an Auto Scaling group behind an ALB and reach them through Session Manager instead of SSH.", subtopics: ["Write a launch template", "Choose an AMI and EBS volume", "Create an Auto Scaling group", "Use ALB health checks", "Connect with Session Manager"], links: [L("Launch templates", `${D}/AWSEC2/latest/UserGuide/ec2-launch-templates.html`), L("What is EC2 Auto Scaling", `${D}/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html`), L("Session Manager", `${D}/systems-manager/latest/userguide/session-manager.html`)] },
        { key: "aws-ecs-fargate-practical", title: "Ship a container image to ECS on Fargate", hours: 3.5, goal: "Push an image to ECR and run it as an ECS service on Fargate with the right task and execution roles, logs and deployment settings.", subtopics: ["Push an image to ECR", "Write a task definition", "Separate task and execution roles", "Send logs to CloudWatch", "Watch a rolling deployment"], links: [L("Push an image to ECR", `${D}/AmazonECR/latest/userguide/docker-push-ecr-image.html`), L("Fargate for ECS", `${D}/AmazonECS/latest/developerguide/AWS_Fargate.html`), L("Task IAM roles", `${D}/AmazonECS/latest/developerguide/task-iam-roles.html`)] },
        { key: "aws-eks-or-ecs", title: "Decide between EKS and ECS for a container workload", hours: 2.5, goal: "Compare EKS, ECS and their compute options on operations, workload identity and scaling, and say when the extra control is worth it.", subtopics: ["Compare cluster operations work", "Compare Fargate, EC2 and managed nodes", "Map task roles to EKS Pod Identity", "Compare scaling models", "Decide for a given team"], links: [L("What is Amazon EKS", `${D}/eks/latest/userguide/what-is-eks.html`), L("EKS Pod Identity", `${D}/eks/latest/userguide/pod-identities.html`)] },
        { key: "aws-lambda-api-gateway-lab", title: "Build a small HTTP API with Lambda and API Gateway", hours: 3, goal: "Deploy a Lambda function behind API Gateway and explain its payload limits, timeouts, concurrency and latency.", subtopics: ["Wire an API Gateway integration", "Handle the event payload", "Set timeout and memory", "Reserve or limit concurrency", "Measure cold and warm latency"], links: [L("Lambda with API Gateway", `${D}/lambda/latest/dg/services-apigateway.html`), L("Lambda concurrency", `${D}/lambda/latest/dg/lambda-concurrency.html`), L("Lambda quotas", `${D}/lambda/latest/dg/gettingstarted-limits.html`)] },
      ],
    },
    {
      key: "aws-storage-and-data",
      title: "Persist files and application state",
      summary: "Intermediate. S3 uploads and lifecycle, block and file storage with restores, relational databases and DynamoDB design.",
      links: [L("Invicly: SQL & PostgreSQL", "/learn/paths/sql-postgresql/")],
      topics: [
        { key: "aws-s3-upload-lifecycle", title: "Accept file uploads to S3 with presigned URLs", hours: 3, goal: "Let a client upload with a presigned URL into an encrypted, versioned bucket with a lifecycle rule, and prove who can read it.", subtopics: ["Generate a presigned upload URL", "Block public access", "Write a bucket policy", "Turn on versioning and encryption", "Add a lifecycle rule"], links: [L("Upload with a presigned URL", `${D}/AmazonS3/latest/userguide/PresignedUrlUploadObject.html`), L("Managing object lifecycle", `${D}/AmazonS3/latest/userguide/object-lifecycle-mgmt.html`), L("S3 Versioning", `${D}/AmazonS3/latest/userguide/Versioning.html`)] },
        { key: "aws-block-file-restore", title: "Back up and restore EBS, EFS and FSx data", hours: 2.5, goal: "Choose between EBS, EFS and FSx and plan a scoped restore from a snapshot or AWS Backup recovery point.", subtopics: ["Compare EBS, EFS and FSx", "Take an EBS snapshot", "Create an AWS Backup plan", "Restore one volume or file system", "Verify the restored data"], links: [L("EBS snapshots", `${D}/ebs/latest/userguide/ebs-snapshots.html`), L("What is Amazon EFS", `${D}/efs/latest/ug/whatisefs.html`), L("What is AWS Backup", `${D}/aws-backup/latest/devguide/whatisbackup.html`)] },
        { key: "aws-rds-aurora-ops", title: "Operate RDS and Aurora: access, pooling and recovery", hours: 3, goal: "Pick an RDS or Aurora deployment, connect privately through a proxy, add a read replica and restore to a point in time.", subtopics: ["Compare RDS and Aurora", "Place the database in private subnets", "Pool connections with RDS Proxy", "Add a read replica", "Restore to a point in time"], links: [L("Multi-AZ deployments", `${D}/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html`), L("Point-in-time restore", `${D}/AmazonRDS/latest/UserGuide/USER_PIT.html`), L("RDS Proxy", `${D}/AmazonRDS/latest/UserGuide/rds-proxy.html`)] },
        { key: "aws-dynamodb-access-patterns", title: "Design a DynamoDB table from its access patterns", hours: 3, goal: "Model a table around listed queries, use condition writes, and choose indexes, TTL, consistency and capacity mode.", subtopics: ["List access patterns first", "Pick partition and sort keys", "Write with condition expressions", "Add a secondary index", "Choose TTL, consistency and capacity mode"], links: [L("DynamoDB best practices", `${D}/amazondynamodb/latest/developerguide/best-practices.html`), L("Condition expressions", `${D}/amazondynamodb/latest/developerguide/Expressions.ConditionExpressions.html`), L("Time to Live", `${D}/amazondynamodb/latest/developerguide/TTL.html`)] },
      ],
    },
    {
      key: "aws-application-integration",
      title: "Queues, events and orchestration",
      summary: "Intermediate. Reliable SQS consumers, routing events with SNS and EventBridge, and multi-step workflows with Step Functions.",
      links: [L("Invicly: System Design Deep Dive", "/learn/paths/system-design/")],
      topics: [
        { key: "aws-sqs-reliable-processing", title: "Process SQS messages reliably with retries and a DLQ", hours: 3, goal: "Build a queue consumer that survives retries and duplicates, sends poison messages to a dead-letter queue and replays them.", subtopics: ["Set the visibility timeout", "Report partial batch failures", "Configure a dead-letter queue", "Make the handler idempotent", "Redrive messages from the DLQ"], links: [L("Visibility timeout", `${D}/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html`), L("Dead-letter queues", `${D}/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html`), L("Lambda with SQS", `${D}/lambda/latest/dg/with-sqs.html`)] },
        { key: "aws-sns-eventbridge-routing", title: "Route one S3 event to many consumers on AWS", hours: 2.5, goal: "Trace a single object-created event through SNS fan-out, EventBridge rules and SQS buffers and pick the right one for each consumer.", subtopics: ["Send S3 events to EventBridge", "Write an event pattern rule", "Fan out with SNS", "Buffer each consumer with SQS", "Compare filtering and delivery"], links: [L("S3 events with EventBridge", `${D}/AmazonS3/latest/userguide/EventBridge.html`), L("What is EventBridge", `${D}/eventbridge/latest/userguide/eb-what-is.html`), L("What is Amazon SNS", `${D}/sns/latest/dg/welcome.html`)] },
        { key: "aws-step-functions-workflows", title: "Orchestrate multi-step work with Step Functions", hours: 3, goal: "Model retries, durable state and compensation in a state machine and say when a queue-driven worker is simpler.", subtopics: ["Define states in a state machine", "Retry transient errors", "Catch failures and compensate", "Compare Standard and Express", "Compare with a queue worker"], links: [L("What is Step Functions", `${D}/step-functions/latest/dg/welcome.html`), L("Handling errors", `${D}/step-functions/latest/dg/concepts-error-handling.html`)] },
      ],
    },
    {
      key: "aws-data-analytics",
      title: "Operate a small data pipeline",
      summary: "Intermediate. Querying an S3 data lake, streaming and warehousing choices, and data governance.",
      links: [L("Invicly: SQL & PostgreSQL", "/learn/paths/sql-postgresql/")],
      topics: [
        { key: "aws-athena-glue-lake", title: "Query a partitioned S3 data lake with Athena and Glue", hours: 3, goal: "Catalog a partitioned S3 data set with Glue, query it with Athena and cut scan cost with formats and partitions.", subtopics: ["Lay out partitions in S3", "Register tables in the Glue Data Catalog", "Query with Athena", "Compare CSV, JSON and Parquet", "Limit scanned bytes and access"], links: [L("Partitioning data in Athena", `${D}/athena/latest/ug/partitions.html`), L("What is AWS Glue", `${D}/glue/latest/dg/what-is-glue.html`)] },
        { key: "aws-stream-and-warehouse", title: "Choose AWS streaming and data warehouse services", hours: 2.5, goal: "Compare Kinesis, Amazon MSK and Redshift for a scenario on replay, schema evolution and cost.", subtopics: ["Compare Kinesis Data Streams and MSK", "Replay from a retention window", "Plan for schema changes", "Place Redshift for warehousing", "Estimate cost per option"], links: [L("What is Kinesis Data Streams", `${D}/streams/latest/dev/introduction.html`), L("What is Amazon MSK", `${D}/msk/latest/developerguide/what-is-msk.html`), L("What is Amazon Redshift", `${D}/redshift/latest/mgmt/welcome.html`)] },
        { key: "aws-data-governance", title: "Govern data on AWS with Lake Formation and retention", hours: 2.5, goal: "Assign data owners, grant table-level and cross-account access with Lake Formation, and set protection and retention rules.", subtopics: ["Name data owners", "Grant access with Lake Formation", "Share across accounts", "Classify and protect sensitive data", "Set retention and deletion rules"], links: [L("What is Lake Formation", `${D}/lake-formation/latest/dg/what-is-lake-formation.html`), L("Cross-account data sharing", `${D}/lake-formation/latest/dg/cross-account-permissions.html`)] },
      ],
    },
    {
      key: "aws-infrastructure-releases",
      title: "Infrastructure as code and deployment",
      summary: "Advanced. One primary IaC tool, CI deploys with GitHub OIDC, and canary releases with tested rollback.",
      links: [L("Invicly: Git, GitHub & GitHub Actions", "/learn/paths/github-actions/"), L("Invicly: Full DevOps with Python", "/learn/paths/devops-with-python/")],
      topics: [
        { key: "aws-cloudformation-cdk", title: "Define AWS infrastructure with CloudFormation or CDK", hours: 4, goal: "Deploy a stack with one IaC tool, preview changes before applying them, and compare CloudFormation, CDK and Terraform.", subtopics: ["Write a template or CDK app", "Pass parameters per environment", "Preview with a change set or cdk diff", "Watch a failed update roll back", "Compare stacks with Terraform state"], links: [L("CloudFormation change sets", `${D}/AWSCloudFormation/latest/UserGuide/using-cfn-updating-stacks-changesets.html`), L("AWS CDK developer guide", `${D}/cdk/v2/guide/home.html`)] },
        { key: "aws-oidc-ci-release", title: "Deploy to AWS from GitHub Actions with OIDC", hours: 3.5, goal: "Validate and deploy to a lab account from GitHub Actions with a short-lived role limited to trusted branches, approvals and smoke tests.", subtopics: ["Create the GitHub OIDC provider", "Restrict the role trust to a branch", "Assume the role in the workflow", "Require approval for an environment", "Run smoke tests after deploy"], links: [L("Configuring OpenID Connect in AWS", "https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws"), L("Create an OIDC identity provider", `${D}/IAM/latest/UserGuide/id_roles_providers_create_oidc.html`), L("configure-aws-credentials action", "https://github.com/aws-actions/configure-aws-credentials")] },
        { key: "aws-progressive-delivery", title: "Canary releases and rollback with Lambda aliases or ECS", hours: 3.5, goal: "Shift traffic in stages with Lambda aliases or ECS deployment settings, gate on metrics and roll back on a tested trigger.", subtopics: ["Shift traffic with weighted aliases", "Use the ECS deployment circuit breaker", "Gate on CloudWatch alarms", "Keep schema changes backward compatible", "Practise the rollback"], links: [L("Lambda alias routing", `${D}/lambda/latest/dg/configuring-alias-routing.html`), L("ECS deployment circuit breaker", `${D}/AmazonECS/latest/developerguide/deployment-circuit-breaker.html`)] },
      ],
    },
    {
      key: "aws-service-operations",
      title: "Observability, security and response",
      summary: "Advanced. Telemetry, audit and configuration history, keys and secrets, security findings and cost operations.",
      links: [L("Invicly: Cyber Security Fundamentals", "/learn/paths/cyber-security-fundamentals/")],
      topics: [
        { key: "aws-cloudwatch-cloudtrail-config", title: "Investigate an AWS incident with metrics, audit and config history", hours: 3.5, goal: "Use CloudWatch telemetry, CloudTrail events and Config history together to explain one synthetic incident.", subtopics: ["Read metrics, logs and traces in CloudWatch", "Find the API call in CloudTrail", "See what changed in Config", "Build a timeline of the incident", "Add an alarm for next time"], links: [L("What is CloudWatch", `${D}/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html`), L("CloudTrail user guide", `${D}/awscloudtrail/latest/userguide/cloudtrail-user-guide.html`), L("What is AWS Config", `${D}/config/latest/developerguide/WhatIsConfig.html`)] },
        { key: "aws-kms-and-secrets", title: "Protect keys and secrets with KMS and Secrets Manager", hours: 3, goal: "Retrieve and rotate a secret and explain which key policy, IAM policy and store each step depends on.", subtopics: ["Read a KMS key policy", "Encrypt with a customer managed key", "Store a secret in Secrets Manager", "Compare with Parameter Store", "Rotate a secret without downtime"], links: [L("KMS key policies", `${D}/kms/latest/developerguide/key-policies.html`), L("Rotate secrets", `${D}/secretsmanager/latest/userguide/rotating-secrets.html`), L("Parameter Store", `${D}/systems-manager/latest/userguide/systems-manager-parameter-store.html`)] },
        { key: "aws-security-posture-services", title: "Triage AWS security findings from GuardDuty to Macie", hours: 2.5, goal: "Compare GuardDuty, Security Hub, Inspector and Macie and turn their findings into a prioritised remediation list.", subtopics: ["Read a GuardDuty finding", "Aggregate in Security Hub", "Scan workloads with Inspector", "Find sensitive data with Macie", "Prioritise and remediate"], links: [L("What is GuardDuty", `${D}/guardduty/latest/ug/what-is-guardduty.html`), L("What is Security Hub", `${D}/securityhub/latest/userguide/what-is-securityhub.html`), L("What is Amazon Inspector", `${D}/inspector/latest/user/what-is-inspector.html`)] },
        { key: "aws-finops-in-practice", title: "Track and reduce AWS spend for a running workload", hours: 2.5, goal: "Break spend down with Cost Explorer and tags, catch anomalies, and compare commitments with on-demand spend for sample workloads.", subtopics: ["Group costs by allocation tag", "Set up cost anomaly detection", "Spot NAT, log and idle costs", "Right-size and scale with demand", "Compare Savings Plans and on-demand"], links: [L("What is Cost Explorer", `${D}/cost-management/latest/userguide/ce-what-is.html`), L("Cost anomaly detection", `${D}/cost-management/latest/userguide/manage-ad.html`), L("What are Savings Plans", `${D}/savingsplans/latest/userguide/what-is-savings-plans.html`)] },
      ],
    },
    {
      key: "aws-reliability-migration",
      title: "Production architecture and recovery",
      summary: "Advanced. Choosing a recovery pattern, planning a migration, and running a Well-Architected review.",
      links: [L("Invicly: AWS Solutions Architect – Associate", "/learn/paths/aws-solutions-architect/"), L("AWS Well-Architected", `${D}/wellarchitected/`)],
      topics: [
        { key: "aws-workload-dr", title: "Pick and test a recovery pattern for an AWS workload", hours: 3, goal: "Choose backup and restore, pilot light, warm standby or multi-site from RPO and RTO, and plan a recovery test with its cost.", subtopics: ["Set RPO and RTO", "Compare the four recovery patterns", "Estimate the standing cost", "Plan a recovery test", "Record the evidence"], links: [L("Disaster recovery options in the cloud", `${D}/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html`), L("What is AWS Backup", `${D}/aws-backup/latest/devguide/whatisbackup.html`)] },
        { key: "aws-migration-paths", title: "Plan a staged migration to AWS with validation", hours: 2.5, goal: "Plan a staged migration using Application Migration Service, DMS and DataSync concepts, with validation at each step.", subtopics: ["Inventory and group workloads", "Rehost servers with Application Migration Service", "Move databases with DMS", "Copy files with DataSync", "Validate and cut over"], links: [L("Application Migration Service", `${D}/mgn/latest/ug/what-is-mgn.html`), L("What is AWS DMS", `${D}/dms/latest/userguide/Welcome.html`), L("What is DataSync", `${D}/datasync/latest/userguide/what-is-datasync.html`)] },
        { key: "aws-well-architected-operations", title: "Run a Well-Architected review and build a backlog", hours: 2.5, goal: "Review a workload against the six Well-Architected pillars and turn the risks into a prioritised backlog.", subtopics: ["Walk the six pillars", "Use the Well-Architected Tool", "Record high and medium risks", "Prioritise improvements", "Schedule the next review"], links: [L("Well-Architected Framework", `${D}/wellarchitected/latest/framework/framework.html`), L("Well-Architected Tool", `${D}/wellarchitected/latest/userguide/`)] },
      ],
    },
    {
      key: "aws-applied-ml",
      title: "Managed ML and generative AI",
      summary: "Advanced. Calling foundation models through Amazon Bedrock, and where SageMaker fits for your own models.",
      links: [L("Invicly: AI Engineering with Python", "/learn/paths/ai-engineering-python/")],
      topics: [
        { key: "aws-bedrock-app-integration", title: "Call Amazon Bedrock from an app with scoped access", hours: 3, goal: "Call a Bedrock model, or a local stub, with a least-privilege role, and account for model choice, logging, quotas and cost.", subtopics: ["Grant scoped model access", "Choose a model for the task", "Call the Converse API", "Decide what to log", "Check quotas and token cost"], links: [L("What is Amazon Bedrock", `${D}/bedrock/latest/userguide/what-is-bedrock.html`), L("Model invocation logging", `${D}/bedrock/latest/userguide/model-invocation-logging.html`), L("Bedrock quotas", `${D}/bedrock/latest/userguide/quotas.html`)] },
        { key: "aws-sagemaker-model-lifecycle", title: "Train, register and host a model with SageMaker AI", hours: 2.5, goal: "Explain how SageMaker AI supports training, registration, hosting and monitoring, and when a foundation model API is enough.", subtopics: ["Run a training job", "Register a model version", "Host on an endpoint", "Monitor drift with data capture and CloudWatch", "Compare with calling a foundation model"], links: [L("What is SageMaker AI", `${D}/sagemaker/latest/dg/whatis.html`), L("Model registry", `${D}/sagemaker/latest/dg/model-registry.html`), L("Deploy models for inference", `${D}/sagemaker/latest/dg/deploy-model.html`)] },
      ],
    },
    {
      key: "aws-cloud-capstone",
      title: "File-processing platform",
      summary: "Advanced. Design, deploy, operate and tear down the file-processing service with evidence for each step. Optional follow-on: AWS certifications.",
      links: [L("AWS Solutions Library", "https://aws.amazon.com/solutions/"), L("AWS training and certification", "https://aws.amazon.com/training/")],
      topics: [
        { key: "aws-capstone-architecture", title: "AWS capstone: design the file-processing architecture", hours: 4, goal: "Produce runtime and network diagrams, a role and permission matrix, a data lifecycle, a cost estimate and recovery goals.", subtopics: ["Draw the ingestion and processing flow", "Write the role and permission matrix", "Define data lifecycle and retention", "Estimate costs including NAT and logs", "Set the SLO, RPO and RTO"] },
        { key: "aws-capstone-delivery", title: "AWS capstone: deploy the pipeline with infrastructure as code", hours: 8, goal: "Deploy S3, the queue or trigger, Lambda and DynamoDB with IaC from CI, with build and teardown commands for a disposable lab.", subtopics: ["Write the IaC stack", "Deploy from CI with OIDC", "Send sample events", "Add a scoped API", "Document a container deployment design"] },
        { key: "aws-capstone-operations", title: "AWS capstone: operate, recover and clean up the platform", hours: 6, goal: "Show correlated logs, an idempotent worker, a failed delivery and replay, a rollback or restore, and a verified cleanup.", subtopics: ["Correlate logs for one file", "Prove duplicates are ignored", "Fail a delivery and replay it", "Roll back a release or restore data", "Tear down and check the bill"] },
      ],
    },
  ],
};

export default path;
