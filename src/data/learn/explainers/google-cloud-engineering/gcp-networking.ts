import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-networking/gcp-vpc-design": {
    summary:
      "A Google Cloud VPC network is one private network that spans every region. You cut it into regional subnets, control traffic with firewall rules, and decide how private machines reach the internet and Google APIs. Good design on day one saves painful re-addressing later.",
    analogy:
      "A VPC is like a company campus: one fence around everything, separate buildings (subnets) in each city, and guards (firewall rules) at the doors.",
    visuals: [
      {
        type: "tree",
        title: "One global VPC, regional subnets",
        root: "VPC network (global)",
        children: [
          { label: "Subnet in us-central1", children: ["10.10.0.0/20", "VMs in zones a, b, c"] },
          { label: "Subnet in europe-west1", children: ["10.20.0.0/20", "VMs in zones b, c, d"] },
          { label: "Firewall rules (VPC-wide)", children: ["Priority 0 to 65535", "Target by tag or service account"] },
          { label: "Routes (VPC-wide)", children: ["Subnet routes", "Default route to internet gateway"] },
        ],
      },
      {
        type: "compare",
        title: "Two ways for private VMs to reach outside",
        columns: [
          {
            title: "Cloud NAT",
            points: [
              "For general internet egress",
              "Needs a Cloud Router in the region",
              "VMs need no external IP",
              "Only allows replies to outbound connections",
            ],
          },
          {
            title: "Private Google Access",
            points: [
              "For Google APIs and services only",
              "Switched on per subnet",
              "VMs need no external IP",
              "No NAT gateway to run",
            ],
          },
        ],
      },
    ],
    keyPoints: [
      "A VPC is global; a subnet belongs to one region and spans all its zones.",
      "Use custom mode subnets and pick ranges that do not overlap with other networks you may connect later.",
      "Firewall rules are stateful. Lower priority number wins. The implied rules deny all ingress and allow all egress.",
      "Cloud NAT gives egress for VMs without external IPs. Private Google Access only reaches Google APIs.",
      "Test with Connectivity Tests and firewall logs instead of guessing.",
    ],
    terms: [
      { term: "VPC network", meaning: "A virtual, private network that spans all regions of a project." },
      { term: "Subnet", meaning: "A regional IP range inside a VPC where VM network interfaces live." },
      { term: "Firewall rule", meaning: "A rule that allows or denies traffic by direction, priority, protocol, port and source or target." },
      { term: "Cloud NAT", meaning: "A managed service that lets VMs without external IPs start outbound internet connections." },
      { term: "Private Google Access", meaning: "A subnet setting that lets VMs without external IPs reach Google APIs." },
      { term: "Cloud Router", meaning: "A regional control-plane resource that Cloud NAT and dynamic routing use." },
    ],
    example: {
      lang: "bash",
      caption: "Custom VPC, one subnet, an SSH-through-IAP rule and Cloud NAT. Names and ranges are placeholders.",
      code:
        "gcloud compute networks create demo-vpc --subnet-mode=custom\n" +
        "gcloud compute networks subnets create demo-us --network=demo-vpc \\\n" +
        "  --region=us-central1 --range=10.10.0.0/20 --enable-private-ip-google-access\n" +
        "gcloud compute firewall-rules create demo-allow-iap-ssh --network=demo-vpc \\\n" +
        "  --direction=INGRESS --action=ALLOW --rules=tcp:22 \\\n" +
        "  --source-ranges=35.235.240.0/20 --target-tags=admin\n" +
        "gcloud compute routers create demo-router --network=demo-vpc --region=us-central1\n" +
        "gcloud compute routers nats create demo-nat --router=demo-router \\\n" +
        "  --region=us-central1 --auto-allocate-nat-external-ips --nat-all-subnet-ip-ranges",
    },
    pitfalls: [
      "Leaving the default network or auto mode subnets in place, then finding the ranges overlap with your office or another cloud.",
      "Expecting Private Google Access to give general internet access. It only reaches Google APIs.",
      "Forgetting that the implied deny-ingress rule is why a new VM cannot be reached until you add an allow rule.",
    ],
    check: [
      { q: "Is a subnet global or regional?", a: "Regional. The VPC network is global, but each subnet lives in one region and covers all zones there." },
      { q: "Which rule wins when two firewall rules match?", a: "The one with the lower priority number. At the same priority, deny beats allow." },
      { q: "A private VM must download OS packages from the internet. What do you add?", a: "Cloud NAT in that region, plus a Cloud Router. Private Google Access alone is not enough for non-Google sites." },
    ],
  },
  "gcp-networking/gcp-load-balancing-edge": {
    summary:
      "Google Cloud has several load balancers. You pick one by the traffic type (HTTP or raw TCP/UDP), whether it faces the internet or stays internal, and whether it is global or regional. Around it sit Cloud DNS for names, Cloud CDN for caching and Cloud Armor for filtering.",
    analogy:
      "A load balancer is a restaurant host: it greets every guest, checks which tables are open and healthy, and sends each guest to a good one.",
    visuals: [
      {
        type: "flow",
        title: "Path of one request through an external Application Load Balancer",
        steps: [
          { label: "Cloud DNS", detail: "www.example.com resolves to the frontend IP" },
          { label: "Forwarding rule", detail: "Frontend IP and port" },
          { label: "Target proxy and URL map", detail: "TLS ends here; paths choose a backend" },
          { label: "Cloud Armor and CDN", detail: "Policy checks, then cache lookup" },
          { label: "Backend service", detail: "Health checks pick healthy backends" },
          { label: "Backends", detail: "Instance groups, NEGs or serverless NEGs" },
        ],
      },
      {
        type: "compare",
        title: "Application versus network load balancers",
        columns: [
          {
            title: "Application (Layer 7)",
            points: [
              "Understands HTTP and HTTPS",
              "Routes by host and path",
              "Works with Cloud CDN and Cloud Armor",
              "Terminates TLS at the proxy",
            ],
          },
          {
            title: "Network (Layer 4)",
            points: [
              "Handles TCP, UDP and other IP protocols",
              "Passthrough keeps the client IP as seen by backends",
              "Regional for most variants",
              "No URL-based routing",
            ],
          },
        ],
      },
    ],
    keyPoints: [
      "Choose by protocol first: HTTP or HTTPS means Application; other TCP or UDP traffic means Network.",
      "Frontend pieces are the forwarding rule, target proxy and URL map. The backend service holds backends and health checks.",
      "Health check probes come from Google ranges 130.211.0.0/22 and 35.191.0.0/16. Firewall rules must allow them.",
      "Cloud CDN is switched on per backend service. Cloud Armor policies attach to backend services too.",
      "When traffic fails, read backend health first, then firewall rules, then the URL map.",
    ],
    terms: [
      { term: "Backend service", meaning: "The config that groups backends and sets health check, balancing mode and options like CDN." },
      { term: "URL map", meaning: "Rules that send a request to a backend service by host name or path." },
      { term: "Health check", meaning: "A probe that marks each backend healthy or unhealthy." },
      { term: "Cloud CDN", meaning: "Caches responses at Google edge locations close to users." },
      { term: "Cloud Armor", meaning: "A web application firewall and DDoS defence with security policies." },
      { term: "NEG", meaning: "Network endpoint group: a set of endpoints such as VM ports or Cloud Run services." },
    ],
    example: {
      lang: "bash",
      caption: "Read backend health and turn on CDN. Names are placeholders.",
      code:
        "gcloud compute backend-services get-health web-backend --global\n" +
        "gcloud compute backend-services update web-backend --global --enable-cdn \\\n" +
        "  --cache-mode=CACHE_ALL_STATIC\n" +
        "gcloud compute security-policies create web-policy\n" +
        "gcloud compute backend-services update web-backend --global \\\n" +
        "  --security-policy=web-policy",
    },
    pitfalls: [
      "Backends show UNHEALTHY because no firewall rule allows the Google health check ranges.",
      "Caching pages that vary per user. Check cache mode and Cache-Control headers first.",
      "Turning on a Cloud Armor rule without preview mode and blocking real users.",
    ],
    check: [
      { q: "Which load balancer family routes by URL path?", a: "The Application load balancers, because they work at Layer 7 and read HTTP requests." },
      { q: "Where do you enable Cloud CDN?", a: "On the backend service behind an external Application Load Balancer." },
      { q: "All backends are unhealthy but the app runs. What do you check?", a: "The firewall rule for health check source ranges, the health check port and path, and that the app answers on them." },
    ],
  },
  "gcp-networking/gcp-shared-and-hybrid-networking": {
    summary:
      "Real companies have many projects and often an office or data centre. Shared VPC lets many projects use one central network. Peering, Private Service Connect, Cloud VPN and Interconnect connect networks together in different ways.",
    analogy:
      "Shared VPC is one office building rented by several teams. Peering is a private door between two buildings. VPN is a secure tunnel; Interconnect is your own cable.",
    visuals: [
      {
        type: "tree",
        title: "Shared VPC layout",
        root: "Organization",
        children: [
          { label: "Host project", children: ["Owns the VPC and subnets", "Owns firewall rules", "Network team works here"] },
          { label: "Service project A", children: ["VMs use a host subnet", "Needs networkUser on the subnet"] },
          { label: "Service project B", children: ["Cloud Run or GKE can use it too", "Own billing and IAM"] },
        ],
      },
      {
        type: "compare",
        title: "Which connection to pick",
        columns: [
          {
            title: "Peering",
            points: ["Joins two VPCs", "Ranges must not overlap", "Not transitive", "Good for network-to-network"],
          },
          {
            title: "Private Service Connect",
            points: ["Exposes one service, not a network", "Ranges may overlap", "Consumer gets a private IP endpoint", "Good for one producer, many consumers"],
          },
          {
            title: "Cloud VPN or Interconnect",
            points: ["Link to on-premises or other clouds", "VPN runs over the internet, encrypted", "Interconnect is a private physical link", "HA VPN is the usual VPN"],
          },
        ],
      },
    ],
    keyPoints: [
      "Shared VPC separates duties: a host project owns the network, service projects own workloads.",
      "Peering joins whole networks and is not transitive; Private Service Connect exposes a single service.",
      "Start with HA VPN for hybrid links. Choose Interconnect when you need steady bandwidth or lower latency.",
      "Private DNS problems are the most common hybrid fault. Check zones, forwarding and peering for DNS.",
      "To use a shared subnet, a principal needs the Compute Network User role on that subnet or host project.",
    ],
    terms: [
      { term: "Shared VPC", meaning: "A setup where a host project shares its network with service projects." },
      { term: "VPC Network Peering", meaning: "A private link between two VPC networks that exchanges subnet routes." },
      { term: "Private Service Connect", meaning: "A way to reach a service through a private IP endpoint in your VPC." },
      { term: "HA VPN", meaning: "Google Cloud's highly available IPsec VPN with two interfaces." },
      { term: "Cloud Interconnect", meaning: "A dedicated or partner-provided private connection to Google." },
    ],
    example: {
      lang: "bash",
      caption: "Enable Shared VPC and attach a service project. IDs are placeholders.",
      code:
        "gcloud compute shared-vpc enable HOST_PROJECT_ID\n" +
        "gcloud compute shared-vpc associated-projects add SERVICE_PROJECT_ID \\\n" +
        "  --host-project=HOST_PROJECT_ID\n" +
        "gcloud compute networks subnets add-iam-policy-binding shared-subnet \\\n" +
        "  --project=HOST_PROJECT_ID --region=us-central1 \\\n" +
        "  --member=\"user:dev@example.com\" --role=\"roles/compute.networkUser\"",
    },
    pitfalls: [
      "Peering two VPCs with overlapping ranges. The peering will not work.",
      "Expecting peering to pass traffic through a third network. It does not.",
      "Granting network access at project level when one subnet would do.",
    ],
    check: [
      { q: "What does a service project use from the host project?", a: "Its shared subnets. Resources such as VMs get their IPs from those subnets." },
      { q: "When pick Private Service Connect over peering?", a: "When you want to reach one service privately, or your ranges overlap." },
      { q: "A VM cannot resolve a private name from on-premises. What next?", a: "Check the Cloud DNS private or forwarding zone, and that the zone is visible to that network." },
    ],
  },
};

export default explainers;
