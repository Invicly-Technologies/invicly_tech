import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "gcp-ai-platform/gcp-managed-ml": {
    summary:
      "Google Cloud offers managed machine learning on Gemini Enterprise Agent Platform (formerly Vertex AI) and inside BigQuery. The platform handles training jobs, a Model Registry, endpoints for serving, experiment tracking and pipelines. BigQuery ML lets you train simple models with SQL where your data already lives, which is often enough.",
    analogy: "BigQuery ML is a good kitchen knife that handles most meals. The full platform is the whole restaurant kitchen for when you need special equipment.",
    visuals: [
      {
        type: "flow",
        title: "A managed ML lifecycle",
        steps: [
          { label: "Prepare data", detail: "In BigQuery or Cloud Storage." },
          { label: "Train", detail: "AutoML or a custom training job." },
          { label: "Register", detail: "Save a versioned model in Model Registry." },
          { label: "Serve", detail: "Deploy to an endpoint or run batch predictions." },
          { label: "Monitor", detail: "Watch quality and retrain." },
        ],
      },
    ],
    keyPoints: [
      "AutoML picks the model for you from labelled data. Custom training runs your own code in a container on machines you choose.",
      "Model Registry stores model versions so you can promote or roll back like application releases.",
      "An endpoint serves online predictions; batch prediction scores a large file or table without an endpoint.",
      "Experiments record parameters and metrics for each run, and pipelines automate the steps so they repeat the same way.",
      "BigQuery ML trains and predicts with SQL. If it covers your model type, you skip data movement and extra infrastructure.",
    ],
    terms: [
      { term: "AutoML", meaning: "Training where the service searches for a good model on your labelled data." },
      { term: "Custom training", meaning: "Training with your own code and framework on managed machines." },
      { term: "Model Registry", meaning: "A catalogue of model versions and their metadata." },
      { term: "Endpoint", meaning: "A managed HTTPS service that returns predictions in real time." },
      { term: "Pipeline", meaning: "A repeatable chain of ML steps, run and tracked as one job." },
      { term: "BigQuery ML", meaning: "SQL commands that create, evaluate and use models inside BigQuery." },
    ],
    example: {
      lang: "sql",
      code: "CREATE OR REPLACE MODEL `demo.churn_model`\nOPTIONS (model_type = 'LOGISTIC_REG', input_label_cols = ['churned']) AS\nSELECT plan, tenure_months, tickets_last_90d, churned\nFROM `demo.customers`;\n\nSELECT * FROM ML.EVALUATE(MODEL `demo.churn_model`);",
      caption: "Synthetic table names. ML.PREDICT then scores new rows.",
    },
    pitfalls: [
      "Leaving an endpoint deployed after a test. Deployed machines are billed while they run.",
      "Reaching for custom training when a BigQuery ML model or a simple rule would do.",
      "Skipping versions. Without Model Registry you cannot say which model produced a bad prediction.",
    ],
    check: [
      { q: "When is BigQuery ML a good choice?", a: "When your data is already in BigQuery and a supported model type meets the need." },
      { q: "What is the difference between an endpoint and batch prediction?", a: "An endpoint answers requests in real time; batch prediction scores a whole dataset in one job." },
      { q: "What does Model Registry give you?", a: "Versioned models you can compare, promote and roll back." },
    ],
  },

  "gcp-ai-platform/gcp-gemini-and-agent-platform": {
    summary:
      "Gemini Enterprise Agent Platform (formerly Vertex AI) gives your cloud apps access to Gemini models through Google Cloud IAM, so a service account can call a model without API keys in code. You can ground answers in your own data with RAG Engine or Vector Search, and host an agent on Agent Runtime. Always check where data is processed and stored.",
    analogy: "Grounding is an open-book exam. The model answers from the pages you hand it, not only from memory.",
    visuals: [
      {
        type: "sequence",
        title: "A grounded answer",
        actors: ["Cloud Run app", "RAG Engine or Vector Search", "Gemini model"],
        messages: [
          { from: 0, to: 1, label: "Search with the user question" },
          { from: 1, to: 0, label: "Return the best matching passages" },
          { from: 0, to: 2, label: "Question plus passages, using ADC" },
          { from: 2, to: 0, label: "Answer based on the passages" },
        ],
      },
      {
        type: "compare",
        title: "Where to run an agent",
        columns: [
          { title: "Agent Runtime", points: ["Managed hosting for agents", "Less to operate", "Fits when you want sessions and scaling handled"] },
          { title: "Cloud Run", points: ["Your own container", "Full control of code and network", "Good for agent plus normal API in one service"] },
          { title: "GKE", points: ["Most control", "You run the cluster", "Only when you need Kubernetes features"] },
        ],
      },
    ],
    keyPoints: [
      "Application Default Credentials (ADC) let code use the attached service account. Give it the minimum role for calling models.",
      "Grounding with RAG Engine or Vector Search lets answers cite your documents and reduces made-up facts.",
      "Agent Runtime (the managed agent hosting that was Vertex AI Agent Engine) hosts agents so you do not run the servers.",
      "Pick a region on purpose and read the data governance page for your models: where prompts are processed, and whether data is used for training.",
      "The Agent Development Kit (ADK) is how you write the agent. The Invicly ADK path continues from here.",
    ],
    terms: [
      { term: "ADC", meaning: "Application Default Credentials: code finds credentials from the environment, such as a service account." },
      { term: "Grounding", meaning: "Giving the model your trusted data so answers are based on it." },
      { term: "RAG Engine", meaning: "A managed service that indexes documents and retrieves passages for a model." },
      { term: "Vector Search", meaning: "A service that finds similar items by comparing embeddings." },
      { term: "Agent Runtime", meaning: "Managed hosting for agents on Gemini Enterprise Agent Platform." },
      { term: "Data residency", meaning: "The rule that data stays in chosen regions." },
    ],
    example: {
      lang: "python",
      code: "from google import genai\n\n# Reads project and region from environment variables; no API key in code.\n# GOOGLE_GENAI_USE_VERTEXAI=true\n# GOOGLE_CLOUD_PROJECT=<project-id>\n# GOOGLE_CLOUD_LOCATION=<region>\nclient = genai.Client()\nreply = client.models.generate_content(\n    model=\"<model-id>\",  # pick a current id from the models page\n    contents=\"Summarise our refund policy in two sentences.\",\n)\nprint(reply.text)",
      caption: "Needs a billing-enabled project and credentials via ADC. Model calls are paid per use.",
    },
    pitfalls: [
      "Putting an API key in code or in an image. Use the service account and ADC.",
      "Assuming a model id stays available. Models are retired, so make the id a setting you can change.",
      "Sending personal data to a model without checking region, retention and your own privacy rules.",
    ],
    check: [
      { q: "How can a Cloud Run service call Gemini without a key in code?", a: "It uses ADC with its attached service account and an IAM role that allows model calls." },
      { q: "What does grounding do?", a: "It supplies trusted data to the model so answers rest on that data." },
      { q: "What is Agent Runtime for?", a: "Hosting agents as a managed service." },
    ],
  },
};

export default explainers;
