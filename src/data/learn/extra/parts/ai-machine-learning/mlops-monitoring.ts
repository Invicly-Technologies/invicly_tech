import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "mlops-monitoring/ml-monitor-impact-and-drift": {
    plain: [
      "A normal web service is broken when it crashes or returns errors. A model can fail more quietly. It can keep answering every request in 30 ms while its answers slowly become wrong, because the world it learned from has changed. ML monitoring exists to catch that quiet failure early.",
      "Start with the basics. Is the data arriving complete and in the right shape? Are requests fast and error-free? Is the cost per prediction what you expected? These checks are cheap and catch most real incidents, such as a broken upstream table or a renamed column.",
      "Next, watch for drift. Data drift means the inputs look different from the training data: customers are younger, prices are higher, a new product category appeared. Concept change means the right answer for the same input has changed, such as buying habits shifting after a price rise.",
      "The best check is real accuracy, but the true outcome often arrives late. A loan default may take a year to show. Until labels arrive, drift and the spread of the model's own predictions act as early warnings. When labels do arrive, compare them with what the model predicted.",
    ],
    deepDive: [
      {
        heading: "Data quality checks at the input",
        body: "Data quality checks run before or alongside the model and compare each batch or request with expectations taken from the training data. Typical rules: required columns present, types correct, missing-value rate below a limit, numeric values inside a plausible range, categories from a known list, and row counts close to normal.\n\nThese are the cheapest monitors and often the most valuable, because most production ML incidents start as data bugs: a join that duplicated rows, a unit changed from euros to cents, or a field that started arriving empty. A failing check should block a batch job, or flag online predictions and use a fallback. Libraries such as Pandera or Great Expectations help, but plain pandas assertions work for a start.",
        bullets: ["Schema: columns and types", "Completeness: missing-value rates", "Validity: ranges and allowed categories", "Volume: row counts against normal", "Freshness: newest timestamp is recent"],
      },
      {
        heading: "Measuring feature drift",
        body: "To measure drift you compare a current window, such as last week's inputs, with a reference window, usually the training or validation data. For numeric features, common measures are the population stability index (PSI) and the two-sample Kolmogorov-Smirnov test, available as scipy.stats.ks_2samp. For categories, compare the share of each category, or use PSI or a chi-squared test.\n\nBe careful with statistical tests on large samples: with a million rows, a KS test finds tiny, harmless shifts significant. Effect-size measures like PSI, with thresholds tuned on past data, are easier to act on. Weight attention by feature importance: drift in the top three features matters more than drift in a feature the model barely uses.",
        visual: {
          type: "compare",
          title: "Common drift measures",
          columns: [
            { title: "PSI", points: ["One number per feature", "Works on binned numeric or category data", "Rule of thumb: over 0.25 is a big shift", "Easy to threshold and chart"] },
            { title: "KS test", points: ["Numeric features only", "Gives a statistic and p-value", "Very sensitive on large samples", "Good for small daily batches"] },
            { title: "Category shares", points: ["Compare share of each value", "Catches new or vanished categories", "Simple to explain to owners", "Chi-squared test if needed"] },
          ],
        },
      },
      {
        heading: "Concept change and delayed labels",
        body: "Concept change is when P(target given inputs) moves. Input drift monitors cannot see it, because the inputs may look the same. The only direct evidence is labelled performance: compare predictions with true outcomes once they arrive.\n\nWhen labels are delayed, plan for it. Record each prediction with an id, timestamp and model version, then join outcomes when they arrive and compute metrics per prediction week, so you compare like with like. Watch label coverage: if only approved loans get outcomes, your measured accuracy describes approved loans only. Meanwhile, use proxies: prediction distribution drift, early partial outcomes such as first missed payment, and business metrics. Treat proxies as warnings, not proof.",
        bullets: ["Log prediction id, time, inputs digest and model version", "Join labels later and report by prediction cohort", "Track label coverage and bias", "Use proxy signals as early warnings only"],
      },
      {
        heading: "Service health and cost",
        body: "A model is also a service. Watch request rate, error rate and latency at p50, p95 and p99, the same signals you would use for any API. For batch jobs, watch run duration, success or failure and whether the output landed on time.\n\nCost is part of health. Track compute per thousand predictions, storage for logs and features, and the cost of retraining. A change that adds 2 percent accuracy but triples cost may not be worth it. Tools such as Prometheus and Grafana, or your cloud's monitoring service, handle these metrics. The DevOps with Python path covers dashboards and alerting in detail.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "From alert to action",
        root: "Monitor fires",
        children: [
          { label: "Data quality fails", children: ["Block the batch or use fallback", "Fix the upstream pipeline"] },
          { label: "Input drift high", children: ["Check top features first", "Look for a pipeline or population change", "Consider a retraining trigger"] },
          { label: "Labelled metric drops", children: ["Confirm with enough labels", "Retrain or roll back"] },
          { label: "Latency or errors up", children: ["Treat as a service incident", "Scale or roll back the release"] },
          { label: "Cost above budget", children: ["Check traffic and model size", "Review batching and caching"] },
        ],
      },
    ],
    examples: [
      {
        title: "A drift report with PSI and KS on synthetic data",
        explanation: "You trained a churn model on last year's data. This week, monthly_spend is higher because of a price change. Step 1: take the training column as reference and this week's column as current. Step 2: compute PSI and the KS statistic. Step 3: compare with your thresholds. Evidence you expect: PSI well above 0.25 and a large KS statistic for the shifted feature. Action: check whether the shift is real (prices rose) or a bug (cents instead of euros).",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom scipy.stats import ks_2samp\n\nrng = np.random.default_rng(0)\nref = rng.normal(40, 10, 5000)   # training monthly_spend\ncur = rng.normal(48, 10, 2000)   # this week, after a price rise\n\nstat, p = ks_2samp(ref, cur)\nprint(f\"KS statistic {stat:.3f}, p-value {p:.1e}\")\nprint(f\"PSI {psi(ref, cur):.3f}\")  # psi() from the explainer above",
        },
      },
      {
        title: "Measuring performance with delayed labels",
        explanation: "Churn labels arrive 30 days after each prediction. Step 1: keep a prediction log with id, date, probability and model version. Step 2: each day, join outcomes that have matured. Step 3: compute recall per prediction week, plus label coverage. Step 4: compare with the recall from evaluation. A drop that persists for two mature weeks triggers a review. Weeks still inside the 30-day window are excluded, not counted as zero.",
        code: {
          lang: "python",
          code: "import pandas as pd\nfrom sklearn.metrics import recall_score\n\npreds = pd.read_parquet(\"logs/predictions.parquet\")   # id, date, proba, model_version\nlabels = pd.read_parquet(\"labels/churn_outcomes.parquet\")  # id, churned\ncutoff = pd.Timestamp.today() - pd.Timedelta(days=30)\nmature = preds[preds[\"date\"] <= cutoff].merge(labels, on=\"id\", how=\"left\")\nmature[\"week\"] = mature[\"date\"].dt.to_period(\"W\")\nfor week, g in mature.groupby(\"week\"):\n    known = g.dropna(subset=[\"churned\"])\n    rec = recall_score(known[\"churned\"], known[\"proba\"] >= 0.5)\n    print(week, f\"coverage {len(known)/len(g):.0%}\", f\"recall {rec:.2f}\")",
        },
      },
    ],
    cheatSheet: [
      "Monitor six things: data quality, input drift, concept change, labelled performance, service health, cost",
      "PSI rule of thumb: under 0.1 stable, 0.1 to 0.25 watch, over 0.25 investigate",
      "scipy.stats.ks_2samp compares two numeric samples; very sensitive on large data",
      "Drift is a warning, not proof the model is worse",
      "Log prediction id, time, model version so late labels can be joined",
      "Report labelled metrics by prediction cohort and track label coverage",
      "Every alert needs a threshold, an owner and a written action",
    ],
    quiz: [
      {
        q: "A price change makes average basket value 30 percent higher than in training. What is this?",
        options: ["Concept change", "Data drift in an input feature", "A service health incident", "Label leakage"],
        answer: 1,
        why: "The input distribution moved; whether the model is worse still needs checking.",
      },
      {
        q: "Inputs are stable but fraudsters change tactics and recall falls. What changed?",
        options: ["Data quality", "Latency", "Cost", "The concept: the input-to-outcome relationship"],
        answer: 3,
        why: "The same-looking transactions now have different outcomes.",
      },
      {
        q: "Why can a KS test be misleading on one million rows?",
        options: ["It flags tiny, harmless shifts as significant", "It cannot handle numbers", "It needs labels", "It only works on categories"],
        answer: 0,
        why: "With huge samples p-values become tiny even for negligible differences.",
      },
      {
        q: "Labels arrive 90 days late. Which is the best early warning?",
        options: ["Training accuracy", "Number of features", "Drift in inputs and in the prediction distribution", "Model file size"],
        answer: 2,
        why: "These are available immediately and often move before labelled performance does.",
      },
      {
        q: "Which monitor most often catches real production ML incidents first?",
        options: ["Concept drift tests", "Data quality checks on inputs", "Quarterly fairness reviews", "Retraining logs"],
        answer: 1,
        why: "Broken upstream data, such as missing or rescaled columns, is the most common cause and is cheap to detect.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write three data quality assertions for a batch with columns tenure_months, monthly_spend and plan.",
        hint: "Check missing values, ranges and allowed categories.",
        solution: "import pandas as pd\nbatch = pd.read_parquet(\"data/batch.parquet\")\nassert batch[\"tenure_months\"].isna().mean() < 0.01\nassert batch[\"monthly_spend\"].between(0, 10_000).all()\nassert set(batch[\"plan\"].unique()) <= {\"basic\", \"plus\", \"pro\"}",
      },
      {
        level: "medium",
        task: "Compute PSI for every numeric feature between training data and last week's data, and print those above 0.25 sorted from highest.",
        hint: "Reuse the psi() function and loop over select_dtypes(\"number\").",
        solution: "scores = {\n    col: psi(train[col].dropna(), last_week[col].dropna())\n    for col in train.select_dtypes(\"number\").columns\n}\nhigh = sorted(((v, k) for k, v in scores.items() if v > 0.25), reverse=True)\nfor value, col in high:\n    print(f\"{col}: PSI {value:.2f}\")",
      },
      {
        level: "hard",
        task: "Write a monitoring plan table for a churn model with labels 30 days late: for each of the six areas, give the signal, threshold, check frequency, owner role and action.",
        hint: "Include service health and cost, not only model metrics.",
        solution: "Data quality | missing rate, ranges | over 1% missing | each batch | data engineer | block batch\nInput drift | PSI top 5 features | over 0.25 two weeks | weekly | ML engineer | investigate\nPrediction drift | share with proba over 0.5 | +-50% vs reference | daily | ML engineer | review\nLabelled performance | recall per mature week | under 0.60 | weekly | model owner | retrain or roll back\nService health | p95 latency, error rate | over 150 ms, over 0.5% | 1 min | on-call | incident\nCost | cost per 1,000 predictions | over budget +20% | monthly | product owner | review",
      },
    ],
    faq: [
      { q: "What is the difference between data drift and concept drift?", a: "Data drift means the inputs look different from training data. Concept drift means the relationship between inputs and the right answer changed, even if the inputs look the same." },
      { q: "Does drift always mean I must retrain?", a: "No. Drift is a reason to investigate. Retrain when labelled performance drops or when the drift is large in important features and you have evidence it hurts predictions." },
      { q: "Which tools can I use for ML monitoring?", a: "You can start with pandas, SciPy and scheduled reports. Open-source libraries such as Evidently, and general tools such as Prometheus and Grafana for service metrics, add dashboards and alerts." },
    ],
  },

  "mlops-monitoring/ml-retraining-and-rollback": {
    plain: [
      "A model is trained on a snapshot of the past. As time goes on, the world moves away from that snapshot and the model slowly gets worse. Retraining means training again on newer data, using the same tracked pipeline, so you get a fresh version you can compare fairly with the old one.",
      "You need rules for when to retrain. Some teams retrain on a schedule, such as monthly. Others retrain when a monitor fires, such as strong drift or a drop in measured accuracy. Most use both: a regular schedule plus alerts for surprises.",
      "A new version should never go straight to production. It must first beat the current model on recent data, then prove itself on live traffic in shadow or canary mode. Only then is it promoted. A model registry keeps every version, and aliases such as champion say which one is live.",
      "Things still go wrong, so rollback must be quick and practised. With aliases, rolling back means pointing champion at the previous version. Because the old version was never deleted, the switch takes seconds and needs no new code.",
    ],
    deepDive: [
      {
        heading: "Choosing retraining triggers",
        body: "There are three kinds of trigger. Time-based triggers retrain on a fixed schedule, which is simple and predictable but may retrain when nothing changed, or wait too long after a sudden shift. Drift-based triggers fire when input drift passes a threshold for long enough, for example PSI over 0.25 on a top feature for two weeks. Performance-based triggers fire when a labelled metric falls below a floor, which is the most direct signal but arrives late when labels are delayed.\n\nWrite triggers down with numbers. Add a minimum gap between retrains and a minimum amount of new labelled data, so noise does not cause constant retraining. A trigger starts a retraining run; it never promotes a model by itself.",
        bullets: ["Time: monthly or quarterly schedule", "Drift: threshold held for a set period", "Performance: metric below a floor on mature labels", "Guards: minimum new data and minimum gap", "A trigger retrains; gates decide promotion"],
      },
      {
        heading: "Promotion gates and registry aliases",
        body: "A promotion gate is a list of checks a challenger must pass. Offline: it beats the champion and the naive baseline on the same recent holdout, does not get worse on key slices, and passes the parity and contract tests. Online: shadow or canary guardrails hold for an agreed period.\n\nIn the MLflow model registry, each registered model has numbered versions. Aliases are named pointers to one version; code loads models:/churn@champion and gets whatever version the alias points to. MLflow deprecated the older Staging and Production stages in version 2.9 in favour of aliases and tags. Use tags on versions to record gate results, such as validation_status = passed, and the approver.",
        visual: {
          type: "sequence",
          title: "Promoting a challenger through the registry",
          actors: ["Training job", "Model registry", "Gate checks", "Serving"],
          messages: [
            { from: 0, to: 1, label: "Register version 8" },
            { from: 1, to: 2, label: "Set alias challenger on version 8" },
            { from: 2, to: 1, label: "Offline and canary checks passed, tag version" },
            { from: 2, to: 1, label: "Owner moves champion from version 7 to 8" },
            { from: 3, to: 1, label: "Load models:/churn@champion" },
          ],
        },
      },
      {
        heading: "Shadow and canary checks for models",
        body: "In a shadow check, the challenger scores the same live requests as the champion, but only the champion's answers are used. You compare the two: how often they agree, how their score distributions differ, and their latency and error rates. Large disagreement is not always bad, but every big difference should be explainable.\n\nIn a canary, a small share of traffic, often 1 to 10 percent, gets the challenger's answers. Choose guardrails before starting: service metrics such as p95 latency and errors, and business metrics such as conversion or complaints. Keep the canary running long enough to cover normal weekly patterns. For batch models, score both versions on the same data, compare distributions and spot-check samples before switching the output.",
      },
      {
        heading: "Feedback loops",
        body: "A feedback loop appears when the model's decisions decide which outcomes you get to see. A credit model rejects risky applicants, so you never learn whether they would have repaid. A recommender shows some products more, so they get more clicks and look even better next time. Retraining on this data teaches the model its own past choices.\n\nWays to reduce it: keep a small random holdout group that receives a default treatment, so you see unbiased outcomes. Log the model score and decision with each outcome, so you can correct for selection. Watch for narrowing, such as fewer distinct products recommended over time. And be careful about letting a model retrain and promote itself automatically.",
        bullets: ["Keep a small random control group", "Log decisions with outcomes", "Watch diversity and coverage over time"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Rollback runbook",
        steps: [
          { label: "Detect", detail: "Guardrail breached or incident raised" },
          { label: "Decide", detail: "Owner confirms rollback, no debate needed" },
          { label: "Move alias", detail: "champion back to the previous version" },
          { label: "Verify", detail: "model_version in responses, metrics recover" },
          { label: "Review", detail: "Record cause, fix, add a test" },
        ],
      },
    ],
    examples: [
      {
        title: "A gated retraining script",
        explanation: "A monthly job retrains the churn model. Step 1: train on the last 12 months with the tracked pipeline. Step 2: evaluate the new version and the current champion on the most recent month, which neither trained on. Step 3: register the new version and set it as challenger. Step 4: only if it beats the champion by an agreed margin, tag it as passed so it can go to canary. Nothing is promoted automatically.",
        code: {
          lang: "python",
          code: "import mlflow\nfrom mlflow import MlflowClient\nfrom sklearn.metrics import roc_auc_score\n\nclient, name = MlflowClient(), \"churn\"\nwith mlflow.start_run(run_name=\"monthly-retrain\") as run:\n    new = build_pipeline().fit(X_recent_train, y_recent_train)\n    info = mlflow.sklearn.log_model(new, name=\"model\", registered_model_name=name)\nchamp = mlflow.sklearn.load_model(f\"models:/{name}@champion\")\nauc_new = roc_auc_score(y_holdout, new.predict_proba(X_holdout)[:, 1])\nauc_old = roc_auc_score(y_holdout, champ.predict_proba(X_holdout)[:, 1])\nversion = info.registered_model_version\nclient.set_registered_model_alias(name, \"challenger\", version)\nclient.set_model_version_tag(name, version, \"gate\", \"passed\" if auc_new >= auc_old + 0.005 else \"failed\")",
        },
      },
      {
        title: "Rolling back after a bad canary",
        explanation: "Version 8 went to a 5 percent canary. After two days, complaints about irrelevant offers rise and the score distribution is shifted. Step 1: the owner decides to roll back, as the runbook allows. Step 2: move champion back to version 7, which was kept as previous. Step 3: confirm responses show version 7 and the score distribution returns to normal. Step 4: tag version 8 with the reason and open a review.",
        code: {
          lang: "python",
          code: "from mlflow import MlflowClient\n\nclient, name = MlflowClient(), \"churn\"\nprev = client.get_model_version_by_alias(name, \"previous\").version\nclient.set_registered_model_alias(name, \"champion\", prev)\nclient.set_model_version_tag(name, \"8\", \"rollback_reason\", \"offer complaints up in canary\")\nprint(\"champion now:\", client.get_model_version_by_alias(name, \"champion\").version)",
        },
      },
    ],
    cheatSheet: [
      "Triggers: time, drift or performance; most teams combine a schedule with alerts",
      "A trigger starts retraining; only gates allow promotion",
      "Gate: beat champion and baseline on the same recent holdout, no slice regressions",
      "client.set_registered_model_alias(name, \"champion\", version) promotes; repeat with the old version to roll back",
      "Load by alias: models:/churn@champion",
      "MLflow stages (Staging, Production) are deprecated; use aliases and tags",
      "Keep a random control group to limit feedback loops",
      "Never delete the previous version until the new one is proven",
    ],
    quiz: [
      {
        q: "Which is the most direct retraining trigger?",
        options: ["A fixed monthly schedule", "Drift in one minor feature", "Labelled performance falling below an agreed floor", "A new library release"],
        answer: 2,
        why: "It measures the thing you care about, though it can arrive late.",
      },
      {
        q: "What should happen when a retraining job finishes?",
        options: ["The new model becomes champion immediately", "The new version is registered and must pass gates before promotion", "The old version is deleted", "The training data is deleted"],
        answer: 1,
        why: "Automatic promotion without gates turns a bad data week into a production model.",
      },
      {
        q: "In MLflow, what replaces the deprecated model stages?",
        options: ["Model aliases and tags", "Experiments", "Run names", "Artifact folders"],
        answer: 0,
        why: "Aliases point to versions and tags carry status, giving more flexible workflows.",
      },
      {
        q: "A loan model only gets outcomes for approved loans. What risk does retraining on them create?",
        options: ["Higher latency", "A data quality failure", "Larger model files", "A feedback loop that hides how rejected applicants would behave"],
        answer: 3,
        why: "The model never sees outcomes for the group it rejects, so its past choices shape its training data.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write retraining triggers for a demand forecast with daily labels: one time-based, one drift-based and one performance-based, with numbers.",
        hint: "Include a minimum gap so triggers do not fire every day.",
        solution: "Time: retrain on the first Monday of each month.\nDrift: PSI over 0.25 on any top 5 feature for 7 days in a row.\nPerformance: 14-day mean absolute percentage error over 18%\n  (evaluation baseline was 12%).\nGuard: at least 7 days since the last retrain and 28 days of new data.",
      },
      {
        level: "medium",
        task: "Register two versions of a scikit-learn model in a local MLflow registry, set champion on version 1, then promote version 2 while keeping version 1 as previous.",
        hint: "log_model with registered_model_name creates versions; use set_registered_model_alias.",
        solution: "import mlflow\nfrom mlflow import MlflowClient\nmlflow.set_tracking_uri(\"http://127.0.0.1:5000\")\nfor C in (1.0, 0.5):\n    with mlflow.start_run():\n        m = LogisticRegression(C=C, max_iter=1000).fit(X, y)\n        mlflow.sklearn.log_model(m, name=\"model\", registered_model_name=\"demo\")\nc = MlflowClient()\nc.set_registered_model_alias(\"demo\", \"champion\", \"1\")\nc.set_registered_model_alias(\"demo\", \"previous\", \"1\")\nc.set_registered_model_alias(\"demo\", \"champion\", \"2\")",
      },
      {
        level: "hard",
        task: "Write a one-page promotion and rollback policy for a recommender: gates, canary plan, feedback-loop guard and rollback steps.",
        hint: "Cover offline and online checks, a control group and who decides.",
        solution: "Offline gate: beats champion recall@10 on last 2 weeks by 1 point,\n  no slice (new users, mobile) worse by more than 1 point, tests pass.\nShadow: 3 days, agreement and latency reviewed.\nCanary: 5% for 7 days; guardrails p95 under 120 ms, errors under 0.5%,\n  click-through not below champion minus 2%.\nFeedback guard: 2% of users get popularity ranking as a control;\n  track catalogue coverage weekly.\nRollback: owner or on-call moves champion to previous, verifies\n  model_version and metrics within 30 minutes, writes a review.",
      },
    ],
    faq: [
      { q: "How often should I retrain a model?", a: "It depends on how fast your data changes. Start with a schedule that matches the business cycle, such as monthly, then use monitoring to retrain earlier when needed or less often if performance stays stable." },
      { q: "Can retraining be fully automatic?", a: "Retraining can be, but promotion should pass automated gates and, for higher-risk models, a human approval. Fully automatic promotion makes feedback loops and bad data much more dangerous." },
      { q: "What is the difference between a model version and an alias?", a: "A version is a fixed, numbered copy of a model that never changes. An alias is a movable name that points at one version, so you can switch versions without changing code." },
    ],
  },

  "mlops-monitoring/ml-lifecycle-governance": {
    plain: [
      "Governance sounds like paperwork, but it answers practical questions. Who said this model could go live? What did they look at? Which data does it use, and are we allowed to keep that data? Who do we call when it misbehaves? When will we switch it off? If nobody can answer, the model is a risk.",
      "Much of the evidence already exists if you followed the earlier modules: tracked runs, evaluation by slice, a model card, a monitoring plan and a rollback plan. Governance gathers these into an approval pack, records the sign-off and keeps them linked to the model version.",
      "Privacy and retention matter because models use and produce data. Training data, prediction logs and labels may include personal information. You need rules for what is stored, for how long, who can see it and when it is deleted, in line with laws such as the GDPR and with what users agreed to.",
      "Every model also needs owners and an end date. People change jobs, so ownership is reviewed regularly. Retirement is planned from the start: what replaces the model, how users are told, which records are archived and which data is deleted.",
    ],
    deepDive: [
      {
        heading: "The approval evidence pack",
        body: "An approval pack is the set of documents a reviewer reads before a model goes live. Keep it short and linked to the exact registered model version. It usually includes the model card with purpose, intended users and known limits; evaluation results against the baseline, broken down by important slices; a fairness review for groups the model could affect; the data sources with licences and any personal data noted; the prediction contract; the monitoring plan with thresholds and owners; and the rollback and fallback plan.\n\nScale the depth to the risk. A model that ranks internal help articles needs less than one that affects credit, hiring or health. Record who approved, when and any conditions, such as a review after 90 days.",
        bullets: ["Model card and intended use", "Evaluation by slice against baseline", "Fairness and privacy review", "Data sources and licences", "Monitoring, rollback and fallback plans"],
      },
      {
        heading: "Privacy and retention policies",
        body: "Start with data minimisation: collect and keep only what the model needs. For each data type, set a retention period and a reason. Training snapshots might be kept for the life of the model plus a period for audits. Raw prediction logs with personal fields might be kept for a short window, then reduced to aggregates or pseudonymised by replacing identifiers with tokens.\n\nPlan for deletion requests. If someone asks for their data to be erased, you need to find it in training sets, feature stores and logs. Decide in advance whether a deletion means retraining, and document that choice. Limit access to raw data by role, and log who accessed it. Check the rules that apply to you with your privacy or legal team; this article cannot give legal advice.",
        visual: {
          type: "compare",
          title: "Example retention rules by data type",
          columns: [
            { title: "Training snapshots", points: ["Needed to reproduce and audit", "Keep for model life plus audit period", "Access limited to the ML team", "Delete when the model is retired and period ends"] },
            { title: "Prediction logs", points: ["Needed for monitoring and labels", "Keep raw rows only for a short window", "Pseudonymise or aggregate afterwards", "Exclude fields the model does not need"] },
            { title: "Model artifacts and cards", points: ["Contain no raw personal data", "Keep with approvals for the audit period", "Store in the registry with access control", "Archive at retirement"] },
          ],
        },
      },
      {
        heading: "Keeping an audit trail",
        body: "An audit trail lets you trace any decision back to its source. Each prediction log row holds the model version. Each registered version links to the MLflow run that created it. The run holds parameters, metrics, the dataset digest and Git commit. The approval record names the approver and the evidence they saw. Registry changes, such as moving the champion alias, are recorded with who and when.\n\nMake the trail hard to change: write logs to append-only storage, protect the registry with access control, and keep approvals in a system with history, such as tickets or pull requests. Test the trail now and then: pick a random prediction from last month and try to reach the approval record within minutes.",
        bullets: ["Prediction to model version", "Version to run, data digest and commit", "Version to approval and approver", "Alias moves logged with user and time"],
      },
      {
        heading: "Ownership and retirement",
        body: "Assign two named owners for each production model: a business owner accountable for how predictions are used, and a technical owner accountable for health, monitoring and incidents. Keep these in a model inventory, a simple list of every model in production with its owners, risk level, version, data sources and next review date. Review the inventory on a schedule and when people leave.\n\nRetire a model when it is replaced, when its use case ends, when it can no longer meet its thresholds or when its data rights expire. A retirement plan says how traffic moves to the replacement or fallback, how users are told, which artifacts and approvals are archived for the audit period, and which data is deleted. Afterwards, mark the version as retired in the registry so nobody redeploys it by accident.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What a model inventory entry holds",
        root: "Model inventory entry",
        children: [
          { label: "Identity", children: ["Name and purpose", "Registered model and live version"] },
          { label: "People", children: ["Business owner", "Technical owner", "Approver"] },
          { label: "Risk", children: ["Risk level", "Affected groups", "Personal data used"] },
          { label: "Operations", children: ["Monitoring plan link", "Rollback plan link", "Last incident"] },
          { label: "Dates", children: ["Approved on", "Next review", "Planned retirement or review trigger"] },
        ],
      },
    ],
    examples: [
      {
        title: "Linking approval to a registered version",
        explanation: "Your churn model version 8 passed its gates. Step 1: put the model card, slice evaluation and monitoring plan in the repository and open a pull request for review. Step 2: the approver signs off in the pull request. Step 3: record the approval on the model version as tags, including the approver and a link to the review. Now anyone looking at version 8 in the registry can find who approved it and on what evidence.",
        code: {
          lang: "python",
          code: "from mlflow import MlflowClient\n\nclient = MlflowClient()\ntags = {\n    \"approved_by\": \"jane.doe@contoso.com\",\n    \"approved_on\": \"2026-11-20\",\n    \"evidence\": \"https://git.example.com/ml/churn/pull/142\",\n    \"risk_level\": \"medium\",\n    \"next_review\": \"2027-02-20\",\n}\nfor key, value in tags.items():\n    client.set_model_version_tag(\"churn\", \"8\", key, value)",
        },
      },
      {
        title: "Planning the retirement of an old model",
        explanation: "A rule-plus-model pricing helper is being replaced by a new service. Step 1: set a retirement date and confirm the replacement has passed its own approval. Step 2: move traffic gradually and confirm the old endpoint gets no calls for two weeks. Step 3: archive the model card, approvals and final metrics. Step 4: delete prediction logs and training snapshots once the audit period ends. Step 5: tag the version as retired and remove its aliases.",
        code: {
          lang: "python",
          code: "from mlflow import MlflowClient\n\nclient, name, ver = MlflowClient(), \"pricing-helper\", \"5\"\nclient.set_model_version_tag(name, ver, \"status\", \"retired\")\nclient.set_model_version_tag(name, ver, \"retired_on\", \"2026-12-01\")\nclient.set_model_version_tag(name, ver, \"replaced_by\", \"pricing-service v2\")\nfor alias in client.get_registered_model(name).aliases:\n    client.delete_registered_model_alias(name, alias)",
        },
      },
    ],
    cheatSheet: [
      "Approval pack: model card, slice evaluation, fairness, data licences, monitoring and rollback plans",
      "Link every approval to an exact registered model version",
      "Set a retention period and reason for training data, logs and artifacts",
      "Audit trail: prediction to version to run to data digest to approver",
      "Two named owners per model: business and technical",
      "Keep a model inventory with risk level and next review date",
      "Plan retirement at launch: replacement, archive, data deletion, registry status",
      "NIST AI RMF functions: Govern, Map, Measure, Manage",
    ],
    quiz: [
      {
        q: "Which item does NOT belong in a model approval pack?",
        options: ["Evaluation results by slice", "The rollback plan", "The model card", "The team's lunch schedule"],
        answer: 3,
        why: "The pack holds evidence about the model's fitness, risks and operation.",
      },
      {
        q: "What makes an audit trail useful?",
        options: ["It can trace a prediction back to the model version, run, data and approver", "It is stored only in someone's email", "It records only the final accuracy", "It is written once at the end of the project"],
        answer: 0,
        why: "Traceability from decision to source is the whole purpose.",
      },
      {
        q: "Why should a model have named owners rather than a team alias?",
        options: ["Aliases cannot receive email", "Regulators forbid team names", "So a specific person is accountable and acts on alerts", "It speeds up predictions"],
        answer: 2,
        why: "Shared or stale ownership often means nobody acts when something goes wrong.",
      },
      {
        q: "Which are the four functions of the NIST AI Risk Management Framework core?",
        options: ["Plan, Build, Test, Ship", "Govern, Map, Measure, Manage", "Identify, Protect, Detect, Respond", "Collect, Train, Deploy, Retire"],
        answer: 1,
        why: "The AI RMF core is organised as Govern, Map, Measure and Manage.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the people and dates you would record in a model inventory entry for a churn model.",
        hint: "Think about who approves, who owns and when it is reviewed.",
        solution: "Business owner: head of retention (named person)\nTechnical owner: ML engineer (named person)\nApprover: risk lead (named person)\nApproved on: 2026-11-20\nNext review: 2027-02-20\nPlanned retirement: review at 24 months or on replacement",
      },
      {
        level: "medium",
        task: "Write retention rules for training snapshots, raw prediction logs and aggregated monitoring metrics for a model that uses customer ids.",
        hint: "Give each a period, a reason and what happens at the end.",
        solution: "Training snapshots: model life + 1 year; reason: reproduce and audit;\n  then delete. Access: ML team only.\nRaw prediction logs: 90 days; reason: join delayed labels, debug;\n  then drop customer id, keep pseudonymised token or aggregate.\nAggregated metrics: 3 years; reason: trend and audit;\n  no personal data, so archive then delete.\nDeletion request: remove from logs and snapshots; retrain at next cycle.",
      },
      {
        level: "hard",
        task: "Run a trace drill: given a prediction id from your log, write the steps (and code where useful) to reach the approval record.",
        hint: "Prediction log to model version, version to run id, run to data and commit, version tags to approval.",
        solution: "row = preds.loc[preds[\"id\"] == \"pred-000123\"].iloc[0]\nv = client.get_model_version(\"churn\", row[\"model_version\"])\nrun = client.get_run(v.run_id)\nprint(run.data.params, run.data.tags.get(\"mlflow.source.git.commit\"))\nprint([i.dataset.digest for i in run.inputs.dataset_inputs])\nprint(v.tags.get(\"approved_by\"), v.tags.get(\"evidence\"))\n# Pass if all five links resolve in a few minutes; log any gap as a fix.",
      },
    ],
    faq: [
      { q: "Is ML governance only for large companies?", a: "No. Even a small team benefits from knowing who approved a model, what data it uses and how to roll it back. Scale the depth to the risk: a lightweight checklist is often enough for low-risk models." },
      { q: "What is a model card?", a: "A short document that describes a model's purpose, training data, evaluation results, limitations and owners. It helps reviewers and users understand when the model should and should not be used." },
      { q: "Is the NIST AI Risk Management Framework mandatory?", a: "No. It is a voluntary framework from the US National Institute of Standards and Technology. Many organisations use it as a structure, alongside any laws that apply to them." },
      { q: "When should a model be retired?", a: "When it is replaced, when its use case ends, when it can no longer meet its performance thresholds, or when the rights to its data expire. Plan the steps before launch." },
    ],
  },
};

export default extra;
