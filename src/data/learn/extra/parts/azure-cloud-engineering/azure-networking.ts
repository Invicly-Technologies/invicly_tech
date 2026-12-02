import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-networking/azure-vnet-and-nsg": {
    plain: [
      "A virtual network, or VNet, is a private network that you own inside one Azure region. You give it a range of private IP addresses, such as 10.10.0.0/16, and Azure keeps it isolated from everyone else's networks. Virtual machines, private endpoints and many other resources get their IP addresses from it.",
      "You split the VNet into smaller ranges called subnets. A common habit is one subnet per role: web servers in one, internal APIs in another, databases in a third. Some Azure services insist on their own subnet with a fixed name, such as AzureBastionSubnet or GatewaySubnet.",
      "A network security group, or NSG, is a list of rules that says which traffic may enter or leave a subnet or a single network card. Each rule names a source, a destination, a port, a protocol and allow or deny. Azure checks the rules in order of priority and stops at the first one that matches.",
      "Routing decides where a packet goes next. Azure creates system routes for you: traffic inside the VNet stays local, and other traffic heads to the internet. You can add your own routes, connect VNets with peering, and give a subnet a fixed outbound public IP with a NAT Gateway.",
    ],
    deepDive: [
      {
        heading: "Planning address space you will not regret",
        body: "Changing a VNet's address space later is possible, but changing the subnets that already hold resources is painful. So plan first. Use private ranges from RFC 1918 (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) and give every VNet, every environment and every on-premises site its own block that never overlaps. Overlap is the one mistake you cannot route around: two networks that both use 10.0.0.0/16 cannot be peered or joined by VPN.\n\nSize subnets for growth. Azure keeps 5 addresses in each subnet (network address, three for its own services, and broadcast), so a /24 gives 251 usable addresses and a /29 only 3. Services that scale out, such as App Service integration or AKS, can eat many addresses quickly.",
        bullets: ["Write the plan down in one table before you create anything", "Leave gaps between blocks for future subnets", "Azure Firewall needs a /26 called AzureFirewallSubnet", "Azure Bastion needs AzureBastionSubnet, /26 or larger"],
        visual: {
          type: "tree",
          title: "A non-overlapping address plan",
          root: "10.0.0.0/8 reserved for Azure",
          children: [
            { label: "Hub 10.0.0.0/16", children: ["Firewall, gateways, Bastion"] },
            { label: "Prod spoke 10.1.0.0/16", children: ["web, app, data subnets"] },
            { label: "Dev spoke 10.2.0.0/16", children: ["Same subnet layout as prod"] },
            { label: "On-premises 192.168.0.0/16", children: ["Kept outside the Azure block"] },
          ],
        },
      },
      {
        heading: "How NSG rules are evaluated",
        body: "Each NSG holds custom rules with priorities from 100 to 4096; the lowest number is checked first and the first match decides. Under your rules sit default rules you cannot delete. Inbound, they allow traffic from inside the VNet and from the Azure load balancer probe, then deny everything else. Outbound, they allow traffic to the VNet and to the internet, then deny everything else.\n\nFor inbound traffic Azure applies the subnet NSG first and then the NIC NSG; outbound runs the other way round. Traffic must be allowed by both if both exist, which is why many teams use only subnet NSGs. Service tags, such as Internet, VirtualNetwork or AzureLoadBalancer, stand in for IP lists that Microsoft keeps up to date. Application security groups let you name a group of VMs, such as asg-web, and write rules against the group instead of IPs.",
        bullets: ["AllowVnetInBound 65000, AllowAzureLoadBalancerInBound 65001, DenyAllInBound 65500", "AllowVnetOutBound 65000, AllowInternetOutBound 65001, DenyAllOutBound 65500", "Leave gaps such as 100, 110, 120 so you can insert rules later", "NSGs are stateful: return traffic is allowed automatically"],
      },
      {
        heading: "Routes: system, custom and the packet path",
        body: "Every subnet starts with system routes: the VNet's own range goes to VnetLocal, peered ranges go to VNetPeering, and 0.0.0.0/0 goes to Internet. You can add a route table with user-defined routes (UDRs), and a gateway can learn routes from on-premises through BGP.\n\nAzure first picks the route with the longest matching prefix, so a /24 beats a /16. Only if two routes have exactly the same prefix does the source decide: a user-defined route wins over a BGP route, which wins over a system route. The result for one network interface is called its effective routes, and reading that list is the fastest way to answer where a packet really goes. A route with next hop None drops traffic on purpose.",
        visual: {
          type: "flow",
          title: "How Azure picks a route",
          steps: [
            { label: "Collect routes", detail: "System, BGP and user-defined" },
            { label: "Longest prefix", detail: "The most specific match wins" },
            { label: "Tie on prefix", detail: "User-defined, then BGP, then system" },
            { label: "Next hop", detail: "VnetLocal, peering, gateway, appliance, Internet or None" },
          ],
        },
      },
      {
        heading: "Peering, service endpoints and NAT Gateway",
        body: "VNet peering joins two VNets so their resources talk over private IPs on Microsoft's backbone, in the same region or across regions. You create it from both sides, the ranges must not overlap, and it is not transitive. Peered traffic is billed per GB in each direction.\n\nService endpoints are an older, simpler way to reach PaaS services: they keep traffic from a subnet on the Azure backbone and let the service firewall allow that subnet, but the service keeps its public IP. Private endpoints, covered in the next topic, give the service a private IP instead.\n\nFor outbound internet traffic, attach a NAT Gateway to the subnet. It gives every VM in that subnet the same fixed public IPs, scales to many connections, and replaces implicit default outbound access. With network API versions released after March 31, 2026, subnets in new VNets are private by default and have no default outbound access.",
        bullets: ["Peering: create both directions, no overlap, not transitive", "Service endpoint: backbone path, public IP stays", "NAT Gateway: fixed outbound IPs per subnet, no inbound", "A NAT Gateway outbound path takes priority over default outbound access"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Troubleshooting loop for a blocked connection",
        steps: [
          { label: "Describe the flow", detail: "Source IP, destination IP, port, protocol" },
          { label: "Read effective routes", detail: "Is the next hop what you expect?" },
          { label: "Read effective NSG rules", detail: "Which rule matches first?" },
          { label: "Test with IP flow verify", detail: "Network Watcher names the rule" },
          { label: "Fix and retest", detail: "Change one thing at a time" },
        ],
      },
    ],
    examples: [
      {
        title: "Finding the rule that blocks port 8080",
        explanation: "An API on vm-app listens on 8080, but calls from vm-web time out. Step 1: describe the flow: 10.10.1.4 to 10.10.2.4, TCP 8080. Step 2: list the effective NSG rules on vm-app's network interface; you see only the default rules plus allow-https on 443. Step 3: ask Network Watcher to verify the flow; it reports DenyAllInBound. Step 4: add a rule allowing TCP 8080 from the web subnet only, at priority 110. Step 5: run IP flow verify again and expect Access: Allow with your new rule's name.",
        code: {
          lang: "bash",
          code: "az network nic list-effective-nsg -g rg-net -n vm-appVMNic -o table\naz network watcher test-ip-flow -g rg-net --vm vm-app --direction Inbound \\\n  --protocol TCP --local 10.10.2.4:8080 --remote 10.10.1.4:50000\naz network nsg rule create -g rg-net --nsg-name nsg-app -n allow-web-8080 \\\n  --priority 110 --direction Inbound --access Allow --protocol Tcp \\\n  --source-address-prefixes 10.10.1.0/24 --destination-port-ranges 8080",
        },
      },
      {
        title: "Giving a subnet a fixed outbound IP",
        explanation: "A partner only accepts calls from one known IP address. Step 1: create a Standard public IP. Step 2: create a NAT Gateway that uses it. Step 3: attach the NAT Gateway to snet-app. Step 4: from a VM in that subnet, ask an echo service for your public IP and expect the NAT Gateway's address. Send that single IP to the partner. NAT Gateway and its public IP bill by the hour, so delete both when the lab ends.",
        code: {
          lang: "bash",
          code: "az network public-ip create -g rg-net -n pip-nat --sku Standard\naz network nat gateway create -g rg-net -n nat-app --public-ip-addresses pip-nat\naz network vnet subnet update -g rg-net --vnet-name vnet-app -n snet-app \\\n  --nat-gateway nat-app\n# On a VM in snet-app\ncurl -s https://ifconfig.me",
        },
      },
    ],
    cheatSheet: [
      "Azure keeps 5 IPs per subnet: a /24 gives 251 usable, a /29 gives 3",
      "NSG priority 100 to 4096; lowest number first; first match wins",
      "Inbound: subnet NSG then NIC NSG; outbound: NIC NSG then subnet NSG",
      "Route choice: longest prefix, then user-defined over BGP over system",
      "az network nic show-effective-route-table -g RG -n NIC shows the real routes",
      "az network nic list-effective-nsg -g RG -n NIC shows the combined NSG rules",
      "Peering is not transitive and needs non-overlapping ranges",
      "NAT Gateway = fixed outbound IPs for a subnet; it never accepts inbound connections",
    ],
    quiz: [
      {
        q: "How many usable IP addresses does a /28 subnet give you in Azure?",
        options: ["16", "14", "11", "8"],
        answer: 2,
        why: "A /28 has 16 addresses and Azure reserves 5 of them, leaving 11.",
      },
      {
        q: "A route table has 10.0.0.0/8 to a firewall, and the system route sends 10.20.0.0/16 to a peered VNet. Where does traffic to 10.20.1.5 go?",
        options: ["To the peered VNet, because /16 is a longer prefix", "To the firewall, because user-defined routes always win", "It is dropped because the routes conflict", "To the internet"],
        answer: 0,
        why: "Longest prefix match comes first; user-defined routes only win when the prefix length is the same.",
      },
      {
        q: "Which statement about NSGs is true?",
        options: ["You must add a rule to allow reply traffic", "They are stateful, so replies to allowed flows are allowed", "They inspect HTTP paths", "They apply to whole subscriptions"],
        answer: 1,
        why: "NSGs track connections, so return traffic for an allowed flow needs no extra rule.",
      },
      {
        q: "Two VNets both use 10.0.0.0/16. What happens when you try to peer them?",
        options: ["Azure renumbers one automatically", "Peering works but only for some subnets", "Traffic goes through the internet instead", "Peering fails because the address spaces overlap"],
        answer: 3,
        why: "Peered VNets must have non-overlapping address spaces.",
      },
      {
        q: "A team wants VMs in one subnet to reach the internet from one fixed public IP. What fits best?",
        options: ["A public IP on every VM", "A service endpoint", "A NAT Gateway on the subnet", "VNet peering"],
        answer: 2,
        why: "NAT Gateway gives all VMs in a subnet the same outbound public IP and scales connections.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a VNet 10.10.0.0/16 with subnets snet-web (10.10.1.0/24) and snet-app (10.10.2.0/24), then list the subnets. Delete the resource group afterwards.",
        hint: "Create the VNet with the first subnet, then add the second with az network vnet subnet create.",
        solution: "az group create -n rg-net-lab -l westeurope\naz network vnet create -g rg-net-lab -n vnet-app --address-prefixes 10.10.0.0/16 \\\n  --subnet-name snet-web --subnet-prefixes 10.10.1.0/24\naz network vnet subnet create -g rg-net-lab --vnet-name vnet-app -n snet-app \\\n  --address-prefixes 10.10.2.0/24\naz network vnet subnet list -g rg-net-lab --vnet-name vnet-app -o table\n# Cleanup\naz group delete -n rg-net-lab --yes --no-wait",
      },
      {
        level: "medium",
        task: "Write NSG rules for snet-app so that only snet-web can reach TCP 8080, and everything else from inside the VNet is denied. Explain why the deny rule is needed.",
        hint: "The default rule AllowVnetInBound (65000) allows all VNet traffic, so you must add your own deny above it.",
        solution: "az network nsg create -g rg-net-lab -n nsg-app\naz network nsg rule create -g rg-net-lab --nsg-name nsg-app -n allow-web-8080 \\\n  --priority 100 --access Allow --protocol Tcp --direction Inbound \\\n  --source-address-prefixes 10.10.1.0/24 --destination-port-ranges 8080\naz network nsg rule create -g rg-net-lab --nsg-name nsg-app -n deny-vnet \\\n  --priority 4000 --access Deny --protocol '*' --direction Inbound \\\n  --source-address-prefixes VirtualNetwork --destination-port-ranges '*'\naz network vnet subnet update -g rg-net-lab --vnet-name vnet-app -n snet-app \\\n  --network-security-group nsg-app\n# Without deny-vnet, AllowVnetInBound would let every VNet host in.",
      },
      {
        level: "hard",
        task: "Peer vnet-app (10.10.0.0/16) with vnet-shared (10.20.0.0/16) in both directions, then prove the peering from a VM's effective routes. Note the cost: peered traffic is billed per GB and the test VM bills per hour.",
        hint: "Peering needs two az network vnet peering create calls; look for next hop type VNetPeering.",
        solution: "az network vnet create -g rg-net-lab -n vnet-shared --address-prefixes 10.20.0.0/16\naz network vnet peering create -g rg-net-lab -n app-to-shared --vnet-name vnet-app \\\n  --remote-vnet vnet-shared --allow-vnet-access\naz network vnet peering create -g rg-net-lab -n shared-to-app --vnet-name vnet-shared \\\n  --remote-vnet vnet-app --allow-vnet-access\naz network vnet peering list -g rg-net-lab --vnet-name vnet-app -o table  # Connected\naz network nic show-effective-route-table -g rg-net-lab -n vm-appVMNic -o table\n# Expect 10.20.0.0/16 with next hop type VNetPeering\naz group delete -n rg-net-lab --yes --no-wait",
      },
    ],
    faq: [
      {
        q: "Should I put the NSG on the subnet or on the network interface?",
        a: "Usually on the subnet, so every resource in it gets the same rules and there is one place to look. Use a NIC NSG only when one VM truly needs different rules.",
      },
      {
        q: "Can I change a VNet's address space after creating it?",
        a: "You can add or remove address ranges, but a range in use by a subnet cannot be removed, and peered VNets need a peering sync afterwards. It is far easier to plan generous ranges up front.",
      },
      {
        q: "What is the difference between a service endpoint and a private endpoint?",
        a: "A service endpoint keeps traffic on the Azure backbone but the service still uses its public IP. A private endpoint gives the service a private IP in your subnet, so you can turn public access off completely.",
      },
      {
        q: "Do I still need a firewall on the VM if I use NSGs?",
        a: "NSGs filter at the network level and are usually enough for port control. Many teams keep the guest firewall on as a second layer, but must remember to open ports in both places.",
      },
    ],
  },

  "azure-networking/azure-private-endpoint-dns": {
    plain: [
      "Many Azure services, such as Storage, Azure SQL Database and Key Vault, have public addresses on the internet by default. Even with firewalls and keys, some teams do not want their data services reachable from the internet at all. A private endpoint solves this by giving the service a private IP address inside your own VNet.",
      "Behind the scenes this is called Azure Private Link. When you create a private endpoint, Azure adds a network card to one of your subnets, gives it an IP such as 10.10.3.4, and connects it to one part of the service, for example the blob part of a storage account.",
      "Your app should keep using the normal name, such as stcontoso.blob.core.windows.net, because certificates and SDKs expect it. So DNS has to give a different answer inside your network: the private IP instead of the public one. A private DNS zone linked to your VNet does exactly that.",
      "When something goes wrong, the first question is almost always the same: what does the name resolve to from where the app runs? If the answer is a public IP, the private endpoint is never used, and if public access is turned off, the connection fails.",
    ],
    deepDive: [
      {
        heading: "What Private Link actually creates",
        body: "A private endpoint is a network interface in a subnet you choose. It connects to one target sub-resource, called a group ID: blob, file, queue or dfs for Storage, sqlServer for Azure SQL Database, postgresqlServer for Azure Database for PostgreSQL flexible server, vault for Key Vault. A storage account that serves both blobs and files needs two private endpoints.\n\nTraffic to the private IP travels over the Microsoft backbone to that one resource only, not to the whole service. That also limits data leaks: even if someone points your network at another storage account, the private endpoint will not reach it. Once the private path works, set public network access to Disabled on the service so the public address refuses connections. Private endpoints cost a small hourly charge plus a per-GB fee.",
        bullets: ["One private endpoint per sub-resource (blob, file, dfs...)", "The endpoint gets a private IP from your subnet", "The service must approve the connection; same-tenant owners are approved automatically", "Disable public network access after testing"],
        visual: {
          type: "compare",
          title: "Service endpoint or private endpoint",
          columns: [
            { title: "Service endpoint", points: ["Service keeps its public IP", "Subnet allowed on the service firewall", "No DNS changes needed", "Not reachable from on-premises"] },
            { title: "Private endpoint", points: ["Service gets a private IP in your VNet", "Public access can be turned off", "Needs a private DNS zone", "Reachable from peered VNets and on-premises"] },
          ],
        },
      },
      {
        heading: "The DNS chain, step by step",
        body: "When you create a private endpoint, Azure changes the public DNS for that resource. stcontoso.blob.core.windows.net now has a CNAME to stcontoso.privatelink.blob.core.windows.net. Outside your network, that privatelink name still leads to the public IP. Inside your network, a private DNS zone called privatelink.blob.core.windows.net holds an A record pointing stcontoso to 10.10.3.4.\n\nTwo things make that work. The zone must be linked to the VNet where the client sits, and the client must ask Azure DNS at 168.63.129.16, which is the default for VNets. A DNS zone group on the private endpoint creates and removes the A record for you, which is better than adding records by hand. Every service has its own zone name, so check the official list instead of guessing.",
        bullets: ["Blob: privatelink.blob.core.windows.net", "Azure SQL: privatelink.database.windows.net", "PostgreSQL flexible server: privatelink.postgres.database.azure.com", "Key Vault: privatelink.vaultcore.azure.net"],
      },
      {
        heading: "Letting apps use the private path",
        body: "VMs and containers in the VNet use the private endpoint automatically once DNS is right. App Service and Azure Functions are different: they run on shared infrastructure outside your VNet. Regional VNet integration fixes that for outbound calls. You give the app an empty subnet delegated to Microsoft.Web/serverFarms, and its calls to private addresses go through that subnet and use the VNet's DNS settings.\n\nPeered spokes need the private DNS zone linked to them too, or a central DNS setup in the hub. A common pattern keeps all privatelink zones in the hub subscription, links them to every spoke, and puts private endpoints in each workload's own subnet. VNet integration handles outbound only; to make the app itself private for inbound traffic, give the app its own private endpoint.",
      },
      {
        heading: "On-premises and custom DNS servers",
        body: "Clients on-premises cannot query a private DNS zone directly, because 168.63.129.16 only answers from inside Azure. The usual fix is Azure DNS Private Resolver in the hub. Its inbound endpoint gets a private IP; on-premises DNS servers add a conditional forwarder for the public zone, such as blob.core.windows.net, pointing to that IP. The resolver then follows the CNAME into the linked privatelink zone.\n\nThe same rule applies to VNets that use custom DNS servers, for example domain controllers. Those servers must forward Azure names to 168.63.129.16 or to the resolver, otherwise they will return the public IP. Forward the public zone, not the privatelink zone, so names for resources without a private endpoint still resolve publicly.",
        visual: {
          type: "flow",
          title: "On-premises lookup of a private endpoint",
          steps: [
            { label: "Laptop", detail: "Asks the office DNS server" },
            { label: "Office DNS", detail: "Conditional forwarder for blob.core.windows.net" },
            { label: "Private Resolver inbound", detail: "Private IP in the hub VNet" },
            { label: "Private DNS zone", detail: "Linked to the hub, returns 10.10.3.4" },
            { label: "Connection", detail: "Over VPN or ExpressRoute to the private IP" },
          ],
        },
      },
      {
        heading: "Troubleshooting a misresolved name",
        body: "Work from DNS outwards. Run nslookup from the same place the app runs: a VM, the App Service console or a container shell. If you get a public IP, check the zone link to that VNet, then check the VNet's DNS server setting, then check the A record exists in the zone. If you get NXDOMAIN, the zone may have the wrong name, or a record exists for a different resource name.\n\nIf DNS returns the private IP but the connection still fails, look at the network: an NSG on the private endpoint subnet (enforced only when network policies are enabled on that subnet), a route sending traffic through a firewall that blocks it, or a pending connection approval. Never fix this with hosts file entries; they hide the real fault and break when the IP changes.",
        bullets: ["Public IP returned: missing zone link or custom DNS not forwarding", "NXDOMAIN: wrong zone name or missing A record", "Private IP but timeout: NSG, route or firewall", "Check the connection state is Approved"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Build order for a private endpoint",
        steps: [
          { label: "Subnet", detail: "A subnet for private endpoints, such as snet-pe" },
          { label: "Private endpoint", detail: "Target resource and group ID" },
          { label: "Private DNS zone", detail: "The privatelink zone for that service" },
          { label: "Zone link", detail: "Link the zone to every client VNet" },
          { label: "Zone group", detail: "Lets Azure manage the A record" },
          { label: "Close the public door", detail: "Public network access: Disabled" },
        ],
      },
    ],
    examples: [
      {
        title: "Private endpoint for a storage account",
        explanation: "You want blob storage reachable only from vnet-app. Step 1: create the private endpoint in snet-pe for the blob group ID. Step 2: create the privatelink.blob.core.windows.net zone. Step 3: link it to vnet-app. Step 4: add a DNS zone group so the A record is managed for you. Step 5: disable public access. Evidence: nslookup from a VM in vnet-app returns 10.10.x.x, and a request from your laptop gets an authorisation or network error. Cleanup: delete the resource group.",
        code: {
          lang: "bash",
          code: "ST_ID=$(az storage account show -g rg-pe -n stcontoso --query id -o tsv)\naz network private-endpoint create -g rg-pe -n pe-stcontoso-blob \\\n  --vnet-name vnet-app --subnet snet-pe --private-connection-resource-id $ST_ID \\\n  --group-id blob --connection-name conn-blob\naz network private-dns zone create -g rg-pe -n privatelink.blob.core.windows.net\naz network private-dns link vnet create -g rg-pe -n link-app \\\n  -z privatelink.blob.core.windows.net -v vnet-app -e false\naz network private-endpoint dns-zone-group create -g rg-pe -n default \\\n  --endpoint-name pe-stcontoso-blob --private-dns-zone privatelink.blob.core.windows.net \\\n  --zone-name blob\naz storage account update -g rg-pe -n stcontoso --public-network-access Disabled",
        },
      },
      {
        title: "Lab: the app still resolves the public IP",
        explanation: "A web app with VNet integration in vnet-spoke2 gets 403 errors from storage after public access was disabled. Step 1: open the app's console and run nslookup; it returns a public address. Step 2: list the zone's virtual network links; only vnet-app is linked, not vnet-spoke2. Step 3: add a link for vnet-spoke2. Step 4: run nslookup again after a minute; it now returns 10.10.3.4 through the privatelink CNAME. Step 5: restart the app if it cached the old answer, then confirm requests succeed. Rollback: remove the new link.",
        code: {
          lang: "bash",
          code: "# In the App Service console (Kudu)\nnslookup stcontoso.blob.core.windows.net\naz network private-dns link vnet list -g rg-pe -z privatelink.blob.core.windows.net -o table\naz network private-dns link vnet create -g rg-pe -n link-spoke2 \\\n  -z privatelink.blob.core.windows.net -v /subscriptions/SUB_ID/resourceGroups/rg-spoke2/providers/Microsoft.Network/virtualNetworks/vnet-spoke2 -e false",
        },
      },
    ],
    cheatSheet: [
      "First test: nslookup the normal service name from where the app runs",
      "Public name CNAMEs to NAME.privatelink.SERVICE; the private zone answers with the private IP",
      "Link the privatelink zone to every VNet whose clients use the endpoint",
      "Use a DNS zone group so Azure manages the A record",
      "Custom DNS servers must forward to 168.63.129.16 or an Azure DNS Private Resolver",
      "App Service needs VNet integration (delegated subnet) to reach private endpoints",
      "After testing, set public network access to Disabled on the service",
    ],
    quiz: [
      {
        q: "From a VM in the VNet, nslookup for the storage account returns a public IP. What is the most likely cause?",
        options: ["The storage account is in another region", "The private DNS zone is not linked to the VM's VNet", "The NSG blocks port 443", "The private endpoint is in the wrong subnet"],
        answer: 1,
        why: "Without a link, the VNet's DNS cannot see the privatelink zone and falls back to the public answer.",
      },
      {
        q: "Which private DNS zone serves blob private endpoints?",
        options: ["blob.core.windows.net", "privatelink.storage.azure.net", "private.blob.core.windows.net", "privatelink.blob.core.windows.net"],
        answer: 3,
        why: "Blob private endpoints use the privatelink.blob.core.windows.net zone.",
      },
      {
        q: "On-premises users need to resolve a private endpoint name. What should the office DNS forward to?",
        options: ["The inbound endpoint of an Azure DNS Private Resolver", "168.63.129.16 directly over the internet", "The storage account's public IP", "A hosts file on each laptop"],
        answer: 0,
        why: "168.63.129.16 only answers inside Azure; the resolver's inbound endpoint gives on-premises a reachable private IP.",
      },
      {
        q: "DNS returns the private IP but connections time out. Where should you look next?",
        options: ["The CNAME record", "The DNS zone name", "NSGs, routes and firewalls on the path to the private IP", "The storage account's access tier"],
        answer: 2,
        why: "Name resolution is correct, so the problem is now on the network path or connection approval.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Pick any public Azure Storage account name you own and run nslookup on its blob endpoint from your laptop. Note whether a privatelink CNAME appears.",
        hint: "Accounts with a private endpoint show a CNAME to a privatelink name even from outside.",
        solution: "nslookup stcontoso.blob.core.windows.net\n# Without a private endpoint: no privatelink name, public IP\n# With a private endpoint: CNAME stcontoso.privatelink.blob.core.windows.net,\n#   still a public IP from outside your VNet",
      },
      {
        level: "medium",
        task: "Create a storage account, a private endpoint for blob, the privatelink zone, a VNet link and a zone group. Prove from a VM that the name resolves to a private IP. Cost: small hourly charges for the endpoint and VM; delete the group afterwards.",
        hint: "Follow the build order: endpoint, zone, link, zone group, then test.",
        solution: "az storage account create -g rg-pe -n stcontosolab -l westeurope --sku Standard_LRS\n# Create the endpoint, zone, link and zone group as in the worked example\naz network private-endpoint show -g rg-pe -n pe-stcontoso-blob \\\n  --query \"customDnsConfigs[].ipAddresses\" -o tsv\n# On a VM in the VNet\nnslookup stcontosolab.blob.core.windows.net   # expect 10.x.x.x\naz group delete -n rg-pe --yes --no-wait",
      },
      {
        level: "hard",
        task: "Break and fix: remove the VNet link from the zone, record the symptoms at the DNS and app level, then restore it. Write a three-line runbook entry from what you saw.",
        hint: "Compare nslookup output and the error from a blob list call before and after.",
        solution: "az network private-dns link vnet delete -g rg-pe -z privatelink.blob.core.windows.net -n link-app --yes\nnslookup stcontosolab.blob.core.windows.net    # now a public IP\naz storage blob list --account-name stcontosolab -c data --auth-mode login  # fails: public access disabled\naz network private-dns link vnet create -g rg-pe -n link-app \\\n  -z privatelink.blob.core.windows.net -v vnet-app -e false\nnslookup stcontosolab.blob.core.windows.net    # private IP again\n# Runbook: public IP for a private endpoint name = check zone links first,\n# then the VNet DNS servers, then the A record.",
      },
    ],
    faq: [
      {
        q: "Do I need a separate private DNS zone for every storage account?",
        a: "No. One privatelink.blob.core.windows.net zone holds A records for all blob private endpoints. Most organisations keep one zone per service type, centrally in the hub.",
      },
      {
        q: "Why not just use the private IP address in my connection string?",
        a: "TLS certificates are issued for the service name, so connecting by IP fails certificate checks, and the IP can change if the endpoint is recreated. Always use the normal name and fix DNS.",
      },
      {
        q: "Does a private endpoint make my service unreachable from the internet?",
        a: "Not by itself. The public endpoint stays open until you set public network access to Disabled or restrict the service firewall.",
      },
      {
        q: "Can I test private endpoints without paying for a VM?",
        a: "Azure Cloud Shell can be deployed into a VNet, or you can use an App Service console with VNet integration. For a free design-only run, draw the DNS chain and write the expected nslookup output for each hop.",
      },
    ],
  },

  "azure-networking/azure-app-ingress": {
    plain: [
      "Ingress means the way traffic from users gets into your app. In Azure you rarely point users straight at one server. Instead you put a service in front that spreads requests across healthy servers, handles encryption and blocks bad traffic. Azure has three main choices: Front Door, Application Gateway and Load Balancer.",
      "The first question is how much the front service needs to understand. Load Balancer works at layer 4: it sees IP addresses and ports, and simply passes connections on. Application Gateway and Front Door work at layer 7: they read the web request itself, so they can route by website name or URL path and run a web application firewall.",
      "The second question is where your users are. Front Door runs at Microsoft's edge locations around the world, so users connect to a nearby point and Front Door carries the request to your app. Application Gateway and the standard Load Balancer live in one region, inside or next to your VNet.",
      "Two more choices matter. Health probes are small checks the front service sends to each back end; only back ends that pass get traffic. TLS termination is where HTTPS is decrypted; you decide whether traffic is encrypted again on the way to your app.",
    ],
    deepDive: [
      {
        heading: "Layer 4 and layer 7 in practice",
        body: "Azure Load Balancer forwards TCP or UDP flows using a hash of the source and destination addresses and ports. It does not decrypt or read anything, which makes it fast and protocol-agnostic: databases, game servers, SMTP and custom TCP services all work. The Standard SKU is the one to use; the Basic SKU has been retired. A public load balancer has a public frontend IP; an internal one has a private frontend IP in your VNet.\n\nLayer 7 balancers terminate the HTTP connection and open a new one to the back end. That lets them route /api to one pool and /images to another, rewrite headers, keep session affinity with a cookie, and apply WAF rules. The cost is more processing per request and HTTP-only scope.",
        bullets: ["Load Balancer: any TCP or UDP port, no TLS, no paths", "Application Gateway: HTTP, HTTPS, WebSocket and HTTP/2, path and host rules", "Front Door: HTTP and HTTPS only, plus caching at the edge", "Traffic Manager: DNS-based global routing for any protocol"],
      },
      {
        heading: "Global or regional entry",
        body: "A regional entry sits in one Azure region. If that region fails, so does the entry. For a single-region app that is fine, and Application Gateway or Load Balancer is simpler and often cheaper.\n\nA global entry has one name for the world. Front Door uses anycast, so users reach the nearest edge, where TLS is set up close to them; then traffic crosses Microsoft's backbone to the best origin. It fails over between regions based on health probes and latency. Traffic Manager is another global option, but it works only through DNS answers, so failover waits for DNS caches to expire, and it does not proxy traffic. Front Door and Application Gateway are often combined: Front Door at the edge for global routing and caching, Application Gateway in each region for private back ends.",
        visual: {
          type: "tree",
          title: "Picking an ingress",
          root: "What does the workload need?",
          children: [
            { label: "Non-HTTP traffic", children: ["One region: Load Balancer", "Many regions: Load Balancer global tier or Traffic Manager"] },
            { label: "HTTP, one region", children: ["Application Gateway, WAF_v2 if public"] },
            { label: "HTTP, many regions or global users", children: ["Front Door", "Optionally Application Gateway behind it per region"] },
            { label: "Containers on AKS", children: ["Consider Application Gateway for Containers"] },
          ],
        },
      },
      {
        heading: "Where TLS ends",
        body: "Every layer 7 service must decrypt HTTPS to read the request, so it needs your certificate or a managed one. Front Door can issue and renew managed certificates for your custom domain; Application Gateway can pull certificates from Key Vault through a managed identity.\n\nAfter termination you choose: send plain HTTP to the back end (TLS offload) or open a new HTTPS session (end-to-end TLS). Offload saves CPU on the back end but leaves traffic unencrypted inside the network. End-to-end TLS is the safer default and is required by many security standards. With Front Door to App Service, HTTPS to the origin is simple because App Service already has a valid certificate for its azurewebsites.net name. Load Balancer never terminates TLS; the back end must handle it.",
        bullets: ["Front Door: managed certificates for custom domains", "Application Gateway: certificates from Key Vault", "Prefer end-to-end TLS unless you have a strong reason not to", "Back end certificate name must match the host the balancer sends"],
      },
      {
        heading: "Health probes that tell the truth",
        body: "A probe decides whether a back end gets traffic. Load Balancer probes check TCP, HTTP or HTTPS; Application Gateway sends HTTP or HTTPS requests to a path and expects a status code in a set range (200 to 399 by default); Front Door sends HEAD or GET requests from many edge locations at a set interval.\n\nDesign a dedicated endpoint such as /healthz that returns 200 quickly when the app can serve, without needing a login. Be careful with deep checks: if /healthz fails whenever the database is slow, every back end drops out at once and you cause a full outage. A good probe checks the app process and its own essentials, not every dependency. Also remember probes create traffic; Front Door's many edges can send a lot of HEAD requests to a small app.",
      },
      {
        heading: "Where the WAF sits and how to protect the origin",
        body: "Put the WAF at the first layer 7 hop users reach. For a global app that is Front Door: the Premium tier adds Microsoft's managed rule sets and bot protection, while Standard supports custom rules only. For a regional app, use the Application Gateway WAF_v2 SKU. Start new policies in detection mode, read the logs for false positives, then switch to prevention.\n\nA WAF only helps if attackers cannot go around it. Lock the origin so it accepts only traffic from your entry. For Front Door, allow the AzureFrontDoor.Backend service tag and check that the X-Azure-FDID header equals your profile's ID; the service tag alone admits every Front Door customer. Front Door Premium can also reach origins over Private Link, so the origin needs no public access at all.",
        bullets: ["Global: WAF on Front Door; regional: Application Gateway WAF_v2", "Detection mode first, then prevention", "Origin lock: service tag plus X-Azure-FDID header", "Premium: Private Link origins and managed rule sets"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "One request through Front Door and Application Gateway",
        actors: ["Browser", "Front Door edge", "Application Gateway", "App"],
        messages: [
          { from: 0, to: 1, label: "HTTPS to www.contoso.com" },
          { from: 1, to: 2, label: "After TLS, WAF and a cache miss: new HTTPS session" },
          { from: 2, to: 3, label: "Route /api to the API pool over HTTPS" },
          { from: 3, to: 2, label: "200 OK" },
          { from: 2, to: 1, label: "Response" },
          { from: 1, to: 0, label: "Response, cached if allowed" },
        ],
      },
    ],
    examples: [
      {
        title: "Choosing ingress for three workloads",
        explanation: "Workload 1 is an internal SQL Server cluster in one region; clients use TCP 1433. It needs no HTTP features, so choose an internal Standard Load Balancer. Workload 2 is a public HR portal used only in one country, hosted on VMs in one region, with a security rule that requires a WAF. Choose Application Gateway with the WAF_v2 SKU in that region. Workload 3 is a public shop with customers on three continents, running in two regions, with static images. Choose Front Door Premium for edge TLS, caching, managed WAF rules and regional failover.",
      },
      {
        title: "Locking an App Service origin to your Front Door",
        explanation: "After putting Front Door in front of app-contoso, you find the azurewebsites.net address still answers directly, bypassing the WAF. Step 1: read the Front Door profile ID. Step 2: add an access restriction that allows only the AzureFrontDoor.Backend service tag with a matching X-Azure-FDID header. Evidence: a direct request to the azurewebsites.net URL returns 403, while requests through Front Door still return 200. Rollback: remove the rule by name.",
        code: {
          lang: "bash",
          code: "FDID=$(az afd profile show -g rg-edge --profile-name fd-contoso \\\n  --query frontDoorId -o tsv)\naz webapp config access-restriction add -g rg-app -n app-contoso \\\n  --rule-name from-front-door --priority 100 --action Allow \\\n  --service-tag AzureFrontDoor.Backend --http-header x-azure-fdid=$FDID\ncurl -s -o /dev/null -w \"%{http_code}\\n\" https://app-contoso.azurewebsites.net   # 403\ncurl -s -o /dev/null -w \"%{http_code}\\n\" https://www.contoso.com               # 200",
        },
      },
    ],
    cheatSheet: [
      "Load Balancer: layer 4, any TCP or UDP, regional (global tier for cross-region)",
      "Application Gateway: layer 7, regional, in its own subnet, WAF_v2 SKU for a WAF",
      "Front Door: layer 7, global edge, caching, Standard or Premium tier",
      "Traffic Manager: DNS-only global routing; failover waits for DNS TTLs",
      "Probe a fast /healthz that needs no login and checks only essentials",
      "Lock origins: AzureFrontDoor.Backend tag plus X-Azure-FDID header check",
      "Start WAF policies in detection mode, then switch to prevention",
    ],
    quiz: [
      {
        q: "Which service can route /api and /images on the same host to different back-end pools inside one region?",
        options: ["Azure Load Balancer", "Traffic Manager", "Application Gateway", "NAT Gateway"],
        answer: 2,
        why: "Application Gateway is a regional layer 7 balancer with path-based routing.",
      },
      {
        q: "Why is the AzureFrontDoor.Backend service tag alone not enough to lock down an origin?",
        options: ["It also includes traffic from other customers' Front Door profiles", "It blocks health probes", "It only covers IPv6", "It does not work with App Service"],
        answer: 0,
        why: "The tag covers all Front Door back-end IPs, so you also check the X-Azure-FDID header for your profile.",
      },
      {
        q: "Every back end goes unhealthy at once whenever the database is slow. What is the likely design mistake?",
        options: ["The probe interval is too long", "TLS is terminated at the edge", "The WAF is in detection mode", "The health endpoint checks the database, so a shared dependency fails all probes"],
        answer: 3,
        why: "A deep probe that depends on a shared service removes all back ends together and turns a slowdown into an outage.",
      },
      {
        q: "A team needs WAF managed rule sets on Front Door. Which tier do they need?",
        options: ["Standard", "Premium", "Basic", "Any tier, managed rules are free"],
        answer: 1,
        why: "Managed rule sets and bot protection are Premium features; Standard supports custom rules.",
      },
      {
        q: "What does Azure Load Balancer do with HTTPS traffic?",
        options: ["Terminates TLS and inspects headers", "Rewrites URLs", "Passes the encrypted connection to the back end unchanged", "Blocks it unless a certificate is uploaded"],
        answer: 2,
        why: "As a layer 4 service it forwards the TCP flow; the back end handles TLS.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each case, name the ingress and one reason: a UDP voice service in one region; an internal HTTP API in one region with path routing; a public website with users worldwide.",
        hint: "Ask: layer 4 or 7? One region or global?",
        solution: "UDP voice, one region: Load Balancer, because it handles UDP at layer 4.\nInternal HTTP API with paths: internal Application Gateway, layer 7 path rules in the VNet.\nGlobal public website: Front Door, global edge with caching, WAF and failover.",
      },
      {
        level: "medium",
        task: "Add a /healthz endpoint to a small web app and describe the probe settings you would give Application Gateway: path, interval, unhealthy threshold and accepted status codes.",
        hint: "Return 200 fast without touching shared dependencies.",
        solution: "# FastAPI example\n@app.get(\"/healthz\")\ndef healthz():\n    return {\"status\": \"ok\"}\n# Probe: protocol HTTPS, host pick from backend settings, path /healthz\n# Interval 30 s, timeout 30 s, unhealthy threshold 3\n# Match status codes 200-399",
      },
      {
        level: "hard",
        task: "Create a Front Door Standard profile with an App Service origin, then lock the origin to it and prove the lock. Cost: Front Door has a monthly base fee; delete the profile right after the test, or do a design-only run by writing the commands and expected results.",
        hint: "Profile, endpoint, origin group with a probe, origin, route; then the access restriction from the worked example.",
        solution: "az afd profile create -g rg-edge --profile-name fd-lab --sku Standard_AzureFrontDoor\naz afd endpoint create -g rg-edge --profile-name fd-lab --endpoint-name ep-lab --enabled-state Enabled\naz afd origin-group create -g rg-edge --profile-name fd-lab --origin-group-name og-app \\\n  --probe-request-type GET --probe-protocol Https --probe-path /healthz --probe-interval-in-seconds 60 \\\n  --sample-size 4 --successful-samples-required 3 --additional-latency-in-milliseconds 50\naz afd origin create -g rg-edge --profile-name fd-lab --origin-group-name og-app --origin-name app \\\n  --host-name app-contoso.azurewebsites.net --origin-host-header app-contoso.azurewebsites.net \\\n  --priority 1 --weight 1000 --enabled-state Enabled --https-port 443 --http-port 80\naz afd route create -g rg-edge --profile-name fd-lab --endpoint-name ep-lab --route-name default \\\n  --origin-group og-app --supported-protocols Https --link-to-default-domain Enabled --forwarding-protocol HttpsOnly\n# Add the access restriction, then: direct URL 403, Front Door URL 200\naz afd profile delete -g rg-edge --profile-name fd-lab",
      },
    ],
    faq: [
      {
        q: "Can I use Front Door and Application Gateway together?",
        a: "Yes. A common pattern is Front Door at the edge for global routing and caching, with an Application Gateway in each region for private back ends. Decide which one runs the WAF so rules are not duplicated without reason.",
      },
      {
        q: "Is Azure Front Door a CDN?",
        a: "It includes CDN features such as edge caching and compression, and also acts as a global layer 7 load balancer with a WAF. Microsoft's newer CDN offerings are built on Front Door Standard and Premium.",
      },
      {
        q: "Why does Application Gateway need its own subnet?",
        a: "It runs as instances inside your VNet and scales out, so it needs a dedicated subnet with room for those instances. Nothing else can be placed in that subnet.",
      },
      {
        q: "What is the cheapest way to learn these without a big bill?",
        a: "Load Balancer Standard and a tiny VM pair cost little for an hour. Front Door and Application Gateway have base fees, so build, test and delete in one sitting, or do the design-only exercise with diagrams and expected results.",
      },
    ],
  },

  "azure-networking/azure-hybrid-networking": {
    plain: [
      "Most companies do not move everything to the cloud at once. Their offices and data centres need to reach Azure, and Azure workloads need to reach systems still on-premises. Hybrid networking is how you join those two worlds with private IP addresses.",
      "There are two main ways. VPN Gateway builds an encrypted tunnel across the normal internet; it is quick to set up and costs less. ExpressRoute is a private line from a connectivity provider straight into Microsoft's network; it takes weeks to order but gives steadier speed and latency.",
      "As more workloads arrive, teams usually adopt hub and spoke. The hub is one central VNet that holds shared things: the gateway to on-premises, Azure Firewall and DNS. Each workload gets its own spoke VNet, peered to the hub. Spokes send their traffic through the hub, so security rules live in one place.",
      "Hybrid networks fail in confusing ways, so you need evidence instead of guesses. Azure Network Watcher has tools that show which route a packet takes, which security rule allowed or blocked it, and whether a connection really succeeds.",
    ],
    deepDive: [
      {
        heading: "VPN Gateway in detail",
        body: "A VPN gateway is a pair of managed instances in a subnet that must be named GatewaySubnet; /27 or larger is recommended. Site-to-site (S2S) connects an on-premises VPN device using IPsec and IKE; a local network gateway object describes that device's public IP and address ranges. Point-to-site (P2S) lets single laptops connect, and can authenticate users with Microsoft Entra ID.\n\nThe SKU sets throughput and tunnel count, so check the current table before choosing. Use zone-redundant SKUs in regions with availability zones, and consider active-active mode so both instances carry tunnels. BGP lets the gateway learn on-premises routes dynamically instead of listing them by hand. A gateway takes 30 to 45 minutes to create and bills by the hour whether used or not.",
        bullets: ["Subnet must be named GatewaySubnet; nothing else goes in it", "Local network gateway = your on-premises device and ranges", "Active-active and zone-redundant for resilience", "Enable BGP for dynamic routes"],
      },
      {
        heading: "ExpressRoute in detail",
        body: "ExpressRoute is a circuit you order through a connectivity provider, or directly from Microsoft with ExpressRoute Direct. Your traffic travels over the provider's private network, not the internet. Private peering carries traffic to your VNets; Microsoft peering reaches Microsoft public services such as Microsoft 365, where approved.\n\nA circuit links to an ExpressRoute virtual network gateway in your hub's GatewaySubnet. Each circuit has two connections for redundancy, but both may share a location, so critical sites add a second circuit in another peering location. Traffic is not encrypted by default: use MACsec on ExpressRoute Direct or run IPsec VPN over the circuit when encryption in transit is required. Many teams keep a site-to-site VPN as a cheaper backup path.",
        bullets: ["Ordered through a provider; plan weeks, not hours", "Private peering for VNets; Microsoft peering for public Microsoft services", "Not encrypted by default", "Site-to-site VPN as backup is common"],
      },
      {
        heading: "Designing hub and spoke",
        body: "The hub holds shared, centrally run services: the gateway, Azure Firewall, Azure Bastion and the DNS Private Resolver. Each spoke holds one workload or environment and is owned by its team. Peering connects each spoke to the hub. On the hub side of each peering, turn on allow gateway transit; on the spoke side, turn on use remote gateways. The spoke then learns on-premises routes through the hub's gateway.\n\nSpokes do not talk to each other directly, because peering is not transitive. To allow spoke-to-spoke traffic, send it through the hub firewall with user-defined routes, which also lets you log and filter it. Azure Virtual WAN is a managed alternative where Microsoft runs the hub routing for you; it suits many branches and regions, but gives less hands-on control.",
        visual: {
          type: "flow",
          title: "Spoke 1 to spoke 2 through the hub",
          steps: [
            { label: "VM in spoke 1", detail: "Sends to 10.2.1.4" },
            { label: "Spoke 1 route table", detail: "10.2.0.0/16 next hop 10.0.1.4" },
            { label: "Azure Firewall", detail: "Network rule allows TCP 443" },
            { label: "Hub to spoke 2 peering", detail: "System route to the peered VNet" },
            { label: "VM in spoke 2", detail: "Replies along the same path" },
          ],
        },
      },
      {
        heading: "Placing and routing through Azure Firewall",
        body: "Azure Firewall sits in the hub in a subnet named AzureFirewallSubnet, at least /26. It comes in Basic, Standard and Premium SKUs; Premium adds TLS inspection and signature-based intrusion detection. Rules live in a firewall policy: DNAT rules publish inbound ports, network rules filter by IP, port and protocol, and application rules filter outbound HTTP and HTTPS by domain name.\n\nTraffic only reaches the firewall if routes send it there. In each spoke subnet, add a route for 0.0.0.0/0 and for the other spokes' ranges with next hop VirtualAppliance and the firewall's private IP. For traffic from on-premises to spokes, add a route table on GatewaySubnet pointing spoke ranges at the firewall. Routes must be symmetric: if traffic goes out through the firewall but returns a different way, the stateful firewall drops it.",
        bullets: ["AzureFirewallSubnet, at least /26", "DNAT, network and application rules in a firewall policy", "Spoke UDR: 0.0.0.0/0 to the firewall private IP", "GatewaySubnet UDR: spoke ranges to the firewall", "Keep paths symmetric"],
      },
      {
        heading: "Gathering Network Watcher evidence",
        body: "Network Watcher is enabled per region automatically. Its tools answer specific questions. Next hop tells you, for a VM and a destination IP, the next hop type and address and which route table chose it. IP flow verify tells you whether an NSG allows a five-tuple flow and names the rule. Connection troubleshoot tries a real TCP connection and shows each hop and where it failed. Packet capture records traffic on a VM for deeper study.\n\nFor ongoing evidence, enable virtual network flow logs, the successor to NSG flow logs (new NSG flow logs can no longer be created, and they retire on 30 September 2027), and send them to a storage account and Traffic Analytics in Log Analytics. Keep the outputs: a ticket that says next hop VirtualAppliance 10.0.1.4 and IP flow verify Allow by rule allow-443 is far stronger than it should work.",
        bullets: ["Next hop: where does this packet go?", "IP flow verify: which NSG rule decides?", "Connection troubleshoot: does a real connection succeed?", "VNet flow logs: what flowed over time?", "Packet capture: what is on the wire?"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Office user reaching an app in a spoke",
        actors: ["Office PC 192.168.1.20", "VPN Gateway", "Azure Firewall", "Spoke VM 10.1.2.4"],
        messages: [
          { from: 0, to: 1, label: "Packet through the IPsec tunnel" },
          { from: 1, to: 2, label: "GatewaySubnet UDR sends 10.1.0.0/16 to the firewall" },
          { from: 2, to: 3, label: "Network rule allows TCP 443, forward over peering" },
          { from: 3, to: 2, label: "Reply: spoke UDR sends 192.168.0.0/16 to the firewall" },
          { from: 2, to: 1, label: "Return traffic on the same stateful flow" },
          { from: 1, to: 0, label: "Reply through the tunnel" },
        ],
      },
    ],
    examples: [
      {
        title: "Proving that spoke traffic uses the firewall",
        explanation: "Security asks for evidence that vm-spoke1 reaches the internet only through Azure Firewall. Step 1: run next hop from the VM's IP to a public address; expect VirtualAppliance with the firewall's private IP 10.0.1.4. Step 2: show the VM's effective routes and find 0.0.0.0/0 with source User. Step 3: check the firewall logs in Log Analytics for the VM's source IP. Save all three outputs in the ticket. If next hop shows Internet, the route table is not attached to the VM's subnet.",
        code: {
          lang: "bash",
          code: "az network watcher show-next-hop -g rg-spoke1 --vm vm-spoke1 \\\n  --source-ip 10.1.2.4 --dest-ip 203.0.113.10\n# Expect: nextHopType VirtualAppliance, nextHopIpAddress 10.0.1.4\naz network nic show-effective-route-table -g rg-spoke1 -n vm-spoke1VMNic -o table\naz network watcher test-connectivity -g rg-spoke1 --source-resource vm-spoke1 \\\n  --dest-address www.example.com --dest-port 443",
        },
      },
      {
        title: "Choosing VPN or ExpressRoute for Fabrikam",
        explanation: "Fabrikam has one head office and moves an ERP system to Azure. Users need steady response times, nightly batch jobs move 2 TB, and the network team wants a private path. Step 1: list needs: predictable latency, high nightly volume, private connectivity. Step 2: ExpressRoute fits these better than an internet VPN. Step 3: the circuit takes weeks to order, so start with a site-to-site VPN to unblock migration testing. Step 4: once ExpressRoute is live, keep the VPN as a failover path. Step 5: add IPsec over ExpressRoute if policy demands encryption in transit.",
      },
    ],
    cheatSheet: [
      "GatewaySubnet for VPN and ExpressRoute gateways, /27 or larger recommended",
      "AzureFirewallSubnet for Azure Firewall, at least /26",
      "Hub peering: allow gateway transit; spoke peering: use remote gateways",
      "Spoke UDR: 0.0.0.0/0 next hop VirtualAppliance at the firewall private IP",
      "ExpressRoute is private but not encrypted by default; add MACsec or IPsec",
      "az network watcher show-next-hop proves which route a packet takes",
      "az network watcher test-ip-flow names the NSG rule that allows or denies a flow",
      "Use VNet flow logs (successor to NSG flow logs) for traffic history",
    ],
    quiz: [
      {
        q: "Which connection type crosses the public internet but is encrypted?",
        options: ["ExpressRoute private peering", "Site-to-site VPN", "VNet peering", "ExpressRoute Global Reach"],
        answer: 1,
        why: "A site-to-site VPN uses IPsec tunnels over the internet.",
      },
      {
        q: "A spoke VM cannot reach on-premises, though the hub VPN works. Which peering setting is most likely missing?",
        options: ["Use remote gateways on the spoke side", "Allow forwarded traffic on the on-premises side", "A NAT Gateway in the spoke", "A private DNS zone link"],
        answer: 0,
        why: "Spokes use the hub's gateway only when the hub allows gateway transit and the spoke uses remote gateways.",
      },
      {
        q: "Traffic from on-premises reaches a spoke through the firewall, but replies bypass it. What happens?",
        options: ["Nothing, it works fine", "The VPN gateway encrypts the reply twice", "The stateful firewall may drop or break the flow because the path is asymmetric", "Azure automatically fixes the route"],
        answer: 2,
        why: "Stateful firewalls need to see both directions; asymmetric routing breaks connections.",
      },
      {
        q: "Which Network Watcher tool tells you which NSG rule allowed or denied a specific flow?",
        options: ["Next hop", "Packet capture", "Connection monitor", "IP flow verify"],
        answer: 3,
        why: "IP flow verify checks a five-tuple against effective NSG rules and returns the matching rule.",
      },
      {
        q: "What must you add so spoke 1 can reach spoke 2 in a hub-and-spoke design?",
        options: ["Nothing, peering through the hub is transitive", "User-defined routes to the hub firewall plus a firewall rule allowing the traffic", "A second VPN gateway in each spoke", "A public IP on each VM"],
        answer: 1,
        why: "Peering is not transitive, so traffic must be routed through a hub router such as Azure Firewall.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Design-only: draw an address plan for a hub, two spokes and an office on 192.168.0.0/16, including GatewaySubnet, AzureFirewallSubnet and AzureBastionSubnet.",
        hint: "Give each VNet its own /16 inside 10.0.0.0/8 and size the special subnets to their minimums or more.",
        solution: "Hub 10.0.0.0/16\n  GatewaySubnet 10.0.0.0/27\n  AzureFirewallSubnet 10.0.1.0/26\n  AzureBastionSubnet 10.0.2.0/26\nSpoke1 10.1.0.0/16: snet-web 10.1.1.0/24, snet-app 10.1.2.0/24\nSpoke2 10.2.0.0/16: snet-app 10.2.2.0/24\nOffice 192.168.0.0/16 (no overlap with Azure)",
      },
      {
        level: "medium",
        task: "Write the CLI to peer spoke1 with the hub so it can use the hub gateway, and a route table that sends spoke1 internet traffic to the firewall at 10.0.1.4.",
        hint: "Two peerings with different flags, then a route table attached to the spoke subnet.",
        solution: "az network vnet peering create -g rg-hub -n hub-to-spoke1 --vnet-name vnet-hub \\\n  --remote-vnet $SPOKE1_ID --allow-vnet-access --allow-forwarded-traffic --allow-gateway-transit\naz network vnet peering create -g rg-spoke1 -n spoke1-to-hub --vnet-name vnet-spoke1 \\\n  --remote-vnet $HUB_ID --allow-vnet-access --allow-forwarded-traffic --use-remote-gateways\naz network route-table create -g rg-spoke1 -n rt-spoke1\naz network route-table route create -g rg-spoke1 --route-table-name rt-spoke1 -n to-fw \\\n  --address-prefix 0.0.0.0/0 --next-hop-type VirtualAppliance --next-hop-ip-address 10.0.1.4\naz network vnet subnet update -g rg-spoke1 --vnet-name vnet-spoke1 -n snet-app --route-table rt-spoke1",
      },
      {
        level: "hard",
        task: "Build a small hub with Azure Firewall Basic and one spoke VM, route the spoke through the firewall, and collect next hop and connectivity evidence. Cost: the firewall and VM bill hourly; finish in one sitting and delete everything. Without a budget, write the expected outputs instead.",
        hint: "Firewall Basic also needs AzureFirewallManagementSubnet. Without an application rule allowing a domain, outbound tests should fail.",
        solution: "# 1. Hub VNet with AzureFirewallSubnet and AzureFirewallManagementSubnet; spoke VNet; peer both ways\n# 2. Create a firewall policy (Basic) and the firewall; note its private IP, e.g. 10.0.1.4\n# 3. Spoke route table: 0.0.0.0/0 -> VirtualAppliance 10.0.1.4\naz network watcher show-next-hop -g rg-spoke1 --vm vm-spoke1 --source-ip 10.1.2.4 --dest-ip 203.0.113.10\n# Expect VirtualAppliance 10.0.1.4\naz network watcher test-connectivity -g rg-spoke1 --source-resource vm-spoke1 --dest-address www.example.com --dest-port 443\n# Expect Unreachable until an application rule allows www.example.com, then Reachable\n# Cleanup\naz group delete -n rg-hub --yes --no-wait\naz group delete -n rg-spoke1 --yes --no-wait",
      },
    ],
    faq: [
      {
        q: "Is ExpressRoute always better than VPN?",
        a: "No. ExpressRoute gives steadier performance and higher bandwidth but costs more and takes weeks to set up. Many small and medium sites run well on site-to-site VPN, and larger ones keep VPN as a backup.",
      },
      {
        q: "Should I use Azure Virtual WAN instead of building my own hub?",
        a: "Virtual WAN suits organisations with many branches or regions that want Microsoft to manage hub routing. A self-built hub gives more control and is easier to learn on. Both follow the same hub-and-spoke idea.",
      },
      {
        q: "How do I practise hybrid networking without an on-premises office?",
        a: "Use a second VNet as a fake on-premises site and connect two VPN gateways with a VNet-to-VNet connection, or do the design-only exercises. Gateways bill hourly, so delete them as soon as you finish.",
      },
      {
        q: "Why do I need a firewall if I already have NSGs?",
        a: "NSGs filter by IP and port at each subnet. Azure Firewall adds central logging, filtering by domain name, threat intelligence and, in Premium, TLS inspection, all managed in one place for every spoke.",
      },
    ],
  },
};

export default extra;
