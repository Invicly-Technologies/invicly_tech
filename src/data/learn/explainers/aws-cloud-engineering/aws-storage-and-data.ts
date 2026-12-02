import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-storage-and-data/aws-s3-upload-lifecycle": {
    summary:
      "A presigned URL lets a browser or phone upload one file straight to S3 without ever holding AWS credentials. Your backend signs the URL with its own role, the client sends a PUT to it, and the bucket stays private, encrypted and versioned. A lifecycle rule then cleans up old versions and half-finished uploads so storage costs do not creep up.",
    analogy: "A presigned URL is a single-use delivery slip: the courier can drop off one named parcel at the warehouse before it expires, but cannot open any other shelf.",
    visuals: [
      {
        type: "sequence",
        title: "Uploading with a presigned URL",
        actors: ["Client", "Your API", "Amazon S3"],
        messages: [
          { from: 0, to: 1, label: "Ask to upload report.pdf" },
          { from: 1, to: 1, label: "Check the user, pick key uploads/{user}/{uuid}.pdf" },
          { from: 1, to: 0, label: "Return presigned PUT URL, valid 5 minutes" },
          { from: 0, to: 2, label: "PUT file bytes to the URL" },
          { from: 2, to: 2, label: "Check signature, encrypt and store new version" },
          { from: 2, to: 0, label: "200 OK with ETag" },
        ],
      },
    ],
    keyPoints: [
      "The URL carries the signer's permissions, limited to one bucket, key, method and expiry.",
      "Block Public Access and the bucket owner enforced setting are on by default for new buckets; keep them on.",
      "Every new object is encrypted at rest with SSE-S3 by default; choose SSE-KMS when you need key-level audit and control.",
      "Versioning keeps overwritten and deleted objects as noncurrent versions, so pair it with a lifecycle rule.",
      "Prove access by testing: an anonymous GET must fail, and the app role must succeed.",
    ],
    terms: [
      { term: "Presigned URL", meaning: "A URL signed with AWS credentials that grants one operation on one object until it expires." },
      { term: "Block Public Access", meaning: "Account and bucket settings that override any policy or ACL that would make data public." },
      { term: "Bucket policy", meaning: "A resource-based JSON policy attached to the bucket that allows or denies requests." },
      { term: "Noncurrent version", meaning: "An older copy of an object kept by versioning after an overwrite or delete." },
      { term: "Lifecycle rule", meaning: "A bucket rule that transitions or expires objects or versions after a set number of days." },
    ],
    example: {
      lang: "python",
      code: "import boto3, uuid\n\ns3 = boto3.client(\"s3\")\nkey = f\"uploads/user-42/{uuid.uuid4()}.pdf\"\nurl = s3.generate_presigned_url(\n    \"put_object\",\n    Params={\"Bucket\": \"invicly-lab-uploads\", \"Key\": key, \"ContentType\": \"application/pdf\"},\n    ExpiresIn=300,  # seconds\n)\nprint(url)\n# client: curl -X PUT -H \"Content-Type: application/pdf\" --upload-file report.pdf \"$URL\"",
      caption: "The client must send the same Content-Type that was signed, or S3 rejects the request.",
    },
    pitfalls: [
      "Signing with a role session: the URL stops working when that session's credentials expire, even if ExpiresIn is longer.",
      "Letting the client choose the object key, which allows overwriting other users' files.",
      "Turning on versioning without a noncurrent-version expiration rule, so deleted files keep costing money.",
    ],
    check: [
      { q: "Why is a presigned URL safer than giving the client an access key?", a: "It allows only one operation on one key for a short time, and no long-lived secret leaves the server." },
      { q: "What happens to an object you delete in a versioned bucket?", a: "S3 adds a delete marker; the data stays as a noncurrent version until a lifecycle rule or you remove it." },
      { q: "How do you prove the bucket is not public?", a: "Request an object without credentials and confirm an AccessDenied response, and check that Block Public Access is on." },
    ],
  },

  "aws-storage-and-data/aws-block-file-restore": {
    summary:
      "EBS gives one EC2 instance a disk, EFS gives many Linux machines a shared NFS file system, and FSx offers managed Windows, Lustre, NetApp ONTAP and OpenZFS file systems. Each has its own way to back up, and AWS Backup can schedule and keep those backups in one place. A backup only counts once you have restored from it and checked the data.",
    analogy: "EBS is the hard drive inside one laptop, EFS is the shared drive the whole office maps, and FSx is a specialist file server you rent with the brand you need.",
    visuals: [
      {
        type: "compare",
        title: "EBS, EFS and FSx at a glance",
        columns: [
          { title: "EBS", points: ["Block volume for EC2", "Lives in one Availability Zone", "Usually attached to one instance", "Back up with incremental snapshots"] },
          { title: "EFS", points: ["Shared NFS for Linux", "Regional, spans AZs by default", "Grows and shrinks by itself", "Back up with AWS Backup"] },
          { title: "FSx", points: ["Windows File Server, Lustre, ONTAP, OpenZFS", "SMB or NFS or Lustre clients", "Pick when an app needs that file system", "Backups built in and via AWS Backup"] },
        ],
      },
      {
        type: "flow",
        title: "A scoped restore of one volume",
        steps: [
          { label: "Pick recovery point", detail: "Snapshot or AWS Backup point from before the damage" },
          { label: "Restore to new resource", detail: "New volume or file system, never over the original" },
          { label: "Attach and mount", detail: "To a test instance, read-only if possible" },
          { label: "Verify", detail: "Checksums, file counts, app smoke test" },
          { label: "Swap or copy back", detail: "Then delete what you no longer need" },
        ],
      },
    ],
    keyPoints: [
      "EBS snapshots are incremental and stored by AWS across the Region, so you can restore into any AZ there.",
      "A volume restored from a snapshot loads blocks lazily, so first reads are slow unless you pre-warm it.",
      "AWS Backup uses plans (schedule and retention), resource assignments and vaults that hold recovery points.",
      "Restore to a new resource first; replacing the original before checking can turn one problem into two.",
    ],
    terms: [
      { term: "EBS snapshot", meaning: "A point-in-time, incremental copy of an EBS volume." },
      { term: "Backup plan", meaning: "AWS Backup rules that say how often to back up and how long to keep each copy." },
      { term: "Backup vault", meaning: "A container that stores and encrypts recovery points." },
      { term: "Recovery point", meaning: "One backup of one resource that you can restore from." },
      { term: "RPO / RTO", meaning: "How much data you can afford to lose, and how long recovery may take." },
    ],
    example: {
      lang: "bash",
      code: "# snapshot, then restore into a NEW volume for checking\naws ec2 create-snapshot --volume-id vol-0abc1234 --description \"before upgrade\"\naws ec2 wait snapshot-completed --snapshot-ids snap-0def5678\naws ec2 create-volume --snapshot-id snap-0def5678 \\\n  --availability-zone eu-west-1a --volume-type gp3\n# attach to a test instance, mount read-only, compare checksums",
    },
    pitfalls: [
      "Taking snapshots for months and never practising a restore.",
      "Restoring in the wrong AZ: a volume must be in the same AZ as the instance that attaches it.",
      "Forgetting to delete test volumes and old snapshots, which keep billing.",
    ],
    check: [
      { q: "Two Linux web servers need the same uploaded files at once. EBS or EFS?", a: "EFS, because it is a shared NFS file system that many instances can mount together." },
      { q: "Why restore to a new volume rather than over the original?", a: "So you can verify the data first and still have the original if the restore point is also bad." },
    ],
  },

  "aws-storage-and-data/aws-rds-aurora-ops": {
    summary:
      "Amazon RDS runs a managed relational database engine on instances you size, while Aurora is AWS's MySQL- and PostgreSQL-compatible engine with a shared, replicated storage layer. Both belong in private subnets, reached only by your app's security group. RDS Proxy pools connections, read replicas take read traffic, and automated backups let you restore to a point in time.",
    visuals: [
      {
        type: "layers",
        title: "Private database access path",
        layers: [
          { label: "App (Lambda, ECS task or EC2)", detail: "In private app subnets, own security group" },
          { label: "RDS Proxy", detail: "Pools and reuses connections, gets credentials from Secrets Manager" },
          { label: "Writer endpoint", detail: "Primary instance, accepts reads and writes" },
          { label: "Reader endpoint or read replica", detail: "Asynchronous copy for read-only queries" },
          { label: "Storage and automated backups", detail: "Snapshots plus transaction logs for point-in-time restore" },
        ],
      },
    ],
    keyPoints: [
      "Multi-AZ keeps a synchronous standby for failover; in a classic Multi-AZ instance the standby does not serve reads.",
      "Read replicas use asynchronous replication, so reads can be slightly stale.",
      "RDS Proxy helps when many short-lived clients, such as Lambda functions, open connections.",
      "Point-in-time restore always creates a new instance or cluster; you then point the app at it.",
      "Aurora stores six copies of data across three AZs and supports up to 15 Aurora Replicas.",
    ],
    terms: [
      { term: "Multi-AZ", meaning: "A standby copy in another Availability Zone that takes over on failure." },
      { term: "Read replica", meaning: "A read-only copy kept up to date by asynchronous replication." },
      { term: "RDS Proxy", meaning: "A managed connection pooler that sits between apps and the database." },
      { term: "Backup retention", meaning: "How many days of automated backups are kept, from 1 to 35, or 0 to turn them off." },
      { term: "DB subnet group", meaning: "The set of subnets, in at least two AZs, where the database may be placed." },
    ],
    example: {
      lang: "bash",
      code: "aws rds restore-db-instance-to-point-in-time \\\n  --source-db-instance-identifier files-db \\\n  --target-db-instance-identifier files-db-restore-1 \\\n  --restore-time 2026-11-30T09:55:00Z \\\n  --db-subnet-group-name private-db-subnets \\\n  --no-publicly-accessible\naws rds wait db-instance-available --db-instance-identifier files-db-restore-1",
      caption: "The restore is a new instance; check it, then switch the app's endpoint or copy the rows you need back.",
    },
    pitfalls: [
      "Making the database publicly accessible to connect from a laptop, instead of using a bastion, Session Manager port forwarding or a VPN.",
      "Treating a read replica as a backup: a bad DELETE replicates to it within seconds.",
      "Opening a new connection per Lambda invocation without a proxy, which exhausts max_connections under load.",
    ],
    check: [
      { q: "A developer dropped a table at 10:02. How do you get it back?", a: "Restore to a point in time just before 10:02 into a new instance, then copy the table back or switch over." },
      { q: "Does a classic Multi-AZ standby help with read load?", a: "No. It exists for failover; use read replicas or Aurora readers for read scaling." },
    ],
  },

  "aws-storage-and-data/aws-dynamodb-access-patterns": {
    summary:
      "DynamoDB is a key-value and document database that answers queries fast at any scale, but only for questions you design the keys for. You list your access patterns first, then choose a partition key and sort key so each pattern becomes one Query. Condition expressions protect writes, and indexes, TTL, read consistency and capacity mode finish the design.",
    analogy: "Designing a DynamoDB table is like labelling filing-cabinet drawers by how you will look things up, not by what the papers are about.",
    visuals: [
      {
        type: "flow",
        title: "Designing from access patterns",
        steps: [
          { label: "List the questions", detail: "Get job by id, list a user's jobs by date" },
          { label: "Choose keys", detail: "PK = USER#42, SK = JOB#2026-11-30T10:00#id" },
          { label: "Map each question to a Query", detail: "No Scan in the hot path" },
          { label: "Add an index if needed", detail: "GSI for status lookups" },
          { label: "Set TTL and capacity", detail: "Expire old rows, on-demand or provisioned" },
        ],
      },
    ],
    keyPoints: [
      "A Query reads items with one partition key value, optionally narrowed by the sort key; a Scan reads the whole table.",
      "Spread writes over many partition key values so no single key gets all the traffic.",
      "Use condition expressions such as attribute_not_exists(pk) to stop duplicates and lost updates.",
      "Global secondary indexes give another key to query by, but reads from them are eventually consistent.",
      "TTL deletes expired items for free, usually within a few days, so filter them out in reads too.",
    ],
    terms: [
      { term: "Partition key", meaning: "The attribute DynamoDB hashes to decide where an item lives." },
      { term: "Sort key", meaning: "Optional second key that orders items sharing a partition key." },
      { term: "GSI", meaning: "Global secondary index: a copy of chosen attributes with a different key." },
      { term: "Condition expression", meaning: "A rule a write must pass, or it fails with ConditionalCheckFailedException." },
      { term: "TTL", meaning: "An attribute holding an epoch time in seconds after which the item may be deleted." },
      { term: "Capacity mode", meaning: "On-demand (pay per request) or provisioned (set read and write units, optionally autoscaled)." },
    ],
    example: {
      lang: "bash",
      code: "# create the job only if it does not already exist\naws dynamodb put-item --table-name Jobs \\\n  --item '{\"pk\":{\"S\":\"USER#42\"},\"sk\":{\"S\":\"JOB#2026-11-30T10:00#a1\"},\"status\":{\"S\":\"QUEUED\"}}' \\\n  --condition-expression \"attribute_not_exists(pk)\"\n# list user 42's jobs, newest first\naws dynamodb query --table-name Jobs \\\n  --key-condition-expression \"pk = :p AND begins_with(sk, :j)\" \\\n  --expression-attribute-values '{\":p\":{\"S\":\"USER#42\"},\":j\":{\"S\":\"JOB#\"}}' \\\n  --no-scan-index-forward",
    },
    pitfalls: [
      "Designing tables like SQL tables first and discovering later that the main screen needs a Scan.",
      "Using a low-variety partition key such as status or date, which creates a hot partition.",
      "Expecting TTL to delete items at the exact second they expire.",
    ],
    check: [
      { q: "What should you write down before choosing keys?", a: "Every access pattern: each question the app asks, with its inputs, sort order and expected volume." },
      { q: "How do you stop two workers creating the same item twice?", a: "Write with a condition expression like attribute_not_exists(pk); the second write fails." },
      { q: "Can you request a strongly consistent read from a GSI?", a: "No. GSI reads are always eventually consistent; only the base table and LSIs allow strong reads." },
    ],
  },
};

export default explainers;
