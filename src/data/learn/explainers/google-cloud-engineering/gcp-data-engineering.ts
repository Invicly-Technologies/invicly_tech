import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-data-engineering/gcp-bigquery-practical": {
    summary:
      "BigQuery is Google Cloud's serverless data warehouse. You load data into tables, run SQL, and pay mostly for how much data each query reads. Partitioning, clustering and a dry run let you keep that cost small and predictable.",
    analogy:
      "A partitioned table is a filing cabinet with one drawer per month: asking for March means you open one drawer, not the whole cabinet.",
    visuals: [
      {
        type: "flow",
        title: "From a CSV file to a cheap query",
        steps: [
          { label: "Upload", detail: "Put the CSV in a Cloud Storage bucket" },
          { label: "Load", detail: "bq load into a dataset table" },
          { label: "Partition and cluster", detail: "Split by date, sort by a key column" },
          { label: "Dry run", detail: "Ask how many bytes the query would read" },
          { label: "Run with a cap", detail: "Set maximum bytes billed" },
        ],
      },
    ],
    keyPoints: [
      "BigQuery stores data by column, so selecting fewer columns reads fewer bytes.",
      "A partitioned table is split by a date or integer column. A filter on that column skips whole partitions.",
      "Clustering sorts data inside each partition by up to four columns, which helps filters and joins on those columns.",
      "A dry run returns the bytes a query would process without running it. Maximum bytes billed makes a query fail instead of overspending.",
      "BigQuery is built for scans and totals over many rows. A database like Cloud SQL is built for fast reads and writes of single rows.",
    ],
    terms: [
      { term: "Dataset", meaning: "A container for tables and views. It has a fixed location and access rules." },
      { term: "Partition", meaning: "One slice of a table, usually one day, month or hour of a date column." },
      { term: "Clustering", meaning: "Keeping rows with similar values in the chosen columns stored together." },
      { term: "Dry run", meaning: "A query check that reports estimated bytes read and does not execute." },
      { term: "Maximum bytes billed", meaning: "A per-query limit. The query fails if it would read more." },
      { term: "OLTP", meaning: "Online transaction processing: many small reads and writes, as in an app database." },
    ],
    example: {
      lang: "bash",
      caption: "Load a CSV, then check cost before querying. Names are placeholders.",
      code: "bq mk --dataset --location=US shop_demo\nbq load --source_format=CSV --autodetect --skip_leading_rows=1 \\\n  --time_partitioning_field=order_date \\\n  --clustering_fields=customer_id \\\n  shop_demo.orders gs://example-bucket/orders.csv\n\nbq query --use_legacy_sql=false --dry_run \\\n  'SELECT customer_id, total FROM shop_demo.orders WHERE order_date = \"2026-01-15\"'\n\nbq query --use_legacy_sql=false --maximum_bytes_billed=100000000 \\\n  'SELECT COUNT(*) FROM shop_demo.orders'",
    },
    pitfalls: [
      "Running SELECT * on a big table. You pay for every column even if you only look at a few.",
      "Thinking LIMIT lowers the cost. BigQuery still reads the columns it scans, so LIMIT alone does not cut bytes billed.",
      "Using BigQuery as the main database for a web app. It is a warehouse and is not meant for many single-row updates.",
    ],
    check: [
      { q: "How can you see what a query will cost before it runs?", a: "Run it with a dry run (bq query --dry_run, or the console estimate). It reports the bytes that would be processed." },
      { q: "Why filter on the partition column?", a: "BigQuery can then skip the partitions that do not match, so it reads fewer bytes and costs less." },
      { q: "When is a warehouse a better fit than an OLTP database?", a: "When you scan and total many rows, such as reports and trends. OLTP fits many small row-by-row reads and writes." },
    ],
  },
  "gcp-data-engineering/gcp-data-pipeline-options": {
    summary:
      "Google Cloud has several ways to move and transform data. Dataflow runs Apache Beam pipelines for batch and streaming, Managed Service for Apache Spark (formerly Dataproc) runs Spark and Hadoop jobs, and Cloud Composer schedules and orders jobs. Pick by workload, not by habit.",
    visuals: [
      {
        type: "compare",
        title: "Which service for which job",
        columns: [
          { title: "Dataflow", points: ["Apache Beam code", "Batch and streaming", "Fully managed workers", "Good with Pub/Sub and BigQuery"] },
          { title: "Managed Spark", points: ["Spark and Hadoop jobs", "Reuse existing Spark code", "You choose cluster shape", "Good for migrations"] },
          { title: "Cloud Composer", points: ["Managed Apache Airflow", "Runs DAGs on a schedule", "Orders and retries tasks", "Calls other services; not a processor"] },
        ],
      },
    ],
    keyPoints: [
      "Dataflow runs Beam pipelines. One pipeline can be bounded (batch) or unbounded (a stream from Pub/Sub).",
      "Managed Spark fits teams that already have Spark code or need libraries from the Spark and Hadoop ecosystem.",
      "Cloud Composer does not process data itself. It runs workflows (DAGs) that start Dataflow, Spark, BigQuery or other jobs in order.",
      "Schema changes will happen. Add nullable fields, validate input, and send bad records to a dead-letter table instead of failing the whole job.",
      "Streams and retries can deliver a record twice. Make sinks idempotent, for example by merging on a unique key.",
    ],
    terms: [
      { term: "Apache Beam", meaning: "An open-source model for writing batch and streaming pipelines that run on Dataflow." },
      { term: "Bounded and unbounded", meaning: "Bounded data has an end (a file). Unbounded data keeps arriving (a stream)." },
      { term: "DAG", meaning: "Directed acyclic graph: tasks with an order and no loops. Airflow workflows are DAGs." },
      { term: "Idempotent sink", meaning: "A destination where writing the same record twice gives the same result as once." },
      { term: "Schema evolution", meaning: "Handling new, renamed or removed fields without breaking the pipeline." },
    ],
    pitfalls: [
      "Using Composer to move large data through its own workers. It should trigger other services, not do the heavy work.",
      "Appending streaming rows with no unique key, then finding duplicates after a retry.",
      "Failing the whole pipeline on one malformed record instead of routing it to a dead-letter table.",
    ],
    check: [
      { q: "Which service would you pick for a team with years of Spark code?", a: "Managed Service for Apache Spark (formerly Dataproc), because the existing code runs with few changes." },
      { q: "What does Cloud Composer add to a pipeline?", a: "Scheduling, ordering, retries and monitoring of tasks, written as Airflow DAGs." },
      { q: "How do you stop retries from creating duplicate rows?", a: "Give each record a unique key and write with a merge or upsert, so a repeat has no extra effect." },
    ],
  },
  "gcp-data-engineering/gcp-analytics-governance": {
    summary:
      "Data governance answers four questions: who may see this data, is it correct, where did it come from, and where is it stored. On Google Cloud you answer them with IAM and policy tags, data quality checks, lineage in Knowledge Catalog, and dataset location. Looker then shows the governed data to people.",
    visuals: [
      {
        type: "flow",
        title: "A dataset's path to a Looker report",
        steps: [
          { label: "Source", detail: "App database or files" },
          { label: "Raw dataset", detail: "BigQuery, in one region" },
          { label: "Clean dataset", detail: "Checked and access controlled" },
          { label: "LookML model", detail: "Defines views, joins and measures" },
          { label: "Explore and report", detail: "People query without writing SQL" },
        ],
      },
    ],
    keyPoints: [
      "Grant access at the dataset level first. Add column-level security with policy tags for sensitive columns, and row-level policies when users should see only some rows.",
      "Check quality early: not-null, unique keys, valid ranges and freshness. Fail or flag a load when a check breaks.",
      "Knowledge Catalog (formerly Dataplex) shows lineage, which tables and jobs a table came from and feeds.",
      "A dataset's location is chosen when you create it and cannot be changed later. Pick the region from legal and latency needs.",
      "In Looker, a LookML model describes tables as views with dimensions and measures. An explore lets people filter and group them.",
    ],
    terms: [
      { term: "Policy tag", meaning: "A label on a column that limits who can read it. Used for column-level security." },
      { term: "Lineage", meaning: "A record of where data came from and which tables or jobs use it." },
      { term: "Knowledge Catalog", meaning: "Google Cloud's data catalog and governance service, formerly Dataplex." },
      { term: "LookML", meaning: "Looker's modelling language for describing data and metrics once." },
      { term: "Explore", meaning: "A Looker page where users pick fields and filters to build a query." },
      { term: "Data residency", meaning: "Keeping data in a chosen country or region." },
    ],
    pitfalls: [
      "Giving a whole project the BigQuery Data Viewer role when only one dataset needs it.",
      "Creating a dataset in the wrong location, then discovering it cannot be moved in place and must be copied.",
      "Defining the same metric differently in several reports instead of once in the model.",
    ],
    check: [
      { q: "How do you hide a salary column from most analysts?", a: "Put a policy tag on the column and grant the fine-grained reader role on that tag only to those who need it." },
      { q: "What does lineage help you do?", a: "Find which source a number came from and which reports break if a table changes." },
      { q: "Can you change a dataset's location after creation?", a: "No. You create a new dataset in the right location and copy the data." },
    ],
  },
};

export default explainers;
