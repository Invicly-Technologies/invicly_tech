import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-storage-data/azure-blob-files-disks": {
    plain: [
      "Most apps need to keep files somewhere: photos people upload, reports, backups or a database's data. Azure gives you three main places. Blob Storage holds files as objects that you read and write over HTTPS, a bit like a huge online drive with an API. Azure Files gives you a shared network folder that many servers can mount at once. A managed disk is a virtual hard drive attached to one VM.",
      "Blob Storage and Azure Files live inside a storage account. When you create one, you choose redundancy, which means how many copies Azure keeps and where. LRS keeps three copies in one data centre. ZRS spreads them across three availability zones in a region. GRS and GZRS add a copy in a second region, for when a whole region has a disaster.",
      "Blobs also have an access tier. Hot is for data you read often: storage costs more, reading costs less. Cool, Cold and Archive are cheaper to store and dearer to read, and Archive is offline until you bring the blob back, which can take hours. Lifecycle rules move blobs between tiers by age, so you do not have to.",
      "Mistakes happen, so turn on protection early. Versioning keeps the old copy whenever a blob is overwritten. Soft delete keeps deleted blobs and containers for a number of days you choose. And instead of handing out the account key, give each app or person a role on just the container they need.",
      "Cost note: storage is cheap for small labs, but it is not free outside the free account allowance. For a no-cost option, run Azurite, Microsoft's local storage emulator, and point the Azure CLI or SDK at it.",
    ],
    deepDive: [
      {
        heading: "Access tiers and what they really cost",
        body: "Each tier trades storage price against access price. Hot has the highest storage price and the lowest read and write charges. Cool suits data kept at least 30 days and read occasionally. Cold suits data kept at least 90 days and read rarely. Archive is the cheapest to store, needs at least 180 days, and is offline: you must rehydrate a blob to Hot, Cool or Cold before reading it. Standard priority rehydration can take up to 15 hours; high priority is faster and dearer.\n\nThe minimum periods matter because removing or moving a blob early triggers an early deletion charge for the remaining days. So a temporary file that lives two days belongs in Hot, even though Cool looks cheaper per GB. Set the default tier on the account, usually Hot, and let lifecycle rules move older data down.",
        visual: {
          type: "flow",
          title: "A log blob's life under a lifecycle rule",
          steps: [
            { label: "Day 0: Hot", detail: "Written and read by dashboards." },
            { label: "Day 30: Cool", detail: "Read occasionally for incidents." },
            { label: "Day 90: Cold", detail: "Kept for audits, rarely read." },
            { label: "Day 180: Archive", detail: "Offline; rehydrate before reading." },
            { label: "Day 365: Delete", detail: "Retention period ends." },
          ],
        },
      },
      {
        heading: "Choosing redundancy",
        body: "Redundancy protects against hardware and site failures, not against people. LRS is the cheapest and survives disk and rack failures in one data centre. ZRS keeps copies in three zones, so a zone outage does not stop reads or writes; it is a good default for production in regions with zones. GRS and GZRS copy data asynchronously to the paired region. That copy may be a few minutes behind, and you normally cannot read it unless you choose RA-GRS or RA-GZRS, which add a read-only secondary endpoint.\n\nIf the primary region fails, you can start a customer-managed failover so the secondary becomes primary. Because replication is asynchronous, the latest writes may be lost. Not every option is available for every account type or region, and premium accounts support fewer of them, so check before you design around one.",
        bullets: ["LRS: one data centre, lowest cost", "ZRS: survives a zone outage", "GRS or GZRS: survives a regional disaster", "RA- variants: read the secondary at any time", "Failover can lose the most recent writes"],
      },
      {
        heading: "Scoped access without account keys",
        body: "The account key is a master password for the whole account. Prefer Microsoft Entra ID. Assign data roles, such as Storage Blob Data Reader or Storage Blob Data Contributor, at the narrowest scope that works, often a single container. Note that Owner or Contributor on the account manages the resource but does not by itself grant reading blobs with Entra sign-in.\n\nWhen an outside client needs short-term access, such as a browser uploading one file, issue a user delegation SAS. It is a signed URL with permissions and an expiry, signed with a key obtained through Entra ID rather than the account key, and it can last at most seven days. Once nothing depends on keys, set allowSharedKeyAccess to false so account keys and account SAS stop working entirely.",
        visual: {
          type: "sequence",
          title: "Issuing a user delegation SAS for one upload",
          actors: ["Browser", "API", "Microsoft Entra ID", "Blob Storage"],
          messages: [
            { from: 0, to: 1, label: "Ask to upload photo.jpg" },
            { from: 1, to: 2, label: "Managed identity gets a storage token" },
            { from: 1, to: 3, label: "Get user delegation key" },
            { from: 1, to: 0, label: "SAS URL: write only, 15 minutes" },
            { from: 0, to: 3, label: "PUT photo.jpg using the SAS URL" },
          ],
        },
      },
      {
        heading: "Versioning, soft delete and restore",
        body: "Blob versioning automatically keeps the previous version whenever a blob is overwritten or deleted. Each version has a version ID, and you can read, copy back or delete it. Blob soft delete keeps deleted blobs and snapshots for 1 to 365 days; container soft delete does the same for whole containers. Together they cover the common accidents: overwrite, delete and dropped container.\n\nFor bigger mistakes, point-in-time restore can roll a set of block blobs back to an earlier time. It needs versioning, change feed and soft delete turned on, and the restore window must be shorter than the soft delete period. Azure Files has share snapshots and share soft delete, and managed disks have snapshots and Azure Backup. Remember that every version you keep is billed, so pair versioning with a lifecycle rule that deletes old versions.",
        bullets: ["Versioning: recover from overwrites", "Blob soft delete: recover deleted blobs", "Container soft delete: recover deleted containers", "Point-in-time restore: roll back many block blobs", "Lifecycle rule to expire old versions"],
      },
      {
        heading: "When Azure Files or a disk is the right answer",
        body: "Choose Azure Files when software expects a normal file path and several machines must share it: a legacy app that writes to a network drive, shared configuration, or a lift-and-shift of a Windows file server. SMB shares work from Windows, Linux and macOS, and NFS shares are available on the premium (SSD) file tier for Linux clients. Azure File Sync can cache a share on an on-premises Windows server.\n\nChoose a managed disk when one VM needs a fast block device, such as a self-managed database or a build server. Disk performance depends on the type and, for Premium SSD, on the size, so a bigger disk can be faster. Premium SSD v2 and Ultra Disk let you set IOPS and throughput directly. If an app can use HTTPS objects instead, Blob Storage usually scales further and costs less.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Layers of protection for blob data",
        layers: [
          { label: "Access control", detail: "Entra data roles, no shared keys, no public access." },
          { label: "Soft delete", detail: "Deleted blobs and containers kept for N days." },
          { label: "Versioning", detail: "Previous versions kept on every overwrite." },
          { label: "Point-in-time restore", detail: "Roll block blobs back to a moment in time." },
          { label: "Redundancy", detail: "Copies across zones or regions for hardware and site loss." },
        ],
      },
    ],
    examples: [
      {
        title: "Recover a blob someone overwrote",
        explanation: "Prerequisites: the lab storage account and the Storage Blob Data Contributor role on it. Step 1: turn on versioning and 14-day soft delete. Step 2: upload report.csv, then upload a different file under the same name. Step 3: list versions; you should see two. Step 4: download the older version by its version ID and upload it again as the current blob. Evidence: the current content matches the original. Cleanup: delete the resource group, or for Azurite, stop the emulator.",
        code: {
          lang: "bash",
          code: "SA=stcontosolab01; RG=rg-lab-data\naz storage account blob-service-properties update -n $SA -g $RG \\\n  --enable-versioning true --enable-delete-retention true --delete-retention-days 14 \\\n  --enable-container-delete-retention true --container-delete-retention-days 14\naz storage blob upload --account-name $SA -c uploads -n report.csv -f v1.csv --auth-mode login\naz storage blob upload --account-name $SA -c uploads -n report.csv -f v2.csv --overwrite --auth-mode login\naz storage blob list --account-name $SA -c uploads --include v --auth-mode login \\\n  --query \"[?name=='report.csv'].{v:versionId,current:isCurrentVersion}\" -o table\naz storage blob download --account-name $SA -c uploads -n report.csv \\\n  --version-id <older-version-id> -f restored.csv --auth-mode login\naz storage blob upload --account-name $SA -c uploads -n report.csv -f restored.csv --overwrite --auth-mode login",
        },
      },
      {
        title: "A lifecycle rule for logs and old versions",
        explanation: "Goal: logs under uploads/logs/ move to Cool after 30 days, Archive after 180, and are deleted after 365; old versions are deleted after 90 days. Step 1: write the policy JSON. Note that prefixMatch starts with the container name. Step 2: apply it. Step 3: show it back. Evidence: the policy appears on the account. Rules run about once a day, so changes may take up to 24 hours or more to act. Rollback: delete the policy with az storage account management-policy delete.",
        code: {
          lang: "json",
          code: "{\n  \"rules\": [{\n    \"name\": \"age-out-logs\", \"enabled\": true, \"type\": \"Lifecycle\",\n    \"definition\": {\n      \"filters\": { \"blobTypes\": [\"blockBlob\"], \"prefixMatch\": [\"uploads/logs/\"] },\n      \"actions\": {\n        \"baseBlob\": {\n          \"tierToCool\": { \"daysAfterModificationGreaterThan\": 30 },\n          \"tierToArchive\": { \"daysAfterModificationGreaterThan\": 180 },\n          \"delete\": { \"daysAfterModificationGreaterThan\": 365 } },\n        \"version\": { \"delete\": { \"daysAfterCreationGreaterThan\": 90 } }\n      } } }]\n}",
        },
      },
    ],
    cheatSheet: [
      "Minimum storage periods: Cool 30 days, Cold 90 days, Archive 180 days",
      "Archive is offline; standard rehydration can take up to 15 hours",
      "ZRS for zone outages, GZRS for regional disasters, RA- to read the secondary",
      "Use --auth-mode login with the CLI to sign in with Entra ID instead of keys",
      "User delegation SAS: signed via Entra ID, maximum lifetime 7 days",
      "Lifecycle prefixMatch includes the container name, for example uploads/logs/",
      "Local emulator: Azurite, connection string UseDevelopmentStorage=true",
    ],
    quiz: [
      {
        q: "A file is stored for 2 days and read 50 times. Which tier is usually cheapest overall?",
        options: ["Hot", "Cool", "Cold", "Archive"],
        answer: 0,
        why: "Cool and colder tiers add early deletion charges and higher read costs that outweigh the storage saving.",
      },
      {
        q: "Which redundancy keeps data available during a single availability zone outage, inside one region?",
        options: ["LRS", "GRS", "ZRS", "LRS with versioning"],
        answer: 2,
        why: "ZRS stores copies in three zones of the region.",
      },
      {
        q: "A user has Contributor on the storage account but gets 403 reading a blob with --auth-mode login. Why?",
        options: ["The blob is archived", "Contributor manages the resource but does not grant blob data access", "Shared keys are enabled", "The account uses ZRS"],
        answer: 1,
        why: "Entra data access needs a data role such as Storage Blob Data Reader.",
      },
      {
        q: "Which feature lets you get back the previous content of an overwritten blob?",
        options: ["Container soft delete", "Geo-redundancy", "Lifecycle management", "Blob versioning"],
        answer: 3,
        why: "Versioning keeps the prior version every time a blob is overwritten.",
      },
      {
        q: "Several Linux VMs must share one folder through a normal file path. Which service fits?",
        options: ["Azure Files", "A managed disk on each VM", "Blob Archive tier", "Queue Storage"],
        answer: 0,
        why: "Azure Files provides a shared SMB or NFS file system that many clients can mount.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Show the redundancy, default access tier and shared key setting of your storage account.",
        hint: "az storage account show with a --query for sku.name, accessTier and allowSharedKeyAccess.",
        solution: "az storage account show -n stcontosolab01 -g rg-lab-data \\\n  --query \"{sku:sku.name, tier:accessTier, sharedKey:allowSharedKeyAccess}\" -o table",
      },
      {
        level: "medium",
        task: "Grant a managed identity read-only access to the uploads container only, then create a 15-minute read SAS for one blob without using the account key.",
        hint: "Scope the role assignment to the container resource ID; use generate-sas with --as-user.",
        solution: "SCOPE=$(az storage account show -n stcontosolab01 -g rg-lab-data --query id -o tsv)/blobServices/default/containers/uploads\naz role assignment create --assignee <principal-id> \\\n  --role \"Storage Blob Data Reader\" --scope $SCOPE\nEXP=$(date -u -d '+15 minutes' +%Y-%m-%dT%H:%MZ)\naz storage blob generate-sas --account-name stcontosolab01 -c uploads -n hello.txt \\\n  --permissions r --expiry $EXP --auth-mode login --as-user --full-uri",
      },
      {
        level: "hard",
        task: "Design storage for the sample app: user uploads (read often for a month, then rarely, kept 2 years), nightly database dumps (kept 35 days) and a shared config folder for three VMs. Give service, redundancy, tier and protection for each.",
        hint: "Think about read pattern, minimum tier periods, and what a mistaken delete would cost.",
        solution: "Uploads: Blob, ZRS (or GZRS if regional DR is required), Hot,\n  lifecycle to Cool at 30 days and Cold at 90, delete at 730;\n  versioning plus 14-day soft delete; API identity has Blob Data Contributor on the container.\nDumps: Blob, separate container, Cool from upload (kept over 30 days),\n  delete at 35 days; soft delete 7 days; consider immutability for ransomware protection.\nConfig: Azure Files SMB or NFS share, ZRS, share snapshots daily,\n  share soft delete on; mounted read-only by the app VMs.",
      },
    ],
    faq: [
      { q: "What is the difference between Blob Storage and Azure Files?", a: "Blob Storage stores objects you reach over HTTPS with an API or SDK. Azure Files gives a shared folder that operating systems mount over SMB or NFS, so existing apps can use normal file paths." },
      { q: "Is geo-redundant storage a backup?", a: "No. It protects against losing a region, but deletes and overwrites are replicated too. Use versioning, soft delete or Azure Backup for that." },
      { q: "Can I test Blob Storage without an Azure subscription?", a: "Yes. Azurite emulates Blob, Queue and Table storage locally, and the CLI and SDKs can connect to it with UseDevelopmentStorage=true." },
      { q: "How long does it take to read a blob from Archive?", a: "You must rehydrate it first. Standard priority can take up to 15 hours; high priority is usually much faster for smaller blobs but costs more." },
    ],
  },

  "azure-storage-data/azure-relational-data": {
    plain: [
      "A relational database keeps data in tables with rows and columns and lets you join them with SQL. On Azure you do not have to install or patch the database server yourself. Azure SQL Database runs Microsoft's SQL Server engine as a service, and Azure Database for PostgreSQL flexible server runs open-source PostgreSQL as a service.",
      "Choosing between them is mostly about the engine. If your team knows SQL Server, uses T-SQL or runs .NET apps that already target it, Azure SQL is the natural choice. If you want open-source PostgreSQL, its extensions, or the same database you run locally, choose the flexible server. Both scale up, back themselves up and can keep a standby copy.",
      "Apps should sign in without a stored password. With Microsoft Entra authentication, the app's managed identity asks Entra ID for a short-lived token and uses it as the password. You create a database user for that identity and grant it only the permissions it needs.",
      "Two habits keep databases healthy. First, reuse connections through a pool, because opening a connection is slow and servers allow only so many. Second, practise restore. Azure keeps backups automatically, and point-in-time restore can bring a database back to how it was, say, five minutes before a bad delete.",
      "Cost note: both services are paid. Azure SQL Database has a free offer for a small number of serverless databases with a monthly allowance, and new Azure accounts get limited hours of a small PostgreSQL Burstable server. For a free local alternative, run PostgreSQL in Docker and do the same exercises against it.",
    ],
    deepDive: [
      {
        heading: "Choosing a service and tier",
        body: "Azure SQL Database uses the vCore model, where you choose service tier, hardware and number of vCores, or the older DTU model with bundled sizes. General Purpose suits most apps. Business Critical uses local SSD and built-in replicas for low latency and fast failover. Hyperscale grows storage up to very large sizes and adds fast scaling and restores. The serverless compute option scales vCores automatically and can auto-pause when idle, which suits dev databases.\n\nPostgreSQL flexible server has three compute tiers. Burstable is cheap and fine for dev and light apps but has no high availability or built-in PgBouncer. General Purpose suits most production apps. Memory Optimized suits large working sets. You choose a PostgreSQL major version and storage size; storage can grow but not shrink.",
        visual: {
          type: "tree",
          title: "Tiers at a glance",
          root: "Managed relational on Azure",
          children: [
            { label: "Azure SQL Database (vCore)", children: ["General Purpose", "Business Critical", "Hyperscale", "Serverless compute option"] },
            { label: "PostgreSQL flexible server", children: ["Burstable: dev, no HA", "General Purpose", "Memory Optimized"] },
          ],
        },
      },
      {
        heading: "Setting up Microsoft Entra authentication",
        body: "Start by making an Entra user or group the database administrator. Then connect as that admin, using a token instead of a password, and create a database user for each app identity. In Azure SQL you run CREATE USER [id-api] FROM EXTERNAL PROVIDER and add it to roles such as db_datareader and db_datawriter. In PostgreSQL you connect to the postgres database and run SELECT * FROM pgaadauth_create_principal('id-api', false, false), then GRANT the privileges the app needs in its own database.\n\nIn code, DefaultAzureCredential finds the managed identity in Azure and your developer sign-in on your laptop. The token audience differs: https://database.windows.net/.default for Azure SQL and https://ossrdbms-aad.database.windows.net/.default for PostgreSQL. Once every client uses Entra ID, you can turn password authentication off.",
        bullets: ["Make an Entra group the database admin, not one person", "One database user per app identity", "Grant least privilege: read, write, no DDL for the app", "Turn off password auth when nothing needs it"],
      },
      {
        heading: "Transactions, pooling and retries",
        body: "Transactions work as they do anywhere: group related writes, commit once, keep them short. What changes in the cloud is the connection. Opening a TLS connection and signing in takes tens of milliseconds, and every server has a maximum connection count that grows with its size. So each app instance keeps a pool, and the total is instances times pool size. With ten Container App replicas and a pool of 20, you need room for 200 connections.\n\nPostgreSQL flexible server has PgBouncer built in on port 6432 for General Purpose and Memory Optimized tiers. By default it runs in transaction pooling mode, so session state such as SET commands or session-level advisory locks does not carry across transactions. Finally, expect brief disconnects during failover or maintenance. Use the driver's retry options or your own retry with backoff for transient errors, and make retried writes safe to repeat.",
        visual: {
          type: "flow",
          title: "From many app replicas to few server connections",
          steps: [
            { label: "App replicas", detail: "10 replicas, each with a pool of 20." },
            { label: "PgBouncer on 6432", detail: "Accepts up to 200 client connections." },
            { label: "Server connections", detail: "Shares about 40 real connections." },
            { label: "PostgreSQL", detail: "Stays well under max_connections." },
          ],
        },
      },
      {
        heading: "High availability and failover",
        body: "High availability keeps a standby ready so the database survives a server or zone failure. In PostgreSQL flexible server you enable it on General Purpose or Memory Optimized tiers, either zone-redundant, with the standby in another availability zone, or same-zone. Changes replicate synchronously, so a committed transaction is not lost, and failover usually completes in about one to two minutes. The server name stays the same; connections drop and must reconnect.\n\nAzure SQL Database has high availability built in. Business Critical and Hyperscale keep replicas, and General Purpose can be made zone-redundant in supported regions. HA protects against infrastructure failure, not against a bad UPDATE, which replicates to the standby instantly. That is what point-in-time restore is for.",
        bullets: ["HA: survive server or zone failure, minutes of downtime", "Standby is synchronous, no committed data lost", "Apps must reconnect and retry", "HA does not undo human or app errors"],
      },
      {
        heading: "Backups and point-in-time restore",
        body: "Both services back up automatically. Azure SQL takes full, differential and frequent log backups and keeps them for 1 to 35 days, 7 by default; long-term retention can keep weekly, monthly or yearly copies for years. PostgreSQL flexible server takes daily snapshots plus write-ahead log backups and keeps them for 7 to 35 days, with an optional geo-redundant backup chosen when the server is created.\n\nPoint-in-time restore never overwrites the live database. Azure SQL creates a new database on the same logical server; PostgreSQL creates a new server. You then either repoint the app at the restored copy or copy the lost rows back. Write the restore steps down and time a drill: restore duration grows with database size and log volume, and that time is part of your recovery time objective.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "What protects you from what",
        columns: [
          { title: "High availability", points: ["Server or zone failure", "Automatic failover", "Minutes of downtime", "Does not undo bad writes"] },
          { title: "Point-in-time restore", points: ["Bad delete or update, bad migration", "Manual, creates a new database", "Restore time grows with size", "Within backup retention, up to 35 days"] },
          { title: "Geo-backup or geo-replica", points: ["Loss of a whole region", "Restore or fail over to another region", "May lose recent writes", "Costs more storage or a second server"] },
        ],
      },
    ],
    examples: [
      {
        title: "A PostgreSQL server that only accepts Entra sign-in",
        explanation: "Prerequisites: a lab resource group with a budget, your Entra object ID and a managed identity called id-api. Step 1: create a Burstable server with Entra auth on and password auth off, with you as admin. Step 2: get a token and connect with psql as yourself. Step 3: create the principal for id-api and grant it rights. Evidence: the app's connection prints current_user as id-api. Cleanup: delete the resource group. Free alternative: run postgres:16 in Docker and practise the GRANT part.",
        code: {
          lang: "bash",
          code: "az postgres flexible-server create -g rg-lab-data -n pg-contoso-lab -l westeurope \\\n  --tier Burstable --sku-name Standard_B1ms --version 16 \\\n  --microsoft-entra-auth Enabled --password-auth Disabled \\\n  --admin-object-id <your-object-id> --admin-display-name you@contoso.com --admin-type User \\\n  --public-access <your-ip>\naz postgres flexible-server db create -g rg-lab-data -s pg-contoso-lab -d appdb\nexport PGPASSWORD=$(az account get-access-token \\\n  --resource-type oss-rdbms --query accessToken -o tsv)\npsql \"host=pg-contoso-lab.postgres.database.azure.com dbname=postgres user=you@contoso.com sslmode=require\" \\\n  -c \"select * from pgaadauth_create_principal('id-api', false, false);\"\npsql \"host=pg-contoso-lab.postgres.database.azure.com dbname=appdb user=you@contoso.com sslmode=require\" \\\n  -c \"grant select, insert, update, delete on all tables in schema public to \\\"id-api\\\";\"",
        },
      },
      {
        title: "Restore drill after a bad DELETE in Azure SQL",
        explanation: "Scenario: at 09:14 UTC a script deleted all rows from orders. Step 1: note the time just before the mistake, 09:13. Step 2: restore the database to that time under a new name. Step 3: check row counts in the restored copy. Step 4: copy the missing rows back, or repoint the app if the whole database is wrong. Evidence: the restored database shows the expected count. Cleanup: drop the restored copy when done, because it is billed.",
        code: {
          lang: "bash",
          code: "az sql db restore -g rg-lab-data -s sql-contoso-lab -n appdb \\\n  --dest-name appdb-restore-0913 --time \"2026-11-30T09:13:00Z\"\naz sql db show -g rg-lab-data -s sql-contoso-lab -n appdb-restore-0913 \\\n  --query \"{status:status, created:creationDate}\" -o table\n# then in the restored database:\n#   SELECT COUNT(*) FROM orders;\n# copy rows back, verify, and finally:\naz sql db delete -g rg-lab-data -s sql-contoso-lab -n appdb-restore-0913 --yes",
        },
      },
    ],
    cheatSheet: [
      "Token audience: Azure SQL https://database.windows.net/.default",
      "Token audience: PostgreSQL https://ossrdbms-aad.database.windows.net/.default",
      "Azure SQL Entra user: CREATE USER [id-api] FROM EXTERNAL PROVIDER",
      "PostgreSQL Entra user: SELECT * FROM pgaadauth_create_principal('id-api', false, false)",
      "Built-in PgBouncer: port 6432, not on Burstable tier",
      "Backup retention: 1 to 35 days (SQL) or 7 to 35 days (PostgreSQL); 7 is the default",
      "Point-in-time restore always creates a new database or server",
      "Total connections = app instances x pool size; size the server for it",
    ],
    quiz: [
      {
        q: "An engineer runs UPDATE without WHERE on a zone-redundant database. What recovers the data?",
        options: ["Automatic HA failover", "Point-in-time restore to just before the update", "Scaling up the server", "Geo-redundant storage on a blob account"],
        answer: 1,
        why: "The bad write replicates to the standby; only a restore to an earlier time brings the rows back.",
      },
      {
        q: "Twelve replicas each keep a pool of 25 connections. How many connections must the database accept?",
        options: ["25", "37", "120", "300"],
        answer: 3,
        why: "12 x 25 = 300; size the server or add PgBouncer.",
      },
      {
        q: "Which PostgreSQL compute tier does not support high availability?",
        options: ["Burstable", "General Purpose", "Memory Optimized", "All support it"],
        answer: 0,
        why: "HA and built-in PgBouncer need General Purpose or Memory Optimized.",
      },
      {
        q: "What does an app use as the password with Entra authentication?",
        options: ["The account key", "A client secret in app settings", "A short-lived access token from Entra ID", "The admin password"],
        answer: 2,
        why: "The managed identity gets a token for the database audience and passes it as the password.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Show the tier, version, HA mode and backup retention of your PostgreSQL flexible server.",
        hint: "az postgres flexible-server show with --query on sku, version, highAvailability and backup.",
        solution: "az postgres flexible-server show -g rg-lab-data -n pg-contoso-lab \\\n  --query \"{tier:sku.tier, sku:sku.name, version:version, ha:highAvailability.mode, days:backup.backupRetentionDays}\" -o table",
      },
      {
        level: "medium",
        task: "Turn on the built-in PgBouncer for a General Purpose server and connect through it.",
        hint: "It is a server parameter called pgbouncer.enabled; the port is 6432.",
        solution: "az postgres flexible-server parameter set -g rg-lab-data -s pg-contoso-gp \\\n  --name pgbouncer.enabled --value true\nexport PGPASSWORD=$(az account get-access-token --resource-type oss-rdbms --query accessToken -o tsv)\npsql \"host=pg-contoso-gp.postgres.database.azure.com port=6432 dbname=appdb user=you@contoso.com sslmode=require\" \\\n  -c \"select 1;\"",
      },
      {
        level: "hard",
        task: "Run a timed PostgreSQL restore drill: create a table, insert rows, note the time, delete the rows, restore to the noted time, and record how long the restore took.",
        hint: "Restore creates a new server; time the command with date before and after.",
        solution: "psql ... -c \"create table t(id int); insert into t select generate_series(1,1000);\"\nT=$(date -u +%Y-%m-%dT%H:%M:%SZ); sleep 120\npsql ... -c \"delete from t;\"\nSTART=$(date +%s)\naz postgres flexible-server restore -g rg-lab-data -n pg-contoso-restored \\\n  --source-server pg-contoso-lab --restore-time \"$T\"\necho \"restore took $(( $(date +%s) - START )) s\"\npsql \"host=pg-contoso-restored.postgres.database.azure.com ...\" -c \"select count(*) from t;\"  # 1000\naz postgres flexible-server delete -g rg-lab-data -n pg-contoso-restored --yes",
      },
    ],
    faq: [
      { q: "Should I choose Azure SQL Database or PostgreSQL?", a: "Pick the engine your team and app already know. Both are mature managed services; the bigger costs come from rewriting queries and retraining people." },
      { q: "Does high availability mean I do not need backups?", a: "No. HA copies every change to the standby, including mistakes. Backups and point-in-time restore are what undo bad writes." },
      { q: "Why do I get too many connections errors when I scale out?", a: "Every new app instance opens its own pool. Lower the pool size, add PgBouncer, or use a larger server with a higher connection limit." },
      { q: "Can I use Entra ID on my laptop to connect?", a: "Yes. Sign in with az login, get a token with az account get-access-token, and use it as the password; DefaultAzureCredential does the same in code." },
    ],
  },

  "azure-storage-data/azure-cosmos-and-cache": {
    plain: [
      "Not every piece of data needs tables and joins. Azure Cosmos DB stores JSON documents and is built to answer simple lookups very fast at any size, in one region or many. Instead of renting a server, you buy throughput measured in request units, or RUs. Reading one small document by its id costs about one RU.",
      "Cosmos DB splits data across partitions using a partition key, a property you pick when you create a container, such as customerId. All items with the same key value live together. A good key spreads work evenly and appears in most queries. A bad key piles everything into one partition, which then hits its limit while the others sit idle.",
      "A cache is a small, very fast store that keeps copies of data you read often, so you do not ask the database every time. Redis is the most common cache. On Azure the current managed service is Azure Managed Redis; the older Azure Cache for Redis is being retired, so new projects should start on Managed Redis.",
      "Every cached item should have a time to live, or TTL, after which it disappears. That limits how stale data can get. Cosmos DB also supports TTL on items, which is handy for sessions, carts or temporary tokens that should clean themselves up.",
      "Cost note: Cosmos DB has a free tier for one account per subscription covering a small amount of throughput and storage, plus a serverless mode for spiky dev use. Managed Redis is billed by the hour. For free practice, use the Cosmos DB emulator and run Redis locally in Docker.",
    ],
    deepDive: [
      {
        heading: "Choosing a partition key",
        body: "A container's partition key cannot be changed later without moving the data, so choose it carefully. Look at your most frequent queries and writes. The key should have many distinct values, spread reads and writes evenly, and appear in the WHERE clause of most queries so they hit one partition. For an orders container, customerId is usually good: many customers, and most screens show one customer's orders.\n\nEach logical partition, meaning all items with one key value, is limited to 20 GB. Cosmos DB groups logical partitions onto physical partitions, each serving up to 10,000 RU/s. If one key value is very large or very busy, such as one huge tenant, consider hierarchical partition keys (for example tenantId then userId) or a synthetic key that combines two properties.",
        visual: {
          type: "tree",
          title: "Partition key candidates for an orders container",
          root: "orders",
          children: [
            { label: "Good: /customerId", children: ["Many distinct values", "Matches most queries", "Even writes"] },
            { label: "Poor: /status", children: ["Only a few values", "Hot partition for new orders"] },
            { label: "Poor: /orderDate", children: ["Today's writes all in one partition"] },
            { label: "Large tenants: /tenantId then /customerId", children: ["Hierarchical key", "Lifts the 20 GB per value limit"] },
          ],
        },
      },
      {
        heading: "Estimating and paying for request units",
        body: "Every operation reports its RU charge. A point read of a 1 KB item by id and partition key costs about 1 RU. Writes cost more, roughly 5 RUs or more for a small item, depending on size and indexing. Queries vary a lot: a query inside one partition with a good index is cheap; a query across all partitions costs much more. Read the charge from the response and measure your real operations.\n\nA rough estimate: 500 point reads per second plus 50 writes per second at about 6 RUs each needs around 800 RU/s. You can pay in three ways. Provisioned throughput sets a fixed RU/s. Autoscale lets you set a maximum and scales between 10 percent of it and the maximum, billing for the highest level used each hour. Serverless bills per RU consumed, which suits dev and spiky low traffic. Requests above the limit get HTTP 429 and should be retried after the suggested wait.",
        bullets: ["Point read 1 KB: about 1 RU", "Small write: about 5 RUs or more", "Cross-partition queries cost the most", "HTTP 429 means throttled: back off and retry"],
      },
      {
        heading: "Picking a consistency level",
        body: "Cosmos DB replicates data, and the consistency level decides what a read may see. The account sets a default, and a client can ask for a weaker level per request. Session, the default, gives each client read-your-own-writes and in-order reads, which is what most user-facing apps expect. Strong guarantees every read sees the latest commit, but reads cost about twice the RUs and writes get slower, especially across regions. Bounded staleness allows a fixed lag. Consistent prefix and eventual are the cheapest and fit counters, feeds or analytics where a moment of lag is fine.\n\nAsk one question: what goes wrong if a user reads data a second old? If the answer is nothing serious, Session or weaker is right. Reserve Strong for cases such as balances where a stale read breaks a rule.",
      },
      {
        heading: "Caching with Azure Managed Redis",
        body: "Azure Managed Redis runs Redis Enterprise software as a managed service. You choose a tier by the balance of memory and CPU: Memory Optimized, Balanced, Compute Optimized, or Flash Optimized, which moves colder keys to NVMe storage. High availability, with replicas across zones where available, is on by default and can be turned off only for dev. Clients connect over TLS and can authenticate with Microsoft Entra ID instead of access keys.\n\nMost apps use the cache-aside pattern: read the cache, fall back to the database on a miss, then store the result with a TTL. When data changes, update the database first, then delete the cache key so the next read refills it. Choose TTLs by how stale data may be: seconds for stock levels, minutes for product pages, hours for reference lists. Plan for the cache being empty, for example after a restart, so the database can take the load.",
        visual: {
          type: "cycle",
          title: "Life of a cache key",
          steps: [
            { label: "Miss", detail: "Key absent; app reads the database." },
            { label: "Set with TTL", detail: "SET product:42 value EX 300." },
            { label: "Hits", detail: "Reads served from memory." },
            { label: "Invalidate or expire", detail: "App deletes the key on change, or TTL ends." },
          ],
        },
      },
      {
        heading: "When a relational database fits better",
        body: "Cosmos DB and Redis are excellent at known, key-based access patterns. They are weaker where relational databases shine. If you need joins across many entities, ad hoc reporting queries, strict constraints such as foreign keys and unique rules across the whole dataset, or multi-row transactions that span many customers, PostgreSQL or Azure SQL is usually simpler and cheaper. Cosmos DB transactions only cover items in one logical partition.\n\nA common design uses both: the relational database as the system of record, Redis in front for hot reads, and Cosmos DB only where its strengths matter, such as global low-latency reads, huge write volume or schemaless documents. Start with one database you know well, measure, and add another store when a real need appears, not by default.",
        bullets: ["Joins and ad hoc reports: relational", "Cross-entity transactions: relational", "Key lookups at global scale: Cosmos DB", "Hot reads of slow queries: Redis cache"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Cosmos DB, Managed Redis or a relational database",
        columns: [
          { title: "Cosmos DB", points: ["Durable JSON documents", "Scale by partition and RU/s", "Multi-region writes possible", "Transactions within one partition"] },
          { title: "Azure Managed Redis", points: ["In-memory, very low latency", "Cache, sessions, counters, queues", "Data can be evicted or expire", "Not the system of record"] },
          { title: "PostgreSQL or Azure SQL", points: ["Tables, joins, constraints", "Multi-row ACID transactions", "Ad hoc SQL and reporting", "Scale up first, then read replicas"] },
        ],
      },
    ],
    examples: [
      {
        title: "Design and create a carts container",
        explanation: "Requirement: shopping carts read and written by one customer at a time, gone after 24 hours of inactivity. Step 1: partition key /customerId, because every cart operation knows the customer. Step 2: TTL 86400 seconds on the container, and the app rewrites the cart on each change, which resets its timer. Step 3: estimate 200 reads and 40 writes per second, about 200 + 240 = 440 RU/s, so start with autoscale at 1,000 RU/s maximum. Evidence: the container shows the key and TTL. Cleanup: delete the resource group.",
        code: {
          lang: "bash",
          code: "az cosmosdb create -g rg-lab-data -n cosmos-contoso-lab \\\n  --default-consistency-level Session --enable-free-tier true\naz cosmosdb sql database create -g rg-lab-data -a cosmos-contoso-lab -n shop\naz cosmosdb sql container create -g rg-lab-data -a cosmos-contoso-lab -d shop \\\n  -n carts --partition-key-path /customerId --ttl 86400 --max-throughput 1000\naz cosmosdb sql container show -g rg-lab-data -a cosmos-contoso-lab -d shop -n carts \\\n  --query \"{pk:resource.partitionKey.paths, ttl:resource.defaultTtl}\"",
        },
      },
      {
        title: "Measure what a query really costs",
        explanation: "Goal: see why queries should include the partition key. Prerequisites: the account above, and your identity assigned the Cosmos DB Built-in Data Contributor data-plane role. Step 1: write an item. Step 2: point-read it and print the RU charge. Step 3: run a query without the partition key and print its charge. Evidence: the point read costs about 1 RU, while the cross-partition query costs several times more, and the gap grows with data size.",
        code: {
          lang: "python",
          code: "from azure.cosmos import CosmosClient\nfrom azure.identity import DefaultAzureCredential\n\nclient = CosmosClient(\"https://cosmos-contoso-lab.documents.azure.com:443/\", DefaultAzureCredential())\ncarts = client.get_database_client(\"shop\").get_container_client(\"carts\")\ncharge = lambda: carts.client_connection.last_response_headers[\"x-ms-request-charge\"]\n\ncarts.upsert_item({\"id\": \"cart-1\", \"customerId\": \"c-42\", \"items\": 3})\ncarts.read_item(item=\"cart-1\", partition_key=\"c-42\")\nprint(\"point read RU:\", charge())\nlist(carts.query_items(\"SELECT * FROM c WHERE c.items > 2\", enable_cross_partition_query=True))\nprint(\"cross-partition query RU:\", charge())",
        },
      },
    ],
    cheatSheet: [
      "Point read of a 1 KB item by id and partition key: about 1 RU",
      "Logical partition limit: 20 GB per partition key value",
      "Default consistency is Session; Strong costs more RUs and latency",
      "HTTP 429 from Cosmos DB means throttled; retry after the suggested delay",
      "Cosmos TTL: set defaultTtl on the container, override with ttl on an item",
      "Cache-aside: read cache, miss goes to DB, SET with EX seconds",
      "New Redis work on Azure: Azure Managed Redis, not Azure Cache for Redis",
    ],
    quiz: [
      {
        q: "Which is the best partition key for a container of user profiles read by user id?",
        options: ["/country", "/createdDate", "/userId", "/isActive"],
        answer: 2,
        why: "userId has many distinct values and matches the main lookup.",
      },
      {
        q: "Your app gets HTTP 429 from Cosmos DB at peak times. What does it mean?",
        options: ["The item does not exist", "Requests exceeded the provisioned RU/s", "The partition key is wrong", "The consistency level is too weak"],
        answer: 1,
        why: "429 is throttling; retry with backoff and raise throughput or reduce RU cost.",
      },
      {
        q: "A user edits their profile and immediately reloads it, but sees the old data under eventual consistency. Which level fixes this at the lowest cost?",
        options: ["Strong", "Bounded staleness", "Consistent prefix", "Session"],
        answer: 3,
        why: "Session guarantees read-your-own-writes for that client without the cost of Strong.",
      },
      {
        q: "Product prices change in the database. What should the app do with the cached copy?",
        options: ["Delete the cache key after updating the database", "Nothing; the TTL is enough for prices", "Write the cache first, then the database", "Flush the whole cache"],
        answer: 0,
        why: "Invalidating the key after the write means the next read loads the new price.",
      },
      {
        q: "Finance needs ad hoc reports joining orders, customers and refunds. Which store fits best?",
        options: ["Azure Managed Redis", "A relational database", "Cosmos DB with eventual consistency", "Blob Storage Archive tier"],
        answer: 1,
        why: "Joins and ad hoc SQL are what relational databases do best.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Start Redis locally, set a key with a 60 second TTL and watch it count down and disappear.",
        hint: "docker run redis, then redis-cli SET with EX, and TTL to check.",
        solution: "docker run -d --name redis-lab -p 6379:6379 redis:7\ndocker exec -it redis-lab redis-cli SET product:42 '{\"price\":9.99}' EX 60\ndocker exec -it redis-lab redis-cli TTL product:42     # e.g. 57\n# after a minute:\ndocker exec -it redis-lab redis-cli GET product:42     # (nil)\ndocker rm -f redis-lab",
      },
      {
        level: "medium",
        task: "Estimate RU/s for 1,000 point reads per second of 1 KB items and 100 writes per second at about 7 RUs each, then pick a throughput mode for a workload that is busy only 4 hours a day.",
        hint: "Add reads and writes, then think about which mode avoids paying for the idle hours.",
        solution: "Reads: 1,000 x 1 RU = 1,000 RU/s\nWrites: 100 x 7 RU = 700 RU/s\nPeak need: about 1,700 RU/s, round up to 2,000 for headroom\nMode: autoscale with max 2,000 RU/s.\nIdle hours bill at 10 percent (200 RU/s); busy hours at the level reached.\nServerless is an option only if total traffic is low and spiky.",
      },
      {
        level: "hard",
        task: "Add caching to the sample API's GET /products/{id} with invalidation on PUT, and explain what happens when Redis is down.",
        hint: "Cache-aside on read; delete the key after the database write; treat cache errors as misses.",
        solution: "def get_product(pid):\n    try:\n        if (hit := r.get(f\"product:{pid}\")): return json.loads(hit)\n    except redis.RedisError: pass          # cache down: fall through\n    row = db.fetch_product(pid)\n    try: r.set(f\"product:{pid}\", json.dumps(row), ex=300)\n    except redis.RedisError: pass\n    return row\n\ndef put_product(pid, data):\n    db.update_product(pid, data)            # source of truth first\n    try: r.delete(f\"product:{pid}\")\n    except redis.RedisError: pass          # TTL bounds staleness to 5 min",
      },
    ],
    faq: [
      { q: "Is Cosmos DB the same as MongoDB?", a: "No. Cosmos DB is Microsoft's own database with several APIs. Its NoSQL API is the native one; there is also a MongoDB-compatible offering for apps that already use MongoDB drivers." },
      { q: "What happened to Azure Cache for Redis?", a: "It is being retired in favour of Azure Managed Redis: the Enterprise tiers on 31 March 2027, and Basic, Standard and Premium on 30 September 2028. New projects should use Managed Redis, and existing caches should plan a migration using Microsoft's guides." },
      { q: "Can I change a Cosmos DB partition key later?", a: "Not in place. You create a new container with the new key and copy the data, for example with the container copy feature or change feed." },
      { q: "Can I practise Cosmos DB for free?", a: "Yes. Use the Cosmos DB emulator locally, or the free tier, which gives one account per subscription a small amount of free throughput and storage." },
    ],
  },
};

export default extra;
