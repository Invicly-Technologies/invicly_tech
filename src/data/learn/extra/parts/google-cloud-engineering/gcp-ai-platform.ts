import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "gcp-ai-platform/gcp-managed-ml": {
    plain: [
      "Machine learning means teaching a program from examples instead of writing every rule by hand. You show it past data, such as customers who left, and it learns a pattern it can apply to new customers. Google Cloud offers managed services so you do not have to set up machines and tools yourself.",
      "The main home is Gemini Enterprise Agent Platform, which used to be called Vertex AI. It covers training a model, storing versions in a Model Registry, serving predictions from an endpoint, tracking experiments and running pipelines. Many docs and tools still use the older Vertex AI word, so expect to see both.",
      "There are two ways to train. AutoML tries models for you from labelled data, which is fast but gives you less control. Custom training runs your own code, for example with scikit-learn or PyTorch, on machines you pick. Custom needs more skill but handles any idea.",
      "Often you do not need all that. BigQuery ML lets you create and use a model with SQL, right where your data already sits. If a simple model such as logistic regression answers your question, BigQuery ML is cheaper and quicker to set up.",
    ],
    deepDive: [
      {
        heading: "AutoML or custom training",
        body: "AutoML suits teams with labelled data and little ML code. You choose the data and the goal, and the service searches for a good model. You get less insight into how the model works.\n\nCustom training suits cases that need special code, a framework you already use, or large and unusual data. You package your training code in a container, or use a prebuilt one, and submit a job with the machine type you want. Costs follow the machines and time used, and GPUs are priced higher.\n\nStart with the simplest option that can meet your accuracy target. Move to a heavier one only when you can show a need.",
        bullets: ["AutoML: less code, less control", "Custom: any framework, more skill", "Machines and accelerators are billed by time", "Start simple and measure"],
      },
      {
        heading: "Model Registry, endpoints and batch predictions",
        body: "A Model Registry stores each trained model with a version number and metadata such as the metrics and the training data. Versions let you compare, promote and roll back, like releases of an app.\n\nTo serve a model in real time, deploy a version to an endpoint. The endpoint can run on one or more machines and scales between a minimum and maximum. It costs money while deployed, so undeploy test endpoints. If you score millions of rows once a day, a batch prediction job is cheaper, because nothing sits waiting between runs.",
        bullets: ["Version every model you train", "Endpoint: real time, billed while deployed", "Batch: score a whole table or file", "Undeploy test endpoints"],
        visual: {
          type: "compare",
          title: "Online endpoint or batch prediction",
          columns: [
            { title: "Endpoint", points: ["Answers one request at a time", "Low latency", "Billed while deployed", "For apps and APIs"] },
            { title: "Batch prediction", points: ["Scores a whole dataset", "Runs as a job, then stops", "No idle machines", "For nightly scoring"] },
          ],
        },
      },
      {
        heading: "Experiments and pipelines",
        body: "Experiments record what you tried: parameters, data version and result metrics. Without records, a good run is hard to repeat. A pipeline chains steps such as load data, train, evaluate and register, so each run goes the same way. Pipelines are useful once you retrain on a schedule or when new data arrives.\n\nA sensible gate is an evaluation step that stops the pipeline if the new model is worse than the current one. That prevents a bad model from reaching production by default.",
        bullets: ["Record parameters and metrics for every run", "Pipelines make training repeatable", "Add an evaluation gate before registering"],
      },
      {
        heading: "When BigQuery ML is enough",
        body: "BigQuery ML supports many model types, including linear and logistic regression, tree-based models, clustering and time series, and it can call remote models too. Check the current list on the documentation page. Training uses CREATE MODEL, checking uses ML.EVALUATE, and scoring uses ML.PREDICT.\n\nChoose it when the data is already in BigQuery, analysts know SQL, and a supported model reaches your accuracy target. Choose the full platform when you need custom code, deep learning, special hardware or low-latency online serving.",
        visual: {
          type: "tree",
          title: "Picking a managed ML option",
          root: "ML task",
          children: [
            { label: "Data in BigQuery, SQL team", children: ["BigQuery ML"] },
            { label: "Labelled data, little ML code", children: ["AutoML"] },
            { label: "Custom code or deep learning", children: ["Custom training job", "Model Registry", "Endpoint or batch"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Retraining loop",
        steps: [
          { label: "Collect new data" },
          { label: "Retrain in a pipeline" },
          { label: "Evaluate against current model" },
          { label: "Register and deploy" },
          { label: "Monitor predictions" },
        ],
      },
    ],
    examples: [
      {
        title: "Train a churn model with SQL only",
        explanation: "You have a synthetic table demo.customers with a churned column. Create a logistic regression model, then read its metrics. You should see precision, recall and accuracy rows. This runs in BigQuery and is billed as a query, so use a small table. A BigQuery sandbox or free tier may apply; check current limits.",
        code: {
          lang: "sql",
          code: "CREATE OR REPLACE MODEL `demo.churn_model`\nOPTIONS (model_type = 'LOGISTIC_REG', input_label_cols = ['churned']) AS\nSELECT plan, tenure_months, tickets_last_90d, churned\nFROM `demo.customers`;\n\nSELECT * FROM ML.EVALUATE(MODEL `demo.churn_model`);\n\n-- Cleanup\nDROP MODEL `demo.churn_model`;",
        },
      },
      {
        title: "Decide between endpoint and batch",
        explanation: "A shop wants a fraud score during checkout and also a nightly risk score for all customers. Checkout needs an answer in under a second, so use an endpoint. The nightly job scores a large table once, so use batch prediction. Two needs, two serving styles, one model in the registry.",
        code: {
          lang: "text",
          code: "checkout fraud score -> endpoint (min 1 replica, scale up)\nnightly customer risk -> batch prediction job\nboth use model version 3 from Model Registry\ncleanup: undeploy endpoint after the test",
        },
      },
    ],
    cheatSheet: [
      "Agent Platform was Vertex AI; older docs use the old name",
      "AutoML: labelled data, less code. Custom: your own code",
      "Model Registry versions models for compare and rollback",
      "Endpoint = real time and billed while deployed; batch = job",
      "Undeploy test endpoints to stop charges",
      "BigQuery ML: CREATE MODEL, ML.EVALUATE, ML.PREDICT",
      "Add an evaluation gate to pipelines",
    ],
    quiz: [
      { q: "Which service trains a model using SQL inside the data warehouse?", options: ["BigQuery ML", "Cloud Trace", "Cloud Armor", "Model Registry"], answer: 0, why: "BigQuery ML uses CREATE MODEL in SQL." },
      { q: "You score 20 million rows once a night. What is usually the best serving choice?", options: ["Always-on endpoint", "Batch prediction", "Cloud Run job only for logging", "Manual scripts on a laptop"], answer: 1, why: "Batch runs as a job and leaves no idle machines." },
      { q: "What does Model Registry help with?", options: ["Opening ports", "Writing SQL", "Versioning and rolling back models", "Encrypting logs"], answer: 2, why: "It stores versions with metadata so you can compare and promote them." },
      { q: "When pick custom training over AutoML?", options: ["You have no data", "You want zero cost", "You want no versions", "You need your own code or framework"], answer: 3, why: "Custom training supports any code you package." },
      { q: "Why undeploy a test endpoint?", options: ["Deployed machines are billed while they run", "It deletes the model", "It speeds up SQL", "It resets IAM"], answer: 0, why: "Charges continue while a model is deployed." },
    ],
    practice: [
      { level: "easy", task: "For each task, say BigQuery ML or the full platform: predict sales from a BigQuery table with linear regression; train a custom PyTorch image model.", hint: "Think data location and code needs.", solution: "Sales regression on a BigQuery table -> BigQuery ML\nCustom PyTorch image model -> full platform custom training" },
      { level: "medium", task: "Write the SQL to train a model and score new rows from a table demo.new_customers.", hint: "ML.PREDICT takes a model and a table.", solution: "SELECT * FROM ML.PREDICT(\n  MODEL `demo.churn_model`,\n  (SELECT plan, tenure_months, tickets_last_90d\n   FROM `demo.new_customers`));" },
      { level: "hard", task: "Design a weekly retraining pipeline with a safety gate. List the steps and the rule that stops a worse model.", hint: "Compare evaluation metrics against the current model.", solution: "1. Load last 90 days of data\n2. Train candidate model\n3. Evaluate on held-out data\n4. Compare metric to current production model\n5. If candidate is not better by a set margin, stop and alert\n6. Else register new version\n7. Deploy to endpoint with a small traffic share first\n8. Watch metrics, then promote or roll back" },
    ],
    faq: [
      { q: "Is Vertex AI gone?", a: "The product is now called Gemini Enterprise Agent Platform, formerly Vertex AI. Many commands, client libraries and older pages still use the Vertex AI name." },
      { q: "Do I need a GPU?", a: "Not for simple models. GPUs help deep learning and are billed by time, so start on small machines." },
      { q: "Can I try this for free?", a: "BigQuery has a free tier and a sandbox with limits. Training and serving on the platform are paid, so check pricing first or practise locally with scikit-learn." },
    ],
  },

  "gcp-ai-platform/gcp-gemini-and-agent-platform": {
    plain: [
      "Gemini is Google's family of AI models. On Google Cloud you reach them through Gemini Enterprise Agent Platform, which used to be called Vertex AI. You call a model from your code the same way you call other Google Cloud services, with IAM deciding who is allowed.",
      "In the cloud, your app should not carry a password for the model. Instead, it runs as a service account, and the Google libraries find that identity automatically. This is called Application Default Credentials, or ADC. You give the service account one role that lets it call models, and nothing more.",
      "Models only know what they were trained on, so they may guess about your private data. Grounding fixes that. First you search your own documents, then you give the best passages to the model with the question. Google Cloud offers RAG Engine and Vector Search for that search step.",
      "An agent is a program that uses a model to decide steps and call tools. Agent Runtime is the managed place to host one, so you do not run the servers. You can also host an agent in Cloud Run if you want full control. The Agent Development Kit, or ADK, is for writing the agent.",
    ],
    deepDive: [
      {
        heading: "Calling Gemini with ADC",
        body: "With the Google Gen AI SDK you create a client that points at your Google Cloud project and region. Locally, run gcloud auth application-default login so ADC uses your user. On Cloud Run, ADC uses the service account of the service, so no key file is needed.\n\nGrant the service account a role that allows model calls on the project. The long-standing role for this is Vertex AI User; check the current docs for the name under the new branding. Never create a key file for it. The model id changes over time, so keep it in configuration and read the current ids from the models page.",
        bullets: ["Locally: gcloud auth application-default login", "On Cloud Run: the attached service account", "Give one narrow role", "No key files, no keys in images", "Keep the model id in config"],
      },
      {
        heading: "Grounding with RAG Engine or Vector Search",
        body: "Retrieval-augmented generation, or RAG, has two parts. Retrieval: turn your documents into embeddings, which are lists of numbers that capture meaning, and store them. At question time, embed the question and find the nearest ones. Generation: send the question and the found passages to the model, and ask it to answer only from them.\n\nRAG Engine manages much of this pipeline for you. Vector Search is the index you use when you want more control over chunking and ranking. Either way, show the sources to users so they can check, and tell the model to say it does not know when the passages do not answer.",
        visual: {
          type: "flow",
          title: "Building the retrieval side",
          steps: [
            { label: "Collect documents", detail: "Policies, manuals, FAQs." },
            { label: "Split into chunks", detail: "Short passages." },
            { label: "Embed", detail: "Turn each chunk into numbers." },
            { label: "Index", detail: "Store in RAG Engine or Vector Search." },
            { label: "Search at question time", detail: "Return the nearest chunks." },
          ],
        },
      },
      {
        heading: "Choosing where an agent runs",
        body: "Agent Runtime fits when you want a managed home for an agent, with deployment and scaling handled for you. Cloud Run fits when the agent shares a container with a normal API, or when you need your own networking and libraries. GKE fits only when you already run Kubernetes for other reasons.\n\nWhatever you choose, treat the agent like any service. Give it its own service account, log what tools it calls, set a budget alert and keep a way to turn it off. Check the current Agent Runtime docs for supported frameworks, regions and pricing before you commit.",
        bullets: ["Agent Runtime: managed hosting", "Cloud Run: your container, your control", "GKE: only if Kubernetes already fits", "Own service account per agent", "Log tool calls and set a budget alert"],
      },
      {
        heading: "Data boundaries",
        body: "Before sending real data to a model, answer four questions. Where is the request processed, which region did you choose, and does the model have a regional or a global endpoint? How long are prompts and answers kept? Is your data used to train Google models? Which of your own rules, such as a privacy policy or a contract, apply to this data?\n\nRead the data governance and region pages for the model you use, because they differ by model and change over time. Until you have checked, use synthetic or public data. Also remove personal details you do not need from prompts.",
        visual: {
          type: "compare",
          title: "Questions to settle before real data",
          columns: [
            { title: "Where", points: ["Which region processes the request?", "Regional or global endpoint?", "Does your law require a region?"] },
            { title: "How long", points: ["Are prompts stored?", "For how long?", "Can you opt out?"] },
            { title: "For what", points: ["Used for training?", "Who can see logs?", "Which contract terms apply?"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "A grounded agent on Google Cloud",
        layers: [
          { label: "Agent code (ADK)", detail: "Decides steps and calls tools." },
          { label: "Agent Runtime or Cloud Run", detail: "Hosts the agent." },
          { label: "Gemini model", detail: "Reasons and writes answers." },
          { label: "RAG Engine or Vector Search", detail: "Finds your passages." },
          { label: "Service account and IAM", detail: "Limits what it may call." },
        ],
      },
    ],
    examples: [
      {
        title: "Call a model from Cloud Run with no key",
        explanation: "You deploy a small service whose service account has permission to call models. The environment variables tell the SDK to use Google Cloud, your project and a region. Expect a text reply. If you see a permission error, check the role on the service account. Cleanup: delete the service and any test resources. Model calls are billed per use.",
        code: {
          lang: "python",
          code: "import os\nfrom google import genai\n\n# Set in the service config, not in code:\n# GOOGLE_GENAI_USE_VERTEXAI=true\n# GOOGLE_CLOUD_PROJECT=<project-id>\n# GOOGLE_CLOUD_LOCATION=<region>\nclient = genai.Client()\nmodel_id = os.environ[\"MODEL_ID\"]  # from the models page\nreply = client.models.generate_content(\n    model=model_id,\n    contents=\"Say hello in five words.\")\nprint(reply.text)",
        },
      },
      {
        title: "A grounded prompt",
        explanation: "A shop answers questions about returns. The app searches the policy documents, gets two passages, and sends them with the question. The instruction tells the model to answer only from the passages. This keeps the answer tied to the real policy and gives you sources to show.",
        code: {
          lang: "text",
          code: "Question: Can I return a sale item?\nPassage 1: Sale items may be returned within 14 days.\nPassage 2: Refunds go to the original payment method.\nInstruction: Answer only from the passages.\n  If they do not answer, say you do not know.\n  List the passage numbers you used.",
        },
      },
    ],
    cheatSheet: [
      "Agent Platform was Vertex AI; Agent Runtime was Vertex AI Agent Engine",
      "ADC: code uses the attached service account; no key files",
      "Local login: gcloud auth application-default login",
      "Grounding = search your data first, then ask the model",
      "RAG Engine is managed; Vector Search gives more control",
      "Keep the model id in config; models get retired",
      "Check region, retention and training use before real data",
      "ADK writes the agent; see the Invicly ADK path",
    ],
    quiz: [
      { q: "How should a Cloud Run service authenticate to Gemini?", options: ["A key file in the image", "ADC with its service account", "A shared password", "A public URL"], answer: 1, why: "ADC uses the attached identity, so no secret is stored." },
      { q: "What is the first step of grounding?", options: ["Fine-tune the model", "Delete the logs", "Search your own data for relevant passages", "Raise quotas"], answer: 2, why: "You retrieve passages, then give them to the model with the question." },
      { q: "Which service hosts agents as a managed runtime?", options: ["Cloud Trace", "Cloud NAT", "BigQuery ML", "Agent Runtime"], answer: 3, why: "Agent Runtime is the managed hosting for agents." },
      { q: "Why keep the model id in configuration?", options: ["Models are retired and replaced over time", "It makes calls free", "It hides the project", "It speeds up ADC"], answer: 0, why: "You can switch to a current model without changing code." },
      { q: "Which should you settle before sending customer data to a model?", options: ["The colour of the console", "Region, retention and training use", "Logo size", "Tab order"], answer: 1, why: "Data boundaries decide whether you may use the data." },
    ],
    practice: [
      { level: "easy", task: "List the three environment variables that point the Google Gen AI SDK at Google Cloud, with placeholders.", hint: "One flag, project, location.", solution: "GOOGLE_GENAI_USE_VERTEXAI=true\nGOOGLE_CLOUD_PROJECT=<project-id>\nGOOGLE_CLOUD_LOCATION=<region>" },
      { level: "medium", task: "Write a short grounded prompt template that makes the model answer only from passages and cite them.", hint: "Include the question, numbered passages and a refusal rule.", solution: "Answer the question using only the passages below.\nIf they do not contain the answer, reply: I do not know.\nCite passage numbers.\n\nPassages:\n1. {passage_1}\n2. {passage_2}\n\nQuestion: {question}" },
      { level: "hard", task: "Choose a runtime and write a data-boundary checklist for an internal HR assistant that uses employee data.", hint: "Think region, retention, access, logging and a kill switch.", solution: "Runtime: Agent Runtime or Cloud Run, own service account\nChecklist:\n- Region matches policy; endpoint type confirmed\n- Retention and training use read from official docs\n- Retrieval limited to documents the user may see\n- Remove personal details not needed in prompts\n- Log tool calls, not full personal data\n- Budget alert and a way to disable the agent\nStart with synthetic data." },
    ],
    faq: [
      { q: "Do I need an API key for Gemini on Google Cloud?", a: "No. On Google Cloud you normally use ADC and IAM. A separate API key is for the Gemini Developer API, which is a different product." },
      { q: "What is the difference between RAG Engine and Vector Search?", a: "RAG Engine manages much of the retrieval pipeline for you. Vector Search is the index you tune yourself when you want more control." },
      { q: "Is Agent Runtime the same as Vertex AI Agent Engine?", a: "Yes, it is the current name for the managed agent hosting that was called Vertex AI Agent Engine." },
      { q: "Where do I learn to build the agent?", a: "Use the Agent Development Kit. The Invicly Google ADK with Python path continues from this topic." },
    ],
  },
};

export default extra;
