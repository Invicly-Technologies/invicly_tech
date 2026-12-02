import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-orientation/ml-problem-types": {
    summary:
      "Machine learning is one way to build AI: instead of writing every rule by hand, you let a program learn patterns from examples. Before training anything, decide whether the question is supervised (you have past answers to learn from), unsupervised (you only want to find structure), or not an ML problem at all. Then write down a simple baseline and the measure that will tell you whether the model is worth keeping.",
    analogy:
      "Choosing the problem type is like choosing a tool from a toolbox: a hammer is great, but not for a screw, and sometimes the job only needs your hands.",
    visuals: [
      {
        type: "layers",
        title: "How AI, ML, deep learning and generative AI nest",
        layers: [
          { label: "Artificial intelligence", detail: "Any system that does tasks we link with human judgement, including hand-written rules." },
          { label: "Machine learning", detail: "Systems that learn patterns from data instead of fixed rules." },
          { label: "Deep learning", detail: "ML with many-layered neural networks, strong on images, audio and text." },
          { label: "Generative AI", detail: "Deep learning models that produce new text, images or code." },
        ],
      },
      {
        type: "flow",
        title: "From business question to problem type",
        steps: [
          { label: "Write the question", detail: "Which customers will cancel next month?" },
          { label: "Could a rule do it?", detail: "If yes, start with the rule as the baseline." },
          { label: "Past answers exist?", detail: "Yes: supervised. No: unsupervised or collect labels." },
          { label: "Name the output", detail: "A number (regression), a category (classification) or groups." },
          { label: "Set baseline and measure", detail: "What must the model beat, and by how much?" },
        ],
      },
    ],
    keyPoints: [
      "Every deep learning model is machine learning, and every ML system is AI, but not the other way round.",
      "Supervised learning needs labelled examples; unsupervised learning finds structure without labels.",
      "A simple rule or heuristic is a real baseline, and sometimes it is good enough to ship.",
      "Pick one practical success measure tied to the decision the prediction supports.",
      "If nobody will act differently because of a prediction, it is not worth building a model.",
    ],
    terms: [
      { term: "Supervised learning", meaning: "Learning a mapping from inputs to known answers (labels)." },
      { term: "Unsupervised learning", meaning: "Finding groups or structure in data that has no labels." },
      { term: "Regression", meaning: "A supervised task whose output is a number, such as a price." },
      { term: "Classification", meaning: "A supervised task whose output is a category, such as spam or not spam." },
      { term: "Baseline", meaning: "The simplest reasonable approach a model must clearly beat." },
      { term: "Success measure", meaning: "The agreed number used to decide whether the solution is good enough." },
    ],
    pitfalls: [
      "Starting with a complex model before checking whether a one-line rule already solves the problem.",
      "Choosing accuracy as the success measure when one class is rare, so predicting the majority looks great.",
      "Calling a clustering result a prediction; clusters describe data, they do not forecast outcomes.",
    ],
    check: [
      { q: "A shop wants to predict next week's sales in euros from past sales. Which problem type is it?", a: "Supervised regression, because past sales give labelled numeric answers." },
      { q: "Why write a baseline before training a model?", a: "It gives the minimum score to beat, so you can tell whether the model adds real value." },
      { q: "Is a chatbot that answers from a fixed FAQ list machine learning?", a: "No. It is a rule-based AI system unless it learns from data." },
    ],
  },

  "ml-orientation/ml-data-and-labels": {
    summary:
      "A dataset only makes sense once you have written down what one row means, what you are predicting, and where each column came from. This data definition names the unit of observation, the target and how it was labelled, the features, their provenance, and which facts are truly known at the moment a prediction is made. Getting it right early prevents models that look brilliant in a notebook and fail in real use.",
    analogy:
      "A data definition is the recipe card for your dataset: without it, nobody knows what went in or whether it can be cooked again.",
    visuals: [
      {
        type: "tree",
        title: "Parts of a data definition",
        root: "Data definition",
        children: [
          { label: "Unit of observation", children: ["One row = one customer-month", "Unique key: customer_id + month"] },
          { label: "Target", children: ["churned_next_month (yes/no)", "Label source: cancellation records"] },
          { label: "Features", children: ["Tenure, plan, support tickets", "Each with a type and unit"] },
          { label: "Provenance", children: ["Source system and extract date", "Owner and licence"] },
          { label: "Prediction time", children: ["When the model runs", "Only data available before then"] },
        ],
      },
    ],
    keyPoints: [
      "Decide what one row represents before anything else; it controls every later step.",
      "The target must come from a trustworthy label source, and you should know how noisy it is.",
      "Record where each column came from, when it was extracted and who owns it.",
      "Only use features whose values exist at the moment you will make the prediction.",
    ],
    terms: [
      { term: "Unit of observation", meaning: "The thing one row describes, such as a customer, an order or a day." },
      { term: "Target", meaning: "The column the model learns to predict." },
      { term: "Label", meaning: "The known value of the target for a past example." },
      { term: "Feature", meaning: "An input column the model uses to make its prediction." },
      { term: "Provenance", meaning: "Where data came from and how it was produced." },
      { term: "Leakage", meaning: "Information in the features that would not be available at prediction time." },
    ],
    example: {
      lang: "python",
      code: "data_definition = {\n    \"unit\": \"one customer per calendar month\",\n    \"key\": [\"customer_id\", \"month\"],\n    \"target\": \"churned_next_month\",\n    \"label_source\": \"billing system cancellations, checked monthly\",\n    \"prediction_time\": \"1st day of each month, 06:00 UTC\",\n    \"features\": {\n        \"tenure_months\": \"int, from CRM, known at prediction time\",\n        \"tickets_last_30d\": \"int, from helpdesk, known at prediction time\",\n        \"refund_issued\": \"bool, EXCLUDED: set after cancellation\",\n    },\n    \"provenance\": \"warehouse extract 2026-11-01, owner: data team\",\n}",
      caption: "A data definition written as a plain Python dictionary and kept next to the notebook.",
    },
    pitfalls: [
      "Using a column filled in after the outcome, such as a refund flag, which leaks the answer.",
      "Mixing units of observation, such as one row per customer and one per order in the same table.",
      "Trusting labels without checking how they were made or how often they are wrong.",
    ],
    check: [
      { q: "Why does prediction time matter when choosing features?", a: "Features must exist when the model runs; anything recorded later leaks the answer." },
      { q: "What should provenance record?", a: "The source system, extract date, owner, licence and any processing applied." },
      { q: "A dataset has one row per order but you predict customer churn. What is wrong?", a: "The unit of observation does not match the prediction, so rows must be aggregated per customer." },
    ],
  },

  "ml-orientation/ml-first-notebook": {
    summary:
      "Your first notebook should prove two things: that anyone can rerun it and get the same numbers, and that a trained model beats a naive baseline. You pin the environment in a virtual environment, load and profile a small dataset with pandas, fix random seeds, and compare a DummyClassifier with a simple logistic regression on the same test split. If the model does not clearly win, you have learned something important before spending more effort.",
    visuals: [
      {
        type: "flow",
        title: "A reproducible first notebook",
        steps: [
          { label: "Create venv", detail: "python -m venv .venv, then install and pin packages." },
          { label: "Load and profile", detail: "Shape, types, missing values, class balance." },
          { label: "Split with a seed", detail: "train_test_split with random_state and stratify." },
          { label: "Fit the dummy", detail: "DummyClassifier predicts the most common class." },
          { label: "Fit a simple model", detail: "Scaled logistic regression on the same split." },
          { label: "Compare and record", detail: "Both scores, package versions and the seed." },
        ],
      },
    ],
    keyPoints: [
      "Pin package versions in requirements.txt so the notebook runs the same next month.",
      "Profile before modelling: row count, column types, missing values and class balance.",
      "Fix random_state on every split and model that uses randomness.",
      "A DummyClassifier shows the score you get by knowing nothing about the inputs.",
      "Report the baseline and the model side by side on the same test set.",
    ],
    terms: [
      { term: "Virtual environment", meaning: "An isolated folder of Python packages for one project." },
      { term: "Pinning", meaning: "Recording exact package versions, for example scikit-learn==1.5.2." },
      { term: "Random seed", meaning: "A fixed starting number that makes random steps repeatable." },
      { term: "DummyClassifier", meaning: "A scikit-learn estimator that ignores features and uses simple rules." },
      { term: "Test set", meaning: "Data held back from training and used only to measure the final model." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.datasets import load_breast_cancer\nfrom sklearn.dummy import DummyClassifier\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\n\nX, y = load_breast_cancer(return_X_y=True, as_frame=True)\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, stratify=y, random_state=42)\n\ndummy = DummyClassifier(strategy=\"most_frequent\").fit(X_tr, y_tr)\nmodel = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(X_tr, y_tr)\nprint(\"dummy accuracy:\", round(dummy.score(X_te, y_te), 3))\nprint(\"model accuracy:\", round(model.score(X_te, y_te), 3))",
      caption: "The dummy scores about 0.63 because about 63 percent of rows are the benign class; the model should score far higher.",
    },
    pitfalls: [
      "Installing packages globally, so the notebook breaks when another project upgrades them.",
      "Running cells out of order; restart the kernel and run all cells before trusting a result.",
      "Comparing the model and the baseline on different splits, which makes the comparison meaningless.",
    ],
    check: [
      { q: "What does DummyClassifier(strategy=\"most_frequent\") predict?", a: "The most common class in the training labels, for every row." },
      { q: "How do you make train_test_split give the same split every run?", a: "Pass a fixed random_state, such as random_state=42." },
      { q: "Why restart the kernel and run all cells before sharing a notebook?", a: "It proves the results come from the cells in order, not from hidden state." },
    ],
  },
};

export default explainers;
