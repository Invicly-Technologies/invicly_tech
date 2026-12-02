import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-runtime-platforms/aws-ec2-fleet-operation": {
    summary:
      "An EC2 fleet is a group of identical virtual machines that an Auto Scaling group keeps at the size you ask for. A launch template says how to build each instance (AMI, instance type, disk, role, security group, start-up script), and an Application Load Balancer sends traffic only to instances that pass its health check. Add Session Manager for shell access and you get servers that replace themselves when they fail and never need an open SSH port.",
    analogy:
      "The launch template is a recipe, the Auto Scaling group is a kitchen manager who keeps exactly the right number of dishes on the counter, and the load balancer is the waiter who only serves the dishes that pass inspection.",
    visuals: [
      {
        type: "cycle",
        title: "How the fleet heals itself",
        steps: [
          { label: "ALB health check fails", detail: "GET /health returns errors or times out" },
          { label: "Target marked unhealthy", detail: "ALB stops sending it traffic" },
          { label: "ASG sees ELB health status", detail: "Health check type is ELB" },
          { label: "Instance terminated", detail: "Replaced from the launch template" },
          { label: "New instance passes checks", detail: "After the grace period, back in service" },
        ],
      },
      {
        type: "layers",
        title: "What a launch template defines",
        layers: [
          { label: "User data", detail: "Start-up script that installs and starts the app" },
          { label: "Instance profile", detail: "IAM role for the app and for Session Manager" },
          { label: "Network settings", detail: "Security group; subnets come from the ASG" },
          { label: "EBS volumes", detail: "Root volume type and size, encryption" },
          { label: "AMI and instance type", detail: "The base image and the hardware size" },
        ],
      },
    ],
    keyPoints: [
      "Launch templates are versioned; the ASG can follow the latest or default version.",
      "Set the ASG health check type to ELB so it replaces instances the load balancer marks unhealthy.",
      "Spread the ASG over private subnets in at least two Availability Zones.",
      "Session Manager gives a logged shell through IAM, with no SSH keys and no inbound ports.",
      "Treat instances as disposable: keep state in S3, EBS snapshots or a database, never only on one box.",
    ],
    terms: [
      { term: "AMI", meaning: "Amazon Machine Image: the disk image an instance boots from, specific to one Region." },
      { term: "EBS", meaning: "Elastic Block Store: network disks attached to an instance, such as gp3 volumes." },
      { term: "Launch template", meaning: "A versioned set of settings used to launch instances." },
      { term: "Auto Scaling group", meaning: "Keeps a desired number of instances running between a minimum and maximum." },
      { term: "Target group", meaning: "The list of targets a load balancer sends traffic to, with its health check." },
      { term: "Session Manager", meaning: "A Systems Manager feature that opens shell sessions through the SSM Agent." },
    ],
    example: {
      lang: "bash",
      code: "aws autoscaling create-auto-scaling-group \\\n  --auto-scaling-group-name files-web \\\n  --launch-template LaunchTemplateName=files-web,Version='$Latest' \\\n  --min-size 2 --max-size 4 --desired-capacity 2 \\\n  --vpc-zone-identifier \"subnet-0appaexample,subnet-0appbexample\" \\\n  --target-group-arns arn:aws:elasticloadbalancing:eu-west-1:111122223333:targetgroup/files-web/0123456789abcdef \\\n  --health-check-type ELB --health-check-grace-period 120",
      caption: "Replace the placeholder subnet IDs (comma separated, no spaces) and target group ARN with your own.",
    },
    pitfalls: [
      "Leaving the health check type as EC2, so instances with a crashed app keep running because the VM itself is fine.",
      "A grace period shorter than the boot time, so new instances are killed before the app starts and the fleet loops.",
      "Hard-coding a Region-specific AMI ID in scripts and wondering why it fails in another Region.",
    ],
    check: [
      { q: "Why use health check type ELB on the Auto Scaling group?", a: "So the group replaces instances that the load balancer finds unhealthy at the app level, not only failed VMs." },
      { q: "What does an instance need for Session Manager to work?", a: "A running SSM Agent, an instance profile with AmazonSSMManagedInstanceCore, and outbound HTTPS to Systems Manager through NAT or VPC endpoints." },
      { q: "How do you roll a new AMI out to the fleet?", a: "Create a new launch template version and start an instance refresh on the Auto Scaling group." },
    ],
  },

  "aws-runtime-platforms/aws-ecs-fargate-practical": {
    summary:
      "Amazon ECS runs containers for you, and Fargate supplies the compute so there are no servers to patch. You push an image to Amazon ECR, describe how to run it in a task definition, and an ECS service keeps the desired number of tasks running, replacing failures and rolling out new versions. Two IAM roles matter: the execution role lets ECS pull the image and write logs, and the task role is what your code uses to call AWS.",
    analogy:
      "The image is a packed lunch, the task definition is the label saying how much space it needs, and the ECS service is the canteen manager who makes sure the right number of lunches is always out.",
    visuals: [
      {
        type: "flow",
        title: "From Dockerfile to a running service",
        steps: [
          { label: "Build image", detail: "docker build, tag with a version" },
          { label: "Push to ECR", detail: "Private registry in your account" },
          { label: "Register task definition", detail: "Image, CPU, memory, roles, logs, port" },
          { label: "Create or update service", detail: "Desired count, subnets, security group" },
          { label: "Rolling deployment", detail: "New tasks pass health checks, old ones stop" },
        ],
      },
      {
        type: "compare",
        title: "Execution role versus task role",
        columns: [
          { title: "Task execution role", points: ["Used by the ECS agent and Fargate", "Pulls the image from ECR", "Writes logs to CloudWatch Logs", "Reads secrets injected as environment variables"] },
          { title: "Task role", points: ["Used by your application code", "Calls S3, SQS, DynamoDB and so on", "Credentials come from the task metadata endpoint", "Keep it to the least privilege the app needs"] },
        ],
      },
    ],
    keyPoints: [
      "Fargate tasks always use the awsvpc network mode, so each task gets its own network interface and security group.",
      "Pick a valid Fargate CPU and memory pair, for example 256 CPU units with 512 MB.",
      "Send container logs to CloudWatch Logs with the awslogs log driver.",
      "Tag images with a version or commit SHA, not only latest, so you can roll back.",
      "Turn on the deployment circuit breaker with rollback so a broken release stops itself.",
    ],
    terms: [
      { term: "Amazon ECR", meaning: "Elastic Container Registry: a private container image registry." },
      { term: "Task definition", meaning: "A versioned JSON description of one or more containers and their settings." },
      { term: "Task", meaning: "One running copy of a task definition." },
      { term: "Service", meaning: "Keeps a desired number of tasks running and handles deployments." },
      { term: "Fargate", meaning: "Serverless compute for containers; you pay for the vCPU and memory each task requests." },
      { term: "Circuit breaker", meaning: "ECS deployment setting that stops and can roll back a failing deployment." },
    ],
    example: {
      lang: "bash",
      code: "ACCT=111122223333; REGION=eu-west-1\nREPO=$ACCT.dkr.ecr.$REGION.amazonaws.com/files-api\naws ecr create-repository --repository-name files-api\naws ecr get-login-password --region $REGION \\\n  | docker login --username AWS --password-stdin $ACCT.dkr.ecr.$REGION.amazonaws.com\ndocker build -t $REPO:1.0.0 .\ndocker push $REPO:1.0.0",
      caption: "The account ID is a placeholder. Build for the CPU architecture your task definition declares (X86_64 or ARM64).",
    },
    pitfalls: [
      "Giving S3 permissions to the execution role and wondering why the app still gets AccessDenied; the app uses the task role.",
      "Running tasks in private subnets with no NAT or ECR, S3 and Logs endpoints, so image pulls fail.",
      "Building an arm64 image on a laptop and running it on an X86_64 task, which fails with an exec format error.",
    ],
    check: [
      { q: "Which role lets Fargate pull your image from ECR?", a: "The task execution role." },
      { q: "With minimumHealthyPercent 100 and maximumPercent 200, how does a deployment of 2 tasks proceed?", a: "ECS starts up to 2 new tasks alongside the 2 old ones, waits for the new ones to be healthy, then stops the old ones." },
      { q: "Where do you look when a task stops right after starting?", a: "The stopped reason on the task in ECS, then the container's log stream in CloudWatch Logs." },
    ],
  },

  "aws-runtime-platforms/aws-eks-or-ecs": {
    summary:
      "Amazon ECS and Amazon EKS both run containers on AWS, but they make different trade-offs. ECS is an AWS-native orchestrator with no control plane to pay for or upgrade, while EKS runs upstream Kubernetes, which brings its huge tool ecosystem and portability along with more moving parts. The right choice depends less on the workload than on the team that has to run it.",
    analogy:
      "ECS is a company car with servicing included; EKS is a kit car you can tune endlessly, as long as someone in the team enjoys maintaining it.",
    visuals: [
      {
        type: "compare",
        title: "ECS and EKS for the same container workload",
        columns: [
          { title: "Amazon ECS", points: ["No control plane fee or version upgrades", "Task definitions and services, AWS APIs", "Task roles for AWS access", "Service auto scaling and capacity providers"] },
          { title: "Amazon EKS", points: ["Hourly fee per cluster, regular Kubernetes upgrades", "Kubernetes manifests, Helm, operators", "EKS Pod Identity or IRSA for AWS access", "HPA plus Karpenter, Cluster Autoscaler or Auto Mode"] },
        ],
      },
      {
        type: "tree",
        title: "Compute options under each orchestrator",
        root: "Where containers run",
        children: [
          { label: "ECS", children: ["Fargate: no servers", "EC2 capacity provider: your instances", "ECS Managed Instances: AWS-managed EC2"] },
          { label: "EKS", children: ["Fargate profiles: no nodes, some limits", "Managed node groups: AWS-managed EC2 nodes", "Self-managed nodes", "EKS Auto Mode: AWS manages nodes and core add-ons"] },
        ],
      },
    ],
    keyPoints: [
      "ECS has less to operate; EKS gives Kubernetes APIs, tooling and portability.",
      "An EKS cluster needs version upgrades on a schedule, plus add-ons such as the VPC CNI and CoreDNS kept current.",
      "Workload identity maps cleanly: ECS task role equals an EKS Pod Identity association on a service account.",
      "Fargate removes node management on both, at a higher per-unit price than well-used EC2.",
      "Choose EKS when the team already knows Kubernetes or needs its ecosystem, not to look modern.",
    ],
    terms: [
      { term: "Control plane", meaning: "The managed API server and scheduler of a cluster; EKS charges per cluster-hour for it." },
      { term: "Managed node group", meaning: "EC2 worker nodes for EKS that AWS creates and updates for you." },
      { term: "EKS Pod Identity", meaning: "Links a Kubernetes service account to an IAM role so pods get AWS credentials." },
      { term: "IRSA", meaning: "IAM roles for service accounts: the older OIDC-based way to give pods IAM roles." },
      { term: "Karpenter", meaning: "An open-source node autoscaler that launches right-sized EC2 nodes for pending pods." },
      { term: "Capacity provider", meaning: "ECS setting that decides whether tasks run on Fargate, Fargate Spot or EC2." },
    ],
    pitfalls: [
      "Picking EKS for a three-service app with no Kubernetes skills, then falling behind on version upgrades.",
      "Forgetting that EKS clusters on versions past standard support are billed at the higher extended support rate.",
      "Giving pods the node's instance role instead of per-workload identity, so every pod shares one set of permissions.",
    ],
    check: [
      { q: "What is the ECS equivalent of an EKS Pod Identity association?", a: "The task role in the task definition." },
      { q: "Name one recurring operational job EKS adds that ECS does not have.", a: "Upgrading the Kubernetes control plane version and the cluster add-ons." },
      { q: "When does EKS pay off?", a: "When you need Kubernetes features or tools, run the same platform in several places, or already have a skilled Kubernetes team." },
    ],
  },

  "aws-runtime-platforms/aws-lambda-api-gateway-lab": {
    summary:
      "AWS Lambda runs your function only when an event arrives, and Amazon API Gateway turns HTTPS requests into those events. Together they give you a small HTTP API with no servers, billed per request and per millisecond of run time. The design limits are what you must learn: payload sizes, timeouts on both services, how many copies of the function can run at once, and the extra delay of a cold start.",
    analogy:
      "Lambda is a taxi rank: cars appear when passengers arrive, the first one may take a moment to start its engine, and the rank has a limit on how many cars can be out at once.",
    visuals: [
      {
        type: "sequence",
        title: "One request through an HTTP API and Lambda",
        actors: ["Client", "API Gateway", "Lambda service", "Function code"],
        messages: [
          { from: 0, to: 1, label: "GET /files/42 over HTTPS" },
          { from: 1, to: 2, label: "Invoke with payload format 2.0 event" },
          { from: 2, to: 3, label: "Cold start: init, then handler(event)" },
          { from: 3, to: 2, label: "Return statusCode, headers, body" },
          { from: 2, to: 1, label: "Response within the integration timeout" },
          { from: 1, to: 0, label: "HTTP 200 with JSON" },
        ],
      },
    ],
    keyPoints: [
      "HTTP APIs have a 30-second maximum integration timeout, so keep request work short and push long jobs to a queue.",
      "Synchronous Lambda payloads are limited to 6 MB each way; send large files through S3 presigned URLs.",
      "The default function timeout is 3 seconds; set it just above your real worst case.",
      "Concurrency is about requests per second times average duration; the default account quota is 1,000 per Region, and new accounts may start lower.",
      "Cold starts show as Init Duration in the REPORT log line; provisioned concurrency removes them for a price.",
    ],
    terms: [
      { term: "HTTP API", meaning: "The lighter, cheaper API Gateway API type, good for Lambda proxies and JWT auth." },
      { term: "Proxy integration", meaning: "API Gateway passes the whole request to Lambda and returns what Lambda gives back." },
      { term: "Concurrency", meaning: "The number of function instances handling requests at the same moment." },
      { term: "Reserved concurrency", meaning: "Guarantees and caps the concurrency one function can use." },
      { term: "Provisioned concurrency", meaning: "Keeps a set number of environments initialised to avoid cold starts; billed while on." },
      { term: "Cold start", meaning: "The first request to a new execution environment, which must load the runtime and your code." },
    ],
    example: {
      lang: "python",
      code: "import json\n\ndef handler(event, context):\n    method = event[\"requestContext\"][\"http\"][\"method\"]\n    file_id = (event.get(\"pathParameters\") or {}).get(\"id\")\n    if method != \"GET\" or not file_id:\n        return {\"statusCode\": 400, \"body\": json.dumps({\"error\": \"bad request\"})}\n    return {\n        \"statusCode\": 200,\n        \"headers\": {\"content-type\": \"application/json\"},\n        \"body\": json.dumps({\"id\": file_id, \"status\": \"processed\"}),\n    }",
      caption: "A handler for an HTTP API route GET /files/{id} using payload format version 2.0.",
    },
    pitfalls: [
      "Setting a 60-second function timeout behind an HTTP API, so clients get a 503 at 30 seconds while the function keeps running and billing.",
      "Uploading files through the API and hitting the payload limit instead of using presigned S3 URLs.",
      "Letting one busy function use all account concurrency and throttle every other function in the Region.",
    ],
    check: [
      { q: "An API gets 200 requests per second and each call takes 250 ms. Roughly what concurrency does it need?", a: "About 50 (200 x 0.25)." },
      { q: "Where do you see whether a request was a cold start?", a: "In the function's REPORT log line in CloudWatch Logs, which includes Init Duration only for cold starts." },
      { q: "What does reserved concurrency do?", a: "It sets aside that much of the account's concurrency for the function and also caps the function at that level." },
    ],
  },
};

export default explainers;
