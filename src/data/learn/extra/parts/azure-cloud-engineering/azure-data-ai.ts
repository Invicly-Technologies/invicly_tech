import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-data-ai/azure-analytics-map": {
    plain: [
      "Your app's database is built to take orders quickly, one row at a time. It is not built to answer questions like which product sold best in each region last quarter. Analytics is the separate system that answers those questions. It copies data out of the app, reshapes it, and serves it to reports, so the app itself stays fast.",
      "The work happens in four steps. First you ingest: copy data from the app database, files and other services. Then you store it in a data lake, which is cheap storage for large amounts of files. Next you transform: clean the data, join tables and work out totals. Last you present it in charts and reports that people read.",
      "On Azure each step has a usual tool. Azure Data Factory copies data and runs steps on a schedule. Azure Data Lake Storage holds the files; it is a normal storage account with folders switched on. Azure Databricks runs Apache Spark, an engine that processes big tables across many machines. Power BI builds the reports.",
      "Microsoft Fabric is a newer option that puts all of this into one product. You buy a Fabric capacity, which is a pool of compute, and every tool inside Fabric shares it. All Fabric data lives in OneLake, one data lake for the whole organisation. You do not manage storage accounts or clusters yourself.",
      "None of this is free. Data Factory, Databricks and Fabric all charge for compute while they run. To learn without a bill, run the same four steps on your laptop with CSV files, Python and a free tool such as DuckDB, or use a Fabric trial if your organisation allows it. The ideas are the same.",
    ],
    deepDive: [
      {
        heading: "Ingest with Data Factory",
        body: "Data Factory is a managed service for moving data. You build a pipeline, which is an ordered list of activities. The Copy activity reads from a source and writes to a sink, the destination. Linked services hold connection details, and datasets describe the shape of the data at each end. Triggers start the pipeline on a schedule, when a file arrives, or by hand.\n\nThe work runs on an integration runtime. The Azure integration runtime is fully managed and reaches public endpoints. A self-hosted integration runtime is a small agent you install inside your own network so the pipeline can reach an on-premises database. Keep Data Factory for copying and orchestration. When a pipeline grows dozens of data flow steps, move the logic into a notebook that is easier to test and version.",
        bullets: ["Pipeline: the workflow", "Activity: one step, such as Copy or run a notebook", "Linked service: how to connect", "Integration runtime: where the work actually runs", "Billing is per activity run and per unit of data movement time"],
      },
      {
        heading: "Store in Azure Data Lake Storage",
        body: "Azure Data Lake Storage is a storage account with the hierarchical namespace turned on. That setting gives you real directories, so renaming or deleting a folder is one operation instead of thousands, and it supports access control lists on folders. Tools reach it through the abfss:// address on the dfs endpoint.\n\nMost teams split the lake into zones. Bronze holds raw files exactly as they arrived. Silver holds cleaned and typed tables. Gold holds tables shaped for one business question, such as daily sales by region. Store tables as Parquet or Delta, which are columnar formats: a query that needs two columns reads only those two. Use the same redundancy, lifecycle and access rules you learned for Blob Storage; the lake is still a storage account.",
        visual: {
          type: "layers",
          title: "Medallion zones in one data lake",
          layers: [
            { label: "Gold", detail: "Business tables: daily_sales_by_region" },
            { label: "Silver", detail: "Cleaned, typed, de-duplicated orders and customers" },
            { label: "Bronze", detail: "Raw CSV and JSON exactly as ingested, by load date" },
            { label: "Storage account", detail: "Hierarchical namespace on, private endpoint, lifecycle rules" },
          ],
        },
      },
      {
        heading: "Transform with Azure Databricks",
        body: "Azure Databricks is a managed Apache Spark platform. You write notebooks in Python or SQL, and Spark splits the work across a cluster of machines. Delta Lake, the table format Databricks created, adds a transaction log on top of Parquet files. That log gives you safe updates, merges and the ability to read a table as it was yesterday.\n\nUnity Catalog is the governance layer. It names tables as catalog.schema.table, controls who can read them, and records lineage, which shows where each table came from. A typical nightly job reads bronze files, fixes types and duplicates, merges into silver, then aggregates into gold. Clusters cost money while they run, so use job clusters or serverless compute that stop when the job ends, and set auto-termination on interactive clusters.",
      },
      {
        heading: "Where Microsoft Fabric fits",
        body: "Fabric is a software-as-a-service analytics product. It includes Data Factory pipelines, Spark notebooks, a data warehouse, Real-Time Intelligence and Power BI, all sharing OneLake for storage and one capacity for compute. OneLake is built on Azure Data Lake Storage, and shortcuts let it point at data that stays in an existing storage account without copying it.\n\nChoose Fabric when a team wants one product, mostly SQL and Power BI skills, and little infrastructure. Choose separate Azure services when you need fine control of networking, an existing Databricks estate, or per-service tuning. Mixing is common: Databricks for heavy engineering, with Fabric or Power BI reading the gold tables. Check current Fabric capacity sizes, trial terms and regional availability on Microsoft Learn before you plan costs.",
        bullets: ["Fabric is billed through a capacity, not per service", "OneLake shortcuts avoid copying data", "Power BI is one of the Fabric workloads", "Separate services give more network and tier control"],
      },
      {
        heading: "Present with Power BI",
        body: "Power BI turns gold tables into reports. A semantic model sits between the tables and the visuals. It defines relationships, measures such as total revenue, and row-level security, which filters rows by who is looking. Import mode copies data into the model on a refresh schedule and is very fast to query. DirectQuery sends each visual's query to the source, which keeps data fresh but loads the source on every click.\n\nPoint reports at the gold zone or a warehouse, never at the live app database. Sharing and publishing reports needs Power BI licences or a Fabric capacity; check what your organisation already owns. For learning, Power BI Desktop is a free Windows app that can build a report from local CSV or Parquet files.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Which service owns which job",
        root: "Azure analytics estate",
        children: [
          { label: "Ingest", children: ["Azure Data Factory", "Fabric Data Factory", "Event Hubs for streams"] },
          { label: "Store", children: ["Azure Data Lake Storage", "OneLake in Fabric"] },
          { label: "Transform", children: ["Azure Databricks", "Fabric Spark notebooks", "SQL in a warehouse"] },
          { label: "Govern", children: ["Unity Catalog", "OneLake Catalog", "Microsoft Purview"] },
          { label: "Present", children: ["Power BI semantic models", "Power BI reports"] },
        ],
      },
    ],
    examples: [
      {
        title: "Nightly orders copy with Data Factory",
        explanation: "Contoso's API writes orders to PostgreSQL. A Data Factory pipeline runs at 02:00, copies yesterday's orders to the bronze folder as Parquet, then calls a Databricks notebook. Prerequisites: a Data Factory with a system-assigned identity, Storage Blob Data Contributor for that identity on the lake, and a read-only database user. Evidence: the pipeline run shows Succeeded, and bronze/orders/load_date=2026-11-30/ holds one Parquet file. Rollback: delete that date folder and rerun the pipeline. This is the core of the pipeline JSON.",
        code: {
          lang: "json",
          code: "{\n  \"name\": \"pl_orders_nightly\",\n  \"properties\": {\n    \"activities\": [{\n      \"name\": \"CopyOrders\",\n      \"type\": \"Copy\",\n      \"inputs\": [{ \"referenceName\": \"ds_pg_orders\", \"type\": \"DatasetReference\" }],\n      \"outputs\": [{ \"referenceName\": \"ds_lake_bronze_orders\", \"type\": \"DatasetReference\" }],\n      \"typeProperties\": {\n        \"source\": { \"type\": \"AzurePostgreSqlSource\" },\n        \"sink\": { \"type\": \"ParquetSink\" }\n      }\n    }]\n  }\n}",
        },
      },
      {
        title: "Bronze to gold in a Databricks notebook",
        explanation: "The notebook reads the raw files, removes duplicate order IDs, and writes two Delta tables governed by Unity Catalog. The gold table answers one question: revenue per region per day. Evidence: SELECT COUNT(*) on silver equals the distinct order count in bronze, and the Power BI report shows yesterday's bar. Local alternative: the same logic runs in pandas or DuckDB against a synthetic CSV on your laptop.",
        code: {
          lang: "python",
          code: "from pyspark.sql import functions as F\n\nraw = spark.read.parquet(\"abfss://lake@stcontosolake.dfs.core.windows.net/bronze/orders/\")\n\nsilver = (raw.dropDuplicates([\"order_id\"])\n          .withColumn(\"order_date\", F.to_date(\"created_at\")))\nsilver.write.format(\"delta\").mode(\"overwrite\").saveAsTable(\"contoso.silver.orders\")\n\ngold = (silver.groupBy(\"order_date\", \"region\")\n        .agg(F.sum(\"total\").alias(\"revenue\")))\ngold.write.format(\"delta\").mode(\"overwrite\").saveAsTable(\"contoso.gold.daily_revenue\")",
        },
      },
    ],
    cheatSheet: [
      "Ingest, store, transform, present: name the tool for each before you buy anything.",
      "Data Lake Storage = storage account + hierarchical namespace; address it as abfss://container@account.dfs.core.windows.net",
      "Bronze keeps raw data; silver is clean; gold answers one business question.",
      "Data Factory: pipeline, activity, linked service, dataset, trigger, integration runtime.",
      "Self-hosted integration runtime reaches databases inside your own network.",
      "Delta = Parquet + transaction log: merges, updates and time travel.",
      "Fabric bills one capacity for all its workloads and stores data in OneLake.",
      "Stop the meter: job clusters, auto-termination, and pause or scale down unused capacity.",
    ],
    quiz: [
      {
        q: "A pipeline must read an SQL Server database that only accepts connections from inside the office network. What do you add?",
        options: ["A Databricks cluster", "A self-hosted integration runtime", "A OneLake shortcut", "A Power BI gateway for reports only"],
        answer: 1,
        why: "The self-hosted integration runtime runs inside the private network and lets Data Factory copy from sources it cannot reach directly.",
      },
      {
        q: "What turns an ordinary storage account into Azure Data Lake Storage?",
        options: ["Choosing the Premium tier", "Adding a private endpoint", "Enabling the hierarchical namespace", "Turning on blob versioning"],
        answer: 2,
        why: "The hierarchical namespace adds real directories and folder-level access control lists, which is what Data Lake Storage is.",
      },
      {
        q: "A bug in the silver job dropped half the rows last week. What lets you rebuild correctly?",
        options: ["The raw files kept in bronze", "The Power BI report cache", "The gold table", "The Data Factory trigger history"],
        answer: 0,
        why: "Bronze keeps the data exactly as ingested, so you can fix the job and reprocess from it.",
      },
      {
        q: "A small team of SQL and Power BI users wants one product with little infrastructure. Which fits best?",
        options: ["Separate Data Factory, Databricks and a self-managed Spark cluster", "Azure Machine Learning", "A VM running a cron job", "Microsoft Fabric"],
        answer: 3,
        why: "Fabric combines ingestion, storage, warehouse and Power BI in one SaaS product with a shared capacity.",
      },
      {
        q: "Why should reports not query the live app database?",
        options: ["Power BI cannot connect to PostgreSQL", "It breaks the database backup", "Report queries add heavy load and can slow the app for customers", "It is not allowed by Azure Policy"],
        answer: 2,
        why: "Analytic queries scan many rows; running them on the transactional database competes with customer traffic.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Draw the four-stage map for a shop that sells online and in two stores. Name one Azure service for each stage and one thing it costs money for.",
        hint: "Ingest, store, transform, present. Costs come from compute time, storage and licences.",
        solution: "Ingest: Data Factory, billed per activity run and data movement.\nStore: Data Lake Storage, billed per GB and transactions.\nTransform: Databricks, billed while compute runs.\nPresent: Power BI, needs licences or a Fabric capacity to share reports.",
      },
      {
        level: "medium",
        task: "Without any Azure spend, build bronze, silver and gold locally. Generate a synthetic orders.csv with duplicates, then produce daily revenue per region with DuckDB.",
        hint: "Treat folders as zones. DuckDB can read CSV and write Parquet with plain SQL.",
        solution: "mkdir -p lake/bronze lake/silver lake/gold\ncp orders.csv lake/bronze/\nduckdb -c \"COPY (SELECT DISTINCT * FROM 'lake/bronze/orders.csv') TO 'lake/silver/orders.parquet' (FORMAT parquet);\"\nduckdb -c \"COPY (SELECT CAST(created_at AS DATE) d, region, SUM(total) revenue FROM 'lake/silver/orders.parquet' GROUP BY ALL) TO 'lake/gold/daily_revenue.parquet' (FORMAT parquet);\"\n# Evidence: silver row count equals distinct order_id count in bronze.\n# Cleanup: rm -r lake",
      },
      {
        level: "hard",
        task: "Write a one-page decision for Fabrikam: 40 analysts, an existing Databricks team, data in three storage accounts, and a request for self-service reports. Choose a design and list the identities and costs.",
        hint: "You can mix: keep Databricks for engineering and decide what serves the analysts. Consider OneLake shortcuts.",
        solution: "Keep Databricks for bronze to gold jobs on job clusters.\nServe gold to analysts through Fabric with OneLake shortcuts to the gold\ncontainer, so data is not copied.\nPower BI semantic models with row-level security per region.\nIdentities: Databricks access connector with Storage Blob Data Contributor;\nFabric workspace identity with read access to gold only.\nCosts: Databricks job compute, one Fabric capacity sized from a trial,\nstorage, and Power BI licences for report authors.\nRisk: two platforms to govern; record ownership in Unity Catalog and OneLake Catalog.",
      },
    ],
    faq: [
      { q: "Is Azure Data Lake Storage a separate product from Blob Storage?", a: "No. It is a storage account with the hierarchical namespace enabled. You pay storage account prices and use the same redundancy and lifecycle features." },
      { q: "Do I need Databricks if I use Fabric?", a: "Not always. Fabric has its own Spark notebooks. Teams with existing Databricks work, or heavy engineering needs, often keep it and let Fabric read the results." },
      { q: "Can I learn this without paying?", a: "Yes. Practise the same stages locally with CSV files, Python and DuckDB, and use Power BI Desktop for reports. Use a Fabric or Azure trial only when your organisation allows it, and set a budget alert first." },
      { q: "Is Data Factory in Fabric the same as Azure Data Factory?", a: "They share concepts such as pipelines and the Copy activity, but they are separate products with different billing and some different features. Check the comparison page on Microsoft Learn before moving pipelines." },
    ],
  },

  "azure-data-ai/azure-ai-architecture": {
    plain: [
      "Most apps that use AI do not train a model. They send text to a model that already exists and get text back. On Azure you do that through Microsoft Foundry. You create a Foundry resource, deploy a model into it, and your app calls that deployment over HTTPS. Foundry used to be called Azure AI Foundry, and before that Azure AI Studio.",
      "A model only knows what it learned in training. It does not know your refund policy. To fix that, you search your own documents first and paste the best passages into the prompt. This is called retrieval-augmented generation, or RAG. Azure AI Search is the service that stores and searches those documents.",
      "Azure Machine Learning is for a different job. You use it when you must train or fine-tune your own model, track experiments, and host that model yourself. It is more work and more compute, so choose it only when a ready model plus search does not solve the problem.",
      "Security matters more here because prompts can contain private data. Give your app a managed identity, an Azure identity with no password, and grant it only the roles it needs. Then switch off API keys. Decide which data is sent to the model, what is stored, and what is logged.",
      "Models are billed mostly by tokens, small chunks of text. Search is billed by tier and size. Both can surprise you. Work out a rough monthly cost before you build, and set a budget alert. To learn for free, replace the model with a fake function that returns a fixed answer and focus on the design.",
    ],
    deepDive: [
      {
        heading: "Azure Machine Learning or Microsoft Foundry",
        body: "Ask one question first: do we need to change a model, or just use one? If you only need to use one, a model deployment in Foundry is enough. Foundry gives you a catalogue of models from Microsoft, OpenAI and other providers, plus agents, evaluations and tracing. The current setup is a Foundry resource containing one or more projects; older hub-based projects now live in the Foundry (classic) portal.\n\nAzure Machine Learning is a workspace for the full training life cycle. It has compute instances for notebooks, compute clusters for training jobs, a registry for models, and managed online endpoints for hosting. You pay for every VM hour those compute targets run. Pick it for custom tabular models such as churn prediction, for fine-tuning with full control, or when data scientists need tracked experiments.",
        bullets: ["Use a model: Foundry deployment", "Change a model: fine-tuning or Azure Machine Learning", "Predict from your own tabular data: Azure Machine Learning", "Both are Azure resources that respect RBAC and private networking"],
      },
      {
        heading: "Ground answers with Azure AI Search",
        body: "AI Search holds an index, a set of documents with fields. An indexer or your own code loads content into it. For RAG you split long documents into chunks of a few hundred words, turn each chunk into a vector, a list of numbers that captures meaning, and store both the text and the vector.\n\nAt question time, run a hybrid query: keyword search finds exact terms such as a product code, vector search finds passages with similar meaning, and the results are merged. An optional semantic ranker reorders the top results. Send the best three to five chunks to the model with an instruction to answer only from them and cite them. Keep a security field on each chunk, such as the allowed group, and filter on it so users never get passages they could not open themselves.",
        visual: {
          type: "flow",
          title: "Preparing documents for grounding",
          steps: [
            { label: "Collect", detail: "Policy PDFs in a Blob container" },
            { label: "Chunk", detail: "Split into passages of a few hundred words" },
            { label: "Embed", detail: "Embedding model turns each chunk into a vector" },
            { label: "Index", detail: "Text, vector, source URL and allowed group per chunk" },
            { label: "Refresh", detail: "Re-run when documents change; remove deleted ones" },
          ],
        },
      },
      {
        heading: "Use identity for model access",
        body: "Foundry and AI Search both accept Microsoft Entra ID tokens. Your API runs with a managed identity, asks Entra for a token, and sends it with each call. Access then depends on Azure role assignments, which you can review, scope and remove.\n\nFor the sample app, the API identity gets Foundry User on the Foundry resource to call model deployments, and Search Index Data Reader on the search service to query. The indexing job gets Search Index Data Contributor instead, because it writes. The search service must have role-based access enabled for data calls. Once roles work, disable key-based access, because a key grants full access with no role checks. Keep humans out of production data paths too: developers can test in a separate project with synthetic documents.",
        bullets: ["API: Foundry User and Search Index Data Reader", "Indexer: Search Index Data Contributor and Storage Blob Data Reader", "Foundry User was previously named Azure AI User", "Disable keys after role-based calls succeed"],
      },
      {
        heading: "Trace the data flow",
        body: "Draw every hop a piece of customer text takes. The question arrives at your API, goes to AI Search as a query, comes back with passages, goes to the model inside a prompt, and returns as an answer. Each hop is a place where data is sent, stored or logged.\n\nFor each hop, note the region, whether traffic stays on a private endpoint, and what is kept. Your own logs may capture full prompts, which turns a log workspace into a store of personal data. Log token counts, latency and document IDs instead of full text where you can. Check the data, privacy and abuse-monitoring terms for the model you deploy on Microsoft Learn, and record the answer in your design. Content filters on the deployment block some harmful input and output, but they do not replace your own access checks.",
      },
      {
        heading: "Estimate costs before you build",
        body: "Model cost is roughly requests times tokens per request times price per token. Input tokens include the system prompt and every retrieved passage, so five long chunks can cost more than the question and answer together. Pay-per-token deployments suit uneven traffic. Provisioned throughput reserves capacity at a fixed price and suits steady, high volume.\n\nAI Search is billed per hour for the tier and the number of replicas and partitions. The Free tier is for small experiments only. Add embedding calls when you index or re-index, storage for the documents, and log ingestion. A worked guess, even within a factor of two, is enough to choose a design. Prices change, so take current numbers from the Azure pricing calculator and label your figures as illustrative.",
        visual: {
          type: "tree",
          title: "Where the monthly bill comes from",
          root: "AI feature cost",
          children: [
            { label: "Model calls", children: ["Input tokens: prompt and passages", "Output tokens: the answer", "Pay-per-token or provisioned"] },
            { label: "AI Search", children: ["Tier hours", "Replicas and partitions", "Semantic ranker usage"] },
            { label: "Indexing", children: ["Embedding calls", "Re-index after changes"] },
            { label: "Operations", children: ["Log ingestion and retention", "Blob storage for sources"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "An approved AI deployment, outside in",
        layers: [
          { label: "Users", detail: "Signed in with Entra ID; group decides which documents they see" },
          { label: "API on Container Apps", detail: "Managed identity, rate limits, logs token counts not prompts" },
          { label: "Private endpoints", detail: "Foundry, AI Search and Storage reachable only from the VNet" },
          { label: "Foundry resource", detail: "One project, approved model deployment, content filters, keys off" },
          { label: "Azure AI Search", detail: "Index with security field; role-based data access" },
          { label: "Governance", detail: "Azure Policy allowed models and regions, budget alert, diagnostic logs" },
        ],
      },
    ],
    examples: [
      {
        title: "Grant the API identity least-privilege AI access",
        explanation: "The sample API already runs with a user-assigned managed identity. Prerequisites: a Foundry resource with one model deployment, an AI Search service with role-based access enabled, and Owner or Role Based Access Control Administrator on the resource group. Steps: look up the principal ID, then assign two roles at resource scope. Evidence: az role assignment list shows both, and the API's call returns 200 instead of 401 or 403 after a few minutes. Rollback: delete the two assignments. The Foundry User role is assigned by its ID because the display name was recently renamed from Azure AI User.",
        code: {
          lang: "bash",
          code: "RG=rg-contoso-ai\nPRINCIPAL=$(az identity show -g $RG -n id-api --query principalId -o tsv)\nFOUNDRY=$(az resource show -g $RG -n fdy-contoso --resource-type Microsoft.CognitiveServices/accounts --query id -o tsv)\nSEARCH=$(az resource show -g $RG -n srch-contoso --resource-type Microsoft.Search/searchServices --query id -o tsv)\n\n# Foundry User (formerly Azure AI User)\naz role assignment create --assignee-object-id $PRINCIPAL --assignee-principal-type ServicePrincipal \\\n  --role 53ca6127-db72-4b80-b1b0-d745d6d5456d --scope $FOUNDRY\naz role assignment create --assignee-object-id $PRINCIPAL --assignee-principal-type ServicePrincipal \\\n  --role \"Search Index Data Reader\" --scope $SEARCH\n\naz role assignment list --assignee $PRINCIPAL --all -o table",
        },
      },
      {
        title: "An illustrative monthly cost estimate",
        explanation: "Contoso's help assistant expects 2,000 questions a day. Each prompt carries a 300-token system prompt, a 50-token question and five passages of 250 tokens, so about 1,600 input tokens, plus a 250-token answer. The script multiplies this out with placeholder prices; replace them with current figures from the pricing calculator. The result shows input tokens dominate, so trimming passages from five to three saves more than shortening answers. Local alternative: this is design work and costs nothing.",
        code: {
          lang: "python",
          code: "requests_per_month = 2_000 * 30\ninput_tokens = 300 + 50 + 5 * 250\noutput_tokens = 250\n\n# Placeholder prices per million tokens: replace with current figures\nprice_in, price_out = 0.40, 1.60\n\nmodel = requests_per_month * (input_tokens * price_in + output_tokens * price_out) / 1_000_000\nsearch_tier_month = 75.0  # placeholder for a small paid tier\n\nprint(f\"input tokens/month: {requests_per_month * input_tokens:,}\")\nprint(f\"model: ${model:,.2f}  search: ${search_tier_month:,.2f}\")",
        },
      },
    ],
    cheatSheet: [
      "Use a ready model: Foundry deployment. Train or fine-tune with full control: Azure Machine Learning.",
      "Answer from your documents: Azure AI Search plus a model, known as RAG.",
      "API identity roles: Foundry User on the Foundry resource, Search Index Data Reader on the search service.",
      "Indexer roles: Search Index Data Contributor plus Storage Blob Data Reader on the source container.",
      "Foundry User role ID: 53ca6127-db72-4b80-b1b0-d745d6d5456d (old name Azure AI User).",
      "Disable API keys once Entra ID calls work; a key bypasses role checks.",
      "Cost = requests x (input tokens x in-price + output tokens x out-price), plus search tier hours.",
      "Log token counts, latency and document IDs, not full prompts.",
    ],
    quiz: [
      {
        q: "A team wants a chatbot that answers from 500 HR policy pages. Which design needs the least new work?",
        options: ["Foundry model deployment plus Azure AI Search", "Train a model in Azure Machine Learning", "Fine-tune a model on the pages every night", "Store pages in Cosmos DB and send all of them in each prompt"],
        answer: 0,
        why: "Retrieval with AI Search plus a deployed model grounds answers in the pages without training.",
      },
      {
        q: "Which role should the indexing job that writes chunks into the index receive?",
        options: ["Search Index Data Reader", "Owner on the subscription", "Search Index Data Contributor", "Foundry Agent Consumer"],
        answer: 2,
        why: "Writing documents into an index is a data-plane write, which Search Index Data Contributor allows.",
      },
      {
        q: "Why disable key-based access after managed identity works?",
        options: ["Keys are slower than tokens", "Keys stop working after 24 hours", "Keys cost extra per call", "A key grants full access with no role checks and can leak"],
        answer: 3,
        why: "Anyone with the key gets full access, so removing keys leaves role assignments as the only way in.",
      },
      {
        q: "In a typical RAG prompt, which part usually costs the most tokens?",
        options: ["The user's question", "The retrieved passages", "The model's name", "The HTTP headers"],
        answer: 1,
        why: "Several passages of a few hundred tokens each usually outweigh the short question and the answer.",
      },
      {
        q: "When is Azure Machine Learning the better choice than a Foundry deployment?",
        options: ["When you need a chat answer quickly", "When you want to avoid managed identities", "When you must train a churn model on your own tabular data", "When you need keyword search"],
        answer: 2,
        why: "Training and tracking custom models on your own data is Azure Machine Learning's job.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For three features, pick Foundry, Azure Machine Learning, AI Search or a combination: summarise support tickets; predict which customers will cancel; answer staff questions from the handbook.",
        hint: "Ask: use a model, train a model, or find our own text?",
        solution: "Summarise tickets: Foundry model deployment.\nPredict cancellations: Azure Machine Learning trained on customer history.\nHandbook answers: Azure AI Search plus a Foundry deployment (RAG).",
      },
      {
        level: "medium",
        task: "Write the role assignments for the API, the indexing job and a developer, each at the narrowest scope. State which roles are not needed.",
        hint: "Separate reading from writing, and data plane from management.",
        solution: "API identity: Foundry User on the Foundry resource; Search Index Data Reader on the search service.\nIndexer identity: Search Index Data Contributor on the search service; Storage Blob Data Reader on the docs container.\nDeveloper: Foundry User on a dev project only; Reader on the production resource group.\nNot needed: Owner, Contributor on the subscription, any Cognitive Services roles except Usages Reader for quota views.",
      },
      {
        level: "hard",
        task: "Build a local, zero-cost RAG prototype: a list of synthetic policy passages, a keyword retriever, and a fake model that returns the top passage with its ID. Then list what changes when you move to Azure.",
        hint: "The point is the shape of the flow, not the quality of the answer.",
        solution: "docs = {\"p1\": \"Refunds are accepted within 30 days.\", \"p2\": \"Shipping takes 3 to 5 days.\"}\ndef retrieve(q): return sorted(docs, key=lambda d: -sum(w in docs[d].lower() for w in q.lower().split()))[:1]\ndef fake_model(q, ids): return f\"{docs[ids[0]]} [source {ids[0]}]\"\nq = \"How many days for refunds?\"\nprint(fake_model(q, retrieve(q)))\n# Azure: retrieve -> AI Search hybrid query with a security filter;\n# fake_model -> Foundry deployment called with the API's managed identity;\n# add token logging, budget alert, private endpoints, keys disabled.",
      },
    ],
    faq: [
      { q: "Is Microsoft Foundry the same as Azure OpenAI?", a: "Azure OpenAI models are available through Foundry, which also offers models from other providers plus agents and evaluation tools. An existing Azure OpenAI resource can be upgraded to a Foundry resource." },
      { q: "Does the model learn from my prompts?", a: "Read the data, privacy and security terms for the specific model and deployment type on Microsoft Learn and record the answer in your design. Do not assume; terms can differ between models and providers." },
      { q: "Do I need vectors, or is keyword search enough?", a: "Keyword search finds exact terms well. Vectors find passages that mean the same thing in different words. Hybrid search runs both and is a sensible default for RAG." },
      { q: "Can I try this without an Azure bill?", a: "You can design and prototype locally with a fake model and a simple retriever. AI Search has a Free tier for small tests, but model calls are paid, so set a budget alert before using real deployments." },
    ],
  },
};

export default extra;
