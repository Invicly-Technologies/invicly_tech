import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-storage-data/azure-blob-files-disks": {
    summary:
      "Azure offers three main ways to store files and bytes: Blob Storage for objects reached over HTTPS, Azure Files for shared folders mounted over SMB or NFS, and managed disks for block storage attached to one VM. Each storage account also needs a redundancy choice and, for blobs, an access tier that trades storage price against read cost. Scoped access, versioning, soft delete and lifecycle rules keep the data safe and the bill under control.",
    analogy: "Blob Storage is a warehouse of labelled boxes, Azure Files is a shared office cabinet, and a managed disk is the drawer of one desk.",
    visuals: [
      {
        type: "compare",
        title: "Blob Storage, Azure Files or a managed disk",
        columns: [
          { title: "Blob Storage", points: ["Objects in containers, over HTTPS", "Images, uploads, backups, logs", "Many readers at internet scale", "Access tiers: Hot, Cool, Cold, Archive"] },
          { title: "Azure Files", points: ["Shared file system over SMB or NFS", "Lift-and-shift apps that expect a folder", "Mounted by many VMs or containers", "Snapshots and soft delete for shares"] },
          { title: "Managed disk", points: ["Block device for one VM at a time", "OS and database volumes", "Lowest latency, set by disk type", "Snapshots and Azure Backup"] },
        ],
      },
      {
        type: "tree",
        title: "Redundancy options for a storage account",
        root: "Redundancy",
        children: [
          { label: "One region", children: ["LRS: 3 copies in one data centre", "ZRS: copies across 3 availability zones"] },
          { label: "Two regions", children: ["GRS: LRS plus async copy to the paired region", "GZRS: ZRS plus async copy to the paired region"] },
          { label: "Read access in the second region", children: ["RA-GRS", "RA-GZRS"] },
        ],
      },
    ],
    keyPoints: [
      "Pick the service by how the app reads data: HTTP objects, a shared folder, or a disk for one VM.",
      "Hot, Cool, Cold and Archive tiers cost less to store and more to read; Cool, Cold and Archive have minimum storage periods.",
      "Grant apps a data role such as Storage Blob Data Reader on a container, and avoid sharing account keys.",
      "Versioning and soft delete let you recover overwritten or deleted blobs within the retention period.",
      "Lifecycle rules move or delete blobs by age automatically, so old data stops costing Hot-tier prices.",
    ],
    terms: [
      { term: "Storage account", meaning: "The Azure resource that holds blobs, files, queues and tables under one name and settings." },
      { term: "Container", meaning: "A folder-like group of blobs inside a storage account, and a useful scope for access." },
      { term: "Access tier", meaning: "Hot, Cool, Cold or Archive: the price balance between storing and reading a blob." },
      { term: "Redundancy", meaning: "How many copies Azure keeps and where: LRS, ZRS, GRS, GZRS and read-access variants." },
      { term: "User delegation SAS", meaning: "A time-limited link signed with Entra ID credentials rather than the account key." },
      { term: "Lifecycle management", meaning: "Rules that tier or delete blobs automatically based on age or last access." },
    ],
    example: {
      lang: "bash",
      code: "az storage account create -g rg-lab-data -n stcontosolab01 \\\n  --sku Standard_ZRS --kind StorageV2 --access-tier Hot \\\n  --allow-blob-public-access false --allow-shared-key-access false\naz storage container create --account-name stcontosolab01 \\\n  -n uploads --auth-mode login\naz storage blob upload --account-name stcontosolab01 -c uploads \\\n  -n hello.txt -f hello.txt --auth-mode login",
      caption: "A zone-redundant account that only accepts Entra ID sign-in; your user needs Storage Blob Data Contributor first.",
    },
    pitfalls: [
      "Moving data to Archive and then needing it today. Rehydration can take up to 15 hours at standard priority.",
      "Handing out the account key. It grants full access to everything in the account and is hard to rotate safely.",
      "Assuming redundancy is a backup. A deletion or overwrite is copied to every replica; use versioning and soft delete.",
    ],
    check: [
      { q: "A web app stores user photos and serves them over HTTPS. Which service fits?", a: "Blob Storage, in a container the app reaches with a managed identity." },
      { q: "What is the difference between ZRS and GRS?", a: "ZRS copies data across availability zones in one region; GRS keeps three copies in one data centre and copies them asynchronously to a second region." },
      { q: "Which two features help you recover a blob someone overwrote by mistake?", a: "Blob versioning, which keeps the previous version, and soft delete, which keeps deleted data for a set number of days." },
    ],
  },

  "azure-storage-data/azure-relational-data": {
    summary:
      "Azure SQL Database and Azure Database for PostgreSQL flexible server are managed relational databases: Azure patches them, backs them up and keeps standby copies, and you design schemas and queries. Choose by engine and skills: SQL Server and T-SQL for Azure SQL, open-source PostgreSQL and its extensions for the flexible server. Either way, connect with Microsoft Entra identities, pool connections, turn on high availability for production and know how point-in-time restore works before you need it.",
    analogy: "A managed database is a flat with a building manager: you arrange the rooms, they fix the plumbing and keep spare keys.",
    visuals: [
      {
        type: "compare",
        title: "Azure SQL Database or PostgreSQL flexible server",
        columns: [
          { title: "Azure SQL Database", points: ["SQL Server engine, T-SQL", "vCore tiers: General Purpose, Business Critical, Hyperscale", "Serverless option with auto-pause", "Entra users: CREATE USER ... FROM EXTERNAL PROVIDER", "PITR 1 to 35 days, default 7"] },
          { title: "PostgreSQL flexible server", points: ["Community PostgreSQL with extensions", "Burstable, General Purpose, Memory Optimized", "Built-in PgBouncer on port 6432", "Entra users via pgaadauth_create_principal", "Backups 7 to 35 days, restore to a new server"] },
        ],
      },
      {
        type: "sequence",
        title: "Passwordless connection with a managed identity",
        actors: ["App", "Managed identity endpoint", "Microsoft Entra ID", "Database"],
        messages: [
          { from: 0, to: 1, label: "Request token for the database resource" },
          { from: 1, to: 2, label: "Prove the app's identity" },
          { from: 2, to: 0, label: "Access token, valid about an hour" },
          { from: 0, to: 3, label: "Connect over TLS, token as password" },
          { from: 3, to: 0, label: "Session as the mapped database user" },
        ],
      },
    ],
    keyPoints: [
      "Both services handle patching, automated backups and high availability options; schema, indexes and queries stay yours.",
      "Use Microsoft Entra authentication so the app's managed identity signs in with a short-lived token, not a stored password.",
      "Reuse connections through a pool in the app or PgBouncer; opening a new connection per request wastes time and hits limits.",
      "Zone-redundant high availability keeps a standby in another zone and fails over automatically, usually within a minute or two.",
      "Point-in-time restore always creates a new database or server; you then repoint the app or copy data back.",
    ],
    terms: [
      { term: "vCore model", meaning: "Pricing by virtual cores and memory you choose, used by Azure SQL and PostgreSQL." },
      { term: "Flexible server", meaning: "The current deployment option for Azure Database for PostgreSQL." },
      { term: "Connection pooling", meaning: "Keeping a set of open database connections and lending them out per request." },
      { term: "PgBouncer", meaning: "A lightweight PostgreSQL connection pooler, built into flexible server on port 6432." },
      { term: "Point-in-time restore", meaning: "Recovering a database to any moment within the backup retention period." },
      { term: "Zone-redundant HA", meaning: "A synchronous standby in another availability zone with automatic failover." },
    ],
    example: {
      lang: "python",
      code: "from azure.identity import DefaultAzureCredential\nimport psycopg\n\nSCOPE = \"https://ossrdbms-aad.database.windows.net/.default\"\ntoken = DefaultAzureCredential().get_token(SCOPE).token\n\nwith psycopg.connect(\n    host=\"pg-contoso-lab.postgres.database.azure.com\",\n    dbname=\"appdb\", user=\"id-api\", password=token,\n    sslmode=\"require\",\n) as conn:\n    print(conn.execute(\"select current_user, now()\").fetchone())",
      caption: "The app's identity id-api signs in with an Entra token instead of a password.",
    },
    pitfalls: [
      "Caching one token forever. Entra tokens expire after about an hour; get a fresh one when the pool opens new connections.",
      "Expecting restore to roll back the live database. It always creates a new server or database alongside the old one.",
      "Sizing max connections for each app instance separately. Ten instances with a pool of 20 means 200 connections.",
    ],
    check: [
      { q: "What does point-in-time restore produce in both services?", a: "A new database (Azure SQL) or a new server (PostgreSQL flexible server) restored to the time you choose." },
      { q: "Why use PgBouncer if the app already has a pool?", a: "Many app instances each with their own pool can exceed the server's connection limit; PgBouncer shares a smaller number of server connections between them." },
      { q: "Which token audience does a PostgreSQL flexible server expect?", a: "https://ossrdbms-aad.database.windows.net/.default; Azure SQL uses https://database.windows.net/.default." },
    ],
  },

  "azure-storage-data/azure-cosmos-and-cache": {
    summary:
      "Azure Cosmos DB is a globally distributed NoSQL database that charges in request units and spreads data across partitions by a partition key you choose. Azure Managed Redis is the current managed Redis service, an in-memory store used as a cache in front of slower databases; it replaces Azure Cache for Redis, which is being retired. Both are fast at scale, but only if you design keys, consistency and expiry for your access patterns, and sometimes a relational database is the better fit.",
    analogy: "Cosmos DB is a huge library where the partition key decides which room a book goes in; Redis is the desk by the door where popular books wait.",
    visuals: [
      {
        type: "flow",
        title: "Cache-aside read path",
        steps: [
          { label: "Request arrives", detail: "GET /products/42" },
          { label: "Check Redis", detail: "Key product:42 found? Return it." },
          { label: "Cache miss", detail: "Read from the database." },
          { label: "Fill the cache", detail: "SET product:42 with a 300 second TTL." },
          { label: "Return result", detail: "Next request is served from memory." },
        ],
      },
      {
        type: "layers",
        title: "Cosmos DB consistency levels, strongest to weakest",
        layers: [
          { label: "Strong", detail: "Reads always see the latest committed write." },
          { label: "Bounded staleness", detail: "Reads lag by at most K versions or T time." },
          { label: "Session (default)", detail: "A client always sees its own writes in order." },
          { label: "Consistent prefix", detail: "Reads never see writes out of order." },
          { label: "Eventual", detail: "Replicas converge; lowest cost and latency." },
        ],
      },
    ],
    keyPoints: [
      "Choose a partition key with many distinct values that appears in most queries, such as customerId or tenantId.",
      "Everything in Cosmos DB costs request units (RUs); a 1 KB point read by id and partition key costs about 1 RU.",
      "Session consistency is the default and fits most apps; stronger levels cost more RUs and latency.",
      "Every cache entry needs a TTL and a plan for staleness; the cache is a copy, not the source of truth.",
      "Pick relational storage when you need joins, multi-row transactions across many entities or ad hoc reporting.",
    ],
    terms: [
      { term: "Request unit (RU)", meaning: "Cosmos DB's currency for CPU, memory and IO used by an operation." },
      { term: "Partition key", meaning: "The property whose value decides which logical partition an item lives in." },
      { term: "Logical partition", meaning: "All items sharing one partition key value; limited to 20 GB." },
      { term: "Consistency level", meaning: "How fresh and ordered reads are across replicas, from strong to eventual." },
      { term: "TTL", meaning: "Time to live: how long an item or cache key exists before it is removed automatically." },
      { term: "Azure Managed Redis", meaning: "Microsoft's managed Redis service built on Redis Enterprise software." },
    ],
    example: {
      lang: "python",
      code: "import json, redis\n\nr = redis.Redis(host=\"localhost\", port=6379, decode_responses=True)\n\ndef get_product(pid: int) -> dict:\n    key = f\"product:{pid}\"\n    if (hit := r.get(key)) is not None:\n        return json.loads(hit)\n    row = load_product_from_db(pid)   # your database call\n    r.set(key, json.dumps(row), ex=300)  # expire after 5 minutes\n    return row",
      caption: "Cache-aside against a local Redis; Azure Managed Redis uses TLS and Entra ID or an access key instead.",
    },
    pitfalls: [
      "Partitioning by a value with few distinct values, such as status or country. One hot partition throttles while others sit idle.",
      "Running queries without the partition key. They fan out to every partition and cost many more RUs.",
      "Caching without a TTL or invalidation plan, so users see stale prices or permissions for hours.",
    ],
    check: [
      { q: "Why is orderDate a poor partition key for an orders container?", a: "All of today's writes land in one partition, creating a hot partition, while queries usually filter by customer, not date." },
      { q: "What does session consistency guarantee?", a: "Within one client session, reads see that session's own writes, in order; other clients may see them slightly later." },
      { q: "What should a new Azure project use instead of Azure Cache for Redis?", a: "Azure Managed Redis, because Azure Cache for Redis is being retired." },
    ],
  },
};

export default explainers;
