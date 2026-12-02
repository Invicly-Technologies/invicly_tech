import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-data-ai/azure-analytics-map": {
    summary:
      "An analytics platform moves data through four stages: ingest it from source systems, store it cheaply in a data lake, transform it into clean tables, and present it in reports. On Azure, Data Factory usually ingests, Azure Data Lake Storage holds the files, Azure Databricks or Spark transforms them, and Power BI presents the result. Microsoft Fabric bundles most of these stages into one software-as-a-service product, so the real decision is often Fabric versus separate Azure services.",
    analogy:
      "It works like a restaurant kitchen: deliveries arrive at the back door, go into the store room, get prepared on the line, and leave as plated dishes for the guests.",
    visuals: [
      {
        type: "flow",
        title: "From source system to report",
        steps: [
          { label: "Sources", detail: "App database, CSV exports, SaaS APIs" },
          { label: "Ingest", detail: "Data Factory pipeline with a Copy activity" },
          { label: "Store", detail: "Azure Data Lake Storage: raw, then curated folders" },
          { label: "Transform", detail: "Azure Databricks or Spark notebooks write Delta tables" },
          { label: "Serve", detail: "Warehouse or semantic model over the gold tables" },
          { label: "Present", detail: "Power BI reports and dashboards" },
        ],
      },
      {
        type: "compare",
        title: "Separate Azure services or Microsoft Fabric",
        columns: [
          { title: "Separate Azure services", points: ["Data Factory, Data Lake, Databricks each deployed", "Billed per service in your subscription", "Full control of networking and tiers", "More wiring and more identities to manage"] },
          { title: "Microsoft Fabric", points: ["One SaaS product with shared OneLake storage", "Billed through a Fabric capacity", "Includes Data Factory, Spark, Warehouse, Power BI", "Less infrastructure, fewer low-level controls"] },
        ],
      },
    ],
    keyPoints: [
      "Separate the four jobs: ingest, store, transform and present. Each has its own tool and cost.",
      "Keep raw data unchanged in the lake so you can rebuild every later stage.",
      "Data Factory moves and schedules; it is not where heavy transformation logic should live.",
      "Fabric uses OneLake, which is built on Azure Data Lake Storage, so the ideas carry over.",
      "Power BI reads curated tables; pointing reports at the live app database slows the app down.",
    ],
    terms: [
      { term: "Data lake", meaning: "Cheap file storage that holds raw and processed data in open formats such as Parquet." },
      { term: "Hierarchical namespace", meaning: "The storage account setting that turns Blob Storage into Azure Data Lake Storage with real folders." },
      { term: "Pipeline", meaning: "A Data Factory workflow made of activities, such as copy this table then run that notebook." },
      { term: "Delta table", meaning: "Parquet files plus a transaction log, giving a lake table updates and time travel." },
      { term: "Medallion layout", meaning: "Bronze (raw), silver (cleaned) and gold (business-ready) zones in the lake." },
      { term: "OneLake", meaning: "The single tenant-wide data lake that every Fabric workload reads and writes." },
    ],
    pitfalls: [
      "Running reports straight against the production app database instead of a copy in the lake.",
      "Choosing Databricks and Fabric and a separate warehouse for a small team that needs one of them.",
      "Leaving Spark clusters or Fabric capacity running all month when jobs run once a night.",
    ],
    check: [
      { q: "Which stage does Azure Data Factory mainly cover?", a: "Ingestion and orchestration: copying data from sources and scheduling the steps that follow." },
      { q: "Why keep the raw bronze data after you have clean tables?", a: "So you can fix a transformation bug and rebuild silver and gold without asking the source system again." },
      { q: "What does Fabric replace if you adopt it?", a: "Mostly the separate wiring of ingestion, lake storage, Spark and Power BI; it puts them in one product on OneLake." },
    ],
  },

  "azure-data-ai/azure-ai-architecture": {
    summary:
      "Azure has three main AI building blocks. Azure Machine Learning trains, tracks and hosts your own models; Microsoft Foundry gives your app access to ready-made models and agents behind one resource; Azure AI Search indexes your documents so a model can answer from your own data. A sound design picks the fewest of these that meet the need and wires them together with managed identities, not API keys.",
    analogy:
      "Azure Machine Learning is a workshop where you build your own engine, Foundry is a dealer where you lease a ready engine, and AI Search is the map you hand the driver.",
    visuals: [
      {
        type: "sequence",
        title: "A grounded answer with managed identity",
        actors: ["User", "API (managed identity)", "Azure AI Search", "Foundry model deployment"],
        messages: [
          { from: 0, to: 1, label: "Asks: what is our refund window?" },
          { from: 1, to: 2, label: "Hybrid query with Entra token" },
          { from: 2, to: 1, label: "Top 3 policy passages" },
          { from: 1, to: 3, label: "Prompt with passages, Entra token" },
          { from: 3, to: 1, label: "Answer citing the passages" },
          { from: 1, to: 0, label: "Answer plus source links" },
        ],
      },
      {
        type: "compare",
        title: "Which service does which job",
        columns: [
          { title: "Azure Machine Learning", points: ["Train and fine-tune your own models", "Track experiments and register models", "Host models on managed online endpoints", "You pay for the compute you run"] },
          { title: "Microsoft Foundry", points: ["Catalogue of ready models and agents", "Deploy a model, call it from your app", "Usually billed per token or reserved throughput", "Foundry resource with projects"] },
          { title: "Azure AI Search", points: ["Indexes documents and vectors", "Keyword, vector and hybrid queries", "Supplies grounding passages", "Billed per service tier and units"] },
        ],
      },
    ],
    keyPoints: [
      "Start with a deployed model in Foundry; reach for Azure Machine Learning only when you must train.",
      "Grounding with AI Search lets the model answer from your documents without retraining it.",
      "Give the app a managed identity with Foundry User and Search Index Data Reader, then turn off keys.",
      "Draw the data flow: what leaves your network, what is stored, and what is logged.",
      "Estimate tokens per request times requests per day before you pick a deployment type.",
    ],
    terms: [
      { term: "Model deployment", meaning: "A named, callable instance of a model inside a Foundry resource." },
      { term: "Grounding", meaning: "Giving the model trusted passages in the prompt so it answers from them." },
      { term: "Retrieval-augmented generation (RAG)", meaning: "Search first, then generate an answer from what the search returned." },
      { term: "Hybrid search", meaning: "One query that combines keyword matching with vector similarity." },
      { term: "Token", meaning: "A chunk of text, roughly three quarters of a word, used to bill and limit model calls." },
      { term: "Foundry User", meaning: "Built-in role (formerly Azure AI User) that lets a principal use a Foundry project and call models." },
    ],
    pitfalls: [
      "Shipping an API key in app settings when a managed identity and a role assignment would do.",
      "Training a custom model in Azure Machine Learning for a problem that prompting plus search solves.",
      "Forgetting that the search index holds copies of your documents, so it needs the same access rules.",
    ],
    check: [
      { q: "You need answers from 2,000 internal PDFs. Which two services do you combine?", a: "Azure AI Search to index and retrieve passages, and a Foundry model deployment to write the answer." },
      { q: "Which role lets the app's identity query an AI Search index without changing it?", a: "Search Index Data Reader, assigned on the search service, with role-based access enabled on that service." },
      { q: "When does Azure Machine Learning become the right choice?", a: "When you must train, fine-tune or host your own model and track experiments, rather than call an existing one." },
    ],
  },
};

export default explainers;
