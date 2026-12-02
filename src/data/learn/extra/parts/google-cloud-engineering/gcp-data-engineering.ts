import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-data-engineering/gcp-bigquery-practical": {
    plain: [
      "BigQuery is a place to keep large tables and ask questions about them with SQL. You do not set up servers. You create a dataset, load data into a table and run queries. Google handles the machines behind it.",
      "The key idea is that a query is billed by how much data it reads, not by how long it takes. That is why BigQuery stores data by column. If your table has 30 columns and you ask for two, it reads only those two.",
      "Two features cut the amount read even more. Partitioning splits a table into slices, usually by day. Clustering keeps rows with similar values, such as the same customer, near each other. A filter on the partition column lets BigQuery skip whole slices.",
      "Before you run a big query, do a dry run. It tells you how many bytes the query would read and costs nothing. You can also set a maximum bytes billed limit, so a mistake fails fast instead of making a large bill.",
      "BigQuery is not your app's database. It is good at totals over millions of rows. For a shop that saves one order at a time, use a database like Cloud SQL and copy the data into BigQuery for reports.",
    ],
    deepDive: [
      {
        heading: "How BigQuery charges for a query",
        body: "With on-demand pricing you pay for the bytes a query processes. The count depends on which columns you select and which partitions are read. It does not depend on how many rows you return, so LIMIT does not reduce it. Check current prices on the BigQuery pricing page, because they change. The other model is capacity pricing, where you reserve compute slots and pay for those instead. Learners almost always start on-demand. Storage is billed separately and older, unchanged data can cost less.",
        bullets: [
          "Select only the columns you need",
          "Filter on the partition column",
          "LIMIT does not lower bytes billed",
          "Dry run shows the estimate",
          "Maximum bytes billed is a safety cap",
        ],
      },
      {
        heading: "Partitioning and clustering together",
        body: "Partition on a column you almost always filter by, such as a date. Cluster on columns you filter or join on within that, such as customer_id. BigQuery keeps metadata about each block of data, so a filter on a clustered column lets it skip blocks. You can also set require_partition_filter on a table so queries without a partition filter are rejected. This is a simple guard against full scans of a large table.",
        bullets: [
          "Partition by date, timestamp or integer range",
          "Cluster by up to four columns",
          "Order of clustering columns matters",
          "Very small tables gain little from either",
        ],
        visual: {
          type: "tree",
          title: "A table split into partitions and clusters",
          root: "orders table",
          children: [
            { label: "Partition 2026-01-14", children: ["Cluster: customer A to F", "Cluster: customer G to M"] },
            { label: "Partition 2026-01-15", children: ["Cluster: customer A to F", "Cluster: customer G to M"] },
            { label: "Partition 2026-01-16", children: ["Cluster: customer A to F", "Cluster: customer G to M"] },
          ],
        },
      },
      {
        heading: "Warehouse and operational database",
        body: "An operational (OLTP) database like Cloud SQL stores each row together, uses indexes and handles many small reads and writes with strong transaction rules. A warehouse like BigQuery stores each column together and is tuned to scan huge amounts of data fast. Using the wrong one hurts. Updating single rows all day in BigQuery is slow and awkward. Running a yearly sales report on your app database can slow the app down. A common design is to keep both and copy data from one to the other.",
        visual: {
          type: "compare",
          title: "Operational database against warehouse",
          columns: [
            { title: "Cloud SQL (OLTP)", points: ["Row storage", "Fast single-row reads and writes", "Indexes and transactions", "Powers the app"] },
            { title: "BigQuery (warehouse)", points: ["Column storage", "Scans millions of rows fast", "Billed per bytes read", "Powers reports"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Safe query habit",
        actors: ["Analyst", "BigQuery"],
        messages: [
          { from: 0, to: 1, label: "Dry run: how many bytes?" },
          { from: 1, to: 0, label: "Estimate: 1.2 GB" },
          { from: 0, to: 1, label: "Add partition filter, dry run again" },
          { from: 1, to: 0, label: "Estimate: 40 MB" },
          { from: 0, to: 1, label: "Run with maximum bytes billed" },
          { from: 1, to: 0, label: "Results" },
        ],
      },
    ],
    examples: [
      {
        title: "Load a CSV into a partitioned, clustered table",
        explanation:
          "Prerequisites: a Google Cloud project with billing or the BigQuery sandbox, Cloud Shell, and a small CSV you made yourself with columns order_id, order_date, customer_id and total. Upload it to a bucket, create a dataset, then load. Expected evidence: bq show shows a time partitioning and clustering section. Cleanup: bq rm -r -f the dataset and delete the bucket. The free BigQuery sandbox works without a credit card, with limits such as table expiry.",
        code: {
          lang: "bash",
          code: "gcloud storage cp orders.csv gs://example-bucket/orders.csv\nbq mk --dataset --location=US shop_demo\nbq load --source_format=CSV --autodetect --skip_leading_rows=1 \\\n  --time_partitioning_field=order_date \\\n  --clustering_fields=customer_id \\\n  shop_demo.orders gs://example-bucket/orders.csv\nbq show shop_demo.orders\n# cleanup\nbq rm -r -f shop_demo",
        },
      },
      {
        title: "Estimate, then cap a query",
        explanation:
          "Run the query with --dry_run and read the bytes it prints. Then run it with --maximum_bytes_billed set a little above that. If you forget the date filter, the second command fails with a bytes-billed error instead of charging you. Expected evidence: the dry run prints a number of bytes, and a too-small cap produces an error.",
        code: {
          lang: "bash",
          code: "SQL='SELECT customer_id, SUM(total) AS spend FROM shop_demo.orders WHERE order_date BETWEEN \"2026-01-01\" AND \"2026-01-31\" GROUP BY customer_id'\nbq query --use_legacy_sql=false --dry_run \"$SQL\"\nbq query --use_legacy_sql=false --maximum_bytes_billed=50000000 \"$SQL\"",
        },
      },
    ],
    cheatSheet: [
      "bq query --dry_run shows bytes without running the query",
      "--maximum_bytes_billed makes an over-budget query fail",
      "Partition on the date you filter by; cluster on up to four columns",
      "require_partition_filter blocks queries with no partition filter",
      "LIMIT does not reduce bytes billed",
      "Avoid SELECT *; name only the columns you need",
      "Dataset location is fixed when you create it",
    ],
    quiz: [
      {
        q: "What mainly decides the cost of an on-demand BigQuery query?",
        options: ["How long it runs", "How many rows it returns", "How many bytes it processes", "How many users are logged in"],
        answer: 2,
        why: "On-demand pricing bills for the bytes the query reads.",
      },
      {
        q: "Which change most reduces bytes read for a query on one day of data?",
        options: ["Filtering on the partition column", "Adding LIMIT 10", "Renaming the table", "Using uppercase SQL"],
        answer: 0,
        why: "A partition filter lets BigQuery skip all other partitions.",
      },
      {
        q: "What does a dry run do?",
        options: ["Runs the query on a copy", "Deletes the temp tables", "Caches the result for a day", "Reports estimated bytes without executing"],
        answer: 3,
        why: "It validates the query and returns the estimate only.",
      },
      {
        q: "Your app saves one order at a time with many updates. Which store fits best?",
        options: ["BigQuery only", "Cloud SQL or another operational database", "Cloud Storage only", "A Looker explore"],
        answer: 1,
        why: "Operational databases handle many small writes. BigQuery suits analysis.",
      },
      {
        q: "How many columns can you cluster a table by?",
        options: ["One", "Up to forty", "Up to four", "Unlimited"],
        answer: 2,
        why: "BigQuery allows up to four clustering columns.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Run a dry run for SELECT * on a table, then for SELECT with two named columns. Compare the bytes.",
        hint: "Use bq query --dry_run with --use_legacy_sql=false.",
        solution: "bq query --use_legacy_sql=false --dry_run 'SELECT * FROM shop_demo.orders'\nbq query --use_legacy_sql=false --dry_run 'SELECT order_id, total FROM shop_demo.orders'\n# The second number is smaller because fewer columns are read.",
      },
      {
        level: "medium",
        task: "Create a table partitioned by order_date that rejects queries without a date filter.",
        hint: "In SQL, use PARTITION BY and OPTIONS(require_partition_filter = TRUE).",
        solution: "CREATE TABLE shop_demo.orders_p (\n  order_id STRING, order_date DATE,\n  customer_id STRING, total NUMERIC\n)\nPARTITION BY order_date\nCLUSTER BY customer_id\nOPTIONS (require_partition_filter = TRUE);",
      },
      {
        level: "hard",
        task: "Design a plan to report monthly revenue from a Cloud SQL orders table without slowing the app.",
        hint: "Think about copying data to a warehouse and how often.",
        solution: "1. Keep orders in Cloud SQL for the app.\n2. Copy changes to BigQuery on a schedule (for example a nightly export or a federated query).\n3. Store in a table partitioned by order_date.\n4. Run the monthly report in BigQuery with a date filter.\n5. Dry run it and set maximum bytes billed.\n6. The app database never runs the heavy report.",
      },
    ],
    faq: [
      { q: "Is BigQuery free?", a: "There is a free monthly query allowance and a free sandbox with limits. Beyond that you pay for storage and bytes processed, so check the current pricing page." },
      { q: "Why is my query so expensive when it returns few rows?", a: "Cost follows the bytes scanned, not the rows returned. Filter on the partition column and select fewer columns." },
      { q: "Can I partition an existing table?", a: "Not in place. Create a new partitioned table from a query on the old one and switch over." },
    ],
  },
  "gcp-data-engineering/gcp-data-pipeline-options": {
    plain: [
      "A data pipeline moves data from where it is made to where it is used, and changes it on the way. Google Cloud has a few services for this. They overlap, so it helps to know what each is best at.",
      "Dataflow runs pipelines written with Apache Beam. The same Beam code can process a file once (batch) or an endless stream of messages from Pub/Sub. Dataflow starts and stops the workers for you.",
      "Managed Service for Apache Spark, formerly called Dataproc, runs Spark and Hadoop jobs on clusters. It is a good fit when you already have Spark code or need that ecosystem. It is more hands-on than Dataflow because you think about clusters.",
      "Cloud Composer is managed Apache Airflow. It does not crunch data itself. It runs a workflow that says: load the file, then start the transform, then run a BigQuery query, then tell me if anything failed.",
      "Whatever you choose, plan for two things. Data will change shape, and messages will sometimes arrive twice. Handle both and your pipeline stays calm instead of waking you at night.",
    ],
    deepDive: [
      {
        heading: "Dataflow for batch and streaming",
        body: "A Beam pipeline reads from a source, applies transforms and writes to a sink. In batch the input is bounded, like files in Cloud Storage. In streaming it is unbounded, like a Pub/Sub subscription. Streaming pipelines group events into time windows, and a watermark tracks how late data may arrive. Dataflow autoscales workers. Streaming jobs keep running and are billed while they run, so cancel test jobs. You can launch from a template without writing code.",
        bullets: [
          "Bounded input is batch; unbounded is streaming",
          "Windows group events by time",
          "Late data is handled with watermarks and triggers",
          "Cancel or drain streaming test jobs to stop charges",
        ],
        visual: {
          type: "flow",
          title: "A streaming pipeline",
          steps: [
            { label: "Pub/Sub subscription" },
            { label: "Parse and validate" },
            { label: "Window by minute" },
            { label: "Aggregate" },
            { label: "Write to BigQuery" },
            { label: "Bad records to dead-letter table" },
          ],
        },
      },
      {
        heading: "Choosing between the three",
        body: "Start from the work, not the tool. New streaming or batch transforms with no Spark history suit Dataflow. A migration of existing Spark jobs suits managed Spark. Simple jobs that only need SQL can often run as scheduled BigQuery queries, with no extra service. When many steps must run in order across services, add Composer. Composer environments run all the time and have a base cost, so a single small job rarely justifies one.",
        bullets: [
          "SQL only: scheduled BigQuery queries",
          "Beam code or streaming: Dataflow",
          "Existing Spark: managed Spark",
          "Many ordered steps: Composer on top",
        ],
      },
      {
        heading: "Schema change and duplicate writes",
        body: "Producers add fields over time. Prefer additive changes: new nullable fields that old readers can ignore. Validate each record and send failures to a dead-letter table with the error, so one bad row does not stop the job. For duplicates, assume at-least-once delivery. Give every record a stable id and write with MERGE or by deduplicating on that id. That makes the sink idempotent: running the same input twice leaves the same result.",
        bullets: [
          "Add nullable fields; avoid renames and type changes",
          "Dead-letter bad records with the reason",
          "Use a unique id per record",
          "MERGE or dedupe at the sink",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Who does what in a data platform",
        layers: [
          { label: "Cloud Composer", detail: "Schedules and orders the work" },
          { label: "Dataflow or managed Spark", detail: "Does the transform" },
          { label: "Pub/Sub or Cloud Storage", detail: "Supplies the input" },
          { label: "BigQuery", detail: "Stores the result" },
        ],
      },
    ],
    examples: [
      {
        title: "Run a batch pipeline on Dataflow, then clean up",
        explanation:
          "Prerequisites: Dataflow, Compute Engine and Cloud Storage APIs enabled, billing on, and a bucket for temp files. Use Google's public WordCount template so there is no code to write. Expected evidence: the job reaches the Succeeded state in the Dataflow console and output files appear in your bucket. Cleanup: delete the output files and the bucket. Dataflow uses paid workers, so a short batch job costs a small amount.",
        code: {
          lang: "bash",
          code: "gcloud dataflow jobs run wordcount-demo \\\n  --gcs-location=gs://dataflow-templates/latest/Word_Count \\\n  --region=us-central1 \\\n  --parameters=inputFile=gs://dataflow-samples/shakespeare/kinglear.txt,output=gs://example-bucket/out/wc\ngcloud dataflow jobs list --region=us-central1\ngcloud storage ls gs://example-bucket/out/\n# cleanup\ngcloud storage rm -r gs://example-bucket/out/",
        },
      },
      {
        title: "Make a BigQuery sink idempotent with MERGE",
        explanation:
          "A stream retried a message, so the staging table holds the same order twice. Deduplicate staging by order_id, then merge into the final table. Run it twice: the final table is the same both times. Expected evidence: the row count of the final table does not grow on the second run. This uses synthetic tables you create yourself.",
        code: {
          lang: "sql",
          code: "MERGE shop_demo.orders_final AS t\nUSING (\n  SELECT * EXCEPT(rn) FROM (\n    SELECT *, ROW_NUMBER() OVER (\n      PARTITION BY order_id ORDER BY received_at DESC) AS rn\n    FROM shop_demo.orders_staging)\n  WHERE rn = 1) AS s\nON t.order_id = s.order_id\nWHEN MATCHED THEN UPDATE SET total = s.total\nWHEN NOT MATCHED THEN\n  INSERT (order_id, total) VALUES (s.order_id, s.total);",
        },
      },
    ],
    cheatSheet: [
      "Dataflow runs Apache Beam; one model for batch and streaming",
      "Managed Service for Apache Spark (formerly Dataproc) suits existing Spark code",
      "Cloud Composer is managed Airflow; it orders tasks, not heavy data",
      "Scheduled BigQuery queries are enough for SQL-only transforms",
      "Assume at-least-once delivery; dedupe on a unique id",
      "Add nullable fields; avoid renaming or retyping columns",
      "Route bad records to a dead-letter table",
      "Cancel or drain test streaming jobs to stop charges",
    ],
    quiz: [
      {
        q: "A team has 200 existing Spark jobs to move to Google Cloud. What fits best?",
        options: ["Rewrite all in Beam first", "Cloud Composer alone", "Looker", "Managed Service for Apache Spark"],
        answer: 3,
        why: "Managed Spark runs existing Spark code with few changes.",
      },
      {
        q: "What does Cloud Composer mainly provide?",
        options: ["Workflow scheduling with Airflow", "A message queue", "A warehouse", "A column store"],
        answer: 0,
        why: "Composer is managed Apache Airflow for scheduling and ordering tasks.",
      },
      {
        q: "A stream retries and inserts the same order twice. What is the best fix?",
        options: ["Turn off retries", "Write idempotently using a unique id", "Use a bigger machine", "Delete the topic"],
        answer: 1,
        why: "An idempotent sink gives the same result when a record repeats.",
      },
      {
        q: "Which schema change is safest for old readers?",
        options: ["Rename a column", "Change INT to STRING", "Drop a column", "Add a nullable column"],
        answer: 3,
        why: "A new nullable field can be ignored by readers that do not know it.",
      },
      {
        q: "What is a bounded data source?",
        options: ["A Pub/Sub topic", "A live sensor feed", "One with a known end, like a file", "A dead-letter table"],
        answer: 2,
        why: "Bounded means finite, so it fits batch processing.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Name the best service for each: (a) nightly SQL summary, (b) live clickstream, (c) 200 Spark jobs.",
        hint: "Think SQL only, Beam streaming, existing Spark.",
        solution: "(a) A scheduled BigQuery query.\n(b) Dataflow reading from Pub/Sub.\n(c) Managed Service for Apache Spark (formerly Dataproc).",
      },
      {
        level: "medium",
        task: "Write the stages of a pipeline that reads JSON from Pub/Sub and handles bad records safely.",
        hint: "Include a place for records that fail validation.",
        solution: "1. Read from the Pub/Sub subscription.\n2. Parse JSON; on error emit to the dead-letter output.\n3. Validate required fields and types.\n4. Add event_id as the dedupe key.\n5. Write good records to BigQuery.\n6. Write bad records and the error text to orders_dead_letter.",
      },
      {
        level: "hard",
        task: "Design a daily workflow in Composer: load a file, transform, check row count, notify on failure.",
        hint: "Draw it as a DAG with task order and a failure path.",
        solution: "Task 1: wait for file in Cloud Storage (sensor).\nTask 2: start Dataflow batch job.\nTask 3: BigQuery check, row count > 0.\nTask 4: MERGE into final table.\nTask 5: send success note.\nOn failure of any task: retry twice, then alert the on-call channel.\nSchedule: daily at 02:00. Make each task safe to rerun.",
      },
    ],
    faq: [
      { q: "Is Dataproc gone?", a: "The service is now called Managed Service for Apache Spark, formerly Dataproc. Check the current docs for exact product names and commands." },
      { q: "Do I need Composer for one job?", a: "Usually not. A scheduled query or Cloud Scheduler plus a service is simpler. Use Composer when many ordered steps need retries and monitoring." },
      { q: "Can Dataflow guarantee no duplicates?", a: "Dataflow gives strong processing guarantees inside the pipeline, but sources and sinks can still repeat data. Design the sink to be idempotent." },
    ],
  },
  "gcp-data-engineering/gcp-analytics-governance": {
    plain: [
      "Governance sounds large, but it is a short checklist. Who can see the data? Is it right? Where did it come from? Where does it live? Each question has a matching tool on Google Cloud.",
      "For access, you give people roles on a dataset, not on the whole project. If one column is sensitive, such as a phone number, you tag the column and only allow certain people to read that tag.",
      "For quality, you check the data as it arrives. Is the id missing? Is the date in the future? Is yesterday's data missing? A simple check that fails loudly is better than a wrong report nobody notices.",
      "Lineage is a map of the data's journey. Knowledge Catalog, formerly Dataplex, can show which tables feed a report. When someone asks why a number looks odd, the map shows where to look.",
      "Finally Looker puts a friendly layer on top. You describe your tables and metrics once in a model, and people build charts by choosing fields, without writing SQL.",
    ],
    deepDive: [
      {
        heading: "Three levels of access control",
        body: "Dataset-level IAM is the base: a role like BigQuery Data Viewer on one dataset. For sensitive columns, create a taxonomy of policy tags and attach a tag to a column. Only principals with the Fine-Grained Reader role on that tag can read the column. For per-user row filtering, create a row-level access policy with a filter expression. Layering the three gives least privilege without copying tables.",
        bullets: [
          "Dataset IAM for general access",
          "Policy tags for column-level security",
          "Row access policies for row filters",
          "Prefer groups over single users",
        ],
        visual: {
          type: "layers",
          title: "Layers of BigQuery access control",
          layers: [
            { label: "Project IAM", detail: "Who can run jobs at all" },
            { label: "Dataset IAM", detail: "Who can read which dataset" },
            { label: "Row access policy", detail: "Which rows a user sees" },
            { label: "Policy tag", detail: "Which columns a user sees" },
          ],
        },
      },
      {
        heading: "Quality checks and lineage",
        body: "Write checks as SQL or use data quality rules in Knowledge Catalog. Good first checks are: key is not null and unique, values are in range, row count today is close to the usual, and the newest timestamp is recent. Run them after each load and stop the downstream job on failure. Lineage records which jobs read and wrote which tables, so you can trace a report back to its sources and see what a change will affect before you make it.",
        bullets: [
          "Not null and unique keys",
          "Range and format checks",
          "Freshness: is the newest row recent?",
          "Volume: is the count near normal?",
        ],
      },
      {
        heading: "Region placement and Looker models",
        body: "A BigQuery dataset has one location, such as the US multi-region, EU or a single region like europe-west1. It cannot be changed in place. Jobs that join tables must usually run where the data is, so keep related datasets in the same location. In Looker, a LookML view maps to a table and defines dimensions (fields to group by) and measures (totals and counts). A model joins views, and an explore is the page where people pick fields. Metrics defined once stay consistent in every report.",
        bullets: [
          "Choose location from legal rules and latency",
          "Keep joined datasets in the same location",
          "Dimension: a field to group or filter by",
          "Measure: an aggregate such as sum or count",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What to check for one dataset",
        root: "orders dataset",
        children: [
          { label: "Access", children: ["Dataset role for analysts group", "Policy tag on email column"] },
          { label: "Quality", children: ["Order id unique", "Freshness under 24 hours"] },
          { label: "Lineage", children: ["Source: Cloud SQL export", "Feeds: revenue explore"] },
          { label: "Location", children: ["EU region, matching policy"] },
        ],
      },
    ],
    examples: [
      {
        title: "Row-level policy for a regional team",
        explanation:
          "Prerequisites: a BigQuery table orders with a region column, and a Google group for the EU team (use a placeholder like eu-team@example.com). Create a row access policy so that group only sees EU rows. Expected evidence: a member of the group sees only EU rows; others see none unless another policy grants them. Cleanup: drop the policy. This uses synthetic data only.",
        code: {
          lang: "sql",
          code: "CREATE ROW ACCESS POLICY eu_only\nON shop_demo.orders\nGRANT TO (\"group:eu-team@example.com\")\nFILTER USING (region = \"EU\");\n\n-- cleanup\nDROP ROW ACCESS POLICY eu_only ON shop_demo.orders;",
        },
      },
      {
        title: "Trace a number back from a Looker report",
        explanation:
          "A revenue tile looks too low. Open the explore and note the view and table. Open that table in Knowledge Catalog and view its lineage graph. Find the upstream job that loads it. Run a freshness check on the raw table. In this scenario the check shows the newest row is three days old, so the load job failed. Expected evidence: lineage graph lists the upstream table and job. The fix is in the load job, not in the report.",
        code: {
          lang: "sql",
          code: "SELECT MAX(received_at) AS newest,\n       TIMESTAMP_DIFF(CURRENT_TIMESTAMP(), MAX(received_at), HOUR) AS hours_old\nFROM shop_demo.orders_raw;",
        },
      },
    ],
    cheatSheet: [
      "Grant roles on the dataset, not the whole project",
      "Policy tags secure columns; row access policies filter rows",
      "Run quality checks after every load and stop downstream on failure",
      "Knowledge Catalog (formerly Dataplex) shows lineage",
      "Dataset location cannot be changed in place",
      "LookML: view = table, dimension = group by, measure = aggregate",
      "Define each metric once in the model",
    ],
    quiz: [
      {
        q: "How do you limit who can read a single column in BigQuery?",
        options: ["Rename the column", "Move it to Cloud Storage", "Attach a policy tag and restrict the tag", "Use a longer password"],
        answer: 2,
        why: "Policy tags provide column-level security.",
      },
      {
        q: "A Looker measure is best described as which of these?",
        options: ["An aggregate such as sum or count", "A field to group by", "A dataset location", "A service account"],
        answer: 0,
        why: "Dimensions group and filter; measures aggregate.",
      },
      {
        q: "You created a dataset in the wrong region. What now?",
        options: ["Edit its location", "Wait for Google to move it", "Ignore it", "Create a new dataset in the right region and copy data"],
        answer: 3,
        why: "Location is fixed at creation, so you must copy the data.",
      },
      {
        q: "What does lineage mainly tell you?",
        options: ["Query cost", "Where data came from and what uses it", "Who is online", "Table size"],
        answer: 1,
        why: "Lineage maps sources, jobs and downstream tables.",
      },
      {
        q: "Which is a useful freshness check?",
        options: ["Row count of zero is fine", "Column names are short", "The newest timestamp is within the expected window", "The table has an owner"],
        answer: 2,
        why: "Freshness confirms data arrived recently.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the four governance questions and one Google Cloud feature for each.",
        hint: "Access, quality, lineage, location.",
        solution: "Who can see it: dataset IAM and policy tags.\nIs it correct: quality checks.\nWhere from: lineage in Knowledge Catalog.\nWhere stored: dataset location.",
      },
      {
        level: "medium",
        task: "Write a SQL check that fails if order_id is duplicated in orders_final.",
        hint: "Group by id and look for counts above one.",
        solution: "SELECT order_id, COUNT(*) AS n\nFROM shop_demo.orders_final\nGROUP BY order_id\nHAVING n > 1;\n-- zero rows means the check passes",
      },
      {
        level: "hard",
        task: "Design the access model for orders data: analysts see all but email; support sees emails for their region only.",
        hint: "Combine dataset IAM, a policy tag and a row access policy.",
        solution: "1. Group analysts@example.com gets BigQuery Data Viewer on the dataset.\n2. Tag the email column with policy tag pii_email.\n3. Grant Fine-Grained Reader on pii_email to support@example.com only.\n4. Add a row access policy for support: region matches their region.\n5. Document and review quarterly.",
      },
    ],
    faq: [
      { q: "Is Knowledge Catalog the same as Dataplex?", a: "It is the current name for Dataplex in the Google Cloud docs. Older articles may still use Dataplex." },
      { q: "Do I need Looker to use BigQuery?", a: "No. Looker is one way to build reports. You can also use Looker Studio, SQL or notebooks." },
      { q: "Why keep datasets in the same region?", a: "Queries that join tables generally need the data in the same location, and moving data across regions can add cost and delay." },
    ],
  },
};

export default extra;
