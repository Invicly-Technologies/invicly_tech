import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-applied-ml/aws-bedrock-app-integration": {
    summary:
      "Amazon Bedrock lets your application call foundation models from several providers through one AWS API, so you do not run any model servers yourself. The application signs each request with an IAM role, picks a model or inference profile, and pays per token. The engineering work is scoping that role tightly, choosing a model that fits the task, deciding what gets logged, and staying inside token quotas and budget.",
    analogy:
      "Bedrock is like a phone switchboard for models: your app dials one number, says which model it wants, and the switchboard connects the call and bills you by the minute.",
    visuals: [
      {
        type: "sequence",
        title: "One summarise request from the file-processing worker",
        actors: ["Worker Lambda", "STS / IAM", "Bedrock runtime", "CloudWatch"],
        messages: [
          { from: 0, to: 1, label: "Uses the temporary credentials of its execution role" },
          { from: 0, to: 2, label: "Converse: model ID, messages, maxTokens" },
          { from: 2, to: 1, label: "Checks bedrock:InvokeModel on that model ARN" },
          { from: 2, to: 0, label: "Reply text, stopReason, usage token counts" },
          { from: 0, to: 3, label: "Logs file ID, model ID and token counts, not the text" },
          { from: 2, to: 3, label: "Publishes InputTokenCount and OutputTokenCount metrics" },
        ],
      },
      {
        type: "compare",
        title: "Calling a real model versus a local stub",
        columns: [
          { title: "Bedrock in a sandbox account", points: ["Real answers and real token costs", "Needs a role allowed to invoke the model", "Some third-party models need a one-time subscription", "Subject to tokens-per-minute quotas"] },
          { title: "Local stub", points: ["Returns a fixed reply in the Converse response shape", "Free and works offline", "Good for unit tests and CI", "Tells you nothing about answer quality or latency"] },
        ],
      },
    ],
    keyPoints: [
      "Calling Converse needs bedrock:InvokeModel; ConverseStream needs bedrock:InvokeModelWithResponseStream.",
      "Scope the Resource to the exact model or inference profile ARNs your app uses, never bedrock:* on *.",
      "The Converse API gives one request and response shape across models, so switching models is mostly a config change.",
      "Model invocation logging is off by default; turning it on records full prompts and replies, so treat the log store as sensitive data.",
      "Each request first reserves input tokens plus maxTokens against your quota, so an oversized maxTokens causes throttling early.",
    ],
    terms: [
      { term: "Foundation model", meaning: "A large pre-trained model, such as a text model, that you use through an API without training it yourself." },
      { term: "Converse API", meaning: "The Bedrock runtime operation that sends a list of messages and returns a reply in the same shape for every supported model." },
      { term: "Inference profile", meaning: "A Bedrock resource that routes requests for a model, sometimes across several Regions, and can be used in place of a model ID." },
      { term: "Token", meaning: "A small chunk of text, often part of a word; models are priced and rate-limited by tokens in and out." },
      { term: "Model invocation logging", meaning: "An account and Region setting that sends request and response bodies to CloudWatch Logs, S3 or both." },
      { term: "TPM quota", meaning: "Tokens per minute: the throughput limit AWS sets per model, checked when a request starts." },
    ],
    example: {
      lang: "python",
      code: "import os, boto3\n\nbr = boto3.client(\"bedrock-runtime\", region_name=os.environ[\"AWS_REGION\"])\nresp = br.converse(\n    modelId=os.environ[\"MODEL_ID\"],  # model or inference profile ID from config\n    system=[{\"text\": \"Summarise the file in two sentences.\"}],\n    messages=[{\"role\": \"user\", \"content\": [{\"text\": \"Invoice 1042 from Contoso, total 310 EUR, due 30 days.\"}]}],\n    inferenceConfig={\"maxTokens\": 200, \"temperature\": 0.2},\n)\nprint(resp[\"output\"][\"message\"][\"content\"][0][\"text\"])\nprint(resp[\"stopReason\"], resp[\"usage\"])  # e.g. end_turn {'inputTokens': ..., 'outputTokens': ...}",
      caption: "A Converse call with the model ID read from configuration. Run it only in a sandbox account with a budget alert.",
    },
    pitfalls: [
      "Granting the managed AmazonBedrockFullAccess policy to an application role when it only needs to invoke one model.",
      "Allowing an inference profile ARN but forgetting the foundation model ARNs in each Region that profile routes to, which gives AccessDeniedException.",
      "Logging full prompts in application logs, which copies customer file contents into a store with weaker access rules.",
    ],
    check: [
      { q: "Which IAM action does a Converse call need?", a: "bedrock:InvokeModel, on the model or inference profile ARN being called." },
      { q: "Why can a large maxTokens value cause throttling even when replies are short?", a: "Bedrock deducts input tokens plus maxTokens from the tokens-per-minute quota when the request starts and only returns the unused part afterwards." },
      { q: "What is the main risk of enabling model invocation logging?", a: "It stores full prompts and replies, which may contain personal or confidential data, so the destination needs tight access, encryption and retention." },
    ],
  },

  "aws-applied-ml/aws-sagemaker-model-lifecycle": {
    summary:
      "Amazon SageMaker AI (renamed from Amazon SageMaker in December 2024) is the AWS service for training, registering, hosting and watching your own machine learning models. You pay for the instances your jobs and endpoints use, and you own the data, the training code and the model quality. Many generative AI tasks are cheaper and faster with a foundation model API such as Bedrock; SageMaker AI earns its place when you need a model trained on your own labelled data or full control of how it is served.",
    visuals: [
      {
        type: "cycle",
        title: "The model lifecycle in SageMaker AI",
        steps: [
          { label: "Train", detail: "A training job reads data from S3 and writes a model artifact back to S3." },
          { label: "Register", detail: "The artifact becomes a version in a model package group with metrics." },
          { label: "Approve", detail: "A person or pipeline sets the version to Approved." },
          { label: "Host", detail: "Deploy to a real-time, serverless or asynchronous endpoint, or run batch transform." },
          { label: "Monitor", detail: "Capture inputs and predictions, compare with a baseline, alarm on drift." },
        ],
      },
    ],
    keyPoints: [
      "Training jobs run on instances you choose and stop when the job ends; endpoints bill every hour they exist, busy or idle.",
      "The Model Registry stores versions in model package groups with an approval status of PendingManualApproval, Approved or Rejected.",
      "Choose real-time endpoints for low latency, serverless for spiky traffic that tolerates cold starts, asynchronous for large or slow requests, batch transform for whole data sets.",
      "SageMaker Model Monitor is no longer open to new customers; AWS points new users to CloudWatch metrics plus open-source drift tools instead.",
      "If a general model with a good prompt solves the task, calling Bedrock is usually less work than owning a training pipeline.",
    ],
    terms: [
      { term: "Training job", meaning: "A managed run that starts instances, executes your training code on S3 data and saves the model artifact." },
      { term: "Model package group", meaning: "A named collection in the Model Registry that holds every version of one model." },
      { term: "Endpoint", meaning: "A hosted HTTPS inference service built from a model and an endpoint configuration." },
      { term: "Data drift", meaning: "When live input data stops looking like the data the model was trained on, so accuracy can quietly drop." },
      { term: "Batch transform", meaning: "An offline job that runs a model over a whole data set in S3 without a standing endpoint." },
    ],
    pitfalls: [
      "Leaving a test endpoint running overnight; it keeps billing for its instances until you delete it.",
      "Deploying a model version straight from a notebook so nobody can tell which data and code produced it.",
      "Planning a new design around Model Monitor schedules even though new accounts can no longer start using that feature.",
    ],
    check: [
      { q: "Which hosting option fits requests that carry large files and take several minutes each?", a: "Asynchronous inference, which queues requests and supports large payloads and long processing times." },
      { q: "What does setting a model version to Approved usually trigger?", a: "A deployment step, often through an EventBridge rule or CI pipeline that watches for the approval status change." },
      { q: "Give one sign that Bedrock is a better fit than training on SageMaker AI.", a: "The task is general language work, such as summarising or classifying text, that a foundation model handles well with a prompt and a few examples." },
    ],
  },
};

export default explainers;
