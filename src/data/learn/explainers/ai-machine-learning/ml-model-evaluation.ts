import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-model-evaluation/ml-splitting-leakage": {
    summary:
      "A test score is only worth trusting if the test rows look like the data the model will meet in use and nothing from them reached training. That means choosing a split that matches reality: stratified for rare classes, grouped when rows belong to the same customer or patient, and time-ordered when you predict the future. Cross-validation on the training part is used for tuning, and the held-out test set is scored once at the end.",
    analogy: "The test set is the final exam: you can practise on as many mock papers as you like, but if you see the real questions in advance, your grade says nothing about what you know.",
    visuals: [
      {
        type: "tree",
        title: "Which split fits your data?",
        root: "How will the model be used?",
        children: [
          { label: "Rows independent, rare class", children: ["StratifiedKFold", "train_test_split(stratify=y)"] },
          { label: "Several rows per person or device", children: ["GroupKFold", "StratifiedGroupKFold"] },
          { label: "Predict the future from the past", children: ["TimeSeriesSplit", "Cut the test set by date"] },
          { label: "Rows independent, balanced", children: ["KFold with shuffle", "Plain random split"] },
        ],
      },
      {
        type: "flow",
        title: "An honest evaluation workflow",
        steps: [
          { label: "Split once", detail: "Lock away the test set" },
          { label: "Cross-validate", detail: "Folds of the training set only" },
          { label: "Tune", detail: "Search hyperparameters inside the folds" },
          { label: "Refit", detail: "Best settings on all training data" },
          { label: "Test once", detail: "Report the held-out score" },
        ],
      },
    ],
    keyPoints: [
      "The split should copy the real situation: new customers, new days or new hospitals, not random rows from the same ones.",
      "Put every preprocessing step in a Pipeline so scalers, imputers and encoders are fitted on training folds only.",
      "Target leakage is a feature that would not be known at prediction time, such as a refund flag when predicting fraud.",
      "Hyperparameter search with GridSearchCV or RandomizedSearchCV uses cross-validation; the test set stays out of it.",
      "If you look at the test score and then change the model, the test set has become a validation set and its score is now optimistic.",
    ],
    terms: [
      { term: "Cross-validation", meaning: "Splitting training data into k folds and training k times, each time scoring on a different fold." },
      { term: "Stratified split", meaning: "A split that keeps the same class proportions in every part." },
      { term: "Grouped split", meaning: "A split that keeps all rows of one group, such as one patient, on the same side." },
      { term: "Temporal split", meaning: "A split where training data always comes before the data it is tested on." },
      { term: "Data leakage", meaning: "Information reaching training that would not be available when the model is really used." },
      { term: "Hyperparameter", meaning: "A setting chosen before training, such as max_depth or alpha." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.datasets import load_breast_cancer\nfrom sklearn.model_selection import train_test_split, GridSearchCV, StratifiedKFold\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\n\nX, y = load_breast_cancer(return_X_y=True)\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)\npipe = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))\ncv = StratifiedKFold(n_splits=5, shuffle=True, random_state=0)\nsearch = GridSearchCV(pipe, {\"logisticregression__C\": [0.01, 0.1, 1, 10]},\n                      cv=cv, scoring=\"roc_auc\").fit(X_tr, y_tr)\nprint(search.best_params_, round(search.best_score_, 3))\nprint(\"test\", round(search.score(X_te, y_te), 3))  # scored once",
      caption: "The scaler sits inside the pipeline, so each fold fits it on its own training part.",
    },
    pitfalls: [
      "Scaling, imputing or selecting features on the whole dataset before splitting.",
      "Random splits on data with repeated customers or time order, which lets the model memorise people or peek at the future.",
      "Reporting the best cross-validation score from a big search as if it were the expected score on new data.",
    ],
    check: [
      { q: "You predict next month's sales. Why is a random split wrong?", a: "It puts future rows in training, so the model learns from information it will never have in use. Train on earlier dates and test on later ones." },
      { q: "A dataset has ten X-ray images per patient. Which splitter fits?", a: "A grouped splitter such as GroupKFold with the patient ID as the group, so no patient appears in both training and test." },
      { q: "Why is the test set touched only once?", a: "Every decision based on its score tunes the model to it, so repeated use makes the score too optimistic." },
    ],
  },

  "ml-model-evaluation/ml-metrics-classification": {
    summary:
      "When positives are rare, accuracy is misleading: a model that never predicts fraud is 99 percent accurate if only 1 percent of cases are fraud. The confusion matrix, precision, recall and F1 show what kinds of mistakes the model makes, while ROC and precision-recall curves show how that changes across thresholds. Calibration checks whether a score of 0.2 really means about a 20 percent chance, which you need before turning scores into costs.",
    analogy: "Precision asks how many of the people you stopped at the gate were really suspects; recall asks how many of the real suspects you stopped.",
    visuals: [
      {
        type: "compare",
        title: "What each metric answers",
        columns: [
          { title: "Precision and recall", points: ["Precision = TP / (TP + FP)", "Recall = TP / (TP + FN)", "F1 = their harmonic mean", "Depend on the threshold"] },
          { title: "ROC-AUC", points: ["True positive rate vs false positive rate", "0.5 = random, 1.0 = perfect ranking", "Ignores the threshold", "Can look high when positives are rare"] },
          { title: "PR-AUC (average precision)", points: ["Precision vs recall across thresholds", "Random baseline = share of positives", "Focuses on the rare class", "Better guide for imbalanced data"] },
        ],
      },
      {
        type: "layers",
        title: "The confusion matrix, cell by cell",
        layers: [
          { label: "True positive (TP)", detail: "Predicted positive, really positive" },
          { label: "False positive (FP)", detail: "Predicted positive, really negative: a false alarm" },
          { label: "False negative (FN)", detail: "Predicted negative, really positive: a miss" },
          { label: "True negative (TN)", detail: "Predicted negative, really negative" },
        ],
      },
    ],
    keyPoints: [
      "Always report the positive rate and a dummy baseline next to any metric on imbalanced data.",
      "Precision, recall and F1 describe one threshold; ROC-AUC and PR-AUC summarise all thresholds.",
      "With rare positives, PR-AUC moves much more than ROC-AUC when the model improves, so it is the more useful summary.",
      "A calibrated model's scores match observed frequencies; check with a reliability curve and the Brier score.",
      "Set the final threshold from the cost of a false positive and a false negative, measured on validation data.",
    ],
    terms: [
      { term: "Precision", meaning: "Of the rows flagged positive, the share that really are positive." },
      { term: "Recall", meaning: "Of the real positives, the share the model flagged. Also called sensitivity or true positive rate." },
      { term: "F1 score", meaning: "The harmonic mean of precision and recall; high only when both are high." },
      { term: "ROC-AUC", meaning: "The chance that a random positive gets a higher score than a random negative." },
      { term: "Average precision", meaning: "scikit-learn's summary of the precision-recall curve, often called PR-AUC." },
      { term: "Calibration", meaning: "How well predicted probabilities match the rates you actually observe." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.datasets import make_classification\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.metrics import (classification_report, roc_auc_score,\n                             average_precision_score, brier_score_loss)\n\nX, y = make_classification(n_samples=20000, weights=[0.98], flip_y=0.01, random_state=0)\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)\np = LogisticRegression(max_iter=1000).fit(X_tr, y_tr).predict_proba(X_te)[:, 1]\nprint(\"positive rate\", y_te.mean().round(3))\nprint(classification_report(y_te, p >= 0.5, digits=3))\nprint(\"ROC-AUC\", roc_auc_score(y_te, p).round(3),\n      \"PR-AUC\", average_precision_score(y_te, p).round(3),\n      \"Brier\", brier_score_loss(y_te, p).round(4))",
      caption: "Synthetic data with about 2 percent positives, so no real records are involved.",
    },
    pitfalls: [
      "Celebrating 98 percent accuracy when 98 percent of rows are negative.",
      "Comparing ROC-AUC between datasets with very different positive rates, or using it alone on rare-event problems.",
      "Turning raw scores into expected costs without checking calibration first.",
    ],
    check: [
      { q: "A fraud model flags 100 transactions; 20 are fraud. There were 50 frauds in total. What are precision and recall?", a: "Precision is 20 / 100 = 0.2 and recall is 20 / 50 = 0.4." },
      { q: "What PR-AUC does a random model get when 2 percent of rows are positive?", a: "About 0.02, the share of positives, while its ROC-AUC is about 0.5." },
      { q: "Why check calibration before setting a cost-based threshold?", a: "Expected cost uses the scores as probabilities; if the model is over-confident, the costs and the chosen threshold will be wrong." },
    ],
  },

  "ml-model-evaluation/ml-error-analysis": {
    summary:
      "One overall score hides where a model fails. Error analysis breaks the score down by meaningful slices such as region, device or age band, measures how uncertain each number is, looks at the worst mistakes by hand and writes down what the data cannot tell you. It turns evaluation into a repeatable loop that tells you what to fix next and what to warn users about.",
    analogy: "An overall score is a school's average grade; error analysis is reading the results class by class and finding the one class where half the pupils failed.",
    visuals: [
      {
        type: "cycle",
        title: "The error-analysis loop",
        steps: [
          { label: "Score", detail: "Out-of-fold or validation predictions" },
          { label: "Slice", detail: "Metrics by group, with row counts" },
          { label: "Quantify", detail: "Bootstrap intervals per slice" },
          { label: "Inspect", detail: "Read the worst errors and suspect labels" },
          { label: "Act and record", detail: "Fix data or model, log limitations" },
        ],
      },
    ],
    keyPoints: [
      "Report each slice with its row count; a slice of 30 rows can swing wildly by chance.",
      "Bootstrap resampling of the evaluation set gives a confidence interval for any metric.",
      "Some errors are label mistakes, not model mistakes; confident disagreements between model and label are good places to look.",
      "A written rubric with metrics, minimum slice performance and review steps makes evaluation repeatable across model versions.",
      "Record data limitations, such as missing regions or old labels, so they reach the model card and the people who use the model.",
    ],
    terms: [
      { term: "Slice", meaning: "A subset of the evaluation data defined by a feature or attribute, such as country or device." },
      { term: "Bootstrap", meaning: "Resampling rows with replacement many times to see how much a metric varies." },
      { term: "Confidence interval", meaning: "A range that is likely to contain the true value of a metric, for example 95 percent of bootstrap results." },
      { term: "Label error", meaning: "A row whose recorded answer is wrong, so the model is punished for being right." },
      { term: "Evaluation rubric", meaning: "A written checklist of metrics, thresholds and checks every model version must pass." },
      { term: "Out-of-fold prediction", meaning: "A prediction for a row from a model that did not train on that row." },
    ],
    example: {
      lang: "python",
      code: "import pandas as pd\nfrom sklearn.metrics import recall_score, precision_score\n\n# df has columns: y_true, y_pred, region (from a validation set)\ndef summarise(g):\n    return pd.Series({\n        \"rows\": len(g),\n        \"positives\": int(g.y_true.sum()),\n        \"recall\": recall_score(g.y_true, g.y_pred, zero_division=0),\n        \"precision\": precision_score(g.y_true, g.y_pred, zero_division=0),\n    })\n\nreport = df.groupby(\"region\")[[\"y_true\", \"y_pred\"]].apply(summarise)\nprint(report.sort_values(\"recall\"))",
      caption: "Sort by the weakest metric so the worst slices appear first.",
    },
    pitfalls: [
      "Chasing a slice that looks bad but has so few rows that its score is mostly noise.",
      "Slicing the test set over and over until something looks interesting, then treating it as a finding without checking on fresh data.",
      "Assuming every high-confidence error is the model's fault when the label itself may be wrong.",
    ],
    check: [
      { q: "Slice A has recall 0.60 from 25 positives; slice B has 0.80 from 2,000. Is A clearly worse?", a: "Not yet. With 25 positives the interval is wide; bootstrap both and check whether the intervals overlap before concluding." },
      { q: "How do you get a 95 percent bootstrap interval for recall?", a: "Resample the evaluation rows with replacement many times, compute recall each time and take the 2.5th and 97.5th percentiles." },
      { q: "Where should data limitations be recorded?", a: "In the evaluation report and the model card, so users know where the model was not tested or may be weak." },
    ],
  },
};

export default explainers;
