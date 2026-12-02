import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-project-capstone/ml-capstone-data-and-baseline": {
    summary:
      "The first capstone milestone fixes the ground rules before any real model is trained. You pick a tabular dataset you are allowed to use, write a one-page model brief, freeze a versioned split and score a naive baseline that every later model must beat. You finish with a written leakage review, so the numbers you report later can be trusted.",
    analogy:
      "It is like marking the start line and timing a slow walker before a race: without the line and the walker's time, nobody can say whether the runners were fast.",
    visuals: [
      {
        type: "flow",
        title: "From question to a trusted baseline",
        steps: [
          { label: "Model brief", detail: "Decision, target, horizon, success bar" },
          { label: "Dataset and licence", detail: "Source, version, terms of use" },
          { label: "Versioned split", detail: "Rule plus a saved list of row ids" },
          { label: "Naive baseline", detail: "Constant or simple rule, scored once" },
          { label: "Leakage review", detail: "Every feature checked against prediction time" },
        ],
      },
      {
        type: "tree",
        title: "Where leakage hides",
        root: "Leakage review",
        children: [
          { label: "Target leakage", children: ["Feature only known after the outcome", "Example: first_response_minutes"] },
          { label: "Split leakage", children: ["Same customer in train and test", "Duplicate rows across splits"] },
          { label: "Time leakage", children: ["Future rows used for training", "Rolling stats that peek ahead"] },
          { label: "Preprocessing leakage", children: ["Scaler or encoder fitted on all rows"] },
          { label: "Tuning leakage", children: ["Test set used to pick models or thresholds"] },
        ],
      },
    ],
    keyPoints: [
      "Keep the capstone CPU-first: a few thousand rows of tabular data, scikit-learn and a laptop are enough.",
      "Record the dataset source, version or download date, licence and a file checksum before you start.",
      "The split must copy real use: if the model predicts future cases, split by time, not at random.",
      "A naive baseline, such as always predicting the training positive rate, sets the bar every candidate must clear.",
      "Check each feature with one question: would this value really be known at the moment of prediction?",
    ],
    terms: [
      { term: "Model brief", meaning: "A short document stating the decision, target, users, success metric and limits of the model." },
      { term: "Naive baseline", meaning: "The simplest sensible predictor, such as the majority class, the mean or last week's value." },
      { term: "Versioned split", meaning: "A saved, hashed assignment of each row id to train, validation or test, so it can be rebuilt exactly." },
      { term: "Data leakage", meaning: "Information in training that would not be available at prediction time, which inflates scores." },
      { term: "Prediction time", meaning: "The moment the model is asked for an answer; only data known by then may be used." },
      { term: "Licence", meaning: "The terms that say how a dataset may be used, shared and credited, such as CC BY 4.0." },
    ],
    example: {
      lang: "python",
      code: "import pandas as pd\nfrom sklearn.dummy import DummyClassifier\nfrom sklearn.metrics import average_precision_score\n\ndf = pd.read_csv('data/tickets_v1.csv', parse_dates=['created_at'])\nsplit = pd.read_csv('data/split_v1.csv')\ndf = df.merge(split, on='ticket_id')\ntrain, test = df[df.split == 'train'], df[df.split == 'test']\nX_cols = ['priority', 'channel', 'queue_size', 'agent_tenure_days']\n\nbase = DummyClassifier(strategy='prior').fit(train[X_cols], train.breached)\np = base.predict_proba(test[X_cols])[:, 1]\nprint('train breach rate:', round(train.breached.mean(), 3))\nprint('baseline PR AUC:', round(average_precision_score(test.breached, p), 3))",
      caption: "Score a constant baseline on the frozen split. Its PR AUC equals the test positive rate, which is the bar to beat.",
    },
    pitfalls: [
      "Choosing a random split for a problem where the model will only ever see future data.",
      "Using a dataset scraped from the web with no clear licence, or one that holds personal data you do not need.",
      "Skipping the baseline, then reporting 92 percent accuracy on data where 92 percent of rows are one class.",
    ],
    check: [
      { q: "Why does a constant-probability baseline get a PR AUC equal to the positive rate?", a: "It ranks every row the same, so precision at any recall is just the share of positives in the data." },
      { q: "A column records how many minutes a ticket waited for its first reply. Can you use it to predict SLA breach at creation time?", a: "No. It is only known after the ticket has been handled, so it is target leakage." },
      { q: "What do you save so someone else can rebuild your split exactly?", a: "The split rule, a file mapping each row id to its split, and a checksum of that file and of the raw data." },
    ],
  },

  "ml-project-capstone/ml-capstone-training-and-eval": {
    summary:
      "The second milestone trains several candidate models on the same folds and compares them with the baseline in one table. You pick metrics and a decision threshold that match how the predictions will be used, then break the errors down by slice to find where the model fails. Everything is saved as one reproducible pipeline with its data version, code version and settings.",
    analogy:
      "It is like a fair taste test: every dish gets the same judges, the same plates and the same score sheet, and you note which guests disliked which dish.",
    visuals: [
      {
        type: "compare",
        title: "Three questions, three kinds of metric",
        columns: [
          { title: "Does it rank well?", points: ["PR AUC (average precision)", "ROC AUC", "Threshold-free", "Best for comparing models"] },
          { title: "Is the decision right?", points: ["Precision and recall at a threshold", "Confusion matrix", "Flag rate per day", "Depends on the threshold"] },
          { title: "Can you trust the probability?", points: ["Brier score", "Calibration curve", "Matters when people read the score", "Fix with CalibratedClassifierCV"] },
        ],
      },
      {
        type: "cycle",
        title: "The experiment loop",
        steps: [
          { label: "Change one thing", detail: "Model, feature or setting" },
          { label: "Run the same folds", detail: "Fixed seed and split version" },
          { label: "Log the run", detail: "Params, metrics, artifacts" },
          { label: "Compare to baseline", detail: "Table row with mean and spread" },
          { label: "Keep or drop", detail: "Write down why" },
        ],
      },
    ],
    keyPoints: [
      "Try a small, varied set of candidates: a linear model, a tree ensemble and one boosting model are usually enough.",
      "Use the same cross-validation folds for every model, and report the spread across folds, not just the mean.",
      "Pick the threshold on validation data from a real constraint, such as review capacity or a minimum recall.",
      "Report errors by slice with the row count next to each number; tiny slices give noisy scores.",
      "Save the whole pipeline, preprocessing included, with the library versions, seed, split version and git commit.",
    ],
    terms: [
      { term: "Candidate model", meaning: "A model you train to compare against the baseline and the other candidates." },
      { term: "PR AUC", meaning: "Area under the precision-recall curve; average_precision in scikit-learn. Useful for rare positives." },
      { term: "Decision threshold", meaning: "The probability above which a row is flagged as positive." },
      { term: "Slice", meaning: "A subgroup of rows, such as one channel or priority level, scored on its own." },
      { term: "Brier score", meaning: "The mean squared gap between predicted probabilities and the 0 or 1 outcomes; lower is better." },
      { term: "Pipeline", meaning: "A scikit-learn object chaining preprocessing and the model so they are fitted and saved together." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.model_selection import TimeSeriesSplit, cross_validate\nfrom sklearn.dummy import DummyClassifier\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier\nfrom sklearn.pipeline import make_pipeline\n\ncv = TimeSeriesSplit(n_splits=5)  # train rows are sorted by created_at\nmodels = {'baseline': DummyClassifier(strategy='prior'),\n          'logreg': make_pipeline(prep, LogisticRegression(max_iter=1000)),\n          'forest': make_pipeline(prep, RandomForestClassifier(n_estimators=300, random_state=42)),\n          'hgb': make_pipeline(prep, HistGradientBoostingClassifier(random_state=42))}\nfor name, m in models.items():\n    s = cross_validate(m, X_train, y_train, cv=cv, scoring=['average_precision', 'neg_brier_score'])\n    ap = s['test_average_precision']\n    print(f'{name:9s} PR AUC {ap.mean():.3f} +/- {ap.std():.3f}  Brier {-s[\"test_neg_brier_score\"].mean():.3f}')",
      caption: "Every candidate, baseline included, is scored on the same time-ordered folds. prep is the ColumnTransformer from the preprocessing step.",
    },
    pitfalls: [
      "Tuning the threshold or choosing the winner on the test set, then reporting that same test score as unbiased.",
      "Comparing models on different folds or different random seeds, so the gaps are partly noise.",
      "Saving only the model and rebuilding the preprocessing by hand at serving time.",
    ],
    check: [
      { q: "Why report the standard deviation across folds next to the mean?", a: "It shows how much the score moves with the data; a small gap between two models may be smaller than that spread." },
      { q: "Where should the decision threshold be chosen?", a: "On validation data or inside cross-validation, never on the final test set." },
      { q: "A slice has 12 rows and a recall of 0.5. What should you conclude?", a: "Very little on its own; it is one or two errors. Flag it, gather more data or report a confidence interval." },
    ],
  },

  "ml-project-capstone/ml-capstone-ship-and-monitor": {
    summary:
      "The last milestone turns the saved pipeline into something others can call: a batch scoring job or a small HTTP API with a written inference contract. You add tests that pin the contract and some recorded sample predictions, set monitoring thresholds with named owners, and publish a model card and a rollback plan. The capstone is done when another person could run, check and retire your model without asking you.",
    analogy:
      "It is like handing over a car: the keys are the API, the manual is the model card, the dashboard lights are the monitors and the spare wheel is the rollback plan.",
    visuals: [
      {
        type: "sequence",
        title: "One prediction through the API",
        actors: ["Caller", "API", "Pipeline", "Log store"],
        messages: [
          { from: 0, to: 1, label: "POST /predict with ticket fields" },
          { from: 1, to: 1, label: "Validate types and allowed values" },
          { from: 1, to: 2, label: "predict_proba on one-row frame" },
          { from: 2, to: 1, label: "Probability of breach" },
          { from: 1, to: 3, label: "Inputs, score, model version" },
          { from: 1, to: 0, label: "Probability, flag, model version" },
        ],
      },
      {
        type: "layers",
        title: "What to monitor, from fast to slow",
        layers: [
          { label: "Service health", detail: "Errors, latency, request volume" },
          { label: "Input data", detail: "Schema breaks, missing and unseen values, drift" },
          { label: "Predictions", detail: "Score distribution and daily flag rate" },
          { label: "Outcomes", detail: "Recall and precision once labels arrive" },
          { label: "Business effect", detail: "Breaches avoided, reviewer workload" },
        ],
      },
    ],
    keyPoints: [
      "Choose batch scoring unless a caller truly needs an answer within seconds; batch is simpler to run and to roll back.",
      "Write the inference contract first: field names, types, allowed values, missing-value rules, outputs and the threshold.",
      "Pin behaviour with tests: schema checks, bad-input rejection and recorded sample predictions with a small tolerance.",
      "Every monitor needs a threshold, a check frequency, an owner and an action, or nobody will act on it.",
      "Keep the previous model version deployable, and write down who decides to roll back and how long it takes.",
    ],
    terms: [
      { term: "Inference contract", meaning: "The agreed inputs, outputs, limits and meaning of a model's predictions." },
      { term: "Batch inference", meaning: "Scoring many rows on a schedule and writing the results to a file or table." },
      { term: "Sample predictions", meaning: "Fixed example inputs with their recorded outputs, used as a regression test." },
      { term: "Data drift", meaning: "A change in the input distribution compared with the training data." },
      { term: "Model card", meaning: "A short public document describing a model's purpose, data, evaluation, limits and owners." },
      { term: "Rollback", meaning: "Switching back to the last known good model version when the new one misbehaves." },
    ],
    example: {
      lang: "python",
      code: "import json, sys, joblib, pandas as pd\nMODEL_VERSION = 'sla-hgb-v1'\nFIELDS = ['ticket_id', 'priority', 'channel', 'queue_size', 'agent_tenure_days']\npipe = joblib.load('model/model.joblib')\nthreshold = json.load(open('model/config.json'))['threshold']\ndf = pd.read_csv(sys.argv[1])\nmissing = set(FIELDS) - set(df.columns)\nif missing:\n    sys.exit(f'contract broken, missing columns: {sorted(missing)}')\nout = df[['ticket_id']].copy()\nout['breach_probability'] = pipe.predict_proba(df[FIELDS[1:]])[:, 1].round(3)\nout['flag'] = out.breach_probability >= threshold\nout['model_version'] = MODEL_VERSION\nout.to_csv(sys.argv[2], index=False)\nprint(f'scored {len(out)} rows, flagged {int(out.flag.sum())}')",
      caption: "A batch scoring job: python score.py new_tickets.csv scores.csv. It refuses input that breaks the contract and stamps every row with the model version.",
    },
    pitfalls: [
      "Returning a bare probability with no model version, so nobody can tell which model produced a past decision.",
      "Setting drift alerts with no owner or action, so they fire for weeks and get muted.",
      "Deleting the old model file on deploy, which turns a two-minute rollback into a retraining project.",
    ],
    check: [
      { q: "Why does the response include the model version?", a: "So every logged decision can be traced to the exact model, which you need for audits, debugging and rollback." },
      { q: "Labels for SLA breach arrive days later. What can you monitor in the meantime?", a: "Service health, input drift, missing and unseen values, and the score distribution and flag rate." },
      { q: "Name three sections every model card should have.", a: "Intended use and out-of-scope use, training data and evaluation results including slices, and limitations with owners and contact." },
    ],
  },
};

export default explainers;
