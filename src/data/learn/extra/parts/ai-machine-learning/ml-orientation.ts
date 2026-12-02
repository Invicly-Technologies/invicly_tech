import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ml-orientation/ml-problem-types": {
    plain: [
      "Artificial intelligence, or AI, is the broad idea of computers doing tasks that seem to need judgement. Some AI is just rules a person wrote, like a spam filter that blocks any email containing a certain phrase. Machine learning, or ML, is the part of AI where the computer learns the rules itself by looking at many examples.",
      "Deep learning is a kind of ML that uses neural networks with many layers. It shines on messy inputs such as photos, sound and free text. Generative AI is deep learning that creates new content, like a chatbot writing an answer. Each circle sits inside the bigger one.",
      "Most practical ML is supervised. You have past examples with the right answer attached, called labels, and the model learns to predict that answer for new cases. If the answer is a number, it is regression. If it is a category, it is classification. Unsupervised learning has no labels; it looks for groups or unusual points.",
      "Before any of this, ask whether a simple rule would do. If customers who have not logged in for 60 days usually leave, that rule is your baseline. A model is only worth building if it beats the rule by enough to change a decision, measured with a number everyone agrees on.",
    ],
    deepDive: [
      {
        heading: "Is it an ML problem at all?",
        body: "ML fits when three things are true. First, there is a pattern to learn: the outcome depends on inputs in a way that is too complex for a few rules. Second, you have, or can collect, enough examples of that pattern. Third, someone will act on the prediction, such as calling a customer or ordering stock.\n\nIt does not fit when the rules are known and stable (tax calculations), when mistakes are unacceptable and cannot be checked, when data is tiny or unavailable, or when nobody will change a decision because of the output. In those cases a rule, a lookup table or a dashboard is cheaper, easier to explain and easier to maintain.",
        bullets: [
          "Pattern exists but is hard to write by hand",
          "Enough labelled or collectable examples",
          "A decision changes because of the prediction",
          "Errors are tolerable and can be monitored",
        ],
      },
      {
        heading: "Supervised, unsupervised and the space between",
        body: "Supervised learning learns from input-answer pairs. Classification predicts a category (fraud or not fraud), and regression predicts a number (delivery time in minutes). Unsupervised learning has inputs only. Clustering groups similar rows, dimensionality reduction squeezes many columns into a few, and anomaly detection flags rows that look unusual.\n\nThere is a middle ground. If labels are expensive, you can label a small sample by hand and train on that, or use unsupervised methods to find candidates for a person to review. Recommendation and forecasting are supervised in spirit but have their own evaluation methods, which later modules cover.",
        visual: {
          type: "tree",
          title: "Common ML task families",
          root: "Machine learning tasks",
          children: [
            { label: "Supervised: classification", children: ["Spam or not spam", "Will this customer cancel?"] },
            { label: "Supervised: regression", children: ["House price", "Minutes until delivery"] },
            { label: "Unsupervised: clustering", children: ["Customer segments", "Similar documents"] },
            { label: "Unsupervised: anomalies", children: ["Odd card payments", "Faulty sensor readings"] },
          ],
        },
      },
      {
        heading: "Baselines: rules, heuristics and dummy models",
        body: "A baseline is the simplest thing that could work. There are three useful kinds. A dummy baseline ignores the inputs entirely: always predict the most common class, or always predict the average value. A heuristic baseline uses one obvious rule, such as \"flag orders over 1,000 euros from new accounts\". The current process is also a baseline: if staff already pick which leads to call, their hit rate is the number to beat.\n\nBaselines protect you from fooling yourself. A churn model with 92 percent accuracy sounds great until you learn that 92 percent of customers never churn, so predicting \"stays\" for everyone scores the same.",
      },
      {
        heading: "Choosing a practical success measure",
        body: "The success measure should connect to the decision. If a team can only call 200 customers a week, what matters is how many of the top 200 predicted churners really were at risk, not overall accuracy. If late deliveries cost more than early ones, an error measure that treats both sides equally hides the real cost.\n\nWrite the measure as a sentence with a target: \"Among the 200 customers we call each week, at least 40 should be genuine churn risks, compared with 25 using the current rule.\" Agree on it before training, so nobody picks a flattering number afterwards. Later modules cover precision, recall, MAE and other metrics in detail.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Rule, classical ML or deep learning?",
        columns: [
          { title: "Hand-written rule", points: ["Logic is known and stable", "No training data needed", "Easy to explain and audit", "Breaks when patterns shift"] },
          { title: "Classical ML", points: ["Tabular data with clear columns", "Hundreds to millions of rows", "Trains on a laptop CPU", "Good default for business data"] },
          { title: "Deep learning", points: ["Images, audio or free text", "Usually needs lots of data or a pretrained model", "Often benefits from a GPU", "Harder to explain"] },
        ],
      },
    ],
    examples: [
      {
        title: "Framing a churn question for a subscription app",
        explanation: "The question is \"which subscribers will cancel next month?\". Step 1: check for past answers. The billing system records cancellations, so labels exist and this is supervised classification. Step 2: name a rule baseline. Subscribers inactive for 30 days or more are flagged. On last year's data, that rule caught 30 percent of churners among the 500 flagged. Step 3: set the success measure. The retention team can contact 500 people a month, so the model must catch more churners within its top 500 than the rule does, say 40 percent. Step 4: record what would make you stop: if the model only reaches 32 percent, the rule stays.",
      },
      {
        title: "Spotting a question that is not an ML problem",
        explanation: "A finance team asks for \"an AI that calculates VAT on invoices\". Step 1: ask whether there is a pattern to learn. No: VAT rates are published rules that depend on country and product category. Step 2: ask what errors cost. A wrong tax amount is a compliance problem, so a model that is right 99 percent of the time is not acceptable. Step 3: recommend a rules table with tests instead. The code below shows the shape of that answer, which is cheaper and fully auditable.",
        code: {
          lang: "python",
          code: "VAT_RATES = {(\"DE\", \"standard\"): 0.19, (\"DE\", \"reduced\"): 0.07}\n\ndef vat(net: float, country: str, category: str) -> float:\n    rate = VAT_RATES[(country, category)]\n    return round(net * rate, 2)\n\nassert vat(100.0, \"DE\", \"standard\") == 19.0",
        },
      },
    ],
    cheatSheet: [
      "AI contains ML, ML contains deep learning, deep learning contains generative AI",
      "Labelled answers available: supervised. No labels: unsupervised",
      "Numeric output: regression. Category output: classification",
      "Always write a rule or dummy baseline before training a model",
      "Tie the success measure to the decision, such as hits in the top 200 calls",
      "No decision changes because of the prediction: do not build the model",
    ],
    quiz: [
      {
        q: "A bank wants to group customers by behaviour without any existing labels. Which approach fits?",
        options: ["Supervised regression", "Supervised classification", "Unsupervised clustering", "A generative chatbot"],
        answer: 2,
        why: "There are no labels and the goal is grouping, which is clustering.",
      },
      {
        q: "Which statement about deep learning is true?",
        options: ["It is a subset of machine learning", "It does not use data", "It is the same as all of AI", "It only works on tables"],
        answer: 0,
        why: "Deep learning is ML that uses many-layered neural networks.",
      },
      {
        q: "Only 3 percent of transactions are fraud. A model reports 97 percent accuracy. What should you check first?",
        options: ["The learning rate", "Whether a model that always says not fraud scores the same", "The size of the GPU", "The number of features"],
        answer: 1,
        why: "Predicting the majority class gives 97 percent accuracy here, so the model may have learned nothing.",
      },
      {
        q: "Which task is supervised regression?",
        options: ["Grouping news articles by topic with no labels", "Flagging a photo as cat or dog", "Finding unusual sensor readings", "Predicting tomorrow's energy use in kWh from past usage"],
        answer: 3,
        why: "The output is a number and past usage provides labelled examples.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Classify each question as supervised regression, supervised classification, unsupervised, or not ML: (a) price of a used car, (b) is this email spam, (c) group shoppers by basket, (d) convert Celsius to Fahrenheit.",
        hint: "Ask whether there is a labelled answer and whether a known formula already exists.",
        solution: "(a) Supervised regression: past sale prices are numeric labels.\n(b) Supervised classification: spam or not spam.\n(c) Unsupervised clustering: no labels, find groups.\n(d) Not ML: a fixed formula, F = C x 9/5 + 32.",
      },
      {
        level: "medium",
        task: "A support team wants to predict which tickets will breach their 24-hour target. Write a rule baseline and a success measure.",
        hint: "Think about what staff already know, and how many tickets they can act on.",
        solution: "Rule baseline: flag tickets from priority customers or with\nthe word \"outage\" in the subject.\nSuccess measure: the team can escalate 50 tickets a day.\nAmong the 50 highest-risk tickets, at least 30 should truly\nbreach without help, versus 18 for the rule baseline.\nAgreed before training; measured on the last 3 months held out.",
      },
      {
        level: "hard",
        task: "A hospital asks for a model to decide who gets a scarce treatment. List three reasons it may not suit ML, and what you would offer instead.",
        hint: "Think about the cost of errors, accountability, and what labels would really measure.",
        solution: "1. Errors cause serious harm and need human accountability.\n2. Past decisions as labels may encode old biases, not need.\n3. Clinical rules may already exist and be required by policy.\nOffer instead: a decision-support score reviewed by clinicians,\nbuilt only if it beats current triage on agreed outcomes,\nwith fairness checks and a documented fallback to the rules.",
      },
    ],
    faq: [
      { q: "What is the difference between AI and machine learning?", a: "AI is the broad goal of computers doing tasks that need judgement. Machine learning is one way to get there, where the system learns patterns from data instead of following hand-written rules." },
      { q: "Do I need deep learning for business data in tables?", a: "Usually not. Classical models such as gradient boosting or logistic regression are often as accurate on tabular data, train faster on a CPU and are easier to explain." },
      { q: "What is a baseline in machine learning?", a: "It is the simplest reasonable approach, such as predicting the most common class or using one obvious rule. Your model must beat it clearly to be worth the extra cost." },
      { q: "Is generative AI the same as machine learning?", a: "Generative AI is a part of machine learning. It uses large deep learning models to create text, images or code, while most business ML predicts a number or a category." },
    ],
  },

  "ml-orientation/ml-data-and-labels": {
    plain: [
      "A dataset is a table. Before you train anything, decide what one row means. Is it one customer, one order, or one customer in one month? This choice is called the unit of observation, and it shapes every later step, from how you split the data to what the model can predict.",
      "The target is the column you want to predict, such as \"did this customer cancel next month\". The known values of the target for past rows are labels. Labels come from somewhere: a billing system, a human reviewer or a sensor. Each source makes mistakes, so find out how good your labels are.",
      "Features are the input columns the model uses, like tenure or number of support tickets. For each feature, write where it came from, when it was extracted, and who owns it. This record is called provenance, and it lets someone rebuild or audit the dataset later.",
      "The most important question is: would this value really be known at the moment the model makes its prediction? A refund flag set after a customer cancels is a perfect predictor in history and useless in real life. Using it is called leakage, and it is the most common reason models disappoint.",
    ],
    deepDive: [
      {
        heading: "Choosing the unit of observation",
        body: "The unit of observation should match the decision. If the retention team decides once a month which customers to contact, one row per customer per month is natural. If a fraud system scores each payment, one row per payment is right. Mixing units causes subtle bugs: a customer with 40 orders counts 40 times in an order-level table, so heavy buyers dominate the model.\n\nGive every row a unique key, such as customer_id plus month, and check it with a duplicate test. When the same entity appears in many rows, note it now; later you will need grouped splits so the same customer does not appear in both training and test data.",
        bullets: [
          "Match the row to the decision being made",
          "Define a unique key and test for duplicates",
          "Note repeated entities for grouped splits later",
        ],
      },
      {
        heading: "Label sources and label quality",
        body: "Labels are rarely perfect. Human reviewers disagree, systems record events late, and definitions drift. To judge label quality, take a random sample of 100 to 200 rows and check them by hand or with a second reviewer. The share of agreement tells you the best accuracy you can hope for: if reviewers agree only 85 percent of the time, a model claiming 99 percent is probably copying a quirk.\n\nWrite the exact label rule. \"Churned\" might mean cancelled, did not renew, or no login for 60 days. Each gives a different target. Also record the label delay: a cancellation might only appear 30 days after it happens, which affects how recent your training data can be.",
      },
      {
        heading: "What is known at prediction time",
        body: "Draw a timeline. Mark the moment the prediction is made, then place every feature on the timeline by when its value is finalised. Anything to the right of the prediction point must go. Common offenders are status fields updated later, totals that include the outcome period, and IDs assigned in a later process.\n\nAlso check availability in production, not just timing. A feature computed by a nightly batch job is not ready for a prediction made at 09:00 if the job finishes at 11:00. Write each feature's source, freshness and timing into the data definition so engineers can build the same inputs later.",
        visual: {
          type: "flow",
          title: "Timeline check for one feature set",
          steps: [
            { label: "Past 90 days", detail: "Logins, tickets, payments: allowed." },
            { label: "Prediction point", detail: "1st of the month, 06:00 UTC." },
            { label: "Outcome window", detail: "The following month: cancellations happen here." },
            { label: "After outcome", detail: "Refunds, exit surveys: never use as features." },
          ],
        },
      },
      {
        heading: "Recording provenance and licences",
        body: "Provenance answers: where did this data come from, how was it changed, and may we use it this way? For each source, record the system name, query or file, extract date, owner, row count and any filters. For external data, record the licence and its terms; some public datasets forbid commercial use or require attribution.\n\nPersonal data needs extra care. Note which columns identify people, the legal basis for using them, and how long you may keep them. A short provenance table kept next to the notebook, with a hash of each data file, lets you prove later which data trained which model.",
        bullets: [
          "Source system, query and extract date",
          "Owner and contact",
          "Licence or legal basis for use",
          "Row count and file hash",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Safe feature or leaking feature?",
        columns: [
          { title: "Safe at prediction time", points: ["Tenure at start of month", "Tickets in last 30 days", "Current plan type", "Days since last login"] },
          { title: "Leaks the outcome", points: ["Refund issued flag", "Account closed date", "Exit survey score", "Total spend including next month"] },
        ],
      },
    ],
    examples: [
      {
        title: "Writing a data definition for late delivery prediction",
        explanation: "A courier wants to predict whether a parcel will arrive late. Step 1: unit of observation. One row per parcel at the moment it is scanned into the depot. Step 2: target. late = arrived after the promised date, from the tracking system, label known within 5 days. Step 3: features. Distance, depot, weekday, parcel weight, current depot backlog. Step 4: timing check. \"Driver assigned\" is set after the depot scan, so it is excluded. Step 5: provenance. Tracking warehouse extract, 2026-10-01, owner: operations data team. The result fits on one page and settles arguments before they start.",
      },
      {
        title: "Checking the unit of observation in pandas",
        explanation: "You receive a churn table and must confirm one row per customer per month. Step 1: count duplicates on the key. Step 2: inspect any duplicates found. Step 3: check that the label rate is sensible. If duplicates appear, find out whether they are true repeats or two different events, and fix the extract rather than silently dropping rows.",
        code: {
          lang: "python",
          code: "import pandas as pd\n\ndf = pd.read_csv(\"churn_monthly.csv\")\nkey = [\"customer_id\", \"month\"]\ndupes = df[df.duplicated(subset=key, keep=False)]\nprint(\"rows:\", len(df), \"duplicate key rows:\", len(dupes))\nprint(dupes.sort_values(key).head())\nprint(\"churn rate:\", df[\"churned_next_month\"].mean().round(3))",
        },
      },
    ],
    cheatSheet: [
      "Decide what one row means before anything else",
      "Every row needs a unique key; test it with df.duplicated(subset=key)",
      "Write the exact label rule and how long labels take to arrive",
      "Hand-check 100 to 200 labels to estimate label noise",
      "Drop any feature finalised after the prediction point",
      "Record source, extract date, owner, licence and file hash for each input",
    ],
    quiz: [
      {
        q: "Which feature leaks the target when predicting next month's cancellations?",
        options: ["Tenure in months", "Number of logins last week", "Whether a cancellation refund was issued", "Current plan price"],
        answer: 2,
        why: "A refund is only issued after cancellation, so it is not known at prediction time.",
      },
      {
        q: "Two reviewers agree on 80 percent of labels. What does that suggest?",
        options: ["Labels are noisy, so a near-perfect test score deserves suspicion", "The model will reach 100 percent", "The labels can be ignored", "You need a GPU"],
        answer: 0,
        why: "Label disagreement caps realistic accuracy; much higher scores often mean leakage or a quirk.",
      },
      {
        q: "What is provenance?",
        options: ["The model's accuracy", "The number of features", "A type of neural network", "A record of where data came from and how it was produced"],
        answer: 3,
        why: "Provenance tracks sources, processing, owners and licences so data can be audited and rebuilt.",
      },
      {
        q: "A fraud model scores each card payment. What is the best unit of observation?",
        options: ["One row per customer per year", "One row per payment", "One row per bank branch", "One row per day"],
        answer: 1,
        why: "The decision is made per payment, so each row should be a payment.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For a model that predicts whether a student passes a course, name the unit of observation, the target and two features known at enrolment.",
        hint: "Predicting at enrolment means no exam results yet.",
        solution: "Unit: one student per course enrolment.\nTarget: passed (yes/no), from final grade records.\nFeatures known at enrolment: prior qualifications,\nnumber of courses taken this term.\nNot allowed: midterm score (known later).",
      },
      {
        level: "medium",
        task: "Write a pandas check that fails loudly if a table has more than one row per order_id, and print the label rate.",
        hint: "Use duplicated() and an assert.",
        solution: "import pandas as pd\n\ndf = pd.read_csv(\"orders.csv\")\nn_dupes = df.duplicated(subset=[\"order_id\"]).sum()\nassert n_dupes == 0, f\"{n_dupes} duplicate order_id rows\"\nprint(\"label rate:\", df[\"returned\"].mean().round(3))",
      },
      {
        level: "hard",
        task: "A colleague's model predicts hospital readmission with 99 percent accuracy. List the features you would inspect for leakage and the test you would run.",
        hint: "Look for anything recorded during or after the readmission window.",
        solution: "Inspect: discharge summary codes added later, follow-up\nappointment status, billing totals covering 30 days after\ndischarge, any field updated after the discharge date.\nTest: for each feature, find the timestamp it was last\nwritten and drop those after discharge. Retrain and compare.\nA large score drop confirms leakage. Also check label rate:\nif 1 percent are readmitted, 99 percent is the dummy score.",
      },
    ],
    faq: [
      { q: "What is the difference between a label and a target?", a: "The target is the column you predict. Labels are the known values of that column for past examples, which the model learns from." },
      { q: "What is data leakage in simple terms?", a: "It is when the model sees information during training that it would not have when making real predictions, such as a field filled in after the outcome. Scores look great in testing and collapse in use." },
      { q: "How many labelled rows do I need?", a: "There is no fixed number. A few hundred labelled rows can show whether a pattern exists for simple tabular problems; more data usually helps, and a learning curve tells you whether adding rows would improve the score." },
    ],
  },

  "ml-orientation/ml-first-notebook": {
    plain: [
      "A notebook is a document that mixes code, results and notes. Jupyter is the most common tool for this. It is great for exploring data, but it is easy to make a notebook that only works on your machine, in the order you happened to run the cells. This topic shows how to avoid that.",
      "Start by creating a virtual environment, which is a private folder of Python packages for this project. Install what you need and save the exact versions in a requirements file. Anyone can then rebuild the same setup and get the same results.",
      "Next, load a small dataset and look at it before modelling. How many rows and columns? What types? Any missing values? How common is each class? This is called profiling, and it often reveals problems that would quietly ruin a model.",
      "Finally, compare two things on the same test data: a dummy model that ignores the inputs and always predicts the most common answer, and a simple real model. If the real model does not clearly beat the dummy, the inputs may not contain a useful signal yet.",
    ],
    deepDive: [
      {
        heading: "Setting up a pinned environment",
        body: "Create the environment inside the project folder so it is easy to find and delete. On Linux or macOS run python3 -m venv .venv and then source .venv/bin/activate; on Windows run .venv\\Scripts\\activate. Install JupyterLab, pandas, scikit-learn and matplotlib, then write pip freeze to requirements.txt and commit that file to Git.\n\nRegister the environment as a Jupyter kernel with python -m ipykernel install --user --name ml-path, then choose that kernel in the notebook. Add .venv to .gitignore; the folder can be rebuilt from requirements.txt. To roll back, deactivate the environment and delete the .venv folder; nothing outside the project changes.",
        bullets: [
          "python3 -m venv .venv",
          "pip install jupyterlab pandas scikit-learn matplotlib",
          "pip freeze > requirements.txt",
          "python -m ipykernel install --user --name ml-path",
          "Cleanup: deactivate, then delete .venv",
        ],
      },
      {
        heading: "Profiling a dataset with pandas",
        body: "Profiling means checking the basics before you trust the data. df.shape gives rows and columns. df.info() lists column types and non-null counts, which shows missing values and numbers stored as text. df.describe() summarises numeric columns, where impossible values such as negative ages stand out. df.isna().sum() counts missing values per column, and y.value_counts(normalize=True) shows class balance.\n\nFor the breast cancer dataset that ships with scikit-learn, you should see 569 rows, 30 numeric features, no missing values and about 63 percent benign and 37 percent malignant cases. Write these numbers in a markdown cell. If a later run shows something different, you know the data changed.",
      },
      {
        heading: "Seeds and repeatable runs",
        body: "Many steps use randomness: shuffling rows, splitting data, initialising some models. A seed fixes the random sequence so the same code gives the same result. In scikit-learn, pass random_state=42 (any fixed integer works) to train_test_split and to any estimator that accepts it. For NumPy, create a generator with rng = np.random.default_rng(42) and use it for all random draws.\n\nSeeds make results repeatable, not correct. A score that changes a lot when you change the seed is fragile; later modules use cross-validation to measure that spread. Before sharing, restart the kernel and run all cells top to bottom to confirm the numbers match.",
        bullets: [
          "random_state on every split and random estimator",
          "np.random.default_rng(seed) for NumPy draws",
          "Restart kernel and run all before sharing",
        ],
      },
      {
        heading: "Baseline versus model, honestly compared",
        body: "Fit both on the same training rows and score both on the same test rows. DummyClassifier with strategy=\"most_frequent\" gives the accuracy of always predicting the majority class. A pipeline of StandardScaler and LogisticRegression is a sensible first real model: fast, stable and easy to inspect.\n\nRecord both numbers, the seed, the test size and the package versions in a small results table. On the breast cancer data, expect the dummy near 0.63 and the logistic regression well above 0.9, though exact values depend on the split. If the gap were tiny, you would check the features and labels before trying fancier models.",
        visual: {
          type: "sequence",
          title: "One honest comparison",
          actors: ["Notebook", "Training split", "Test split"],
          messages: [
            { from: 0, to: 1, label: "Fit DummyClassifier" },
            { from: 0, to: 1, label: "Fit scaled logistic regression" },
            { from: 0, to: 2, label: "Score the dummy" },
            { from: 0, to: 2, label: "Score the model" },
            { from: 2, to: 0, label: "Two accuracies on identical rows" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What makes a notebook reproducible",
        layers: [
          { label: "Results table", detail: "Baseline and model scores with the seed used." },
          { label: "Notebook cells", detail: "Run top to bottom after a kernel restart." },
          { label: "Data file", detail: "Fixed source, recorded row count or hash." },
          { label: "Pinned packages", detail: "requirements.txt from pip freeze." },
          { label: "Python version", detail: "Recorded, for example Python 3.12." },
        ],
      },
    ],
    examples: [
      {
        title: "Profiling the breast cancer dataset",
        explanation: "Step 1: load the data as a DataFrame. Step 2: print shape and missing values. Step 3: check class balance. Expected evidence: (569, 30), zero missing values, and a class split of roughly 0.63 for class 1 (benign) and 0.37 for class 0 (malignant). Note that in this dataset the target 0 means malignant, which matters later when you choose which class is positive.",
        code: {
          lang: "python",
          code: "from sklearn.datasets import load_breast_cancer\n\nX, y = load_breast_cancer(return_X_y=True, as_frame=True)\nprint(X.shape)\nprint(\"missing values:\", int(X.isna().sum().sum()))\nprint(y.value_counts(normalize=True).round(3))\nprint(X.describe().T[[\"mean\", \"min\", \"max\"]].head())",
        },
      },
      {
        title: "Recording the environment next to the results",
        explanation: "After the comparison, store everything needed to rerun it. Step 1: capture the Python and library versions. Step 2: store the seed and both scores. Step 3: save the dictionary as JSON next to the notebook and commit it. A month later, a different score with the same versions points to a data change; a different score with new versions points to a library change.",
        code: {
          lang: "python",
          code: "import json, platform, sklearn, pandas\n\nresults = {\n    \"python\": platform.python_version(),\n    \"scikit_learn\": sklearn.__version__,\n    \"pandas\": pandas.__version__,\n    \"seed\": 42,\n    \"dummy_accuracy\": 0.629,  # replace with your run's value\n    \"model_accuracy\": 0.972,  # replace with your run's value\n}\nwith open(\"results.json\", \"w\") as f:\n    json.dump(results, f, indent=2)",
        },
      },
    ],
    cheatSheet: [
      "python3 -m venv .venv && source .venv/bin/activate",
      "pip freeze > requirements.txt, then commit it; add .venv to .gitignore",
      "Profile: df.shape, df.info(), df.describe(), df.isna().sum()",
      "Class balance: y.value_counts(normalize=True)",
      "train_test_split(..., stratify=y, random_state=42) keeps class shares and repeats the split",
      "DummyClassifier(strategy=\"most_frequent\") is the score of knowing nothing",
      "Restart kernel and run all cells before you trust or share a result",
    ],
    quiz: [
      {
        q: "Why save pip freeze output to requirements.txt?",
        options: ["To make training faster", "To record exact package versions so others can rebuild the environment", "To hide the code", "To download datasets"],
        answer: 1,
        why: "Pinned versions let anyone recreate the same environment and results.",
      },
      {
        q: "What does stratify=y do in train_test_split?",
        options: ["Removes missing values", "Scales the features", "Keeps the class proportions similar in train and test sets", "Sorts the data by date"],
        answer: 2,
        why: "Stratification preserves the share of each class in both splits.",
      },
      {
        q: "Your logistic regression scores 0.64 and the dummy scores 0.63. What is the best next step?",
        options: ["Check the features and labels for problems", "Deploy the model", "Switch to deep learning at once", "Delete the dummy baseline"],
        answer: 0,
        why: "A tiny gain over the dummy suggests weak signal or a data problem worth investigating first.",
      },
      {
        q: "Which command lists column types and non-null counts in pandas?",
        options: ["df.head()", "df.shape", "df.sum()", "df.info()"],
        answer: 3,
        why: "df.info() shows each column's dtype and how many values are not missing.",
      },
      {
        q: "A result changes every time you rerun the notebook. What is the most likely cause?",
        options: ["The CPU is too slow", "No fixed random seed on the split or model", "pandas is not installed", "The dataset has too many columns"],
        answer: 1,
        why: "Without a fixed random_state, each run shuffles and splits differently.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a virtual environment, install pandas and scikit-learn, and save pinned versions to requirements.txt.",
        hint: "Activate the environment before installing.",
        solution: "python3 -m venv .venv\nsource .venv/bin/activate      # Windows: .venv\\Scripts\\activate\npip install pandas scikit-learn jupyterlab\npip freeze > requirements.txt\ncat requirements.txt           # expect lines like scikit-learn==1.x.y",
      },
      {
        level: "medium",
        task: "Load the wine dataset from scikit-learn, print its shape and class balance, and fit a DummyClassifier baseline on a stratified split.",
        hint: "Use load_wine(return_X_y=True, as_frame=True).",
        solution: "from sklearn.datasets import load_wine\nfrom sklearn.dummy import DummyClassifier\nfrom sklearn.model_selection import train_test_split\n\nX, y = load_wine(return_X_y=True, as_frame=True)\nprint(X.shape, y.value_counts(normalize=True).round(3).to_dict())\nX_tr, X_te, y_tr, y_te = train_test_split(\n    X, y, test_size=0.25, stratify=y, random_state=0)\ndummy = DummyClassifier(strategy=\"most_frequent\").fit(X_tr, y_tr)\nprint(\"dummy:\", round(dummy.score(X_te, y_te), 3))",
      },
      {
        level: "hard",
        task: "Measure how stable the model's advantage is: repeat the dummy-versus-logistic comparison on the breast cancer data with seeds 0 to 9 and report the mean and spread of the gap.",
        hint: "Loop over seeds, split, fit both, and collect model minus dummy accuracy.",
        solution: "# imports as in the first notebook example, plus numpy as np\nX, y = load_breast_cancer(return_X_y=True)\ngaps = []\nfor s in range(10):\n    a, b, c, d = train_test_split(X, y, stratify=y, random_state=s)\n    m = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(a, c)\n    gaps.append(m.score(b, d) - DummyClassifier().fit(a, c).score(b, d))\nprint(round(np.mean(gaps), 3), round(np.std(gaps), 3))",
      },
    ],
    faq: [
      { q: "Should I use Jupyter or plain Python scripts for ML?", a: "Use notebooks to explore and explain, and move stable code into scripts or modules once it works. Later modules package the pipeline as tested Python code." },
      { q: "What random seed should I use?", a: "Any fixed integer works; 0 and 42 are common. What matters is that you record it and that your conclusions hold across a few different seeds." },
      { q: "What is a DummyClassifier for?", a: "It gives the score of a model that ignores the inputs, such as always predicting the most common class. Any real model must beat it clearly." },
      { q: "Do I need a GPU to start machine learning?", a: "No. Classical models on small and medium tabular datasets train in seconds on a laptop CPU, and this whole path runs without a GPU." },
    ],
  },
};

export default extra;
