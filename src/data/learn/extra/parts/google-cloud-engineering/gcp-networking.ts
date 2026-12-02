import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-networking/gcp-vpc-design": {
    plain: [
      "Think of your cloud network as a private neighbourhood. In Google Cloud, one VPC (virtual private cloud) is a single neighbourhood that covers the whole world. Inside it you build subnets, which are blocks of addresses tied to one region, such as Iowa or Belgium.",
      "Every virtual machine gets an address from a subnet. Machines in the same VPC can talk to each other privately, even across regions, as long as firewall rules allow it. You do not need to connect regions yourself.",
      "A firewall rule says who may talk to whom. By default Google Cloud blocks all incoming traffic and allows all outgoing traffic. So you add rules to open only what you need, like SSH from a trusted range.",
      "Many machines should have no public address at all. They still need to download updates. Cloud NAT lets them start outgoing connections to the internet. Private Google Access is a smaller tool: it only lets them reach Google services such as Cloud Storage.",
    ],
    deepDive: [
      {
        heading: "Planning subnet ranges",
        body: "Pick ranges from private space such as 10.0.0.0/8, and give each region and environment its own block. Leave gaps. You can expand a subnet's primary range later, but you cannot shrink it or move it to overlap another. Ranges also must not overlap with any network you will connect later by VPN or peering. In each primary range, Google reserves four addresses: the first two and the last two. GKE and some services also use secondary ranges for Pods and Services, so plan for those.",
        bullets: [
          "Use custom mode, not auto mode, for real projects.",
          "Give production and test different non-overlapping blocks.",
          "Write the plan down before you create anything.",
        ],
      },
      {
        heading: "How firewall rules are evaluated",
        body: "Each rule has a direction, a priority from 0 to 65535, an action, a protocol and ports, and a source or destination. It applies to targets: all instances, instances with a network tag, or instances running as a given service account. Lower numbers win. Rules are stateful, so replies to allowed traffic are allowed automatically. Two implied rules sit at priority 65535: allow all egress and deny all ingress. Service accounts are a stronger target than tags, because tags can be set by anyone who can edit the VM.",
        visual: {
          type: "flow",
          title: "How one packet meets the rules",
          steps: [
            { label: "Packet arrives", detail: "Direction and target VM known" },
            { label: "Collect matching rules", detail: "By target, source and port" },
            { label: "Sort by priority", detail: "Lowest number first" },
            { label: "First match decides", detail: "Deny wins on a tie" },
            { label: "Implied rule if none", detail: "Deny ingress, allow egress" },
          ],
        },
      },
      {
        heading: "Routes and testing",
        body: "A route tells the network where to send packets for a destination range. Subnet routes are created for you. A default route (0.0.0.0/0) points at the default internet gateway. A VM without an external IP cannot use that gateway to reach the internet, which is why Cloud NAT exists. To test reachability without logging in to VMs, use Connectivity Tests in Network Intelligence Center. It analyses the configuration and tells you which rule or route drops the packet. Firewall Rules Logging shows what actually happened on live traffic.",
      },
      {
        heading: "Cloud NAT or Private Google Access",
        body: "Cloud NAT is a regional, software-defined service that runs on top of a Cloud Router. It translates private source addresses to external addresses for outgoing connections, and only lets replies back. Private Google Access is a per-subnet switch. It lets VMs with only internal IPs reach the public Google API addresses. Many designs use both: Private Google Access for Cloud Storage and APIs, Cloud NAT for package repositories and third-party APIs. Remember that NAT costs money per gateway hour and per data processed.",
        bullets: [
          "Cloud NAT: needs a router, covers general internet egress.",
          "Private Google Access: no router, Google APIs only.",
          "Neither allows unsolicited inbound connections from the internet.",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "From a VM to the internet without a public IP",
        layers: [
          { label: "VM with internal IP only", detail: "10.10.0.5 in a regional subnet" },
          { label: "Subnet and routes", detail: "Default route 0.0.0.0/0 exists" },
          { label: "Firewall egress rules", detail: "Implied allow, unless you added denies" },
          { label: "Cloud NAT on a Cloud Router", detail: "Translates to a NAT external IP" },
          { label: "Internet", detail: "Sees only the NAT address" },
        ],
      },
    ],
    examples: [
      {
        title: "Plan two regions and open only IAP SSH",
        explanation:
          "You need a test network in two regions. Create a custom VPC, one subnet per region from separate ranges, and a single ingress rule that lets only Google's IAP range reach SSH on VMs tagged admin. Everything else stays denied by the implied rule. Delete the resources when done to avoid cost.",
        code: {
          lang: "bash",
          code:
            "gcloud compute networks create lab-vpc --subnet-mode=custom\n" +
            "gcloud compute networks subnets create lab-us --network=lab-vpc \\\n" +
            "  --region=us-central1 --range=10.10.0.0/20\n" +
            "gcloud compute networks subnets create lab-eu --network=lab-vpc \\\n" +
            "  --region=europe-west1 --range=10.20.0.0/20\n" +
            "gcloud compute firewall-rules create lab-iap-ssh --network=lab-vpc \\\n" +
            "  --allow=tcp:22 --source-ranges=35.235.240.0/20 --target-tags=admin",
        },
      },
      {
        title: "Give a private VM package updates",
        explanation:
          "A VM with no external IP cannot run apt update. Add a Cloud Router and a Cloud NAT gateway in its region. The evidence is that apt update now succeeds and the NAT gateway logs show translations. Rollback is deleting the NAT and the router.",
        code: {
          lang: "bash",
          code:
            "gcloud compute routers create lab-router --network=lab-vpc --region=us-central1\n" +
            "gcloud compute routers nats create lab-nat --router=lab-router \\\n" +
            "  --region=us-central1 --auto-allocate-nat-external-ips \\\n" +
            "  --nat-all-subnet-ip-ranges\n" +
            "gcloud compute routers get-nat-mapping-info lab-router --region=us-central1",
        },
      },
    ],
    cheatSheet: [
      "VPC is global; subnets are regional and span all zones of that region.",
      "Firewall: lower priority number wins; default 1000; implied rules sit at 65535.",
      "Implied rules: deny all ingress, allow all egress.",
      "IAP TCP forwarding source range: 35.235.240.0/20.",
      "Cloud NAT needs a Cloud Router and is regional; no VM external IP needed.",
      "Private Google Access is set per subnet and only reaches Google APIs.",
      "Connectivity Tests: analyse config without sending traffic.",
      "Use custom mode subnets; avoid the default network in production.",
    ],
    quiz: [
      {
        q: "Which statement about a Google Cloud VPC is true?",
        options: ["It is global and its subnets are regional", "It is limited to one region", "Subnets are global and VPCs are regional", "It needs a VPN to connect two regions"],
        answer: 0,
        why: "The VPC spans all regions; each subnet is bound to a single region.",
      },
      {
        q: "A new VM cannot be reached on port 80. What is the most likely reason?",
        options: ["Egress is denied by default", "No ingress rule allows it, and ingress is denied by default", "Subnets block all ports", "Port 80 is reserved by Google"],
        answer: 1,
        why: "The implied rule denies all ingress until you add an allow rule.",
      },
      {
        q: "Which rule applies when priority 500 deny and priority 1000 allow both match?",
        options: ["The allow rule", "Both apply in order", "The deny rule at 500", "The newest rule"],
        answer: 2,
        why: "The lower priority number is evaluated first and wins.",
      },
      {
        q: "A VM with only an internal IP must call a third-party API. What do you use?",
        options: ["Private Google Access", "Peering", "An internal load balancer", "Cloud NAT"],
        answer: 3,
        why: "Cloud NAT provides outbound internet access; Private Google Access only reaches Google APIs.",
      },
      {
        q: "Which is the best way to check why a packet is dropped without logging in to VMs?",
        options: ["Connectivity Tests", "Reboot the VM", "Delete all rules", "Enable auto mode"],
        answer: 0,
        why: "Connectivity Tests analyse routes and firewall rules and name the cause.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a plan for two non-overlapping /20 subnets, one in us-central1 and one in europe-west1.",
        hint: "Use blocks such as 10.10.0.0/20 and 10.20.0.0/20.",
        solution: "us-central1: 10.10.0.0/20\neurope-west1: 10.20.0.0/20\nNo overlap, room to add 10.30.0.0/20 later.",
      },
      {
        level: "medium",
        task: "Write a firewall rule that allows HTTP from anywhere only to VMs tagged web.",
        hint: "Use ingress, tcp:80, source 0.0.0.0/0 and a target tag.",
        solution:
          "gcloud compute firewall-rules create allow-web --network=lab-vpc \\\n  --direction=INGRESS --action=ALLOW --rules=tcp:80 \\\n  --source-ranges=0.0.0.0/0 --target-tags=web",
      },
      {
        level: "hard",
        task: "A private VM can reach Cloud Storage but not example.com. List the two things to check and fix.",
        hint: "One setting works, one service is missing.",
        solution:
          "Working: Private Google Access is on for the subnet.\nMissing: general internet egress.\nFix: create a Cloud Router and Cloud NAT in the VM's region.\nVerify: curl -I https://example.com from the VM returns headers.\nRollback: delete the NAT and router.",
      },
    ],
    faq: [
      {
        q: "Should I use the default network?",
        a: "Not for real workloads. It has broad preset rules and auto mode ranges that can overlap other networks. Create a custom mode VPC.",
      },
      {
        q: "Do I need a public IP for each VM?",
        a: "No. Use internal IPs and add Cloud NAT, Private Google Access or a load balancer for what you need.",
      },
      {
        q: "Can I change a subnet range later?",
        a: "You can expand a primary range, but you cannot shrink it or change it to overlap another one. Plan carefully.",
      },
    ],
  },
  "gcp-networking/gcp-load-balancing-edge": {
    plain: [
      "A load balancer is one front door for many servers. People visit a single address. The load balancer decides which healthy server should answer each request. If a server breaks, it stops sending traffic there.",
      "Google Cloud has two big families. Application load balancers understand web traffic (HTTP and HTTPS) and can route by host name and path. Network load balancers work with plain TCP and UDP and do not look inside the request.",
      "Around the load balancer you can add three helpers. Cloud DNS turns a name like www.example.com into the load balancer address. Cloud CDN keeps copies of popular files near users. Cloud Armor blocks bad traffic, such as known attack patterns or too many requests from one source.",
      "When something breaks, work from the inside out. First ask whether the backends are healthy. Then check firewall rules for the health checks. Then look at the rules that choose a backend.",
    ],
    deepDive: [
      {
        heading: "Picking a load balancer",
        body: "Ask three questions. What protocol? HTTP or HTTPS points to an Application load balancer. Raw TCP or UDP points to a Network load balancer. Who are the clients? Internet users need an external load balancer; other services in your VPC need an internal one. How wide? A global external Application load balancer serves users worldwide through one anycast IP. Regional ones keep traffic in one region, which helps with data location rules. Google updates this list, so check the Choose a load balancer page before you decide.",
        bullets: [
          "Global external Application: public websites and APIs.",
          "Regional internal Application: private microservices.",
          "External passthrough Network: games, custom TCP, UDP.",
          "Internal passthrough Network: private TCP or UDP services.",
        ],
      },
      {
        heading: "Parts of an Application load balancer",
        body: "A request meets a forwarding rule (the IP and port), then a target proxy that holds the certificate, then a URL map. The URL map picks a backend service by host or path. The backend service lists the backends, the health check and options such as CDN and Cloud Armor. Backends can be managed instance groups, network endpoint groups, or serverless NEGs that point to Cloud Run. Learning these names helps because the gcloud commands create each part separately, and the console hides them behind one wizard.",
        visual: {
          type: "tree",
          title: "Objects behind one load balancer",
          root: "Forwarding rule (IP and port)",
          children: [
            { label: "Target HTTPS proxy", children: ["TLS certificate", "SSL policy"] },
            { label: "URL map", children: ["Host rule", "Path matcher", "Default service"] },
            { label: "Backend service", children: ["Health check", "Cloud CDN setting", "Cloud Armor policy", "Backends"] },
          ],
        },
      },
      {
        heading: "Reading health checks",
        body: "A health check sends a probe to each backend on a port and path. After a few failures the backend is marked unhealthy and removed from rotation. The probes come from Google ranges 130.211.0.0/22 and 35.191.0.0/16, so a firewall rule must allow those ranges to the backend port. To see the result, run gcloud compute backend-services get-health. If every backend is unhealthy, the usual causes are a missing firewall rule, a wrong port or path, or an app that returns an error to the probe.",
      },
      {
        heading: "CDN and Cloud Armor",
        body: "Cloud CDN stores responses at Google edge locations. Cache mode CACHE_ALL_STATIC caches common static files; USE_ORIGIN_HEADERS follows the Cache-Control headers your app sends. A cache hit never reaches your backend, so it is faster and cheaper. Cloud Armor adds a security policy to the backend service. It has preconfigured web rules, rate limiting and IP allow or deny lists. Use preview mode first. In preview, matching requests are logged but not blocked, so you can check for false positives.",
        bullets: [
          "Use Cache-Control on private pages to stop caching them.",
          "Start Cloud Armor rules in preview mode.",
          "Read the load balancer logs to see cache and policy decisions.",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "A cache miss, then a cache hit",
        actors: ["Browser", "Load balancer and CDN", "Backend"],
        messages: [
          { from: 0, to: 1, label: "GET /logo.png" },
          { from: 1, to: 2, label: "Cache miss: fetch from origin" },
          { from: 2, to: 1, label: "200 with Cache-Control" },
          { from: 1, to: 0, label: "Response, stored at the edge" },
          { from: 0, to: 1, label: "GET /logo.png again" },
          { from: 1, to: 0, label: "Cache hit: backend not touched" },
        ],
      },
    ],
    examples: [
      {
        title: "Fix unhealthy backends",
        explanation:
          "All backends show UNHEALTHY but the app works when you connect directly. The cause is a missing firewall rule for the probe ranges. Add the rule, then read health again. The evidence is HEALTHY in the output after about a minute. Rollback: delete the rule.",
        code: {
          lang: "bash",
          code:
            "gcloud compute firewall-rules create allow-health-checks --network=lab-vpc \\\n" +
            "  --direction=INGRESS --action=ALLOW --rules=tcp:80 \\\n" +
            "  --source-ranges=130.211.0.0/22,35.191.0.0/16 --target-tags=web\n" +
            "gcloud compute backend-services get-health web-backend --global",
        },
      },
      {
        title: "Try a Cloud Armor rule safely",
        explanation:
          "You want to block one test address range. Create a policy, add a deny rule in preview mode, and attach it. Check the logs for matches. When satisfied, remove --preview. Cloud Armor tiers and costs vary, so check pricing first. For a free design-only exercise, draw the policy on paper.",
        code: {
          lang: "bash",
          code:
            "gcloud compute security-policies create lab-policy\n" +
            "gcloud compute security-policies rules create 1000 \\\n" +
            "  --security-policy=lab-policy --action=deny-403 \\\n" +
            "  --src-ip-ranges=203.0.113.0/24 --preview\n" +
            "gcloud compute backend-services update web-backend --global \\\n" +
            "  --security-policy=lab-policy",
        },
      },
    ],
    cheatSheet: [
      "HTTP or HTTPS: Application load balancer. Other TCP or UDP: Network load balancer.",
      "Request path: forwarding rule, target proxy, URL map, backend service, backend.",
      "Health check ranges: 130.211.0.0/22 and 35.191.0.0/16. Allow them in the firewall.",
      "Check health: gcloud compute backend-services get-health NAME --global",
      "Cloud CDN is enabled on the backend service with --enable-cdn.",
      "Cloud Armor policies attach to backend services; use --preview first.",
      "Cloud DNS A record points your name to the load balancer IP.",
    ],
    quiz: [
      {
        q: "You need path-based routing for a website. Which load balancer fits?",
        options: ["Network passthrough", "Application", "None; use DNS", "Internal TCP only"],
        answer: 1,
        why: "Only Layer 7 Application load balancers read the URL path.",
      },
      {
        q: "What is the job of the URL map?",
        options: ["Store the TLS certificate", "Probe backends", "Choose a backend service by host or path", "Cache content"],
        answer: 2,
        why: "The URL map matches host and path to a backend service.",
      },
      {
        q: "All backends are unhealthy. Which is a likely cause?",
        options: ["Cloud CDN is on", "The DNS TTL is too long", "Cloud Armor is in preview", "A missing firewall rule for health check ranges"],
        answer: 3,
        why: "Probes come from Google ranges that need an allow rule.",
      },
      {
        q: "Where does a Cloud Armor policy attach for an external Application load balancer?",
        options: ["To the backend service", "To a firewall rule", "To the VPC", "To the Cloud Router"],
        answer: 0,
        why: "Security policies are attached to backend services.",
      },
      {
        q: "What does preview mode do for a Cloud Armor rule?",
        options: ["Blocks matches for ten minutes", "Logs matches without enforcing the action", "Disables the policy", "Caches the rule"],
        answer: 1,
        why: "Preview lets you see what would be blocked before enforcing.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Name the four objects between a client and the backends for an external Application load balancer.",
        hint: "Start at the IP address.",
        solution: "Forwarding rule, target proxy, URL map, backend service.",
      },
      {
        level: "medium",
        task: "Choose a load balancer for a private TCP service used only by other VMs in one region, and say why.",
        hint: "Internal clients, plain TCP.",
        solution:
          "Internal passthrough Network load balancer.\nReason: clients are inside the VPC, traffic is plain TCP, no HTTP routing needed.",
      },
      {
        level: "hard",
        task: "Users see old images after a deploy. Describe how to find and fix the cause.",
        hint: "Think about cache mode and headers.",
        solution:
          "1. Check the response Cache-Control and the cache mode on the backend service.\n2. Look at the load balancer log for cache hits.\n3. Use versioned file names (logo.v2.png) so new files are new cache keys.\n4. As a last resort, invalidate the path: gcloud compute url-maps invalidate-cdn-cache URL_MAP --path=\"/images/*\"\n5. Verify with curl -I and look at the Age header.",
      },
    ],
    faq: [
      {
        q: "Do I need a load balancer for one VM?",
        a: "Not always. You need one for a stable public IP with TLS, health checks, several backends, CDN or Cloud Armor.",
      },
      {
        q: "Is Cloud CDN a separate product to deploy?",
        a: "No. You switch it on for a backend service. You still pay for cache egress and lookups.",
      },
      {
        q: "Why is my site unreachable right after I create the load balancer?",
        a: "Provisioning can take several minutes, and a Google-managed certificate needs DNS to point at the load balancer before it becomes active.",
      },
    ],
  },
  "gcp-networking/gcp-shared-and-hybrid-networking": {
    plain: [
      "A small team can keep everything in one project. A bigger company usually has many projects, one for each team or app. If each project had its own network, the networks would need to be joined, and rules would be scattered.",
      "Shared VPC fixes this. One host project owns the network. Other projects, called service projects, run their machines in the shared subnets. The network team controls addresses and firewalls. App teams control their own workloads.",
      "Sometimes you need to link separate networks. VPC peering joins two networks so they can see each other. Private Service Connect is narrower: it gives you a private address that leads to one service, in your own or someone else's network.",
      "To link to an office or data centre, you have two main choices. Cloud VPN is an encrypted tunnel over the internet and is quick to set up. Cloud Interconnect is a private physical connection, better for large or steady traffic but slower to order.",
    ],
    deepDive: [
      {
        heading: "Shared VPC roles and setup",
        body: "A Shared VPC Admin enables a host project at the organization or folder level, then attaches service projects. Then you decide who may use which subnet. A principal needs the Compute Network User role (roles/compute.networkUser) on the subnet, or on the host project for all subnets. Service accounts used by services such as GKE or Cloud Run need the same. If a team sees an error that the subnet is not found or permission is denied when creating a VM in a shared subnet, this role is almost always the missing piece.",
        bullets: [
          "Grant networkUser on single subnets when you can.",
          "Firewall rules live in the host project.",
          "A project can be a host or a service project, not both.",
        ],
      },
      {
        heading: "Peering versus Private Service Connect",
        body: "VPC Network Peering exchanges subnet routes between two networks. It needs non-overlapping ranges and is not transitive: if A peers with B and B peers with C, A cannot reach C through B. Private Service Connect creates an endpoint with an internal IP in the consumer network that forwards to a published service or a Google API bundle. Ranges can overlap because only that one address is exposed. Use peering for wide network-to-network access. Use Private Service Connect when a team or vendor wants to offer one service to many consumers safely.",
        visual: {
          type: "sequence",
          title: "Reaching a service through Private Service Connect",
          actors: ["Consumer VM", "PSC endpoint (10.1.0.5)", "Producer service"],
          messages: [
            { from: 0, to: 1, label: "Connect to 10.1.0.5:443" },
            { from: 1, to: 2, label: "Forward over Google's network" },
            { from: 2, to: 1, label: "Service reply" },
            { from: 1, to: 0, label: "Reply to the VM" },
          ],
        },
      },
      {
        heading: "Cloud VPN or Interconnect",
        body: "HA VPN has two interfaces and, when configured with the right tunnels, carries Google's 99.99 percent availability SLA. It uses IPsec over the public internet and Cloud Router with BGP to exchange routes. Interconnect avoids the public internet. Dedicated Interconnect connects your equipment to Google at a colocation facility. Partner Interconnect uses a service provider and can start at smaller speeds. Choose VPN to start fast or for modest traffic. Choose Interconnect for high bandwidth, steady performance or compliance. Many teams start with VPN and add Interconnect later. Interconnect has setup lead time and costs, so check current pricing.",
      },
      {
        heading: "Fixing private DNS",
        body: "Cloud DNS private zones answer only for networks you attach. If a VM in one VPC cannot resolve a name from another, check which networks the zone is visible to. DNS peering zones let one VPC use the zones of another. Forwarding zones send queries for a domain to on-premises resolvers; the reverse needs an inbound server policy so on-premises machines can query Cloud DNS. Firewalls on the hybrid link must allow UDP and TCP port 53. Always test with dig from a VM in the failing network.",
        bullets: [
          "Private zone: attach to the right networks.",
          "Forwarding zone: cloud to on-premises names.",
          "Inbound policy: on-premises to cloud names.",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Decision path for connecting networks",
        steps: [
          { label: "Need one service only?", detail: "Yes: Private Service Connect" },
          { label: "Two VPCs, no overlap?", detail: "Yes: VPC peering" },
          { label: "Many projects, one team?", detail: "Yes: Shared VPC" },
          { label: "Link to on-premises?", detail: "Start with HA VPN" },
          { label: "Need big, steady links?", detail: "Add Interconnect" },
        ],
      },
    ],
    examples: [
      {
        title: "Attach a service project and grant access",
        explanation:
          "You are the network admin. Enable the host project, attach one service project, and let one developer use a single subnet. Shared VPC needs an organization, so a personal project without one cannot practise this; use a free design-only exercise on paper instead. Rollback: remove the association and disable the host.",
        code: {
          lang: "bash",
          code:
            "gcloud compute shared-vpc enable HOST_PROJECT_ID\n" +
            "gcloud compute shared-vpc associated-projects add SERVICE_PROJECT_ID \\\n" +
            "  --host-project=HOST_PROJECT_ID\n" +
            "gcloud compute networks subnets add-iam-policy-binding app-subnet \\\n" +
            "  --project=HOST_PROJECT_ID --region=us-central1 \\\n" +
            "  --member=\"user:dev@example.com\" --role=\"roles/compute.networkUser\"",
        },
      },
      {
        title: "Fix a private name that does not resolve",
        explanation:
          "A VM in the app VPC cannot resolve db.internal.example.com, which lives in a private zone attached only to the hub VPC. Add the app VPC to the zone or create a peering zone. Verify with dig. This is a good exercise with example.com names and no cost beyond DNS queries.",
        code: {
          lang: "bash",
          code:
            "dig db.internal.example.com\n" +
            "gcloud dns managed-zones update internal-zone \\\n" +
            "  --networks=hub-vpc,app-vpc\n" +
            "dig db.internal.example.com",
        },
      },
    ],
    cheatSheet: [
      "Shared VPC: host project owns the network, service projects use shared subnets.",
      "Needed role on a shared subnet: roles/compute.networkUser.",
      "Peering: no overlapping ranges, not transitive.",
      "Private Service Connect: one service through an internal IP; ranges may overlap.",
      "HA VPN: IPsec over the internet with Cloud Router and BGP.",
      "Interconnect: private link, Dedicated or Partner.",
      "Private DNS zones answer only for networks attached to them.",
    ],
    quiz: [
      {
        q: "Which role lets a user create a VM in a shared subnet?",
        options: ["Compute Admin only", "Storage Admin", "Compute Network User on that subnet", "Viewer on the host project"],
        answer: 2,
        why: "Compute Network User on the subnet or host project grants use of shared subnets.",
      },
      {
        q: "Network A peers with B, and B peers with C. Can A reach C through B?",
        options: ["Yes, always", "Yes if B has a VPN", "Only over IPv6", "No, peering is not transitive"],
        answer: 3,
        why: "Peering does not forward traffic between two peers.",
      },
      {
        q: "Two networks use the same 10.0.0.0/16 range. You only need one API from one. Best option?",
        options: ["Private Service Connect", "VPC peering", "Shared VPC", "Auto mode"],
        answer: 0,
        why: "Private Service Connect exposes one endpoint and tolerates overlapping ranges.",
      },
      {
        q: "You need an encrypted link to the office by next week. Which is the usual start?",
        options: ["Dedicated Interconnect", "HA VPN", "Peering", "Cloud CDN"],
        answer: 1,
        why: "HA VPN can be created quickly over the internet; Interconnect has lead time.",
      },
      {
        q: "A forwarding zone in Cloud DNS is used to:",
        options: ["Cache web pages", "Block queries", "Send queries for a domain to other resolvers such as on-premises", "Share a subnet"],
        answer: 2,
        why: "Forwarding zones send matching queries to the target name servers you list.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Say which project owns firewall rules in Shared VPC and which project owns the VMs.",
        hint: "Host and service.",
        solution: "Firewall rules and subnets: host project.\nVMs and workloads: service projects.",
      },
      {
        level: "medium",
        task: "Pick peering or Private Service Connect for a vendor that offers one API to 50 customers with unknown ranges. Explain.",
        hint: "Think about overlap and exposure.",
        solution:
          "Private Service Connect.\nCustomers may overlap, peering would fail.\nEach customer gets one private endpoint, not the whole network.",
      },
      {
        level: "hard",
        task: "Design a hybrid link for an office with a 200 Mbps need and a 4-hour outage limit per year. State what you choose and what you would measure.",
        hint: "Use two tunnels and BGP.",
        solution:
          "Choice: HA VPN, two tunnels, Cloud Router with BGP, two office devices if possible.\nWhy: modest bandwidth, quick setup, redundant by design.\nMeasure: tunnel status, BGP session state, latency and packet loss.\nReview later: move to Partner Interconnect if traffic grows.",
      },
    ],
    faq: [
      {
        q: "Do I need an organization for Shared VPC?",
        a: "Yes. Shared VPC works within a Google Cloud organization.",
      },
      {
        q: "Is VPN traffic encrypted?",
        a: "Yes, Cloud VPN uses IPsec. Interconnect is private but not encrypted by default, so add encryption if your rules require it.",
      },
      {
        q: "Why can I not peer two of my networks?",
        a: "The most common cause is overlapping IP ranges. Check the subnet ranges in both networks.",
      },
    ],
  },
};

export default extra;
