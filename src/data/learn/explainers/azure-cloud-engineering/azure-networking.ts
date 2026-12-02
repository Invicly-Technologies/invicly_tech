import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-networking/azure-vnet-and-nsg": {
    summary:
      "An Azure virtual network (VNet) is your own private IP address space in one region, split into subnets that hold VMs, private endpoints and other resources. Network security groups (NSGs) filter traffic in and out of subnets and network interfaces, and route tables decide where each packet goes next. Good design starts with address space that never overlaps with anything you may connect to later.",
    analogy: "The VNet is an office building, subnets are its floors, NSGs are the door guards on each floor, and the route table is the sign in the lift telling you which floor to go to.",
    visuals: [
      {
        type: "flow",
        title: "Path of an inbound packet to a VM",
        steps: [
          { label: "Route lookup", detail: "Longest matching prefix picks the next hop" },
          { label: "Subnet NSG", detail: "Inbound rules checked by priority" },
          { label: "NIC NSG", detail: "Checked next, if one is attached" },
          { label: "VM", detail: "Guest OS firewall has the last word" },
        ],
      },
      {
        type: "tree",
        title: "A small VNet split by role",
        root: "vnet-app 10.10.0.0/16",
        children: [
          { label: "snet-web 10.10.1.0/24", children: ["Front-end VMs or App Gateway"] },
          { label: "snet-app 10.10.2.0/24", children: ["Internal API servers"] },
          { label: "snet-data 10.10.3.0/24", children: ["Private endpoints for databases"] },
          { label: "AzureBastionSubnet 10.10.250.0/26", children: ["Secure admin access"] },
        ],
      },
    ],
    keyPoints: [
      "Pick a private range that will not clash with on-premises or other VNets you may peer with.",
      "Azure reserves 5 addresses in every subnet: the first four and the last one.",
      "NSG rules run from the lowest priority number (100) upwards; the first match wins.",
      "NSGs are stateful: reply traffic for an allowed flow is allowed back automatically.",
      "Peering is not transitive: if A peers with B and B with C, A still cannot reach C.",
    ],
    terms: [
      { term: "VNet", meaning: "A private, isolated network in one Azure region with one or more address ranges." },
      { term: "Subnet", meaning: "A slice of the VNet's address space where resources are placed." },
      { term: "NSG", meaning: "Network security group: a stateful list of allow and deny rules by IP, port and protocol." },
      { term: "Effective routes", meaning: "The final route table a network interface actually uses after system, BGP and custom routes combine." },
      { term: "VNet peering", meaning: "A direct, private link between two VNets over the Microsoft backbone." },
      { term: "NAT Gateway", meaning: "A managed service that gives a subnet fixed public IPs for outbound internet traffic." },
    ],
    example: {
      lang: "bash",
      code: "az network vnet create -g rg-net -n vnet-app --address-prefixes 10.10.0.0/16 \\\n  --subnet-name snet-web --subnet-prefixes 10.10.1.0/24\naz network nsg create -g rg-net -n nsg-web\naz network nsg rule create -g rg-net --nsg-name nsg-web -n allow-https \\\n  --priority 100 --direction Inbound --access Allow --protocol Tcp \\\n  --destination-port-ranges 443 --source-address-prefixes Internet\naz network vnet subnet update -g rg-net --vnet-name vnet-app -n snet-web \\\n  --network-security-group nsg-web",
      caption: "Create a VNet, an NSG that allows HTTPS only, and attach it to the web subnet.",
    },
    pitfalls: [
      "Using 10.0.0.0/16 everywhere, then finding two VNets cannot be peered because their ranges overlap.",
      "Making subnets too small; a /29 leaves only 3 usable addresses once Azure takes its 5.",
      "Opening port 22 or 3389 to the internet instead of using Azure Bastion or just-in-time access.",
    ],
    check: [
      { q: "An NSG has a deny rule at priority 200 and an allow rule for the same traffic at priority 300. What happens?", a: "The traffic is denied, because the lower number (200) is checked first and the first match wins." },
      { q: "VNet A peers with hub B, and B peers with C. Can A reach C directly?", a: "No. Peering is not transitive; you need a direct peering or a router such as Azure Firewall in the hub with user-defined routes." },
      { q: "How do you see which next hop a VM really uses for 0.0.0.0/0?", a: "Look at the effective routes of its network interface, for example with az network nic show-effective-route-table." },
    ],
  },

  "azure-networking/azure-private-endpoint-dns": {
    summary:
      "A private endpoint gives a PaaS service, such as a storage account or a database, a private IP address inside your VNet, using Azure Private Link. Your apps still use the normal service name, so DNS must answer with that private IP instead of the public one. Most private endpoint problems are really DNS problems.",
    analogy: "A private endpoint is a private side door into the shop; DNS is the map, and if the map still shows the front door, people keep walking to the front.",
    visuals: [
      {
        type: "sequence",
        title: "How a name resolves to a private endpoint",
        actors: ["App in VNet", "Azure DNS 168.63.129.16", "Public DNS", "Private DNS zone"],
        messages: [
          { from: 0, to: 1, label: "Who is stcontoso.blob.core.windows.net?" },
          { from: 1, to: 2, label: "Look up the public name" },
          { from: 2, to: 1, label: "CNAME: stcontoso.privatelink.blob.core.windows.net" },
          { from: 1, to: 3, label: "Linked zone privatelink.blob.core.windows.net?" },
          { from: 3, to: 1, label: "A record: 10.10.3.4" },
          { from: 1, to: 0, label: "Answer: 10.10.3.4 (private)" },
        ],
      },
    ],
    keyPoints: [
      "The private endpoint is a network interface in your subnet with a private IP for one sub-resource, such as blob.",
      "The public name gets a CNAME to a privatelink name; a private DNS zone linked to the VNet answers it.",
      "Turn off public network access on the service once the private path works.",
      "App Service and Functions need VNet integration to send outbound traffic into the VNet.",
      "Custom or on-premises DNS servers must forward to Azure DNS (168.63.129.16) or use Azure DNS Private Resolver.",
    ],
    terms: [
      { term: "Private Link", meaning: "The Azure platform feature that exposes a service privately inside a VNet." },
      { term: "Private endpoint", meaning: "A network interface with a private IP that connects to one Private Link resource." },
      { term: "Private DNS zone", meaning: "A DNS zone, such as privatelink.blob.core.windows.net, that only linked VNets can query." },
      { term: "Virtual network link", meaning: "The connection that lets a VNet resolve names in a private DNS zone." },
      { term: "VNet integration", meaning: "An App Service feature that sends the app's outbound traffic through a delegated subnet." },
      { term: "168.63.129.16", meaning: "The fixed virtual IP of Azure's built-in DNS and platform services." },
    ],
    example: {
      lang: "bash",
      code: "# Run from a VM or console inside the VNet\nnslookup stcontoso.blob.core.windows.net\n# Good: ...privatelink.blob.core.windows.net  Address: 10.10.3.4\n# Bad:  a public address, so the zone link or A record is missing",
      caption: "The first test for any private endpoint: does the name resolve to a private IP?",
    },
    pitfalls: [
      "Creating the private DNS zone but forgetting to link it to the VNet the client uses.",
      "Adding the private IP to a hosts file on one machine and calling it fixed.",
      "Pointing the VNet at custom DNS servers that do not forward privatelink zones to Azure DNS.",
    ],
    check: [
      { q: "nslookup from your VM returns a public IP for the storage account. Name two likely causes.", a: "The private DNS zone is not linked to that VNet, or the VNet uses custom DNS servers that do not forward to 168.63.129.16." },
      { q: "Why must App Service use VNet integration to reach a private endpoint?", a: "App Service runs outside your VNet; VNet integration routes its outbound calls into a subnet that can reach the private IP and use the VNet's DNS." },
    ],
  },

  "azure-networking/azure-app-ingress": {
    summary:
      "Azure offers several ways to bring users to your app. Front Door is a global layer 7 entry at Microsoft's edge, Application Gateway is a regional layer 7 load balancer inside your VNet, and Load Balancer is a regional layer 4 balancer for any TCP or UDP traffic. The right choice depends on whether users are global, whether you need HTTP features such as path routing and a WAF, and where TLS should end.",
    visuals: [
      {
        type: "compare",
        title: "Three ingress options",
        columns: [
          { title: "Front Door", points: ["Global, at Microsoft's edge", "Layer 7: HTTP and HTTPS only", "Caching, WAF, TLS at the edge", "Routes to the healthiest, fastest origin"] },
          { title: "Application Gateway", points: ["Regional, deployed in your VNet subnet", "Layer 7: path and host routing", "WAF_v2 SKU for a web firewall", "Reaches private back ends directly"] },
          { title: "Load Balancer", points: ["Regional (global tier exists)", "Layer 4: any TCP or UDP port", "No TLS termination or URL routing", "Very low latency, high throughput"] },
        ],
      },
      {
        type: "flow",
        title: "Edge to origin for a global web app",
        steps: [
          { label: "User", detail: "Resolves www.contoso.com to Front Door" },
          { label: "Front Door edge", detail: "TLS ends, WAF rules run, cache checked" },
          { label: "Origin group", detail: "Health probes pick a healthy region" },
          { label: "Origin", detail: "App Service or App Gateway, new TLS session" },
          { label: "App", detail: "Checks the X-Azure-FDID header" },
        ],
      },
    ],
    keyPoints: [
      "Layer 4 sees IPs and ports; layer 7 sees hosts, paths, headers and cookies.",
      "Global entry (Front Door) helps users in many regions and gives regional failover.",
      "Wherever TLS ends, decide whether to re-encrypt to the back end; for most apps, do.",
      "Health probes decide where traffic goes; a wrong probe path takes a healthy app out of rotation.",
      "Put the WAF at the first layer 7 hop: Front Door for global apps, Application Gateway for regional ones.",
    ],
    terms: [
      { term: "Layer 4", meaning: "Transport level: balancing by IP address, protocol and port." },
      { term: "Layer 7", meaning: "Application level: balancing by HTTP host, path and headers." },
      { term: "TLS termination", meaning: "The point where encrypted HTTPS traffic is decrypted." },
      { term: "Health probe", meaning: "A regular check the balancer sends to each back end to see if it can take traffic." },
      { term: "WAF", meaning: "Web application firewall: rules that block common web attacks such as SQL injection." },
      { term: "Origin", meaning: "Front Door's name for the back end that serves your content." },
    ],
    pitfalls: [
      "Using Load Balancer for a website that needs path routing or a WAF; it cannot read HTTP.",
      "Leaving the origin open to the internet so attackers can bypass Front Door and its WAF.",
      "Pointing the health probe at a page that needs login, so every back end looks unhealthy.",
    ],
    check: [
      { q: "A game server uses UDP on port 7777 in one region. Which ingress fits?", a: "Azure Load Balancer, because it handles any TCP or UDP traffic at layer 4." },
      { q: "An HTTP app has users in Europe and Asia and runs in two regions. Which ingress fits?", a: "Azure Front Door, a global layer 7 entry that routes to the nearest healthy region and can run a WAF at the edge." },
      { q: "How can an origin make sure requests came through your Front Door profile?", a: "Allow only the AzureFrontDoor.Backend service tag and check that the X-Azure-FDID header matches your profile ID, or use Private Link origins on the Premium tier." },
    ],
  },

  "azure-networking/azure-hybrid-networking": {
    summary:
      "Hybrid networking joins your on-premises sites to Azure. VPN Gateway sends encrypted IPsec tunnels over the internet, while ExpressRoute is a private circuit through a connectivity provider. Most organisations then use a hub-and-spoke design: shared gateways and Azure Firewall live in a hub VNet, and workloads live in spoke VNets peered to it.",
    analogy: "The hub is a central train station with one security check; spokes are suburban lines, and every journey between suburbs changes trains at the station.",
    visuals: [
      {
        type: "layers",
        title: "Hub and spoke from top to bottom",
        layers: [
          { label: "On-premises", detail: "Data centre or office network, 192.168.0.0/16" },
          { label: "Gateway", detail: "VPN Gateway or ExpressRoute gateway in GatewaySubnet" },
          { label: "Hub VNet", detail: "Azure Firewall, Bastion, DNS resolver" },
          { label: "Peering", detail: "Hub to each spoke, with gateway transit" },
          { label: "Spoke VNets", detail: "Workloads; route 0.0.0.0/0 to the firewall" },
        ],
      },
      {
        type: "compare",
        title: "VPN Gateway or ExpressRoute",
        columns: [
          { title: "VPN Gateway", points: ["IPsec over the public internet", "Encrypted by default", "Set up in under an hour", "Throughput limited by SKU", "Lower cost"] },
          { title: "ExpressRoute", points: ["Private circuit via a provider", "Not encrypted by default", "Weeks to order a circuit", "Predictable latency, higher bandwidth", "Higher cost"] },
        ],
      },
    ],
    keyPoints: [
      "Gateways need a subnet named GatewaySubnet; Azure Firewall needs AzureFirewallSubnet (at least /26).",
      "Spokes use the hub's gateway through peering options: allow gateway transit on the hub, use remote gateways on the spoke.",
      "A user-defined route sends spoke traffic to the firewall's private IP with next hop type VirtualAppliance.",
      "Spoke-to-spoke traffic only works through the hub if routes and firewall rules allow it.",
      "Network Watcher tools such as next hop and IP flow verify prove where a packet goes and why.",
    ],
    terms: [
      { term: "VPN Gateway", meaning: "A managed Azure gateway that builds IPsec tunnels to on-premises devices or clients." },
      { term: "ExpressRoute", meaning: "A private, dedicated connection from your network to Microsoft through a provider." },
      { term: "Hub and spoke", meaning: "A design with one central VNet for shared services and many peered workload VNets." },
      { term: "Azure Firewall", meaning: "A managed, stateful firewall service that inspects and filters traffic between networks." },
      { term: "User-defined route", meaning: "A custom route in a route table that overrides Azure's default routing." },
      { term: "Network Watcher", meaning: "A set of Azure tools for checking routes, flows, connections and packet captures." },
    ],
    example: {
      lang: "bash",
      code: "az network route-table create -g rg-spoke1 -n rt-spoke1\naz network route-table route create -g rg-spoke1 --route-table-name rt-spoke1 \\\n  -n default-to-fw --address-prefix 0.0.0.0/0 \\\n  --next-hop-type VirtualAppliance --next-hop-ip-address 10.0.1.4\naz network vnet subnet update -g rg-spoke1 --vnet-name vnet-spoke1 -n snet-app \\\n  --route-table rt-spoke1",
      caption: "Send all spoke traffic to the hub firewall at 10.0.1.4.",
    },
    pitfalls: [
      "Assuming ExpressRoute traffic is encrypted; add MACsec or IPsec if you need encryption in transit.",
      "Adding a 0.0.0.0/0 route to the firewall but forgetting the firewall rules, so all traffic is dropped.",
      "Overlapping spoke address ranges with on-premises, which breaks routing over the gateway.",
    ],
    check: [
      { q: "Which two peering settings let a spoke use the hub's VPN gateway?", a: "Allow gateway transit on the hub side and use remote gateways on the spoke side." },
      { q: "A spoke VM cannot reach on-premises. Which Network Watcher tool shows where its packets go?", a: "Next hop, which shows the next hop type and IP for a given source and destination; then IP flow verify to check NSG rules." },
    ],
  },
};

export default explainers;
