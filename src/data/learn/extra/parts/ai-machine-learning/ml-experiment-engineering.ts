import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ml-experiment-engineering/ml-experiment-tracking": {
    plain: [
      "When you train a model, you make dozens of small choices: which rows to use, how to split them, which columns become features, which settings the model gets and which random seed starts it. Change any one and the score moves. Experiment tracking is the habit of writing all of these down automatically, every time you train.",
      "MLflow is a free, open-source tool for this. Each training attempt becomes a run. A run stores parameters (your settings), metrics (your scores), inputs (the data you used) and artifacts (files such as the saved model or a chart). Runs live inside an experiment, which is just a folder name for related work.",
      "You can run MLflow entirely on your own laptop. A small local server keeps the runs in a SQLite file and a folder of artifacts, and gives you a web page where you can sort runs by score, filter them and put two side by side.",
      "The most useful run is often the dullest one: the naive baseline. That might be predicting the most common class or last week's value. Logging it on the same split means every new model has to prove it is better than doing almost nothing.",
    ],
    deepDive: [
      {
        heading: "Setting up a local tracking server",
        body: "Install MLflow into a virtual environment with pip install mlflow. Then start a server that stores run data in a SQLite database and files in a local folder. The web UI opens at http://127.0.0.1:5000. In your training code, point MLflow at that address with mlflow.set_tracking_uri and choose an experiment with mlflow.set_experiment, which creates it if it does not exist.\n\nIf you skip the server, MLflow writes to a local store in the current folder, which is fine for quick tests but easy to lose or duplicate. A shared server matters as soon as two people, or a laptop and a CI job, train the same model. Everything here is free and runs on a CPU. To clean up, stop the server and delete mlflow.db and the artifact folder.",
        bullets: ["pip install mlflow", "mlflow server --backend-store-uri sqlite:///mlflow.db --port 5000", "mlflow.set_tracking_uri(\"http://127.0.0.1:5000\")", "Stop with Ctrl+C; delete mlflow.db and mlartifacts to reset"],
      },
      {
        heading: "Lineage: recording where the data came from",
        body: "Lineage answers the question: which data and code produced this model? Record four things. The dataset identity: its name, source and a digest, which MLflow computes when you log a dataset with mlflow.log_input. The split: a version label such as v3 and the rule used, for example a time cut-off date or a stratified split with seed 42. The feature set: a version label or the list of column names. The code: the Git commit, which MLflow tags automatically when you run a script inside a Git repository.\n\nWith these, anyone can rebuild the exact training set later. Without them, a model that scored well can only be described as 'something I trained in March'.",
        visual: {
          type: "flow",
          title: "Lineage from raw data to model",
          steps: [
            { label: "Raw data", detail: "Source, licence, extract date" },
            { label: "Cleaned table", detail: "Dataset name and digest" },
            { label: "Split v3", detail: "Rule, cut-off date, seed" },
            { label: "Features v2", detail: "Column list and transforms" },
            { label: "Run", detail: "Params, metrics, Git commit" },
            { label: "Model artifact", detail: "Linked back to the run" },
          ],
        },
      },
      {
        heading: "Seeds and what reproducible really means",
        body: "Many training steps use randomness: shuffling rows, splitting data, initialising weights, picking features in a random forest. Setting random_state=42 in scikit-learn, or seeding NumPy and PyTorch, makes those steps repeat. Log the seed as a parameter.\n\nEven with seeds, results can drift slightly across library versions, operating systems or CPU and GPU hardware, so also log the environment. A stronger habit is to train with three or five different seeds and report the mean and spread. If the candidate beats the baseline by 0.4 points but seed-to-seed spread is 0.6 points, you have not shown a real improvement.",
        bullets: ["Log seed, library versions and Git commit", "Repeat key runs with several seeds", "Report mean and standard deviation, not one lucky number"],
      },
      {
        heading: "Comparing runs fairly",
        body: "A comparison is only fair when the runs share the same evaluation data and metric. In the MLflow UI, filter by the split tag, select the runs and click Compare to see parameters and metrics side by side. In code, mlflow.search_runs returns a pandas DataFrame you can sort and filter.\n\nPut the baseline in the same table. A useful summary has one row per run with the split version, the main metric, the gap to the baseline and the seed spread. Keep the test set out of this loop: choose models on validation scores, then evaluate the single winner on the test set once and log that as a separate, clearly named metric.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The tracked experiment loop",
        steps: [
          { label: "Change one thing", detail: "A feature, a setting or the model type" },
          { label: "Run and log", detail: "Params, data version, seed, metrics" },
          { label: "Compare", detail: "Against baseline on the same split" },
          { label: "Decide", detail: "Keep, drop or try another seed" },
        ],
      },
    ],
    examples: [
      {
        title: "Logging a baseline and a candidate on the same split",
        explanation: "You predict customer churn on a synthetic table. Step 1: log a DummyClassifier that always predicts the majority class; it gets F1 of 0 for the churn class, which is the floor. Step 2: log a logistic regression with the same split tag and seed. Step 3: open the UI, filter on split = v3 and compare. The candidate is worth keeping only if it clearly beats the baseline and the gap is larger than the seed spread.",
        code: {
          lang: "python",
          code: "import mlflow\nfrom sklearn.dummy import DummyClassifier\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.metrics import f1_score\n\nmlflow.set_experiment(\"churn\")\nfor name, model in [(\"baseline\", DummyClassifier(strategy=\"most_frequent\")),\n                    (\"logreg\", LogisticRegression(max_iter=1000, random_state=42))]:\n    with mlflow.start_run(run_name=name):\n        mlflow.set_tags({\"split\": \"v3\", \"features\": \"v2\"})\n        mlflow.log_param(\"seed\", 42)\n        model.fit(X_train, y_train)\n        mlflow.log_metric(\"val_f1\", f1_score(y_val, model.predict(X_val)))",
        },
      },
      {
        title: "Finding the best run with search_runs",
        explanation: "After twenty runs you want the best validation score on split v3 and its gap to the baseline. mlflow.search_runs takes a filter string and returns a DataFrame. Step 1: filter by tag. Step 2: sort by the metric. Step 3: subtract the baseline score. The result is a small table you can paste into a model report.",
        code: {
          lang: "python",
          code: "import mlflow\n\nruns = mlflow.search_runs(\n    experiment_names=[\"churn\"],\n    filter_string=\"tags.split = 'v3'\",\n    order_by=[\"metrics.val_f1 DESC\"],\n)\nbase = runs.loc[runs[\"tags.mlflow.runName\"] == \"baseline\", \"metrics.val_f1\"].iloc[0]\nruns[\"gain\"] = runs[\"metrics.val_f1\"] - base\nprint(runs[[\"tags.mlflow.runName\", \"params.seed\", \"metrics.val_f1\", \"gain\"]].head())",
        },
      },
    ],
    cheatSheet: [
      "Start: mlflow server --backend-store-uri sqlite:///mlflow.db --port 5000",
      "mlflow.set_experiment(\"name\") creates the experiment if it is missing",
      "Params = settings, metrics = numbers that change, artifacts = files, tags = labels",
      "Log data with mlflow.log_input(mlflow.data.from_pandas(df, name=...), context=\"training\")",
      "Always log a naive baseline run on the same split",
      "Compare only runs with the same split tag and metric definition",
      "Use mlflow.search_runs(filter_string=...) to get runs as a DataFrame",
    ],
    quiz: [
      {
        q: "Which of these belongs in an MLflow metric rather than a parameter?",
        options: ["The value of max_depth", "The random seed", "The validation F1 score", "The split version label"],
        answer: 2,
        why: "Metrics are measured results; settings such as max_depth and the seed are parameters.",
      },
      {
        q: "Candidate scores 0.812 and baseline 0.808, but reruns with other seeds vary by 0.01. What should you conclude?",
        options: ["The candidate is clearly better", "The gain is within seed noise, so it is not shown yet", "The baseline is broken", "You should report the best seed only"],
        answer: 1,
        why: "A 0.004 gain is smaller than the seed-to-seed spread, so it may be chance.",
      },
      {
        q: "Why record a dataset digest with each run?",
        options: ["To spot when the data behind two runs is not the same", "To compress the data", "To encrypt the data", "To speed up training"],
        answer: 0,
        why: "A digest is a fingerprint; if it differs, the runs used different data.",
      },
      {
        q: "When should you score the test set during model selection?",
        options: ["After every run", "Whenever validation improves", "Before training, to set a target", "Once, for the final chosen model"],
        answer: 3,
        why: "Repeated looks at the test set turn it into a validation set and inflate the reported score.",
      },
      {
        q: "What does an MLflow experiment group together?",
        options: ["Files inside a single run", "Related runs, such as every attempt at one problem", "Versions of one registered model", "Python packages"],
        answer: 1,
        why: "An experiment is a named container for runs; registered model versions live in the model registry.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Start a local MLflow server and log one run with a parameter, a metric and a tag, then find it in the UI.",
        hint: "Use mlflow server with a SQLite backend, then set the tracking URI in Python.",
        solution: "# terminal\npip install mlflow\nmlflow server --backend-store-uri sqlite:///mlflow.db --port 5000\n# python\nimport mlflow\nmlflow.set_tracking_uri(\"http://127.0.0.1:5000\")\nmlflow.set_experiment(\"practice\")\nwith mlflow.start_run(run_name=\"hello\"):\n    mlflow.log_param(\"seed\", 42)\n    mlflow.log_metric(\"score\", 0.5)\n    mlflow.set_tag(\"split\", \"v1\")\n# open http://127.0.0.1:5000, experiment 'practice'",
      },
      {
        level: "medium",
        task: "Train a RandomForestClassifier with seeds 1 to 5 on the same split, log each as a run, and compute the mean and standard deviation of the validation score.",
        hint: "Loop over seeds, use the same run name prefix, then use search_runs.",
        solution: "import mlflow\nfrom sklearn.ensemble import RandomForestClassifier\nfor s in range(1, 6):\n    with mlflow.start_run(run_name=f\"rf-seed{s}\"):\n        mlflow.set_tag(\"split\", \"v3\"); mlflow.log_param(\"seed\", s)\n        m = RandomForestClassifier(random_state=s).fit(X_train, y_train)\n        mlflow.log_metric(\"val_acc\", m.score(X_val, y_val))\nr = mlflow.search_runs(filter_string=\"tags.split = 'v3'\")\nr = r[r[\"tags.mlflow.runName\"].str.startswith(\"rf-seed\")]\nprint(r[\"metrics.val_acc\"].mean(), r[\"metrics.val_acc\"].std())",
      },
      {
        level: "hard",
        task: "Make every run record full lineage: dataset digest, split rule, feature list file, Git commit and a pip freeze file. Show that two runs on different data versions can be told apart.",
        hint: "Use mlflow.log_input for data, log_dict for the feature list, log_text for the environment. MLflow tags the Git commit when run from a script in a Git repo.",
        solution: "import subprocess, mlflow, mlflow.data\nwith mlflow.start_run(run_name=\"lineage-demo\"):\n    ds = mlflow.data.from_pandas(train_df, name=\"churn-train\", source=\"data/churn_v3.parquet\")\n    mlflow.log_input(ds, context=\"training\")\n    mlflow.log_params({\"split_rule\": \"time cut 2026-06-30\", \"seed\": 42})\n    mlflow.log_dict({\"features\": list(X_train.columns)}, \"features.json\")\n    freeze = subprocess.run([\"pip\", \"freeze\"], capture_output=True, text=True).stdout\n    mlflow.log_text(freeze, \"requirements-frozen.txt\")\n# Repeat with churn_v4: the dataset digest shown in the UI differs,\n# and the source path records which file was used.",
      },
    ],
    faq: [
      { q: "Do I need a cloud account to use MLflow?", a: "No. MLflow is open source and runs locally with a SQLite file and a folder for artifacts. Managed versions exist on some cloud platforms, but they are optional." },
      { q: "What is the difference between a parameter and a tag in MLflow?", a: "A parameter is an input setting of the run, such as a learning rate, and is fixed once logged. A tag is a free label, such as the split version or the purpose of the run, and can be changed later." },
      { q: "Is MLflow the only experiment tracker?", a: "No. Weights and Biases, Neptune, DVC experiments and others do similar work. The habits matter more than the tool: log data versions, seeds, metrics and artifacts every time." },
      { q: "Should I log every notebook experiment?", a: "Log anything whose result might influence a decision. Throwaway checks can stay unlogged, but if you might quote the number later, it needs a run." },
    ],
  },

  "ml-experiment-engineering/ml-model-packaging": {
    plain: [
      "A model in a notebook only works inside that notebook. Packaging is the work that lets the same model run on a server, in a scheduled job or on a colleague's laptop and give the same answers. It has four parts: save everything the model needs, pin the software versions, load files safely and test that nothing changed.",
      "In scikit-learn, the safest unit to save is a Pipeline. A Pipeline chains steps such as filling missing values, turning categories into numbers, scaling and the model itself. When you save the fitted Pipeline, the learned averages, category lists and model weights all travel together.",
      "Saved scikit-learn models are usually pickle or joblib files. These formats are convenient but can run code when they are loaded, so treat them like programs: only load files you built yourself or got from a trusted, checked source. The skops library offers a format you can inspect before loading.",
      "Finally, write a test. Keep a small set of sample inputs and the predictions your evaluated model gave for them. A pytest test reloads the packaged model and checks that it still gives those same predictions. If a library upgrade changes the output, the test fails before your users notice.",
    ],
    deepDive: [
      {
        heading: "Why the whole pipeline must travel together",
        body: "Training-serving skew happens when the model sees different preprocessing in production than it saw in training. A common cause is fitting a StandardScaler or OneHotEncoder in a separate notebook cell and shipping only the estimator. The production code then rebuilds the preprocessing by hand, slightly differently, and accuracy drops with no error message.\n\nA Pipeline, often with a ColumnTransformer for mixed numeric and categorical columns, solves this. You call fit once on the training data and predict once on raw rows. Set handle_unknown=\"ignore\" on OneHotEncoder so unseen categories in production do not crash the service. Save the fitted Pipeline as one artifact, and record its input column names and types next to it.",
        visual: {
          type: "layers",
          title: "Inside a packaged Pipeline",
          layers: [
            { label: "Raw input row", detail: "Columns exactly as the contract names them" },
            { label: "ColumnTransformer", detail: "Imputers and encoders fitted on training data" },
            { label: "Scaler", detail: "Means and standard deviations learned in training" },
            { label: "Estimator", detail: "The trained model weights" },
            { label: "Prediction", detail: "Class, probability or number" },
          ],
        },
      },
      {
        heading: "Pinning dependencies",
        body: "scikit-learn documents that a model saved with one version may not load, or may behave differently, in another. So pin exact versions of Python, scikit-learn, NumPy, SciPy and pandas. A simple way is a requirements.txt with == versions, generated with pip freeze from a clean virtual environment, or a lock file from a tool such as uv or pip-tools.\n\nStore the Python version too, because wheels differ between versions. MLflow helps: mlflow.sklearn.log_model records a requirements file and a conda or virtualenv spec alongside the model. A Docker image goes one step further and freezes the operating system libraries. Use a slim official Python base image and install from the pinned file.",
        bullets: ["Pin with ==, not >=", "Record the Python version", "Rebuild the environment from the lock file in CI", "Upgrade on purpose and rerun the parity test"],
      },
      {
        heading: "Loading artifacts safely",
        body: "Python's pickle module, and joblib which builds on it, can execute arbitrary code during loading. The Python documentation warns never to unpickle data from an untrusted source. In practice, that means model files must come from your own build process or a registry with access control, and you should verify a checksum before loading.\n\nThe skops library stores scikit-learn objects in a format that is not plain pickle. Before loading, skops.io.get_untrusted_types lists any types it does not trust by default, and skops.io.load only loads them if you pass them as trusted. This makes a malicious file much harder to slip through. Whatever format you use, never load a model file uploaded by a user or downloaded from an unknown site.",
        bullets: ["Treat pickle and joblib files as code", "Check a SHA-256 checksum before loading", "Review untrusted types with skops before loading", "Restrict who can write to the model store"],
      },
      {
        heading: "Testing inference parity with pytest",
        body: "Parity means the packaged model returns the same output as the model you evaluated. When you finish evaluation, save 50 to 200 representative input rows, including edge cases such as missing values and rare categories, plus the predictions. Commit both to the repository.\n\nThe test reloads the artifact, predicts on those rows and compares with numpy.testing.assert_allclose. For classes, compare exactly. For probabilities, use a very small tolerance. Add tests for the contract too: a missing required column should raise a clear error, and an unknown category should still produce a prediction. Run these tests in CI and inside the Docker image, so you test what you ship.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Model file formats for scikit-learn",
        columns: [
          { title: "pickle / joblib", points: ["Built in or one small package", "Fast and supports almost any object", "Can run code when loaded", "Only for files from trusted sources"] },
          { title: "skops", points: ["Designed for scikit-learn objects", "Lists unknown types before loading", "You approve types explicitly", "Still needs matching library versions"] },
          { title: "ONNX", points: ["Converts the model to a portable graph", "Runs without Python scikit-learn", "Not every transformer converts", "Needs its own parity test after conversion"] },
        ],
      },
    ],
    examples: [
      {
        title: "Building and saving a mixed-type pipeline",
        explanation: "Your churn data has numeric columns (tenure, monthly_spend) and categorical ones (plan, region). Step 1: build a ColumnTransformer with an imputer and scaler for numbers and a OneHotEncoder for categories. Step 2: chain it with the model in a Pipeline. Step 3: fit on training rows only. Step 4: save the fitted Pipeline with skops and write a SHA-256 checksum next to it.",
        code: {
          lang: "python",
          code: "import hashlib\nimport skops.io as sio\nfrom sklearn.compose import ColumnTransformer\nfrom sklearn.impute import SimpleImputer\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.pipeline import Pipeline, make_pipeline\nfrom sklearn.preprocessing import OneHotEncoder, StandardScaler\n\npre = ColumnTransformer([\n    (\"num\", make_pipeline(SimpleImputer(strategy=\"median\"), StandardScaler()), [\"tenure\", \"monthly_spend\"]),\n    (\"cat\", OneHotEncoder(handle_unknown=\"ignore\"), [\"plan\", \"region\"]),\n])\npipe = Pipeline([(\"pre\", pre), (\"clf\", LogisticRegression(max_iter=1000))]).fit(X_train, y_train)\nsio.dump(pipe, \"artifacts/pipeline.skops\")\nprint(hashlib.sha256(open(\"artifacts/pipeline.skops\", \"rb\").read()).hexdigest())",
        },
      },
      {
        title: "A pinned Docker image that runs the tests",
        explanation: "Step 1: generate requirements.txt with exact versions from your clean environment. Step 2: write a Dockerfile on a slim Python base that copies the requirements first, so the install layer is cached. Step 3: copy the code, artifact and tests. Step 4: build and run pytest inside the container. Evidence: the tests pass inside the image, not only on your laptop. Cleanup: docker image rm churn-model:0.1.0.",
        code: {
          lang: "dockerfile",
          code: "FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY src/ src/\nCOPY artifacts/ artifacts/\nCOPY tests/ tests/\nRUN useradd --create-home appuser\nUSER appuser\nCMD [\"python\", \"-m\", \"pytest\", \"-q\"]\n# docker build -t churn-model:0.1.0 . && docker run --rm churn-model:0.1.0",
        },
      },
    ],
    cheatSheet: [
      "Save the fitted Pipeline, not just the estimator",
      "OneHotEncoder(handle_unknown=\"ignore\") keeps unseen categories from crashing inference",
      "Pin exact versions with ==, and record the Python version",
      "Never load pickle or joblib files from untrusted sources; they can run code",
      "skops.io.get_untrusted_types(file=path) lists types to review before skops.io.load",
      "Parity test: reload artifact, predict on saved inputs, assert_allclose against saved outputs",
      "Run the tests inside the Docker image you will deploy",
    ],
    quiz: [
      {
        q: "A model scores well offline but poorly in production, with no errors. Inputs are scaled in a separate notebook cell. What is the likely cause?",
        options: ["Overfitting to the test set", "Training-serving skew from preprocessing done differently", "The model file is corrupted", "Too few trees"],
        answer: 1,
        why: "If production does not apply the same fitted scaling, the model sees inputs on the wrong scale.",
      },
      {
        q: "Why is joblib.load on a file from an unknown website dangerous?",
        options: ["It may be slow", "It may use too much memory", "Unpickling can execute arbitrary code", "It deletes the file after loading"],
        answer: 2,
        why: "Joblib relies on pickle, which can run code embedded in the file.",
      },
      {
        q: "Which requirement line best supports reproducible model loading?",
        options: ["scikit-learn==1.5.2", "scikit-learn>=1.0", "scikit-learn", "scikit-learn~=1"],
        answer: 0,
        why: "An exact pin installs the same version that saved the model.",
      },
      {
        q: "What should a parity test compare?",
        options: ["Training accuracy and test accuracy", "File size before and after saving", "Two different models", "Reloaded model predictions against saved reference predictions"],
        answer: 3,
        why: "Parity checks that the packaged artifact behaves exactly like the evaluated one.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Wrap a StandardScaler and LogisticRegression in a Pipeline, fit it on the iris dataset and save it with joblib.",
        hint: "Use make_pipeline and load_iris(return_X_y=True).",
        solution: "import joblib\nfrom sklearn.datasets import load_iris\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\n\nX, y = load_iris(return_X_y=True)\npipe = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(X, y)\njoblib.dump(pipe, \"pipeline.joblib\")",
      },
      {
        level: "medium",
        task: "Write a pytest test that reloads your pipeline, predicts on 20 saved rows and checks the classes match saved expected classes.",
        hint: "Save X_sample and expected with numpy.save once, then load them in the test.",
        solution: "# once, after evaluation:\n# np.save(\"tests/X_sample.npy\", X[:20]); np.save(\"tests/expected.npy\", pipe.predict(X[:20]))\nimport joblib, numpy as np\n\ndef test_parity():\n    pipe = joblib.load(\"pipeline.joblib\")\n    X = np.load(\"tests/X_sample.npy\")\n    expected = np.load(\"tests/expected.npy\")\n    np.testing.assert_array_equal(pipe.predict(X), expected)",
      },
      {
        level: "hard",
        task: "Switch to skops: save the pipeline, list untrusted types before loading, load only after review, and add a checksum check that fails the test if the file changed.",
        hint: "Use skops.io.dump, skops.io.get_untrusted_types(file=...) and hashlib.sha256. Store the expected hash in a text file.",
        solution: "import hashlib, skops.io as sio\nPATH = \"artifacts/pipeline.skops\"\n\ndef load_trusted():\n    digest = hashlib.sha256(open(PATH, \"rb\").read()).hexdigest()\n    assert digest == open(\"artifacts/pipeline.sha256\").read().strip(), \"artifact changed\"\n    unknown = sio.get_untrusted_types(file=PATH)\n    print(\"review these types:\", unknown)  # check each before trusting\n    return sio.load(PATH, trusted=unknown)\n\ndef test_loads_and_predicts():\n    assert load_trusted().predict(X_sample).shape[0] == len(X_sample)",
      },
    ],
    faq: [
      { q: "Should I use pickle or joblib for scikit-learn models?", a: "Both work and both carry the same security risk. Joblib handles large NumPy arrays more efficiently. For files that cross team boundaries, consider skops, and in every case load only trusted files." },
      { q: "Can I load a model saved with an older scikit-learn version?", a: "Sometimes, often with a warning, but it is not guaranteed and results may differ. The safe approach is to pin the version used for training or retrain with the new version and rerun your parity tests." },
      { q: "Do I need Docker to package a model?", a: "Not strictly. A pinned virtual environment works for many cases. Docker helps when the model must run the same way on servers, in CI and on other machines, because it also fixes the operating system and Python version." },
    ],
  },

  "ml-experiment-engineering/ml-serving-patterns": {
    plain: [
      "Once a model is packaged, someone has to use its predictions. There are two common ways to deliver them. Batch inference runs the model on a big set of rows at a set time, such as every night, and saves the results in a table. Online inference runs the model the moment a request arrives and sends the answer straight back.",
      "Batch is usually the simpler and cheaper choice. A scheduled job reads the data, loads the model, scores everything and writes the output. If it fails, you rerun it. Online serving needs an always-on service, fast feature lookups, health checks and a plan for when the model is slow or down.",
      "Whichever you choose, write a prediction contract. It says exactly what inputs the model expects, what the output means, which model version answered and what happens when something is wrong. It protects both sides: the model team and the people who use the predictions.",
      "New model versions should not reach everyone at once. A staged release first runs the new model in the background, then gives it a small share of real traffic, and only then switches everyone over. This path covers the decisions; the Invicly FastAPI path covers building the API itself.",
    ],
    deepDive: [
      {
        heading: "Choosing between batch and online",
        body: "Ask three questions. When is the input known? If all the inputs exist before anyone needs the answer, such as last month's usage for a churn score, batch works. If the input only exists at the moment of the request, such as the items in a basket at checkout, you need online. How fresh must the answer be? A score that is one day old is fine for a weekly email but not for blocking a fraudulent card payment. How many entities are there? Scoring ten million customers nightly is cheap in batch, but if only a few thousand are ever looked at, online may waste less work.\n\nA middle option is to precompute in batch and serve the stored results through a fast lookup, which gives online-feeling speed with batch simplicity.",
        visual: {
          type: "tree",
          title: "Picking a serving pattern",
          root: "When is the input known?",
          children: [
            { label: "Before it is needed", children: ["Batch scoring on a schedule", "Store results in a table"] },
            { label: "Before, but read live", children: ["Batch precompute", "Serve via key lookup"] },
            { label: "Only at request time", children: ["Online API", "Set a latency budget", "Plan a fallback"] },
          ],
        },
      },
      {
        heading: "Writing the prediction contract",
        body: "A prediction contract is a short document, plus a schema in code, that both sides agree on. It lists each input field with its type, units and allowed values, and which fields are required. It defines the output: for example churn_probability as a float from 0 to 1, and the threshold that turns it into a yes or no. It includes a model_version field in every response, so you can trace any prediction back to a registered model. It says what happens on bad input, such as a 422 error for a missing field, and what the fallback is when the model fails, such as returning a rule-based score with a flag.\n\nIn a FastAPI service, Pydantic v2 models enforce the input and output schema automatically.",
        bullets: ["Inputs: names, types, units, required or optional", "Output: meaning, range and threshold", "model_version in every response", "Errors and fallback behaviour", "Expected latency and throughput"],
      },
      {
        heading: "Setting a latency budget",
        body: "A latency budget is the total time a caller can wait, split across the steps. Suppose checkout must answer within 150 ms at p95, meaning 95 percent of requests finish in that time. You might allow 20 ms for the network, 40 ms for fetching features from a store, 30 ms for the model and 20 ms for validation and logging, keeping 40 ms spare.\n\nMeasure each part, not just the total. Tree ensembles with thousands of trees, large text models or slow database lookups often break the budget. Fixes include a smaller model, precomputing features, batching several requests together or caching frequent answers. Always set a client timeout and a fallback, so a slow model does not block the checkout.",
        bullets: ["State budgets at p95 or p99, not the average", "Measure network, features, model and overhead separately", "Set timeouts and a fallback answer"],
      },
      {
        heading: "Staged releases",
        body: "A staged release lowers the risk of a new model. In shadow mode, the new model receives a copy of live requests and its predictions are logged but never used. You compare its outputs, latency and errors with the current model. In a canary, a small share of traffic, such as 5 percent, gets the new model's answers while you watch business and service metrics. If the guardrails hold for an agreed period, you increase the share, then switch fully.\n\nFor batch jobs the same idea applies: score with both models, compare distributions and spot-check, then switch the output table. Every stage needs a pre-written rollback: point back to the previous model version and confirm predictions return to normal.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "An online prediction with a fallback",
        actors: ["Checkout app", "Model API", "Feature store", "Model"],
        messages: [
          { from: 0, to: 1, label: "POST /predict with basket id" },
          { from: 1, to: 2, label: "Fetch customer features" },
          { from: 2, to: 1, label: "Features in 30 ms" },
          { from: 1, to: 3, label: "Run pipeline" },
          { from: 3, to: 1, label: "Probability 0.82" },
          { from: 1, to: 0, label: "Score, model_version, or fallback on timeout" },
        ],
      },
    ],
    examples: [
      {
        title: "A nightly batch scoring job",
        explanation: "A subscription company wants a churn score for every customer each morning. Step 1: a scheduler (cron, Airflow or a CI schedule) starts the job at 02:00. Step 2: the job loads the model by its registry alias, so switching versions does not need a code change. Step 3: it scores the snapshot table and writes results with the model version and a run date. Step 4: it checks row counts and the score distribution before publishing. Rollback: point the alias back and rerun.",
        code: {
          lang: "python",
          code: "import datetime as dt\nimport mlflow\nimport pandas as pd\n\nmodel = mlflow.pyfunc.load_model(\"models:/churn@champion\")\ncustomers = pd.read_parquet(\"data/customers_snapshot.parquet\")\nscores = customers[[\"customer_id\"]].copy()\nscores[\"churn_probability\"] = model.predict(customers.drop(columns=[\"customer_id\"]))\nscores[\"model_uri\"] = \"models:/churn@champion\"\nscores[\"scored_on\"] = dt.date.today().isoformat()\nassert len(scores) == len(customers) and scores[\"churn_probability\"].between(0, 1).all()\nscores.to_parquet(f\"out/churn_scores_{dt.date.today()}.parquet\")",
        },
      },
      {
        title: "Writing a contract with Pydantic",
        explanation: "Before building the API, the team agrees on the schema. Step 1: define the request fields with types and limits. Step 2: define the response with the probability, the decision and the model version. Step 3: share the generated JSON schema with the caller team. Any request that breaks the schema is rejected with a clear error instead of producing a silent bad prediction. The FastAPI path shows how to serve this.",
        code: {
          lang: "python",
          code: "from typing import Literal\nfrom pydantic import BaseModel, ConfigDict, Field\n\nclass ChurnRequest(BaseModel):\n    model_config = ConfigDict(extra=\"forbid\")\n    tenure_months: int = Field(ge=0, le=600)\n    monthly_spend: float = Field(ge=0)\n    plan: Literal[\"basic\", \"plus\", \"pro\"]\n\nclass ChurnResponse(BaseModel):\n    churn_probability: float = Field(ge=0, le=1)\n    will_churn: bool\n    model_version: str\n    fallback_used: bool = False\n\nprint(ChurnRequest.model_json_schema())",
        },
      },
    ],
    cheatSheet: [
      "Batch: input known in advance, freshness of hours is fine, cheapest to run",
      "Online: input only exists at request time, needs a latency budget and fallback",
      "Precompute plus lookup gives fast reads with batch simplicity",
      "Contract = inputs, output meaning, model_version, errors, fallback",
      "Budget latency at p95 or p99 and measure each step separately",
      "Release path: shadow, canary (for example 5 percent), full, with rollback ready",
      "Load models by alias, such as models:/churn@champion, so switching needs no code change",
    ],
    quiz: [
      {
        q: "A card payment must be approved or blocked within 200 ms using details of that transaction. Which pattern fits?",
        options: ["Nightly batch", "Weekly batch", "Online inference", "Manual review only"],
        answer: 2,
        why: "The input only exists at request time and the answer is needed immediately.",
      },
      {
        q: "What does p95 latency of 120 ms mean?",
        options: ["Average latency is 120 ms", "95 percent of requests finish within 120 ms", "The fastest 5 percent take 120 ms", "The service is up 95 percent of the time"],
        answer: 1,
        why: "p95 is the 95th percentile of response times.",
      },
      {
        q: "In shadow mode, what happens to the new model's predictions?",
        options: ["They are logged and compared, but not used", "They replace the old model's answers", "They go to 5 percent of users", "They are discarded without logging"],
        answer: 0,
        why: "Shadow mode tests a model on live inputs with no effect on users.",
      },
      {
        q: "Why include model_version in every prediction response?",
        options: ["It makes responses faster", "It is required by HTTP", "It hides the model from callers", "It lets you trace any prediction to the exact model that made it"],
        answer: 3,
        why: "Tracing predictions to versions is essential for debugging, audits and rollback.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each case, choose batch or online and give one reason: weekly product recommendations email, spam filter for incoming email, monthly credit limit review, live delivery time estimate in an app.",
        hint: "Ask when the input is known and how fresh the answer must be.",
        solution: "Weekly email: batch, inputs known and the email is scheduled.\nSpam filter: online, each email must be scored as it arrives.\nMonthly credit review: batch, runs on a fixed date over all accounts.\nDelivery estimate: online, depends on the live order and traffic.",
      },
      {
        level: "medium",
        task: "Write a latency budget for a 150 ms p95 product-ranking API with network, feature lookup, model and logging steps. Leave headroom and name one fallback.",
        hint: "Keep 20 to 30 percent spare for spikes.",
        solution: "Total target: 150 ms at p95\nNetwork in and out: 20 ms\nFeature lookup: 35 ms\nModel scoring: 30 ms\nValidation and logging: 15 ms\nHeadroom: 50 ms (about 33 percent)\nTimeout at 140 ms; fallback: return the list sorted by popularity\nand set fallback_used = true in the response.",
      },
      {
        level: "hard",
        task: "Write a staged release plan for replacing a churn model served online: stages, traffic share, duration, guardrail metrics and rollback steps.",
        hint: "Include service metrics (errors, latency) and model metrics (score distribution, agreement with the old model).",
        solution: "1 Shadow, 0% user impact, 7 days: log both outputs; check p95 latency,\n  error rate, score distribution and agreement with the current model.\n2 Canary, 5% of traffic, 7 days: guardrails are error rate under 0.5%,\n  p95 under budget, no drop in retention-offer acceptance.\n3 Ramp to 25%, then 100%, 3 days each, same guardrails.\nRollback: move the champion alias back to the previous version,\nconfirm model_version in responses, compare scores to last week,\nand record the incident and cause.",
      },
    ],
    faq: [
      { q: "Is online inference always better because it is real-time?", a: "No. It costs more to build and run and has more ways to fail. If predictions can be computed in advance, batch is usually the better choice." },
      { q: "Can MLflow serve models?", a: "Yes. The mlflow models serve command starts a local REST server for a logged model, which is useful for testing. Many teams still wrap the model in their own FastAPI service for control over the contract, auth and logging." },
      { q: "What is the difference between a canary and an A/B test?", a: "A canary is a safety check that a new version does no harm before full rollout. An A/B test is an experiment designed to measure which version is better, with planned sample sizes and statistics." },
    ],
  },
};

export default extra;
