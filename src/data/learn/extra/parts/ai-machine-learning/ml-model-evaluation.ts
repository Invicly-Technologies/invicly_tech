import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ml-model-evaluation/ml-splitting-leakage": {
    plain: [
      "A model is only useful if it works on data it has never seen. To check that, you hide some data from it during training and test it there afterwards. The hidden part is the test set. If the model does well on it, you have some reason to believe it will do well in real use.",
      "How you split matters. If you predict whether a new customer will buy, the test set should hold customers the model never saw. If you predict tomorrow, the test set should be later in time than the training data. A split that does not copy real use gives a score that is too kind.",
      "Cross-validation is a way to get several practice scores from the training data. You cut it into, say, five folds, train on four and score on the fifth, and repeat so each fold gets a turn. You use these scores to compare models and settings, keeping the test set for the very end.",
      "Leakage is when the model gets a hint it would not have in real life. A classic example is a column filled in after the outcome, such as a cancellation reason when predicting cancellations. Another is fitting a scaler on all the data before splitting. Leakage makes models look great in testing and fail in production.",
    ],
    deepDive: [
      {
        heading: "Stratified, grouped and temporal splits",
        body: "Stratified splitting keeps the class mix the same in every fold. With 2 percent positives and plain random folds, one fold might get far fewer positives than another, making its score noisy. For classifiers, passing an integer cv to cross_val_score already uses StratifiedKFold.\n\nGrouped splitting keeps every row from one group together. If a patient has ten scans, and some are in training and some in testing, the model can recognise the patient rather than the disease. GroupKFold handles this, and StratifiedGroupKFold also tries to keep class balance.\n\nTemporal splitting trains on the past and tests on the future. TimeSeriesSplit produces expanding training windows, each followed by a later test window, and its gap parameter leaves a buffer between them when labels take time to arrive.",
        visual: {
          type: "compare",
          title: "What each splitter protects against",
          columns: [
            { title: "Stratified", points: ["Uneven class mix between folds", "Noisy scores for rare classes", "Use for most classification"] },
            { title: "Grouped", points: ["Same person on both sides", "Model memorising identities", "Pass groups= to split or cv"] },
            { title: "Temporal", points: ["Training on the future", "Ignoring drift over time", "Use TimeSeriesSplit or a date cut"] },
          ],
        },
      },
      {
        heading: "Cross-validation and hyperparameter search",
        body: "GridSearchCV tries every combination in a grid; RandomizedSearchCV samples a fixed number of combinations, which is usually better when there are many settings. Both run cross-validation for each candidate, pick the best mean score and, by default (refit=True), retrain the best settings on all the training data.\n\nThe best cross-validation score is slightly optimistic, because you chose it as the maximum of many noisy numbers. That is one reason to keep a separate test set. If you need an unbiased estimate without a test set, for example on small data, use nested cross-validation: an inner search inside each outer fold. Use the same splitter, such as StratifiedGroupKFold, in both the search and any outer loop, or leakage creeps back in.",
        bullets: ["Grid: every combination; random: a sample of them", "refit=True retrains the winner on all training data", "best_score_ is optimistic; the test set corrects that", "Pass the right splitter and groups to the search"],
      },
      {
        heading: "Finding leakage before it finds you",
        body: "There are two families of leakage. Train-test leakage happens when information from evaluation rows shapes training: scaling, imputing, resampling or selecting features on the full dataset, or duplicate rows appearing on both sides. Pipelines solve most of it, because every step is fitted inside each training fold.\n\nTarget leakage happens when a feature encodes the answer or is only known after it. Ask for each feature: would I have this value at the moment of prediction? Warning signs include a score that is too good to be true, one feature dominating permutation importance, and a big drop when the model meets truly new data. Check timestamps of when each column is filled, and search for duplicates or near-duplicates across the split.",
        bullets: ["Would this value exist at prediction time?", "Score suspiciously close to perfect", "One feature dominates importance", "Duplicates across train and test"],
      },
      {
        heading: "Treating the test set with respect",
        body: "Decide the test set first and do not look at it while you explore. Make every modelling choice with cross-validation or a validation set: features, model family, hyperparameters and threshold. Then refit and score the test set once. Write that number down along with the split method and the random seed.\n\nIf the test score disappoints and you change the model, you can do that, but be honest: the old test set is now part of development, and the next score you report from it is optimistic. On a long project, keep a fresh holdout aside, or collect newer data, for the final sign-off.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Who sees which data during tuning",
        actors: ["Training folds", "Validation fold", "Search", "Test set"],
        messages: [
          { from: 0, to: 2, label: "Fit pipeline for each candidate" },
          { from: 1, to: 2, label: "Return a fold score" },
          { from: 2, to: 2, label: "Average folds, pick best settings" },
          { from: 2, to: 0, label: "Refit best settings on all training data" },
          { from: 2, to: 3, label: "Score once at the very end" },
        ],
      },
    ],
    examples: [
      {
        title: "Seeing leakage from preprocessing in numbers",
        explanation: "This demo uses pure random noise, so the honest score is about 50 percent. Step 1: create 100 rows with 10,000 random features and random labels. Step 2: the leaky way selects the 20 features most correlated with the label on all rows, then cross-validates a classifier. Step 3: the honest way puts the same SelectKBest step inside a pipeline. Expect the leaky version to report accuracy far above chance, and the pipeline version to sit near 0.5. The only difference is when feature selection saw the labels.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.feature_selection import SelectKBest, f_classif\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import cross_val_score\nfrom sklearn.pipeline import make_pipeline\n\nrng = np.random.default_rng(0)\nX = rng.normal(size=(100, 10000)); y = rng.integers(0, 2, 100)\nX_leak = SelectKBest(f_classif, k=20).fit_transform(X, y)\nprint(\"leaky \", cross_val_score(LogisticRegression(), X_leak, y, cv=5).mean())\npipe = make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression())\nprint(\"honest\", cross_val_score(pipe, X, y, cv=5).mean())",
        },
      },
      {
        title: "Grouped versus random folds on repeated customers",
        explanation: "You have support tickets, several per customer, and want to predict escalation for new customers. Step 1: run 5-fold KFold with shuffle. Step 2: run GroupKFold with customer_id as groups. Step 3: compare the scores. If customers have stable habits, the random version scores higher because the model has seen each customer before. The grouped score is the one that matches using the model on new customers, so report that one.",
        code: {
          lang: "python",
          code: "from sklearn.model_selection import GroupKFold, KFold, cross_val_score\n\n# X, y, groups (customer_id) come from your synthetic ticket table\nrandom_cv = KFold(n_splits=5, shuffle=True, random_state=0)\nrand = cross_val_score(model, X, y, cv=random_cv, scoring=\"roc_auc\")\ngrouped = cross_val_score(model, X, y, cv=GroupKFold(n_splits=5),\n                          groups=groups, scoring=\"roc_auc\")\nprint(\"random folds \", rand.mean().round(3))\nprint(\"grouped folds\", grouped.mean().round(3))",
        },
      },
    ],
    cheatSheet: [
      "Split off the test set first; never fit anything on it",
      "Rare classes: StratifiedKFold or train_test_split(..., stratify=y)",
      "Repeated entities: GroupKFold or StratifiedGroupKFold with groups=",
      "Forecasting: TimeSeriesSplit; use gap= when labels arrive late",
      "Put scalers, imputers, encoders and feature selection inside a Pipeline",
      "Pipeline step parameters in a grid use the step name: logisticregression__C",
      "Ask of every feature: is it known at prediction time?",
    ],
    quiz: [
      {
        q: "You predict whether a machine fails next week from sensor logs. Which split is most realistic?",
        options: ["Random KFold on all rows", "Stratified KFold on the failure label", "Train on earlier weeks, test on later weeks", "Leave one sensor reading out at a time"],
        answer: 2,
        why: "In use the model only has the past, so the test data must come after the training data.",
      },
      {
        q: "Which of these is target leakage when predicting loan default?",
        options: ["Days past due recorded after the loan went bad", "Applicant's income at application time", "Loan amount requested", "Applicant's age"],
        answer: 0,
        why: "Days past due only exists once the outcome is happening, so it will not be known at prediction time.",
      },
      {
        q: "What does GridSearchCV do with the best settings when refit=True?",
        options: ["Scores them on the test set automatically", "Discards them after reporting", "Trains one model per fold and keeps all five", "Retrains them on all the data passed to fit"],
        answer: 3,
        why: "Refit trains a final model on the whole training set so you can predict with search.best_estimator_.",
      },
      {
        q: "Why should StandardScaler be inside the pipeline used for cross-validation?",
        options: ["It makes training faster", "So each fold learns scaling statistics from its own training part only", "Because cross_val_score refuses NumPy arrays", "To make the model calibrated"],
        answer: 1,
        why: "Fitting the scaler on all rows lets validation rows influence training, a small but real leak.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Split the breast cancer data 80/20 with and without stratify=y and print the share of positives in each test set.",
        hint: "y_te.mean() gives the share of class 1.",
        solution: "from sklearn.datasets import load_breast_cancer\nfrom sklearn.model_selection import train_test_split\nX, y = load_breast_cancer(return_X_y=True)\nfor strat in [None, y]:\n    _, _, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=strat, random_state=3)\n    print(\"stratified\" if strat is not None else \"random\", round(y_tr.mean(), 3), round(y_te.mean(), 3))",
      },
      {
        level: "medium",
        task: "Use RandomizedSearchCV to tune max_depth and min_samples_leaf of a DecisionTreeClassifier with stratified 5-fold CV, then score the test set once.",
        hint: "Pass lists or scipy.stats.randint distributions in param_distributions and set n_iter and random_state.",
        solution: "from scipy.stats import randint\nfrom sklearn.model_selection import RandomizedSearchCV, StratifiedKFold\nfrom sklearn.tree import DecisionTreeClassifier\nsearch = RandomizedSearchCV(DecisionTreeClassifier(random_state=0),\n    {\"max_depth\": randint(2, 12), \"min_samples_leaf\": randint(1, 30)},\n    n_iter=30, cv=StratifiedKFold(5, shuffle=True, random_state=0),\n    scoring=\"roc_auc\", random_state=0).fit(X_tr, y_tr)\nprint(search.best_params_, round(search.best_score_, 3))\nprint(\"test\", round(search.score(X_te, y_te), 3))",
      },
      {
        level: "hard",
        task: "Create a synthetic daily series with a trend, build lag-1 and lag-7 features, and compare a shuffled KFold score with a TimeSeriesSplit score for a Ridge model. Explain the gap.",
        hint: "Use pandas shift for lags and drop the first rows with missing values. Score with negative MAE.",
        solution: "import numpy as np, pandas as pd\nfrom sklearn.linear_model import Ridge\nfrom sklearn.model_selection import KFold, TimeSeriesSplit, cross_val_score\nt = np.arange(730); rng = np.random.default_rng(0)\ns = pd.Series(0.05 * t + 5 * np.sin(2 * np.pi * t / 7) + rng.normal(0, 1, 730))\ndf = pd.DataFrame({\"y\": s, \"lag1\": s.shift(1), \"lag7\": s.shift(7), \"t\": t}).dropna()\nX, y = df[[\"lag1\", \"lag7\", \"t\"]], df[\"y\"]\nfor name, cv in [(\"shuffled\", KFold(5, shuffle=True, random_state=0)), (\"time\", TimeSeriesSplit(5))]:\n    print(name, -cross_val_score(Ridge(), X, y, cv=cv, scoring=\"neg_mean_absolute_error\").mean())\n# Shuffled folds let the model interpolate between known days, so it looks better\n# than it will when it must extrapolate into the future.",
      },
    ],
    faq: [
      { q: "How big should the test set be?", a: "Big enough that the metric is stable, which depends on how many positives it contains, not only on its total size. Common choices are 15 to 25 percent; check the confidence interval of the test metric." },
      { q: "Do I still need a test set if I use cross-validation?", a: "Yes, if you tune with cross-validation. The best cross-validation score is optimistic, and the test set gives an independent final check." },
      { q: "How many folds should I use?", a: "Five or ten is typical. More folds give more training data per fold but cost more time; with very small data, repeated cross-validation reduces noise." },
      { q: "Is oversampling before splitting a problem?", a: "Yes. Copies of a minority row can land in both training and validation. Resample inside each training fold only, for example with a pipeline from imbalanced-learn." },
    ],
  },

  "ml-model-evaluation/ml-metrics-classification": {
    plain: [
      "Imagine 1,000 card payments where 10 are fraud. A model that says not fraud every time is right 990 times: 99 percent accuracy, and completely useless. When one class is rare, accuracy hides the thing you care about. You need metrics that look at the rare class directly.",
      "The confusion matrix counts four kinds of outcome: fraud caught (true positive), honest payment flagged (false positive), fraud missed (false negative) and honest payment let through (true negative). Every other classification metric is built from these four numbers.",
      "Precision says how often the model is right when it raises an alarm. Recall says how many of the real frauds it catches. Raising the alarm more often lifts recall but lowers precision. F1 combines the two into one number that is only high when both are high.",
      "Curves show the whole trade-off at once. The ROC curve and the precision-recall curve plot what happens at every possible threshold. Calibration is a different check: it asks whether a score of 0.3 really means about 30 percent of such cases are fraud. You need that before turning scores into money.",
    ],
    deepDive: [
      {
        heading: "Reading a confusion matrix",
        body: "In scikit-learn, confusion_matrix(y_true, y_pred) puts true classes in rows and predicted classes in columns, ordered by label. For a 0 and 1 problem, the layout is TN, FP in the first row and FN, TP in the second, so confusion_matrix(...).ravel() returns tn, fp, fn, tp.\n\nFrom these four counts: precision = TP / (TP + FP); recall = TP / (TP + FN); specificity = TN / (TN + FP); false positive rate = FP / (FP + TN). Accuracy is (TP + TN) divided by all rows. Look at the raw counts as well as the ratios. A precision of 0.5 means something different with 4 alarms than with 4,000, and the counts tell the operations team how much work the model creates.",
        bullets: ["Rows = true class, columns = predicted class", "ravel() order for binary: tn, fp, fn, tp", "ConfusionMatrixDisplay.from_predictions draws it", "Show counts, not only percentages"],
      },
      {
        heading: "ROC-AUC versus PR-AUC on imbalanced data",
        body: "The ROC curve plots recall (true positive rate) against false positive rate as the threshold moves. Its area equals the chance that a random positive scores higher than a random negative. A random model gets 0.5 no matter how rare positives are.\n\nThe false positive rate divides by the number of negatives. With 99,000 negatives, 500 extra false alarms barely move it, so ROC-AUC can look excellent while the alarm list is mostly wrong. The precision-recall curve uses precision instead, which feels every false alarm. Its random baseline equals the positive rate, for example 0.01. average_precision_score summarises it; that is the usual PR-AUC in scikit-learn. For rare positives, report both, but lead with PR-AUC and the precision at the recall you need.",
        visual: {
          type: "compare",
          title: "Same model, 1 percent positives",
          columns: [
            { title: "ROC view", points: ["Random baseline 0.5", "False alarms diluted by many negatives", "Often looks high, such as 0.95", "Good for ranking quality overall"] },
            { title: "Precision-recall view", points: ["Random baseline 0.01", "Every false alarm lowers precision", "Often much lower, such as 0.40", "Matches the alarm queue people review"] },
          ],
        },
      },
      {
        heading: "Calibration: can you trust the scores?",
        body: "A model is calibrated if, among rows scored about 0.3, about 30 percent are positive. Many models are not. Boosted trees and naive Bayes can be over-confident; random forests often avoid extreme scores. Class weighting or resampling also shifts scores away from real frequencies.\n\nCheck calibration with a reliability curve: CalibrationDisplay.from_estimator bins the scores and plots the mean score against the observed positive rate in each bin; a calibrated model follows the diagonal. The Brier score, the mean squared difference between score and outcome, summarises it (lower is better). To fix it, wrap the model in CalibratedClassifierCV with method=\"sigmoid\" (better with little data) or method=\"isotonic\" (more flexible, needs more data). Calibration is fitted with cross-validation, never on the test set.",
        bullets: ["Reliability curve on the diagonal = calibrated", "Brier score: lower is better", "sigmoid for small data, isotonic for larger data", "Calibration changes scores, not ranking much"],
      },
      {
        heading: "Setting a threshold from business costs",
        body: "Give each outcome a cost. Suppose a missed fraud costs 200 euros on average and reviewing a flagged payment costs 5 euros. For each threshold on the validation set, total cost = 200 x FN + 5 x FP. Choose the threshold with the lowest total, then confirm it on the test set.\n\nWith calibrated scores there is also a shortcut: flag a payment when its probability times the cost of a miss is larger than the cost of a review, that is p x 200 > 5, so p > 0.025. Real teams add constraints too, such as a review team that can handle at most 300 alerts a day, which caps how low the threshold can go. Write the chosen threshold, the cost assumptions and the date into the model documentation, because costs change.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Evaluating an imbalanced classifier",
        steps: [
          { label: "Baseline", detail: "Positive rate and a dummy model" },
          { label: "Ranking", detail: "PR-AUC and ROC-AUC on validation data" },
          { label: "Calibration", detail: "Reliability curve and Brier score" },
          { label: "Threshold", detail: "Minimise expected cost" },
          { label: "Final check", detail: "Confusion matrix on the test set" },
        ],
      },
    ],
    examples: [
      {
        title: "Fraud screening with 2 percent positives",
        explanation: "Using synthetic payments with about 2 percent fraud, step 1: compare a DummyClassifier with logistic regression and a HistGradientBoostingClassifier. The dummy gets about 98 percent accuracy and zero recall. Step 2: compute average precision for both models; expect the dummy near 0.02 and the real models far above it. Step 3: draw both precision-recall curves on one plot. Step 4: read off the precision each model gets at 80 percent recall, because the business wants to catch at least 80 percent of fraud. That single number usually decides between models more clearly than any area.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.metrics import average_precision_score, precision_recall_curve\n\nfor name, m in models.items():\n    p = m.fit(X_tr, y_tr).predict_proba(X_val)[:, 1]\n    prec, rec, thr = precision_recall_curve(y_val, p)\n    ok = rec[:-1] >= 0.80\n    best = prec[:-1][ok].max() if ok.any() else 0.0\n    print(f\"{name:9s} AP {average_precision_score(y_val, p):.3f} \"\n          f\"precision@80%recall {best:.3f}\")",
        },
      },
      {
        title: "Calibrating a boosted model and choosing a cost threshold",
        explanation: "Step 1: draw a reliability curve for HistGradientBoosting on the validation set and note where it leaves the diagonal. Step 2: wrap it in CalibratedClassifierCV with isotonic calibration and 5 folds, refit on the training set and draw the curve again. Step 3: compare Brier scores; expect the calibrated one to be equal or lower. Step 4: with a miss costing 200 and a review costing 5, sweep thresholds on validation scores and pick the cheapest. Step 5: apply it to the test set and report the confusion matrix and total cost.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.calibration import CalibratedClassifierCV\nfrom sklearn.ensemble import HistGradientBoostingClassifier\nfrom sklearn.metrics import brier_score_loss, confusion_matrix\n\ncal = CalibratedClassifierCV(HistGradientBoostingClassifier(random_state=0),\n                             method=\"isotonic\", cv=5).fit(X_tr, y_tr)\np = cal.predict_proba(X_val)[:, 1]\nprint(\"Brier\", brier_score_loss(y_val, p).round(4))\ncosts = []\nfor t in np.linspace(0.01, 0.9, 90):\n    tn, fp, fn, tp = confusion_matrix(y_val, p >= t).ravel()\n    costs.append((200 * fn + 5 * fp, t))\nprint(\"best cost, threshold\", min(costs))",
        },
      },
    ],
    cheatSheet: [
      "Precision = TP / (TP + FP); recall = TP / (TP + FN)",
      "F1 = 2 x precision x recall / (precision + recall)",
      "ROC-AUC random baseline = 0.5; PR-AUC random baseline = positive rate",
      "average_precision_score is the usual PR-AUC summary in scikit-learn",
      "confusion_matrix(y, pred).ravel() gives tn, fp, fn, tp for binary labels",
      "Brier score = mean of (score - outcome) squared; lower is better",
      "CalibratedClassifierCV: sigmoid for small data, isotonic for larger data",
      "Flag when p x cost of a miss > cost of a review (needs calibrated p)",
    ],
    quiz: [
      {
        q: "Positives are 1 percent of the data. Model A has ROC-AUC 0.96 and PR-AUC 0.35. What is the best reading?",
        options: ["The model is nearly perfect", "PR-AUC must be a bug because it is lower", "It ranks well overall, but many flagged rows will still be false alarms", "The model is worse than random"],
        answer: 2,
        why: "PR-AUC is far above the 0.01 baseline but well below 1, showing precision suffers at useful recall levels.",
      },
      {
        q: "A model flags 200 cases, 150 of them correctly, out of 300 real positives. What are precision and recall?",
        options: ["Precision 0.75, recall 0.50", "Precision 0.50, recall 0.75", "Precision 0.75, recall 0.75", "Precision 0.67, recall 0.50"],
        answer: 0,
        why: "Precision is 150 / 200 = 0.75 and recall is 150 / 300 = 0.50.",
      },
      {
        q: "Among rows scored about 0.8, only 50 percent are positive. What does this show?",
        options: ["The model has perfect recall", "The model is over-confident in that range", "The threshold is too low", "The data has no positives"],
        answer: 1,
        why: "Scores of 0.8 should be right about 80 percent of the time if the model were calibrated.",
      },
      {
        q: "A miss costs 100 and a review costs 4. With calibrated scores, above what probability should you flag?",
        options: ["0.5", "0.25", "0.4", "0.04"],
        answer: 3,
        why: "Flag when p x 100 > 4, so p > 0.04.",
      },
      {
        q: "Why is accuracy a poor main metric for rare-event detection?",
        options: ["A model that never predicts the rare class can still score very high", "Accuracy cannot be computed for binary labels", "Accuracy always equals recall", "Accuracy needs calibrated scores"],
        answer: 0,
        why: "With 1 percent positives, always predicting negative gives 99 percent accuracy and catches nothing.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Make a synthetic dataset with 5 percent positives, train logistic regression and print the confusion matrix and classification report on the test set.",
        hint: "make_classification(weights=[0.95], ...) and sklearn.metrics.classification_report.",
        solution: "from sklearn.datasets import make_classification\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.metrics import classification_report, confusion_matrix\nfrom sklearn.model_selection import train_test_split\nX, y = make_classification(n_samples=10000, weights=[0.95], random_state=0)\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)\npred = LogisticRegression(max_iter=1000).fit(X_tr, y_tr).predict(X_te)\nprint(confusion_matrix(y_te, pred))\nprint(classification_report(y_te, pred, digits=3))",
      },
      {
        level: "medium",
        task: "Plot the ROC curve and precision-recall curve for the same model on one figure with two panels and print ROC-AUC and average precision next to the positive rate.",
        hint: "RocCurveDisplay.from_estimator and PrecisionRecallDisplay.from_estimator accept an ax argument.",
        solution: "import matplotlib.pyplot as plt\nfrom sklearn.metrics import RocCurveDisplay, PrecisionRecallDisplay\nclf = LogisticRegression(max_iter=1000).fit(X_tr, y_tr)\nfig, (a, b) = plt.subplots(1, 2, figsize=(10, 4))\nRocCurveDisplay.from_estimator(clf, X_te, y_te, ax=a)\nPrecisionRecallDisplay.from_estimator(clf, X_te, y_te, ax=b)\nb.axhline(y_te.mean(), linestyle=\"--\", label=\"random baseline\")\nb.legend(); plt.show()\nprint(\"positive rate\", y_te.mean())",
      },
      {
        level: "hard",
        task: "Compare reliability curves and Brier scores for a random forest before and after sigmoid calibration, then pick the cost-minimising threshold with a miss costing 50 and a false alarm costing 2.",
        hint: "CalibrationDisplay.from_estimator(model, X_val, y_val, n_bins=10, ax=...). Sweep thresholds on validation scores, not test scores.",
        solution: "from sklearn.calibration import CalibratedClassifierCV, CalibrationDisplay\nfrom sklearn.ensemble import RandomForestClassifier\nX_fit, X_val, y_fit, y_val = train_test_split(X_tr, y_tr, stratify=y_tr, random_state=1)\nrf = RandomForestClassifier(n_estimators=300, random_state=0).fit(X_fit, y_fit)\ncal = CalibratedClassifierCV(RandomForestClassifier(n_estimators=300, random_state=0), method=\"sigmoid\", cv=5).fit(X_fit, y_fit)\nax = plt.gca()\nfor name, m in [(\"raw\", rf), (\"sigmoid\", cal)]:\n    CalibrationDisplay.from_estimator(m, X_val, y_val, n_bins=10, name=name, ax=ax)\n    p = m.predict_proba(X_val)[:, 1]\n    cost = lambda t: 50 * ((p < t) & (y_val == 1)).sum() + 2 * ((p >= t) & (y_val == 0)).sum()\n    print(name, brier_score_loss(y_val, p).round(4), min(np.linspace(0.01, 0.9, 90), key=cost))\nplt.show()",
      },
    ],
    faq: [
      { q: "Should I use F1 or PR-AUC?", a: "PR-AUC summarises the model across all thresholds, so it is good for comparing models. F1 describes one chosen threshold. Report PR-AUC for model choice and precision, recall or cost at your chosen threshold for the decision." },
      { q: "Is ROC-AUC useless for imbalanced data?", a: "No. It still measures ranking quality and is stable across datasets. It just hides how many false alarms you get, so pair it with PR-AUC or precision at a fixed recall." },
      { q: "Does class_weight=\"balanced\" fix imbalance?", a: "It makes the model pay more attention to the rare class during training, which can help ranking. It also shifts scores away from true probabilities, so recalibrate and retune the threshold afterwards." },
      { q: "What is a good F1 score?", a: "It depends on the problem and the positive rate. Compare with a dummy baseline and with what the business needs, rather than a fixed number." },
    ],
  },

  "ml-model-evaluation/ml-error-analysis": {
    plain: [
      "Your model scores 0.85 overall. That number is an average, and averages hide things. The model might score 0.95 for city customers and 0.55 for rural ones. Error analysis is the habit of breaking the score into pieces to find out where the model struggles and why.",
      "A piece of the data is called a slice: one country, one device type, one age band, one product line. You compute the same metric for each slice and look for big gaps. You also count how many rows each slice has, because a slice with ten rows can look terrible or perfect by pure luck.",
      "To know whether a gap is real, you measure uncertainty. The bootstrap is a simple trick: draw rows at random with replacement to make many pretend test sets, compute the metric on each, and see how much it moves. The middle 95 percent of those values is a confidence interval.",
      "Finally, read some mistakes yourself. Sometimes the model is wrong. Sometimes the label is wrong, and the model was right. Sometimes the data simply does not cover a case. Write down what you find, including what the data cannot tell you, so the next person does not have to rediscover it.",
    ],
    deepDive: [
      {
        heading: "Choosing slices that matter",
        body: "Good slices come from how the model will be used and who it affects. Start with groups the business cares about (region, product, channel), groups where data quality may differ (device, data source, collection period), and groups where unfair outcomes would cause harm (age band or other sensitive attributes, where you are allowed and able to hold them). Add slices from the model itself, such as rows with missing values or very low confidence.\n\nFor each slice report row count, positive count, the main metric and the error types. Compare false negative and false positive rates across groups, not only accuracy, because a model can have equal accuracy while one group gets most of the false alarms. Keep the slice list in code so every new model version is checked the same way.",
        bullets: ["Business groups: region, product, channel", "Data quality groups: device, source, period", "Groups at risk of unfair outcomes", "Model-driven: missing values, low confidence"],
      },
      {
        heading: "Bootstrapping metric uncertainty",
        body: "The bootstrap estimates how much a metric would change with a different sample of evaluation data. Take the n evaluation rows, draw n rows with replacement, compute the metric, and repeat 1,000 or more times. The 2.5th and 97.5th percentiles of the results form a 95 percent percentile interval.\n\nDo it per slice: small slices give wide intervals, which stops you from over-reacting to noise. To compare two models, resample the same rows for both in each round and look at the interval of the difference; if it excludes zero, the gap is probably real. Keep rows from the same group together by resampling groups instead of rows when your data has repeated customers. Fix the random seed so the report is reproducible.",
        visual: {
          type: "flow",
          title: "Bootstrap interval for one slice",
          steps: [
            { label: "Slice rows", detail: "n predictions with true labels" },
            { label: "Resample", detail: "Draw n rows with replacement" },
            { label: "Compute metric", detail: "Recall, MAE or any score" },
            { label: "Repeat 1,000 times", detail: "Collect the distribution" },
            { label: "Take percentiles", detail: "2.5th and 97.5th give the interval" },
          ],
        },
      },
      {
        heading: "Finding likely label mistakes",
        body: "Labels come from people and processes, and both make errors. A practical way to find suspects is to get out-of-fold probabilities with cross_val_predict(method=\"predict_proba\"), so each row is scored by a model that did not train on it. Then list rows where the model is very confident and disagrees with the label, such as a score above 0.95 for a row labelled negative.\n\nReview a sample of these by hand with a clear guide, and record for each one whether the label was wrong, the case was ambiguous, or the model was wrong. If label errors are common, fixing them may help more than any model change. Libraries such as cleanlab automate this idea, known as confident learning. Never silently relabel the test set to raise your score; document every change and why.",
        bullets: ["Use out-of-fold scores, not training scores", "Sort by confident disagreement", "Review by hand with a written guide", "Log each relabel with a reason"],
      },
      {
        heading: "An evaluation rubric and a limitations log",
        body: "A rubric turns evaluation into a checklist that every model version must pass. It names the primary metric and its minimum, the baseline to beat, the slices to report and the worst acceptable slice score, the confidence interval method, the threshold and how it was chosen, and the manual review steps such as reading 50 errors.\n\nThe limitations log records what the data cannot support: regions with too few rows, label definitions that changed in a given month, features that are missing for one source, populations not represented at all. Each entry should say how it affects the model and what users should do about it. Both documents feed the model card, which is covered later in the path.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Sorting a model error",
        root: "Why was this prediction wrong?",
        children: [
          { label: "Label is wrong", children: ["Fix with review and a reason", "Check the labelling guide"] },
          { label: "Case is ambiguous", children: ["Clarify the label definition", "Consider an abstain or review route"] },
          { label: "Data missing or unusual", children: ["Record as a limitation", "Collect more of this slice"] },
          { label: "Model limitation", children: ["New feature or model type", "Re-check the slice after changes"] },
        ],
      },
    ],
    examples: [
      {
        title: "A slice report with bootstrap intervals",
        explanation: "You have validation predictions for a churn model with a region column. Step 1: group by region and compute recall with its row and positive counts. Step 2: for each region, bootstrap recall 1,000 times with a fixed seed. Step 3: print the interval next to each value. Expect large regions to have narrow intervals and the smallest region a very wide one. Step 4: only flag a region as weak if its interval sits clearly below the others, and write the small regions into the limitations log as under-tested.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.metrics import recall_score\n\nrng = np.random.default_rng(42)\ndef boot_recall(y, p, n=1000):\n    idx = rng.integers(0, len(y), size=(n, len(y)))\n    vals = [recall_score(y[i], p[i], zero_division=0) for i in idx]\n    return np.percentile(vals, [2.5, 97.5])\n\nfor region, g in df.groupby(\"region\"):\n    y, p = g.y_true.to_numpy(), g.y_pred.to_numpy()\n    lo, hi = boot_recall(y, p)\n    print(f\"{region:8s} n={len(g):5d} pos={y.sum():4d} \"\n          f\"recall={recall_score(y, p, zero_division=0):.2f} [{lo:.2f}, {hi:.2f}]\")",
        },
      },
      {
        title: "Hunting for label errors with out-of-fold scores",
        explanation: "Step 1: on the training data, get out-of-fold probabilities with 5-fold cross_val_predict. Step 2: compute how strongly each row disagrees with its label: the score for rows labelled 0, one minus the score for rows labelled 1. Step 3: list the 30 strongest disagreements. Step 4: review them with the labelling guide and tag each as label error, ambiguous or model error. Step 5: report the share of each tag. If, say, a third are label errors, fixing labels is a better next step than tuning the model. The numbers here are illustrative; your share will differ.",
        code: {
          lang: "python",
          code: "import numpy as np\nimport pandas as pd\nfrom sklearn.model_selection import cross_val_predict\n\np = cross_val_predict(model, X_tr, y_tr, cv=5, method=\"predict_proba\")[:, 1]\ny = np.asarray(y_tr)\ndisagree = np.where(y == 1, 1 - p, p)\nsuspects = (pd.DataFrame({\"label\": y, \"score\": p, \"disagree\": disagree})\n            .sort_values(\"disagree\", ascending=False).head(30))\nprint(suspects)\n# Review these rows by hand and record a tag for each one.",
        },
      },
    ],
    cheatSheet: [
      "Report every slice with row count and positive count",
      "Bootstrap: resample n rows with replacement 1,000+ times; take 2.5th and 97.5th percentiles",
      "Compare models on the same resampled rows and check the interval of the difference",
      "Use cross_val_predict(method=\"predict_proba\") to get out-of-fold scores",
      "Confident disagreement with the label = candidate label error",
      "Compare false positive and false negative rates across groups, not just accuracy",
      "Keep the rubric and slice list in code so every version is checked the same way",
    ],
    quiz: [
      {
        q: "Why report the row count next to each slice metric?",
        options: ["To make the table longer", "Because metrics are only defined for slices above 1,000 rows", "Because small slices give noisy metrics that can mislead", "Row counts replace the need for metrics"],
        answer: 2,
        why: "A slice with few rows can swing widely by chance, so counts show how much to trust the number.",
      },
      {
        q: "What does one bootstrap round do?",
        options: ["Draws n rows with replacement from the evaluation set and recomputes the metric", "Retrains the model on new data", "Removes the worst rows", "Splits the data into k folds"],
        answer: 0,
        why: "Resampling with replacement mimics drawing a new evaluation set of the same size.",
      },
      {
        q: "Which predictions should you use to find likely label errors in training data?",
        options: ["Predictions from a model trained on all rows", "Random scores", "Test set predictions only", "Out-of-fold predictions from cross_val_predict"],
        answer: 3,
        why: "A model that trained on a row will tend to agree with its label, hiding errors.",
      },
      {
        q: "Two models' recall intervals overlap a lot. What is the safest conclusion?",
        options: ["The higher one is clearly better", "Compare them on the same resamples; the difference may not be real", "Both models are useless", "The intervals must be computed wrongly"],
        answer: 1,
        why: "Overlap suggests the gap could be noise; a paired bootstrap of the difference gives a clearer answer.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Build a small DataFrame of synthetic predictions with a device column (mobile, desktop, tablet) and print accuracy and row count per device.",
        hint: "Use numpy to generate labels and predictions, then groupby with agg.",
        solution: "import numpy as np, pandas as pd\nrng = np.random.default_rng(0)\nn = 2000\ndf = pd.DataFrame({\"device\": rng.choice([\"mobile\", \"desktop\", \"tablet\"], n, p=[0.6, 0.35, 0.05]),\n                   \"y_true\": rng.integers(0, 2, n)})\ndf[\"y_pred\"] = np.where(rng.random(n) < 0.85, df.y_true, 1 - df.y_true)\ndf[\"correct\"] = df.y_true == df.y_pred\nprint(df.groupby(\"device\").agg(rows=(\"correct\", \"size\"), accuracy=(\"correct\", \"mean\")))",
      },
      {
        level: "medium",
        task: "Write a function that returns a 95 percent bootstrap interval for any metric function and apply it to accuracy per device from the easy exercise.",
        hint: "Accept y_true, y_pred, a metric callable, n_boot and a seed.",
        solution: "def boot_ci(y_true, y_pred, metric, n_boot=1000, seed=0):\n    rng = np.random.default_rng(seed)\n    y_true, y_pred = np.asarray(y_true), np.asarray(y_pred)\n    idx = rng.integers(0, len(y_true), size=(n_boot, len(y_true)))\n    vals = [metric(y_true[i], y_pred[i]) for i in idx]\n    return np.percentile(vals, [2.5, 97.5])\n\nfrom sklearn.metrics import accuracy_score\nfor d, g in df.groupby(\"device\"):\n    print(d, len(g), boot_ci(g.y_true, g.y_pred, accuracy_score).round(3))\n# Expect the tablet interval to be much wider.",
      },
      {
        level: "hard",
        task: "Flip 5 percent of labels in the breast cancer training set on purpose, then use out-of-fold probabilities to rank suspects. Report how many of the top 30 suspects are rows you flipped.",
        hint: "Keep the indices you flipped in a set and compare with the top 30 indices by disagreement.",
        solution: "from sklearn.datasets import load_breast_cancer\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import cross_val_predict\nfrom sklearn.pipeline import make_pipeline; from sklearn.preprocessing import StandardScaler\nX, y = load_breast_cancer(return_X_y=True)\nrng = np.random.default_rng(0)\nflip = rng.choice(len(y), size=int(0.05 * len(y)), replace=False)\ny_noisy = y.copy(); y_noisy[flip] = 1 - y_noisy[flip]\nmodel = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))\np = cross_val_predict(model, X, y_noisy, cv=5, method=\"predict_proba\")[:, 1]\ntop = np.argsort(-np.where(y_noisy == 1, 1 - p, p))[:30]\nprint(len(set(top) & set(flip)), \"of 30 suspects were flipped on purpose\")",
      },
    ],
    faq: [
      { q: "How many errors should I read by hand?", a: "Start with 50 to 100, sampled from the largest error types and the weakest slices. Stop when new rows stop revealing new kinds of mistake." },
      { q: "Is error analysis only for classification?", a: "No. For regression, slice MAE or RMSE and read the rows with the largest absolute residuals. The same loop applies." },
      { q: "What if I do not have sensitive attributes to check fairness?", a: "Say so in the limitations log. Check related slices you do have, such as region, and plan how to evaluate properly with appropriate data and permission." },
      { q: "Can I slice the test set as much as I want?", a: "Slicing for reporting is fine, but if you search many slices for something odd, some will look bad by chance. Confirm surprising findings on validation data or new data before acting." },
    ],
  },
};

export default extra;
