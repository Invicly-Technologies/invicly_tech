import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-runtime-platforms/aws-ec2-fleet-operation": {
    plain: [
      "EC2 gives you virtual servers, called instances. Running one instance by hand is easy, but one instance is fragile. If it crashes, your service is down until someone notices. A fleet fixes that: several identical instances, built the same way, that AWS replaces automatically when one fails.",
      "Three pieces make the fleet. A launch template is the recipe: which image to boot, how big the server is, which disk, which security group and which start-up script. An Auto Scaling group uses that recipe to keep a set number of instances running across two or more Availability Zones. An Application Load Balancer sends user traffic only to instances that answer its health check.",
      "The image is called an AMI, an Amazon Machine Image. It holds the operating system and anything you baked in. The disk is an EBS volume, a network-attached drive. Because instances can be replaced at any time, never keep the only copy of important data on them.",
      "To log in, skip SSH. Session Manager, part of AWS Systems Manager, opens a shell through an agent on the instance. You sign in with IAM, every session can be logged, and the security group needs no inbound port at all. That is safer and easier than managing SSH keys.",
    ],
    deepDive: [
      {
        heading: "Launch templates and AMIs",
        body: "A launch template stores launch settings as numbered versions. You can mark one version as the default, and the Auto Scaling group can point at a specific version, the default, or the latest. Changing a template creates a new version; it does not touch running instances.\n\nFor the AMI, start from an AWS-maintained image such as Amazon Linux 2023. Rather than copy an AMI ID, which differs by Region and changes with every update, resolve it from the public Systems Manager parameter, for example /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64. There are two ways to install your app: bake it into a custom AMI (faster boot, more build work) or install it in user data at boot (simpler, slower start). Many teams bake the slow parts and keep only configuration in user data. Require IMDSv2 in the template's metadata options so only token-based instance metadata requests work.",
        bullets: ["Template versions are immutable; create a new one to change settings", "Resolve AMI IDs through SSM public parameters", "Bake slow installs; keep user data short", "Require IMDSv2 tokens"],
      },
      {
        heading: "EBS volumes: type, size and lifetime",
        body: "Most root volumes today use gp3, the general-purpose SSD type. It gives a baseline of 3,000 IOPS and 125 MiB/s whatever the size, and you can raise either separately for extra cost. Encrypt volumes; you can turn on EBS encryption by default for the whole Region in account settings.\n\nBy default the root volume is deleted when the instance terminates. That is what you want in a fleet, because state should not live there. If an app writes data you care about, put it in S3 or a database, or use EBS snapshots for recovery. Watch for orphaned volumes: extra volumes created with DeleteOnTermination set to false stay behind after an instance dies and keep billing every month.",
        bullets: ["gp3 baseline: 3,000 IOPS and 125 MiB/s", "Turn on encryption by default per Region", "Root volume is deleted on terminate by default", "Search for available (unattached) volumes during cleanup"],
      },
      {
        heading: "Auto Scaling groups and ALB health checks",
        body: "An Auto Scaling group has a minimum, a maximum and a desired capacity, and a list of subnets across zones. It balances instances across those zones. With health check type EC2, it only replaces instances whose VM status checks fail. With type ELB, it also replaces instances the load balancer marks unhealthy, which catches a crashed app on a healthy VM.\n\nThe target group defines the health check: protocol, path such as /health, the healthy and unhealthy thresholds and the interval. Make the health path cheap and honest: it should fail when the app cannot serve requests, but not when a downstream dependency has a short blip, or one slow database can make the whole fleet look dead. Set the grace period longer than your real boot time. Add a target tracking policy, for example keep average CPU at 50 percent, so capacity follows load.",
        visual: {
          type: "sequence",
          title: "Replacing a failed instance",
          actors: ["ALB target group", "Auto Scaling group", "EC2", "New instance"],
          messages: [
            { from: 0, to: 1, label: "i-0aaa unhealthy: 3 failed /health checks" },
            { from: 1, to: 2, label: "Terminate i-0aaa" },
            { from: 1, to: 2, label: "Launch from template version 4" },
            { from: 2, to: 3, label: "Boot AMI, run user data" },
            { from: 3, to: 0, label: "Registered; passes checks after grace period" },
          ],
        },
      },
      {
        heading: "Session Manager instead of SSH",
        body: "Session Manager needs three things. First, the SSM Agent, which comes preinstalled on Amazon Linux 2023 and many other AWS-provided AMIs. Second, an instance profile whose role includes the AWS managed policy AmazonSSMManagedInstanceCore. Third, outbound HTTPS from the instance to Systems Manager, either through NAT or through interface endpoints for ssm, ssmmessages and ec2messages.\n\nOn your laptop, install the Session Manager plugin for the AWS CLI. Then aws ssm start-session --target i-0123example opens a shell. Access is controlled with IAM, so you can let developers start sessions only on instances with a given tag. Session activity can be logged to CloudWatch Logs or S3, and port forwarding lets you reach a private database from your laptop without a bastion host.",
        bullets: ["Managed policy: AmazonSSMManagedInstanceCore", "Endpoints: ssm, ssmmessages, ec2messages", "No inbound security group rule needed", "Port forwarding replaces bastion hosts"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Rolling out a new AMI with an instance refresh",
        steps: [
          { label: "Build new AMI", detail: "Patched OS plus app version 1.4" },
          { label: "New template version", detail: "Points at the new AMI" },
          { label: "Start instance refresh", detail: "Minimum healthy 90 percent" },
          { label: "Replace in batches", detail: "Wait for health checks each batch" },
          { label: "Verify or roll back", detail: "Cancel and refresh to the old version if errors rise" },
        ],
      },
    ],
    examples: [
      {
        title: "Lab: a two-instance fleet behind an ALB",
        explanation: "Prerequisites: the VPC from the networking module with public and private subnets in two zones, an ALB in the public subnets with a target group on port 80 and health path /health, and a budget alert. Cost: two t3.micro or t4g.micro instances, the ALB and any NAT gateway bill by the hour; Free Tier may cover part of the instances. Step 1: create a launch template with user data that installs a web server. Step 2: create the ASG with health type ELB (see the explainer example). Evidence: the target group shows two healthy targets and curl to the ALB DNS name returns the page. Cleanup: set desired to 0, delete the ASG, ALB, target group and template.",
        code: {
          lang: "bash",
          code: "AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \\\n  --query Parameter.Value --output text)\ncat > ud.sh <<'EOF'\n#!/bin/bash\ndnf install -y nginx && echo ok > /usr/share/nginx/html/health && systemctl enable --now nginx\nEOF\naws ec2 create-launch-template --launch-template-name files-web --launch-template-data \\\n  \"{\\\"ImageId\\\":\\\"$AMI\\\",\\\"InstanceType\\\":\\\"t3.micro\\\",\\\"SecurityGroupIds\\\":[\\\"sg-0webexample\\\"],\n  \\\"IamInstanceProfile\\\":{\\\"Name\\\":\\\"files-web-ssm\\\"},\\\"MetadataOptions\\\":{\\\"HttpTokens\\\":\\\"required\\\"},\n  \\\"UserData\\\":\\\"$(base64 -w0 ud.sh)\\\"}\"",
        },
      },
      {
        title: "Proving self-healing and reaching a private instance",
        explanation: "Step 1: open a shell with Session Manager on one instance. Evidence: a prompt appears even though the security group has no port 22 rule. Step 2: stop nginx in that shell to simulate an app crash. Step 3: watch the target group mark the instance unhealthy, then the ASG activity history show a termination and a new launch. Evidence: a new instance ID appears and the target group returns to two healthy targets. Rollback is automatic; if the new instance also fails, check user data output in /var/log/cloud-init-output.log.",
        code: {
          lang: "bash",
          code: "aws ssm start-session --target i-0123456789abcdef0\n# inside the session:\nsudo systemctl stop nginx\n# back on your laptop:\naws elbv2 describe-target-health --target-group-arn arn:aws:elasticloadbalancing:eu-west-1:111122223333:targetgroup/files-web/0123456789abcdef \\\n  --query \"TargetHealthDescriptions[].[Target.Id,TargetHealth.State]\"\naws autoscaling describe-scaling-activities --auto-scaling-group-name files-web --max-items 3",
        },
      },
    ],
    cheatSheet: [
      "Launch template = versioned recipe; ASG = keeps N instances; ALB = sends traffic to healthy ones",
      "Set ASG health check type ELB and a grace period longer than boot time",
      "Get the latest Amazon Linux AMI from SSM parameter /aws/service/ami-amazon-linux-latest/...",
      "gp3: 3,000 IOPS and 125 MiB/s baseline; encrypt by default",
      "Session Manager: SSM Agent + AmazonSSMManagedInstanceCore + outbound 443",
      "aws ssm start-session --target i-... opens a shell with no SSH",
      "Use instance refresh to roll a new AMI through the fleet",
    ],
    quiz: [
      {
        q: "The app process crashes but the VM keeps running. The ASG does nothing. What is the likely cause?",
        options: ["The launch template has no user data", "The ASG health check type is EC2, not ELB", "The ALB is in public subnets", "The AMI is too old"],
        answer: 1,
        why: "With type EC2, the group only reacts to VM status checks, not to the load balancer's app-level checks.",
      },
      {
        q: "New instances keep being terminated before the app finishes starting. What should you change?",
        options: ["Lengthen the health check grace period", "Lower the maximum size", "Switch from gp3 to gp2", "Remove the target group"],
        answer: 0,
        why: "The grace period must cover boot and app start, or health checks fail too early.",
      },
      {
        q: "Which IAM managed policy lets an instance register with Systems Manager for Session Manager?",
        options: ["AmazonEC2FullAccess", "AdministratorAccess", "CloudWatchAgentServerPolicy", "AmazonSSMManagedInstanceCore"],
        answer: 3,
        why: "AmazonSSMManagedInstanceCore grants the core permissions the SSM Agent needs.",
      },
      {
        q: "Why resolve the AMI ID from an SSM public parameter instead of hard-coding it?",
        options: ["Hard-coded IDs cost more", "SSM parameters boot faster", "AMI IDs differ per Region and change with each release", "Launch templates cannot store AMI IDs"],
        answer: 2,
        why: "The parameter always returns the current ID for the Region you query.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the settings you would put in a launch template for a web server and which ones the Auto Scaling group supplies instead.",
        hint: "Think about what is per instance versus per fleet.",
        solution: "Launch template: AMI, instance type, security group, instance profile,\n  root EBS volume (gp3, encrypted), user data, IMDSv2 required, tags\nAuto Scaling group: subnets across zones, min/max/desired,\n  target group, health check type and grace period, scaling policies",
      },
      {
        level: "medium",
        task: "An instance in a private subnet with no NAT does not appear in Fleet Manager and start-session fails. List what to check.",
        hint: "Agent, role, network path, in that order.",
        solution: "1. SSM Agent installed and running (systemctl status amazon-ssm-agent)\n2. Instance profile attached with AmazonSSMManagedInstanceCore\n3. Interface endpoints ssm, ssmmessages, ec2messages in the instance's subnets\n4. Private DNS on and VPC DNS hostnames and support enabled\n5. Endpoint security group allows 443 from the instance security group\n6. Instance security group allows outbound 443",
      },
      {
        level: "hard",
        task: "Plan a zero-downtime rollout of a new AMI to a 4-instance fleet, with automatic rollback if the error rate rises.",
        hint: "Instance refresh supports minimum healthy percentage, checkpoints and alarm-based rollback.",
        solution: "1. Bake AMI v1.4; create launch template version 5\n2. Point the ASG at version 5 (or use DesiredConfiguration in the refresh)\n3. start-instance-refresh with MinHealthyPercentage 75, InstanceWarmup 120\n4. Enable AutoRollback and attach a CloudWatch alarm on ALB 5XX count\n5. Watch describe-instance-refreshes; target group stays at 3+ healthy\n6. If the alarm fires, the refresh rolls back to version 4\n7. Afterwards, deregister the old AMI and delete its snapshots when safe",
      },
    ],
    faq: [
      { q: "Is EC2 still worth learning when containers and Lambda exist?", a: "Yes. Containers on ECS with EC2 capacity, EKS nodes and many legacy apps all run on EC2, and the same ideas (images, health checks, scaling groups) appear on every platform." },
      { q: "Do I need a bastion host?", a: "Usually not. Session Manager gives shell access and port forwarding through IAM without a public instance or open SSH port." },
      { q: "How do I keep a lab within the Free Tier?", a: "Use a small Free Tier eligible instance type, one or two instances, and delete the ALB and any NAT gateway when you finish, because those bill hourly. Check the current Free Tier terms for your account." },
    ],
  },

  "aws-runtime-platforms/aws-ecs-fargate-practical": {
    plain: [
      "A container packs your app and everything it needs into one image, so it runs the same on your laptop and in the cloud. To run that image on AWS, you first store it in Amazon ECR, a private registry in your account.",
      "Amazon ECS is the service that starts and watches containers. You tell it what to run with a task definition: the image, how much CPU and memory, which port, which roles and where logs go. One running copy is a task. A service keeps a set number of tasks alive and replaces any that stop.",
      "Fargate is where the tasks run. You do not create or patch servers; you just ask for CPU and memory per task and pay for that while it runs. Each Fargate task gets its own network card in your subnet, with its own security group.",
      "Two roles cause the most confusion. The execution role is for ECS itself: pulling the image and writing logs. The task role is for your code: reading S3, sending to SQS and so on. If the app gets AccessDenied, look at the task role first.",
    ],
    deepDive: [
      {
        heading: "Inside a task definition",
        body: "A task definition is a versioned JSON document. Each registration creates a new revision, such as files-api:7, and a service points at one revision. Key fields: family, the task-level cpu and memory, networkMode (always awsvpc on Fargate), requiresCompatibilities FARGATE, runtimePlatform with the CPU architecture, executionRoleArn, taskRoleArn and a list of containerDefinitions.\n\nEach container definition names the image, port mappings, environment variables, secrets pulled from Secrets Manager or Parameter Store, a health check command, and logConfiguration. Fargate accepts only certain CPU and memory pairs: 256 CPU units (a quarter vCPU) allows 512 MB, 1 GB or 2 GB, and larger CPU sizes allow larger memory ranges. Each task also gets 20 GiB of ephemeral storage by default, which you can raise.",
        bullets: ["One revision per registration; services point at a revision", "Fargate requires awsvpc network mode", "CPU and memory must be a supported pair", "Secrets are injected at start by the execution role"],
      },
      {
        heading: "Execution role, task role and where credentials come from",
        body: "When a task starts, the ECS agent uses the execution role to authenticate to ECR, pull image layers, create the log stream and fetch any secrets in the container definition. Your code never sees these credentials.\n\nOnce running, the AWS SDK in your container finds credentials through the container credentials provider: ECS sets the AWS_CONTAINER_CREDENTIALS_RELATIVE_URI variable, and the SDK calls that local endpoint to get temporary credentials for the task role. They rotate automatically. That is why you never put access keys in the image or environment.\n\nKeep them apart. The execution role can use the managed policy AmazonECSTaskExecutionRolePolicy plus read access to specific secrets. The task role should name exact resources, such as s3:GetObject on the uploads bucket and sqs:ReceiveMessage on one queue.",
        visual: {
          type: "sequence",
          title: "Who uses which role during a task's life",
          actors: ["ECS agent", "ECR and Logs", "App container", "S3"],
          messages: [
            { from: 0, to: 1, label: "Execution role: pull image, create log stream" },
            { from: 0, to: 2, label: "Start container with secrets injected" },
            { from: 2, to: 0, label: "SDK asks credentials endpoint for task role" },
            { from: 2, to: 3, label: "Task role: GetObject uploads/42.csv" },
            { from: 2, to: 1, label: "stdout lines sent by awslogs driver" },
          ],
        },
      },
      {
        heading: "Logs with the awslogs driver",
        body: "Containers should write logs to standard output and standard error. The awslogs log driver ships those lines to CloudWatch Logs. In logConfiguration set awslogs-group, awslogs-region and awslogs-stream-prefix; each task then gets a stream named prefix/container-name/task-id, which makes it easy to find the logs for one failed task. Add awslogs-create-group true only if the execution role is allowed to create log groups.\n\nSet a retention period on the log group. The default is to keep logs forever, and storage costs grow silently. For richer routing, such as sending logs to several destinations, use FireLens with Fluent Bit instead, but awslogs is enough for most services.",
      },
      {
        heading: "How a rolling deployment behaves",
        body: "When you update a service with a new task definition revision, the default rolling update uses two numbers. minimumHealthyPercent is the floor of running healthy tasks during the deployment, and maximumPercent is the ceiling. With desired count 2, 100 and 200 mean ECS may start 2 new tasks, wait until they are healthy (container health check and load balancer health check if attached), then stop the 2 old ones. Lower the minimum to deploy with fewer spare resources but less capacity.\n\nTurn on the deployment circuit breaker with rollback. If new tasks keep failing to reach a steady state, ECS marks the deployment failed and returns to the last completed revision. ECS also offers blue/green and other deployment strategies for more control, which the release module covers. Watch progress in the service's deployments and events list.",
        bullets: ["Defaults for replica services: minimum 100, maximum 200", "Health = container health check plus target group check", "Circuit breaker with rollback stops a bad release", "Service events explain stuck deployments"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Why a Fargate task will not stay running",
        root: "Task stops or never starts",
        children: [
          { label: "Image pull failed", children: ["No route to ECR (NAT or endpoints missing)", "Execution role lacks ECR permissions", "Wrong tag or architecture"] },
          { label: "Container exited", children: ["App error: read the log stream", "Missing environment variable or secret"] },
          { label: "Health check failed", children: ["Wrong port or path in target group", "Security group blocks the ALB"] },
          { label: "Resources", children: ["Out of memory: exit code 137", "Invalid CPU and memory pair"] },
        ],
      },
    ],
    examples: [
      {
        title: "Lab: run the files API as a Fargate service",
        explanation: "Prerequisites: the image pushed to ECR (see the explainer), the VPC with private subnets and NAT or endpoints, a log group /ecs/files-api with 7-day retention, and the two roles. Cost: Fargate bills per vCPU and GB per second while tasks run; one small task for an hour costs cents, but an ALB and NAT add hourly charges. Step 1: register the task definition below. Step 2: create a cluster and a service with desired count 1. Evidence: the task reaches RUNNING and log lines appear in CloudWatch. Cleanup: set desired count to 0, delete the service and cluster, deregister task definitions and delete the ECR repository with --force.",
        code: {
          lang: "json",
          code: "{\n  \"family\": \"files-api\", \"networkMode\": \"awsvpc\",\n  \"requiresCompatibilities\": [\"FARGATE\"], \"cpu\": \"256\", \"memory\": \"512\",\n  \"runtimePlatform\": {\"cpuArchitecture\": \"X86_64\", \"operatingSystemFamily\": \"LINUX\"},\n  \"executionRoleArn\": \"arn:aws:iam::111122223333:role/filesApiExecutionRole\",\n  \"taskRoleArn\": \"arn:aws:iam::111122223333:role/filesApiTaskRole\",\n  \"containerDefinitions\": [{\n    \"name\": \"api\", \"image\": \"111122223333.dkr.ecr.eu-west-1.amazonaws.com/files-api:1.0.0\",\n    \"portMappings\": [{\"containerPort\": 8080}], \"essential\": true,\n    \"logConfiguration\": {\"logDriver\": \"awslogs\", \"options\": {\n      \"awslogs-group\": \"/ecs/files-api\", \"awslogs-region\": \"eu-west-1\",\n      \"awslogs-stream-prefix\": \"api\"}}\n  }]\n}",
        },
      },
      {
        title: "Ship version 1.1.0 and watch the rolling deployment",
        explanation: "Step 1: build and push files-api:1.1.0. Step 2: register a new task definition revision with the new tag. Step 3: update the service to that revision with the circuit breaker on. Evidence: describe-services shows two deployments, PRIMARY with the new revision and ACTIVE with the old, until the old one drains away and rolloutState is COMPLETED. If you push a broken image on purpose, the circuit breaker marks it FAILED and the service returns to the previous revision. Rollback by hand is just another update-service pointing at the old revision.",
        code: {
          lang: "bash",
          code: "aws ecs register-task-definition --cli-input-json file://taskdef-1.1.0.json\naws ecs update-service --cluster files --service files-api \\\n  --task-definition files-api:2 \\\n  --deployment-configuration \"deploymentCircuitBreaker={enable=true,rollback=true},minimumHealthyPercent=100,maximumPercent=200\"\naws ecs describe-services --cluster files --services files-api \\\n  --query \"services[0].deployments[].[status,taskDefinition,rolloutState,runningCount]\"",
        },
      },
    ],
    cheatSheet: [
      "Login: aws ecr get-login-password | docker login --username AWS --password-stdin ACCOUNT.dkr.ecr.REGION.amazonaws.com",
      "Execution role = ECS pulls image, writes logs, reads secrets; task role = your code's AWS calls",
      "Fargate: awsvpc networking, valid CPU and memory pairs, 20 GiB ephemeral storage by default",
      "awslogs driver: set group, region and stream prefix; set log retention",
      "Rolling defaults: minimumHealthyPercent 100, maximumPercent 200",
      "Enable deploymentCircuitBreaker with rollback=true",
      "Exit code 137 usually means the container ran out of memory",
      "Tag images with a version or commit SHA for easy rollback",
    ],
    quiz: [
      {
        q: "The app in a Fargate task gets AccessDenied writing to S3. Which role needs the permission?",
        options: ["The task execution role", "The ECS service-linked role", "The task role", "The ECR repository policy"],
        answer: 2,
        why: "Application code uses the task role's credentials from the container credentials endpoint.",
      },
      {
        q: "Which network mode must Fargate tasks use?",
        options: ["awsvpc", "bridge", "host", "none"],
        answer: 0,
        why: "Fargate gives every task its own elastic network interface, which is the awsvpc mode.",
      },
      {
        q: "A task stops with CannotPullContainerError in a private subnet without NAT. What is the most likely cause?",
        options: ["The task role lacks s3:GetObject", "The log group has no retention", "The CPU value is too low", "No VPC endpoints for ECR and S3"],
        answer: 3,
        why: "Without NAT, image pulls need ecr.api, ecr.dkr interface endpoints and the S3 gateway endpoint.",
      },
      {
        q: "With desired count 4, minimumHealthyPercent 50 and maximumPercent 100, what does ECS do first in a deployment?",
        options: ["Starts 4 new tasks", "Stops up to 2 old tasks, then starts new ones in their place", "Stops all 4 tasks", "Waits for a manual approval"],
        answer: 1,
        why: "The ceiling of 100 percent leaves no room for extra tasks, so ECS must stop old ones first, keeping at least 2 running.",
      },
      {
        q: "What does the deployment circuit breaker with rollback do?",
        options: ["Stops a failing deployment and returns to the last completed revision", "Blocks traffic when CPU is high", "Limits deployments to business hours", "Deletes failed images from ECR"],
        answer: 0,
        why: "It detects tasks that cannot reach steady state and rolls the service back automatically.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the minimum task role policy for an app that reads objects from the bucket example-uploads and sends messages to the queue files-jobs.",
        hint: "Two statements, exact actions, exact ARNs.",
        solution: "{\"Version\": \"2012-10-17\", \"Statement\": [\n  {\"Effect\": \"Allow\", \"Action\": \"s3:GetObject\",\n   \"Resource\": \"arn:aws:s3:::example-uploads/*\"},\n  {\"Effect\": \"Allow\", \"Action\": \"sqs:SendMessage\",\n   \"Resource\": \"arn:aws:sqs:eu-west-1:111122223333:files-jobs\"}\n]}",
      },
      {
        level: "medium",
        task: "A task keeps restarting and the stopped reason says Essential container in task exited, exit code 137. Explain and fix.",
        hint: "137 = 128 + 9, a SIGKILL.",
        solution: "Exit code 137 means the container was killed, usually by the out-of-memory killer.\nCheck the MemoryUtilized metric in Container Insights or the logs before the stop.\nFix: raise task memory to a valid pair (for example cpu 256 with memory 1024),\nor reduce the app's memory use (worker count, cache size).\nRegister a new revision and update the service; watch it reach steady state.",
      },
      {
        level: "hard",
        task: "Design the network and IAM pieces so a Fargate service in private subnets with no NAT can pull its image, write logs, read one secret and read from S3.",
        hint: "Count the endpoints and split the permissions between the two roles.",
        solution: "Endpoints: ecr.api, ecr.dkr, logs, secretsmanager (interface) + s3 (gateway)\nInterface endpoints in each task subnet, private DNS on, SG allows 443 from task SG\nExecution role: AmazonECSTaskExecutionRolePolicy\n  + secretsmanager:GetSecretValue on the one secret ARN\nTask role: s3:GetObject on arn:aws:s3:::example-uploads/*\nTask SG: outbound 443 only\nTest: task RUNNING, logs visible, app reads a sample object",
      },
    ],
    faq: [
      { q: "Should I use Fargate or EC2 capacity for ECS?", a: "Start with Fargate: no servers to patch and simple per-task billing. Move to EC2 or ECS Managed Instances when you need GPUs, special instance types, or lower cost at steady high usage." },
      { q: "Can I run a one-off job instead of a service?", a: "Yes. Use aws ecs run-task for a single task, or EventBridge Scheduler to run it on a schedule. A service is only needed for long-running workloads." },
      { q: "How do I get a shell inside a running Fargate container?", a: "Turn on ECS Exec for the service, give the task role the required Systems Manager permissions, and use aws ecs execute-command. It uses the same channel as Session Manager." },
    ],
  },

  "aws-runtime-platforms/aws-eks-or-ecs": {
    plain: [
      "AWS has two main ways to run containers at scale. Amazon ECS is AWS's own system. Amazon EKS runs Kubernetes, the popular open-source container platform, with AWS managing its control plane. Both can run the same container image on the same Fargate or EC2 compute.",
      "The difference is how much you have to run and learn. ECS has a small set of concepts and no cluster software to upgrade. EKS gives you the full Kubernetes world, including Helm charts, operators and tools that work on any cloud, but you must keep up with Kubernetes versions and add-ons.",
      "Both give each workload its own AWS identity. In ECS that is the task role. In EKS you link a Kubernetes service account to an IAM role with EKS Pod Identity, so pods using that account get the role's permissions.",
      "Neither is better for every case. A small team shipping a few services usually moves faster with ECS. A company that already runs Kubernetes elsewhere, or needs its ecosystem, often gets real value from EKS.",
    ],
    deepDive: [
      {
        heading: "Cluster operations: the hidden work",
        body: "An ECS cluster is mostly a name that groups services; there is no control plane fee and no version to upgrade. With EKS, each cluster has a Kubernetes version. New minor versions arrive a few times a year, each has a standard support window, and clusters that stay on a version after standard support move into extended support, which costs much more per hour. Upgrading means testing your manifests against removed APIs, upgrading the control plane, then the nodes and the add-ons such as the VPC CNI, CoreDNS and kube-proxy.\n\nOn top of that come cluster-level tools: an ingress or the AWS Load Balancer Controller, a node autoscaler, metrics, logging and policy engines. Each is useful and each needs owners. EKS Auto Mode reduces this by having AWS manage nodes and several core components, but you still own the Kubernetes version and your workloads.",
        bullets: ["EKS: per-cluster hourly fee, higher in extended support", "Plan regular version upgrades", "Add-ons: VPC CNI, CoreDNS, kube-proxy, Pod Identity Agent", "ECS: no control plane to upgrade"],
      },
      {
        heading: "Compute options compared",
        body: "Fargate is available to both. On ECS it is the default choice. On EKS, Fargate profiles run selected pods without nodes, but with limits such as no DaemonSets and no GPUs, so many EKS users prefer nodes.\n\nFor EC2 on ECS, you can use an Auto Scaling group capacity provider (you own the instances) or ECS Managed Instances, where AWS picks, patches and replaces the EC2 instances and still lets you choose instance attributes such as GPUs. For EKS, managed node groups create and update EC2 nodes for you, self-managed nodes give full control, Karpenter launches right-sized nodes for pending pods, and EKS Auto Mode hands node lifecycle to AWS. As a rule, the more of the stack AWS manages, the less you tune and the less you patch.",
        visual: {
          type: "layers",
          title: "Who manages what, from most to least AWS-managed",
          layers: [
            { label: "Fargate (ECS or EKS)", detail: "AWS runs the compute; you size each task or pod" },
            { label: "ECS Managed Instances or EKS Auto Mode", detail: "AWS picks, patches and replaces EC2 for you" },
            { label: "EKS managed node groups", detail: "AWS creates and updates nodes; you choose when" },
            { label: "Self-managed EC2 nodes or ASG capacity", detail: "You own AMIs, patching and scaling" },
          ],
        },
      },
      {
        heading: "Workload identity: task roles and EKS Pod Identity",
        body: "In ECS, the taskRoleArn in the task definition is the whole story. In EKS, pods use Kubernetes service accounts. With EKS Pod Identity you install the EKS Pod Identity Agent add-on, create an IAM role whose trust policy allows the service principal pods.eks.amazonaws.com, then create a pod identity association linking a namespace and service account to that role. Pods using that service account get temporary credentials for the role, and SDKs pick them up automatically.\n\nThe older method, IRSA (IAM roles for service accounts), uses the cluster's OIDC provider and an annotation on the service account. It still works and is needed in some cases, but Pod Identity is simpler to set up across many clusters because the role does not have to name each cluster's OIDC provider. Either way, avoid giving pods the node's instance role.",
        bullets: ["ECS: taskRoleArn", "EKS: service account + pod identity association", "Trust principal: pods.eks.amazonaws.com", "IRSA: OIDC provider plus service account annotation"],
      },
      {
        heading: "Scaling models",
        body: "ECS service auto scaling uses Application Auto Scaling: target tracking on average CPU, memory or ALB requests per target, step scaling, or scheduled scaling. Capacity providers with managed scaling then add or remove EC2 instances to fit the tasks; on Fargate there is nothing more to scale.\n\nKubernetes splits the job in two. The Horizontal Pod Autoscaler changes the number of pods from metrics, and a node autoscaler such as Karpenter or Cluster Autoscaler adds nodes when pods cannot be scheduled. Event-driven scalers such as KEDA can scale on queue depth. This gives fine control, for example bin-packing many small pods onto Spot instances, but it is another system to tune and watch.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "A quick decision path for one team",
        steps: [
          { label: "Need Kubernetes APIs or tools?", detail: "Helm charts, operators, CRDs, multi-cloud" },
          { label: "Team has Kubernetes skills?", detail: "Someone owns upgrades and add-ons" },
          { label: "Many services or tenants?", detail: "Platform team serving other teams" },
          { label: "If all yes: EKS", detail: "Consider Auto Mode to cut node work" },
          { label: "Otherwise: ECS", detail: "Fargate first, EC2 or Managed Instances for special needs" },
        ],
      },
    ],
    examples: [
      {
        title: "Choosing for a four-person startup",
        explanation: "The team runs the files API, a worker and an admin site, has no Kubernetes experience, and wants low operations work. Step 1: list needs: HTTP behind an ALB, queue-based scaling for the worker, per-service AWS permissions. Step 2: compare. ECS on Fargate covers all three with task roles, service auto scaling and ALB integration. EKS would add a cluster fee, upgrades and add-ons with no feature they need. Step 3: decide ECS on Fargate, and write down the trigger to revisit: if they adopt Kubernetes-only tools or hire a platform team.",
      },
      {
        title: "Mapping an ECS task role to EKS Pod Identity",
        explanation: "A platform team moves the worker to an existing EKS cluster. Step 1: install the Pod Identity Agent add-on. Step 2: create an IAM role with a trust policy for pods.eks.amazonaws.com (actions sts:AssumeRole and sts:TagSession) and attach the same permissions the ECS task role had. Step 3: create the association for namespace files and service account worker. Step 4: set serviceAccountName: worker in the deployment. Evidence: aws sts get-caller-identity run inside a pod shows the assumed role. Rollback: delete the association and the pod loses access.",
        code: {
          lang: "bash",
          code: "aws eks create-addon --cluster-name demo --addon-name eks-pod-identity-agent\naws eks create-pod-identity-association --cluster-name demo \\\n  --namespace files --service-account worker \\\n  --role-arn arn:aws:iam::111122223333:role/files-worker\nkubectl -n files create serviceaccount worker\nkubectl -n files exec deploy/worker -- aws sts get-caller-identity",
        },
      },
    ],
    cheatSheet: [
      "ECS: no control plane fee or upgrades; EKS: hourly per-cluster fee plus version upgrades",
      "EKS clusters past standard support pay the higher extended support rate",
      "ECS task role = EKS Pod Identity association on a service account",
      "Pod Identity trust principal: pods.eks.amazonaws.com",
      "ECS scaling: Application Auto Scaling + capacity providers; EKS: HPA + Karpenter or Cluster Autoscaler",
      "EKS Fargate profiles: no DaemonSets, no GPUs",
      "Pick EKS for Kubernetes needs and skills, not by default",
    ],
    quiz: [
      {
        q: "Which job exists with EKS but not with ECS?",
        options: ["Writing task or pod definitions", "Upgrading the control plane version and add-ons", "Choosing CPU and memory", "Attaching IAM permissions to workloads"],
        answer: 1,
        why: "ECS has no versioned control plane; EKS clusters need regular Kubernetes upgrades.",
      },
      {
        q: "Which service principal must an IAM role trust for EKS Pod Identity?",
        options: ["ecs-tasks.amazonaws.com", "eks.amazonaws.com", "ec2.amazonaws.com", "pods.eks.amazonaws.com"],
        answer: 3,
        why: "Pod Identity uses the pods.eks.amazonaws.com principal in the role's trust policy.",
      },
      {
        q: "In Kubernetes, what adds nodes when pods cannot be scheduled?",
        options: ["The Horizontal Pod Autoscaler", "CoreDNS", "A node autoscaler such as Karpenter", "The kube-proxy add-on"],
        answer: 2,
        why: "HPA changes pod counts; Karpenter or Cluster Autoscaler changes node capacity.",
      },
      {
        q: "A team needs a Kubernetes operator from a vendor that only ships Helm charts. What does this suggest?",
        options: ["EKS is a better fit", "ECS on Fargate is a better fit", "Use Lambda instead", "Run it on a single EC2 instance"],
        answer: 0,
        why: "Helm charts and operators need a Kubernetes API, which only EKS provides.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Map these ECS concepts to their EKS equivalents: task definition, service, task role, service auto scaling.",
        hint: "Think in Kubernetes objects.",
        solution: "Task definition -> pod spec in a Deployment\nService -> Deployment (plus a Kubernetes Service for networking)\nTask role -> service account with a pod identity association\nService auto scaling -> Horizontal Pod Autoscaler (plus a node autoscaler)",
      },
      {
        level: "medium",
        task: "Estimate the yearly control plane cost of three EKS clusters (dev, staging, prod) at a sample price of $0.10 per cluster-hour, and what happens if they fall into extended support at $0.60.",
        hint: "8,760 hours a year. Check current EKS pricing before using real numbers.",
        solution: "Standard: 3 x 8,760 x 0.10 = $2,628 a year\nExtended: 3 x 8,760 x 0.60 = $15,768 a year\nDifference: about $13,140, before any nodes or Fargate\nLesson: keep clusters on supported versions and avoid idle clusters",
      },
      {
        level: "hard",
        task: "Write a one-page decision record for a 30-engineer company with two platform engineers, 25 services and on-premises Kubernetes. Choose ECS or EKS and list risks.",
        hint: "Cover operations, identity, scaling, skills and a trigger to revisit.",
        solution: "Decision: EKS with Auto Mode, one cluster per environment\nWhy: existing Kubernetes skills and manifests, same tools on-prem and AWS\nIdentity: Pod Identity per service account, no node-role access\nScaling: HPA per service, Auto Mode or Karpenter for nodes\nRisks: upgrade backlog, add-on sprawl, two people own the platform\nMitigations: upgrade calendar, version policy, managed add-ons only\nRevisit if: platform team shrinks or on-prem Kubernetes is retired",
      },
    ],
    faq: [
      { q: "Is EKS more expensive than ECS?", a: "EKS adds a per-cluster control plane fee and usually more tooling. The compute itself (Fargate or EC2) costs the same on both, so the real difference is the fee plus the staff time to operate the cluster." },
      { q: "Can I move from ECS to EKS later?", a: "Yes. The container images stay the same. You rewrite task definitions as Kubernetes manifests and map task roles to service accounts, so keeping images and configuration clean makes a later move easier." },
      { q: "What is EKS Auto Mode?", a: "A way of running EKS where AWS manages the worker nodes and several core components, such as scaling, load balancing and storage drivers. You still choose the Kubernetes version and deploy your own workloads." },
    ],
  },

  "aws-runtime-platforms/aws-lambda-api-gateway-lab": {
    plain: [
      "AWS Lambda runs a function when something happens, such as an HTTP request or a file landing in S3. You upload the code; AWS starts a small environment to run it, scales up when many requests arrive and scales to zero when none do. You pay per request and for the time your code runs.",
      "Amazon API Gateway gives the function a public HTTPS address. A client calls GET /files/42, API Gateway turns the request into an event and invokes the function, then sends the function's answer back as an HTTP response. The HTTP API type is the simple, cheaper choice for this.",
      "There are limits to respect. An HTTP API waits at most 30 seconds for the function. A synchronous request or response can be at most 6 MB. Big uploads should go straight to S3 with a presigned URL, and long jobs should go onto a queue.",
      "The first request to a new copy of your function is slower, because Lambda has to start the runtime and load your code. This is a cold start. Later requests reuse the warm copy. Watching cold and warm times, and how many copies run at once, is how you size a Lambda API.",
    ],
    deepDive: [
      {
        heading: "Wiring API Gateway to Lambda",
        body: "API Gateway has REST APIs and HTTP APIs. HTTP APIs are cheaper and simpler and support JWT authorizers, Lambda authorizers and CORS settings; REST APIs add features such as API keys with usage plans, request validation and direct AWS WAF attachment. For a small Lambda backend, start with an HTTP API.\n\nA route such as GET /files/{id} links to a Lambda proxy integration. API Gateway needs permission to invoke the function, granted by a resource-based policy on the function (lambda add-permission with principal apigateway.amazonaws.com and the API's source ARN). The console adds it for you; infrastructure as code must add it explicitly. HTTP APIs default to payload format version 2.0, where the method is in requestContext.http.method, the path in rawPath and path variables in pathParameters. The function returns statusCode, headers and body as a string.",
        bullets: ["HTTP API: cheaper, JWT auth, payload format 2.0", "REST API: usage plans, request validation, WAF", "Function needs a resource policy for apigateway.amazonaws.com", "Return body as a string; set isBase64Encoded for binary"],
      },
      {
        heading: "Payload size and timeouts on both sides",
        body: "Two services, two sets of limits. Lambda allows 6 MB for a synchronous request and 6 MB for the response, and 1 MB for asynchronous invocations. HTTP APIs accept payloads up to 10 MB, so the Lambda limit bites first. For file uploads, have the API return a presigned S3 URL and let the client upload directly.\n\nTimeouts work the same way. The Lambda function timeout defaults to 3 seconds and can be raised a long way, but an HTTP API's integration timeout is at most 30 seconds. If the function runs longer, the client receives a 503 while the function keeps running and billing. Set the function timeout a little below the API's, and move slow work (such as processing a large file) to SQS and a worker, returning 202 Accepted with a job ID the client can poll.",
        visual: {
          type: "compare",
          title: "Do it in the request or hand it off?",
          columns: [
            { title: "Handle inside the request", points: ["Finishes in well under 30 seconds", "Payload under 6 MB", "Client needs the answer now", "Example: look up a file's status"] },
            { title: "Hand off to a queue", points: ["Work can take minutes", "Large files via S3 presigned URLs", "Return 202 with a job ID", "Example: process an uploaded CSV"] },
          ],
        },
      },
      {
        heading: "Concurrency: reserved, provisioned and throttling",
        body: "Concurrency is how many requests a function handles at the same instant. A handy estimate is requests per second times average duration in seconds: 200 requests per second at 250 ms needs about 50 concurrent environments. Each Region has an account concurrency quota, 1,000 by default, shared by all functions; new accounts can start lower and AWS raises it with usage.\n\nReserved concurrency carves part of that pool out for one function. It guarantees capacity and caps the function, which protects a database from too many connections. Setting it to 0 stops all invocations, a handy emergency brake. Provisioned concurrency keeps a number of environments initialised so they never cold start, and you pay for them while configured. When a function is throttled, API Gateway returns a 429 or 5xx and the Throttles metric rises in CloudWatch.",
        bullets: ["Concurrency is about RPS x duration", "Default account quota: 1,000 per Region", "Reserved: guarantee plus cap; 0 disables", "Provisioned: no cold starts, billed while on"],
      },
      {
        heading: "Measuring cold and warm latency",
        body: "Every invocation writes a REPORT line to CloudWatch Logs with Duration, Billed Duration, Memory Size and Max Memory Used. Cold starts add Init Duration, the time spent starting the runtime and running code outside the handler. Compare p50 and p99 of Duration, and count how many lines include Init Duration, to see how often users hit a cold start.\n\nTo reduce cold starts, keep the deployment package small, create SDK clients once outside the handler so warm calls reuse them, and avoid heavy imports. More memory also means proportionally more CPU, so a function at 1,024 MB may start and run faster than at 128 MB and cost about the same overall. Measure end-to-end latency too: API Gateway adds its own overhead, which appears in the API's Latency and IntegrationLatency metrics.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Life of a Lambda execution environment",
        steps: [
          { label: "Init", detail: "Start runtime, run code outside the handler" },
          { label: "Invoke", detail: "Run the handler for one request" },
          { label: "Idle and frozen", detail: "Kept warm for possible reuse" },
          { label: "Reused for next request", detail: "Warm start, no Init Duration" },
          { label: "Shut down", detail: "After idle time or a new version" },
        ],
      },
    ],
    examples: [
      {
        title: "Lab: deploy GET /files/{id} as an HTTP API",
        explanation: "Prerequisites: an execution role for Lambda with the AWSLambdaBasicExecutionRole managed policy, the handler from the explainer saved as app.py, and a budget alert. Cost: Lambda and HTTP APIs have pay-per-request pricing and a small test usually stays within the Free Tier; check current terms. Step 1: zip and create the function. Step 2: quick-create an HTTP API targeting it, which also adds the invoke permission. Step 3: add the route. Evidence: curl returns JSON with status processed. Cleanup: delete the API, the function and the log group.",
        code: {
          lang: "bash",
          code: "zip fn.zip app.py\naws lambda create-function --function-name files-get --runtime python3.13 \\\n  --handler app.handler --zip-file fileb://fn.zip --timeout 10 --memory-size 512 \\\n  --role arn:aws:iam::111122223333:role/files-lambda-basic\nAPI=$(aws apigatewayv2 create-api --name files-http --protocol-type HTTP \\\n  --target arn:aws:lambda:eu-west-1:111122223333:function:files-get \\\n  --query ApiId --output text)\n# Quick create adds a default route; also add GET /files/{id} to the same integration\ncurl https://$API.execute-api.eu-west-1.amazonaws.com/files/42",
        },
      },
      {
        title: "Measure cold starts and cap concurrency",
        explanation: "Step 1: send 50 requests after the function has been idle for a while. Step 2: query the REPORT lines with CloudWatch Logs Insights to compare cold and warm durations. Evidence: a few lines show Init Duration of a few hundred milliseconds; warm calls are much faster. Step 3: set reserved concurrency to 5 and run a load test with 50 parallel requests. Evidence: some calls fail with throttling, and the function's Throttles metric rises. Rollback: delete the reserved concurrency setting.",
        code: {
          lang: "bash",
          code: "# Logs Insights query on /aws/lambda/files-get\n# filter @type = \"REPORT\"\n# | stats count(@initDuration) as cold, count(*) as total,\n#         pct(@duration, 50) as p50, pct(@duration, 99) as p99\naws lambda put-function-concurrency --function-name files-get \\\n  --reserved-concurrent-executions 5\n# after the test:\naws lambda delete-function-concurrency --function-name files-get",
        },
      },
    ],
    cheatSheet: [
      "HTTP API max integration timeout: 30 s; set the function timeout just below it",
      "Lambda payload: 6 MB sync request and response, 1 MB async",
      "Default Lambda timeout is 3 s; memory 128 to 10,240 MB, CPU scales with memory",
      "Concurrency needed is about requests per second x average duration in seconds",
      "Account concurrency default: 1,000 per Region, shared by all functions",
      "Reserved concurrency caps and guarantees; 0 stops the function",
      "Cold starts: REPORT lines with Init Duration; fix with smaller code or provisioned concurrency",
      "Big files: presigned S3 URLs, not the API payload",
    ],
    quiz: [
      {
        q: "A function behind an HTTP API sometimes runs for 45 seconds. What does the client see?",
        options: ["A normal 200 after 45 seconds", "A 429 throttle error", "A 503 error after about 30 seconds", "Nothing until the function ends"],
        answer: 2,
        why: "HTTP APIs stop waiting at the 30-second integration timeout and return an error.",
      },
      {
        q: "Users need to upload 50 MB files. What is the right design?",
        options: ["Raise the Lambda payload limit", "Return a presigned S3 URL and upload directly to S3", "Use a REST API instead of an HTTP API", "Split the file into base64 chunks in the API"],
        answer: 1,
        why: "Synchronous Lambda payloads are capped at 6 MB; S3 presigned uploads avoid the limit entirely.",
      },
      {
        q: "An API serves 400 requests per second at 100 ms each. About how much concurrency does it use?",
        options: ["4", "400", "4,000", "40"],
        answer: 3,
        why: "400 x 0.1 = 40 concurrent executions.",
      },
      {
        q: "How do you spot cold starts in the logs?",
        options: ["REPORT lines that include Init Duration", "START lines with a request ID", "Lines with Billed Duration", "Errors in the API access log"],
        answer: 0,
        why: "Only invocations that initialised a new environment report Init Duration.",
      },
      {
        q: "Which setting protects a small database from too many Lambda connections?",
        options: ["Provisioned concurrency", "A longer timeout", "Reserved concurrency set to a safe cap", "More memory"],
        answer: 2,
        why: "Reserved concurrency limits how many copies of the function can run at once.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Extend the handler to return 404 when the id is not one of 1, 2 or 42, and a JSON error body.",
        hint: "Check pathParameters and return a dict with statusCode and a string body.",
        solution: "import json\nKNOWN = {\"1\", \"2\", \"42\"}\ndef handler(event, context):\n    fid = (event.get(\"pathParameters\") or {}).get(\"id\")\n    if fid not in KNOWN:\n        return {\"statusCode\": 404, \"body\": json.dumps({\"error\": \"not found\"})}\n    return {\"statusCode\": 200, \"body\": json.dumps({\"id\": fid})}",
      },
      {
        level: "medium",
        task: "Choose timeout, memory and reserved concurrency for an API with peaks of 150 requests per second, average 200 ms, p99 1.5 s, in front of a database allowing 100 connections.",
        hint: "Compute peak concurrency, leave headroom, respect the database limit.",
        solution: "Peak concurrency: 150 x 0.2 = 30, use p99 bursts to allow about 60\nReserved concurrency: 80 (below the 100 DB connections, room for admin tools)\nTimeout: 5 s (well above p99, far below the 30 s API limit)\nMemory: test 512 and 1,024 MB; keep the cheaper one that meets p99\nConsider RDS Proxy if connections still run short",
      },
      {
        level: "hard",
        task: "Redesign POST /files/{id}/process, which takes up to 4 minutes, so it works behind an HTTP API.",
        hint: "Make the request fast and let a queue and worker do the slow part.",
        solution: "POST handler: validate, write job (id, status QUEUED) to DynamoDB,\n  send message to SQS, return 202 with {\"jobId\": ...} in under 1 s\nWorker Lambda: SQS event source, timeout 5 min,\n  queue visibility timeout at least 6 x the function timeout\nWorker updates the job to DONE or FAILED; failures go to a DLQ\nGET /jobs/{jobId}: returns status for the client to poll\nIdempotency: skip jobs already DONE when a message is redelivered",
      },
    ],
    faq: [
      { q: "HTTP API or REST API?", a: "Choose an HTTP API for a simple Lambda backend with JWT auth; it is cheaper and faster to set up. Choose a REST API when you need usage plans and API keys, request validation, or direct WAF attachment." },
      { q: "Are cold starts a real problem?", a: "For most APIs they affect a small share of requests and add from tens of milliseconds to around a second, depending on runtime and package size. Measure first; use provisioned concurrency only where latency targets demand it." },
      { q: "Can Lambda run for a long time?", a: "Lambda functions can run for many minutes, but an API request cannot wait that long. Put long work behind a queue and give the client a job ID to check." },
      { q: "Does Lambda need to be in a VPC?", a: "Only if it must reach private resources such as an RDS database. A function attached to a VPC uses your subnets, so calls to the internet then need NAT or VPC endpoints." },
    ],
  },
};

export default extra;
