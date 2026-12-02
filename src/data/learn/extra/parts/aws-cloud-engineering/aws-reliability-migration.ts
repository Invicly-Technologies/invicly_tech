import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-reliability-migration/aws-workload-dr": {
    plain: [
      "Most failures are small: one server dies and another takes over. A disaster is bigger. A whole Region has trouble, someone deletes a table, or a bad release writes wrong data for an hour. Disaster recovery is the plan, written in advance, for getting the service and its data back when that happens.",
      "Two numbers drive the plan. RPO, the recovery point objective, is how much recent data you can afford to lose, measured in time. RTO, the recovery time objective, is how long the service may be down. A shop might accept 15 minutes of lost orders and 1 hour of downtime. A payments system might accept almost none.",
      "AWS describes four patterns. Backup and restore keeps copies and rebuilds when needed. Pilot light keeps data copied live with the servers switched off. Warm standby runs a small working copy. Multi-site runs at full size in two places. Each step down the list recovers faster and costs more every month.",
      "A plan you have never tested is a guess. A recovery test, sometimes called a game day, restores the data and brings the service up in a safe place, while you time each step. The measured times become your real RPO and RTO, and the problems you find go into the backlog.",
    ],
    deepDive: [
      {
        heading: "Setting RPO and RTO from business impact",
        body: "Start with the business, not the technology. For each workload ask: what does one hour of downtime cost in money, customer trust or legal risk? How much lost data could we recreate by hand? The answers set the targets. For the file-processing service, uploads can be retried by users, so an RPO of 1 hour may be fine for results, but the uploads bucket itself should lose almost nothing.\n\nDifferent parts of one workload can have different targets. Stateless compute is rebuilt from IaC; the hard part is always state: databases, buckets, queues and secrets. Write targets per data store.\n\nAlso decide what disaster you plan for. Accidental deletion and data corruption are far more common than losing a Region, and they need point-in-time backups, not replication.",
        bullets: ["RPO answers: how much data can we lose?", "RTO answers: how long can we be down?", "Targets per data store, not just per app", "Plan for deletion and corruption as well as Region loss"],
      },
      {
        heading: "Building blocks on AWS",
        body: "AWS Backup runs backup plans: schedules, retention rules, lifecycle to cold storage and copies to another Region or account. Backups land in vaults, and Vault Lock can stop anyone, including administrators, from deleting them early. It supports many services, including EBS, RDS, Aurora, DynamoDB, EFS and S3.\n\nDynamoDB point-in-time recovery restores a table to any second within its recovery period (up to 35 days) into a new table. S3 versioning keeps old object versions, and replication copies objects to a bucket in another Region. DynamoDB global tables replicate a table across Regions for active/active designs.\n\nFor traffic, Route 53 failover routing with health checks moves users to the recovery Region, and Amazon Application Recovery Controller (ARC) adds controlled switches for failover. AWS Elastic Disaster Recovery replicates whole servers for pilot light style recovery of EC2 or on-premises machines.",
        bullets: ["Backups in a separate account survive a compromised main account", "Restores create new resources; plan the name and DNS switch", "IaC is part of DR: it rebuilds compute in minutes"],
      },
      {
        heading: "Estimating the standing cost",
        body: "Standing cost is what you pay every month to be ready, even when nothing fails. Backup and restore pays only for backup storage and cross-Region copies. Pilot light adds continuous replication, such as a replica database or replicated bucket, but little compute. Warm standby adds a small, always-on copy of the stack: load balancer, a few tasks, a smaller database. Multi-site roughly doubles the stack, plus cross-Region data transfer.\n\nCompare that with the expected cost of downtime. If an hour down costs 500 USD and a Region outage is rare, spending 2,000 USD a month on warm standby makes little sense. If an hour down costs 100,000 USD, it may be cheap insurance.\n\nDo not forget hidden items: cross-Region data transfer, snapshot storage that grows with retention, NAT gateways and load balancers in the standby Region.",
        visual: {
          type: "layers",
          title: "What each pattern keeps running",
          layers: [
            { label: "Multi-site", detail: "Full stack serving traffic in both Regions" },
            { label: "Warm standby", detail: "Small full stack running, scaled up on failover" },
            { label: "Pilot light", detail: "Data replicated live; compute defined but off" },
            { label: "Backup and restore", detail: "Backups and IaC only" },
          ],
        },
      },
      {
        heading: "Planning and recording a recovery test",
        body: "Write the test plan like a runbook: scope, the failure you simulate, the target RPO and RTO, who does what, and how you will stop the test if it goes wrong. Prefer restoring into an isolated account or a separate stack so production is never at risk. AWS Backup restore testing can run scheduled restores automatically and report whether they worked.\n\nDuring the test, record timestamps: failure declared, restore started, data available, service passing smoke tests. Measured RTO is declared to passing. Measured RPO is the gap between the failure time and the newest data you got back.\n\nAfterwards write down what slowed you down, update the runbook and fix the gaps. Then clean up the restored resources so they do not add to the bill.",
        bullets: ["Isolated target: separate account or stack", "Timestamps for every step", "Evidence: screenshots, job IDs, query results", "Cleanup: delete restored tables, stacks and snapshots"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Restoring a deleted DynamoDB table",
        steps: [
          { label: "Declare", detail: "Results table deleted at 10:12; RTO clock starts" },
          { label: "Restore", detail: "PITR or AWS Backup into results-restored" },
          { label: "Validate", detail: "Item count and spot checks against expectations" },
          { label: "Switch", detail: "Point the worker config at the restored table" },
          { label: "Replay", detail: "Re-drive messages since the restore point" },
        ],
      },
    ],
    examples: [
      {
        title: "Choosing a pattern for the file-processing service",
        explanation: "Business answer: users can re-upload, results must not be lost for more than 15 minutes, and 4 hours of downtime in a Region outage is acceptable. Step 1: RPO 15 minutes rules out daily backups, so turn on DynamoDB point-in-time recovery and S3 replication for uploads. Step 2: RTO 4 hours is met by redeploying compute with IaC in a second Region. Step 3: that is backup and restore for compute plus continuous protection for data, close to pilot light. Step 4: standing cost is mainly replicated storage and backups. Multi-site would add a full second stack for no business benefit.",
      },
      {
        title: "A timed point-in-time restore drill",
        explanation: "Prerequisites: a lab table with PITR enabled and some synthetic items. Step 1: note the time, then delete a few items to simulate a bad script. Step 2: restore the table to one minute before the deletion into a new table. Step 3: wait for ACTIVE and compare the item count. Expected evidence: the restored table has the deleted items; record start and end times as measured RTO. Cleanup: delete the restored table.",
        code: {
          lang: "bash",
          code: "aws dynamodb update-continuous-backups --table-name results \\\n  --point-in-time-recovery-specification PointInTimeRecoveryEnabled=true\n\naws dynamodb restore-table-to-point-in-time \\\n  --source-table-name results \\\n  --target-table-name results-restored \\\n  --restore-date-time 2026-12-02T10:11:00Z\n\naws dynamodb wait table-exists --table-name results-restored\naws dynamodb scan --table-name results-restored --select COUNT\n# Cleanup: aws dynamodb delete-table --table-name results-restored",
        },
      },
    ],
    cheatSheet: [
      "RPO = how much data you can lose; RTO = how long you can be down",
      "Backup and restore: hours; pilot light: tens of minutes; warm standby: minutes; multi-site: near zero",
      "Replication copies mistakes too; keep point-in-time backups",
      "DynamoDB PITR restores to any second in its window, into a new table",
      "AWS Backup: plans, vaults, cross-Region and cross-account copies, Vault Lock",
      "Measured RTO = from declaring the failure to passing smoke tests",
      "Every drill ends with cleanup of restored resources",
    ],
    quiz: [
      {
        q: "A team can lose at most 5 minutes of data and be down for at most 2 hours. Which number is the RPO?",
        options: ["2 hours", "5 minutes", "7 days", "There is not enough information"],
        answer: 1,
        why: "RPO is the acceptable data loss measured in time: 5 minutes.",
      },
      {
        q: "Which pattern keeps data replicated continuously but compute switched off until failover?",
        options: ["Backup and restore", "Warm standby", "Pilot light", "Multi-site active/active"],
        answer: 2,
        why: "Pilot light keeps the core data live and starts the rest of the stack only when needed.",
      },
      {
        q: "A script deleted half the rows in a table an hour ago. What helps most?",
        options: ["Point-in-time recovery to before the script ran", "DynamoDB global tables", "S3 Cross-Region Replication", "A larger table capacity"],
        answer: 0,
        why: "Global tables replicate the deletes; PITR lets you go back to before the mistake.",
      },
      {
        q: "What turns a DR plan into evidence?",
        options: ["A successful backup job", "A diagram in the wiki", "An AWS support plan", "A timed recovery test with recorded RPO and RTO"],
        answer: 3,
        why: "Only a real restore shows that the data and the runbook work and how long they take.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For three parts of the file-processing service (uploads bucket, results table, worker function), write an RPO, an RTO and the AWS feature that protects each.",
        hint: "Compute is rebuilt from IaC; state needs backups or replication.",
        solution: "Uploads bucket: RPO 15 min, RTO 4 h | versioning + replication\nResults table: RPO 5 min, RTO 1 h | DynamoDB PITR + AWS Backup copy\nWorker function: RPO n/a, RTO 30 min | redeploy from IaC in pipeline",
      },
      {
        level: "medium",
        task: "Create an AWS Backup plan in a lab account that backs up resources tagged backup=daily, keeps backups for 35 days and copies them to a second Region.",
        hint: "A backup plan has rules; a selection assigns resources by tag. Create a vault in the second Region first.",
        solution: "1. Create vault lab-vault (Region A) and lab-vault-dr (Region B)\n2. Plan rule: daily at 03:00 UTC, retention 35 days,\n   copy action to lab-vault-dr ARN with 35 days retention\n3. Resource assignment: tag backup = daily, default service role\n4. Tag the results table backup=daily\n5. Evidence: next day, a completed job and a copy job\nCleanup: delete recovery points, the plan and both vaults",
      },
      {
        level: "hard",
        task: "Write a recovery test plan for losing the primary Region, using a warm standby design. Include steps, timing points, stop conditions and cleanup.",
        hint: "Think about data promotion, scaling the standby, DNS and how you prove it works.",
        solution: "Scope: lab copy in Regions A and B; target RPO 5 min, RTO 30 min\nT0 declare: block traffic to Region A (simulated)\nT1 promote data in B (global table already active, or replica)\nT2 scale B tasks from 1 to 4; wait for healthy targets\nT3 fail over DNS (Route 53 failover or ARC control)\nT4 smoke tests pass: measured RTO = T4 - T0\nRPO: newest item in B vs last write in A\nStop if: production touched, or cost over 20 USD\nCleanup: scale B back to 1, fail back, delete test data",
      },
    ],
    faq: [
      {
        q: "Is multi-AZ the same as disaster recovery?",
        a: "No. Multi-AZ protects against a data centre failure within one Region and should be the default for production. DR covers bigger events such as Region problems, deletion and corruption.",
      },
      {
        q: "Do I need a second Region at all?",
        a: "Only if your RTO for a Region-wide event is shorter than you could wait out. Many workloads use backups copied to another Region plus IaC, which keeps standing cost low.",
      },
      {
        q: "How often should we test recovery?",
        a: "At least once or twice a year for a full exercise, and after big architecture changes. Automated restore tests, such as AWS Backup restore testing, can check backups much more often.",
      },
    ],
  },

  "aws-reliability-migration/aws-migration-paths": {
    plain: [
      "Many companies already run applications on their own servers. Moving them to AWS is a migration. Doing it all in one weekend is risky, so teams move in waves: a few related applications at a time, each tested before the next wave starts.",
      "First you need a list of what exists: servers, databases, file shares and which ones talk to each other. Then you decide what to do with each application. Some can be retired, some stay where they are, many are moved as they are, and a few are changed to use managed services.",
      "AWS has a tool for each kind of thing to move. Application Migration Service copies whole servers into EC2. Database Migration Service copies database data and keeps copying new changes while the old database stays online. DataSync copies files from file shares into S3, EFS or FSx.",
      "The final switch is called cutover. Because data has been copied continuously, cutover only has to catch up the last few changes, switch users over and run checks. You keep the old system ready for a while, so if something is wrong you can switch back.",
    ],
    deepDive: [
      {
        heading: "Inventory, strategies and waves",
        body: "Start with an inventory: hostname, operating system, CPU and memory use, storage, application owner, and network connections. Connection data matters most, because it shows which servers must move together. A nightly batch job that reads a database on another host will break if only one of them moves.\n\nFor each application choose a strategy, often called the 7 Rs: retire (switch off), retain (keep for now), rehost (lift and shift to EC2), relocate (move a VMware estate as is), replatform (small changes, such as a managed database), repurchase (move to a SaaS product) or refactor (redesign, for example into serverless).\n\nThen plan waves. The first wave should be small and low risk so the team learns the process. Group dependent applications together, and schedule critical systems once the runbook is proven.\n\nAWS Migration Hub closed to new customers on 7 November 2025; AWS directs new customers to AWS Transform for discovery and planning help. A spreadsheet still works for a small estate.",
        bullets: ["Inventory dependencies, not just servers", "Pick one of the 7 Rs per application", "First wave: small, low risk, a learning run"],
      },
      {
        heading: "Rehosting servers with Application Migration Service",
        body: "Application Migration Service (MGN) is the recommended AWS service for lift and shift. You install the AWS Replication Agent on each source server. It copies the disks block by block to a staging area subnet in your account, which uses small replication servers and low-cost EBS volumes, and then keeps them in sync continuously.\n\nWhen the initial sync is done you launch a test instance from the latest data using a launch template you control: instance type, subnet, security groups. Check that the application starts and works. Mark the server ready for cutover. At cutover, stop writes on the source, let the last changes replicate, launch the cutover instance and switch traffic.\n\nMGN has a free period per source server (90 days at the time of writing), but the staging resources, EBS snapshots and the launched instances are billed as usual.",
        visual: {
          type: "sequence",
          title: "Application Migration Service flow",
          actors: ["Source server", "Staging area", "Test or cutover instance"],
          messages: [
            { from: 0, to: 1, label: "Agent installed; initial block-level copy" },
            { from: 0, to: 1, label: "Continuous replication of changes" },
            { from: 1, to: 2, label: "Launch test instance from latest data" },
            { from: 2, to: 2, label: "Validate the app, then mark ready" },
            { from: 1, to: 2, label: "Launch cutover instance after final sync" },
          ],
        },
      },
      {
        heading: "Moving databases with DMS",
        body: "AWS Database Migration Service connects a source endpoint and a target endpoint and runs a migration task on a replication instance or with DMS Serverless. Task types are full load (copy existing data), CDC only (copy ongoing changes) or full load plus CDC, which is the usual choice for keeping downtime short.\n\nFor the same engine, such as PostgreSQL to Amazon RDS for PostgreSQL, the schema moves easily, and native tools are also an option. For a change of engine, such as Oracle to PostgreSQL, convert the schema first with DMS Schema Conversion or the AWS Schema Conversion Tool, then move data with DMS.\n\nTurn on data validation: DMS compares rows between source and target and reports mismatches. Watch CDC latency; at cutover it should be near zero. DMS does not copy everything: secondary indexes, users, sequences and some object types need separate steps, so check the docs for your engine.",
        bullets: ["Full load plus CDC for minimal downtime", "Schema conversion first when engines differ", "Enable validation and check table statistics", "CDC latency near zero before cutover"],
      },
      {
        heading: "Copying files with DataSync, and cutting over",
        body: "AWS DataSync copies data between file shares (NFS, SMB), HDFS, other object stores and AWS storage such as S3, EFS and FSx. For on-premises sources you deploy a DataSync agent as a virtual machine near the data. You create a source location, a destination location and a task. Runs are incremental: later runs copy only what changed. The task can verify data integrity and limit bandwidth so it does not flood the office link.\n\nA safe cutover follows a checklist. Days before: lower DNS TTLs, run a rehearsal, agree go and no-go criteria. On the day: freeze writes, run the final sync (last DataSync run, DMS latency zero, MGN cutover launch), switch DNS or connection strings, run smoke tests and check key business numbers. Keep the source untouched and ready for the agreed rollback window, then decommission.",
        bullets: ["Rehearse cutover at least once", "Go and no-go: validation clean, latency zero, smoke tests pass", "Rollback: point DNS back at the source", "Decommission only after the rollback window"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "The 7 Rs of migration",
        root: "Migration strategies",
        children: [
          { label: "Keep as is", children: ["Retire: switch off", "Retain: leave for now"] },
          { label: "Move as is", children: ["Rehost: lift and shift to EC2", "Relocate: move a VMware estate"] },
          { label: "Change a little", children: ["Replatform: managed database or containers", "Repurchase: move to SaaS"] },
          { label: "Change a lot", children: ["Refactor: redesign for cloud-native services"] },
        ],
      },
    ],
    examples: [
      {
        title: "Planning waves for a small estate",
        explanation: "The estate: a file server (SMB, 2 TB), a PostgreSQL server, two app servers that use it, a reporting server used by two people, and an old FTP server nobody uses. Step 1: retire the FTP server after confirming no traffic for 30 days. Step 2: wave 1 is the reporting server, rehosted with MGN, as a low-risk rehearsal. Step 3: wave 2 is the database (replatform to RDS with DMS full load plus CDC) together with the two app servers (rehost with MGN), because they depend on each other. Step 4: the file share moves to FSx or S3 with DataSync in parallel, with a final incremental run at cutover.",
      },
      {
        title: "A DMS validation check before cutover",
        explanation: "Prerequisites: a running full load plus CDC task with validation enabled. Step 1: check that every table has finished its full load. Step 2: read validation state and counts per table. Step 3: confirm CDC latency is low in the CloudWatch metrics CDCLatencySource and CDCLatencyTarget. Expected evidence: all tables show validated with zero failed records. If any table shows mismatches, fix and revalidate before cutover; do not proceed.",
        code: {
          lang: "bash",
          code: "aws dms describe-table-statistics \\\n  --replication-task-arn <task-arn> \\\n  --query 'TableStatistics[].[TableName,TableState,ValidationState,ValidationFailedRecords]' \\\n  --output table",
        },
      },
    ],
    cheatSheet: [
      "7 Rs: retire, retain, rehost, relocate, replatform, repurchase, refactor",
      "Servers: Application Migration Service (MGN); databases: DMS; files: DataSync",
      "DMS full load plus CDC keeps the source online until cutover",
      "Engine change: convert schema with DMS Schema Conversion or AWS SCT first",
      "DataSync runs are incremental and can verify data and limit bandwidth",
      "Lower DNS TTLs days before cutover; keep the source for a rollback window",
      "Migration Hub is closed to new customers since 7 Nov 2025; see AWS Transform",
    ],
    quiz: [
      {
        q: "Which AWS service is recommended for lift and shift of whole servers to EC2?",
        options: ["AWS DataSync", "AWS DMS", "AWS Application Migration Service", "AWS Backup"],
        answer: 2,
        why: "MGN replicates server disks continuously and launches them as EC2 instances.",
      },
      {
        q: "Which DMS task type gives the shortest downtime for a busy database?",
        options: ["Full load plus CDC", "Full load only", "CDC only, with no initial copy", "A weekly snapshot"],
        answer: 0,
        why: "The full load copies existing data and CDC keeps the target in sync until cutover.",
      },
      {
        q: "Two app servers both call the same database. How should you plan them?",
        options: ["Move the database first and the apps a year later", "Move them in separate waves months apart", "Retire one of them", "Put them in the same wave"],
        answer: 3,
        why: "Splitting tightly coupled systems across sites adds latency and failure points.",
      },
      {
        q: "What should happen to the source system right after cutover?",
        options: ["Delete it the same day", "Keep it ready for an agreed rollback window", "Convert it into the DR site permanently", "Turn on replication from AWS back to it forever"],
        answer: 1,
        why: "Keeping the source untouched gives you a fast way back if a problem appears.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Choose one of the 7 Rs for each: a CRM you could replace with a SaaS product; a Windows app server you just need off old hardware; a test server nobody has logged into for a year.",
        hint: "Ask: replace, move as is, or switch off?",
        solution: "CRM -> repurchase (move to SaaS)\nWindows app server -> rehost with Application Migration Service\nUnused test server -> retire after confirming no traffic",
      },
      {
        level: "medium",
        task: "Write a cutover checklist for moving a PostgreSQL database with DMS and its app server with MGN.",
        hint: "Split it into before, during and after; include go and no-go checks and rollback.",
        solution: "Before: DNS TTL 60 s; rehearsal done; validation clean\nGo/no-go: CDC latency ~0, smoke tests pass on test instance\nDuring: maintenance page; stop app writes; wait for CDC to drain\n  launch MGN cutover instance; point app to RDS endpoint\n  switch DNS; run smoke tests and compare row counts\nRollback: DNS back to source; source DB was never written to\nAfter: watch errors 24 h; finalize cutover in MGN;\n  stop the DMS task; decommission after 14 days",
      },
      {
        level: "hard",
        task: "Design a migration of a 2 TB SMB file share used during office hours, with less than 30 minutes of downtime, using DataSync. Explain how you prove no files were lost.",
        hint: "Use repeated incremental runs and a final run during a short freeze.",
        solution: "Deploy DataSync agent VM near the share; create SMB and FSx\nfor Windows (or S3) locations and a task with bandwidth limit.\nWeek 1: full copy overnight; daily incremental runs after.\nCutover: set share read-only, run final incremental task\n(minutes, only changes), verify all data on this run,\nremap drive letters or DFS namespace to the new target.\nProof: task report with zero errors and verification passed;\ncompare file counts and total size on both sides.\nRollback: make the old share writable again.",
      },
    ],
    faq: [
      {
        q: "Can I practise a migration without paying much?",
        a: "Yes. Use a small virtual machine on your laptop as the source server and a tiny PostgreSQL database with synthetic data. Keep the replication short, stop the DMS task and terminate instances afterwards. You can also do the planning steps as a design-only exercise.",
      },
      {
        q: "Should I refactor everything while migrating?",
        a: "Usually not. Rehosting first is faster and lower risk; you can modernise afterwards once the workload runs in AWS and you understand it better.",
      },
      {
        q: "What replaced AWS Migration Hub?",
        a: "Migration Hub stopped accepting new customers on 7 November 2025, and AWS points new customers to AWS Transform for similar capabilities. Existing customers can keep using Migration Hub.",
      },
    ],
  },

  "aws-reliability-migration/aws-well-architected-operations": {
    plain: [
      "The AWS Well-Architected Framework is a set of questions and best practices for building systems on AWS. It is organised into six pillars: operational excellence, security, reliability, performance efficiency, cost optimisation and sustainability. A review walks through those questions for one workload, such as the file-processing service.",
      "A review is not an exam. The team sits together, answers honestly about how things work today, and notes where practice falls short. Each gap becomes a risk, marked high or medium. The value is the conversation and the list of risks it produces.",
      "AWS provides the Well-Architected Tool in the console at no charge. You define a workload, pick lenses (the core framework plus extras such as the Serverless Lens), answer the questions and get a list of high risk and medium risk issues with links to guidance.",
      "Risks only matter if someone fixes them. So the last step turns the list into a backlog: ordered by impact and effort, each item with an owner and a date. Save a milestone, then review again in a few months to see what improved.",
    ],
    deepDive: [
      {
        heading: "What each pillar asks",
        body: "Operational excellence asks how you run and improve the workload: observability, runbooks, small reversible changes, learning from incidents. Security asks about identities and least privilege, detection, protecting data in transit and at rest, and incident response. Reliability asks about quotas, network design, change management, backups and recovery testing.\n\nPerformance efficiency asks whether you chose suitable resource types and keep measuring as demand changes. Cost optimisation asks whether you know what you spend, remove waste and match supply to demand. Sustainability asks how you reduce the resources the workload needs, for example by using managed and efficient services and deleting unneeded data.\n\nEach pillar has design principles and a set of questions; each question has best practices you tick when they are in place. Unchecked best practices create the risks.",
        bullets: ["The framework changes over time; use the current version in the tool", "Some best practices are not relevant; mark the question not applicable with a reason", "Pillars trade off: more reliability often costs more"],
      },
      {
        heading: "Running the review",
        body: "Prepare: agree the scope (one workload, its Regions and accounts), invite the people who build and run it, and gather diagrams, dashboards, IaC and recent incident reports. Plan two to four hours, or split by pillar over several short sessions.\n\nIn the tool, create the workload, choose the environment (production or pre-production) and apply lenses. For each question, discuss what is actually true and tick only best practices you can show evidence for. Add notes with the evidence or the reason something is missing. Questions left with key practices missing are flagged as high or medium risk.\n\nWhen finished, the tool shows a risk summary per pillar and an improvement plan with links to guidance. Save a milestone to freeze this state. You can share a workload with other accounts, and profiles can tailor which questions are prioritised for your business goals.",
        visual: {
          type: "sequence",
          title: "Who does what in a review",
          actors: ["Facilitator", "Workload team", "Well-Architected Tool"],
          messages: [
            { from: 0, to: 2, label: "Define workload, Regions and lenses" },
            { from: 0, to: 1, label: "Ask each pillar's questions" },
            { from: 1, to: 0, label: "Answer with evidence: dashboards, IaC, runbooks" },
            { from: 0, to: 2, label: "Tick practices in place, add notes" },
            { from: 2, to: 0, label: "High and medium risk issues, improvement plan" },
            { from: 0, to: 2, label: "Save milestone" },
          ],
        },
      },
      {
        heading: "From risks to a prioritised backlog",
        body: "A review can produce dozens of risks. Turn them into a short backlog. For each risk write the problem in one sentence, the business impact if it bites, the fix, a rough effort (small, medium, large) and an owner.\n\nOrder by impact first: high risk issues that could cause data loss, security breach or long outages come before everything else. Within the same impact, do small fixes first; quick wins build momentum. Group related risks with one fix: one change to a shared IaC module may close several. Put the top five to ten items into the team's normal planning, not a separate list nobody reads.\n\nFor the file-processing service, typical high risks are no tested restore, no alarm on queue age, and broad IAM permissions on the worker. Typical medium risks are missing log retention and no cost anomaly monitor.",
        bullets: ["Impact first, then effort", "One owner and a date per item", "Track items in the team's normal backlog", "Link each item back to the question in the tool"],
      },
      {
        heading: "Keeping it going",
        body: "Schedule the next review when you save the milestone: every six to twelve months, and after major changes such as a new Region, a new data store or a big traffic increase. Compare milestones to show progress: risks closed, risks added, and pillars that improved.\n\nMake parts of the review automatic. Many best practices can be checked continuously with Security Hub CSPM controls, AWS Config rules, Trusted Advisor checks and budgets. When a practice is checked automatically, the review becomes a check that the automation still runs.\n\nAlso feed incidents into the next review. Every postmortem action that relates to a pillar question is evidence that the question needs another look.",
        bullets: ["Next review date set at each milestone", "Re-review after major architecture changes", "Automate checks where possible", "Use incident reports as review input"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Sorting risks into a backlog",
        columns: [
          { title: "Do now", points: ["High risk, small effort", "No restore test: run a PITR drill", "No queue-age alarm: add one", "Owner this sprint"] },
          { title: "Plan next", points: ["High risk, larger effort", "Worker role too broad: split permissions", "No second-Region backups", "Owner and target month"] },
          { title: "Backlog", points: ["Medium risk", "Log retention not set", "No anomaly monitor", "Review at next milestone"] },
        ],
      },
    ],
    examples: [
      {
        title: "A short review of the file-processing service",
        explanation: "Step 1: create a workload named file-processing-lab, environment pre-production, lens Well-Architected Framework plus the Serverless Lens. Step 2: in reliability, the team cannot show a tested restore, so the backup question stays unchecked: high risk. Step 3: in security, the worker role has s3:* on all buckets: high risk. Step 4: in operational excellence, there is no alarm on queue age: medium risk. Step 5: in cost optimisation, log groups never expire: medium risk. Step 6: order the backlog: worker permissions and restore drill first, then alarm and retention. Step 7: save a milestone named review-2026-12.",
      },
      {
        title: "Reading risks and saving a milestone from the CLI",
        explanation: "The console is easiest for answering questions, but the CLI is handy for reporting. Prerequisites: a workload already created in the tool and permission to use the wellarchitected API. The commands list your workloads, show the improvement items for one pillar, and save a milestone after the review. Expected evidence: a list of questions with risk HIGH or MEDIUM, and a new milestone number.",
        code: {
          lang: "bash",
          code: "aws wellarchitected list-workloads \\\n  --query 'WorkloadSummaries[].[WorkloadName,WorkloadId,RiskCounts]'\n\naws wellarchitected list-lens-review-improvements \\\n  --workload-id <workload-id> --lens-alias wellarchitected \\\n  --pillar-id reliability \\\n  --query 'ImprovementSummaries[].[QuestionTitle,Risk]' --output table\n\naws wellarchitected create-milestone \\\n  --workload-id <workload-id> --milestone-name review-2026-12",
        },
      },
    ],
    cheatSheet: [
      "Six pillars: operational excellence, security, reliability, performance, cost, sustainability",
      "The Well-Architected Tool is free in the AWS console",
      "HRI = high risk issue; MRI = medium risk issue",
      "Lenses add questions, such as the Serverless Lens",
      "Tick a best practice only when you can show evidence",
      "Backlog order: impact first, then effort; one owner per item",
      "Save a milestone after each review and set the next date",
    ],
    quiz: [
      {
        q: "Which of these is not one of the six Well-Architected pillars?",
        options: ["Sustainability", "Reliability", "Scalability", "Cost optimisation"],
        answer: 2,
        why: "Scalability is covered within other pillars; the six are operational excellence, security, reliability, performance efficiency, cost optimisation and sustainability.",
      },
      {
        q: "What is the main purpose of a Well-Architected review?",
        options: ["To find risks and agree improvements with the team", "To pass an AWS certification", "To get a discount from AWS", "To grade engineers on their work"],
        answer: 0,
        why: "It is a collaborative check that produces risks and a plan, not a test of people.",
      },
      {
        q: "A review found 40 risks. What should happen next?",
        options: ["Fix all 40 before the next release", "Ignore medium risks permanently", "Close the workload in the tool", "Prioritise by impact and effort, assign owners and plan the top items"],
        answer: 3,
        why: "A short, owned, ordered backlog gets fixed; a long unordered list does not.",
      },
      {
        q: "What lets you compare today's review with one done six months ago?",
        options: ["A lens", "A milestone", "A profile", "A cost allocation tag"],
        answer: 1,
        why: "Milestones save a snapshot of answers and risks for later comparison.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each pillar, write one question you would ask about the file-processing service.",
        hint: "Think about what could hurt users, data or the bill.",
        solution: "Ops: How do we know the queue is backing up?\nSecurity: Does the worker role have only the S3 actions it needs?\nReliability: When did we last restore the results table?\nPerformance: Is Lambda memory sized from measurements?\nCost: Which tag shows this service's monthly spend?\nSustainability: Do we delete uploads we no longer need?",
      },
      {
        level: "medium",
        task: "Create a workload in the Well-Architected Tool for your lab, answer the reliability pillar, and save a milestone.",
        hint: "Use the console; it is free. Choose pre-production as the environment.",
        solution: "Console: AWS Well-Architected Tool > Define workload\nName file-processing-lab, environment pre-production,\nRegion of your lab, lens: Well-Architected Framework\nAnswer reliability questions; tick only evidenced practices\nReview the improvement plan for HRIs and MRIs\nSave milestone review-1\nEvidence: risk counts per pillar and a milestone in the list",
      },
      {
        level: "hard",
        task: "Turn these review risks into an ordered backlog with effort and owner: no restore test; worker role has s3:*; no queue-age alarm; logs never expire; no anomaly monitor; single-AZ NAT gateway in production.",
        hint: "Score impact high or medium and effort small, medium or large; order by impact, then effort.",
        solution: "1 Worker role s3:* | High | S | security owner | this sprint\n2 No restore test | High | M | platform owner | this sprint\n3 Single-AZ NAT in prod | High | M | network owner | next sprint\n4 No queue-age alarm | Medium | S | on-call owner | next sprint\n5 Logs never expire | Medium | S | platform owner | next sprint\n6 No anomaly monitor | Medium | S | FinOps owner | next sprint\nNext review: after items 1-3 close, or in 6 months",
      },
    ],
    faq: [
      {
        q: "Does a Well-Architected review cost anything?",
        a: "The Well-Architected Tool has no charge. The cost is the team's time, plus any improvements you decide to make.",
      },
      {
        q: "Do I need an AWS partner to run a review?",
        a: "No. Teams can run reviews themselves with the tool. Partners and AWS solutions architects can facilitate one if you want an outside view.",
      },
      {
        q: "How long does a review take?",
        a: "For one workload, usually a few hours across one or more sessions. Splitting by pillar keeps sessions short and lets the right people join each one.",
      },
    ],
  },
};

export default extra;
