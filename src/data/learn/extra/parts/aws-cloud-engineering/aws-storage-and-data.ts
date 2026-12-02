import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-storage-and-data/aws-s3-upload-lifecycle": {
    plain: [
      "Amazon S3 stores files, which it calls objects, inside buckets. Each object has a key, which looks like a file path such as uploads/user-42/report.pdf. In our sample service, users upload files that a worker later processes, so the bucket is the front door of the whole system.",
      "You do not want users to have AWS keys, and you do not want every upload to pass through your server. A presigned URL solves both. Your backend asks the AWS SDK to sign a URL for one PUT on one key. The client sends the file to that URL, directly to S3, before it expires.",
      "The bucket itself stays private. Block Public Access stops anyone from accidentally making it public, a bucket policy can insist on HTTPS, and every object is encrypted at rest. Versioning keeps older copies when a file is overwritten or deleted, which saves you from mistakes.",
      "Old versions and abandoned uploads still cost money, so a lifecycle rule tidies up. It can delete noncurrent versions after 30 days, abort unfinished multipart uploads after 7 days, or move old files to a cheaper storage class. Finally you test access: a stranger is refused, your app is allowed.",
    ],
    deepDive: [
      {
        heading: "What a presigned URL really contains",
        body: "A presigned URL is a normal S3 URL plus query parameters created by Signature Version 4: the access key ID, the date, the expiry in seconds, the signed headers and the signature. S3 recomputes the signature when the request arrives. If the method, key, signed headers or time window do not match, S3 returns 403. The URL can never do more than the identity that signed it, so sign with a role that may only call s3:PutObject on the uploads/ prefix. The longest expiry with Signature Version 4 is 7 days, but a URL signed with temporary role credentials stops working when those credentials expire. Keep upload URLs short, such as 5 to 15 minutes. Note that the AWS CLI command aws s3 presign only creates GET URLs; for uploads use an SDK method such as generate_presigned_url with put_object, or a presigned POST, which can also limit file size.",
        bullets: ["Server chooses the key, never the client", "Sign the Content-Type you expect", "Use presigned POST to cap file size with content-length-range", "Short expiry, minutes not days"],
      },
      {
        heading: "Layers of protection on the bucket",
        body: "Think of bucket security as several independent locks. Block Public Access is the outer lock: with all four settings on, S3 ignores public ACLs and rejects public bucket policies. New buckets have it on by default, and they also default to the bucket owner enforced setting, which turns ACLs off so only policies decide access. The bucket policy is the next lock. A common pattern denies any request where aws:SecureTransport is false, forcing HTTPS. The IAM policy on your app role grants only the actions it needs on the prefixes it uses. Encryption at rest happens automatically with SSE-S3; switching the default to SSE-KMS adds a key policy and CloudTrail records of key use, at extra request cost. Each lock covers a different mistake, which is why you keep all of them.",
        visual: {
          type: "layers",
          title: "Locks between a request and your object",
          layers: [
            { label: "Block Public Access", detail: "Overrides anything that would make data public" },
            { label: "Bucket policy", detail: "Deny non-HTTPS, limit to your account or VPC endpoint" },
            { label: "IAM policy on the caller", detail: "App role may PutObject on uploads/ only" },
            { label: "KMS key policy", detail: "Only when the bucket uses SSE-KMS" },
            { label: "Object", detail: "Encrypted at rest, versioned" },
          ],
        },
      },
      {
        heading: "Versioning and what delete really means",
        body: "When versioning is on, every write creates a new version ID. Overwriting report.pdf keeps the old bytes as a noncurrent version. A plain DELETE does not remove data at all; it adds a delete marker that hides the object. To recover, you delete the delete marker or copy an older version back. Only a DELETE that names a specific version ID removes bytes for good. Once enabled, versioning cannot be turned off, only suspended, so plan for it. Without a lifecycle rule, noncurrent versions pile up forever and you pay for each one. The usual answer is a rule that expires noncurrent versions after a set number of days and removes expired delete markers.",
        bullets: ["Overwrite: new version, old one becomes noncurrent", "Delete: adds a delete marker", "Delete with versionId: permanent", "Versioning can be suspended, not disabled"],
      },
      {
        heading: "Writing a sensible lifecycle rule",
        body: "A lifecycle configuration is a list of rules, each with a filter (a prefix, tags or object size) and actions. Transition actions move objects to cheaper classes such as S3 Standard-IA or S3 Glacier Flexible Retrieval; objects must be at least 30 days old before moving to Standard-IA. Expiration actions delete current objects, noncurrent versions or expired delete markers. AbortIncompleteMultipartUpload removes parts of uploads that never finished, which are invisible in normal listings but still billed. Cheaper classes have minimum storage durations and retrieval charges, so moving small or short-lived files can cost more, not less. For an uploads bucket where files are processed within minutes, expiring raw uploads after a few weeks is often simpler than transitions.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What a lifecycle rule can do",
        root: "Lifecycle rule",
        children: [
          { label: "Filter", children: ["Prefix such as uploads/", "Object tags", "Object size range"] },
          { label: "Transition", children: ["Standard-IA after 30+ days", "Glacier classes for archives"] },
          { label: "Expire current", children: ["Delete after N days", "Adds delete marker if versioned"] },
          { label: "Expire noncurrent", children: ["Remove old versions after N days", "Optionally keep the newest few"] },
          { label: "Clean up", children: ["Abort incomplete multipart uploads", "Remove expired delete markers"] },
        ],
      },
    ],
    examples: [
      {
        title: "Lock down a new uploads bucket from the CLI",
        explanation: "Prerequisites: a sandbox account with a budget alert and an AWS CLI profile. Step 1: create the bucket. Step 2: make sure all four Block Public Access settings are on. Step 3: enable versioning. Step 4: apply a lifecycle file that expires noncurrent versions after 30 days and aborts incomplete multipart uploads after 7 days. Evidence: get-bucket-versioning prints Status Enabled and get-bucket-lifecycle-configuration echoes your rule. S3 storage for a few test files costs cents, but delete the bucket afterwards.",
        code: {
          lang: "bash",
          code: "B=invicly-lab-uploads-<account-id>\naws s3api create-bucket --bucket $B --region eu-west-1 \\\n  --create-bucket-configuration LocationConstraint=eu-west-1\naws s3api put-public-access-block --bucket $B --public-access-block-configuration \\\n  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true\naws s3api put-bucket-versioning --bucket $B --versioning-configuration Status=Enabled\naws s3api put-bucket-lifecycle-configuration --bucket $B \\\n  --lifecycle-configuration file://lifecycle.json\naws s3api get-bucket-versioning --bucket $B\n# cleanup: aws s3 rm s3://$B --recursive, delete versions, then aws s3api delete-bucket",
        },
      },
      {
        title: "Prove who can read an uploaded file",
        explanation: "Upload a test file through a presigned URL, then check access three ways. First, a plain curl to the object's https URL without a signature should return 403 AccessDenied. Second, the app role (or your admin profile) should read it with aws s3api head-object and see ServerSideEncryption in the output. Third, IAM Access Analyzer for S3 in the console should report no public or cross-account access for the bucket. Write the three results down; that record is the evidence a reviewer wants.",
        code: {
          lang: "bash",
          code: "curl -s -o /dev/null -w \"%{http_code}\\n\" \\\n  https://invicly-lab-uploads-<account-id>.s3.eu-west-1.amazonaws.com/uploads/test.pdf\n# expect 403\naws s3api head-object --bucket invicly-lab-uploads-<account-id> --key uploads/test.pdf\n# expect ServerSideEncryption and a VersionId",
        },
      },
    ],
    cheatSheet: [
      "aws s3 presign makes GET URLs only; use an SDK put_object URL or presigned POST for uploads",
      "SigV4 presigned URLs last at most 7 days, and never longer than the signer's credentials",
      "New buckets: Block Public Access on, ACLs disabled, SSE-S3 encryption by default",
      "Deny requests where aws:SecureTransport is false to force HTTPS",
      "Versioned delete adds a delete marker; delete with versionId to remove bytes",
      "Always add AbortIncompleteMultipartUpload and noncurrent version expiration rules",
      "Standard-IA transitions need objects at least 30 days old",
    ],
    quiz: [
      {
        q: "Your backend signs an upload URL with ExpiresIn of 3 days, using a Lambda role's credentials. When does the URL stop working?",
        options: ["After exactly 3 days", "After 7 days, the SigV4 maximum", "When the role's temporary credentials expire, if that comes first", "Never, until the object exists"],
        answer: 2,
        why: "A presigned URL is only valid while the credentials that signed it are valid.",
      },
      {
        q: "A user deletes a file in a versioned bucket without giving a version ID. What does S3 do?",
        options: ["Adds a delete marker and keeps the data as a noncurrent version", "Removes all versions permanently", "Refuses the delete", "Moves the file to Glacier"],
        answer: 0,
        why: "Plain deletes in versioned buckets only hide the object behind a delete marker.",
      },
      {
        q: "Which setting stops a teammate from attaching a bucket policy that grants access to everyone?",
        options: ["Default encryption", "Versioning", "Object Lock", "Block Public Access with BlockPublicPolicy on"],
        answer: 3,
        why: "BlockPublicPolicy makes S3 reject bucket policies that grant public access.",
      },
      {
        q: "Storage costs grow although the listing shows few files. What is the most likely cause?",
        options: ["The bucket is in the wrong Region", "Noncurrent versions or incomplete multipart uploads that no rule removes", "SSE-S3 encryption overhead", "Presigned URLs stored in the bucket"],
        answer: 1,
        why: "Old versions and unfinished upload parts are billed but hidden from a normal listing.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a lifecycle.json that, for the uploads/ prefix, expires noncurrent versions after 30 days and aborts incomplete multipart uploads after 7 days.",
        hint: "One rule with Filter, Status, NoncurrentVersionExpiration and AbortIncompleteMultipartUpload.",
        solution: "{\"Rules\": [{\n  \"ID\": \"tidy-uploads\",\n  \"Filter\": {\"Prefix\": \"uploads/\"},\n  \"Status\": \"Enabled\",\n  \"NoncurrentVersionExpiration\": {\"NoncurrentDays\": 30},\n  \"AbortIncompleteMultipartUpload\": {\"DaysAfterInitiation\": 7}\n}]}",
      },
      {
        level: "medium",
        task: "Write a bucket policy statement that denies every request made over plain HTTP to the bucket and its objects.",
        hint: "Effect Deny, Principal *, Action s3:*, both the bucket ARN and bucket/*, condition on aws:SecureTransport.",
        solution: "{\"Sid\": \"DenyInsecureTransport\",\n \"Effect\": \"Deny\",\n \"Principal\": \"*\",\n \"Action\": \"s3:*\",\n \"Resource\": [\"arn:aws:s3:::invicly-lab-uploads-<account-id>\",\n              \"arn:aws:s3:::invicly-lab-uploads-<account-id>/*\"],\n \"Condition\": {\"Bool\": {\"aws:SecureTransport\": \"false\"}}}",
      },
      {
        level: "hard",
        task: "Write a small Python function that returns a presigned POST for one user, limits the file to 10 MB, fixes the key under that user's prefix and expires in 5 minutes.",
        hint: "boto3 generate_presigned_post accepts Fields and Conditions, including content-length-range.",
        solution: "import boto3, uuid\ns3 = boto3.client(\"s3\")\ndef upload_form(user_id: str) -> dict:\n    key = f\"uploads/{user_id}/{uuid.uuid4()}\"\n    return s3.generate_presigned_post(\n        Bucket=\"invicly-lab-uploads-<account-id>\", Key=key,\n        Conditions=[[\"content-length-range\", 1, 10 * 1024 * 1024]],\n        ExpiresIn=300,\n    )  # client posts the returned fields plus the file",
      },
    ],
    faq: [
      { q: "Is S3 encrypted by default?", a: "Yes. Since January 2023 every new object is encrypted at rest with SSE-S3 unless you choose another option such as SSE-KMS." },
      { q: "Can I make a presigned URL that never expires?", a: "No. With Signature Version 4 the longest expiry is 7 days, and temporary credentials can make it shorter. Generate a fresh URL when the client needs one." },
      { q: "Do I need a public bucket to let users upload?", a: "No. Presigned URLs work on private buckets, and keeping the bucket private is the whole point." },
      { q: "Can I try this without paying?", a: "S3 for a handful of small test files costs very little, but it is not zero. For a fully local practice run, an S3-compatible emulator lets you test the presign flow; check its licence terms first." },
    ],
  },

  "aws-storage-and-data/aws-block-file-restore": {
    plain: [
      "Not every app can store files in S3. Some software expects a normal disk or a shared folder. AWS has three families for this. EBS is a virtual hard drive for one EC2 instance. EFS is a shared folder that many Linux servers can use at once over NFS. FSx gives you managed versions of well-known file systems, such as Windows File Server.",
      "Each of these can break: someone deletes a folder, an upgrade corrupts data, or ransomware encrypts files. So you keep copies. For EBS the copy is a snapshot. For EFS and FSx you use backups, often scheduled by AWS Backup, a service that runs and stores backups for many resource types.",
      "A backup you have never restored is only a hope. The safe habit is a scoped restore: bring back just the volume or folder you need into a new resource, check it, and only then swap it in. That way the original stays untouched until you know the copy is good.",
      "These services cost money while they exist, including test volumes and old snapshots. Keep lab resources tiny, tag them, and delete them in the cleanup step. If you cannot spend anything, you can still write the restore plan and practise the steps on paper.",
    ],
    deepDive: [
      {
        heading: "Choosing between EBS, EFS and FSx",
        body: "Start with how the data is used. If one instance needs a fast disk for a database or boot volume, use EBS; gp3 is the usual general-purpose type and lets you set IOPS and throughput separately from size. If several Linux instances or containers must read and write the same files, use EFS; it is regional by default, grows automatically and is billed for what you store. If an app needs a specific file system, pick the matching FSx: FSx for Windows File Server for SMB shares and Active Directory, FSx for Lustre for high-speed compute jobs, FSx for NetApp ONTAP or FSx for OpenZFS when teams already rely on those features. If none of this applies, S3 is usually cheaper and simpler.",
        bullets: ["One instance, block disk: EBS", "Many Linux clients, shared files: EFS", "Windows SMB shares: FSx for Windows File Server", "HPC scratch or S3-linked compute: FSx for Lustre", "Plain objects: S3"],
      },
      {
        heading: "How EBS snapshots work",
        body: "The first snapshot of a volume copies all used blocks. Later snapshots store only the blocks that changed, but each one can still restore the full volume, because AWS keeps track of which blocks belong to which point in time. Deleting an older snapshot does not break newer ones. Snapshots are stored across the Region, so you can create a new volume from one in any AZ there, or copy it to another Region for disaster recovery. A snapshot of a running volume is crash-consistent, like pulling the power plug; for databases, flush or pause writes, or use the application's own backup tool. A restored volume pulls blocks from S3 the first time they are read, so the first pass is slow. Fast snapshot restore removes that delay for an extra charge.",
      },
      {
        heading: "AWS Backup: plans, assignments and vaults",
        body: "AWS Backup gives one place to schedule and keep backups for EBS, EFS, FSx, RDS, DynamoDB and more. A backup plan holds rules: how often to run, the backup window, how long to keep each recovery point and whether to copy it to another Region or account. A resource assignment says which resources the plan covers, often by tag such as backup=daily. A backup vault stores the recovery points, encrypted with a KMS key, and a vault access policy can deny deletes. For EFS, you can restore the whole file system or only chosen paths; item-level restores are written into a new recovery directory rather than over your files. Backups are billed per GB stored and per GB restored for some types.",
        visual: {
          type: "tree",
          title: "Parts of AWS Backup",
          root: "AWS Backup",
          children: [
            { label: "Backup plan", children: ["Schedule and window", "Retention", "Copy to another Region"] },
            { label: "Resource assignment", children: ["By tag, e.g. backup=daily", "Or by ARN"] },
            { label: "Backup vault", children: ["Holds recovery points", "KMS encrypted", "Access policy can deny deletes"] },
            { label: "Jobs", children: ["Backup job", "Restore job", "Copy job"] },
          ],
        },
      },
      {
        heading: "Planning and verifying a scoped restore",
        body: "Write the restore plan before you need it. Name the resource, the recovery point you would choose and why, where the restore goes (a new volume in the same AZ as a test instance, or a new EFS path), and how you will check it. Good checks are concrete: the file count in a folder, a sha256sum of known files compared with a list made at backup time, and an application smoke test such as opening one processed result. Time the whole exercise. The time it took is your real recovery time, and the age of the recovery point is your real data loss. Finish by detaching and deleting the test volume or file system, and record the result.",
        bullets: ["Restore into a new resource", "Mount read-only for checks", "Compare checksums and counts", "Record how long it took", "Clean up test resources"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The backup confidence loop",
        steps: [
          { label: "Back up", detail: "Scheduled plan with retention" },
          { label: "Restore test", detail: "Into a new resource, on a calendar" },
          { label: "Verify", detail: "Checksums, counts, smoke test" },
          { label: "Measure", detail: "Actual recovery time and data loss" },
          { label: "Adjust", detail: "Change schedule, retention or runbook" },
        ],
      },
    ],
    examples: [
      {
        title: "Recover one deleted folder from an EBS volume",
        explanation: "Situation: on a lab EC2 instance, someone deleted /data/results at 14:20. Step 1: find the last snapshot before 14:20 with describe-snapshots. Step 2: create a new gp3 volume from it in the same AZ as the instance. Step 3: attach it as a second device and mount it read-only at /mnt/restore. Step 4: copy only /mnt/restore/results back to /data/results and compare checksums. Evidence: matching sha256sum output. Cleanup: unmount, detach and delete the restored volume.",
        code: {
          lang: "bash",
          code: "aws ec2 describe-snapshots --owner-ids self \\\n  --filters Name=volume-id,Values=vol-0abc1234 \\\n  --query \"Snapshots[].[SnapshotId,StartTime]\" --output table\naws ec2 create-volume --snapshot-id snap-0def5678 --availability-zone eu-west-1a --volume-type gp3\naws ec2 attach-volume --volume-id vol-0new9999 --instance-id i-0lab1111 --device /dev/sdf\n# on the instance (device name may show as /dev/nvme1n1)\nsudo mount -o ro /dev/nvme1n1 /mnt/restore\nsudo rsync -a /mnt/restore/results/ /data/results/",
        },
      },
      {
        title: "A tag-based daily backup plan",
        explanation: "Goal: back up every resource tagged backup=daily once a day and keep each copy for 14 days. Step 1: create a backup vault. Step 2: create a plan with one rule that runs at 03:00 UTC with 14-day retention. Step 3: assign resources by tag, using the AWS Backup default service role. Evidence: after the next window, list-recovery-points-by-backup-vault shows new points. Cleanup: delete recovery points, the selection, the plan and then the vault.",
        code: {
          lang: "bash",
          code: "aws backup create-backup-vault --backup-vault-name lab-vault\naws backup create-backup-plan --backup-plan '{\"BackupPlanName\":\"daily-14\",\n  \"Rules\":[{\"RuleName\":\"daily\",\"TargetBackupVaultName\":\"lab-vault\",\n  \"ScheduleExpression\":\"cron(0 3 * * ? *)\",\"Lifecycle\":{\"DeleteAfterDays\":14}}]}'\n# then create-backup-selection with ListOfTags backup=daily and an IAM role\naws backup list-recovery-points-by-backup-vault --backup-vault-name lab-vault",
        },
      },
    ],
    cheatSheet: [
      "EBS = one AZ, usually one instance; EFS = shared NFS, regional; FSx = managed specialist file systems",
      "EBS snapshots are incremental; deleting an old one does not break newer ones",
      "Restore a snapshot to a new volume in the same AZ as the instance that will attach it",
      "Restored volumes load lazily; first reads are slow unless fast snapshot restore is on",
      "AWS Backup = plan (schedule, retention) + assignment (tags) + vault (recovery points)",
      "A backup is proven only by a timed, verified restore",
    ],
    quiz: [
      {
        q: "Three Linux containers in different AZs must share the same folder of images. Which service fits best?",
        options: ["EBS gp3 volume", "Instance store", "Amazon EFS", "FSx for Windows File Server"],
        answer: 2,
        why: "EFS is a regional NFS file system that many Linux clients can mount at the same time.",
      },
      {
        q: "You delete the oldest of five EBS snapshots. What happens to the other four?",
        options: ["They all become unusable", "They still restore full volumes", "Only the newest still works", "They are merged into one"],
        answer: 1,
        why: "AWS keeps any blocks newer snapshots still need, so each snapshot stays restorable.",
      },
      {
        q: "In AWS Backup, what decides which resources a plan protects?",
        options: ["A resource assignment, often by tag", "The backup vault name", "The KMS key", "The Region of the plan only"],
        answer: 0,
        why: "Resource assignments (selections) pick resources by tag or ARN.",
      },
      {
        q: "Why is restoring over the original volume risky?",
        options: ["It is not allowed by AWS", "It costs more than a new volume", "Snapshots cannot be restored twice", "If the recovery point is also bad, you lose the only remaining copy"],
        answer: 3,
        why: "Restoring to a new resource keeps the original until you have verified the copy.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each case pick EBS, EFS, FSx or S3: a PostgreSQL data disk on one EC2 instance, a Windows team share with Active Directory, 2 million user photos served over HTTPS, a shared config folder for four Linux servers.",
        hint: "Ask: one machine or many, which protocol, objects or files?",
        solution: "PostgreSQL data disk: EBS (gp3)\nWindows team share with AD: FSx for Windows File Server\nUser photos over HTTPS: S3 (with a CDN if needed)\nShared Linux config folder: EFS",
      },
      {
        level: "medium",
        task: "Write a five-line restore runbook for an EFS file system where one directory was deleted yesterday.",
        hint: "Recovery point, item-level restore, where it lands, how to check, cleanup.",
        solution: "1. In AWS Backup, pick the newest EFS recovery point before the deletion.\n2. Start an item-level restore of only that directory's path.\n3. AWS Backup writes it into a new recovery directory in the file system.\n4. Compare file counts and checksums with the expected list, then move files back.\n5. Remove the recovery directory and record time taken and data age.",
      },
      {
        level: "hard",
        task: "Your RPO is 4 hours and RTO is 1 hour for an EBS-backed app. A test restore took 75 minutes, mostly slow first reads. Propose two changes and how you would prove they work.",
        hint: "Think about schedule frequency and the lazy loading of restored volumes.",
        solution: "RPO: schedule snapshots at least every 4 hours (e.g. via AWS Backup\nor Data Lifecycle Manager) and alert when a job fails.\nRTO: enable fast snapshot restore on the latest snapshot in the needed AZ,\nor pre-warm by reading the whole volume before cut-over (e.g. fio or dd).\nAlso script create, attach and mount steps.\nProof: repeat the timed restore drill; it must finish under 60 minutes,\nand the newest recovery point must never be older than 4 hours.",
      },
    ],
    faq: [
      { q: "Is an EBS snapshot a full copy every time?", a: "No. Only the first snapshot copies all used blocks. Later ones store changed blocks, yet each can restore the whole volume." },
      { q: "Can I attach one EBS volume to two instances?", a: "Only io1 and io2 volumes support Multi-Attach, within one AZ, and the file system must handle shared access. For normal shared files, use EFS or FSx." },
      { q: "Does AWS Backup replace snapshots?", a: "It uses the same underlying snapshot and backup features but adds central schedules, retention, cross-Region copies and vault protection." },
    ],
  },

  "aws-storage-and-data/aws-rds-aurora-ops": {
    plain: [
      "Many apps need a relational database: tables, SQL, joins and transactions. Amazon RDS runs engines like PostgreSQL and MySQL for you. AWS handles installing, patching, backups and failover, and you choose the instance size and settings. Aurora is a related option that is compatible with PostgreSQL or MySQL but uses its own storage layer built for the cloud.",
      "The database should never sit on the public internet. You place it in private subnets and allow connections only from your app's security group. To reach it from a laptop for maintenance, you go through Session Manager port forwarding, a bastion host or a VPN.",
      "Apps such as Lambda functions can open hundreds of short connections. Databases do not like that. RDS Proxy sits in between and reuses a smaller pool of connections. Read replicas are extra copies that answer read-only queries, so the main database has more room for writes.",
      "Mistakes happen, such as a wrong DELETE. Automated backups keep snapshots and transaction logs, so you can restore the database to almost any second in the retention window. The restore becomes a new database; you check it, then switch the app or copy the missing rows back.",
    ],
    deepDive: [
      {
        heading: "RDS or Aurora: what is really different",
        body: "With RDS for PostgreSQL or MySQL, each instance has its own EBS-style storage. Multi-AZ adds a synchronous standby in another AZ that takes over in about a minute or two if the primary fails. A Multi-AZ DB cluster deployment instead has two readable standbys. Aurora separates compute from storage: one cluster volume keeps six copies of data across three AZs, and up to 15 Aurora Replicas read from that same volume, so replica lag is usually small and any replica can be promoted. Aurora also offers Aurora Serverless v2, which scales capacity in fine steps, and Global Database for cross-Region reads. RDS is often cheaper for small, steady workloads and supports more engines, including SQL Server, Oracle and Db2.",
        visual: {
          type: "compare",
          title: "RDS Multi-AZ instance vs Aurora cluster",
          columns: [
            { title: "RDS Multi-AZ instance", points: ["Primary plus one synchronous standby", "Standby serves no reads", "Read replicas are separate instances", "More engine choices"] },
            { title: "Aurora cluster", points: ["Shared storage, six copies in three AZs", "Up to 15 readers on the same volume", "Reader endpoint balances reads", "Serverless v2 option for variable load"] },
          ],
        },
      },
      {
        heading: "Private networking for the database",
        body: "Create a DB subnet group from private subnets in at least two AZs, and set publicly accessible to false. Give the database a security group that allows the engine port, 5432 for PostgreSQL or 3306 for MySQL, only from the app's security group, not from a CIDR range. Store the master password in Secrets Manager; RDS can manage and rotate it for you. Turn on TLS in the client and, if you like, require it on the server with a parameter such as rds.force_ssl for PostgreSQL. For admin access, start an SSM Session Manager port-forwarding session through an instance in the VPC, so no inbound port opens to the internet.",
        bullets: ["DB subnet group in two or more private subnets", "Security group rule source = app security group", "Credentials in Secrets Manager", "TLS from client to database"],
      },
      {
        heading: "Connection pooling with RDS Proxy",
        body: "Each database connection uses memory on the server, and PostgreSQL in particular struggles with thousands of them. Serverless apps make this worse because each concurrent Lambda environment may hold its own connection. RDS Proxy keeps a pool of connections to the database and hands them to clients as needed. It reads credentials from Secrets Manager or accepts IAM authentication, runs inside your VPC and keeps client connections open during a failover, which shortens the outage seen by the app. Some session features, such as certain SET commands or temporary tables, pin a client to one connection and reduce the benefit, so watch the pinning metrics. RDS Proxy is billed per vCPU or capacity unit of the database behind it and is not part of any free offer.",
      },
      {
        heading: "Point-in-time restore and its limits",
        body: "Automated backups take a daily snapshot and keep transaction logs, so you can restore to any second between the earliest restorable time and the latest restorable time, which is usually within the last five minutes. Retention is set from 1 to 35 days; setting it to 0 turns automated backups off and removes point-in-time restore. Every restore creates a new instance or cluster with a new endpoint, using default security groups and parameter groups unless you specify them, so pass the right subnet group, security groups and parameter group. Large databases take time to restore, so measure it. Manual snapshots are kept until you delete them and are useful before risky changes such as major upgrades.",
        bullets: ["Restore window: retention days, up to the last few minutes", "Always creates a new resource", "Set subnet group, security groups and parameter group on restore", "Take a manual snapshot before risky changes"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Recovering from a bad DELETE",
        actors: ["Engineer", "Amazon RDS", "Restored DB", "App"],
        messages: [
          { from: 0, to: 1, label: "Find latest restorable time and incident time" },
          { from: 0, to: 1, label: "Restore to 10:01, one minute before the DELETE" },
          { from: 1, to: 2, label: "Create new instance from snapshot plus logs" },
          { from: 0, to: 2, label: "Query the lost rows and verify counts" },
          { from: 0, to: 1, label: "Copy rows back into the live database" },
          { from: 3, to: 1, label: "Keeps using the original endpoint" },
        ],
      },
    ],
    examples: [
      {
        title: "Connect Lambda to PostgreSQL through RDS Proxy",
        explanation: "Prerequisites: an RDS PostgreSQL instance in private subnets and a secret in Secrets Manager. Step 1: create a proxy that uses the secret, in the same VPC and private subnets. Step 2: register the database as its target. Step 3: allow the Lambda security group to reach the proxy on 5432, and the proxy to reach the database. Step 4: change the function's connection string to the proxy endpoint. Evidence: the DatabaseConnections metric on the database stays flat while Lambda concurrency rises. Note: an RDS instance and proxy are billed hourly; delete them after the lab.",
        code: {
          lang: "bash",
          code: "aws rds create-db-proxy --db-proxy-name files-proxy --engine-family POSTGRESQL \\\n  --auth '[{\"AuthScheme\":\"SECRETS\",\"SecretArn\":\"arn:aws:secretsmanager:eu-west-1:<account-id>:secret:files-db\",\"IAMAuth\":\"DISABLED\"}]' \\\n  --role-arn arn:aws:iam::<account-id>:role/files-proxy-secrets \\\n  --vpc-subnet-ids subnet-0aaa subnet-0bbb --vpc-security-group-ids sg-0proxy\naws rds register-db-proxy-targets --db-proxy-name files-proxy \\\n  --db-instance-identifiers files-db\naws rds describe-db-proxies --db-proxy-name files-proxy --query \"DBProxies[0].Endpoint\"",
        },
      },
      {
        title: "Add a read replica for reports",
        explanation: "A nightly report slows the app. Step 1: create a read replica of the primary in another AZ. Step 2: point only the reporting job at the replica endpoint. Step 3: watch ReplicaLag in CloudWatch; if it climbs above what the report can tolerate, size the replica up. Evidence: CPU on the primary falls during the report window. Remember that a replica is not a backup: deletes on the primary reach it too. Local alternative: run two PostgreSQL containers with streaming replication to see the same idea for free.",
        code: {
          lang: "bash",
          code: "aws rds create-db-instance-read-replica \\\n  --db-instance-identifier files-db-reports \\\n  --source-db-instance-identifier files-db \\\n  --availability-zone eu-west-1b\naws cloudwatch get-metric-statistics --namespace AWS/RDS --metric-name ReplicaLag \\\n  --dimensions Name=DBInstanceIdentifier,Value=files-db-reports \\\n  --start-time 2026-12-01T00:00:00Z --end-time 2026-12-01T06:00:00Z \\\n  --period 300 --statistics Maximum",
        },
      },
    ],
    cheatSheet: [
      "Multi-AZ = availability (failover); read replicas = read scaling; neither replaces backups",
      "Backup retention 1 to 35 days; 0 disables automated backups and point-in-time restore",
      "Point-in-time restore always creates a new instance with a new endpoint",
      "Allow port 5432 or 3306 only from the app's security group, never 0.0.0.0/0",
      "RDS Proxy: pooled connections, Secrets Manager or IAM auth, faster failover",
      "Aurora: six copies across three AZs, up to 15 replicas, reader endpoint",
      "Admin access: SSM port forwarding instead of a public database",
    ],
    quiz: [
      {
        q: "A Lambda function at high concurrency causes too many connections errors on PostgreSQL. What is the most direct fix?",
        options: ["Add a read replica", "Put RDS Proxy between Lambda and the database", "Turn on Multi-AZ", "Increase backup retention"],
        answer: 1,
        why: "RDS Proxy pools and reuses connections so the database sees far fewer of them.",
      },
      {
        q: "What does point-in-time restore produce?",
        options: ["A new DB instance or cluster with its own endpoint", "An in-place rewind of the original", "A CSV export in S3", "A new read replica"],
        answer: 0,
        why: "RDS never overwrites the source; the restore is a separate resource.",
      },
      {
        q: "Which statement about a classic RDS Multi-AZ instance standby is true?",
        options: ["It answers read queries", "It lives in the same AZ", "It replicates synchronously and is used for failover", "It replaces automated backups"],
        answer: 2,
        why: "The standby gets synchronous writes and takes over on failure, but serves no reads.",
      },
      {
        q: "Which security group rule is best for an RDS PostgreSQL instance used by an ECS service?",
        options: ["Allow 5432 from 0.0.0.0/0", "Allow all ports from the VPC CIDR", "Allow 22 from your office IP", "Allow 5432 from the ECS service's security group"],
        answer: 3,
        why: "Referencing the app's security group allows exactly that app and nothing else.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each need, say Multi-AZ, read replica, point-in-time restore or manual snapshot: survive an AZ outage, run heavy reports, undo a bad UPDATE from 20 minutes ago, keep a copy before a major version upgrade.",
        hint: "Availability, scaling, recovery to a time, or a fixed save point.",
        solution: "Survive an AZ outage: Multi-AZ\nHeavy reports: read replica (or Aurora reader)\nUndo a bad UPDATE: point-in-time restore to just before it\nBefore a major upgrade: manual snapshot",
      },
      {
        level: "medium",
        task: "Write the CLI command to restore files-db to its latest restorable time as files-db-check, in the private subnet group, with security group sg-0db and not publicly accessible.",
        hint: "restore-db-instance-to-point-in-time has a --use-latest-restorable-time flag.",
        solution: "aws rds restore-db-instance-to-point-in-time \\\n  --source-db-instance-identifier files-db \\\n  --target-db-instance-identifier files-db-check \\\n  --use-latest-restorable-time \\\n  --db-subnet-group-name private-db-subnets \\\n  --vpc-security-group-ids sg-0db \\\n  --no-publicly-accessible",
      },
      {
        level: "hard",
        task: "A team runs a small PostgreSQL app with spiky traffic, a 15-minute RPO and a 2-hour RTO, and wants low cost. Recommend RDS or Aurora, the deployment option and the backup setup, with one reason each.",
        hint: "Think about variable load, failover needs and what automated backups already give.",
        solution: "Option A: RDS for PostgreSQL, single-AZ to save cost, if a 2-hour RTO\nallows rebuilding from backup in another AZ (test it).\nOption B: Aurora PostgreSQL Serverless v2 with one writer, scaling\nwith spiky load; add a reader in another AZ if faster failover is needed.\nBackups: automated, 7+ days retention; PITR covers the 15-minute RPO\n(latest restorable time is usually within 5 minutes).\nAdd AWS Backup copies to another Region for regional disasters.\nProve it with a timed restore drill.",
      },
    ],
    faq: [
      { q: "Is Aurora always better than RDS?", a: "No. Aurora shines for high availability, many readers and variable load, but small steady databases are often cheaper on RDS, and RDS supports more engines." },
      { q: "Can I connect to RDS from my laptop?", a: "Yes, without making it public: use SSM Session Manager port forwarding through an instance in the VPC, a bastion host or a VPN." },
      { q: "Is a read replica a backup?", a: "No. It copies every change, including mistakes, within seconds. Use automated backups and snapshots for recovery." },
      { q: "Can I practise without an RDS bill?", a: "Free offers for new AWS accounts changed in 2025, so check the current terms. For a free run, use PostgreSQL in Docker for SQL work and write the RDS steps as a design." },
    ],
  },

  "aws-storage-and-data/aws-dynamodb-access-patterns": {
    plain: [
      "DynamoDB is a database where each item is found by its key. It can answer millions of requests a second with steady speed, and there are no servers to manage. The catch is that it only answers fast the questions you planned for when you chose the keys.",
      "So you start by writing a list of questions the app will ask. In our file service: get one job by its ID, list a user's jobs newest first, and find jobs that failed. Each question is an access pattern. You then choose keys so each pattern becomes a single Query call.",
      "Every item has a partition key, which decides where it is stored, and often a sort key, which orders items that share a partition key. For example, partition key USER#42 and sort key JOB#2026-11-30T10:00#a1 keeps all of a user's jobs together, sorted by time.",
      "A few more settings finish the design. Condition expressions stop a write if something unexpected is true, like the item already existing. A secondary index gives a second way to look things up. TTL deletes old items automatically, and the capacity mode decides how you pay.",
    ],
    deepDive: [
      {
        heading: "From access patterns to keys",
        body: "Write each pattern with its inputs, sort order and rough volume, such as: list jobs for a user, newest first, 20 per page, 50 requests per second. Group patterns that share an input. Patterns that start from a user point to a partition key of USER# followed by the user ID. Ordering by time points to a sort key that begins with a timestamp. Generic attribute names such as pk and sk let one table hold several item types, a style called single-table design, but separate tables are fine when the entities are not read together. Check every pattern again: if any needs a Scan, change the keys or add an index. A good partition key has many distinct values with even traffic, so a user ID is good and a status field is bad.",
        bullets: ["Write patterns before keys", "One pattern, one Query", "High-variety partition keys", "Sort key prefixes such as JOB# allow begins_with"],
      },
      {
        heading: "Condition expressions and safe updates",
        body: "DynamoDB has no locks, but each write can carry a condition checked atomically against the current item. attribute_not_exists(pk) on a PutItem means create only if new, which blocks duplicate jobs when a queue delivers a message twice. A condition like #s = :queued on an UpdateItem moves a job from QUEUED to RUNNING only if nobody else did first. Optimistic locking uses a version number: read version 3, write with condition version = 3 and set version to 4. If the condition fails, the write is rejected with ConditionalCheckFailedException and nothing changes; your code decides whether to retry, skip or report. Failed conditional writes still consume write capacity.",
        visual: {
          type: "sequence",
          title: "Two workers race for the same job",
          actors: ["Worker A", "DynamoDB", "Worker B"],
          messages: [
            { from: 0, to: 1, label: "Update status to RUNNING if status = QUEUED" },
            { from: 2, to: 1, label: "Same update, a moment later" },
            { from: 1, to: 0, label: "Success, item updated" },
            { from: 1, to: 2, label: "ConditionalCheckFailedException" },
            { from: 2, to: 2, label: "Skip: someone else owns the job" },
          ],
        },
      },
      {
        heading: "Secondary indexes",
        body: "A global secondary index (GSI) copies chosen attributes into a structure with a different partition and sort key, kept up to date asynchronously. It can be added at any time, has its own capacity and supports only eventually consistent reads. It is sparse: items without the index key attributes do not appear, which is handy for patterns like failed jobs only, if you set a gsi1pk attribute only on failed items. A local secondary index (LSI) shares the table's partition key with a different sort key, must be created with the table, supports strongly consistent reads and limits each partition key value to 10 GB of data. Every index adds storage and write cost, so add one only for a listed pattern.",
      },
      {
        heading: "TTL, consistency and capacity mode",
        body: "TTL uses a number attribute holding an expiry time in epoch seconds. A background process deletes expired items, usually within a few days, at no write cost, and the deletes appear in DynamoDB Streams if you need to react. Until then, expired items can still be returned, so filter them in queries. Reads are eventually consistent by default and cost half as much as strongly consistent reads, which you request with ConsistentRead on the base table. On-demand capacity charges per request and suits new or spiky workloads. Provisioned capacity sets read and write units, with optional auto scaling, and is cheaper for steady, predictable traffic. One read unit covers one strongly consistent read per second of up to 4 KB; one write unit covers one write of up to 1 KB. Items can be at most 400 KB.",
        bullets: ["TTL: epoch seconds, deletes within days, free", "Eventually consistent reads cost half", "On-demand for unknown or spiky load", "Provisioned plus auto scaling for steady load", "Item size limit 400 KB"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Query vs Scan",
        columns: [
          { title: "Query", points: ["Needs one partition key value", "Can narrow with the sort key", "Reads only matching items", "Cost grows with result size"] },
          { title: "Scan", points: ["Reads every item in the table", "Filters apply after reading", "Cost grows with table size", "Fine for rare admin jobs only"] },
        ],
      },
    ],
    examples: [
      {
        title: "Design the Jobs table for the file service",
        explanation: "Patterns: P1 get job by ID, P2 list a user's jobs newest first, P3 list failed jobs across all users for an operator. Step 1: base table pk = USER#{userId}, sk = JOB#{isoTime}#{jobId}, which serves P2 with a Query and descending sort. Step 2: for P1, store a second small item pk = JOB#{jobId}, sk = META, or pass the user ID along with the job ID. Step 3: for P3, add a sparse GSI with gsi1pk = FAILED set only on failed jobs and gsi1sk = the failure time. Step 4: add expiresAt as TTL, 90 days after completion. Step 5: start with on-demand capacity. Local alternative: DynamoDB Local in Docker runs the same API for free.",
        code: {
          lang: "bash",
          code: "docker run -d -p 8000:8000 amazon/dynamodb-local\naws dynamodb create-table --endpoint-url http://localhost:8000 --table-name Jobs \\\n  --attribute-definitions AttributeName=pk,AttributeType=S AttributeName=sk,AttributeType=S \\\n  --key-schema AttributeName=pk,KeyType=HASH AttributeName=sk,KeyType=RANGE \\\n  --billing-mode PAY_PER_REQUEST",
        },
      },
      {
        title: "Claim a job exactly once from Python",
        explanation: "Several workers may receive the same message. Each tries to move the job from QUEUED to RUNNING with a condition. Only one succeeds; the others catch ConditionalCheckFailedException and skip. Evidence: run two workers on the same job ID against DynamoDB Local and see one success and one skip in the logs.",
        code: {
          lang: "python",
          code: "import boto3\nfrom botocore.exceptions import ClientError\ntable = boto3.resource(\"dynamodb\").Table(\"Jobs\")\ndef claim(pk: str, sk: str, worker: str) -> bool:\n    try:\n        table.update_item(Key={\"pk\": pk, \"sk\": sk},\n            UpdateExpression=\"SET #s = :run, worker = :w\",\n            ConditionExpression=\"#s = :queued\",\n            ExpressionAttributeNames={\"#s\": \"status\"},\n            ExpressionAttributeValues={\":run\": \"RUNNING\", \":queued\": \"QUEUED\", \":w\": worker})\n        return True\n    except ClientError as e:\n        if e.response[\"Error\"][\"Code\"] == \"ConditionalCheckFailedException\":\n            return False\n        raise",
        },
      },
    ],
    cheatSheet: [
      "List access patterns first; every hot-path pattern should be one Query",
      "attribute_not_exists(pk) = create only if new",
      "GSI: any time, own keys, eventually consistent only; LSI: at table creation, same partition key",
      "TTL attribute = Number in epoch seconds; deletion usually within a few days",
      "Strongly consistent read = 2x the cost of an eventually consistent read",
      "Item size limit 400 KB; store big payloads in S3 and keep the key in DynamoDB",
      "status is a reserved word: refer to it through ExpressionAttributeNames, such as #s",
    ],
    quiz: [
      {
        q: "Which partition key is most likely to cause a hot partition?",
        options: ["userId", "jobId", "status, with values QUEUED, RUNNING, DONE", "orderId"],
        answer: 2,
        why: "Only three values means most traffic lands on a few keys.",
      },
      {
        q: "A worker must create a job item only if it does not exist yet. What do you add to PutItem?",
        options: ["A FilterExpression", "ConditionExpression attribute_not_exists(pk)", "ConsistentRead true", "A GSI on pk"],
        answer: 1,
        why: "The condition makes the write fail if an item with that key is already there.",
      },
      {
        q: "Which statement about GSIs is correct?",
        options: ["They support only eventually consistent reads", "They must be created with the table", "They share the table's partition key", "They cannot be sparse"],
        answer: 0,
        why: "GSIs are updated asynchronously, so strong reads are not available on them.",
      },
      {
        q: "An item's TTL time passed an hour ago but a Query still returns it. Why?",
        options: ["TTL is broken", "TTL works only on GSIs", "The TTL attribute must be a string", "TTL deletes happen in the background, usually within a few days"],
        answer: 3,
        why: "Expired items stay until the background process removes them, so filter them in reads.",
      },
      {
        q: "A new app has unknown, spiky traffic. Which capacity mode is the safer start?",
        options: ["Provisioned with 1 RCU", "On-demand", "Provisioned without auto scaling", "Reserved capacity"],
        answer: 1,
        why: "On-demand scales with requests and you pay per request, with no capacity planning.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the KeyConditionExpression and values to get user 7's jobs from November 2026 only.",
        hint: "The sort key starts with JOB# followed by an ISO time, so a prefix works.",
        solution: "KeyConditionExpression: pk = :p AND begins_with(sk, :m)\n:p = \"USER#7\"\n:m = \"JOB#2026-11\"",
      },
      {
        level: "medium",
        task: "Add optimistic locking: update a job's result only if its version is still 3, and bump the version to 4.",
        hint: "Condition on version, and SET both result and version.",
        solution: "UpdateExpression: SET #r = :res, version = :new\nConditionExpression: version = :old\nExpressionAttributeNames: {\"#r\": \"result\"}\nExpressionAttributeValues: {\":res\": \"s3://bucket/out/a1.json\",\n                            \":old\": 3, \":new\": 4}\nOn ConditionalCheckFailedException: re-read the item and decide.",
      },
      {
        level: "hard",
        task: "Design keys for a comments feature: list comments on a file newest first, list all comments by a user, and delete comments 1 year after creation. Name the base keys, any index and the TTL attribute.",
        hint: "One pattern by file, one by user: base table for one, GSI for the other.",
        solution: "Base table: pk = FILE#<fileId>, sk = COMMENT#<isoTime>#<commentId>\n  Query pk, ScanIndexForward=false for newest first.\nGSI1: gsi1pk = USER#<userId>, gsi1sk = <isoTime>#<commentId>\n  Query the GSI for a user's comments (eventually consistent).\nTTL: expiresAt = creation epoch seconds + 31536000 (365 days).\nCapacity: on-demand until traffic is known.",
      },
    ],
    faq: [
      { q: "Is DynamoDB a replacement for SQL databases?", a: "Not in general. It fits known, key-based access at scale. If you need ad hoc queries, joins or reporting across many fields, a relational database is usually easier." },
      { q: "What is single-table design?", a: "Storing several item types in one table with generic key names so related items can be read in one Query. It is optional; use it when items are read together." },
      { q: "Can I run DynamoDB locally?", a: "Yes. DynamoDB Local is a free downloadable version and Docker image that runs the same API on your machine for development and tests." },
    ],
  },
};

export default extra;
