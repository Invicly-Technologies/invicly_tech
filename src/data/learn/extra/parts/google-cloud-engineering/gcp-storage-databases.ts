import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-storage-databases/gcp-cloud-storage": {
    plain: [
      "Cloud Storage is where you keep files on Google Cloud. A file is called an object, and objects live in buckets. A bucket name is unique across all of Google Cloud, so names like example-orders-PROJECT_ID work better than orders.",
      "When you make a bucket you choose its location. A region is one place, such as europe-west2. A dual-region is two places that back each other up. A multi-region spreads data across a large area. You cannot change this later, so think about where your users and your rules about data are.",
      "You also choose a storage class. All classes read data quickly. What changes is the price: Standard costs more to store but nothing to read, while Nearline, Coldline and Archive cost less to store but charge when you read, and have a minimum time you pay for.",
      "Finally you protect and share. Soft delete keeps deleted files for a while. Versioning keeps old copies when you overwrite. A signed URL is a link that works for a short time, so you can share one file without making the bucket public.",
    ],
    deepDive: [
      {
        heading: "Location type and why it is permanent",
        body: "A bucket's location is fixed at creation. To move data you create a new bucket and copy objects across. A region keeps data in one place at the lowest cost and with the lowest latency for nearby compute. A dual-region stores data in two chosen regions, which helps when a whole region is unavailable. A multi-region suits content read from many continents.\n\nResidency rules matter too. If a contract says data must stay in the UK, a multi-region may break it.",
        bullets: ["Region: cheapest, lowest latency to nearby compute", "Dual-region: two regions, higher resilience", "Multi-region: wide area, good for global reads", "Put the bucket near the code that uses it"],
      },
      {
        heading: "Lifecycle rules and Autoclass",
        body: "A lifecycle rule has a condition and an action. Conditions include age in days, the current storage class, how many newer versions exist, and name prefixes. Actions include Delete and SetStorageClass. The rules run in the background, so changes are not instant.\n\nIf you cannot predict access, Autoclass can move objects between classes for you based on use. Check the current pricing page before relying on it, because it adds a management fee.\n\nAlways keep a rule that deletes old noncurrent versions when versioning is on.",
        visual: {
          type: "tree",
          title: "Lifecycle rule building blocks",
          root: "Lifecycle rule",
          children: [
            { label: "Conditions", children: ["age", "matchesStorageClass", "numNewerVersions", "matchesPrefix"] },
            { label: "Actions", children: ["Delete", "SetStorageClass", "AbortIncompleteMultipartUpload"] },
          ],
        },
      },
      {
        heading: "Soft delete, versioning and access control",
        body: "Soft delete is a bucket setting with a retention period. Deleted objects stay recoverable until it ends. Versioning keeps older generations of an object when you overwrite or delete it. They overlap but solve different mistakes: soft delete covers deletion, versioning covers overwrites.\n\nTurn on uniform bucket-level access so access is decided only by IAM roles on the bucket or project. Give applications roles such as Storage Object Viewer on one bucket rather than broad roles on the whole project. This is least privilege applied to storage.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Signed URL: who talks to whom",
        actors: ["Your API", "Customer browser", "Cloud Storage"],
        messages: [
          { from: 1, to: 0, label: "Ask to download report.pdf" },
          { from: 0, to: 0, label: "Sign URL with service account, 10 minutes" },
          { from: 0, to: 1, label: "Return the signed link" },
          { from: 1, to: 2, label: "GET the link" },
          { from: 2, to: 1, label: "File returned if signature and expiry are valid" },
        ],
      },
    ],
    examples: [
      {
        title: "Lifecycle for monthly exports",
        explanation: "Order exports are read often for a month, rarely for a year, and must be kept seven years. Save this as lifecycle.json, then apply it. Check the result on a test bucket first: the rules act on every matching object.",
        code: {
          lang: "bash",
          code: "cat > lifecycle.json <<'EOF'\n{\"rule\": [\n {\"action\": {\"type\": \"SetStorageClass\", \"storageClass\": \"NEARLINE\"},\n  \"condition\": {\"age\": 30}},\n {\"action\": {\"type\": \"SetStorageClass\", \"storageClass\": \"ARCHIVE\"},\n  \"condition\": {\"age\": 365}},\n {\"action\": {\"type\": \"Delete\"}, \"condition\": {\"age\": 2555}}\n]}\nEOF\ngcloud storage buckets update gs://example-orders-PROJECT_ID \\\n  --lifecycle-file=lifecycle.json",
        },
      },
      {
        title: "Protect against a bad deploy",
        explanation: "A script overwrote exports with empty files. With versioning on, older generations still exist. Prerequisite: versioning was enabled before the mistake. List the versions, then copy the good one back. Cleanup: delete the bad generation, or let a lifecycle rule remove it.",
        code: {
          lang: "bash",
          code: "gcloud storage buckets update gs://example-orders-PROJECT_ID --versioning\ngcloud storage ls --all-versions gs://example-orders-PROJECT_ID/2026-11.csv\n# copy the good generation back to the live name\ngcloud storage cp \\\n  gs://example-orders-PROJECT_ID/2026-11.csv#GENERATION \\\n  gs://example-orders-PROJECT_ID/2026-11.csv",
        },
      },
    ],
    cheatSheet: [
      "Location type is permanent: region, dual-region or multi-region.",
      "Minimum storage time: Nearline 30 days, Coldline 90, Archive 365.",
      "All classes have millisecond access; the cost model differs.",
      "Soft delete retention defaults to 7 days.",
      "Signed URL (V4) lifetime is at most 7 days.",
      "Use uniform bucket-level access so IAM alone decides access.",
      "Lifecycle actions: Delete, SetStorageClass, AbortIncompleteMultipartUpload.",
    ],
    quiz: [
      { q: "Which setting cannot be changed after a bucket is created?", options: ["The default storage class", "The location", "Versioning", "Lifecycle rules"], answer: 1, why: "Location is fixed; to move, create a new bucket and copy the data." },
      { q: "Data is read once a quarter and kept for years. Which class fits best?", options: ["Standard", "Nearline", "Coldline", "Archive for daily reads"], answer: 2, why: "Coldline targets data read roughly once a quarter, with a 90 day minimum." },
      { q: "A user without a Google account needs one file for an hour. What is safest?", options: ["Make the bucket public", "A signed URL with a short expiry", "Share the service account key", "Turn off uniform access"], answer: 1, why: "A signed URL grants time-limited access to a single object." },
      { q: "Versioning is on and storage keeps growing. What should you add?", options: ["A rule deleting old noncurrent versions", "A larger bucket quota", "More soft delete days", "A second region"], answer: 0, why: "Old generations pile up unless a lifecycle rule removes them." },
    ],
    practice: [
      { level: "easy", task: "Create a regional bucket with uniform bucket-level access and versioning on, using placeholder names.", hint: "Use gcloud storage buckets create and then update with --versioning.", solution: "gcloud storage buckets create gs://example-practice-PROJECT_ID \\\n  --location=europe-west2 --uniform-bucket-level-access\ngcloud storage buckets update gs://example-practice-PROJECT_ID --versioning\ngcloud storage buckets describe gs://example-practice-PROJECT_ID\n# Cleanup: gcloud storage rm -r gs://example-practice-PROJECT_ID" },
      { level: "medium", task: "Write a lifecycle rule that deletes objects under the prefix tmp/ after 7 days. Describe how you would test it safely.", hint: "Use a condition with age and matchesPrefix. Test on a spare bucket.", solution: "{\"rule\": [{\"action\": {\"type\": \"Delete\"},\n  \"condition\": {\"age\": 7, \"matchesPrefix\": [\"tmp/\"]}}]}\n\nTest: apply to a throwaway bucket, upload a file under tmp/ and one\nelsewhere, wait for the rule to run, and confirm only tmp/ is removed." },
      { level: "hard", task: "Design access for a web app that serves private invoices: who can read, who can sign, and how links expire.", hint: "Separate the signing identity from the browser, and keep the bucket private.", solution: "Bucket: private, uniform access, invoices/ prefix.\nSigner: a service account with Storage Object Viewer on this bucket,\n  plus permission for callers to impersonate it.\nApp: checks the user owns the invoice, then signs a 10 minute URL.\nBrowser: downloads with the link only.\nSoft delete on; lifecycle deletes after the retention period.\nAudit: Data Access logs show reads." },
    ],
    faq: [
      { q: "Is Archive class slow to read?", a: "No. Reads take milliseconds like other classes. Archive costs less to store but more to retrieve, with a 365 day minimum." },
      { q: "What is the difference between soft delete and versioning?", a: "Soft delete keeps deleted objects for a period. Versioning keeps older copies when an object is overwritten or deleted." },
      { q: "Can I test Cloud Storage without a project?", a: "Partly. Community emulators such as fake-gcs-server model basic calls, but they do not copy IAM, lifecycle timing or signed URL checks exactly." },
    ],
  },

  "gcp-storage-databases/gcp-managed-relational": {
    plain: [
      "A relational database stores data in tables and answers questions in SQL. Google Cloud runs these for you, so you do not patch servers or manage backups by hand. The three main choices are Cloud SQL, AlloyDB and Spanner.",
      "Cloud SQL is the everyday choice. It runs MySQL, PostgreSQL or SQL Server with one main instance, optional copies for reading, and automatic backups. If your app fits on one big machine, Cloud SQL is usually the right and cheapest start.",
      "AlloyDB is for PostgreSQL apps that need more speed, especially mixed workloads with heavy reads or reports. Spanner is different: it spreads data across many machines and even regions while keeping answers consistent. It is powerful, but you design your schema for it.",
      "Connections need care. Every Cloud Run instance opens its own connections. A hundred instances with ten connections each is a thousand, which can exceed the database limit. Keep each pool small.",
    ],
    deepDive: [
      {
        heading: "Choosing from latency, consistency and availability",
        body: "Ask what limits you today. If one machine can handle your writes, choose Cloud SQL. If you are on PostgreSQL and need faster queries or analytics on live data, look at AlloyDB. If writes must scale beyond one machine or a service must survive the loss of a whole region with strong consistency, look at Spanner.\n\nBe honest about migration cost: Cloud SQL and AlloyDB speak familiar SQL dialects, while Spanner needs schema and key design work. Check current feature and price pages, because editions and limits change.",
        bullets: ["Cloud SQL: default for most apps", "AlloyDB: PostgreSQL with more performance headroom", "Spanner: horizontal writes, multi-region", "Measure first, then upgrade"],
      },
      {
        heading: "Connecting and pooling from Cloud Run",
        body: "The Cloud SQL Auth Proxy opens an encrypted connection and checks IAM, so you do not allow-list IP addresses. Run it on your laptop for testing. On Cloud Run you attach the instance with the add-cloudsql-instances setting and connect through a Unix socket under /cloudsql, or use a language connector.\n\nSet a small pool per instance. A good check: maximum Cloud Run instances times pool size must stay below the database max_connections, with room left for admin tools.",
        visual: {
          type: "flow",
          title: "Connection budget check",
          steps: [
            { label: "Find max_connections", detail: "Database setting" },
            { label: "Subtract admin room", detail: "Keep a few free" },
            { label: "Divide by max instances", detail: "Gives pool size" },
            { label: "Set pool size and Cloud Run max instances", detail: "Match the budget" },
          ],
        },
      },
      {
        heading: "Replicas, high availability and recovery",
        body: "High availability places a standby in a different zone. If the primary fails, the service fails over, and your app reconnects. Read replicas copy data to extra instances so reads can be spread out, but they lag slightly and are not the failover mechanism.\n\nPoint-in-time recovery uses backups plus transaction logs. You restore to a chosen timestamp by cloning into a new instance, check the data, then switch the app or copy rows back. Practise this before you need it.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Where a write is protected",
        layers: [
          { label: "Application", detail: "Retries on a dropped connection" },
          { label: "Primary instance", detail: "Accepts the write" },
          { label: "HA standby", detail: "Other zone; takes over on failure" },
          { label: "Backups and logs", detail: "Allow point-in-time recovery" },
        ],
      },
    ],
    examples: [
      {
        title: "Local model of Cloud SQL for PostgreSQL",
        explanation: "No account needed. Prerequisite: Docker. This runs a throwaway Postgres, creates a table and keeps a small pool in the app. Expected evidence: the select returns one row. Cleanup: the container is removed when stopped.",
        code: {
          lang: "bash",
          code: "docker run --rm -d --name pg-model -e POSTGRES_PASSWORD=example \\\n  -p 5432:5432 postgres:17\nsleep 3\ndocker exec pg-model psql -U postgres \\\n  -c \"create table orders(id int primary key, total numeric);\" \\\n  -c \"insert into orders values (1, 19.99);\" \\\n  -c \"select * from orders;\"\ndocker stop pg-model",
        },
      },
      {
        title: "Point-in-time restore plan",
        explanation: "At 10:15 someone deleted rows by mistake. Prerequisite: backups and point-in-time recovery were on beforehand. Clone to a new instance at 10:14, verify, then repair production. Cleanup: delete the clone when finished, because it costs money.",
        code: {
          lang: "bash",
          code: "gcloud sql instances clone orders-db orders-db-restore \\\n  --point-in-time=2026-12-02T10:14:00Z\ngcloud sql connect orders-db-restore --user=postgres\n# copy back the missing rows, then:\ngcloud sql instances delete orders-db-restore",
        },
      },
    ],
    cheatSheet: [
      "Start with Cloud SQL unless a measured limit says otherwise.",
      "Auth Proxy: encrypted, IAM-checked, no IP allow-list needed.",
      "Pool budget: max instances x pool size < max_connections.",
      "HA standby handles failover; read replicas handle reads.",
      "Point-in-time restore creates a new instance.",
      "Spanner gives strong consistency with horizontal write scaling.",
    ],
    quiz: [
      { q: "Which service targets PostgreSQL apps that need more performance?", options: ["Spanner", "AlloyDB", "Bigtable", "Firestore"], answer: 1, why: "AlloyDB is PostgreSQL-compatible and tuned for demanding workloads." },
      { q: "Cloud Run scales to 50 instances with pool size 20. How many connections can open?", options: ["20", "70", "1000", "50"], answer: 2, why: "Each instance has its own pool, so 50 times 20 is 1000." },
      { q: "What does a read replica NOT do by itself?", options: ["Serve reads", "Lag slightly", "Provide automatic failover", "Copy data"], answer: 2, why: "Failover is the job of the high availability standby." },
      { q: "A point-in-time restore gives you what?", options: ["Data rolled back in place", "A new instance at the chosen time", "A read replica", "Nothing until a backup is deleted"], answer: 1, why: "Recovery is done by cloning to a new instance." },
    ],
    practice: [
      { level: "easy", task: "Run the local Postgres model and create a table with two rows.", hint: "Use Docker and psql inside the container.", solution: "docker run --rm -d --name pg -e POSTGRES_PASSWORD=example -p 5432:5432 postgres:17\ndocker exec pg psql -U postgres -c \"create table t(id int); insert into t values (1),(2); select count(*) from t;\"\ndocker stop pg" },
      { level: "medium", task: "Pick a pool size. Database max_connections is 100, you keep 10 for admin, and Cloud Run max instances is 15.", hint: "Divide what is left by the number of instances.", solution: "(100 - 10) / 15 = 6\nSet pool size to 6 per instance.\nIf traffic needs more, raise the database tier, lower max instances,\nor add a server-side pooler." },
      { level: "hard", task: "Write a design note choosing a database for an order service that must grow to 5000 writes per second in two regions with strong consistency.", hint: "Compare one primary with horizontal scaling.", solution: "Need: strongly consistent writes in two regions, high write rate.\nCloud SQL: one primary, so write scaling is vertical only.\nAlloyDB: strong read performance, still a single primary region.\nSpanner: fits multi-region strong consistency and horizontal writes.\nChoose Spanner. Cost: schema design work and a higher price.\nRevisit if the measured load stays well below one primary's limit." },
    ],
    faq: [
      { q: "Do I need the Auth Proxy on Cloud Run?", a: "You need a secure path to the instance. Cloud Run can attach the instance for you, or you can use a connector library. The proxy is the common route from a laptop." },
      { q: "Can I use Cloud SQL as a free learning database?", a: "No, instances are billed while they run. Use a local Postgres container or a trial credit, and delete instances when done." },
      { q: "Is a read replica a backup?", a: "No. A replica copies mistakes too. Keep backups and point-in-time recovery as well." },
    ],
  },

  "gcp-storage-databases/gcp-nosql-and-cache": {
    plain: [
      "Not every workload fits tables and SQL. Google Cloud has other stores built for particular shapes of data and access. Choosing well starts with one question: how will this data be read?",
      "Firestore stores documents, which are bundles of fields kept under an ID. It suits app data such as user profiles and carts, where screens read a few documents at a time. Queries are fast because they use indexes that Firestore keeps for you.",
      "Bigtable is for very large amounts of data read by key, such as sensor readings or click streams. You can only look things up by row key, so the key design is the whole design.",
      "Memorystore is a cache that keeps copies of popular data in memory so reads are quick. If it loses data, the app reads again from the real database. That is why every cached item gets a time limit, called a TTL.",
    ],
    deepDive: [
      {
        heading: "Modelling documents in Firestore",
        body: "Design documents around the questions your screens ask. A document can hold nested fields and small lists. Collections group documents, and a document can have subcollections. Reading one document is cheap and fast; joining across many is not, so copy a small amount of data into the place it is read.\n\nFirestore creates single-field indexes automatically. Queries that filter or sort on several fields need composite indexes, which the error message tells you how to create. Document size is limited to about 1 MiB, and one document should not be updated at a very high rate.",
        bullets: ["Model for the read, not for tidiness", "Add composite indexes when a query asks", "Keep documents small", "Use the local emulator for development"],
      },
      {
        heading: "Designing Bigtable row keys",
        body: "Bigtable stores rows sorted by key and spreads ranges of keys across nodes. Reads by key or key range are very fast. If every new key starts with the current time, all writes go to the last range, one node, and that node becomes a hotspot.\n\nA better key starts with something that varies, such as a device ID, then adds time. Related rows sit together, so a range scan gets one device's recent data. Bigtable guarantees atomic changes to one row only, so keep related data in one row.",
        visual: {
          type: "tree",
          title: "A row key built from parts",
          root: "device-17#reverse-time",
          children: [
            { label: "Device ID", children: ["spreads writes across nodes"] },
            { label: "Reverse timestamp", children: ["newest rows sort first"] },
            { label: "Column families", children: ["readings", "status"] },
          ],
        },
      },
      {
        heading: "Caching, TTLs and cost",
        body: "Memorystore offers managed Redis-compatible and Valkey engines; check the console for what is available in your region. The usual pattern is cache-aside: read the cache, on a miss read the database and store the result with a TTL.\n\nData lifecycle differs by store. Firestore can expire documents with a TTL policy on a timestamp field, and deletion is not instant. Bigtable uses garbage collection rules on column families by age or number of versions.\n\nCosts follow different meters: Firestore charges per operation, Bigtable per node hour, and Memorystore per memory provisioned.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "A decision path for a new workload",
        root: "How is the data read?",
        children: [
          { label: "Documents by ID or filter, small to medium scale", children: ["Firestore"] },
          { label: "Huge volume by row key or time range", children: ["Bigtable"] },
          { label: "Same answers read again and again", children: ["Memorystore in front of a database"] },
          { label: "Joins and transactions across tables", children: ["Cloud SQL, AlloyDB or Spanner"] },
        ],
      },
    ],
    examples: [
      {
        title: "Cache-aside with a local Redis",
        explanation: "Prerequisite: Docker. This models Memorystore with a local Redis container. Set a value with a 60 second TTL, read it, and watch it expire. Cleanup: stopping the container removes it.",
        code: {
          lang: "bash",
          code: "docker run --rm -d --name cache -p 6379:6379 redis:7\ndocker exec cache redis-cli SET order:42 '{\"total\":19.99}' EX 60\ndocker exec cache redis-cli TTL order:42\ndocker exec cache redis-cli GET order:42\n# after 60 seconds the GET returns nothing\ndocker stop cache",
        },
      },
      {
        title: "Firestore emulator for development",
        explanation: "Prerequisite: gcloud with the emulator component. The emulator runs locally, needs no billing and discards data on exit. Evidence: your app connects without any credentials. It does not copy every production limit or security rule behaviour exactly.",
        code: {
          lang: "bash",
          code: "gcloud emulators firestore start --host-port=127.0.0.1:8080\n# in another terminal\nexport FIRESTORE_EMULATOR_HOST=127.0.0.1:8080\npython app.py",
        },
      },
    ],
    cheatSheet: [
      "Firestore: documents, automatic single-field indexes, composite on request.",
      "Bigtable: one index, the row key. Avoid timestamp-first keys.",
      "Bigtable atomicity is per row only.",
      "Memorystore is a cache: set a TTL, keep the truth elsewhere.",
      "Firestore cost: operations. Bigtable: nodes. Memorystore: memory.",
      "Firestore TTL policies delete expired documents with some delay.",
    ],
    quiz: [
      { q: "Which store is best for a user profile document read by ID?", options: ["Bigtable", "Memorystore", "Firestore", "Cloud Storage"], answer: 2, why: "Firestore is built for document lookups with automatic indexing." },
      { q: "Why avoid a Bigtable key that starts with a timestamp?", options: ["It breaks atomicity", "All new writes hit one node", "Reads become slower than writes", "Rows cannot be sorted"], answer: 1, why: "Sequential keys concentrate writes on the last key range." },
      { q: "What should every cached value have?", options: ["A TTL", "A replica", "A composite index", "A signed URL"], answer: 0, why: "A TTL stops stale data staying in the cache forever." },
      { q: "A workload needs joins and multi-table transactions. What do you pick?", options: ["Bigtable", "Memorystore", "Firestore alone", "A relational service"], answer: 3, why: "Relational databases are made for joins and transactions." },
    ],
    practice: [
      { level: "easy", task: "Using the local Redis model, store a value with a 30 second TTL and confirm it counts down.", hint: "SET with EX, then TTL.", solution: "docker run --rm -d --name c -p 6379:6379 redis:7\ndocker exec c redis-cli SET k v EX 30\ndocker exec c redis-cli TTL k\ndocker stop c" },
      { level: "medium", task: "Design a Bigtable row key for delivery events where you mostly read the last hour of one courier.", hint: "Lead with the courier, then add time.", solution: "Key: courier-<id>#<reverse-timestamp>\nWrites spread across couriers.\nA range scan on the courier prefix returns newest events first.\nGC rule: keep cells for 30 days." },
      { level: "hard", task: "Plan the data stores for a shop: carts, product catalogue reads, order history and clickstream. Justify each choice.", hint: "Match each to its access pattern and cost meter.", solution: "Carts: Firestore, one document per cart, TTL for abandoned ones.\nCatalogue reads: Memorystore in front of the catalogue database.\nOrder history: Cloud SQL, needs joins and transactions.\nClickstream: Bigtable if volume is huge, else BigQuery for analysis.\nReview cost meters monthly and start with the smallest option." },
    ],
    faq: [
      { q: "Is Firestore the same as Firebase?", a: "Firestore is a database you can use from Firebase apps or from Google Cloud directly. Firebase is the wider toolkit." },
      { q: "When is Bigtable too much?", a: "When the data is small or you need joins. A Bigtable cluster bills for nodes all day, so use it only for large, key-based workloads." },
      { q: "Does a cache make data inconsistent?", a: "It can serve slightly old values. A short TTL or deleting the key on update keeps it close to the database." },
    ],
  },
};

export default extra;
