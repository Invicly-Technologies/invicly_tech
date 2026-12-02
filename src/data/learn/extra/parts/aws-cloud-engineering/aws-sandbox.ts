import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-sandbox/aws-cloud-engineering-map": {
    plain: [
      "AWS is not one giant computer in one place. It is many groups of data centres spread around the world. Each group is a Region, such as eu-west-1 in Ireland or us-east-1 in Northern Virginia. When you create something, you nearly always pick a Region for it, and your data stays there unless you move it.",
      "Inside every Region there are several Availability Zones, usually called AZs. An AZ is one or more data centres with its own power, cooling and network links. AZs in a Region are kilometres apart but joined by fast private fibre. If one AZ has a fire or a power cut, the others keep running.",
      "Edge locations are much smaller sites in many more cities. They do not run your servers. Instead they cache web content for CloudFront and answer DNS questions for Route 53, so users far from your Region still get quick responses.",
      "Security is split between you and AWS. AWS looks after the buildings, the hardware and the software that runs the cloud. You look after what you build on top: who can sign in, what they can do, how your data is protected and how your servers are patched. This split is called the shared responsibility model.",
      "In the console, the Region menu sits in the top right corner. Most pages only show resources for the Region chosen there. If something you made seems to have vanished, switch Region before you panic.",
    ],
    deepDive: [
      {
        heading: "Choosing a Region for the sample service",
        body: "Four questions decide the Region. First, where are your users? Closer means lower latency. Second, are there rules about where data must live, for example customer records that must stay in the EU? Third, is every service you need available there? New features often arrive in large Regions such as us-east-1 first. Fourth, what does it cost? Prices differ by Region, sometimes by a noticeable amount.\n\nFor this course, pick one Region near you and use it for every lab. That keeps cleanup simple, because Tag Editor and most consoles work Region by Region. Some newer Regions are opt-in, which means an administrator must enable them before anyone can use them. A Region you never enabled is one an attacker cannot quietly use either.",
        bullets: ["Latency to users", "Data residency rules", "Service and feature availability", "Price for the services you use", "Stick to one Region for labs"],
      },
      {
        heading: "Global, regional and zonal services",
        body: "Every AWS resource has a scope. Global services are not tied to a Region: IAM roles, Organizations policies, Route 53 hosted zones and CloudFront distributions are examples. The console may show them as Global in the Region menu. Regional services keep their resources inside one Region and usually spread them across AZs for you: S3 buckets, SQS queues, Lambda functions and DynamoDB tables. Zonal resources live in exactly one AZ: EC2 instances, EBS volumes and VPC subnets.\n\nScope tells you who owns resilience. A regional service such as SQS already survives an AZ failure. A zonal resource does not, so if you run EC2 you must run instances in two or more AZs yourself. S3 bucket names are global (no two buckets anywhere can share one), but each bucket and its data still live in one Region.",
        visual: {
          type: "tree",
          title: "Where the sample service's parts live",
          root: "File-processing service",
          children: [
            { label: "Global", children: ["IAM roles and policies", "Route 53 hosted zone", "CloudFront distribution"] },
            { label: "Regional", children: ["S3 upload bucket", "SQS queue", "Lambda worker", "DynamoDB results table"] },
            { label: "Zonal", children: ["EC2 instance", "EBS volume", "VPC subnet"] },
          ],
        },
      },
      {
        heading: "How responsibility shifts with managed services",
        body: "The shared responsibility line moves depending on the service. With EC2 you rent a virtual machine, so you patch the guest operating system, install software and configure the firewall in the instance. With a container on Fargate, AWS runs the servers underneath, and you are responsible for the container image and its contents. With Lambda, AWS also manages the runtime, so you look after your code, its dependencies and its configuration.\n\nSome jobs never move to AWS. You always decide who has access through IAM, which data is stored and how it is classified, whether encryption keys are AWS managed or your own, and how network access is opened. Most real cloud incidents come from this customer side: a public bucket, an over-broad role or a leaked key.",
        visual: {
          type: "compare",
          title: "Your share by runtime type",
          columns: [
            { title: "EC2", points: ["Guest OS patches", "Runtime and libraries", "Your code", "IAM, data, network rules"] },
            { title: "ECS on Fargate", points: ["Container image and its packages", "Task definition settings", "Your code", "IAM, data, network rules"] },
            { title: "Lambda", points: ["Function code", "Dependencies you bundle", "Timeouts and memory settings", "IAM, data, network rules"] },
          ],
        },
      },
      {
        heading: "Finding your way in the console",
        body: "The top bar has the three controls you will use most. The search box finds services, features and documentation pages. The Region menu changes which regional resources you see. The account menu on the right shows the account ID and the identity you are signed in as, which matters once you have several accounts and roles.\n\nUseful habits: pin the services you use often to the favourites bar; check the Region and account before every create; and open AWS CloudShell from the top bar when you want a browser terminal that already has the AWS CLI and your current credentials. CloudShell is available in many but not all Regions, and its home directory keeps a small amount of persistent storage per Region.",
        bullets: ["Search: services and docs", "Region menu: regional scope", "Account menu: account ID and identity", "CloudShell: a CLI with no local setup"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "A user request reaching the sample service",
        steps: [
          { label: "User in another country", detail: "Opens the upload page" },
          { label: "Route 53 at the edge", detail: "Answers the DNS query nearby" },
          { label: "CloudFront edge location", detail: "Serves cached static files" },
          { label: "AWS backbone", detail: "Carries dynamic requests to the Region" },
          { label: "Region, two or more AZs", detail: "API and workers handle the upload" },
        ],
      },
    ],
    examples: [
      {
        title: "Checking where you are before creating anything",
        explanation: "You sit down to start a lab. Step 1: look at the top bar and confirm the account ID matches your sandbox. Step 2: confirm the Region is the one you chose for the course. Step 3: from CloudShell or your terminal, run the commands below. The first shows the Region your CLI defaults to, the second lists Regions enabled for the account, and the third shows AZ names with their stable zone IDs. If the CLI Region differs from the console Region, fix that now so console and CLI work show the same resources.",
        code: {
          lang: "bash",
          code: "aws configure get region\naws ec2 describe-regions --query \"Regions[].RegionName\" --output text\naws ec2 describe-availability-zones \\\n  --query \"AvailabilityZones[].[ZoneName,ZoneId,State]\" --output table",
        },
      },
      {
        title: "Sorting the sample service's duties under shared responsibility",
        explanation: "Take the sample service: uploads to S3, a queue, a Lambda worker and a DynamoDB table. Step 1: list what AWS handles: the physical servers, disks, network, and the software running S3, SQS, Lambda and DynamoDB. Step 2: list your duties: blocking public access on the bucket, choosing encryption, writing a least-privilege role for the worker, keeping function dependencies patched, and deciding how long files are kept. Step 3: notice that nothing in your list is about hardware. Every item is configuration, identity or data, which is exactly where you will spend your effort in this course.",
      },
    ],
    cheatSheet: [
      "Region = isolated geographic area; AZ = one or more data centres inside it",
      "Edge locations serve CloudFront and Route 53, not your servers",
      "Global: IAM, Organizations, Route 53, CloudFront",
      "Regional: S3 buckets, SQS, Lambda, DynamoDB. Zonal: EC2 instances, EBS volumes, subnets",
      "Use AZ IDs (euw1-az1), not AZ names, to match zones across accounts",
      "AWS secures the cloud; you secure identity, data, configuration and code in it",
      "Missing resource? Check the Region menu first",
    ],
    quiz: [
      {
        q: "Which of these resources is zonal?",
        options: ["An SQS queue", "An EBS volume", "An IAM role", "A Route 53 hosted zone"],
        answer: 1,
        why: "An EBS volume exists in a single Availability Zone and can only attach to instances in that AZ.",
      },
      {
        q: "What do edge locations mainly do?",
        options: ["Run your EC2 instances closer to users", "Store S3 bucket replicas automatically", "Cache CloudFront content and answer Route 53 DNS queries", "Provide extra Availability Zones for a Region"],
        answer: 2,
        why: "Edge locations are points of presence for CloudFront and Route 53; your compute still runs in a Region.",
      },
      {
        q: "Under the shared responsibility model, who patches the operating system on an EC2 instance?",
        options: ["You, the customer", "AWS, automatically each month", "AWS Support, on request", "Nobody, EC2 images never need patches"],
        answer: 0,
        why: "With EC2 you control the guest OS, so patching it is on your side of the model.",
      },
      {
        q: "Two accounts must place subnets in the same physical zone. What should they compare?",
        options: ["AZ names such as eu-west-1a", "Region names", "VPC CIDR ranges", "AZ IDs such as euw1-az1"],
        answer: 3,
        why: "AZ names can map to different physical zones per account; AZ IDs are consistent across accounts.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the Availability Zones in your chosen Region with their zone IDs, and note how many there are.",
        hint: "Use aws ec2 describe-availability-zones with a --query that picks ZoneName and ZoneId.",
        solution: "aws ec2 describe-availability-zones --region eu-west-1 \\\n  --query \"AvailabilityZones[].[ZoneName,ZoneId]\" --output table\n# Count the rows. Most Regions have three or more AZs.",
      },
      {
        level: "medium",
        task: "Classify each part of the sample service (S3 bucket, SQS queue, Lambda function, DynamoDB table, IAM role, CloudFront distribution, EC2 bastion) as global, regional or zonal, and say which ones you must make multi-AZ yourself.",
        hint: "Ask: does this resource belong to an AZ, a Region or neither?",
        solution: "Global: IAM role, CloudFront distribution.\nRegional: S3 bucket, SQS queue, Lambda function, DynamoDB table.\nZonal: EC2 bastion.\nOnly the EC2 instance needs you to add a second AZ (for example an Auto Scaling group\nacross two subnets in different AZs). The regional services spread across AZs for you.",
      },
      {
        level: "hard",
        task: "Write a one-page Region choice note for the sample service: users mostly in the UK and Germany, files contain personal data that must stay in the EU, and you need Lambda, SQS, DynamoDB and S3.",
        hint: "Compare two EU Regions on latency, services and price; mention edge locations for users outside the Region.",
        solution: "Candidates: eu-west-2 (London) and eu-central-1 (Frankfurt).\nResidency: both are in Europe; keep buckets, tables and backups in the chosen Region.\nServices: S3, SQS, Lambda and DynamoDB are available in both; confirm on the\nRegional services list before deciding.\nLatency: either is close to both user groups; CloudFront edges help further.\nPrice: compare Lambda, DynamoDB and data transfer pricing for both.\nDecision: pick one, record it, and use only that Region for the labs.",
      },
    ],
    faq: [
      {
        q: "How many Availability Zones does a Region have?",
        a: "AWS designs Regions with at least three AZs, and some have more. Check the current list with aws ec2 describe-availability-zones or the AWS Regions page, because new zones are added over time.",
      },
      {
        q: "Is us-east-1 special?",
        a: "It is the oldest and largest Region, and some global services, such as billing data and certificates used by CloudFront, are managed from there. It is not the right choice by default; pick the Region that fits your users and rules.",
      },
      {
        q: "Does choosing a Region guarantee my data never leaves it?",
        a: "AWS does not move your content out of the Region you chose unless you configure it, for example with cross-Region replication. Global services such as IAM store their own configuration data globally, so keep personal data out of names and tags.",
      },
    ],
  },

  "aws-sandbox/aws-sandbox-root-and-cost": {
    plain: [
      "When you open an AWS account, you get one login: the email address and password you signed up with. This is the root user, and it can do anything, including deleting every resource or closing the account. Treat it like the deed to a house: keep it safe and use it rarely.",
      "The first job is to protect root with multi-factor authentication, or MFA. That means signing in needs a second proof, such as a passkey, a hardware security key or a code from an authenticator app. AWS now prompts for root MFA by default, but you still have to register a device. Make sure root has no access keys.",
      "For everyday work, create a separate admin sign-in. The recommended path is IAM Identity Center. You create a user, give it an admin permission set, and sign in through a personal access portal. Each sign-in gives short-lived credentials, so nothing permanent sits on your laptop.",
      "Next, set a budget. AWS Budgets watches your spending and emails you when it crosses limits you choose, such as 50, 80 and 100 percent of 10 US dollars a month. A budget does not switch anything off. It just makes sure you notice early.",
      "Finally, tag what you create, for example project=filesvc and owner=yourname. Tags let you find leftovers after a lab and group costs by project. At the end of each lab, search for the tag in Tag Editor across all Regions. An empty result, plus a flat daily bill, means you really cleaned up.",
    ],
    deepDive: [
      {
        heading: "Securing the root user properly",
        body: "Use a long, unique password stored in a password manager, and register MFA. AWS supports passkeys and FIDO2 security keys, virtual authenticator apps and hardware TOTP tokens, and you can register more than one device on the root user so losing one is not a lockout. Check the IAM console's security credentials page for the root user: there should be no access keys listed. If there are, delete them.\n\nAlso check the account contact details and alternate contacts, so security and billing emails reach someone who reads them. The account email itself should be a mailbox you control long term, ideally a shared address such as aws-sandbox@example.com rather than one person's inbox. Once you use AWS Organizations, centralised root access management lets the management account remove root credentials from member accounts entirely.",
        bullets: ["Unique long password in a password manager", "MFA registered, ideally a passkey or security key", "No root access keys", "Contact and alternate contacts filled in"],
      },
      {
        heading: "Choosing an administrative sign-in path",
        body: "There are three common options. IAM Identity Center is the recommended one: it gives people a portal, permission sets, short-lived credentials and easy CLI sign-in. Enabling it in a standalone account creates an organization with that account as the management account, which is fine for a sandbox and ready for growth later. Identity Center itself has no extra charge.\n\nThe second option is an IAM user with a password and MFA. It works, but it is a long-term identity that you must manage per account. The third is federation from an existing identity provider, such as Microsoft Entra ID or Okta, into Identity Center, which suits companies that already manage staff there. Whichever you pick, sign in as root only for the short list of root-only tasks.",
        visual: {
          type: "compare",
          title: "Admin sign-in options for a sandbox",
          columns: [
            { title: "IAM Identity Center user", points: ["Short-lived credentials", "Access portal and CLI SSO", "Works across many accounts", "Recommended starting point"] },
            { title: "IAM user with MFA", points: ["Long-term password, maybe keys", "Managed per account", "Simple for one account", "Harder to audit and rotate"] },
            { title: "External IdP into Identity Center", points: ["Staff sign in with company login", "Joiners and leavers handled centrally", "Needs an existing directory", "Best for organisations"] },
          ],
        },
      },
      {
        heading: "Budgets, alerts and what they cannot do",
        body: "In Billing and Cost Management, create a monthly cost budget, for example 10 USD. Add alert thresholds on actual cost at 50 and 80 percent and on forecasted cost at 100 percent, and send them to an email address you watch. Monitoring budgets and receiving these notifications is free; budget actions, which can apply an IAM policy or stop certain instances, are free for the first two action-enabled budgets per month and then charged per day.\n\nBilling data is not real time. Charges usually show up within hours, and a forecast needs some history before it is meaningful, so a budget catches slow leaks better than a sudden spike. To let your Identity Center admin view billing, the root user must activate IAM access to the Billing console once; that is one of the root-only tasks.",
        bullets: ["Monthly cost budget with email alerts", "Thresholds on actual and forecasted cost", "Alerts warn; they do not stop resources", "Root must activate IAM access to Billing once"],
      },
      {
        heading: "Tagging and proving cleanup",
        body: "Pick a small tag standard and apply it to every lab resource: project=filesvc, owner=alice, lab=01. Infrastructure as code tools can add tags automatically later in the course. To see costs grouped by tag, activate the tag keys as cost allocation tags in the Billing console; new tag keys only appear there after they have been used on a resource, and activation takes time to show in Cost Explorer.\n\nCleanup has three checks. First, Tag Editor in Resource Groups: search all Regions for project=filesvc and expect zero results. Second, look for common untagged leftovers such as EBS snapshots, Elastic IP addresses, NAT gateways and CloudWatch log groups. Third, a day later, open Cost Explorer filtered by the tag or service and confirm the daily cost has dropped to zero.",
        visual: {
          type: "cycle",
          title: "The lab cost loop",
          steps: [
            { label: "Create with tags", detail: "project, owner, lab" },
            { label: "Run the lab", detail: "Budget watches spend" },
            { label: "Delete resources", detail: "Stack delete or manual" },
            { label: "Verify", detail: "Tag Editor empty, cost flat" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Who signs in for what",
        root: "Sandbox account",
        children: [
          { label: "Root user", children: ["Root-only tasks", "Account email and password changes", "Activate IAM billing access"] },
          { label: "Identity Center admin", children: ["Daily console work", "CLI via SSO profile", "Creating lab resources"] },
          { label: "Workload roles (later)", children: ["Lambda execution role", "CI deploy role"] },
        ],
      },
    ],
    examples: [
      {
        title: "Creating a 10 USD budget from the CLI",
        explanation: "You want a budget that emails you at 80 percent of actual spend. Step 1: sign in with your admin profile. Step 2: write the budget definition and notification to small JSON files (budget.json holds the name, amount, unit USD, time unit MONTHLY and budget type COST; notify.json holds the threshold and your email subscriber). Step 3: run the command below with your account ID. Step 4: check the Budgets console, where the new budget appears with its alert. An email arrives at that address the first time actual spend crosses the threshold.",
        code: {
          lang: "bash",
          code: "ACCOUNT=$(aws sts get-caller-identity --query Account --output text)\naws budgets create-budget --account-id \"$ACCOUNT\" \\\n  --budget file://budget.json \\\n  --notifications-with-subscribers file://notify.json\n# notify.json (one entry):\n# [{\"Notification\":{\"NotificationType\":\"ACTUAL\",\"ComparisonOperator\":\"GREATER_THAN\",\n#   \"Threshold\":80,\"ThresholdType\":\"PERCENTAGE\"},\n#   \"Subscribers\":[{\"SubscriptionType\":\"EMAIL\",\"Address\":\"aws-sandbox@example.com\"}]}]\naws budgets describe-budgets --account-id \"$ACCOUNT\"",
        },
      },
      {
        title: "Finding leftovers after a lab",
        explanation: "You finished lab 01 and deleted what you remembered. Step 1: query the Resource Groups Tagging API for anything still tagged project=filesvc. Run it in each Region you used; Tag Editor in the console can search several Regions at once. Step 2: if results come back, delete them and run the query again. Step 3: check for resources that are often untagged, such as snapshots you own. Step 4: the next day, confirm in Cost Explorer that the service's daily cost is zero. Expected evidence: an empty list from the tagging query and a flat cost line.",
        code: {
          lang: "bash",
          code: "aws resourcegroupstaggingapi get-resources \\\n  --tag-filters Key=project,Values=filesvc \\\n  --query \"ResourceTagMappingList[].ResourceARN\" --region eu-west-1\n# Expect: []\naws ec2 describe-snapshots --owner-ids self --query \"Snapshots[].SnapshotId\"",
        },
      },
    ],
    cheatSheet: [
      "Root: unique password, MFA, no access keys, root-only tasks only",
      "Daily admin: IAM Identity Center user with an admin permission set",
      "Budgets warn by email or SNS; they never delete resources on their own",
      "Budget monitoring and alerts are free; action-enabled budgets beyond two per month are charged",
      "Activate user-defined tags as cost allocation tags before grouping costs by them",
      "Cleanup proof: tagging API returns [] in every Region used, and cost goes flat",
      "Common leftovers: EBS snapshots, Elastic IPs, NAT gateways, log groups",
    ],
    quiz: [
      {
        q: "What should you do with root user access keys in a new account?",
        options: ["Store them in ~/.aws/credentials for emergencies", "Rotate them every 90 days", "Make sure none exist and delete any you find", "Share them with your CI system"],
        answer: 2,
        why: "Root access keys give unrestricted programmatic access; AWS recommends not having them at all.",
      },
      {
        q: "Your 10 USD budget reached 100 percent. What happens to running resources?",
        options: ["Nothing; you only get notified unless budget actions are configured", "AWS stops all EC2 instances", "AWS suspends the account", "New resources are blocked until next month"],
        answer: 0,
        why: "Plain budgets only send alerts; stopping resources needs budget actions or your own cleanup.",
      },
      {
        q: "You tagged resources with project=filesvc but cannot group by that tag in Cost Explorer. Why?",
        options: ["Tags only work on EC2", "Cost Explorer only shows AWS-generated tags", "The tag value contains lowercase letters", "The tag key has not been activated as a cost allocation tag yet"],
        answer: 3,
        why: "User-defined tags must be activated in the Billing console, and activation takes time to appear.",
      },
      {
        q: "Which identity should you use for creating lab resources every day?",
        options: ["The root user with MFA", "An IAM Identity Center user with an admin permission set", "A shared IAM user with access keys", "The CI deploy role"],
        answer: 1,
        why: "Identity Center gives a personal sign-in with short-lived credentials, keeping root for root-only tasks.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Check that your root user has MFA and no access keys, using the IAM account summary.",
        hint: "aws iam get-account-summary returns AccountMFAEnabled and AccountAccessKeysPresent.",
        solution: "aws iam get-account-summary \\\n  --query \"SummaryMap.[AccountMFAEnabled,AccountAccessKeysPresent]\"\n# Expect: [1, 0]  (MFA on, no root access keys)",
      },
      {
        level: "medium",
        task: "Create a monthly cost budget of 10 USD with alerts at 50 and 80 percent of actual cost and 100 percent of forecasted cost, all to aws-sandbox@example.com.",
        hint: "Use the Budgets console template or put three entries in the notifications file, one with NotificationType FORECASTED.",
        solution: "Console: Billing and Cost Management > Budgets > Create budget > Customize >\nCost budget, Monthly, fixed 10.00 USD.\nAlert 1: Actual, 50% of budgeted amount, email aws-sandbox@example.com.\nAlert 2: Actual, 80%.\nAlert 3: Forecasted, 100%.\nEvidence: the budget appears in the list with three alerts configured.",
      },
      {
        level: "hard",
        task: "Create a tagged S3 bucket and SQS queue, then delete them and prove the cleanup with the tagging API and Tag Editor.",
        hint: "Tag at creation time; remember an S3 bucket must be empty before deletion.",
        solution: "aws s3api create-bucket --bucket filesvc-lab01-<random> \\\n  --create-bucket-configuration LocationConstraint=eu-west-1\naws s3api put-bucket-tagging --bucket filesvc-lab01-<random> \\\n  --tagging \"TagSet=[{Key=project,Value=filesvc}]\"\nQ=$(aws sqs create-queue --queue-name filesvc-lab01 --tags project=filesvc \\\n  --query QueueUrl --output text)\naws resourcegroupstaggingapi get-resources --tag-filters Key=project,Values=filesvc\naws sqs delete-queue --queue-url \"$Q\"\naws s3 rb s3://filesvc-lab01-<random> --force\naws resourcegroupstaggingapi get-resources --tag-filters Key=project,Values=filesvc\n# Expect [] (deleted resources can take a short while to drop out)",
      },
    ],
    faq: [
      {
        q: "Can I set a hard spending limit on AWS?",
        a: "Not as a simple switch. Budgets notify you, and budget actions can apply restrictive policies or stop some resources, but you should still delete resources yourself and check cost after each lab.",
      },
      {
        q: "Is the AWS Free Tier enough for these labs?",
        a: "Many labs fit within Free Tier offers or cost very little, but Free Tier terms changed in 2025 and differ by account age and plan. Check the Free Tier page for your account, and keep a budget alert on regardless.",
      },
      {
        q: "What if I lose my root MFA device?",
        a: "Register a second MFA device in advance so you can still sign in. If you lose all of them, AWS has a recovery process that verifies the account email and phone number, which is slow, so avoid needing it.",
      },
      {
        q: "Does enabling IAM Identity Center cost anything?",
        a: "IAM Identity Center has no additional charge. Enabling it creates an AWS Organizations organization, which is also free.",
      },
    ],
  },

  "aws-sandbox/aws-cli-sts-context": {
    plain: [
      "The AWS CLI is a command-line tool that turns commands like aws s3 ls into signed requests to AWS. To sign a request it needs credentials: an access key ID, a secret key and, for temporary credentials, a session token. The question is where those come from.",
      "The safest answer for people is an SSO profile. You run aws configure sso once and answer a few questions. After that, aws sso login opens your browser, you sign in to IAM Identity Center with MFA, and the CLI receives credentials that expire after a few hours. No permanent secret is saved.",
      "Because you might have several profiles and accounts, always check who you are before doing anything big. aws sts get-caller-identity prints the account number and the role you are using. It needs no permissions, so it works even when everything else is denied.",
      "Every command also needs a Region. You can pass --region, set the AWS_REGION environment variable, or store a region in the profile. The flag wins over the variable, and the variable wins over the profile.",
      "AWS SDKs for Python, JavaScript and other languages follow a similar search order to the CLI. They look at environment variables, then profiles and SSO, then container or instance roles. If code uses the wrong identity, walk that list from the top.",
    ],
    deepDive: [
      {
        heading: "What aws configure sso writes",
        body: "aws configure sso asks for a session name, the start URL of your access portal (for example https://d-1234567890.awsapps.com/start), the Region where Identity Center lives and the registration scopes, then lets you pick an account and a role. It writes two sections to ~/.aws/config: an sso-session section with the start URL and SSO Region, and a profile section that points to that session and names the account ID, role name, default Region and output format.\n\nNo secret key is written. When you run aws sso login, the CLI caches an access token under ~/.aws/sso/cache. When a command runs, the CLI uses that token to fetch role credentials and caches them under ~/.aws/cli/cache until they expire. Several profiles can share one sso-session, so one sign-in covers every account and role you have been assigned.",
        bullets: ["sso-session: start URL, SSO Region, scopes", "profile: sso_session, sso_account_id, sso_role_name, region", "Token cache: ~/.aws/sso/cache", "aws sso logout clears cached tokens"],
      },
      {
        heading: "Reading get-caller-identity output",
        body: "The response has three fields. Account is the 12-digit account ID. Arn is the identity that signed the request. For a role session it looks like arn:aws:sts::111122223333:assumed-role/RoleName/SessionName, and for Identity Center the role name starts with AWSReservedSSO_ followed by the permission set name and a suffix. For an IAM user it is arn:aws:iam::111122223333:user/name. UserId is the unique ID; for roles it combines the role ID with the session name.\n\nUse it as a guard in scripts: compare Account with the expected sandbox ID and stop if it differs. That one check prevents the classic mistake of running a cleanup script against the wrong account. Because the call needs no IAM permission, it is also the first test when you suspect credentials are expired or missing: an error here means no valid credentials at all.",
      },
      {
        heading: "The credential provider chain",
        body: "The CLI and SDKs stop at the first source that yields credentials. Command-line options come first (for the CLI, --profile chooses which profile to read). Then environment variables: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_SESSION_TOKEN. Then web identity settings, used by CI and Kubernetes. Then the selected profile in the shared config and credentials files, which can be static keys, an assume-role chain, SSO or an external process. Last come the container credentials endpoint used by ECS and the EC2 instance metadata service.\n\nThe practical rule: environment variables quietly beat your profile. If get-caller-identity shows an unexpected identity, run env | grep AWS_ and unset stale variables. On EC2 or ECS, leave the files and variables empty so the SDK falls through to the attached role.",
        visual: {
          type: "flow",
          title: "Where the CLI looks for credentials, in order",
          steps: [
            { label: "Command options", detail: "--profile selects a profile" },
            { label: "Environment variables", detail: "AWS_ACCESS_KEY_ID and friends" },
            { label: "Web identity", detail: "AWS_ROLE_ARN plus a token file" },
            { label: "Config and credentials files", detail: "SSO, assume role, process or keys" },
            { label: "Container credentials", detail: "ECS task role endpoint" },
            { label: "Instance metadata", detail: "EC2 instance profile via IMDS" },
          ],
        },
      },
      {
        heading: "Region selection and why long-lived keys are the last resort",
        body: "Region resolution in CLI v2 runs from the --region flag, to the AWS_REGION variable, to AWS_DEFAULT_REGION, to the region setting in the profile. Most SDKs read AWS_REGION and the profile; some older tools only read AWS_DEFAULT_REGION, so setting the profile region is the most portable choice. aws configure list shows each value and whether it came from the environment, a file or the command line.\n\nLong-lived access keys never expire on their own. They end up in shell history, dotfiles and screenshots, and attackers scan public code for them. For people, use SSO. For workloads on AWS, use attached roles. For CI outside AWS, use OIDC federation. If you truly must have a key, scope it narrowly, rotate it and alert on its use.",
        visual: {
          type: "compare",
          title: "Long-lived keys versus SSO credentials",
          columns: [
            { title: "IAM user access keys", points: ["Valid until someone deletes them", "Stored in plain text in ~/.aws/credentials", "No MFA at use time", "Easy to leak in commits"] },
            { title: "SSO profile credentials", points: ["Expire after the session duration", "Fetched on demand, cached briefly", "Sign-in includes MFA", "Revoked by removing the assignment"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Pieces of a temporary credential",
        layers: [
          { label: "Access key ID", detail: "Starts with ASIA for temporary credentials" },
          { label: "Secret access key", detail: "Used to sign requests, never sent" },
          { label: "Session token", detail: "Proves the credentials came from STS" },
          { label: "Expiration", detail: "After this time every request fails" },
        ],
      },
    ],
    examples: [
      {
        title: "A safety check at the top of every lab script",
        explanation: "You are about to run a script that deletes lab resources. Step 1: the script asks STS who is calling. Step 2: it compares the account with the sandbox ID you expect. Step 3: it prints the Region it will use. If either check fails it stops before doing any damage. Expected evidence: the script prints the account, ARN and Region, then carries on only in the sandbox.",
        code: {
          lang: "bash",
          code: "#!/usr/bin/env bash\nset -euo pipefail\nEXPECTED=111122223333\nACCOUNT=$(aws sts get-caller-identity --query Account --output text)\nARN=$(aws sts get-caller-identity --query Arn --output text)\nREGION=$(aws configure get region || true)\necho \"Account $ACCOUNT as $ARN in ${AWS_REGION:-$REGION}\"\nif [ \"$ACCOUNT\" != \"$EXPECTED\" ]; then\n  echo \"Not the sandbox account, stopping.\" >&2; exit 1\nfi",
        },
      },
      {
        title: "Debugging the wrong identity",
        explanation: "You ran aws s3 ls --profile sandbox-admin and got AccessDenied, which is odd for an admin. Step 1: run get-caller-identity with the same profile. The ARN shows an IAM user called old-deploy, not your SSO role. Step 2: list AWS variables in your shell and spot leftover AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY from an old tutorial; environment credentials beat the profile. Step 3: unset them and try again. Step 4: get-caller-identity now shows the AWSReservedSSO role. Step 5: delete the old access key in IAM so it cannot be used again.",
        code: {
          lang: "bash",
          code: "aws sts get-caller-identity --profile sandbox-admin\nenv | grep '^AWS_'\nunset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN\naws sts get-caller-identity --profile sandbox-admin\naws configure list --profile sandbox-admin",
        },
      },
    ],
    cheatSheet: [
      "aws configure sso: create an SSO profile; aws sso login --profile NAME: sign in",
      "aws sts get-caller-identity: account, ARN and user ID; needs no permissions",
      "aws configure list: shows each setting and where it came from",
      "Region order (CLI v2): --region, AWS_REGION, AWS_DEFAULT_REGION, profile region",
      "Env credentials beat profile files; unset stale AWS_* variables",
      "Temporary access key IDs start with ASIA; long-lived ones start with AKIA",
      "AWS_PROFILE picks a default profile; --profile overrides it",
    ],
    quiz: [
      {
        q: "Your shell has AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY set, and you run a command with no --profile. Which credentials are used?",
        options: ["The default profile in ~/.aws/config", "The SSO session you logged into last", "The environment variable credentials", "The EC2 instance profile"],
        answer: 2,
        why: "Environment variables come before the shared config and credentials files in the provider chain.",
      },
      {
        q: "What does aws sts get-caller-identity require?",
        options: ["sts:GetCallerIdentity allowed in an identity policy", "Valid credentials but no IAM permission", "Administrator access", "An MFA code on every call"],
        answer: 1,
        why: "Any valid credentials can call it; no permission is needed, and it cannot be denied by policy.",
      },
      {
        q: "Which file does aws configure sso update?",
        options: ["~/.aws/config", "~/.aws/credentials", "~/.ssh/config", "/etc/aws/sso.conf"],
        answer: 0,
        why: "It writes a profile and an sso-session section into ~/.aws/config; no secret goes into the credentials file.",
      },
      {
        q: "You pass --region us-west-2 while AWS_REGION is eu-west-1. Where does the request go?",
        options: ["eu-west-1", "The profile's region", "The CLI asks you to choose", "us-west-2"],
        answer: 3,
        why: "A command-line option overrides both environment variables and profile settings.",
      },
      {
        q: "An ARN reads arn:aws:sts::111122223333:assumed-role/AWSReservedSSO_ReadOnly_9f8e/alice. What is it?",
        options: ["An IAM user named alice", "A role session from the ReadOnly permission set, signed in as alice", "The root user of account 111122223333", "A service-linked role"],
        answer: 1,
        why: "AWSReservedSSO roles are created by Identity Center for each permission set; the session name is the user.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Configure an SSO profile called sandbox-admin and confirm your identity.",
        hint: "Run aws configure sso, then aws sso login, then get-caller-identity with the profile.",
        solution: "aws configure sso\n#  SSO session name: invicly-lab\n#  SSO start URL: https://d-1234567890.awsapps.com/start\n#  SSO region: eu-west-1   (pick account, AdministratorAccess role)\n#  Default client Region: eu-west-1   Profile name: sandbox-admin\naws sso login --profile sandbox-admin\naws sts get-caller-identity --profile sandbox-admin",
      },
      {
        level: "medium",
        task: "Show how Region precedence works by running the same harmless command three ways and recording which Region answered.",
        hint: "aws sqs list-queues returns queue URLs that include the Region; or use aws configure list.",
        solution: "aws configure list --profile sandbox-admin            # region from config-file\nAWS_REGION=us-east-1 aws configure list --profile sandbox-admin   # region from env\nAWS_REGION=us-east-1 aws sqs list-queues --region eu-west-1 --profile sandbox-admin\n# Queue URLs contain sqs.eu-west-1: the flag beat the variable.",
      },
      {
        level: "hard",
        task: "Write a short Python script with boto3 that prints the caller identity and the source of its credentials, and run it once with an SSO profile and once with environment credentials exported from that profile.",
        hint: "boto3.Session().get_credentials().method tells you which provider supplied the credentials; aws configure export-credentials can print env lines.",
        solution: "import boto3\ns = boto3.Session()\nprint(\"method:\", s.get_credentials().method, \"region:\", s.region_name)\nprint(s.client(\"sts\").get_caller_identity()[\"Arn\"])\n\n# Run 1: AWS_PROFILE=sandbox-admin python who.py   -> method: sso\n# Run 2: eval \"$(aws configure export-credentials --profile sandbox-admin --format env)\"\n#        python who.py                              -> method: env\n# Unset the variables afterwards.",
      },
    ],
    faq: [
      {
        q: "How long do SSO credentials last?",
        a: "Role credentials last for the permission set's session duration, which defaults to one hour and can be set up to 12 hours. The CLI refreshes them automatically while your SSO sign-in is still valid.",
      },
      {
        q: "Should I still use aws configure with access keys?",
        a: "Only when there is no better option. For people, use aws configure sso; for code on AWS, use roles; for CI, use OIDC federation.",
      },
      {
        q: "Why does my command say ExpiredToken?",
        a: "Your temporary credentials or SSO token have expired. Run aws sso login again for SSO profiles, or fetch fresh credentials if you exported them manually.",
      },
      {
        q: "What does the SDK do on an EC2 instance with no configuration?",
        a: "It reaches the end of the provider chain and asks the instance metadata service for the attached role's credentials, refreshing them before they expire.",
      },
    ],
  },
};

export default extra;
