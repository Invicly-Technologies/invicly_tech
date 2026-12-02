import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-storage-databases/gcp-cloud-storage": {
    summary:
      "Cloud Storage keeps objects (files plus metadata) in buckets. You choose where a bucket lives and which storage class its objects start in, then add rules that move or delete objects over time. Soft delete, versioning and signed URLs cover recovery and sharing.",
    analogy:
      "A bucket is a warehouse with one street address: you pick the city, the shelf price depends on how often you fetch boxes, and a signed URL is a one-day visitor pass for a single box.",
    visuals: [
      {
        type: "compare",
        title: "Storage classes: price against access",
        columns: [
          { title: "Standard", points: ["No minimum storage time", "Highest storage price, no retrieval fee", "Hot data: websites, active files"] },
          { title: "Nearline and Coldline", points: ["Minimum 30 and 90 days", "Cheaper storage, retrieval fee", "Backups read about monthly or quarterly"] },
          { title: "Archive", points: ["Minimum 365 days", "Lowest storage price", "Retrieval fee applies", "Still returns data in milliseconds"] },
        ],
      },
      {
        type: "flow",
        title: "A lifecycle for order exports",
        steps: [
          { label: "Day 0", detail: "Object created in Standard" },
          { label: "Day 30", detail: "Rule moves it to Nearline" },
          { label: "Day 365", detail: "Rule moves it to Archive" },
          { label: "Day 2555", detail: "Rule deletes it" },
        ],
      },
    ],
    keyPoints: [
      "Location type is chosen once: a region, a dual-region or a multi-region. It cannot be changed later, so decide from latency, resilience and data rules.",
      "A storage class sets price and minimum storage time. Every class has the same millisecond access; the difference is cost, not speed.",
      "Lifecycle rules act on age, class, version count and similar conditions. They run on their own, so test them on a spare bucket first.",
      "Soft delete (7 days by default) and versioning protect against mistakes. Use uniform bucket-level access so only IAM decides who can read.",
      "A signed URL lets someone without a Google account fetch one object until it expires. A V4 signed URL lasts at most 7 days.",
    ],
    terms: [
      { term: "Bucket", meaning: "A container for objects with a globally unique name and a fixed location." },
      { term: "Storage class", meaning: "Standard, Nearline, Coldline or Archive: how the data is priced." },
      { term: "Lifecycle rule", meaning: "A condition plus an action, such as delete after 365 days." },
      { term: "Soft delete", meaning: "Keeps deleted objects for a retention period so you can restore them." },
      { term: "Signed URL", meaning: "A link with a signature and expiry that grants temporary access to one object." },
      { term: "Uniform bucket-level access", meaning: "Turns off per-object ACLs so IAM alone controls access." },
    ],
    example: {
      lang: "bash",
      caption: "Placeholder names. Create a bucket, then print a 10 minute link for one object.",
      code: "gcloud storage buckets create gs://example-orders-<project-id> \\\n  --location=europe-west2 \\\n  --default-storage-class=STANDARD \\\n  --uniform-bucket-level-access\n\ngcloud storage buckets update gs://example-orders-<project-id> --versioning\n\ngcloud storage sign-url gs://example-orders-<project-id>/report.pdf \\\n  --duration=10m \\\n  --impersonate-service-account=signer@<project-id>.iam.gserviceaccount.com",
    },
    pitfalls: [
      "Making a bucket public to share one file. Use a signed URL or an IAM binding instead.",
      "Putting short-lived data in Nearline or Coldline and paying for the minimum storage time anyway.",
      "Turning on versioning without a lifecycle rule for old versions, so storage grows forever.",
    ],
    check: [
      { q: "Does Archive class make reads slow?", a: "No. Reads still take milliseconds. Archive is cheaper to store but charges more to retrieve and has a 365 day minimum." },
      { q: "Which feature fixes an accidental delete within a week?", a: "Soft delete, which is on by default with a 7 day retention. Versioning also helps with overwrites." },
      { q: "How do you share one private object for an hour?", a: "Create a signed URL with a one hour expiry, signed by a service account that can read the object." },
    ],
  },

  "gcp-storage-databases/gcp-managed-relational": {
    summary:
      "Google Cloud offers three managed SQL families. Cloud SQL runs MySQL, PostgreSQL or SQL Server for ordinary applications. AlloyDB is PostgreSQL-compatible and tuned for heavier workloads. Spanner scales writes across many machines and regions with strong consistency.",
    analogy:
      "Cloud SQL is a well-run single shop, AlloyDB is the same shop with a faster kitchen, and Spanner is a chain of shops that all share one till and always agree on the total.",
    visuals: [
      {
        type: "compare",
        title: "Choosing a relational service",
        columns: [
          { title: "Cloud SQL", points: ["MySQL, PostgreSQL, SQL Server", "One primary, optional replicas", "Simplest and cheapest start", "Vertical scaling for writes"] },
          { title: "AlloyDB", points: ["PostgreSQL-compatible", "Faster reads and analytics on the same data", "Read pools scale out", "Higher cost than Cloud SQL"] },
          { title: "Spanner", points: ["Horizontal write scaling", "Strong consistency across regions", "Not a drop-in for existing Postgres", "Plan for the schema design"] },
        ],
      },
      {
        type: "sequence",
        title: "Cloud Run reaching Cloud SQL safely",
        actors: ["Cloud Run service", "Auth Proxy or connector", "Cloud SQL instance"],
        messages: [
          { from: 0, to: 1, label: "Open connection (small pool)" },
          { from: 1, to: 2, label: "Encrypted tunnel, IAM checked" },
          { from: 2, to: 1, label: "Database session" },
          { from: 1, to: 0, label: "Query results returned" },
        ],
      },
    ],
    keyPoints: [
      "Start from the need: latency, consistency, size and availability. Most new apps fit Cloud SQL; move up only when a measured limit appears.",
      "The Cloud SQL Auth Proxy (or a language connector) encrypts traffic and checks IAM, so you avoid allow-listing IP addresses.",
      "Every Cloud Run instance has its own pool. Total connections are instances times pool size, and it must stay under the database limit.",
      "High availability keeps a standby in another zone for failover. Read replicas serve reads; they are not a failover plan on their own.",
      "Point-in-time recovery needs backups and logs turned on. A restore creates a new instance, so you switch the app over afterwards.",
    ],
    terms: [
      { term: "Cloud SQL Auth Proxy", meaning: "A small program that opens an encrypted, IAM-checked connection to Cloud SQL." },
      { term: "Connection pool", meaning: "A set of reused database connections shared by requests." },
      { term: "Read replica", meaning: "A copy that serves reads and lags the primary slightly." },
      { term: "High availability", meaning: "A standby instance in another zone that takes over if the primary fails." },
      { term: "Point-in-time recovery", meaning: "Restoring to a chosen moment using a backup plus transaction logs." },
      { term: "Strong consistency", meaning: "Every read sees the latest committed write." },
    ],
    example: {
      lang: "bash",
      caption: "Local connection through the proxy. Placeholder connection name.",
      code: "cloud-sql-proxy <project-id>:europe-west2:orders-db --port 5432 &\n\npsql \"host=127.0.0.1 port=5432 user=app dbname=orders\"\n\n# No Google Cloud account? Model it locally:\ndocker run --rm -e POSTGRES_PASSWORD=example -p 5432:5432 postgres:17",
    },
    pitfalls: [
      "Setting a large pool per instance, then scaling Cloud Run to 100 instances and running out of connections.",
      "Treating a read replica as high availability. Failover uses the HA standby.",
      "Choosing Spanner for a small app because it sounds safer. It adds cost and design work you may not need.",
    ],
    check: [
      { q: "Why use the Auth Proxy?", a: "It encrypts the connection and uses IAM for access, so you do not manage IP allow-lists or certificates yourself." },
      { q: "What do you get from a point-in-time restore?", a: "A new instance holding the data as it was at the chosen moment. You then point the app at it." },
      { q: "When is Spanner justified?", a: "When you need strongly consistent writes beyond what one primary can handle, often across regions." },
    ],
  },

  "gcp-storage-databases/gcp-nosql-and-cache": {
    summary:
      "Firestore stores documents for apps with flexible, query-by-field data. Bigtable stores huge, sparse tables read by row key at very high rates. Memorystore is an in-memory cache that sits in front of a slower database. Pick by access pattern, not by habit.",
    analogy:
      "Firestore is a filing cabinet of folders, Bigtable is a giant ledger you read by page number, and Memorystore is the sticky note on your monitor.",
    visuals: [
      {
        type: "compare",
        title: "Three non-relational tools",
        columns: [
          { title: "Firestore", points: ["Documents in collections", "Queries use indexes", "Strongly consistent reads", "Billed by reads, writes and storage"] },
          { title: "Bigtable", points: ["Wide-column, row key only", "Single-digit millisecond at scale", "Needs a careful key design", "Billed by nodes and storage"] },
          { title: "Memorystore", points: ["In memory, very fast", "Data can be rebuilt from source", "Redis or Valkey engines", "Billed by memory size"] },
        ],
      },
      {
        type: "sequence",
        title: "Cache-aside read with a TTL",
        actors: ["App", "Memorystore", "Database"],
        messages: [
          { from: 0, to: 1, label: "Get order:42" },
          { from: 1, to: 0, label: "Miss" },
          { from: 0, to: 2, label: "Read order 42" },
          { from: 2, to: 0, label: "Row returned" },
          { from: 0, to: 1, label: "Set order:42 with 300 second TTL" },
        ],
      },
    ],
    keyPoints: [
      "Firestore suits user-facing app data. Model documents around the screens that read them, and expect to add composite indexes.",
      "Bigtable has one index: the row key, sorted in order. Avoid keys that start with a timestamp, which sends all writes to one node.",
      "A cache holds copies, never the only copy. Set a time to live (TTL) so stale values expire.",
      "Firestore has TTL policies on a timestamp field. Bigtable uses garbage collection rules by age or version count.",
      "Cost drivers differ: operations for Firestore, node hours for Bigtable, provisioned memory for Memorystore.",
    ],
    terms: [
      { term: "Document", meaning: "A set of fields stored under one ID in a Firestore collection." },
      { term: "Row key", meaning: "The single sorted key that locates a row in Bigtable." },
      { term: "Hotspot", meaning: "One node receiving most traffic because keys cluster together." },
      { term: "TTL", meaning: "Time to live: how long a value or document is kept before it expires." },
      { term: "Cache-aside", meaning: "The app checks the cache first and fills it on a miss." },
    ],
    example: {
      lang: "text",
      caption: "Bigtable row keys for sensor readings. Lead with the device, not the time.",
      code: "Bad:   20261202T101500#device-17\nGood:  device-17#20261202T101500\n\nBetter for newest-first reads:\n       device-17#<reverse-timestamp>\n\nDevice IDs spread the writes; the suffix keeps one\ndevice's readings together for a range scan.",
    },
    pitfalls: [
      "Using Bigtable for a few gigabytes of data. A node costs money all day; Firestore or SQL is usually cheaper.",
      "Caching without a TTL or an invalidation plan, so users see old data.",
      "Reading many Firestore documents on every page load, then being surprised by the bill.",
    ],
    check: [
      { q: "Why is a timestamp-first Bigtable key risky?", a: "New writes all land at the end of the key range, so one node takes the whole write load." },
      { q: "Can Memorystore be your only data store?", a: "It should not be. Treat it as a cache that can be rebuilt from a durable database." },
      { q: "What drives Firestore cost?", a: "The number of document reads, writes and deletes, plus stored data and network." },
    ],
  },
};

export default explainers;
