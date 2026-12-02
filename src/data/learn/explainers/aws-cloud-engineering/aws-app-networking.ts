import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-app-networking/aws-vpc-traffic-path": {
    summary:
      "A VPC (virtual private cloud) is your own private network inside an AWS Region, split into subnets that each live in one Availability Zone. Whether a packet gets through depends on four things in order: the route table of its subnet, the security group on the network interface, the network ACL on the subnet, and a gateway such as an internet gateway or NAT gateway. Learning to trace those four checks is how you design a safe layout and fix most connection failures.",
    analogy:
      "A VPC is an office building: subnets are floors, route tables are the signs to the exits, NACLs are guards at each floor's door, and security groups are the locks on each room.",
    visuals: [
      {
        type: "flow",
        title: "A private worker calls the internet through NAT",
        steps: [
          { label: "Worker in private subnet", detail: "10.0.11.25 opens an HTTPS connection" },
          { label: "Security group outbound", detail: "Allows TCP 443 to 0.0.0.0/0" },
          { label: "Private route table", detail: "0.0.0.0/0 points to the NAT gateway" },
          { label: "NAT gateway in public subnet", detail: "Swaps the source for its own address" },
          { label: "Internet gateway", detail: "Maps to the Elastic IP and sends it out" },
          { label: "Reply returns", detail: "NAT tracks the connection and hands it back" },
        ],
      },
      {
        type: "compare",
        title: "Security groups versus network ACLs",
        columns: [
          { title: "Security group", points: ["Attached to a network interface", "Stateful: replies are allowed automatically", "Allow rules only", "Can reference other security groups"] },
          { title: "Network ACL", points: ["Attached to a subnet", "Stateless: return traffic needs its own rule", "Allow and deny rules, checked by number", "Default NACL allows everything"] },
        ],
      },
    ],
    keyPoints: [
      "A subnet is public only because its route table sends 0.0.0.0/0 to an internet gateway.",
      "Private subnets reach out through a NAT gateway; nothing on the internet can start a connection to them.",
      "Security groups are your main firewall; NACLs are a coarse, stateless backstop.",
      "AWS reserves five addresses in every subnet, so a /24 gives 251 usable addresses.",
      "NAT gateways charge per hour and per GB processed, so keep heavy AWS traffic on VPC endpoints.",
    ],
    terms: [
      { term: "CIDR block", meaning: "An address range written like 10.0.0.0/16; the number after the slash fixes the size." },
      { term: "Route table", meaning: "Rules that say where traffic for each destination range goes next." },
      { term: "Internet gateway", meaning: "The VPC's two-way door to the internet for resources with public addresses." },
      { term: "NAT gateway", meaning: "A managed service that lets private resources start outbound connections only." },
      { term: "Security group", meaning: "A stateful, allow-only firewall attached to a network interface." },
      { term: "Network ACL", meaning: "A stateless subnet firewall with numbered allow and deny rules." },
    ],
    example: {
      lang: "bash",
      code: "# Which route table does a subnet use, and where does 0.0.0.0/0 go?\naws ec2 describe-route-tables \\\n  --filters Name=association.subnet-id,Values=subnet-0abc1234example \\\n  --query \"RouteTables[].Routes[].[DestinationCidrBlock,GatewayId,NatGatewayId]\" \\\n  --output table\n# local route = inside the VPC, igw-... = public, nat-... = private with egress",
      caption: "If the subnet has no explicit association, it uses the VPC's main route table and the filter returns nothing.",
    },
    pitfalls: [
      "Adding an inbound NACL rule but forgetting the outbound rule for ephemeral ports 1024-65535, so replies are dropped.",
      "Running one NAT gateway per AZ in a lab and forgetting it keeps billing every hour after the lab ends.",
      "Choosing a VPC CIDR that overlaps the office network or another VPC you will later need to connect.",
    ],
    check: [
      { q: "What makes a subnet public?", a: "Its route table has a route for 0.0.0.0/0 (or ::/0) to an internet gateway." },
      { q: "A security group allows inbound 443. Do you need an outbound rule for the replies?", a: "No. Security groups are stateful, so replies to allowed traffic are allowed automatically." },
      { q: "Why put the NAT gateway in a public subnet?", a: "It needs a route to the internet gateway to send traffic out on behalf of the private subnets." },
    ],
  },

  "aws-app-networking/aws-private-aws-apis": {
    summary:
      "VPC endpoints let resources in private subnets call AWS services such as S3, SQS or Secrets Manager without going through a NAT gateway or the internet. Gateway endpoints exist only for S3 and DynamoDB and work by adding a route; interface endpoints put a network interface with a private IP into your subnets, powered by AWS PrivateLink. When a private call fails, the cause is almost always one of four things: DNS, routing, a security group or a policy.",
    analogy:
      "A NAT gateway is leaving the building to post a letter at the public post office; a VPC endpoint is a private mail slot in your own wall that goes straight to the service.",
    visuals: [
      {
        type: "compare",
        title: "Gateway endpoint versus interface endpoint",
        columns: [
          { title: "Gateway endpoint", points: ["S3 and DynamoDB only", "Adds a prefix-list route to route tables", "No hourly or data charge", "Only usable from inside that VPC"] },
          { title: "Interface endpoint", points: ["Many AWS services and partner services", "Network interface with a private IP per subnet", "Charged per hour per AZ and per GB", "Protected by a security group; reachable over VPN or peering"] },
        ],
      },
      {
        type: "tree",
        title: "Why a private AWS API call fails",
        root: "Call times out or is denied",
        children: [
          { label: "DNS", children: ["Private DNS turned off", "VPC DNS hostnames or support disabled", "Name still resolves to a public IP"] },
          { label: "Routing", children: ["Gateway endpoint not on this subnet's route table", "No NAT and no endpoint for the service"] },
          { label: "Security group", children: ["Endpoint SG does not allow 443 from the caller"] },
          { label: "Policy", children: ["Endpoint policy too narrow", "Bucket policy requires a different endpoint", "Role lacks the permission"] },
        ],
      },
    ],
    keyPoints: [
      "Use a free gateway endpoint for S3 and DynamoDB traffic from the same VPC; it also cuts NAT data charges.",
      "Interface endpoints need private DNS so the normal service name resolves to the endpoint's private IPs.",
      "Private DNS only works when the VPC has both DNS support and DNS hostnames turned on.",
      "An endpoint policy limits what can pass through the endpoint; it never grants permissions by itself.",
      "A timeout usually means network (DNS, route, security group); AccessDenied means policy.",
    ],
    terms: [
      { term: "VPC endpoint", meaning: "A private entry point from your VPC to an AWS service." },
      { term: "AWS PrivateLink", meaning: "The technology behind interface endpoints, carrying traffic on the AWS network." },
      { term: "Prefix list", meaning: "A named set of IP ranges; gateway endpoints use one as the route destination." },
      { term: "Private DNS", meaning: "Makes the public service hostname resolve to the endpoint's private IPs inside the VPC." },
      { term: "Endpoint policy", meaning: "A resource policy on the endpoint that limits which actions and resources it allows." },
      { term: "aws:SourceVpce", meaning: "A condition key a bucket policy can use to accept requests only from one endpoint." },
    ],
    example: {
      lang: "bash",
      code: "# Run on an instance in the private subnet\ndig +short sqs.eu-west-1.amazonaws.com\n# Expect 10.0.x.x addresses if the interface endpoint and private DNS work\n\naws sqs list-queues --region eu-west-1 --cli-read-timeout 10\n# Timeout   -> check DNS, endpoint security group, subnets\n# AccessDenied -> check role, endpoint policy, queue policy",
      caption: "Split the problem in two first: does the name resolve to a private IP, and does the call reach the service?",
    },
    pitfalls: [
      "Adding an S3 gateway endpoint but associating it with the public route table instead of the private one.",
      "Creating an interface endpoint with the default security group, which does not allow 443 from your workload.",
      "Writing an endpoint policy that lists only your bucket, which also blocks the AWS-owned buckets some tools download from.",
    ],
    check: [
      { q: "Which two services offer gateway endpoints?", a: "Amazon S3 and Amazon DynamoDB." },
      { q: "An instance can resolve the SQS name but gets the public IP. What is missing?", a: "Private DNS on the interface endpoint, or DNS hostnames and DNS support on the VPC." },
      { q: "Can an endpoint policy give a role access it does not have?", a: "No. It only narrows access; the role and resource policies must still allow the call." },
    ],
  },

  "aws-app-networking/aws-edge-and-hybrid": {
    summary:
      "Traffic reaches an AWS application through a chain of services: Route 53 answers the DNS lookup, CloudFront caches content near users, AWS WAF filters bad requests, and a load balancer spreads requests across healthy targets. Behind the scenes, Transit Gateway joins many VPCs, and Site-to-Site VPN or Direct Connect link them to an office or data centre. Each service solves one job, and picking the right one starts with the traffic flow you need.",
    analogy:
      "Route 53 is the phone book, CloudFront is a local shop that keeps popular items in stock, WAF is the door check, the load balancer is the receptionist sending visitors to a free desk, and Transit Gateway is the company's internal switchboard.",
    visuals: [
      {
        type: "flow",
        title: "A browser request to the file-processing app",
        steps: [
          { label: "Route 53", detail: "files.example.com resolves to CloudFront" },
          { label: "CloudFront edge", detail: "Serves cached static files near the user" },
          { label: "AWS WAF", detail: "Blocks bad IPs, rate floods and common attacks" },
          { label: "Application Load Balancer", detail: "Routes /api/* to healthy targets" },
          { label: "Targets in private subnets", detail: "Containers or instances handle the request" },
        ],
      },
      {
        type: "compare",
        title: "Site-to-Site VPN versus Direct Connect",
        columns: [
          { title: "Site-to-Site VPN", points: ["Encrypted IPsec tunnels over the internet", "Set up in hours", "Two tunnels per connection for redundancy", "Speed and latency vary with the internet"] },
          { title: "Direct Connect", points: ["Private dedicated link via a partner location", "Takes weeks to order and install", "Steady latency and high bandwidth", "Not encrypted by default; add VPN or MACsec"] },
        ],
      },
    ],
    keyPoints: [
      "ALB works at layer 7 and routes by host, path or header; NLB works at layer 4 for TCP, UDP and TLS with static IPs.",
      "Route 53 routing policies (weighted, latency, failover, geolocation) decide which answer each user gets.",
      "CloudFront caches at the edge and can sit in front of S3, an ALB or any HTTP origin.",
      "Transit Gateway is a regional hub that replaces a tangle of VPC peering links.",
      "Use VPN to start fast or as a backup; use Direct Connect for steady, high-volume hybrid traffic.",
    ],
    terms: [
      { term: "ALB", meaning: "Application Load Balancer: an HTTP and HTTPS load balancer with path and host rules." },
      { term: "NLB", meaning: "Network Load Balancer: a layer 4 load balancer for very high throughput and static IPs." },
      { term: "Alias record", meaning: "A Route 53 record that points a name at an AWS resource such as CloudFront or an ALB." },
      { term: "Origin", meaning: "The server CloudFront fetches content from when it is not in the cache." },
      { term: "Transit Gateway", meaning: "A managed router that connects many VPCs and on-premises links in one Region." },
      { term: "Direct Connect", meaning: "A dedicated private network connection between your site and AWS." },
    ],
    pitfalls: [
      "Using an NLB when you need path-based routing or HTTP header rules, which only an ALB provides.",
      "Leaving the ALB open to the internet after putting CloudFront in front, so attackers can skip WAF.",
      "Ordering Direct Connect without a VPN backup, so one fibre cut takes the hybrid link down.",
    ],
    check: [
      { q: "You need /api to go to one service and /images to another on the same domain. Which load balancer?", a: "An Application Load Balancer with path-based listener rules." },
      { q: "Which Route 53 policy sends 10 percent of users to a new stack?", a: "Weighted routing, for example weights of 90 and 10." },
      { q: "Twenty VPCs must all reach a shared services VPC and the office. What simplifies this?", a: "A Transit Gateway with each VPC and the VPN or Direct Connect attached to it." },
    ],
  },
};

export default explainers;
