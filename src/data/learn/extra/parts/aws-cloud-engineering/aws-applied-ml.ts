import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-applied-ml/aws-bedrock-app-integration": {
    plain: [
      "A foundation model is a large model that someone else has already trained, such as a model that writes or summarises text. Amazon Bedrock is the AWS service that hosts many of these models from different providers. Your code sends text to Bedrock and gets text back. You never see a server, a GPU or a model file.",
      "Because it is an AWS API, Bedrock uses the same rules as S3 or DynamoDB. Every request is signed with AWS credentials, and IAM decides whether it is allowed. For an app, those credentials come from a role, such as the execution role of a Lambda function. You never put access keys in code.",
      "You pay per token. A token is a small chunk of text, roughly three quarters of an English word on average. Both the text you send and the text the model writes count. A long prompt with a short answer can still be expensive if you send it thousands of times a day.",
      "In our file-processing service, the worker could ask a model to write a two-sentence summary of each uploaded text file and store it in DynamoDB next to the other results. This module shows how to do that with a tight role, a sensible model choice, careful logging, and a stub that lets you build and test without paying for real calls.",
    ],
    deepDive: [
      {
        heading: "Getting access and scoping the role",
        body: "In commercial Regions, most Bedrock serverless models are available without an access request. The first call to a third-party model sold through AWS Marketplace starts a subscription in the background, so whoever makes that first call needs the aws-marketplace Subscribe, Unsubscribe and ViewSubscriptions permissions, and the account needs a valid payment method. Some older Anthropic models also need a one-time use case form per account or organisation. After the model is enabled, the application role only needs the invoke actions.\n\nWrite that application policy around the exact resources. A foundation model ARN has no account ID, for example arn:aws:bedrock:eu-west-1::foundation-model/ followed by the model ID. If you call a cross-Region inference profile, allow the profile ARN and the foundation model ARN in every Region the profile can route to. To block a model completely, deny bedrock:InvokeModel on it in IAM or an SCP; denying the Marketplace subscribe action alone does not stop the first call.",
        bullets: ["Converse needs bedrock:InvokeModel", "ConverseStream needs bedrock:InvokeModelWithResponseStream", "Resource: named model or profile ARNs, not *", "Keep Marketplace permissions on an admin role, not the app role"],
      },
      {
        heading: "Choosing a model for the task",
        body: "Start from the job, not from a leaderboard. Summarising a short invoice needs a small, fast, cheap text model. Extracting fields into JSON needs a model that follows formats reliably. Reading scanned images needs a model that accepts image input. Check the model card for supported Regions, input types, context window, and whether it works with the Converse API and tool use.\n\nThen test two or three candidates on 20 to 50 real-looking samples, using synthetic data rather than customer files. Score the answers against what a good reply looks like, and record latency and token counts. Pick the cheapest model that passes. Keep the model ID in configuration, such as an environment variable or Parameter Store, so changing models later is a config change and a redeploy rather than a code change.",
        visual: {
          type: "flow",
          title: "A small model selection run",
          steps: [
            { label: "Define the task", detail: "Input type, output format, latency budget" },
            { label: "Shortlist", detail: "Two or three models available in your Region" },
            { label: "Test on samples", detail: "Same prompt, 20 to 50 synthetic files" },
            { label: "Score", detail: "Correctness, format, latency, tokens" },
            { label: "Pin in config", detail: "Model ID in an environment variable" },
          ],
        },
      },
      {
        heading: "Deciding what to log",
        body: "There are two separate logs to think about. Your application log, in CloudWatch Logs, should hold the file ID, model ID, request ID, latency, stop reason and token counts. It should not hold the prompt or the reply, because those carry customer content.\n\nBedrock model invocation logging is an account and Region setting, off by default. When on, it records the full request and response for Converse, ConverseStream, InvokeModel and InvokeModelWithResponseStream calls on the bedrock-runtime endpoint, plus the caller's role ARN and token counts. It can write to CloudWatch Logs, S3 or both, in the same account and Region. Bodies larger than 100 KB and binary data go to S3 only. Turn it on when you need an audit trail or evaluation data, and treat the destination like a sensitive database: KMS encryption, a narrow reader role and a retention period.",
        bullets: ["App log: IDs, latency, stopReason, usage", "Invocation log: full bodies, so restrict and expire it", "Set a CloudWatch Logs retention period; the default is never expire"],
      },
      {
        heading: "Quotas, throttling and token cost",
        body: "Bedrock limits throughput per model and Region, mostly as tokens per minute. At the start of each request it deducts your input tokens plus maxTokens. As the reply is written it adjusts that, and at the end it returns the unused part. Some models also count each output token as several quota tokens, called the burndown rate, though you are billed only for real tokens. So a request with a 300-token prompt and maxTokens of 8,000 reserves 8,300 tokens even if the reply is 60 tokens long.\n\nWhen you go over, the call fails with ThrottlingException. Set maxTokens close to the longest reply you expect, retry with backoff, and let the SQS queue absorb bursts by limiting how many workers run at once. Check your current values in Service Quotas, because quotas vary by account and are not raised automatically. Estimate cost as files per day times average input and output tokens times the per-token prices on the Bedrock pricing page.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Guardrails around one Bedrock call",
        layers: [
          { label: "Organisation SCP", detail: "Denies models or Regions the company has not approved" },
          { label: "Application role policy", detail: "Allows InvokeModel on one model ARN only" },
          { label: "App code", detail: "Model ID from config, maxTokens capped, retries with backoff" },
          { label: "Service quotas", detail: "Tokens and requests per minute per model" },
          { label: "Budget alert", detail: "Emails you when monthly spend crosses a threshold" },
        ],
      },
    ],
    examples: [
      {
        title: "A least-privilege policy for the summariser role",
        explanation: "The worker Lambda only summarises text with one model in one Region. Step 1: find the model ID on the model card. Step 2: write a policy that allows bedrock:InvokeModel on that ARN only. Step 3: attach it to the worker's execution role next to its S3, SQS and DynamoDB permissions. Step 4: test that a call to a different model ID fails with AccessDeniedException. That denial is your evidence the scope works. Cleanup: the policy costs nothing, but remove it when you delete the lab.",
        code: {
          lang: "json",
          code: "{\n  \"Version\": \"2012-10-17\",\n  \"Statement\": [{\n    \"Sid\": \"SummariseWithOneModel\",\n    \"Effect\": \"Allow\",\n    \"Action\": \"bedrock:InvokeModel\",\n    \"Resource\": \"arn:aws:bedrock:eu-west-1::foundation-model/<model-id>\"\n  }]\n}",
        },
      },
      {
        title: "A local stub so tests and CI never call Bedrock",
        explanation: "You want unit tests and the CI pipeline to run without AWS credentials or cost. Step 1: put the Bedrock call behind a small function. Step 2: when an environment variable says to use the stub, return a dictionary with the same keys the real Converse response has. Step 3: your code reads output, stopReason and usage the same way in both cases. Step 4: run the real model only in a manual sandbox test with a budget alert. The stub proves your plumbing; it proves nothing about answer quality.",
        code: {
          lang: "python",
          code: "import os\n\ndef summarise(client, text: str) -> dict:\n    if os.environ.get(\"USE_FAKE_MODEL\") == \"1\":\n        return {\n            \"output\": {\"message\": {\"role\": \"assistant\", \"content\": [{\"text\": \"Stub summary.\"}]}},\n            \"stopReason\": \"end_turn\",\n            \"usage\": {\"inputTokens\": len(text) // 4, \"outputTokens\": 3, \"totalTokens\": len(text) // 4 + 3},\n        }\n    return client.converse(\n        modelId=os.environ[\"MODEL_ID\"],\n        messages=[{\"role\": \"user\", \"content\": [{\"text\": text}]}],\n        inferenceConfig={\"maxTokens\": 200},\n    )",
        },
      },
    ],
    cheatSheet: [
      "Runtime client: boto3.client(\"bedrock-runtime\"); control plane: boto3.client(\"bedrock\")",
      "Converse needs bedrock:InvokeModel; ConverseStream needs bedrock:InvokeModelWithResponseStream",
      "Foundation model ARN: arn:aws:bedrock:REGION::foundation-model/MODEL_ID (no account ID)",
      "Inference profile: allow the profile ARN plus the model ARN in each Region it routes to",
      "Quota check at request start: input tokens + maxTokens; unused tokens are returned at the end",
      "Throttled calls raise ThrottlingException: retry with backoff and cap worker concurrency",
      "Invocation logging is off by default and logs full bodies; encrypt, restrict and set retention",
      "aws bedrock list-foundation-models --by-output-modality TEXT lists text models in your Region",
    ],
    quiz: [
      {
        q: "Your worker calls Converse and gets AccessDeniedException. The policy allows bedrock:InvokeModel on a cross-Region inference profile ARN. What is the most likely gap?",
        options: ["The role also needs s3:GetObject on the model", "The policy must also allow the foundation model ARN in each Region the profile routes to", "Converse needs bedrock:Converse instead", "Inference profiles only work from the console"],
        answer: 1,
        why: "Requests through an inference profile are authorised against both the profile and the underlying model ARNs in its Regions.",
      },
      {
        q: "Replies average 80 tokens but you set maxTokens to 8,000. What happens under load?",
        options: ["You are billed for 8,000 output tokens per call", "Replies become longer and slower", "Nothing, because maxTokens is only a ceiling", "You hit the tokens-per-minute quota early because each request reserves 8,000 tokens up front"],
        answer: 3,
        why: "Bedrock deducts input tokens plus maxTokens at the start, so oversized values cut concurrency even though billing uses real tokens.",
      },
      {
        q: "Where should the full prompt text for each customer file be stored?",
        options: ["Nowhere by default; if needed, in an encrypted, access-restricted invocation log with a retention period", "In the Lambda application log for easy debugging", "In the DynamoDB results table next to the summary", "In a public S3 bucket so analysts can read it"],
        answer: 0,
        why: "Prompts carry customer content, so they belong only in a deliberately protected store, if anywhere.",
      },
      {
        q: "Which benefit does the Converse API give over model-specific InvokeModel bodies?",
        options: ["It is free of charge", "It removes the need for IAM permissions", "One request and response shape across supported models, so switching models is mostly a config change", "It trains the model on your data"],
        answer: 2,
        why: "Converse normalises messages, stopReason, usage and metrics across models.",
      },
      {
        q: "Security wants to make sure nobody in the organisation can use one particular model. What works?",
        options: ["Delete the model agreement once", "Deny bedrock:InvokeModel on that model ARN in an SCP or IAM policy", "Deny aws-marketplace:Subscribe only", "Turn off invocation logging"],
        answer: 1,
        why: "The first invocation can re-create access automatically, so only a deny on the invoke action blocks it reliably.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the text models available in your sandbox Region and pick one candidate for summarising short invoices. Record its model ID and whether it supports the Converse API.",
        hint: "The control plane client is bedrock, not bedrock-runtime. Then read the model card in the docs.",
        solution: "aws bedrock list-foundation-models \\\n  --by-output-modality TEXT \\\n  --query \"modelSummaries[].[modelId,providerName]\" --output table\n# Pick a small text model, open its model card,\n# and note: Regions, Converse support, input types, price per 1K tokens.",
      },
      {
        level: "medium",
        task: "Write a function that calls Converse, logs only the file ID, model ID, latency, stopReason and token counts as one JSON line, and returns the summary text.",
        hint: "Use time.perf_counter() around the call and print(json.dumps(...)) so CloudWatch Logs Insights can parse the fields.",
        solution: "import json, os, time\n\ndef summarise(br, file_id: str, text: str) -> str:\n    t0 = time.perf_counter()\n    r = br.converse(modelId=os.environ[\"MODEL_ID\"],\n                    messages=[{\"role\": \"user\", \"content\": [{\"text\": text}]}],\n                    inferenceConfig={\"maxTokens\": 200})\n    print(json.dumps({\"fileId\": file_id, \"modelId\": os.environ[\"MODEL_ID\"],\n                      \"ms\": round((time.perf_counter() - t0) * 1000),\n                      \"stopReason\": r[\"stopReason\"], **r[\"usage\"]}))\n    return r[\"output\"][\"message\"][\"content\"][0][\"text\"]",
      },
      {
        level: "hard",
        task: "Estimate the monthly token cost and the peak tokens-per-minute need for 20,000 files a month, with a 600-token prompt, 120-token replies, maxTokens of 200, and a peak of 40 files per minute. Use placeholder prices of P_in and P_out per 1,000 tokens.",
        hint: "Cost uses real tokens. Quota reservation uses input plus maxTokens, and the final count may multiply output tokens by the model's burndown rate.",
        solution: "Monthly input tokens: 20,000 x 600 = 12,000,000\nMonthly output tokens: 20,000 x 120 = 2,400,000\nCost = 12,000 x P_in + 2,400 x P_out (per 1K tokens)\nPeak reservation: 40 x (600 + 200) = 32,000 tokens per minute\nFinal use with burndown B: 40 x (600 + 120 x B)\nCompare both with the TPM value in Service Quotas;\nif too close, lower concurrency or request an increase.",
      },
    ],
    faq: [
      {
        q: "Do I still have to request model access in the Bedrock console?",
        a: "In commercial Regions, most models are enabled on first use if the caller has the right AWS Marketplace permissions and the account has a payment method. Some older Anthropic models still need a one-time use case form. The Model access page is now for AWS GovCloud (US).",
      },
      {
        q: "Is Bedrock included in the AWS Free Tier?",
        a: "Do not assume it is. Model calls are billed per token, and the new account credit rules change over time, so check the Free Tier and Bedrock pricing pages, set a budget alert, and use the local stub for most of your testing.",
      },
      {
        q: "Does AWS use my prompts to train the models?",
        a: "AWS states that Bedrock does not use your prompts and replies to train its base models or share them with model providers. Read the current Bedrock data protection page for the exact wording before you send real customer data.",
      },
      {
        q: "Should my app call InvokeModel or Converse?",
        a: "Use Converse for chat and text tasks, because one code path works across models. Use InvokeModel when a model or feature needs its own native request body, such as some embedding or image models.",
      },
    ],
  },

  "aws-applied-ml/aws-sagemaker-model-lifecycle": {
    plain: [
      "Sometimes no ready-made model does the job. Say you want to predict which uploaded invoices will be paid late, based on your own history of past invoices. A general text model has never seen your customers or your payment patterns. You need to train a model on your own labelled data. Amazon SageMaker AI is the AWS service for that.",
      "SageMaker AI rents you compute for each step. A training job starts machines, runs your training code on data in S3, saves the finished model back to S3, and shuts the machines down. You pay only while the job runs. An endpoint is different: it keeps machines running so the model can answer requests at any moment, and it bills all the time.",
      "Between training and hosting sits the Model Registry. Think of it as a shelf of labelled jars. Every trained model becomes a new numbered version in a group, with its metrics attached. Someone, or an automated check, marks a version Approved before it may go to production. That way you can always say which model is live and why.",
      "Models also get worse over time without anyone touching them, because the world changes. If customers start paying differently, yesterday's model makes worse guesses. Watching for that change, called drift, is the last step of the lifecycle. Then you retrain, register a new version and start again.",
    ],
    deepDive: [
      {
        heading: "Training jobs: what you hand over and what you get back",
        body: "A training job needs four things: a container image with the training framework (AWS provides images for scikit-learn, XGBoost, PyTorch and others, or you bring your own), your training script, input data in S3, and an instance type and count. It also needs an execution role that can read the input prefix and write the output prefix. SageMaker AI starts the instances, copies data in, runs the script, uploads model.tar.gz to the output path and stops everything. Logs go to CloudWatch Logs.\n\nTo cut cost, use managed spot training with checkpoints, start with the smallest instance that fits, and test locally first. The SageMaker Python SDK has a local mode that runs the same container on your laptop with Docker, so you can catch bugs before paying for cloud instances. For repeatable runs, SageMaker Pipelines chains processing, training, evaluation and registration steps.",
        bullets: ["Inputs: image, script, S3 data, instance type, role", "Output: model.tar.gz in S3 plus metrics in logs", "Local mode or plain scikit-learn first, cloud second"],
      },
      {
        heading: "The Model Registry and approval",
        body: "The Model Registry groups models into model package groups, one per business problem, such as late-payment-predictor. Each registration adds a numbered model version that points to the artifact, the inference image, and metadata such as evaluation metrics. You can show Model Card information on registered models, track lineage back to the training job, and organise groups into collections.\n\nEvery version has an approval status: PendingManualApproval, Approved or Rejected. Changing the status emits an EventBridge event. A common pattern is a rule that starts a CI/CD pipeline when a version becomes Approved, which then deploys it to a staging endpoint, runs tests and promotes it. That separates who trains models from who may put them in front of users.",
        visual: {
          type: "flow",
          title: "From pipeline run to production",
          steps: [
            { label: "Pipeline trains", detail: "Evaluation step writes metrics" },
            { label: "Register version", detail: "Status PendingManualApproval" },
            { label: "Review", detail: "Metrics beat the current version" },
            { label: "Set Approved", detail: "EventBridge event fires" },
            { label: "CI deploys", detail: "Staging, tests, then production" },
          ],
        },
      },
      {
        heading: "Hosting options and their trade-offs",
        body: "Real-time endpoints keep one or more instances running behind an HTTPS API for low-latency answers. You can attach auto scaling. Serverless inference scales to zero between bursts, so you pay per request and duration, but the first request after idle time is slower and GPUs are not available. Asynchronous inference queues requests, writes results to S3 and suits payloads up to 1 GB and processing up to an hour; it can scale down to zero instances when the queue is empty. Batch transform has no endpoint at all: it reads a whole S3 data set, writes predictions and stops.\n\nFor the late-payment model, a nightly batch transform over the day's invoices is cheapest. If the upload screen must show a prediction instantly, use a small real-time or serverless endpoint. Whichever you pick, deleting the endpoint, endpoint configuration and model is part of cleanup.",
      },
      {
        heading: "Watching for drift today",
        body: "Drift detection works by capturing live inputs and predictions, comparing them with a baseline built from the training data, and alerting when the gap passes a threshold. SageMaker Model Monitor did this as a managed feature, but AWS has closed it to new customers; existing users can keep it, with no new features planned.\n\nFor new designs, AWS points to a replacement built from parts you control: endpoint data capture to S3, open-source drift checks such as Evidently AI run on a schedule by EventBridge and Lambda or a pipeline step, results tracked in SageMaker AI MLflow, CloudWatch metrics and alarms for latency, errors and custom quality metrics, and optional QuickSight dashboards. For a lab, a scheduled job that compares this week's feature averages with the training averages and publishes one custom CloudWatch metric is enough to learn the idea.",
        bullets: ["Capture inputs and predictions", "Baseline from training data", "Scheduled comparison, alarm on threshold", "Model quality needs ground truth labels, which often arrive late"],
      },
      {
        heading: "When a foundation model API is enough",
        body: "Training your own model means owning labelled data, training code, evaluation, hosting, monitoring and retraining. That is real, ongoing work. Before you start, ask whether a foundation model on Bedrock can do the job with a good prompt and a few examples. Summaries, classification into a handful of labels, field extraction and translation usually can.\n\nOwn a model when the prediction depends on patterns only your data contains, such as tabular history, when per-request cost must be tiny at very high volume, when latency must be a few milliseconds, or when rules require the model to run in a specific place under your control. A middle path is fine-tuning or adapting a foundation model, which both Bedrock and SageMaker AI support for some models.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Choosing where a model should come from",
        root: "Need a prediction or generated text",
        children: [
          { label: "General language task", children: ["Summarise, classify, extract", "Call a Bedrock model with a prompt"] },
          { label: "Domain wording, same task", children: ["Try prompt examples first", "Then consider fine-tuning"] },
          { label: "Your own tabular history", children: ["Train on SageMaker AI", "XGBoost or scikit-learn often enough"] },
          { label: "Strict latency or placement", children: ["Host your own model", "Real-time endpoint you size and scale"] },
        ],
      },
      {
        type: "compare",
        title: "SageMaker AI hosting choices",
        columns: [
          { title: "Real-time endpoint", points: ["Always-on instances", "Lowest latency", "Bills every hour it exists", "Auto scaling available"] },
          { title: "Serverless or asynchronous", points: ["Scales down when idle", "Cold starts or queued replies", "Async: large payloads, long jobs", "Serverless: no GPUs"] },
          { title: "Batch transform", points: ["No standing endpoint", "Whole data set in S3", "Runs then stops", "Cheapest for nightly scoring"] },
        ],
      },
    ],
    examples: [
      {
        title: "Registering and approving a model version from the CLI",
        explanation: "A training job has written a model artifact to S3. Step 1: create a model package group once for the problem. Step 2: register the version, pointing at the inference image and artifact (the pipeline usually does this). Step 3: list versions to find its ARN. Step 4: after review, set it to Approved and check that an EventBridge rule or pipeline reacts. Evidence: the version shows ModelApprovalStatus Approved. Cleanup: groups and versions cost nothing to keep, but the artifacts in S3 do.",
        code: {
          lang: "bash",
          code: "aws sagemaker create-model-package-group \\\n  --model-package-group-name late-payment-predictor\naws sagemaker list-model-packages \\\n  --model-package-group-name late-payment-predictor \\\n  --query \"ModelPackageSummaryList[].[ModelPackageArn,ModelApprovalStatus]\"\naws sagemaker update-model-package \\\n  --model-package-arn <model-package-arn> \\\n  --model-approval-status Approved",
        },
      },
      {
        title: "A design-only lab that costs nothing",
        explanation: "If you cannot pay for instances, run the lifecycle locally. Step 1: generate 1,000 synthetic invoices with amount, customer age and days late. Step 2: train a scikit-learn model and save it with a version number and its accuracy. Step 3: keep a small JSON registry file with version, metrics and status. Step 4: score a new batch and compare its average amount with the training average as a crude drift check. This mirrors train, register, approve, batch score and monitor. Then write down which SageMaker AI feature replaces each step.",
        code: {
          lang: "python",
          code: "import json, joblib, numpy as np\nfrom sklearn.linear_model import LogisticRegression\n\nrng = np.random.default_rng(7)\nX = rng.normal([500, 3], [200, 2], size=(1000, 2))  # amount, customer years\ny = (X[:, 0] > 600).astype(int)                     # synthetic late flag\nm = LogisticRegression().fit(X, y)\njoblib.dump(m, \"model-v1.joblib\")\nreg = {\"v1\": {\"accuracy\": m.score(X, y), \"status\": \"PendingManualApproval\",\n              \"train_mean_amount\": float(X[:, 0].mean())}}\njson.dump(reg, open(\"registry.json\", \"w\"), indent=2)\nnew = rng.normal([800, 3], [200, 2], size=(200, 2))\nprint(\"drift\" if abs(new[:, 0].mean() - reg[\"v1\"][\"train_mean_amount\"]) > 150 else \"ok\")",
        },
      },
    ],
    cheatSheet: [
      "Amazon SageMaker AI is the new name (December 2024); CLI commands and APIs still use sagemaker",
      "Training jobs stop when done; endpoints bill until deleted",
      "Approval status values: PendingManualApproval, Approved, Rejected",
      "Asynchronous inference: payloads up to 1 GB, processing up to one hour, results in S3",
      "Serverless inference: scales to zero, cold starts, no GPUs",
      "Model Monitor is closed to new customers; use data capture, CloudWatch and open-source drift checks",
      "Cleanup: delete-endpoint, delete-endpoint-config, delete-model, then the S3 artifacts",
    ],
    quiz: [
      {
        q: "A team trains a model once a week and scores each day's invoices overnight. Which hosting choice is usually cheapest?",
        options: ["A real-time endpoint on a GPU instance", "Batch transform each night", "A real-time endpoint with auto scaling", "Asynchronous inference with a minimum of two instances"],
        answer: 1,
        why: "Batch transform runs only while scoring the data set and leaves nothing running between nights.",
      },
      {
        q: "What does the Model Registry approval status mainly give you?",
        options: ["Faster training", "Cheaper endpoints", "A controlled gate and audit trail before a version reaches production", "Automatic retraining"],
        answer: 2,
        why: "Approval separates training from release and records which version was allowed into production.",
      },
      {
        q: "You are designing drift monitoring for a new account. What is the right plan?",
        options: ["Capture inputs, compare them with a training baseline on a schedule, and alarm through CloudWatch", "Create Model Monitor schedules, the standard choice for new users", "Rely on endpoint CPU utilisation", "Skip monitoring because models do not change"],
        answer: 0,
        why: "Model Monitor is closed to new customers, so you build capture, baseline comparison and alarms from other parts.",
      },
      {
        q: "Your task is to summarise uploaded text files. What should you try first?",
        options: ["Collect 100,000 labelled summaries and train a model", "Buy reserved GPU instances", "Write a rule-based summariser", "Call a foundation model through Bedrock with a clear prompt"],
        answer: 3,
        why: "General language tasks are what foundation models already do well, with no training pipeline to own.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List any SageMaker AI endpoints in your sandbox Region and delete any you no longer need, with their configuration and model.",
        hint: "Endpoints, endpoint configurations and models are three separate resources.",
        solution: "aws sagemaker list-endpoints --query \"Endpoints[].[EndpointName,EndpointStatus]\"\naws sagemaker delete-endpoint --endpoint-name <name>\naws sagemaker delete-endpoint-config --endpoint-config-name <config-name>\naws sagemaker delete-model --model-name <model-name>\n# Evidence: list-endpoints returns an empty list.",
      },
      {
        level: "medium",
        task: "For three workloads, choose a hosting option and justify it: (a) fraud score shown during checkout, (b) 10,000 scanned documents per night, (c) a demo used a few times a week.",
        hint: "Think about latency, payload size and how long the service sits idle.",
        solution: "(a) Real-time endpoint: needs low, steady latency; add auto scaling.\n(b) Batch transform: whole data set, nobody waits on one reply;\n    asynchronous inference if documents arrive one by one and are large.\n(c) Serverless inference: idle most of the time, a cold start is acceptable.",
      },
      {
        level: "hard",
        task: "Design an approval-driven release for the late-payment model: which events, rules and steps move a newly approved version to production, and how do you roll back?",
        hint: "Approval status changes emit an EventBridge event. Endpoints can be updated to a new endpoint configuration.",
        solution: "1. Pipeline registers version N as PendingManualApproval with metrics.\n2. Reviewer compares with live version N-1 and sets Approved.\n3. EventBridge rule on the SageMaker model package state change\n   starts the CI pipeline with the version ARN.\n4. CI creates model + endpoint config, updates the staging endpoint, runs tests.\n5. CI updates the production endpoint to the new config.\n6. CloudWatch alarms on errors and latency watch the rollout.\nRollback: update the endpoint back to the N-1 config and set N to Rejected.",
      },
    ],
    faq: [
      {
        q: "Is SageMaker AI the same thing as Amazon SageMaker?",
        a: "Amazon SageMaker AI is the ML service that used to be called Amazon SageMaker. The name Amazon SageMaker now covers a wider data, analytics and AI platform that includes SageMaker AI, SageMaker Unified Studio and Bedrock. APIs and CLI commands still use sagemaker.",
      },
      {
        q: "Can I learn SageMaker AI without spending money?",
        a: "Partly. Train small models locally with scikit-learn or the SDK's local mode, keep a file-based registry and practise the steps. If you use the cloud, pick small instances, set a budget alert and delete endpoints the same day.",
      },
      {
        q: "Do I need GPUs to train a model?",
        a: "Not for most tabular problems. Algorithms like XGBoost and logistic regression train quickly on CPU instances. GPUs matter for deep learning on images, audio or large text models.",
      },
    ],
  },
};

export default extra;
