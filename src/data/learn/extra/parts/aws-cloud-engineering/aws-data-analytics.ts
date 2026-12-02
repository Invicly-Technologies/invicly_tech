import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-data-analytics/aws-athena-glue-lake": {
    plain: [
      "Our file-processing service writes one small result record for every file it handles: the file ID, its status, its size and when it was processed. After a few months you want answers like how many files failed last week. You could load everything into a database, but there is a cheaper way: leave the records as files in S3 and query them where they sit. That setup is called a data lake.",
      "To query files, something has to know what is inside them. The AWS Glue Data Catalog is that something. It holds table definitions: the column names and types, the file format and the S3 folder. A Glue crawler can read sample files and guess the definition for you, or you can write it yourself with a CREATE TABLE statement.",
      "Amazon Athena is the query engine. You type SQL in the console or call it from the CLI, Athena reads the files the catalog points to, and it writes the results to an S3 bucket you choose. There are no servers to start or stop. You pay for the amount of data each query scans, so a query that reads less costs less.",
      "Two habits keep scans small. First, split the data into folders by a column you filter on, usually a date. These folders are called partitions, and Athena skips the ones your query does not need. Second, store curated data as Parquet instead of CSV or JSON. Parquet keeps each column together and compresses it, so Athena reads only the columns you ask for.",
      "Cost note: Athena, Glue crawlers and S3 are paid services, but a lab with a few megabytes of synthetic data costs cents. Athena has a minimum charge of 10 MB per query. If you want zero cost, you can practise the same ideas locally with DuckDB, which reads partitioned Parquet folders with plain SQL.",
    ],
    deepDive: [
      {
        heading: "Partition layout and how Athena finds partitions",
        body: "Hive-style partition folders put the column name in the path: s3://example-lab-lake/curated/file_results/processed_date=2026-12-01/part-0001.parquet. Athena maps processed_date to a virtual column you can filter on. But Athena only reads partitions it knows about, and there are three ways to tell it. MSCK REPAIR TABLE scans the table location and adds any Hive-style folders it finds; simple but slow when there are thousands of folders. ALTER TABLE ADD PARTITION adds one partition explicitly, which a pipeline can run after writing a new day. Partition projection skips the catalog lookup entirely: you describe the pattern in table properties (for example a date range and format) and Athena calculates the folder paths itself. Projection is the usual choice for date partitions that grow every day, because nobody has to remember to register them.",
        bullets: ["Partition by what you filter on, usually date or region", "Aim for files of roughly 100 MB or more, not thousands of tiny ones", "Avoid partitioning by IDs with millions of distinct values", "Partition projection: no repair jobs for daily folders"],
      },
      {
        heading: "Why file format changes the bill",
        body: "Athena pricing in most Regions is about 5 US dollars per terabyte scanned (check the current Athena pricing page for your Region). Scanned bytes are measured after compression. A CSV or JSON file is row-based: to read one column Athena must read every row in full. Parquet and ORC are columnar: each column is stored in its own chunks with min and max statistics, so Athena reads only the needed columns and can skip chunks whose statistics rule out a match. A typical result: the same data is a fraction of the size in Parquet with Snappy compression, and a query reading two of ten columns reads only a few percent of the bytes. The easiest conversion in a lab is an Athena CTAS query that selects from the raw JSON table and writes Parquet into a curated prefix.",
        visual: {
          type: "compare",
          title: "Same data, three formats",
          columns: [
            { title: "CSV", points: ["Row-based text", "No types or schema inside", "Reads every column", "Easy to inspect by eye"] },
            { title: "JSON lines", points: ["Row-based text", "Nested fields allowed", "Reads every column", "Common raw landing format"] },
            { title: "Parquet", points: ["Columnar and binary", "Types and statistics stored", "Reads only needed columns", "Best for curated tables"] },
          ],
        },
      },
      {
        heading: "Controlling access and runaway queries",
        body: "Athena queries run with the caller's IAM permissions. A user needs permission for Athena actions, for the Glue Data Catalog database and table, for s3:GetObject and s3:ListBucket on the data location, and for writing to the query results location. Keep the results bucket separate from the data bucket and give it a lifecycle rule, because every query writes a result file there. Workgroups let you separate teams or labs: each workgroup can force a results location, force encryption and set a per-query data usage limit, which cancels any query that scans more than the limit. For finer control, such as hiding a column from some readers, register the location with Lake Formation, covered in the governance topic.",
        bullets: ["Per-query limit: cancels a query above N bytes scanned", "Results bucket: lifecycle rule to expire old results", "Use a lab workgroup so costs show up separately", "Query history shows data scanned for each query"],
      },
      {
        heading: "Troubleshooting empty or wrong results",
        body: "Most Athena surprises come from a mismatch between the catalog and the files. Zero rows usually means partitions are not registered, the LOCATION path is wrong (it must end at the folder, not a file), or the partition folder name does not match the declared column. HIVE_BAD_DATA or type errors mean a file does not match the declared types, for example a string in a bigint column. Duplicate or odd rows often mean stray files, such as a _SUCCESS marker or an old CSV, sit in the same prefix. A crawler can also create one table per folder if the files in different folders look too different. Fix it by making layouts consistent or by writing the DDL yourself.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "What happens when you run one Athena query",
        actors: ["Analyst", "Athena", "Glue Data Catalog", "S3"],
        messages: [
          { from: 0, to: 1, label: "SELECT ... WHERE processed_date = '2026-12-01'" },
          { from: 1, to: 2, label: "Get table schema and partition location" },
          { from: 2, to: 1, label: "Parquet, columns, one matching partition" },
          { from: 1, to: 3, label: "Read only needed columns in that folder" },
          { from: 1, to: 3, label: "Write results CSV to results bucket" },
          { from: 1, to: 0, label: "Rows plus data scanned for billing" },
        ],
      },
    ],
    examples: [
      {
        title: "Convert raw JSON results to partitioned Parquet with CTAS",
        explanation: "Prerequisites: a sandbox account, a bucket named example-lab-lake with synthetic JSON lines under raw/, and a table lab.raw_results defined over it. Step 1: run the CTAS below in a lab workgroup. Step 2: check the Recent queries tab and note data scanned. Step 3: run the same aggregate against both tables; the Parquet query should scan far fewer bytes. Evidence: Parquet files appear under curated/file_results/processed_date=.../. Cleanup: DROP TABLE removes only metadata, so also delete the curated prefix with aws s3 rm --recursive.",
        code: {
          lang: "sql",
          code: "CREATE TABLE lab.file_results\nWITH (\n  format = 'PARQUET',\n  write_compression = 'SNAPPY',\n  external_location = 's3://example-lab-lake/curated/file_results/',\n  partitioned_by = ARRAY['processed_date']\n) AS\nSELECT file_id, status, bytes,\n       substr(processed_at, 1, 10) AS processed_date\nFROM lab.raw_results;",
        },
      },
      {
        title: "Use partition projection so new days appear automatically",
        explanation: "The worker writes a new date folder every day, and someone keeps forgetting MSCK REPAIR TABLE. Step 1: add projection properties to the table, describing processed_date as a date with a known format and range. Step 2: query yesterday's date without running any repair. Evidence: rows come back for a folder that was never added to the catalog. Rollback: set projection.enabled to false and register partitions again the old way.",
        code: {
          lang: "sql",
          code: "ALTER TABLE lab.file_results SET TBLPROPERTIES (\n  'projection.enabled' = 'true',\n  'projection.processed_date.type' = 'date',\n  'projection.processed_date.format' = 'yyyy-MM-dd',\n  'projection.processed_date.range' = '2026-01-01,NOW',\n  'storage.location.template' =\n    's3://example-lab-lake/curated/file_results/processed_date=${processed_date}/'\n);",
        },
      },
    ],
    cheatSheet: [
      "Athena bills per byte scanned (minimum 10 MB per query); partitions and Parquet cut scanned bytes.",
      "MSCK REPAIR TABLE loads Hive-style partitions; ALTER TABLE ADD PARTITION adds one at a time.",
      "Partition projection computes partition paths from table properties, no catalog updates needed.",
      "CTAS with format = 'PARQUET' converts raw data into a new curated table.",
      "DROP TABLE on an external table deletes metadata only; delete the S3 prefix separately.",
      "Workgroups enforce result location, encryption and a per-query scan limit.",
      "Queries need Athena, Glue and S3 permissions plus write access to the results location.",
    ],
    quiz: [
      {
        q: "Which change usually reduces Athena cost the most for a query reading 3 of 20 columns?",
        options: ["Adding more Glue crawlers", "Converting the data from JSON to Parquet", "Switching the query to a different Region", "Increasing the result file size"],
        answer: 1,
        why: "Parquet is columnar, so Athena reads only the 3 needed columns instead of whole rows.",
      },
      {
        q: "New daily folders exist in S3 but Athena returns no rows for them. The table has no partition projection. What is missing?",
        options: ["A KMS key", "A larger workgroup", "The partitions have not been registered in the catalog", "Athena needs to be restarted"],
        answer: 2,
        why: "Without projection, Athena only reads partitions listed in the Glue Data Catalog.",
      },
      {
        q: "What does the Glue Data Catalog store?",
        options: ["Table metadata such as columns, format and location", "A copy of every data file", "Only query results", "IAM users and passwords"],
        answer: 0,
        why: "The catalog holds metadata; the data itself stays in S3.",
      },
      {
        q: "Which partition key is the worst choice for a table of file results?",
        options: ["processed_date", "region", "status, with five possible values", "file_id, unique for every file"],
        answer: 3,
        why: "A unique ID creates one tiny folder per file, which slows planning and listing.",
      },
      {
        q: "How can you stop a single lab query from scanning a huge amount of data by mistake?",
        options: ["Turn on S3 versioning", "Set a per-query data usage limit on the workgroup", "Use SELECT * only on weekends", "Delete the Glue database"],
        answer: 1,
        why: "A workgroup data usage control cancels queries that exceed the byte limit.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a local partitioned data set and query one partition with DuckDB, without any AWS account.",
        hint: "Write two folders named processed_date=2026-12-01 and processed_date=2026-12-02, each with a small CSV, then use hive_partitioning.",
        solution: "mkdir -p lake/processed_date=2026-12-01 lake/processed_date=2026-12-02\nprintf 'file_id,status\\nf1,ok\\nf2,failed\\n' > lake/processed_date=2026-12-01/a.csv\nprintf 'file_id,status\\nf3,ok\\n' > lake/processed_date=2026-12-02/a.csv\nduckdb -c \"SELECT processed_date, status, count(*) FROM read_csv('lake/*/*.csv', hive_partitioning=true) WHERE processed_date='2026-12-01' GROUP BY ALL;\"",
      },
      {
        level: "medium",
        task: "In a sandbox account, define an Athena table over JSON lines in s3://example-lab-lake/raw/, run a count, and record the data scanned.",
        hint: "Use the JSON SerDe org.openx.data.jsonserde.JsonSerDe and point LOCATION at the folder, not a file.",
        solution: "CREATE EXTERNAL TABLE lab.raw_results (\n  file_id string, status string, bytes bigint, processed_at string\n)\nROW FORMAT SERDE 'org.openx.data.jsonserde.JsonSerDe'\nLOCATION 's3://example-lab-lake/raw/';\n\nSELECT status, count(*) FROM lab.raw_results GROUP BY status;\n-- Evidence: Recent queries shows Data scanned for this query.\n-- Cleanup later: DROP TABLE lab.raw_results; aws s3 rm s3://example-lab-lake/raw/ --recursive",
      },
      {
        level: "hard",
        task: "Write a least-privilege IAM policy for an analyst who may query only the lab database through the lab workgroup.",
        hint: "Combine Athena actions on the workgroup ARN, Glue read actions on the catalog, database and its tables, S3 read on the data prefix and write on the results prefix.",
        solution: "Statements (Region us-east-1, account 111122223333):\n1. athena:StartQueryExecution, GetQueryExecution, GetQueryResults, StopQueryExecution\n   on arn:aws:athena:us-east-1:111122223333:workgroup/lab\n2. glue:GetDatabase, GetTable, GetTables, GetPartitions on the catalog,\n   database/lab and table/lab/*\n3. s3:GetObject on arn:aws:s3:::example-lab-lake/curated/*\n   and s3:ListBucket on the bucket with an s3:prefix condition for curated/\n4. s3:GetObject, PutObject, GetBucketLocation on the results bucket prefix\nTest: run a query in workgroup primary and expect AccessDenied.",
      },
    ],
    faq: [
      { q: "Do I need a Glue crawler to use Athena?", a: "No. A crawler is convenient for guessing schemas, but you can define tables with CREATE EXTERNAL TABLE in Athena, which is more predictable and costs nothing extra." },
      { q: "Is Athena free?", a: "No. You pay per byte scanned, plus normal S3 storage and requests. A small lab costs cents, and you can practise locally with DuckDB for free." },
      { q: "Can Athena update or delete rows?", a: "Not in plain external tables. Apache Iceberg tables in Athena support UPDATE, DELETE and MERGE, which is the usual route when you need row changes." },
      { q: "Why are my query results stored in S3?", a: "Athena writes every result set to the results location so you can download or reuse it. Add a lifecycle rule so those files do not pile up." },
    ],
  },

  "aws-data-analytics/aws-stream-and-warehouse": {
    plain: [
      "A queue like SQS hands each message to one worker and deletes it once it is processed. A stream works differently. Every event is written to an ordered log and kept for a set time. Many different consumers can read the same log, each at its own pace, and any of them can go back and read it again. That ability to re-read is called replay.",
      "AWS gives you two main streaming services. Amazon Kinesis Data Streams is an AWS-native service you call with the AWS SDK and secure with IAM. Amazon MSK runs Apache Kafka for you, so any Kafka client or connector works. Both split a stream into parts (shards in Kinesis, partitions in Kafka) so it can grow, and both keep events in order within each part.",
      "A data warehouse is a different tool for a different job. Amazon Redshift stores large tables in a columnar format and answers analytical SQL quickly: joins, aggregates and dashboards over months of data. Streams move events now; the warehouse answers questions later. A common pipeline sends a stream into S3 or straight into Redshift, then analysts query the warehouse.",
      "Choosing well means asking a few plain questions. How far back might you need to replay? Will the event format change, and who reads old events? Does the team already know Kafka? What does the option cost when nothing is happening? The answers usually point to one option clearly.",
      "Cost note: Kinesis, MSK and Redshift all bill by the hour in provisioned modes, and even on-demand or serverless modes have charges. For a lab, run Apache Kafka locally in Docker and use DuckDB or PostgreSQL as a stand-in warehouse, then do a design-only comparison for the AWS services.",
    ],
    deepDive: [
      {
        heading: "Kinesis Data Streams and MSK compared in detail",
        body: "Kinesis Data Streams has two capacity modes. In provisioned mode you choose a shard count; each shard accepts up to 1 MB/s or 1,000 records/s of writes and serves 2 MB/s of reads shared by standard consumers. Enhanced fan-out gives a consumer its own 2 MB/s per shard. In on-demand mode Kinesis scales shards for you and you pay per GB plus a per-stream charge. Lambda can read a stream directly through an event source mapping. Amazon MSK gives you real Kafka: topics, partitions, consumer groups and the Kafka Connect ecosystem. Provisioned MSK means you pick broker types and storage; MSK Serverless removes broker sizing but has its own quotas. Kafka gives more control over retention, compaction and client tuning, at the price of more concepts to learn.",
        bullets: ["Order is kept per shard or partition, chosen by partition key", "Kinesis auth: IAM; MSK auth: IAM, SASL/SCRAM or TLS", "Kafka log compaction keeps the latest event per key", "Both can feed Lambda, Flink and S3"],
      },
      {
        heading: "Replay: retention windows and consumer positions",
        body: "Replay works because consumers, not the stream, track their position. In Kinesis, a consumer reads with a shard iterator such as TRIM_HORIZON (oldest available), LATEST, AT_SEQUENCE_NUMBER or AT_TIMESTAMP. Retention is 24 hours by default and can be raised up to 365 days, with extra charges beyond the default. In Kafka, each consumer group stores committed offsets, and you can reset a group to an earlier offset or timestamp with the kafka-consumer-groups tool. Replay is only safe when the consumer is idempotent: writing the same result twice must give the same end state. In our file service, a DynamoDB conditional write on file_id makes replayed events harmless.",
        visual: {
          type: "flow",
          title: "Replaying six hours after a bad deploy",
          steps: [
            { label: "Spot bad results", detail: "Alarm on error rate at 14:00" },
            { label: "Deploy the fix", detail: "Consumer v2 passes tests" },
            { label: "Reset position", detail: "AT_TIMESTAMP 08:00 or reset Kafka offsets" },
            { label: "Reprocess", detail: "Idempotent writes overwrite bad results" },
            { label: "Verify", detail: "Counts match source for 08:00 to 14:00" },
          ],
        },
      },
      {
        heading: "Planning for schema evolution",
        body: "Events live longer than code. If you replay a week of events, the new consumer reads old shapes; if a producer upgrades first, old consumers read new shapes. Backward compatible means new readers can read old data; forward compatible means old readers can read new data. Safe changes: add an optional field with a default, or stop sending a field readers already treat as optional. Unsafe changes: rename a field, change its type, or make an optional field required. A schema registry enforces this. AWS Glue Schema Registry supports Avro, JSON Schema and Protobuf and works with both Kinesis and MSK; many Kafka teams also use a Confluent-compatible registry. Put a schema version number in each event so consumers can branch when they must.",
        bullets: ["Add fields as optional with defaults", "Never rename or retype in place; add a new field instead", "Version the event: schema_version: 2", "Test consumers against stored old events before replaying"],
      },
      {
        heading: "Where Redshift fits and what it costs",
        body: "Redshift is a columnar, massively parallel SQL warehouse. Data usually arrives with COPY from S3, through Amazon Data Firehose, through streaming ingestion from Kinesis or MSK into a materialized view, or through zero-ETL integrations from some AWS databases. Redshift Spectrum can also query files in S3 through the Glue Data Catalog without loading them. Redshift Serverless bills per RPU-hour while it is processing work, plus storage; provisioned RA3 clusters bill per node-hour whether busy or not. Choose Redshift when many users run repeated, complex queries and dashboards over large joined data. For occasional ad hoc queries on a lake, Athena is often cheaper; for per-event logic, use a stream consumer instead.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Pick a tool by the question you are answering",
        root: "What do you need?",
        children: [
          { label: "Each message handled once", children: ["Amazon SQS", "No replay after delete"] },
          { label: "Many readers and replay", children: ["Kinesis Data Streams", "Amazon MSK"] },
          { label: "Deliver a stream to storage", children: ["Amazon Data Firehose", "Writes to S3, Redshift and more"] },
          { label: "Transform events in flight", children: ["Managed Service for Apache Flink", "Lambda for simple cases"] },
          { label: "Analytical SQL over history", children: ["Athena on the lake", "Redshift for heavy dashboards"] },
        ],
      },
    ],
    examples: [
      {
        title: "Choosing a stream for file-status events",
        explanation: "Scenario: the file service emits about 50 status events per second. Three consumers need them: a live dashboard, an audit archive and a fraud check. The team knows AWS but not Kafka, and must be able to replay 7 days. Step 1: rule out SQS, because three independent readers and replay are needed. Step 2: compare Kinesis and MSK. 50 small events per second fit one shard. Step 3: retention of 7 days is supported by Kinesis with extended retention. Step 4: no Kafka skills or tools exist. Decision: Kinesis Data Streams in on-demand mode, with Firehose writing to S3 for the archive. Revisit MSK if Kafka connectors become a need.",
      },
      {
        title: "Replay events from a timestamp in Kinesis",
        explanation: "A consumer bug wrote wrong sizes from 08:00 UTC. After deploying the fix, you read the stream again from that time. Prerequisite: the window is within the retention period. The commands below get an iterator for one shard and read a batch; a real consumer (KCL or Lambda with a starting position of AT_TIMESTAMP) loops over all shards. Evidence: records with ApproximateArrivalTimestamp at or after 08:00. Cleanup: delete the lab stream, because on-demand streams also bill per hour.",
        code: {
          lang: "bash",
          code: "aws kinesis list-shards --stream-name file-events\n\nIT=$(aws kinesis get-shard-iterator \\\n  --stream-name file-events \\\n  --shard-id shardId-000000000000 \\\n  --shard-iterator-type AT_TIMESTAMP \\\n  --timestamp 2026-12-01T08:00:00Z \\\n  --query ShardIterator --output text)\n\naws kinesis get-records --shard-iterator \"$IT\" --limit 25\n\n# lab cleanup\naws kinesis delete-stream --stream-name file-events",
        },
      },
    ],
    cheatSheet: [
      "Kinesis shard: 1 MB/s or 1,000 records/s in, 2 MB/s out (shared unless enhanced fan-out).",
      "Kinesis retention: 24 hours by default, extendable up to 365 days at extra cost.",
      "Replay in Kinesis with AT_TIMESTAMP or TRIM_HORIZON; in Kafka, reset consumer group offsets.",
      "Order is guaranteed only within one shard or partition; choose the partition key carefully.",
      "Safe schema change: add an optional field with a default. Unsafe: rename, retype, make required.",
      "Amazon Data Firehose delivers streams to S3 or Redshift without writing a consumer.",
      "Redshift Serverless bills per RPU-hour while working; provisioned clusters bill per node-hour.",
      "Lab alternative: Kafka in Docker plus DuckDB or PostgreSQL as the warehouse.",
    ],
    quiz: [
      {
        q: "Why can a stream support replay when an SQS queue cannot?",
        options: ["Streams are encrypted and queues are not", "Streams keep events for a retention window and consumers track their own position", "Queues are limited to one Region", "Streams store events in a database table"],
        answer: 1,
        why: "Queue messages are deleted after processing, while stream records stay readable until retention expires.",
      },
      {
        q: "Which schema change is backward compatible for consumers reading old events?",
        options: ["Renaming size to bytes", "Changing bytes from integer to string", "Making customer_id required", "Adding an optional region field with a default"],
        answer: 3,
        why: "New readers can fill in the default for old events that lack the field.",
      },
      {
        q: "A team already runs Kafka Connect and Kafka client libraries on premises. Which AWS service fits best?",
        options: ["Amazon MSK", "Amazon SQS", "Kinesis Data Streams", "Amazon SNS"],
        answer: 0,
        why: "MSK runs Apache Kafka, so existing clients and connectors work unchanged.",
      },
      {
        q: "Events for one file must be processed in order. What should the partition key be?",
        options: ["A random UUID", "The current timestamp", "The file_id", "The same constant for every event"],
        answer: 2,
        why: "All events with the same file_id go to the same shard or partition, which keeps their order, while different files still spread out.",
      },
      {
        q: "Which job is Redshift designed for?",
        options: ["Processing each event within milliseconds", "Fast analytical SQL over large historical tables", "Storing user session tokens", "Delivering messages to mobile phones"],
        answer: 1,
        why: "Redshift is a columnar data warehouse for analytical queries.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For the file service, write down whether each need is better served by SQS, a stream or a warehouse: resize each image once; three teams read every status event; monthly failure report.",
        hint: "Ask: one reader or many, replay or not, per event or over history.",
        solution: "Resize each image once: SQS (one worker per message, no replay needed).\nThree teams read every status event: a stream (Kinesis or MSK) with three consumers.\nMonthly failure report: warehouse or lake query (Redshift, or Athena on S3).",
      },
      {
        level: "medium",
        task: "Run Kafka locally, produce three events, consume them, then replay from the beginning with a new consumer group.",
        hint: "The apache/kafka image starts a single-node broker; the CLI scripts are under /opt/kafka/bin inside the container.",
        solution: "docker run -d --name kafka -p 9092:9092 apache/kafka:latest\nB=/opt/kafka/bin\ndocker exec kafka $B/kafka-topics.sh --create --topic file-events --bootstrap-server localhost:9092\nprintf 'f1:ok\\nf2:failed\\nf3:ok\\n' | docker exec -i kafka $B/kafka-console-producer.sh --topic file-events --bootstrap-server localhost:9092\ndocker exec kafka $B/kafka-console-consumer.sh --topic file-events --group dash --from-beginning --bootstrap-server localhost:9092 --timeout-ms 5000\ndocker exec kafka $B/kafka-console-consumer.sh --topic file-events --group audit --from-beginning --bootstrap-server localhost:9092 --timeout-ms 5000\n# Evidence: both groups print all three events. Cleanup: docker rm -f kafka",
      },
      {
        level: "hard",
        task: "Write a one-page decision record comparing Kinesis on-demand, MSK Serverless and provisioned MSK for 2,000 events per second, 14-day replay and a team with Kafka experience. Include idle cost.",
        hint: "Use the AWS Pricing Calculator for numbers and state assumptions such as event size and Region. Cover replay, schema registry, operations and cost when traffic is zero.",
        solution: "Context: 2,000 events/s x 1 KB, us-east-1, 14-day retention, Kafka-skilled team.\nOptions: Kinesis on-demand; MSK Serverless; MSK provisioned (3 brokers, 3 AZs).\nReplay: all meet 14 days (Kinesis extended retention; Kafka topic retention.ms).\nSchema: Glue Schema Registry works with all three.\nOperations: Kinesis and MSK Serverless lowest; provisioned MSK needs broker sizing and upgrades.\nIdle cost: list hourly charges from the calculator for each.\nDecision: MSK Serverless if quotas fit, else provisioned MSK; reason: Kafka skills and tools.\nRevisit when throughput or retention changes by 2x.",
      },
    ],
    faq: [
      { q: "What is the difference between Kinesis Data Streams and Amazon Data Firehose?", a: "Data Streams is a stream you read with your own consumers and can replay. Firehose is a delivery service that buffers incoming data and writes it to destinations such as S3 or Redshift, with no replay of its own." },
      { q: "Is Kafka better than Kinesis?", a: "Neither is better in general. Kafka offers more control and a large ecosystem; Kinesis is simpler to run if you are already all-in on AWS. Choose based on team skills, tools and cost." },
      { q: "Do I need Redshift if I already have Athena?", a: "Often not at first. Athena is fine for occasional queries on S3. Redshift pays off when many users run frequent, complex queries and need steady, fast dashboards." },
    ],
  },

  "aws-data-analytics/aws-data-governance": {
    plain: [
      "Once a data lake has real data, people start asking for access. Finance wants failure counts, support wants per-customer history, and a partner wants a monthly extract. Governance is the set of rules that decides who gets what, how sensitive data is protected and when old data is deleted. Without it, access grows by copy and paste and nobody knows who can see what.",
      "Start with ownership. Every data set needs a named owner, a person or team who answers three questions: who may use this data, for what purpose, and for how long should we keep it. The platform team runs the tools, but the owner makes the decisions. Write the owner down next to the table, for example in a table property or a catalog description.",
      "AWS Lake Formation turns those decisions into permissions. Instead of writing long S3 bucket policies, you grant SELECT on a database, a table, some columns or even some rows, much like GRANT in a normal database. Athena, Redshift Spectrum and AWS Glue check these grants, and Lake Formation hands them short-lived credentials to read only the allowed data.",
      "Retention is the last piece. Some data must be deleted after a set time, for privacy. Some must be kept, for audit. S3 lifecycle rules delete or archive objects on a schedule, and S3 Object Lock stops anyone deleting objects before a date. Amazon Macie can scan buckets to find personal data you did not know was there.",
      "Cost note: Lake Formation permissions do not add a large bill on their own; you pay for the services underneath, such as S3, Glue and Athena. Macie charges per bucket and per GB scanned, so use a small synthetic bucket in a lab. You can also do this topic as a design exercise on paper.",
    ],
    deepDive: [
      {
        heading: "How Lake Formation permissions actually work",
        body: "First you register an S3 location with Lake Formation, using a role that can read it. From then on, for tables in that location, query engines ask Lake Formation for access. Lake Formation checks the caller's grants and, if allowed, vends temporary credentials scoped to the data, then the engine applies any column or row limits. A data lake administrator manages grants. A big trap is the compatibility default: new databases and tables may carry a grant to IAMAllowedPrincipals, which means plain IAM policies still control access and Lake Formation grants are bypassed. To truly enforce Lake Formation, remove that grant (or adjust the default settings for new resources) once your grants are in place. Hybrid access mode lets you move tables over gradually.",
        visual: {
          type: "sequence",
          title: "A query against a Lake Formation-governed table",
          actors: ["Analyst role", "Athena", "Lake Formation", "S3"],
          messages: [
            { from: 0, to: 1, label: "SELECT file_id, status FROM results" },
            { from: 1, to: 2, label: "Check grants for this role and table" },
            { from: 2, to: 1, label: "Allowed columns plus temporary credentials" },
            { from: 1, to: 3, label: "Read objects with vended credentials" },
            { from: 1, to: 0, label: "Rows with only permitted columns" },
          ],
        },
      },
      {
        heading: "Granting by name, by tag and by row",
        body: "The named resource method grants on a specific database or table. It is clear but grows with every new table. LF-Tag based access control (LF-TBAC) scales better: you define tags such as domain=files and sensitivity=public or restricted, attach them to databases, tables or columns, and grant on tag expressions. A new table tagged domain=files and sensitivity=public is instantly readable by everyone granted that expression, with no new grant. Data filters add fine-grained control: a filter names included or excluded columns and a row filter expression like region = 'eu', and you grant SELECT through the filter. Column-level grants are good for hiding fields like email; row filters are good for giving each team only its region.",
        bullets: ["Named grants: simple, explicit, many statements", "LF-Tags: scale with new tables automatically", "Column grants hide personal fields", "Row filters split one table by team or region"],
      },
      {
        heading: "Sharing across accounts",
        body: "In a multi-account setup, the lake usually lives in a central data account and consumers live in their own accounts. Lake Formation shares catalog resources to another account, an organization or an organizational unit using AWS Resource Access Manager (RAM). The consumer account accepts the share (automatic within an organization, depending on settings), sees the shared database or table, and creates a resource link so the table appears in its own catalog. Then the consumer account's data lake administrator grants access to its own roles. This two-step model keeps each account in charge of its own people: the producer decides which account gets what, and the consumer decides which of its users can use it. The data never leaves the producer's bucket.",
        bullets: ["Producer grants to an account, org or OU", "RAM carries the share", "Consumer creates a resource link and grants internally", "Revoke in the producer to cut off the whole account"],
      },
      {
        heading: "Protection and retention decisions",
        body: "Protection starts with knowing where sensitive data is. Amazon Macie scans S3 objects with managed and custom data identifiers and reports findings such as credit card numbers or names. Classify each data set (for example public, internal, restricted) and record it as an LF-Tag so access follows the class. Encrypt with SSE-KMS where you need key-level control and audit; remember readers then also need kms:Decrypt. For retention, agree a rule per class with the owner, then automate it. Lifecycle rules can expire raw uploads after 30 days and move curated data to a cheaper storage class. Object Lock in compliance mode cannot be shortened by anyone, including the root user, so test it in a throwaway bucket first. On versioned buckets, expire noncurrent versions too, or deleted data lingers.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The data access request loop",
        steps: [
          { label: "Request", detail: "Team asks for data and states the purpose" },
          { label: "Owner approves", detail: "Scope: columns, rows, duration" },
          { label: "Grant", detail: "Lake Formation grant or LF-Tag expression" },
          { label: "Use and audit", detail: "CloudTrail records data access calls" },
          { label: "Review", detail: "Quarterly check; revoke what is unused" },
        ],
      },
    ],
    examples: [
      {
        title: "Give support access to file results without customer emails",
        explanation: "Scenario: the table lab.file_results has file_id, status, bytes, customer_email and region. Support needs counts by status but must not see emails. Step 1: the data owner approves columns file_id, status, bytes and region. Step 2: grant SELECT on those columns to the support role. Step 3: test as support: SELECT customer_email fails, and SELECT status works. Evidence: Athena returns an error naming the column, and CloudTrail shows the Lake Formation GetDataAccess call. Rollback: revoke the grant with the matching revoke-permissions command.",
        code: {
          lang: "bash",
          code: "aws lakeformation grant-permissions \\\n  --principal DataLakePrincipalIdentifier=arn:aws:iam::111122223333:role/support-analyst \\\n  --permissions SELECT \\\n  --resource '{\"TableWithColumns\": {\n      \"DatabaseName\": \"lab\",\n      \"Name\": \"file_results\",\n      \"ColumnNames\": [\"file_id\", \"status\", \"bytes\", \"region\"]}}'",
        },
      },
      {
        title: "Automate retention for raw uploads",
        explanation: "Decision from the owner: raw uploads may contain personal data and must be deleted 30 days after upload; curated results are kept 400 days. Step 1: add the lifecycle rule below to the raw bucket. Step 2: because versioning is on, also expire noncurrent versions so deleted files do not linger. Evidence: get-bucket-lifecycle-configuration shows the rule, and objects older than 30 days disappear within a day or two of becoming eligible. Rollback: delete or edit the rule.",
        code: {
          lang: "json",
          code: "{\n  \"Rules\": [{\n    \"ID\": \"expire-raw-uploads\",\n    \"Status\": \"Enabled\",\n    \"Filter\": { \"Prefix\": \"uploads/\" },\n    \"Expiration\": { \"Days\": 30 },\n    \"NoncurrentVersionExpiration\": { \"NoncurrentDays\": 7 },\n    \"AbortIncompleteMultipartUpload\": { \"DaysAfterInitiation\": 7 }\n  }]\n}",
        },
      },
    ],
    cheatSheet: [
      "Every data set needs a named owner who approves access and retention.",
      "Register the S3 location with Lake Formation before relying on its grants.",
      "Remove the IAMAllowedPrincipals grant or Lake Formation permissions are bypassed.",
      "LF-Tags grant by label, so new tagged tables are covered automatically.",
      "Data filters combine column limits and a row filter expression in one grant.",
      "Cross-account shares go through AWS RAM; the consumer grants to its own roles.",
      "Lifecycle rules delete on schedule; Object Lock blocks deletion until a retention date.",
      "Macie finds sensitive data in S3; record the class as an LF-Tag.",
    ],
    quiz: [
      {
        q: "After setting Lake Formation column grants, an analyst can still read every column. What is the most likely cause?",
        options: ["The table is in Parquet", "The IAMAllowedPrincipals grant is still in place, so IAM permissions apply", "Athena does not support Lake Formation", "The analyst used the wrong Region for S3"],
        answer: 1,
        why: "That compatibility grant keeps IAM-only access active and bypasses fine-grained grants.",
      },
      {
        q: "Which approach scales best when a team must read every new public table in a domain?",
        options: ["A new named grant for each table", "A bucket policy per table", "An LF-Tag expression grant such as domain=files and sensitivity=public", "Copying the tables into the team's account"],
        answer: 2,
        why: "Any table with matching tags is covered without new grants.",
      },
      {
        q: "In a cross-account share, who grants access to individual roles in the consumer account?",
        options: ["The consumer account's data lake administrator", "The producer account's root user", "AWS Support", "Nobody; all roles get access automatically"],
        answer: 0,
        why: "The producer shares to the account, and the consumer admin grants to its own principals.",
      },
      {
        q: "Which S3 feature prevents deletion of an object before a set date, even by administrators?",
        options: ["Lifecycle expiration", "Transfer Acceleration", "Requester Pays", "Object Lock in compliance mode"],
        answer: 3,
        why: "Compliance mode retention cannot be shortened or removed by any user until it expires.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For three data sets (raw uploads, file results, monthly finance report) write the owner, classification and retention rule.",
        hint: "Think about who decides, whether personal data is present and why you keep it.",
        solution: "Raw uploads: owner = product team; class = restricted (may hold personal data); delete after 30 days.\nFile results: owner = platform team; class = internal; keep 400 days, then delete.\nFinance report: owner = finance; class = internal; keep 7 years for audit (confirm with finance or legal).",
      },
      {
        level: "medium",
        task: "Create LF-Tags for sensitivity and attach sensitivity=restricted to the customer_email column only.",
        hint: "Use create-lf-tag, then add-lf-tags-to-resource with a TableWithColumns resource.",
        solution: "aws lakeformation create-lf-tag --tag-key sensitivity --tag-values public restricted\naws lakeformation add-lf-tags-to-resource \\\n  --resource '{\"Table\":{\"DatabaseName\":\"lab\",\"Name\":\"file_results\"}}' \\\n  --lf-tags TagKey=sensitivity,TagValues=public\naws lakeformation add-lf-tags-to-resource \\\n  --resource '{\"TableWithColumns\":{\"DatabaseName\":\"lab\",\"Name\":\"file_results\",\"ColumnNames\":[\"customer_email\"]}}' \\\n  --lf-tags TagKey=sensitivity,TagValues=restricted\n# Evidence: get-resource-lf-tags shows the column override.",
      },
      {
        level: "hard",
        task: "Design a cross-account setup: the data account 111122223333 shares lab.file_results with the analytics account 444455556666, where only the reporting role may read it, with rows limited to region = 'eu'.",
        hint: "Create a data filter in the producer, grant through the filter to the consumer account, then grant on a resource link in the consumer.",
        solution: "Producer (111122223333):\n1. Create data filter eu_only on lab.file_results, row filter region = 'eu', all safe columns.\n2. Grant SELECT through eu_only to account 444455556666 (shared via AWS RAM).\nConsumer (444455556666):\n3. Accept the RAM share if not automatic.\n4. Create resource link lab_shared.file_results pointing to the shared table.\n5. Grant DESCRIBE on the link and SELECT on the target to role reporting.\nTest: reporting sees only EU rows; another role gets AccessDenied.\nRevoke: remove the producer grant to cut off the account.",
      },
    ],
    faq: [
      { q: "Do I need Lake Formation if I already use IAM and bucket policies?", a: "Not for a small lake with one team. Lake Formation pays off when you need column or row limits, tag-based grants or many cross-account consumers." },
      { q: "Does Lake Formation copy my data?", a: "No. Data stays in your S3 buckets. Lake Formation manages permissions and hands query engines temporary credentials to read it." },
      { q: "What is the difference between a lifecycle rule and Object Lock?", a: "A lifecycle rule deletes or moves objects after a time. Object Lock stops objects being deleted or overwritten before a time. One enforces deletion, the other enforces keeping." },
      { q: "How do I find personal data I did not know was in S3?", a: "Run Amazon Macie sensitive data discovery on the bucket. It reports objects that contain matches for data types such as names, addresses or card numbers." },
    ],
  },
};

export default extra;
