import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-data-analytics/aws-athena-glue-lake": {
    summary:
      "A data lake on AWS is just files in S3 plus a catalog that says what those files mean. The AWS Glue Data Catalog stores table definitions (columns, format, location, partitions), and Amazon Athena runs SQL over the files without any servers to manage. Athena bills by the bytes it scans, so the way you lay out and format the files decides both speed and cost.",
    analogy: "S3 is the warehouse shelves, the Glue Data Catalog is the index card system, and Athena is the clerk who only walks to the shelves the index cards point at.",
    visuals: [
      {
        type: "flow",
        title: "From uploaded files to a cheap Athena query",
        steps: [
          { label: "Land raw files", detail: "Worker writes JSON results to s3://example-lab-lake/raw/" },
          { label: "Partition by date", detail: "Keys like processed_date=2026-12-01/" },
          { label: "Catalog the table", detail: "Glue crawler, DDL or partition projection" },
          { label: "Convert to Parquet", detail: "Athena CTAS or a Glue job writes curated/" },
          { label: "Query with filters", detail: "WHERE processed_date = ... scans one folder" },
        ],
      },
    ],
    keyPoints: [
      "The data stays in S3; the Glue Data Catalog only holds metadata about it.",
      "Athena charges per terabyte scanned, so partitions and columnar formats cut the bill directly.",
      "Partition columns only help when your queries filter on them.",
      "Parquet stores data by column and compresses it, so a query reading three columns skips the rest.",
      "Workgroups set a results location and can cap the bytes a single query may scan.",
    ],
    terms: [
      { term: "Data lake", meaning: "Raw and curated files kept in object storage and queried in place." },
      { term: "Glue Data Catalog", meaning: "A managed metadata store of databases, tables, columns and partitions." },
      { term: "Partition", meaning: "A folder level such as processed_date=2026-12-01 that queries can skip." },
      { term: "Parquet", meaning: "An open columnar file format with built-in compression and statistics." },
      { term: "CTAS", meaning: "CREATE TABLE AS SELECT: writes query results as a new table, often in Parquet." },
      { term: "Workgroup", meaning: "An Athena setting group for result location, engine version and scan limits." },
    ],
    example: {
      lang: "sql",
      code: "CREATE EXTERNAL TABLE lab.file_results (\n  file_id string, status string, bytes bigint\n)\nPARTITIONED BY (processed_date string)\nSTORED AS PARQUET\nLOCATION 's3://example-lab-lake/curated/file_results/';\n\nMSCK REPAIR TABLE lab.file_results;  -- load Hive-style partitions\n\nSELECT status, count(*) AS files\nFROM lab.file_results\nWHERE processed_date = '2026-12-01'\nGROUP BY status;",
      caption: "Define a partitioned Parquet table, load its partitions, then query one day.",
    },
    pitfalls: [
      "Forgetting to load new partitions, so Athena returns zero rows for yesterday's data.",
      "Partitioning by a high-cardinality value like file_id, creating millions of tiny folders.",
      "Running SELECT * on raw JSON, which scans every byte of every column.",
    ],
    check: [
      { q: "Why does converting JSON to Parquet lower Athena cost?", a: "Parquet is columnar and compressed, so Athena reads only the columns a query needs and fewer bytes in total." },
      { q: "Where does the actual data live when you query an Athena table?", a: "In S3. The Glue Data Catalog only stores the table definition and partition locations." },
      { q: "A query on a date-partitioned table still scans everything. What is the likely cause?", a: "The query does not filter on the partition column, or the partitions were never registered." },
    ],
  },

  "aws-data-analytics/aws-stream-and-warehouse": {
    summary:
      "Streaming services move events continuously and let consumers read them in order, while a data warehouse stores cleaned data for fast analytical SQL. On AWS the main streaming choices are Amazon Kinesis Data Streams and Amazon MSK (managed Apache Kafka), and the main warehouse is Amazon Redshift. The right pick depends on how far back you must replay, how your event schema will change, the skills on your team and what you will pay while idle.",
    visuals: [
      {
        type: "compare",
        title: "Kinesis Data Streams, Amazon MSK and Redshift",
        columns: [
          { title: "Kinesis Data Streams", points: ["AWS-native API, IAM auth", "Shards or on-demand capacity", "Retention 24 hours by default, up to 365 days", "Good fit for Lambda consumers"] },
          { title: "Amazon MSK", points: ["Standard Apache Kafka APIs", "Provisioned brokers or MSK Serverless", "Retention set per topic", "Good fit for existing Kafka tools"] },
          { title: "Amazon Redshift", points: ["Columnar SQL warehouse", "Provisioned clusters or Redshift Serverless", "Loads from S3 and streams", "Good fit for dashboards and joins"] },
        ],
      },
    ],
    keyPoints: [
      "A stream keeps events for a retention window, so a fixed consumer can re-read from an earlier position.",
      "Kinesis suits teams that want an AWS-native service; MSK suits teams that already speak Kafka.",
      "Plan schema changes up front: add optional fields, never rename or retype fields in place.",
      "Redshift is for analytical queries over large, cleaned data sets, not for per-event processing.",
      "Count the idle cost: provisioned shards, brokers and clusters bill every hour, even with no traffic.",
    ],
    terms: [
      { term: "Shard", meaning: "A Kinesis unit of capacity: 1 MB/s or 1,000 records/s in, 2 MB/s out." },
      { term: "Partition key", meaning: "The value that decides which shard or Kafka partition an event goes to, keeping per-key order." },
      { term: "Retention period", meaning: "How long a stream keeps events available to read again." },
      { term: "Consumer offset", meaning: "The position a consumer has reached in a partition or shard." },
      { term: "Schema registry", meaning: "A store of versioned event schemas that checks changes for compatibility." },
      { term: "RPU", meaning: "Redshift Processing Unit, the capacity unit Redshift Serverless bills by." },
    ],
    pitfalls: [
      "Choosing a stream when a simple SQS queue would do: queues delete messages once processed and have no replay.",
      "Using a low-variety partition key, so one hot shard throttles while others sit idle.",
      "Leaving a provisioned MSK cluster or Redshift cluster running after a lab.",
    ],
    check: [
      { q: "A bug corrupted six hours of processed results. Which stream feature lets you fix it?", a: "The retention window: deploy the fix and have the consumer re-read from a timestamp before the bug." },
      { q: "When is MSK a better choice than Kinesis Data Streams?", a: "When the team or tools already use Kafka APIs, connectors or client libraries and need Kafka semantics." },
      { q: "Why should a new event field be optional?", a: "So older consumers and older stored events keep working; it is a backward compatible change." },
    ],
  },

  "aws-data-analytics/aws-data-governance": {
    summary:
      "Data governance answers who owns each data set, who may read which parts of it, how sensitive data is protected and when data is deleted. AWS Lake Formation adds database, table, column and row permissions on top of the Glue Data Catalog, and can share tables with other accounts. Retention is enforced with S3 lifecycle rules, Object Lock and documented owner decisions.",
    analogy: "Lake Formation is a library card system: the books stay on the shelves, but your card decides which rooms, shelves and even which pages you may read.",
    visuals: [
      {
        type: "layers",
        title: "Layers of control for a data lake table",
        layers: [
          { label: "Owner decision", detail: "Data owner approves who needs which data and for how long" },
          { label: "Lake Formation grant", detail: "SELECT on table, columns or rows via data filters" },
          { label: "Glue Data Catalog", detail: "Table definition registered with Lake Formation" },
          { label: "S3 location", detail: "Registered path; Lake Formation vends temporary credentials" },
          { label: "Encryption and retention", detail: "KMS keys, lifecycle expiry, Object Lock if required" },
        ],
      },
    ],
    keyPoints: [
      "Every data set needs a named owner who approves access and retention.",
      "Lake Formation grants work like database GRANT statements on catalog resources.",
      "LF-Tags let you grant by label (for example sensitivity=restricted) instead of table by table.",
      "Cross-account sharing uses AWS Resource Access Manager; the receiving account still grants to its own users.",
      "Retention should be automated with lifecycle rules, not left to someone remembering to delete files.",
    ],
    terms: [
      { term: "Data owner", meaning: "The person or team accountable for a data set's access and retention." },
      { term: "Data lake administrator", meaning: "A Lake Formation principal who can grant permissions on any catalog resource." },
      { term: "LF-Tag", meaning: "A key and value label on catalog resources used for tag-based access control." },
      { term: "Data filter", meaning: "A Lake Formation rule that limits a grant to certain rows and columns." },
      { term: "Object Lock", meaning: "An S3 feature that blocks deletion or overwrite of objects until a retention date." },
    ],
    pitfalls: [
      "Leaving the default IAMAllowedPrincipals grant in place, so plain IAM policies still bypass Lake Formation.",
      "Granting at table level when only a few safe columns are needed.",
      "Setting retention without asking the data owner or legal team what the real requirement is.",
    ],
    check: [
      { q: "What does an LF-Tag grant save you from doing?", a: "Granting each new table one by one; any table tagged with the matching value is covered automatically." },
      { q: "How does another AWS account get access to a shared table?", a: "Lake Formation shares it through AWS RAM, the receiving account accepts, and its admin grants access to its own principals." },
      { q: "Which S3 features enforce deletion and keep-until rules?", a: "Lifecycle expiration rules delete data on schedule; Object Lock prevents deletion before a retention date." },
    ],
  },
};

export default explainers;
