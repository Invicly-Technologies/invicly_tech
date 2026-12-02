import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-app-networking/aws-vpc-traffic-path": {
    plain: [
      "When you create resources on AWS, they need a network to live in. That network is a VPC, short for virtual private cloud. It belongs to your account, sits in one Region, and starts completely closed. Nothing gets in or out until you add the pieces that allow it.",
      "You cut a VPC into smaller ranges called subnets. Each subnet lives in exactly one Availability Zone, which is one group of data centres. For our file-processing service we use two public subnets for the load balancer and the NAT gateway, and two private subnets for the workers and the database, one of each in two zones.",
      "A subnet is not public because of its name. It is public because its route table sends internet traffic to an internet gateway. A private subnet sends internet traffic to a NAT gateway instead. NAT lets the worker download packages or call an outside API, while nobody on the internet can start a connection to the worker.",
      "Two firewalls check traffic. A security group sits on each network interface and only has allow rules. It remembers connections, so replies come back without extra rules. A network ACL sits on the whole subnet, has numbered allow and deny rules, and does not remember anything, so you must allow the replies too.",
      "NAT is handy but not free. You pay for every hour each NAT gateway exists and for every gigabyte it processes. In a lab, delete it as soon as you finish. In production, send S3 and DynamoDB traffic through free gateway endpoints so it never touches NAT.",
    ],
    deepDive: [
      {
        heading: "Planning CIDR blocks you will not regret",
        body: "Pick the VPC range first, because it is awkward to change later. A /16 such as 10.0.0.0/16 gives 65,536 addresses and plenty of room. VPC blocks can be between /16 and /28. Choose a range that does not overlap your office network, home VPN or any other VPC you might connect, because overlapping ranges cannot be routed to each other.\n\nThen carve subnets. A simple, readable plan uses /24 subnets and puts the zone and tier in the third number: 10.0.1.0/24 and 10.0.2.0/24 for public, 10.0.11.0/24 and 10.0.12.0/24 for private apps, 10.0.21.0/24 and 10.0.22.0/24 for data. AWS keeps five addresses in each subnet: the network address, the VPC router, the DNS server, one reserved for future use and the broadcast address. So a /24 has 251 usable addresses, and a /28 has only 11.",
        bullets: ["VPC size: /16 (largest) to /28 (smallest)", "Five reserved addresses per subnet", "Leave unused ranges for later tiers or zones", "Avoid 172.17.0.0/16 if you run Docker locally; it is Docker's default bridge"],
      },
      {
        heading: "How route tables decide the next hop",
        body: "Every subnet is associated with exactly one route table. If you do not choose one, it uses the VPC's main route table. Each route has a destination range and a target. AWS always picks the most specific match, the longest prefix. Every table has a local route for the VPC range, so all subnets can reach each other by default.\n\nA public route table adds 0.0.0.0/0 to the internet gateway. A private one adds 0.0.0.0/0 to a NAT gateway in the same zone. When a gateway endpoint for S3 is attached, the table gets a route to the S3 prefix list, which is more specific than 0.0.0.0/0, so S3 traffic takes the endpoint and skips NAT. Reading a route table from top to bottom is not how it works; specificity wins.",
        visual: {
          type: "layers",
          title: "Routes in the private app route table",
          layers: [
            { label: "10.0.0.0/16 to local", detail: "Traffic inside the VPC stays inside" },
            { label: "S3 prefix list to vpce-...", detail: "More specific than the default, so S3 skips NAT" },
            { label: "0.0.0.0/0 to nat-...", detail: "Everything else leaves through NAT in this zone" },
          ],
        },
      },
      {
        heading: "Security groups first, NACLs as a backstop",
        body: "Security groups do most of the work. Because they can reference other security groups, you can write rules by role instead of by IP: the database group allows 5432 only from the worker group, and the worker group allows 8080 only from the load balancer group. When instances scale in and out, the rules still hold.\n\nNetwork ACLs are evaluated in rule-number order, and the first match wins. The default NACL allows all traffic both ways, which is fine for most designs. If you add a custom NACL, remember it is stateless. An inbound allow for 443 is not enough; you also need an outbound allow for the ephemeral ports the client used, typically 1024 to 65535. Use NACLs for broad rules, such as blocking a known bad range for a whole subnet.",
        bullets: ["SG rule example: allow TCP 5432 from sg-workers", "NACL rules: lowest number checked first", "New custom NACLs deny everything until you add rules"],
      },
      {
        heading: "Egress choices and what NAT really costs",
        body: "A public NAT gateway lives in a public subnet with an Elastic IP. Pricing is per hour plus per GB processed; the AWS pricing examples show $0.045 per hour and $0.045 per GB in US East (Ohio), and public IPv4 addresses also cost $0.005 per hour. Always check the pricing page for your Region.\n\nDo the sum for one month: two NAT gateways for high availability run about 730 hours each, roughly $66 before any data. If the workers pull 500 GB a month from S3 through NAT, that adds about $22 for traffic that a free gateway endpoint would carry. For labs, one NAT gateway, or none at all with endpoints for every AWS service you call, keeps the bill small. AWS also offers regional NAT gateways that span zones automatically; read the VPC guide before choosing one.",
        bullets: ["One NAT per AZ: resilient, but costs per gateway", "Gateway endpoints for S3 and DynamoDB: free", "IPv6 outbound only: egress-only internet gateway, no NAT charge"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "File-processing VPC across two zones",
        root: "VPC 10.0.0.0/16",
        children: [
          { label: "Public subnets", children: ["10.0.1.0/24 in zone a", "10.0.2.0/24 in zone b", "ALB and NAT gateway"] },
          { label: "Private app subnets", children: ["10.0.11.0/24 in zone a", "10.0.12.0/24 in zone b", "Workers and containers"] },
          { label: "Private data subnets", children: ["10.0.21.0/24 in zone a", "10.0.22.0/24 in zone b", "Database, no internet route"] },
          { label: "Gateways", children: ["Internet gateway", "S3 gateway endpoint"] },
        ],
      },
    ],
    examples: [
      {
        title: "Build a two-tier VPC with the CLI and clean it up",
        explanation: "Prerequisites: a sandbox account, a budget alert and an SSO profile. Step 1: create the VPC and turn on DNS hostnames. Step 2: create one public and one private subnet. Step 3: create and attach an internet gateway, then a public route table with 0.0.0.0/0 to it. Evidence: describe-route-tables shows the igw route on the public subnet only. This lab skips NAT so it costs nothing. Cleanup: delete the subnets, detach and delete the internet gateway, delete the route table, then the VPC.",
        code: {
          lang: "bash",
          code: "VPC=$(aws ec2 create-vpc --cidr-block 10.0.0.0/16 --query Vpc.VpcId --output text)\naws ec2 modify-vpc-attribute --vpc-id $VPC --enable-dns-hostnames\nPUB=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.0.1.0/24 \\\n  --availability-zone eu-west-1a --query Subnet.SubnetId --output text)\nPRIV=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.0.11.0/24 \\\n  --availability-zone eu-west-1a --query Subnet.SubnetId --output text)\nIGW=$(aws ec2 create-internet-gateway --query InternetGateway.InternetGatewayId --output text)\naws ec2 attach-internet-gateway --vpc-id $VPC --internet-gateway-id $IGW\nRT=$(aws ec2 create-route-table --vpc-id $VPC --query RouteTable.RouteTableId --output text)\naws ec2 create-route --route-table-id $RT --destination-cidr-block 0.0.0.0/0 --gateway-id $IGW\naws ec2 associate-route-table --route-table-id $RT --subnet-id $PUB",
        },
      },
      {
        title: "A worker cannot reach the internet: trace it hop by hop",
        explanation: "A worker in 10.0.11.0/24 times out calling an outside API. Step 1: check the subnet's route table. It shows 0.0.0.0/0 to a NAT gateway, good. Step 2: check the NAT gateway. It is in the private subnet, not a public one, so it has no path to the internet gateway. That is the fault. Step 3: create a new NAT gateway in 10.0.1.0/24, point the private route at it and delete the wrong one. Evidence: curl from the worker now returns a response, and the NAT gateway's BytesOutToDestination metric rises in CloudWatch. Also confirm the security group allows outbound 443.",
        code: {
          lang: "bash",
          code: "aws ec2 describe-nat-gateways \\\n  --query \"NatGateways[].[NatGatewayId,SubnetId,State]\" --output table\n# Is that SubnetId one whose route table points 0.0.0.0/0 to an igw?\naws ec2 describe-route-tables \\\n  --filters Name=association.subnet-id,Values=subnet-0pub1example \\\n  --query \"RouteTables[].Routes[].GatewayId\"",
        },
      },
    ],
    cheatSheet: [
      "Public subnet = route 0.0.0.0/0 to an internet gateway; private = no such route",
      "AWS reserves 5 IPs per subnet: a /24 has 251 usable, a /28 has 11",
      "Longest prefix wins in a route table, not the order of the rows",
      "Security group: stateful, allow only, per interface; NACL: stateless, allow and deny, per subnet",
      "Custom NACL needs outbound ephemeral ports 1024-65535 for replies",
      "NAT gateway lives in a public subnet and bills per hour plus per GB processed",
      "Use free S3 and DynamoDB gateway endpoints to keep heavy traffic off NAT",
      "Delete NAT gateways and release Elastic IPs at the end of every lab",
    ],
    quiz: [
      {
        q: "Which change turns a private subnet into a public one?",
        options: ["Renaming it to public-a", "Turning on auto-assign public IPv4", "Associating it with a route table that sends 0.0.0.0/0 to an internet gateway", "Attaching the default NACL"],
        answer: 2,
        why: "Being public is a routing fact: the subnet needs a default route to an internet gateway.",
      },
      {
        q: "A custom NACL allows inbound TCP 443, but clients get no reply. What is the most likely fix?",
        options: ["Allow outbound ephemeral ports 1024-65535", "Add an outbound security group rule for 443", "Add a NAT gateway", "Move the instance to another zone"],
        answer: 0,
        why: "NACLs are stateless, so return traffic to the client's ephemeral port needs its own outbound rule.",
      },
      {
        q: "How many usable addresses does a /26 subnet have in a VPC?",
        options: ["64", "62", "56", "59"],
        answer: 3,
        why: "A /26 has 64 addresses and AWS reserves 5, leaving 59.",
      },
      {
        q: "Workers pull 2 TB a month from S3 through NAT. What is the cheapest change that keeps them private?",
        options: ["Move workers to public subnets", "Add an S3 gateway endpoint to the private route tables", "Add a second NAT gateway", "Use a larger instance type"],
        answer: 1,
        why: "A gateway endpoint carries S3 traffic for free and is more specific than the NAT route.",
      },
      {
        q: "The database security group should accept traffic only from the workers, even as they scale. What rule fits best?",
        options: ["Allow 5432 from 0.0.0.0/0", "Allow 5432 from the private subnet CIDR in a NACL", "Allow 5432 from the workers' security group", "Allow all traffic from the VPC CIDR"],
        answer: 2,
        why: "Referencing a security group follows the workers wherever they are, with no IP lists to maintain.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Plan a VPC for two zones with a public, private app and private data subnet in each. Give every CIDR.",
        hint: "Start from 10.0.0.0/16 and use /24 subnets with a readable numbering scheme.",
        solution: "VPC: 10.0.0.0/16\nPublic:  10.0.1.0/24 (a), 10.0.2.0/24 (b)\nApp:     10.0.11.0/24 (a), 10.0.12.0/24 (b)\nData:    10.0.21.0/24 (a), 10.0.22.0/24 (b)\nEach /24 gives 251 usable addresses; the rest of the /16 stays free.",
      },
      {
        level: "medium",
        task: "Write the security group rules for an ALB, a worker fleet on port 8080 and a PostgreSQL database, using group references.",
        hint: "Only the ALB faces the internet. Each tier accepts traffic only from the tier in front of it.",
        solution: "sg-alb:     inbound TCP 443 from 0.0.0.0/0\nsg-workers: inbound TCP 8080 from sg-alb\nsg-db:      inbound TCP 5432 from sg-workers\nOutbound: keep the default allow-all, or limit sg-workers to 443 and 5432.\nNo inbound rule mentions an IP address except the public 443.",
      },
      {
        level: "hard",
        task: "Estimate the monthly egress cost for two NAT gateways processing 300 GB in total, then redesign so S3 and SQS traffic (250 GB) avoids NAT. Use $0.045 per hour and per GB as sample prices.",
        hint: "730 hours a month. S3 can use a free gateway endpoint; SQS needs an interface endpoint, which has its own hourly and per-GB price.",
        solution: "Before: 2 x 730 x 0.045 = 65.70 hours + 300 x 0.045 = 13.50 -> about $79\nAfter: S3 via gateway endpoint (free). SQS via interface endpoint in 2 AZs.\nNAT now processes 50 GB: 65.70 + 2.25 = about $68, plus the SQS endpoint charges.\nIf nothing else needs the internet, remove NAT entirely and rely on endpoints.\nCheck current prices for your Region on the VPC and PrivateLink pricing pages.",
      },
    ],
    faq: [
      { q: "Do I need a NAT gateway for every private subnet?", a: "No. One NAT gateway can serve many subnets. For resilience, production designs usually put one in each zone so a zone failure does not cut egress for the others." },
      { q: "Can I use the default VPC for labs?", a: "Yes for quick tests, but its subnets are all public. Build your own VPC to practise the private subnet patterns real workloads use." },
      { q: "Is a security group enough without a NACL?", a: "For most workloads, yes. Leave the default NACL in place and do fine-grained control with security groups. Add NACL rules only for broad subnet-wide blocks." },
      { q: "Why can't I SSH to an instance in a private subnet?", a: "It has no public address and no inbound internet route, by design. Use Systems Manager Session Manager instead, which needs no open inbound port." },
    ],
  },

  "aws-app-networking/aws-private-aws-apis": {
    plain: [
      "Your worker runs in a private subnet. It still needs to talk to AWS services: read files from S3, take messages from SQS and fetch a secret. Those services have public endpoints on the internet, so without help the worker would need a NAT gateway to reach them.",
      "A VPC endpoint gives the worker a private road instead. There are two kinds. A gateway endpoint works only for S3 and DynamoDB. It adds a route to your route table and costs nothing. An interface endpoint places a small network card with a private IP address in your subnet, and traffic to the service goes to that address.",
      "Interface endpoints rely on DNS. With private DNS turned on, the normal name such as sqs.eu-west-1.amazonaws.com resolves to the private address inside your VPC. Your code does not change at all. It just starts using the private road.",
      "When a private call breaks, check four places. Does the name resolve to a private address? Does the route table include the gateway endpoint? Does the endpoint's security group allow port 443 from the worker? Do the policies on the endpoint, the resource and the role all allow the action?",
    ],
    deepDive: [
      {
        heading: "Gateway endpoints: a route, not an address",
        body: "A gateway endpoint for S3 or DynamoDB does not create anything in your subnet. Instead, AWS adds a route to each route table you select. The destination is a managed prefix list (for example pl-6da54004 style IDs) that holds the service's IP ranges in that Region, and the target is the endpoint. Because that route is more specific than 0.0.0.0/0, traffic to S3 takes the endpoint even when a NAT route exists.\n\nThe limits matter. A gateway endpoint works only for traffic that starts in that VPC, in the same Region. Traffic from your office over VPN, or from a peered VPC, cannot use it. For those cases, S3 also offers interface endpoints. Gateway endpoints have no hourly or data charge, so add one for S3 in nearly every VPC that touches S3.",
        bullets: ["Services: S3 and DynamoDB only", "Associate it with every private route table", "Same Region and same VPC only", "No security group: control access with policies"],
      },
      {
        heading: "Interface endpoints and private DNS",
        body: "An interface endpoint creates one elastic network interface in each subnet you choose, ideally one per zone. Each gets a private IP and a security group. AWS also gives the endpoint its own regional and zonal DNS names.\n\nThe smooth option is private DNS. When it is on, AWS creates a hidden private hosted zone so the standard service name resolves to the endpoint's IPs for anything using the VPC resolver. It needs two VPC settings: enableDnsSupport and enableDnsHostnames, both true. If either is off, the name keeps resolving to public addresses and, with no NAT, calls simply hang.\n\nInterface endpoints are billed per hour in each zone plus per GB. Five services across three zones is fifteen endpoint-hours every hour, so in a lab create only the ones you need.",
        visual: {
          type: "sequence",
          title: "Worker sends a message through an SQS interface endpoint",
          actors: ["Worker", "VPC DNS resolver", "Endpoint interface", "Amazon SQS"],
          messages: [
            { from: 0, to: 1, label: "Resolve sqs.eu-west-1.amazonaws.com" },
            { from: 1, to: 0, label: "10.0.11.87 (private DNS answer)" },
            { from: 0, to: 2, label: "HTTPS 443, allowed by endpoint SG" },
            { from: 2, to: 3, label: "Request over PrivateLink, policy checked" },
            { from: 3, to: 0, label: "200 OK with MessageId" },
          ],
        },
      },
      {
        heading: "Endpoint policies and resource conditions",
        body: "Every endpoint has a policy. The default allows everything, which means the endpoint does not limit anything. You can replace it with a narrower policy, for example allowing only s3:GetObject and s3:PutObject on the uploads bucket. This stops a compromised worker from copying data to an attacker's bucket through your endpoint.\n\nThe other direction is a condition on the resource. A bucket policy can deny any request whose aws:SourceVpce is not your endpoint ID, so the bucket can only be reached from inside your VPC. Be careful: that also blocks you in the console unless you add an exception for an admin role.\n\nRemember the rule from IAM: every policy in the path must allow the call, and any explicit deny wins. An endpoint policy never grants access on its own.",
        bullets: ["Default endpoint policy: full access", "Narrow it to your buckets and actions", "Bucket condition aws:SourceVpce pins access to one endpoint", "Test with a role that should fail, too"],
      },
      {
        heading: "A short troubleshooting order",
        body: "Start by separating network problems from permission problems. A timeout or connection refused points to the network. An AccessDenied error with a message means the request arrived and a policy said no.\n\nFor network faults, work outward from the caller. Resolve the name with dig and see whether you get private addresses. For gateway endpoints, check the subnet's route table for the prefix-list route. For interface endpoints, check that the endpoint has an interface in the caller's zone or subnet and that its security group allows TCP 443 from the caller's security group. For permission faults, read the error: newer AWS messages name the policy type that denied the call, such as an identity-based, resource-based or VPC endpoint policy. CloudTrail also records the vpcEndpointId on requests that came through an endpoint.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Adding private access for the worker, in order",
        steps: [
          { label: "Turn on VPC DNS settings", detail: "DNS support and DNS hostnames" },
          { label: "S3 gateway endpoint", detail: "Associate with private route tables" },
          { label: "Interface endpoints", detail: "SQS and Secrets Manager in both zones" },
          { label: "Endpoint security group", detail: "Allow 443 from the worker SG" },
          { label: "Tighten policies", detail: "Endpoint policy plus aws:SourceVpce on the bucket" },
          { label: "Remove NAT if unused", detail: "Verify calls still work, then delete it" },
        ],
      },
    ],
    examples: [
      {
        title: "Add an S3 gateway endpoint and prove S3 traffic skips NAT",
        explanation: "Prerequisites: the VPC from the previous topic with a private route table. Step 1: create the endpoint and attach it to the private route table. Step 2: check that the route table now shows a pl- destination. Step 3: from an instance in the private subnet, run aws s3 ls on a test bucket. Evidence: the command works, and if you removed NAT it still works, proving the endpoint carries the traffic. The endpoint is free, but delete it during teardown so the VPC can be removed.",
        code: {
          lang: "bash",
          code: "aws ec2 create-vpc-endpoint --vpc-id vpc-0abc1234example \\\n  --vpc-endpoint-type Gateway \\\n  --service-name com.amazonaws.eu-west-1.s3 \\\n  --route-table-ids rtb-0priv1example\naws ec2 describe-route-tables --route-table-ids rtb-0priv1example \\\n  --query \"RouteTables[].Routes[].[DestinationPrefixListId,GatewayId]\"\n# Expect a pl-... row pointing to vpce-...\n# Cleanup\naws ec2 delete-vpc-endpoints --vpc-endpoint-ids vpce-0s3example",
        },
      },
      {
        title: "Fixing an SQS call that hangs in a private subnet",
        explanation: "The worker hangs on ReceiveMessage. Step 1: dig shows a public address for sqs.eu-west-1.amazonaws.com, so DNS is the first suspect. Step 2: the interface endpoint exists, but private DNS is off. Turning it on fails, because the VPC has DNS hostnames disabled. Step 3: enable DNS hostnames, then private DNS. dig now returns 10.0.11.x. Step 4: the call still hangs, so check the endpoint security group: it allows 443 only from 10.0.1.0/24. Change it to allow 443 from the worker security group. Evidence: messages arrive.",
        code: {
          lang: "bash",
          code: "aws ec2 modify-vpc-attribute --vpc-id vpc-0abc1234example --enable-dns-hostnames\naws ec2 modify-vpc-endpoint --vpc-endpoint-id vpce-0sqsexample --private-dns-enabled\naws ec2 authorize-security-group-ingress --group-id sg-0endpointexample \\\n  --protocol tcp --port 443 --source-group sg-0workersexample\ndig +short sqs.eu-west-1.amazonaws.com   # now private 10.0.x.x",
        },
      },
    ],
    cheatSheet: [
      "Gateway endpoint: S3 and DynamoDB, a route to a prefix list, free",
      "Interface endpoint: an ENI per subnet, a security group, billed per AZ-hour and per GB",
      "Private DNS needs enableDnsSupport and enableDnsHostnames on the VPC",
      "Timeout = network (DNS, route, SG); AccessDenied = a policy said no",
      "Endpoint policies only narrow access; they never grant it",
      "aws:SourceVpce in a bucket policy limits access to one endpoint",
      "Gateway endpoints do not work from on-premises or peered VPCs",
    ],
    quiz: [
      {
        q: "Which AWS service can use a gateway endpoint?",
        options: ["Amazon SQS", "AWS Secrets Manager", "Amazon DynamoDB", "Amazon ECR"],
        answer: 2,
        why: "Only S3 and DynamoDB offer gateway endpoints; the others use interface endpoints.",
      },
      {
        q: "An interface endpoint for Secrets Manager exists, but dig still returns public IPs. What should you check first?",
        options: ["The endpoint policy", "Private DNS on the endpoint and DNS settings on the VPC", "The NAT gateway route", "The role's permissions"],
        answer: 1,
        why: "Name resolution is controlled by private DNS and the VPC's DNS support and hostname settings.",
      },
      {
        q: "A call through an endpoint returns AccessDenied. Which of these is the least likely cause?",
        options: ["The endpoint policy does not list the action", "The bucket policy requires a different aws:SourceVpce", "The role lacks the permission", "The endpoint security group blocks port 443"],
        answer: 3,
        why: "A blocked security group causes a timeout, not an AccessDenied response.",
      },
      {
        q: "Your office reaches the VPC over Site-to-Site VPN and needs private S3 access. What works?",
        options: ["An S3 interface endpoint", "An S3 gateway endpoint", "A second internet gateway", "A NAT gateway in the office"],
        answer: 0,
        why: "Gateway endpoints only serve traffic from inside the VPC; interface endpoints have IPs reachable over VPN.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List which endpoint type you would use for S3, DynamoDB, SQS, CloudWatch Logs and ECR image pulls from private subnets.",
        hint: "Two services have a free option. ECR pulls also fetch image layers from S3.",
        solution: "S3: gateway endpoint (free)\nDynamoDB: gateway endpoint (free)\nSQS: interface endpoint\nCloudWatch Logs: interface endpoint (logs)\nECR: interface endpoints ecr.api and ecr.dkr, plus the S3 gateway endpoint for layers",
      },
      {
        level: "medium",
        task: "Write an S3 gateway endpoint policy that allows only GetObject and PutObject on the bucket example-uploads.",
        hint: "Use a Principal of * and limit the Resource to the bucket's objects.",
        solution: "{\n  \"Version\": \"2012-10-17\",\n  \"Statement\": [{\n    \"Effect\": \"Allow\",\n    \"Principal\": \"*\",\n    \"Action\": [\"s3:GetObject\", \"s3:PutObject\"],\n    \"Resource\": \"arn:aws:s3:::example-uploads/*\"\n  }]\n}",
      },
      {
        level: "hard",
        task: "A private Fargate task fails to start with an error pulling its image. There is no NAT. Diagnose the likely gaps and give the fix list.",
        hint: "Image pulls need several endpoints, DNS and the right security group. Logs need one too.",
        solution: "1. Interface endpoints com.amazonaws.REGION.ecr.api and ecr.dkr in the task subnets\n2. S3 gateway endpoint on the task subnets' route table (image layers live in S3)\n3. Private DNS on, VPC DNS support and hostnames on\n4. Endpoint SG allows TCP 443 from the task's security group\n5. logs interface endpoint if the task uses the awslogs driver\n6. Execution role allows ECR pulls and log writes\nRetry the task and check the stopped reason in the ECS console.",
      },
    ],
    faq: [
      { q: "Do VPC endpoints replace NAT gateways?", a: "They replace NAT for traffic to AWS services. If your code also calls outside APIs, you still need NAT or a proxy for that traffic." },
      { q: "Are interface endpoints worth it in a small lab?", a: "Often not. Each costs money per zone per hour. For a short lab, use the free S3 gateway endpoint and a single NAT gateway, then delete both." },
      { q: "Does my code need a special endpoint URL?", a: "Not if private DNS is on. The SDK keeps using the normal service name, which now resolves to the private addresses." },
    ],
  },

  "aws-app-networking/aws-edge-and-hybrid": {
    plain: [
      "So far our service lives inside a VPC. Now users and other networks need to reach it. A handful of AWS services sit at the edge of that path, each with one clear job.",
      "Route 53 is DNS. It turns files.example.com into an address, and it can give different answers to different users, such as the nearest Region or a backup site when the main one is down. CloudFront is a content delivery network. It keeps copies of files in edge locations near users, so pages load faster and your servers do less work.",
      "AWS WAF is a web application firewall. It inspects HTTP requests and blocks ones that match rules, such as too many requests from one IP or known attack patterns. A load balancer then spreads the good requests across healthy servers or containers. The Application Load Balancer understands HTTP paths and hosts. The Network Load Balancer handles raw TCP and UDP very fast.",
      "Some traffic comes from your own office or data centre instead of the internet. Site-to-Site VPN builds encrypted tunnels over the internet and can be ready the same day. Direct Connect is a private physical link that takes longer to set up but gives steady speed. Transit Gateway joins many VPCs and these links in one hub.",
    ],
    deepDive: [
      {
        heading: "ALB or NLB: decide by protocol and features",
        body: "An Application Load Balancer terminates HTTP and HTTPS. It can route by host name, path, headers, query strings or source IP, send different paths to different target groups, return fixed responses and redirects, and authenticate users with an identity provider. It works with instances, IP addresses, Lambda functions and ECS tasks. It is the default for web apps and APIs.\n\nA Network Load Balancer works at layer 4. It forwards TCP, UDP and TLS connections with very low added latency, keeps a static IP per zone (or an Elastic IP you assign), and preserves the client's source IP. Choose it for non-HTTP protocols, for clients that need a fixed IP allow-list, or to offer a service to other VPCs through PrivateLink. Both run health checks and only send traffic to healthy targets.",
        visual: {
          type: "compare",
          title: "ALB and NLB in practice",
          columns: [
            { title: "Application Load Balancer", points: ["HTTP, HTTPS, gRPC", "Path, host and header rules", "Targets: instances, IPs, Lambda", "Pairs with WAF directly"] },
            { title: "Network Load Balancer", points: ["TCP, UDP, TLS", "Static IP per zone", "Very high connection rates", "Fronts PrivateLink endpoint services"] },
          ],
        },
      },
      {
        heading: "Route 53 routing policies",
        body: "Route 53 is a global DNS service. Alias records point a name such as files.example.com straight at CloudFront, an ALB or an S3 website, and alias queries to AWS resources are free. Routing policies decide which answer a resolver gets. Simple returns one answer. Weighted splits traffic by weight, useful for gradual releases. Latency picks the Region with the lowest latency for that user. Failover returns a primary record while its health check passes and a secondary when it fails. Geolocation answers by the user's country or continent, which helps with data residency. Geoproximity, multivalue answer and IP-based routing cover more special cases.\n\nDNS answers are cached for the record's TTL, so failover is never instant. Keep TTLs short, such as 60 seconds, on records you plan to switch.",
        bullets: ["Weighted: 90 to stable, 10 to new", "Failover: primary plus health check, secondary as backup", "Latency: nearest Region by measured latency", "Short TTLs make changes take effect faster"],
      },
      {
        heading: "CloudFront and WAF at the edge",
        body: "CloudFront is a CDN with many edge locations worldwide. A distribution has one or more origins, such as an S3 bucket for static files and an ALB for the API, and cache behaviours that send each path pattern to an origin with its own caching rules. Static assets can be cached for days; API paths are usually not cached at all but still benefit from TLS ending close to the user.\n\nFor S3 origins, use origin access control so the bucket stays private and only CloudFront can read it. For an ALB origin, add a custom secret header at CloudFront and have the ALB reject requests without it, or restrict the ALB security group to the CloudFront managed prefix list. Attach a WAF web ACL to the distribution (or to the ALB, API Gateway and some other resources) with managed rule groups and a rate-based rule. Start rules in count mode, watch the logs, then switch to block.",
      },
      {
        heading: "Joining networks: Transit Gateway, VPN and Direct Connect",
        body: "VPC peering joins two VPCs directly, but it is not transitive: if A peers with B and B with C, A still cannot reach C. With many VPCs, the mesh of peerings grows fast. Transit Gateway is a regional hub instead. Each VPC, VPN and Direct Connect gateway attaches once, and Transit Gateway route tables decide who can talk to whom, for example letting every app VPC reach shared services but not each other. You pay per attachment per hour and per GB processed.\n\nSite-to-Site VPN gives each connection two IPsec tunnels ending in different AWS endpoints, so one can fail without an outage. Direct Connect is a private circuit through a Direct Connect location, ordered as a dedicated port or through a partner. Many companies run Direct Connect as the main path and VPN as the backup.",
        visual: {
          type: "tree",
          title: "A hub-and-spoke network with Transit Gateway",
          root: "Transit Gateway (one Region)",
          children: [
            { label: "App VPCs", children: ["Dev VPC", "Prod VPC"] },
            { label: "Shared services VPC", children: ["Central DNS", "Inspection firewall"] },
            { label: "Hybrid links", children: ["Direct Connect gateway (primary)", "Site-to-Site VPN (backup)"] },
            { label: "TGW route tables", children: ["Apps reach shared services", "Apps cannot reach each other"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Route 53 failover when the primary Region is down",
        actors: ["User resolver", "Route 53", "Health checker", "Backup ALB"],
        messages: [
          { from: 2, to: 1, label: "Primary /health failed 3 checks in a row" },
          { from: 0, to: 1, label: "Query api.example.com after TTL expires" },
          { from: 1, to: 0, label: "Answer with the secondary (backup) record" },
          { from: 0, to: 3, label: "HTTPS request to the backup Region" },
          { from: 3, to: 0, label: "Response served from the backup stack" },
        ],
      },
    ],
    examples: [
      {
        title: "Choosing the edge stack for the file-processing app",
        explanation: "Requirements: a web page for uploads, a JSON API, visitors in Europe and Asia, and protection from scripted floods. Step 1: put the static page in a private S3 bucket behind CloudFront with origin access control. Step 2: add a second origin, the ALB, for /api/* with caching off. Step 3: attach a WAF web ACL with the AWS managed common rule set and a rate-based rule per IP. Step 4: create a Route 53 alias record for files.example.com pointing to the distribution. Step 5: lock the ALB security group to the CloudFront managed prefix list so nobody can bypass WAF. Design-only alternative: draw the flow without deploying, since CloudFront and WAF carry small charges.",
      },
      {
        title: "Connecting a branch office: VPN now, Direct Connect later",
        explanation: "A finance office must reach the private API in the prod VPC this week, and next year it will move 5 TB a month. Step 1: create a customer gateway with the office router's public IP and a Site-to-Site VPN attached to a Transit Gateway. Step 2: configure both tunnels on the office router, using BGP so routes update automatically. Step 3: add a TGW route table entry so the office reaches only the prod VPC. Evidence: both tunnels show UP and a curl to the private ALB works from the office. Later, add Direct Connect as the primary path and keep the VPN as backup. Use 192.168.0.0/16 or similar non-overlapping office ranges in your plan.",
        code: {
          lang: "bash",
          code: "aws ec2 create-customer-gateway --type ipsec.1 \\\n  --public-ip 203.0.113.10 --bgp-asn 65010\naws ec2 create-vpn-connection --type ipsec.1 \\\n  --customer-gateway-id cgw-0officeexample \\\n  --transit-gateway-id tgw-0hubexample\naws ec2 describe-vpn-connections \\\n  --query \"VpnConnections[].VgwTelemetry[].Status\"   # expect UP, UP",
        },
      },
    ],
    cheatSheet: [
      "ALB = layer 7 HTTP routing; NLB = layer 4 TCP/UDP/TLS with static IPs",
      "Route 53 alias records can point at CloudFront, ALB and S3 websites",
      "Weighted, latency, failover and geolocation are the Route 53 policies you use most",
      "CloudFront + origin access control keeps the S3 bucket private",
      "Start WAF rules in count mode, then switch to block",
      "VPC peering is not transitive; Transit Gateway is the hub for many VPCs",
      "Each Site-to-Site VPN has two tunnels; configure both",
      "Direct Connect is private but not encrypted by default",
    ],
    quiz: [
      {
        q: "A partner must allow-list fixed IP addresses for your TCP service. Which load balancer fits?",
        options: ["Application Load Balancer", "Network Load Balancer", "Classic Load Balancer", "CloudFront"],
        answer: 1,
        why: "An NLB keeps a static IP per zone and can use Elastic IPs, unlike an ALB.",
      },
      {
        q: "You want 5 percent of users on a new stack for a week. Which Route 53 policy?",
        options: ["Failover", "Geolocation", "Latency", "Weighted"],
        answer: 3,
        why: "Weighted routing splits answers by the weights you set, such as 95 and 5.",
      },
      {
        q: "VPC A peers with B, and B peers with C. Can A reach C through B?",
        options: ["No, peering is not transitive", "Yes, automatically", "Yes, if B has a NAT gateway", "Only for IPv6"],
        answer: 0,
        why: "Peering links two VPCs only; use Transit Gateway or a direct A to C peering.",
      },
      {
        q: "CloudFront with WAF fronts your ALB, but attacks still reach the ALB directly. What fixes this?",
        options: ["Add a second WAF to Route 53", "Increase the CloudFront TTL", "Allow only the CloudFront prefix list in the ALB security group", "Switch to an NLB"],
        answer: 2,
        why: "Locking the ALB to CloudFront's ranges stops clients bypassing the edge and its WAF rules.",
      },
      {
        q: "Which hybrid option can be running the same day over the existing internet link?",
        options: ["Direct Connect dedicated port", "Site-to-Site VPN", "Direct Connect hosted connection", "Transit Gateway peering"],
        answer: 1,
        why: "VPN needs only a router with a public IP; Direct Connect needs a physical circuit to be provisioned.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each case pick ALB or NLB: a REST API with /v1 and /v2 paths, a game server on UDP, an internal gRPC service, a service shared with other VPCs over PrivateLink.",
        hint: "Ask: is it HTTP with routing rules, or raw TCP/UDP?",
        solution: "REST API with path rules: ALB\nGame server on UDP: NLB\nInternal gRPC service: ALB (supports gRPC)\nPrivateLink endpoint service: NLB (or a Gateway Load Balancer for appliances)",
      },
      {
        level: "medium",
        task: "Design Route 53 records so api.example.com uses eu-west-1 normally and us-east-1 only when the primary fails.",
        hint: "Two failover records, a health check on the primary, and a short TTL.",
        solution: "Health check: HTTPS on the eu-west-1 ALB, path /health\nRecord 1: api.example.com, alias to eu-west-1 ALB, failover PRIMARY, health check attached\nRecord 2: api.example.com, alias to us-east-1 ALB, failover SECONDARY\nEvaluate target health on the alias records\nTest: fail /health in eu-west-1 and watch answers switch after the TTL",
      },
      {
        level: "hard",
        task: "Ten app VPCs, one shared services VPC and an office must connect. Apps may reach shared services and the office, but not each other. Describe the Transit Gateway route tables.",
        hint: "Use separate TGW route tables for apps and for shared plus hybrid attachments, with associations and propagations.",
        solution: "Route table APPS: associate the 10 app VPC attachments\n  Propagate: shared services VPC, VPN or DX attachment (no app VPCs)\nRoute table SHARED: associate shared services VPC and VPN or DX\n  Propagate: all 10 app VPCs\nResult: apps see only shared and office routes, so app-to-app has no path\nShared and office see every app VPC\nEach VPC's own route table sends 10.0.0.0/8 and office ranges to the TGW",
      },
    ],
    faq: [
      { q: "Do I need CloudFront if I already have a load balancer?", a: "Not always. CloudFront helps when users are far away, when you serve many static files, or when you want WAF and DDoS protection at the edge. A small internal API may not need it." },
      { q: "Is Route 53 regional or global?", a: "Route 53 is a global service. Its health checks and DNS answers are not tied to one Region, which is why it works well for cross-Region failover." },
      { q: "Is Direct Connect encrypted?", a: "Not by default. It is private, but if you need encryption run a VPN over it or use MACsec on supported dedicated connections." },
      { q: "How do I practise this without paying?", a: "Draw the traffic flows as design exercises, and deploy only the cheap parts briefly, such as a Route 53 health check or a small ALB, then delete them. Hosted zones and load balancers bill even when idle." },
    ],
  },
};

export default extra;
