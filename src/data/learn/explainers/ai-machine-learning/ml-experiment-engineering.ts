import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-experiment-engineering/ml-experiment-tracking": {
    summary:
      "Experiment tracking means recording everything that produced a model: the data version, the split, the features, the parameters, the random seed, the metrics and the saved files. MLflow is a free, open-source tracker that stores each training attempt as a run you can search and compare. Without it, a good result from last week is often impossible to reproduce or explain.",
    analogy: "A run is a lab notebook page: if the recipe, ingredients and oven temperature are not written down, nobody can bake the same cake again.",
    visuals: [
      {
        type: "tree",
        title: "What one MLflow run records",
        root: "Run",
        children: [
          { label: "Parameters", children: ["Model settings such as max_depth", "Random seed", "Feature list version"] },
          { label: "Metrics", children: ["Validation score", "Baseline score", "Training time"] },
          { label: "Inputs", children: ["Dataset name and digest", "Split version and context"] },
          { label: "Artifacts", children: ["Saved pipeline", "Plots and reports", "Environment file"] },
          { label: "Tags", children: ["Git commit", "Author", "Purpose of the run"] },
        ],
      },
    ],
    keyPoints: [
      "Log the data version and split, not only the model settings; most surprises come from the data.",
      "Fix and log the random seed so a rerun gives the same numbers.",
      "Always log the naive baseline as its own run so every candidate has something to beat.",
      "Store the trained pipeline and evaluation plots as artifacts of the run that made them.",
      "Compare runs on the same split and metric; a different test set makes the comparison meaningless.",
    ],
    terms: [
      { term: "Run", meaning: "One recorded execution of training or evaluation code." },
      { term: "Experiment", meaning: "A named group of related runs, such as all churn model attempts." },
      { term: "Artifact", meaning: "A file saved with a run: a model, a plot, a report or a data sample." },
      { term: "Lineage", meaning: "The chain from raw data and code to the trained model." },
      { term: "Tracking server", meaning: "The service that stores runs and shows them in the MLflow web UI." },
      { term: "Dataset digest", meaning: "A short fingerprint of the data, so you can tell if it changed." },
    ],
    example: {
      lang: "python",
      code: "import mlflow\nimport mlflow.data\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.metrics import f1_score\n\nmlflow.set_tracking_uri(\"http://127.0.0.1:5000\")\nmlflow.set_experiment(\"churn\")\nwith mlflow.start_run(run_name=\"logreg-c1\"):\n    mlflow.log_params({\"C\": 1.0, \"seed\": 42, \"split\": \"v3\"})\n    mlflow.log_input(mlflow.data.from_pandas(train_df, name=\"churn-train-v3\"), context=\"training\")\n    model = LogisticRegression(C=1.0, random_state=42).fit(X_train, y_train)\n    mlflow.log_metric(\"val_f1\", f1_score(y_val, model.predict(X_val)))\n    mlflow.sklearn.log_model(model, name=\"model\")",
      caption: "One run that logs parameters, the training data, a metric and the model.",
    },
    pitfalls: [
      "Logging metrics but not the data version, so two runs look comparable when they used different rows.",
      "Tuning on the test set and logging that score as if it were an honest estimate.",
      "Leaving the seed unset, so a rerun differs and you cannot tell noise from a real gain.",
    ],
    check: [
      { q: "Why log a naive baseline as a run?", a: "It gives every candidate a fixed score to beat on the same split, so you can see whether the model adds real value." },
      { q: "Two runs differ in score. What must match before you compare them?", a: "The dataset version, the split and the metric definition; otherwise the difference may come from the data, not the model." },
    ],
  },

  "ml-experiment-engineering/ml-model-packaging": {
    summary:
      "Packaging turns a trained model into something another machine can load and trust. In scikit-learn that means saving the whole Pipeline, preprocessing included, pinning the library versions, and loading files only from sources you control. A pytest test then proves the packaged model gives the same predictions as the one you evaluated.",
    analogy: "Shipping only the model without its preprocessing is like sending a cake recipe that skips the step where you weigh the flour.",
    visuals: [
      {
        type: "flow",
        title: "From notebook model to tested package",
        steps: [
          { label: "Build Pipeline", detail: "Imputer, encoder, scaler and model in one object" },
          { label: "Fit and evaluate", detail: "Record metrics and save sample predictions" },
          { label: "Save artifact", detail: "skops or joblib file plus pinned requirements" },
          { label: "Parity test", detail: "pytest reloads it and compares predictions" },
          { label: "Docker image", detail: "Same Python and libraries everywhere" },
        ],
      },
    ],
    keyPoints: [
      "Save the full Pipeline so the same preprocessing runs at training and prediction time.",
      "Pin exact versions of Python, scikit-learn, NumPy and pandas; pickled models often break across versions.",
      "Pickle and joblib files can run arbitrary code when loaded, so load them only from trusted, checked sources.",
      "An inference parity test compares predictions of the reloaded artifact with saved reference predictions.",
      "A Docker image freezes the operating system and Python version as well as the libraries.",
    ],
    terms: [
      { term: "Pipeline", meaning: "A scikit-learn object that chains preprocessing steps and a final estimator." },
      { term: "Serialization", meaning: "Turning an in-memory object into a file you can store and reload." },
      { term: "Pinning", meaning: "Fixing exact package versions, for example scikit-learn==1.5.2." },
      { term: "Inference parity", meaning: "The packaged model returns the same outputs as the evaluated model for the same inputs." },
      { term: "skops", meaning: "A library that saves scikit-learn models in a format you can inspect before loading." },
    ],
    example: {
      lang: "python",
      code: "# test_parity.py\nimport joblib\nimport numpy as np\nimport pandas as pd\n\ndef test_reloaded_pipeline_matches_reference():\n    pipe = joblib.load(\"artifacts/pipeline.joblib\")  # trusted file we built\n    X = pd.read_csv(\"tests/sample_inputs.csv\")\n    expected = np.load(\"tests/expected_proba.npy\")\n    got = pipe.predict_proba(X)[:, 1]\n    np.testing.assert_allclose(got, expected, rtol=0, atol=1e-9)",
      caption: "Run with: pytest -q",
    },
    pitfalls: [
      "Fitting the scaler in a notebook cell and shipping only the model, so production inputs are never scaled.",
      "Loading a pickle downloaded from the internet, which can run any code on your machine.",
      "Writing requirements without versions, so next month's install pulls a newer scikit-learn that cannot read the file.",
    ],
    check: [
      { q: "Why save the Pipeline instead of the fitted estimator alone?", a: "The estimator expects inputs already imputed, encoded and scaled; the Pipeline carries those fitted steps with it." },
      { q: "What does an inference parity test compare?", a: "Predictions from the reloaded artifact against reference predictions saved when the model was evaluated, on the same sample inputs." },
      { q: "Why is loading an unknown joblib file risky?", a: "Joblib uses pickle, and unpickling can execute arbitrary code." },
    ],
  },

  "ml-experiment-engineering/ml-serving-patterns": {
    summary:
      "There are two main ways to serve a model. Batch inference scores many rows on a schedule and stores the results; online inference answers one request at a time through an API, usually within a strict time limit. The right choice depends on how fresh a prediction must be, and either way you need a written prediction contract and a staged release plan.",
    analogy: "Batch is printing tomorrow's newspaper overnight; online is answering the phone when a customer calls.",
    visuals: [
      {
        type: "compare",
        title: "Batch versus online inference",
        columns: [
          { title: "Batch", points: ["Runs on a schedule, such as nightly", "Scores millions of rows at once", "Results stored in a table or file", "Minutes or hours of delay are fine", "Easy to retry and audit"] },
          { title: "Online", points: ["Runs per request through an API", "Scores one or a few rows", "Answer returned to the caller", "Needs a latency budget, often under 100 ms", "Needs scaling, health checks and fallbacks"] },
        ],
      },
    ],
    keyPoints: [
      "Choose batch when predictions can be computed before they are needed; it is simpler and cheaper.",
      "Choose online when the input only exists at request time, such as a basket being checked out.",
      "A prediction contract fixes the input schema, output meaning, units, model version field and error behaviour.",
      "A latency budget splits the allowed response time between network, feature lookup, model and overhead.",
      "Release in stages: shadow, then a small canary share, then everyone, with a tested rollback.",
    ],
    terms: [
      { term: "Batch inference", meaning: "Scoring a large set of rows on a schedule and saving the outputs." },
      { term: "Online inference", meaning: "Scoring requests one at a time as they arrive, usually over HTTP." },
      { term: "Prediction contract", meaning: "The agreed input and output format and behaviour of a model service." },
      { term: "Latency budget", meaning: "The maximum time each part of a request may take, usually stated at p95 or p99." },
      { term: "p95 latency", meaning: "The time under which 95 percent of requests finish." },
      { term: "Canary release", meaning: "Sending a small share of live traffic to a new version before everyone." },
    ],
    pitfalls: [
      "Building a real-time API for predictions that nobody needs until tomorrow morning.",
      "Leaving the contract implicit, so a renamed column silently turns into missing values.",
      "Measuring average latency only; slow tail requests are what users notice.",
    ],
    check: [
      { q: "A bank emails offers each Monday based on last week's data. Batch or online?", a: "Batch: the inputs are known in advance and nobody waits for a live answer." },
      { q: "Name three things a prediction contract should state.", a: "The input fields and types, what the output means (for example a probability from 0 to 1), and the model version and error behaviour." },
    ],
  },
};

export default explainers;
