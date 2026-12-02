import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const SK = "https://scikit-learn.org/stable";
const PT = "https://docs.pytorch.org";
const MLF = "https://mlflow.org/docs/latest/ml";

const path: LearningPath = {
  slug: "ai-machine-learning",
  title: "AI and Machine Learning with Python",
  tagline: "Frame, train, evaluate and ship models you built yourself.",
  description:
    "Go from a naive baseline in a notebook to a tested, tracked and monitored model: data preparation, classical supervised and unsupervised learning, honest evaluation, PyTorch, foundation model adaptation, reproducible experiments, serving and production monitoring. Modules 1–2 are beginner ML and maths, modules 3–6 are intermediate modelling, and modules 7–11 cover advanced model development, operations and a capstone. You need Python, basic algebra and Git; the statistics and linear algebra are taught as you go. Python from Zero and SQL & PostgreSQL cover the prerequisites, and AI Engineering with Python is the companion path for RAG and LLM applications. Everything runs on a CPU with free, local tools; GPUs and cloud hardware are optional.",
  level: "Intermediate → Advanced",
  category: "Data & AI",
  icon: "brain",
  outcomes: [
    "Frame an ML problem with a clear target, prediction-time features and a naive baseline",
    "Prepare versioned data and create defensible, leakage-free splits",
    "Train and compare classical and neural models with task-appropriate metrics",
    "Measure uncertainty, analyse errors by slice and document limitations in a model card",
    "Package a reproducible pipeline behind a batch or API prediction interface",
    "Define monitoring, retraining and rollback rules for a model in production",
  ],
  tools: ["Jupyter", "Python", "NumPy", "pandas", "Matplotlib", "scikit-learn", "PyTorch", "MLflow", "pytest", "Docker"],
  modules: [
    {
      key: "ml-orientation",
      title: "Problem framing and the first baseline",
      summary: "Beginner. What ML is and is not, how to define data and labels, and a first reproducible notebook with a baseline. Prerequisites: Python, basic algebra and Git.",
      links: [L("Invicly: Python from Zero", "/learn/paths/python-from-zero/"), L("Invicly: SQL & PostgreSQL", "/learn/paths/sql-postgresql/"), L("scikit-learn user guide", `${SK}/user_guide.html`)],
      topics: [
        { key: "ml-problem-types", title: "AI, machine learning and deep learning: choose the right problem type", hours: 2, goal: "Classify a business question as supervised, unsupervised or not an ML problem, and state a baseline and success measure for it.", subtopics: ["Separate AI, ML, deep learning and generative AI", "Compare supervised and unsupervised tasks", "Consider rules and heuristics as baselines", "Pick a practical success measure"], links: [L("Google Machine Learning Crash Course", "https://developers.google.com/machine-learning/crash-course"), L("scikit-learn: supervised learning", `${SK}/supervised_learning.html`)] },
        { key: "ml-data-and-labels", title: "Features, targets and labels for a machine learning dataset", hours: 2.5, goal: "Write a data definition that names the unit of observation, target, features, provenance and what is known at prediction time.", subtopics: ["Define the unit of observation", "Choose the target and its label source", "Record data provenance", "Judge label quality", "List what is known at prediction time"], links: [L("Google: datasets and labels", "https://developers.google.com/machine-learning/crash-course/overfitting"), L("pandas: getting started", "https://pandas.pydata.org/docs/getting_started/index.html")] },
        { key: "ml-first-notebook", title: "Your first reproducible ML notebook with a naive baseline", hours: 3, goal: "Load and profile a small dataset in a pinned Jupyter environment and show a trained model beating a dummy baseline.", subtopics: ["Create a venv and pin packages", "Load and profile a dataset with pandas", "Fix random seeds", "Fit a DummyClassifier baseline", "Compare it with a simple trained model"], links: [L("Jupyter documentation", "https://docs.jupyter.org/en/latest/"), L("scikit-learn: dummy estimators", `${SK}/modules/model_evaluation.html#dummy-estimators`), L("scikit-learn: getting started", `${SK}/getting_started.html`)] },
      ],
    },
    {
      key: "ml-math-data",
      title: "Useful maths and trustworthy datasets",
      summary: "Beginner. The linear algebra, statistics and optimisation behind models, and preprocessing pipelines that fit on training data only.",
      links: [L("NumPy documentation", "https://numpy.org/doc/stable/"), L("pandas documentation", "https://pandas.pydata.org/docs/")],
      topics: [
        { key: "ml-linear-algebra", title: "Linear algebra for machine learning with NumPy", hours: 3, goal: "Compute dot products, norms and matrix-vector predictions in NumPy and explain each array shape against a feature table.", subtopics: ["Represent rows and features as vectors", "Multiply matrices and check shapes", "Compute dot products and norms", "Use broadcasting safely", "Turn weights and features into predictions"], links: [L("NumPy: absolute beginners", "https://numpy.org/doc/stable/user/absolute_beginners.html"), L("NumPy: linear algebra", "https://numpy.org/doc/stable/reference/routines.linalg.html")] },
        { key: "ml-stats-probability", title: "Statistics and probability for machine learning in Python", hours: 3.5, goal: "Compute distributions, sample variance, conditional probabilities and correlations on small examples and explain the uncertainty in each.", subtopics: ["Simulate distributions and samples", "Compute mean, variance and standard error", "Work through conditional probability", "Separate correlation from causation", "Bootstrap a confidence interval"], links: [L("NumPy: random sampling", "https://numpy.org/doc/stable/reference/random/index.html"), L("SciPy: statistics", "https://docs.scipy.org/doc/scipy/reference/stats.html")] },
        { key: "ml-loss-gradient", title: "Loss functions, gradient descent and regularisation explained", hours: 3, goal: "Implement gradient descent on a 1D loss, plot train and validation curves, and show how regularisation changes them.", subtopics: ["Define a loss function", "Derive and step along the gradient", "Choose a learning rate", "Add L1 and L2 regularisation", "Plot train and validation loss"], links: [L("scikit-learn: stochastic gradient descent", `${SK}/modules/sgd.html`), L("Matplotlib user guide", "https://matplotlib.org/stable/users/index.html")] },
        { key: "ml-data-preprocessing", title: "Data preprocessing with scikit-learn pipelines", hours: 3.5, goal: "Build a ColumnTransformer pipeline that imputes, encodes and scales features while fitting only on the training split.", subtopics: ["Impute missing values", "Encode categorical features", "Scale numeric features", "Handle outliers deliberately", "Fit transforms on training data only"], links: [L("scikit-learn: preprocessing", `${SK}/modules/preprocessing.html`), L("scikit-learn: pipelines and composite estimators", `${SK}/modules/compose.html`), L("scikit-learn: imputation", `${SK}/modules/impute.html`)] },
      ],
    },
    {
      key: "ml-regression-classification",
      title: "Train supervised models",
      summary: "Intermediate. Regression and classification models, decision thresholds, and tree ensembles compared on the same data.",
      links: [L("scikit-learn: supervised learning", `${SK}/supervised_learning.html`)],
      topics: [
        { key: "ml-regression-baseline", title: "Linear, ridge and lasso regression compared", hours: 3, goal: "Fit linear, ridge and lasso models, interpret their coefficients and residuals, and compare them by MAE and RMSE.", subtopics: ["Fit ordinary least squares", "Add ridge and lasso penalties", "See why scaling changes coefficients", "Read residual plots", "Compare MAE and RMSE"], links: [L("scikit-learn: linear models", `${SK}/modules/linear_model.html`), L("scikit-learn: regression metrics", `${SK}/modules/model_evaluation.html#regression-metrics`)] },
        { key: "ml-classification-models", title: "Logistic regression, k-NN and decision trees for classification", hours: 3.5, goal: "Train three classifiers, read their predicted probabilities and choose a decision threshold that fits the task.", subtopics: ["Fit logistic regression", "Fit k-nearest neighbours with scaling", "Fit a decision tree", "Read predicted probabilities", "Tune the decision threshold"], links: [L("scikit-learn: nearest neighbours", `${SK}/modules/neighbors.html`), L("scikit-learn: decision trees", `${SK}/modules/tree.html`), L("scikit-learn: tuning the decision threshold", `${SK}/modules/classification_threshold.html`)] },
        { key: "ml-trees-ensembles", title: "Random forests and gradient boosting in scikit-learn", hours: 3.5, goal: "Compare a single tree, a random forest and gradient boosting on bias, variance, compute cost and interpretability.", subtopics: ["Grow and prune a decision tree", "Bag trees into a random forest", "Boost with HistGradientBoosting", "Compare bias, variance and compute", "Inspect feature importance carefully"], links: [L("scikit-learn: ensemble methods", `${SK}/modules/ensemble.html`), L("scikit-learn: permutation importance", `${SK}/modules/permutation_importance.html`)] },
      ],
    },
    {
      key: "ml-model-evaluation",
      title: "Trust the score",
      summary: "Intermediate. Splits that match how the model will be used, leakage checks, classification metrics and a repeatable error-analysis loop.",
      links: [L("scikit-learn: common pitfalls", `${SK}/common_pitfalls.html`)],
      topics: [
        { key: "ml-splitting-leakage", title: "Train-test splits, cross-validation and data leakage", hours: 3.5, goal: "Choose stratified, grouped or temporal splits, tune with cross-validation and keep a held-out test set free of leakage.", subtopics: ["Pick stratified, grouped or time splits", "Run cross-validation", "Tune hyperparameters with search", "Check for target and train-test leakage", "Touch the test set once"], links: [L("scikit-learn: cross-validation", `${SK}/modules/cross_validation.html`), L("scikit-learn: tuning hyperparameters", `${SK}/modules/grid_search.html`), L("scikit-learn: common pitfalls", `${SK}/common_pitfalls.html`)] },
        { key: "ml-metrics-classification", title: "Precision, recall, ROC-AUC and calibration on imbalanced data", hours: 3.5, goal: "Evaluate an imbalanced classifier with a confusion matrix, PR and ROC curves and calibration, then set a threshold from business costs.", subtopics: ["Read a confusion matrix", "Compute precision, recall and F1", "Compare ROC-AUC and PR-AUC", "Check calibration", "Set a threshold from costs"], links: [L("scikit-learn: model evaluation", `${SK}/modules/model_evaluation.html`), L("scikit-learn: probability calibration", `${SK}/modules/calibration.html`)] },
        { key: "ml-error-analysis", title: "Error analysis for machine learning models", hours: 3, goal: "Run an error-analysis loop that compares slices, bootstraps uncertainty, flags label mistakes and records data limitations.", subtopics: ["Compare metrics by slice", "Bootstrap metric uncertainty", "Inspect likely label errors", "Write an evaluation rubric", "Record data limitations"], links: [L("Google: fairness and evaluation", "https://developers.google.com/machine-learning/crash-course/fairness"), L("pandas: group by", "https://pandas.pydata.org/docs/user_guide/groupby.html")] },
      ],
    },
    {
      key: "ml-unsupervised",
      title: "Structure and anomalies",
      summary: "Intermediate. Clustering, dimensionality reduction and anomaly scoring, with honest limits on what the scores mean.",
      links: [L("scikit-learn: unsupervised learning", `${SK}/unsupervised_learning.html`)],
      topics: [
        { key: "ml-clustering", title: "K-means and DBSCAN clustering in Python", hours: 3, goal: "Cluster scaled data with k-means and DBSCAN, test cluster stability and explain what silhouette scores do not tell you.", subtopics: ["Scale features before clustering", "Fit k-means and choose k", "Fit DBSCAN and tune eps", "Test cluster stability", "Know the limits of cluster scores"], links: [L("scikit-learn: clustering", `${SK}/modules/clustering.html`)] },
        { key: "ml-dimensionality-reduction", title: "PCA and visual projections without over-reading them", hours: 2.5, goal: "Apply PCA and a 2D projection, read explained variance, and test whether reduced features help a downstream model.", subtopics: ["Fit PCA on scaled data", "Read explained variance", "Draw 2D projections carefully", "Test downstream performance", "Avoid over-reading t-SNE plots"], links: [L("scikit-learn: decomposition (PCA)", `${SK}/modules/decomposition.html`), L("scikit-learn: manifold learning", `${SK}/modules/manifold.html`)] },
        { key: "ml-anomaly-scoring", title: "Anomaly detection with thresholds and isolation forests", hours: 3, goal: "Compare z-score thresholds and an isolation forest on synthetic data and estimate the false alert rate each produces.", subtopics: ["Generate synthetic anomalies", "Set statistical thresholds", "Fit an isolation forest", "Estimate false alerts", "Plan for alert feedback loops"], links: [L("scikit-learn: novelty and outlier detection", `${SK}/modules/outlier_detection.html`)] },
      ],
    },
    {
      key: "ml-specialised-workloads",
      title: "Time and ranking",
      summary: "Intermediate. Forecasting with rolling backtests and recommendation systems evaluated with ranking metrics.",
      links: [L("statsmodels: time series analysis", "https://www.statsmodels.org/stable/tsa.html")],
      topics: [
        { key: "ml-time-series-forecasting", title: "Time series forecasting with lag features and backtests", hours: 4, goal: "Forecast a seasonal series with lag features, beat a seasonal naive baseline in a rolling backtest and report a forecast interval.", subtopics: ["Spot trend and seasonality", "Build lag and rolling features", "Start from naive and seasonal baselines", "Run a rolling-origin backtest", "Report forecast intervals"], links: [L("scikit-learn: time series split", `${SK}/modules/cross_validation.html#time-series-split`), L("statsmodels: time series analysis", "https://www.statsmodels.org/stable/tsa.html"), L("pandas: time series", "https://pandas.pydata.org/docs/user_guide/timeseries.html")] },
        { key: "ml-recommenders", title: "Build a simple recommender and measure it with recall@k and NDCG", hours: 3.5, goal: "Build collaborative and content-based recommenders, handle cold start and compare them with recall@k and NDCG.", subtopics: ["Build a user-item matrix", "Try collaborative filtering", "Try content-based similarity", "Handle cold start", "Measure recall@k and NDCG"], links: [L("Google: recommendation systems course", "https://developers.google.com/machine-learning/recommendation"), L("scikit-learn: ndcg_score", `${SK}/modules/generated/sklearn.metrics.ndcg_score.html`)] },
      ],
    },
    {
      key: "ml-deep-learning",
      title: "PyTorch from tensors to training",
      summary: "Advanced. A CPU-friendly PyTorch training loop, generalisation controls, convolutional models with transfer learning, and transformer foundations.",
      links: [L("PyTorch tutorials", `${PT}/tutorials/`)],
      topics: [
        { key: "ml-pytorch-training-loop", title: "Write a PyTorch training loop from scratch", hours: 4, goal: "Train a small network on a CPU with tensors, a DataLoader, a forward pass, a loss, autograd and an optimiser.", subtopics: ["Create and reshape tensors", "Load batches with Dataset and DataLoader", "Define a model with nn.Module", "Compute loss and call backward", "Step the optimiser and evaluate"], links: [L("PyTorch: learn the basics", `${PT}/tutorials/beginner/basics/intro.html`), L("PyTorch: optimising model parameters", `${PT}/tutorials/beginner/basics/optimization_tutorial.html`)] },
        { key: "ml-deep-generalisation", title: "Early stopping, checkpoints and reproducible PyTorch runs", hours: 3.5, goal: "Use validation curves, regularisation, learning-rate choices, early stopping and checkpoints to produce a repeatable training run.", subtopics: ["Read validation curves", "Add dropout and weight decay", "Tune the learning rate", "Stop early and save checkpoints", "Seed runs for reproducibility"], links: [L("PyTorch: saving and loading models", `${PT}/tutorials/beginner/saving_loading_models.html`), L("PyTorch: reproducibility", `${PT}/docs/stable/notes/randomness.html`)] },
        { key: "ml-cnn-transfer-learning", title: "Convolutional networks and transfer learning in PyTorch", hours: 4.5, goal: "Compare a dense and a convolutional model on an image task, then fine-tune a pretrained model with augmentation and evaluate on distinct data.", subtopics: ["Compare dense and convolutional layers", "Augment training images", "Fine-tune a pretrained backbone", "Evaluate on genuinely distinct data", "Run on CPU or optional GPU"], links: [L("PyTorch: transfer learning tutorial", `${PT}/tutorials/beginner/transfer_learning_tutorial.html`), L("torchvision: transforms", `${PT}/vision/stable/transforms.html`)] },
        { key: "ml-transformer-foundations", title: "Embeddings, attention and transformer blocks explained", hours: 4, goal: "Explain tokenisation, embeddings, attention and a transformer block, and choose between pretrained use, fine-tuning and inference-only use.", subtopics: ["Tokenise text into IDs", "Map tokens to embeddings", "Compute scaled dot-product attention", "Stack transformer blocks", "Compare pretrained use and fine-tuning"], links: [L("Hugging Face LLM course", "https://huggingface.co/learn/llm-course/chapter1/1"), L("PyTorch: nn.Transformer", `${PT}/docs/stable/generated/torch.nn.Transformer.html`)] },
      ],
    },
    {
      key: "ml-generative-fundamentals",
      title: "Foundation models and adaptation",
      summary: "Advanced. How language models generate text, how to choose an adaptation method, and how to use them responsibly.",
      links: [L("Invicly: AI Engineering with Python", "/learn/paths/ai-engineering-python/"), L("Invicly: Generative AI, Agentic AI and RAG", "/learn/paths/generative-agentic-ai-rag/")],
      topics: [
        { key: "ml-generation-mechanics", title: "How language models generate text: sampling and temperature", hours: 3, goal: "Run autoregressive generation with different temperatures and sampling settings and explain why models produce unsupported claims.", subtopics: ["Follow autoregressive decoding", "Compare greedy, top-k and top-p sampling", "Adjust temperature", "Work within the context window", "Explain unsupported claims"], links: [L("Hugging Face: generation strategies", "https://huggingface.co/docs/transformers/main/en/generation_strategies")] },
        { key: "ml-adaptation-decisions", title: "Prompting, retrieval or fine-tuning: choosing how to adapt a model", hours: 3.5, goal: "Choose between prompting, retrieval, full fine-tuning and LoRA for a task using cost, data rights and evaluation needs, with a small local demo.", subtopics: ["Compare prompting and retrieval", "Know when fine-tuning pays off", "Try parameter-efficient LoRA locally", "Check data rights and licences", "Plan the evaluation first"], links: [L("Hugging Face PEFT", "https://huggingface.co/docs/peft/index"), L("Hugging Face: fine-tuning", "https://huggingface.co/docs/transformers/main/en/training")] },
        { key: "ml-ai-responsibility", title: "Responsible machine learning: privacy, fairness and model cards", hours: 3, goal: "Assess a model for privacy, fairness, reliability and licensing risks and write a model card with limitations and fallbacks.", subtopics: ["Check privacy and personal data", "Measure fairness across groups", "Verify dataset and model licences", "Write a model card", "Design human review and fallbacks"], links: [L("Hugging Face: model cards", "https://huggingface.co/docs/hub/model-cards"), L("NIST AI Risk Management Framework", "https://www.nist.gov/itl/ai-risk-management-framework"), L("Fairlearn user guide", "https://fairlearn.org/main/user_guide/index.html")] },
      ],
    },
    {
      key: "ml-experiment-engineering",
      title: "Reproducible development",
      summary: "Advanced. Track experiments, package and test the full pipeline, and choose between batch and online serving.",
      links: [L("MLflow documentation", "https://mlflow.org/docs/latest/"), L("Invicly: FastAPI with Python for AI Backends", "/learn/paths/fastapi-python-ai-backend/")],
      topics: [
        { key: "ml-experiment-tracking", title: "Experiment tracking with MLflow: runs, metrics and lineage", hours: 3, goal: "Log dataset lineage, split, features, parameters, seeds, metrics and artifacts to MLflow and compare two runs against a baseline.", subtopics: ["Start a local tracking server", "Log parameters, seeds and metrics", "Record dataset and split versions", "Store artifacts with each run", "Compare runs against the baseline"], links: [L("MLflow tracking", `${MLF}/tracking/`), L("MLflow documentation", "https://mlflow.org/docs/latest/")] },
        { key: "ml-model-packaging", title: "Package and test a scikit-learn model pipeline", hours: 3.5, goal: "Version the full preprocessing and model pipeline, pin dependencies, load artifacts safely and prove inference parity with pytest.", subtopics: ["Save the whole pipeline, not just the model", "Pin dependencies", "Load artifacts only from trusted sources", "Test inference parity with pytest", "Build a Docker image"], links: [L("scikit-learn: model persistence", `${SK}/model_persistence.html`), L("MLflow models", `${MLF}/model/`), L("pytest: get started", "https://docs.pytest.org/en/stable/getting-started.html")] },
        { key: "ml-serving-patterns", title: "Batch or online inference: serving patterns for ML models", hours: 3, goal: "Choose batch or online inference for a use case and write the prediction contract, latency budget and staged release plan.", subtopics: ["Compare batch and online inference", "Write a prediction contract", "Set a latency budget", "Plan staged releases", "Hand API work to FastAPI"], links: [L("MLflow: model serving", `${MLF}/deployment/`), L("Docker: building best practices", "https://docs.docker.com/build/building/best-practices/")] },
      ],
    },
    {
      key: "mlops-monitoring",
      title: "Production ML health",
      summary: "Advanced. Monitor data, drift and performance, retrain and roll back safely, and govern a model until retirement.",
      links: [L("Google: production ML systems", "https://developers.google.com/machine-learning/crash-course/production-ml-systems"), L("Invicly: DevOps with Python", "/learn/paths/devops-with-python/")],
      topics: [
        { key: "ml-monitor-impact-and-drift", title: "Monitoring ML models: data drift, concept drift and delayed labels", hours: 3, goal: "Set monitors for data quality, input drift, concept change, delayed-label performance, service health and cost.", subtopics: ["Check data quality at the input", "Measure feature drift", "Spot concept change", "Track performance with delayed labels", "Watch latency, errors and cost"], links: [L("Google: production ML systems", "https://developers.google.com/machine-learning/crash-course/production-ml-systems"), L("Google: rules of machine learning", "https://developers.google.com/machine-learning/guides/rules-of-ml")] },
        { key: "ml-retraining-and-rollback", title: "Retraining triggers, canary checks and model rollback", hours: 3, goal: "Define retraining triggers, run shadow or canary checks, promote through a model registry and roll back to the previous version.", subtopics: ["Define retraining triggers", "Run shadow and canary checks", "Promote with registry aliases", "Guard against feedback loops", "Roll back to the last good model"], links: [L("MLflow model registry", `${MLF}/model-registry/`)] },
        { key: "ml-lifecycle-governance", title: "ML model governance from approval to retirement", hours: 2.5, goal: "Write the approval evidence, retention rules, audit trail and ownership plan for a model through to its retirement.", subtopics: ["Collect approval evidence", "Set privacy and retention policies", "Keep an audit trail", "Assign ownership", "Plan model retirement"], links: [L("NIST AI Risk Management Framework", "https://www.nist.gov/itl/ai-risk-management-framework"), L("Hugging Face: model cards", "https://huggingface.co/docs/hub/model-cards")] },
      ],
    },
    {
      key: "ml-project-capstone",
      title: "Build and evaluate a model",
      summary: "Advanced. Build, evaluate and ship a CPU-first tabular model with a baseline, leakage review, model card and monitoring plan.",
      links: [L("OpenML datasets", "https://www.openml.org/"), L("scikit-learn: datasets", `${SK}/datasets.html`)],
      topics: [
        { key: "ml-capstone-data-and-baseline", title: "ML capstone: dataset, model brief and naive baseline", hours: 5, goal: "Choose a licensed tabular dataset, write a model brief, define a versioned split and naive baseline, and complete a leakage review.", subtopics: ["Pick a licensed dataset and record its source", "Write the model brief", "Define and version the split", "Score a naive baseline", "Review for leakage"], links: [L("OpenML datasets", "https://www.openml.org/"), L("UCI Machine Learning Repository", "https://archive.ics.uci.edu/")] },
        { key: "ml-capstone-training-and-eval", title: "ML capstone: train, compare and report by slice", hours: 8, goal: "Compare several estimators with task-appropriate metrics and thresholds, report errors by slice and save a reproducible pipeline.", subtopics: ["Train several candidate estimators", "Build a baseline-vs-candidate table", "Choose metrics and thresholds", "Report slice-specific errors", "Save and track the pipeline"], links: [L("scikit-learn: model evaluation", `${SK}/modules/model_evaluation.html`), L("MLflow tracking", `${MLF}/tracking/`)] },
        { key: "ml-capstone-ship-and-monitor", title: "ML capstone: ship, monitor and document the model", hours: 8, goal: "Package batch or API inference with tests and sample predictions, set monitoring thresholds, and publish a model card and rollback plan.", subtopics: ["Package batch or API inference", "Add tests and sample predictions", "Write the inference contract", "Set monitoring thresholds", "Publish the model card and rollback plan"], links: [L("Hugging Face: model cards", "https://huggingface.co/docs/hub/model-cards"), L("Docker: building best practices", "https://docs.docker.com/build/building/best-practices/")] },
      ],
    },
  ],
};

export default path;
