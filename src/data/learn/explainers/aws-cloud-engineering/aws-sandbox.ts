import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-sandbox/aws-cloud-engineering-map": {
    summary:
      "AWS runs its services in Regions, which are separate geographic areas, and each Region contains several Availability Zones made of one or more data centres with independent power and networking. Edge locations sit closer to users and serve CloudFront and Route 53 traffic. Knowing whether a service is global, regional or zonal, and which security jobs are yours rather than AWS's, tells you where your resources live and what you must protect.",
    analogy:
      "A Region is a city, its Availability Zones are separate districts with their own power stations, and edge locations are corner shops spread across the country.",
    visuals: [
      {
        type: "layers",
        title: "How AWS infrastructure nests",
        layers: [
          { label: "AWS global network", detail: "Private backbone linking every Region and edge location." },
          { label: "Region", detail: "For example eu-west-1. Fully isolated from other Regions." },
          { label: "Availability Zone", detail: "For example eu-west-1a. Separate power, cooling and network." },
          { label: "Data centre", detail: "One or more buildings inside each AZ." },
          { label: "Your resource", detail: "An EC2 instance or EBS volume lives in exactly one AZ." },
        ],
      },
      {
        type: "compare",
        title: "Who secures what (shared responsibility)",
        columns: [
          { title: "AWS: security of the cloud", points: ["Buildings, hardware and power", "Hypervisor and host operating system", "Global network and backbone", "Managed service internals"] },
          { title: "You: security in the cloud", points: ["IAM users, roles and policies", "Data classification and encryption choices", "Guest OS patches on EC2", "Security groups and network rules", "Application code and secrets"] },
        ],
      },
    ],
    keyPoints: [
      "Pick a Region first: it decides latency, price, available services and where your data is stored.",
      "Spread production across at least two Availability Zones so one data centre problem does not take you down.",
      "IAM, Organizations and Route 53 are global; most services, such as SQS, Lambda and DynamoDB, are regional; EC2 instances and EBS volumes are zonal.",
      "The console shows regional resources only for the Region selected in the top bar, so a missing resource is often just in another Region.",
      "The more managed the service, the less you patch, but identity, data and configuration always stay your job.",
    ],
    terms: [
      { term: "Region", meaning: "An isolated geographic area such as us-east-1 or eu-west-2 that contains several AZs." },
      { term: "Availability Zone (AZ)", meaning: "One or more data centres inside a Region with independent power and networking." },
      { term: "Edge location", meaning: "A point of presence near users that serves CloudFront caching and Route 53 DNS." },
      { term: "Regional service", meaning: "A service whose resources belong to one Region, such as an SQS queue." },
      { term: "Global service", meaning: "A service not tied to one Region, such as IAM or Route 53." },
      { term: "Shared responsibility model", meaning: "AWS secures the cloud itself; you secure what you put in it." },
    ],
    example: {
      lang: "bash",
      code: "# Regions enabled for this account\naws ec2 describe-regions --query \"Regions[].RegionName\" --output text\n\n# Availability Zones in one Region\naws ec2 describe-availability-zones --region eu-west-1 \\\n  --query \"AvailabilityZones[].[ZoneName,ZoneId]\" --output table",
      caption: "AZ names such as eu-west-1a can map to different physical zones in different accounts; the zone ID (euw1-az1) is the stable identifier.",
    },
    pitfalls: [
      "Creating resources in the console's default Region by accident and then not finding them, or forgetting to clean them up.",
      "Assuming AWS patches the operating system on your EC2 instances. It does not; that is your side of the model.",
      "Comparing AZ names across accounts. Use AZ IDs when two accounts must land in the same physical zone.",
    ],
    check: [
      { q: "Your EC2 instance runs in eu-west-1b. Is it regional or zonal, and why does that matter?", a: "Zonal. If that AZ has a problem the instance is affected, so a resilient design runs copies in more than one AZ." },
      { q: "You created an SQS queue but cannot see it in the console. What do you check first?", a: "The Region selector in the top bar. SQS queues are regional and only show in their own Region." },
      { q: "Under the shared responsibility model, who encrypts the data in your S3 bucket?", a: "You choose and configure the encryption (S3 applies SSE-S3 by default, but key choice and access are yours). AWS secures the storage hardware." },
    ],
  },

  "aws-sandbox/aws-sandbox-root-and-cost": {
    summary:
      "The root user of a new AWS account can do everything, including closing the account, so you protect it with a strong password and MFA and then stop using it. Day-to-day work happens through IAM Identity Center or another administrative sign-in. A budget with email alerts, consistent tags and a cleanup check stop a forgotten lab from turning into a surprise bill.",
    analogy:
      "The root user is the master key to a building: you lock it in a safe, give people their own badges, and fit a meter that shouts when the electricity bill climbs.",
    visuals: [
      {
        type: "flow",
        title: "First hour in a new sandbox account",
        steps: [
          { label: "Secure root", detail: "Strong unique password, MFA, no access keys." },
          { label: "Admin sign-in", detail: "Enable IAM Identity Center and create an admin user." },
          { label: "Budget", detail: "Monthly cost budget with alerts at 50, 80 and 100 percent." },
          { label: "Tag rule", detail: "Every lab resource gets project and owner tags." },
          { label: "Sign out of root", detail: "Use the access portal from now on." },
        ],
      },
    ],
    keyPoints: [
      "Add MFA to the root user and do not create root access keys; delete any that exist.",
      "Use IAM Identity Center with a permission set for daily admin work so you get short-lived credentials.",
      "AWS Budgets sends email when actual or forecast spend crosses a threshold. It warns you; it does not stop spending.",
      "Tag every lab resource, for example project=filesvc, so Tag Editor and Cost Explorer can find what is left behind.",
      "A lab is cleaned up only when Tag Editor shows no tagged resources in any Region and the bill stops growing.",
    ],
    terms: [
      { term: "Root user", meaning: "The identity created with the account email; it has unrestricted access." },
      { term: "MFA", meaning: "Multi-factor authentication: a second proof such as a passkey, security key or authenticator app." },
      { term: "IAM Identity Center", meaning: "AWS service for workforce sign-in that issues temporary credentials through permission sets." },
      { term: "AWS Budgets", meaning: "Tracks cost or usage against a limit and sends alerts by email or SNS." },
      { term: "Cost allocation tag", meaning: "A tag key you activate in Billing so costs can be grouped by it." },
      { term: "Tag Editor", meaning: "Resource Groups tool that finds resources by tag across Regions." },
    ],
    pitfalls: [
      "Keeping root access keys for convenience. A leaked root key gives an attacker the whole account.",
      "Believing a budget is a spending cap. Alerts only notify; you still have to delete resources.",
      "Expecting a new tag to appear in Cost Explorer at once. User-defined tags must be activated as cost allocation tags first and take time to show.",
    ],
    check: [
      { q: "Name two things you do to the root user straight after creating an account.", a: "Enable MFA and make sure it has no access keys (and use a strong, unique password)." },
      { q: "Your budget alert fired at 80 percent. Has AWS stopped your resources?", a: "No. Budgets only notify unless you set up budget actions; you must find and delete the resources yourself." },
      { q: "How do you prove a lab is fully cleaned up?", a: "Search Tag Editor for the lab tag in all Regions and find nothing, then confirm in Billing or Cost Explorer that daily cost has stopped." },
    ],
  },

  "aws-sandbox/aws-cli-sts-context": {
    summary:
      "The AWS CLI can sign in through IAM Identity Center and receive temporary credentials instead of storing long-lived access keys. aws sts get-caller-identity tells you which account and role you are acting as, and the Region comes from a flag, an environment variable or the profile. SDKs and the CLI search for credentials in a fixed order, so knowing that order explains why a command uses the identity it does.",
    analogy:
      "An SSO profile is like a day pass from reception: you show your badge once, get a pass that expires tonight, and anyone can read the pass to see who you are.",
    visuals: [
      {
        type: "sequence",
        title: "aws sso login and the first command",
        actors: ["You and the CLI", "Browser", "IAM Identity Center", "AWS STS and services"],
        messages: [
          { from: 0, to: 1, label: "aws sso login opens a browser sign-in page" },
          { from: 1, to: 2, label: "Sign in with password and MFA, approve the request" },
          { from: 2, to: 0, label: "SSO access token cached in ~/.aws/sso/cache" },
          { from: 0, to: 2, label: "Exchange token for role credentials (account + permission set)" },
          { from: 2, to: 0, label: "Temporary key, secret and session token" },
          { from: 0, to: 3, label: "Signed request: sts get-caller-identity" },
          { from: 3, to: 0, label: "Account, assumed-role ARN, user ID" },
        ],
      },
    ],
    keyPoints: [
      "aws configure sso writes a profile and an sso-session section into ~/.aws/config; no secret key is saved.",
      "aws sts get-caller-identity needs no permissions and is the fastest way to answer: who am I, in which account?",
      "Region precedence in CLI v2: --region flag, then AWS_REGION, then AWS_DEFAULT_REGION, then the profile's region setting.",
      "Environment variables such as AWS_ACCESS_KEY_ID beat profile files, which is a common cause of using the wrong identity.",
      "Prefer SSO profiles for people and roles for workloads; long-lived access keys are a last resort.",
    ],
    terms: [
      { term: "Profile", meaning: "A named set of settings in ~/.aws/config, selected with --profile or AWS_PROFILE." },
      { term: "STS", meaning: "AWS Security Token Service, which issues temporary credentials and answers identity questions." },
      { term: "Temporary credentials", meaning: "An access key, secret key and session token that expire after a set time." },
      { term: "Caller identity", meaning: "The account, ARN and user ID of whoever signed the request." },
      { term: "Credential provider chain", meaning: "The ordered list of places an SDK or the CLI searches for credentials." },
    ],
    example: {
      lang: "bash",
      code: "aws configure sso                 # answer prompts: session name, start URL, SSO Region\naws sso login --profile sandbox-admin\naws sts get-caller-identity --profile sandbox-admin\n# {\n#   \"UserId\": \"AROAEXAMPLEID:alice\",\n#   \"Account\": \"111122223333\",\n#   \"Arn\": \"arn:aws:sts::111122223333:assumed-role/AWSReservedSSO_AdministratorAccess_0123abcd/alice\"\n# }\naws configure list --profile sandbox-admin   # where each value came from",
      caption: "The assumed-role ARN shows the permission set name inside the AWSReservedSSO role name.",
    },
    pitfalls: [
      "Leaving old AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY variables set in your shell, so every command silently uses them.",
      "Running a script without a Region set and getting an error, or creating resources in an unexpected Region.",
      "Copying temporary credentials into files and forgetting they expire, then debugging an ExpiredToken error.",
    ],
    check: [
      { q: "Which command tells you the account and role your CLI is using, and what permission does it need?", a: "aws sts get-caller-identity. It needs no IAM permission." },
      { q: "AWS_REGION is set to us-east-1 and the profile says eu-west-1. Where does a command without --region run?", a: "us-east-1, because the environment variable beats the profile setting." },
      { q: "Why do SSO profiles beat access keys for people?", a: "Credentials are short-lived and tied to a sign-in with MFA, so there is no permanent secret on disk to leak." },
    ],
  },
};

export default explainers;
