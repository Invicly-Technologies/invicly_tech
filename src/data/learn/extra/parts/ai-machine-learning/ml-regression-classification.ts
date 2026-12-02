import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ml-regression-classification/ml-regression-baseline": {
    plain: [
      "Regression means predicting a number: a house price, a delivery time, next week's sales. Linear regression is the simplest way to do it. It gives every feature a weight, multiplies, adds everything up and adds a starting value called the intercept. Training means finding the weights that make the predictions as close as possible to the true values.",
      "Close is measured by squared error. For each row you take the true value minus the prediction, square it and add all of those up. Ordinary least squares picks the weights that make that sum as small as it can be. Squaring means a big miss costs far more than a small one.",
      "Plain linear regression can get jumpy when features are similar to each other, such as house size in square metres and number of rooms. Ridge and lasso calm it down by adding a penalty for large weights. Ridge shrinks every weight a little. Lasso can shrink some weights all the way to zero, which removes those features.",
      "To judge the models you need two things. First, a baseline that just predicts the average, so you know what doing nothing clever scores. Second, error numbers on data the model never saw. MAE tells you the typical size of a miss. RMSE also counts the typical miss but gives extra weight to the big ones.",
    ],
    deepDive: [
      {
        heading: "What the penalty really does",
        body: "Ridge minimises the squared error plus alpha times the sum of squared weights. Lasso uses alpha times the sum of absolute weights instead (scikit-learn also scales the error term for Lasso, so alpha values are not directly comparable between the two). When alpha is zero, both behave like ordinary least squares. As alpha grows, weights shrink and the model becomes simpler: training error rises a little, but the model reacts less to noise, so error on new data often falls.\n\nThe shape of the penalty explains the difference. The squared penalty grows slowly near zero, so ridge has little reason to make a weight exactly zero. The absolute-value penalty keeps pushing with the same force all the way down, so lasso drives small weights to zero. With two strongly correlated features, ridge tends to share the weight between them, while lasso often keeps one and drops the other.",
        bullets: ["alpha = 0: same as ordinary least squares", "Larger alpha: smaller weights, simpler model", "RidgeCV and LassoCV pick alpha by cross-validation", "ElasticNet mixes both penalties with l1_ratio"],
      },
      {
        heading: "Why scaling changes coefficients",
        body: "A coefficient is measured in target units per feature unit. If you record distance in metres instead of kilometres, the coefficient for distance becomes a thousand times smaller, but the predictions of plain linear regression do not change at all. Ridge and lasso are different: their penalty only sees the size of the weight. A feature in small units needs a big weight, so it is penalised harder and shrinks more, purely because of the units you picked.\n\nStandardising each feature to mean 0 and standard deviation 1 fixes this. After scaling, each coefficient means the change in prediction for one standard deviation of that feature, so you can compare sizes more fairly. Do the scaling inside a Pipeline so that the mean and standard deviation are learned from the training folds only.",
        visual: {
          type: "flow",
          title: "Scaling inside a pipeline",
          steps: [
            { label: "Training rows", detail: "Only these reach fit" },
            { label: "StandardScaler.fit", detail: "Learns mean and standard deviation" },
            { label: "Transform", detail: "Each feature now has mean 0, sd 1" },
            { label: "Model.fit", detail: "Penalty now treats features fairly" },
            { label: "Test rows", detail: "Transformed with the training statistics" },
          ],
        },
      },
      {
        heading: "Reading residual plots",
        body: "A residual is the true value minus the prediction. Plot residuals against the predicted value. A healthy plot is a shapeless band around zero. A curve, such as residuals positive at both ends and negative in the middle, says the true relationship is not a straight line: try adding a squared term, a log transform or a non-linear model. A funnel that widens to the right says errors grow with the size of the target, which is common for prices and counts; modelling the log of the target often helps.\n\nAlso plot residuals against single features and against time if you have it. Errors that drift over time warn that the world is changing. A handful of huge residuals may be data errors, so look at those rows before you decide anything.",
        bullets: ["Shapeless band around zero: fine", "Curve: missing non-linear structure", "Funnel: error grows with the target", "Drift over time: the data is changing"],
      },
      {
        heading: "MAE, RMSE and which to report",
        body: "MAE is the mean of the absolute errors. It is easy to explain: on average we are off by 12,000 euros. RMSE squares the errors, averages them and takes the square root, so it is in the same units but weighs large errors more heavily. RMSE is always at least as large as MAE. If RMSE is close to MAE, errors are fairly even; if it is much larger, a few rows have big misses.\n\nPick the metric that matches the cost. If a miss of 20 is twice as bad as a miss of 10, MAE fits. If big misses are disproportionately harmful, such as running out of stock, RMSE fits. Report both alongside the baseline so readers see the real improvement. R squared is popular but hides the scale of errors, so do not report it alone.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Choosing a linear regression variant",
        root: "Linear regression for a numeric target",
        children: [
          { label: "Few features, need a plain explanation", children: ["Ordinary least squares", "Check residuals first"] },
          { label: "Many correlated features", children: ["Ridge", "Tune alpha with RidgeCV"] },
          { label: "Suspect many useless features", children: ["Lasso", "Tune alpha with LassoCV", "Check which weights hit zero"] },
          { label: "Both problems at once", children: ["ElasticNet", "Tune alpha and l1_ratio"] },
        ],
      },
    ],
    examples: [
      {
        title: "Comparing three models with cross-validation and a baseline",
        explanation: "You have a housing table and want to know if regularisation helps. Step 1: split off a test set and leave it alone. Step 2: build a DummyRegressor that predicts the training mean. Step 3: build pipelines that scale and then fit LinearRegression, RidgeCV and LassoCV. Step 4: score each with 5-fold cross-validation on the training set, using negative MAE because scikit-learn scorers treat higher as better. Step 5: pick the winner, then report its MAE and RMSE once on the test set. Expect all three linear models to beat the dummy clearly and to sit close to each other on this dataset.",
        code: {
          lang: "python",
          code: "from sklearn.dummy import DummyRegressor\nfrom sklearn.linear_model import LinearRegression, RidgeCV, LassoCV\nfrom sklearn.model_selection import cross_val_score\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\n\nmodels = {\"mean\": DummyRegressor(),\n          \"ols\": make_pipeline(StandardScaler(), LinearRegression()),\n          \"ridge\": make_pipeline(StandardScaler(), RidgeCV(alphas=[0.1, 1, 10, 100])),\n          \"lasso\": make_pipeline(StandardScaler(), LassoCV(random_state=0))}\nfor name, m in models.items():\n    s = -cross_val_score(m, X_tr, y_tr, cv=5, scoring=\"neg_mean_absolute_error\")\n    print(f\"{name:6s} MAE {s.mean():.3f}\")",
        },
      },
      {
        title: "Reading coefficients and residuals from a fitted ridge model",
        explanation: "After fitting, you want to explain the model. Step 1: pull the fitted Ridge step out of the pipeline and pair its coef_ with the feature names. Because the features were standardised, each value is the change in prediction for one standard deviation of that feature. Step 2: compute residuals on the test set. Step 3: plot residuals against predictions. If you see a funnel, try predicting the log of the target with TransformedTargetRegressor and compare MAE again.",
        code: {
          lang: "python",
          code: "import matplotlib.pyplot as plt\nimport pandas as pd\n\npipe = make_pipeline(StandardScaler(), Ridge(alpha=1.0)).fit(X_tr, y_tr)\ncoefs = pd.Series(pipe[-1].coef_, index=feature_names).sort_values()\nprint(coefs)\n\npred = pipe.predict(X_te)\nresid = y_te - pred\nplt.scatter(pred, resid, s=5, alpha=0.4)\nplt.axhline(0, color=\"black\")\nplt.xlabel(\"predicted\"); plt.ylabel(\"residual\")\nplt.show()",
        },
      },
    ],
    cheatSheet: [
      "Always report a DummyRegressor baseline next to your model",
      "Ridge = L2 penalty, shrinks all weights; Lasso = L1 penalty, can zero weights",
      "Scale features inside a Pipeline before Ridge, Lasso or ElasticNet",
      "MAE = mean of absolute errors; RMSE = square root of mean squared error; RMSE >= MAE",
      "root_mean_squared_error is in sklearn.metrics from scikit-learn 1.4",
      "Use RidgeCV or LassoCV to choose alpha by cross-validation",
      "Funnel-shaped residuals: try modelling log(target)",
    ],
    quiz: [
      {
        q: "Which model is most likely to set some coefficients exactly to zero?",
        options: ["Ordinary least squares", "Ridge", "Lasso", "A DummyRegressor"],
        answer: 2,
        why: "The L1 penalty keeps pushing small weights with constant force, so lasso drives some of them to zero.",
      },
      {
        q: "You change a feature from kilometres to metres. Which models' predictions can change?",
        options: ["Only ordinary least squares", "Ridge and lasso", "None of them", "Only the DummyRegressor"],
        answer: 1,
        why: "Penalised models see the size of the weight, which depends on units; plain least squares predictions do not.",
      },
      {
        q: "A residual plot shows errors spreading wider as predictions grow. What is a sensible next step?",
        options: ["Model the log of the target", "Remove the intercept", "Increase the test set size", "Switch from MAE to accuracy"],
        answer: 0,
        why: "A funnel means error grows with the target, and a log transform often makes the spread even.",
      },
      {
        q: "Model A has MAE 10 and RMSE 11. Model B has MAE 9 and RMSE 25. What is true?",
        options: ["B is better in every way", "A has no large errors at all", "RMSE cannot be larger than MAE", "B is better on typical rows but has some very large misses"],
        answer: 3,
        why: "B's lower MAE means smaller typical errors, but its much higher RMSE reveals a few big misses.",
      },
      {
        q: "Where should you choose alpha for ridge regression?",
        options: ["On the test set", "With cross-validation on the training set", "By picking the largest value offered", "By making all coefficients equal"],
        answer: 1,
        why: "Choosing on the test set leaks it into model selection; cross-validation keeps the test set honest.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Load the diabetes dataset from scikit-learn, split it 80/20 and compare a DummyRegressor with LinearRegression by MAE on the test set.",
        hint: "load_diabetes(return_X_y=True) returns X and y; DummyRegressor predicts the training mean by default.",
        solution: "from sklearn.datasets import load_diabetes\nfrom sklearn.dummy import DummyRegressor\nfrom sklearn.linear_model import LinearRegression\nfrom sklearn.metrics import mean_absolute_error\nfrom sklearn.model_selection import train_test_split\nX, y = load_diabetes(return_X_y=True)\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=0)\nfor m in [DummyRegressor(), LinearRegression()]:\n    print(type(m).__name__, mean_absolute_error(y_te, m.fit(X_tr, y_tr).predict(X_te)))",
      },
      {
        level: "medium",
        task: "Fit Lasso with alpha values 0.01, 0.1, 1 and 10 on the scaled diabetes data and print how many coefficients are exactly zero for each.",
        hint: "Use a pipeline with StandardScaler; the fitted Lasso is pipe[-1] and its weights are in coef_.",
        solution: "import numpy as np\nfrom sklearn.linear_model import Lasso\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfor a in [0.01, 0.1, 1, 10]:\n    pipe = make_pipeline(StandardScaler(), Lasso(alpha=a)).fit(X_tr, y_tr)\n    print(a, int(np.sum(pipe[-1].coef_ == 0)), \"of\", X.shape[1], \"are zero\")\n# Expect more zeros as alpha grows.",
      },
      {
        level: "hard",
        task: "On the California housing data, compare Ridge on the raw target with Ridge on log(target) using TransformedTargetRegressor. Report MAE and RMSE on the original scale for both.",
        hint: "TransformedTargetRegressor(regressor=..., func=np.log1p, inverse_func=np.expm1) returns predictions on the original scale.",
        solution: "import numpy as np\nfrom sklearn.compose import TransformedTargetRegressor\nfrom sklearn.metrics import mean_absolute_error, root_mean_squared_error\nbase = make_pipeline(StandardScaler(), Ridge(alpha=1.0))\nlogm = TransformedTargetRegressor(regressor=make_pipeline(StandardScaler(), Ridge(alpha=1.0)),\n                                  func=np.log1p, inverse_func=np.expm1)\nfor name, m in [(\"raw\", base), (\"log\", logm)]:\n    p = m.fit(X_tr, y_tr).predict(X_te)\n    print(name, mean_absolute_error(y_te, p), root_mean_squared_error(y_te, p))\n# Compare on the original scale so the numbers are like for like.",
      },
    ],
    faq: [
      { q: "Is linear regression still worth learning when boosting models exist?", a: "Yes. It is fast, easy to explain and a strong baseline. If a complex model barely beats it, the simpler model is often the better choice." },
      { q: "What is a good RMSE?", a: "There is no universal number, because RMSE is in the target's units. Compare it with a naive baseline and with what error the business can live with." },
      { q: "Should I use ridge or lasso?", a: "Try both with cross-validation. Ridge is usually safer with many correlated features; lasso helps when you expect only a few features to matter and want a smaller model." },
      { q: "Can I say a feature causes the target because its coefficient is large?", a: "No. A coefficient shows association given the other features in the model. Causal claims need experiments or careful causal methods." },
    ],
  },

  "ml-regression-classification/ml-classification-models": {
    plain: [
      "Classification means predicting a category: spam or not spam, which of three plant species, will this customer leave or stay. With two categories it is called binary classification, and we usually call the interesting one the positive class, even when it is bad news like fraud.",
      "Logistic regression adds up weighted features like linear regression, then squeezes the result into a number between 0 and 1. k-nearest neighbours looks at the k training rows most similar to the new one and lets them vote. A decision tree asks questions such as is income above 30,000, and follows the answers down to a leaf.",
      "Most classifiers can give you a score for each class, not only a label. In scikit-learn that is predict_proba. A score of 0.8 for fraud means the model leans strongly towards fraud. The plain predict method turns that score into a label using a cut-off of 0.5 for two classes.",
      "That cut-off is called the decision threshold, and you are allowed to move it. If missing a sick patient is far worse than a false alarm, you lower the threshold so the model flags more cases. You pick the threshold using validation data and the real costs, never the test set.",
    ],
    deepDive: [
      {
        heading: "How logistic regression turns a sum into a probability",
        body: "Logistic regression computes z, a weighted sum of the features plus an intercept, exactly like linear regression. It then applies the sigmoid function, 1 / (1 + e to the power minus z), which maps any number to the range 0 to 1. When z is 0 the score is 0.5, so the decision boundary at the default threshold is the set of points where the weighted sum is zero: a straight line in two dimensions, a flat plane in more.\n\nA coefficient changes the log-odds of the positive class by that amount for one unit of the feature. In scikit-learn, LogisticRegression applies an L2 penalty by default with strength set by C, where smaller C means a stronger penalty. Because of that penalty, scaling the features matters here too. It is fitted by minimising log loss, which strongly punishes confident wrong answers.",
        bullets: ["Sigmoid maps any number to 0 to 1", "Boundary is linear in the features", "C is the inverse of penalty strength; default C = 1.0", "Raise max_iter if you see a convergence warning"],
      },
      {
        heading: "k-NN: distance is everything",
        body: "k-NN does almost no work at fit time; it stores the training data. At predict time it measures the distance from the new row to every stored row, takes the k closest and reports the share of each class among them as the probability. The default in scikit-learn is k = 5 with Euclidean distance.\n\nDistance adds up differences across features, so a feature measured in thousands will swamp one measured in fractions. Scale first. Small k gives jagged boundaries that follow noise; large k gives smooth boundaries that can miss real detail. Because it compares against many stored rows, prediction gets slow as data grows, and in many dimensions all points start to look equally far apart, which weakens the idea of a near neighbour.",
        visual: {
          type: "compare",
          title: "Small k versus large k",
          columns: [
            { title: "k = 1", points: ["Copies the closest row", "Training accuracy near 100 percent", "Very sensitive to noisy labels", "High variance"] },
            { title: "k = 15 to 50", points: ["Smooth boundary", "Probabilities in finer steps", "Can blur small groups", "Higher bias, lower variance"] },
          ],
        },
      },
      {
        heading: "Decision trees for classification",
        body: "A classification tree picks, at each node, the feature and threshold that best separate the classes, measured by Gini impurity or entropy. It repeats this on each side until a stopping rule is met. A leaf predicts the class share among training rows that reached it, so predict_proba from a tree often gives a few repeated values, and a fully grown tree gives mostly 0 and 1.\n\nWithout limits a tree keeps splitting until every leaf is pure, which memorises the training data. Use max_depth, min_samples_leaf or cost-complexity pruning with ccp_alpha to stop it early. Trees need no scaling and handle mixed feature types well, and you can draw a shallow tree with plot_tree to explain it to non-specialists.",
      },
      {
        heading: "Choosing and tuning the decision threshold",
        body: "The threshold turns scores into actions. Lower it and you catch more positives but raise more false alarms; raise it and you get fewer alarms but miss more positives. The right point depends on the cost of each mistake and on how many cases people can review.\n\nUse a validation set or cross-validation to choose it. scikit-learn 1.5 added TunedThresholdClassifierCV, which searches for the threshold that maximises a chosen score using internal cross-validation, and FixedThresholdClassifier, which applies a threshold you set. You can also do it by hand: get validation probabilities, try thresholds from 0.05 to 0.95, compute your metric or cost at each, and keep the best. Then report results on the untouched test set using that fixed threshold.",
        bullets: ["Lower threshold: higher recall, lower precision", "Higher threshold: higher precision, lower recall", "TunedThresholdClassifierCV: added in scikit-learn 1.5", "Fix the threshold before you touch the test set"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Threshold tuning loop",
        steps: [
          { label: "Score validation rows", detail: "Get predict_proba for the positive class" },
          { label: "Try a threshold", detail: "Turn scores into labels" },
          { label: "Count mistakes", detail: "False positives and false negatives" },
          { label: "Apply costs", detail: "Total cost at this threshold" },
          { label: "Move the threshold", detail: "Keep the lowest-cost value" },
        ],
      },
    ],
    examples: [
      {
        title: "Same data, three models, honest comparison",
        explanation: "You want to compare three classifiers on the breast cancer dataset. Step 1: split with stratify=y so both sets keep the same class balance. Step 2: add a DummyClassifier that always predicts the most frequent class; its accuracy is about 63 percent here, so anything below that is useless. Step 3: wrap logistic regression and k-NN in pipelines with StandardScaler. Step 4: use 5-fold cross-validation with log loss as well as accuracy, because log loss checks the probabilities, not just the labels. Expect logistic regression to do very well on this dataset, k-NN close behind and the single tree a little worse.",
        code: {
          lang: "python",
          code: "from sklearn.dummy import DummyClassifier\nfrom sklearn.model_selection import cross_validate\n\nmodels[\"dummy\"] = DummyClassifier(strategy=\"most_frequent\")\nfor name, m in models.items():\n    r = cross_validate(m, X_tr, y_tr, cv=5,\n                       scoring=[\"accuracy\", \"neg_log_loss\"])\n    print(f\"{name:6s} acc {r['test_accuracy'].mean():.3f} \"\n          f\"logloss {-r['test_neg_log_loss'].mean():.3f}\")",
        },
      },
      {
        title: "Picking a threshold for a screening tool",
        explanation: "A clinic wants to flag patients for a follow-up test. Missing a positive case is judged ten times worse than an unneeded follow-up. Step 1: hold out a validation set from the training data. Step 2: fit logistic regression on the rest and score the validation rows. Step 3: for each threshold, count false negatives and false positives and compute 10 times FN plus FP. Step 4: keep the threshold with the lowest cost; expect it to be well below 0.5. Step 5: apply that fixed threshold to the test set once and report recall and precision. The data here is a teaching dataset, not clinical advice.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.metrics import confusion_matrix\n\nX_fit, X_val, y_fit, y_val = train_test_split(X_tr, y_tr, stratify=y_tr, random_state=1)\nclf = models[\"logreg\"].fit(X_fit, y_fit)\np = clf.predict_proba(X_val)[:, 1]\nbest = None\nfor t in np.arange(0.05, 0.96, 0.05):\n    tn, fp, fn, tp = confusion_matrix(y_val, p >= t).ravel()\n    cost = 10 * fn + fp\n    if best is None or cost < best[1]:\n        best = (t, cost)\nprint(\"threshold\", round(best[0], 2), \"cost\", best[1])",
        },
      },
    ],
    cheatSheet: [
      "predict_proba(X)[:, 1] gives the positive-class score for binary problems",
      "predict uses a 0.5 cut-off on that score for binary classifiers",
      "Scale features for k-NN and logistic regression; trees do not need it",
      "LogisticRegression: smaller C means a stronger penalty",
      "KNeighborsClassifier default n_neighbors = 5",
      "Limit trees with max_depth, min_samples_leaf or ccp_alpha",
      "Use stratify=y in train_test_split for classification",
      "TunedThresholdClassifierCV picks a threshold by cross-validation (scikit-learn 1.5+)",
    ],
    quiz: [
      {
        q: "Which classifier is least affected by changing one feature from grams to kilograms?",
        options: ["k-nearest neighbours", "Logistic regression with an L2 penalty", "Decision tree", "All are affected equally"],
        answer: 2,
        why: "A tree compares one feature to a threshold at a time, so the units only move the threshold.",
      },
      {
        q: "You lower the decision threshold from 0.5 to 0.3. What usually happens?",
        options: ["Recall rises and precision falls", "Precision rises and recall falls", "Both always rise", "Nothing, because probabilities do not change"],
        answer: 0,
        why: "More rows pass the lower bar, so more true positives are caught along with more false alarms.",
      },
      {
        q: "A k-NN model with k = 1 scores 100 percent on training data and 82 percent on test data. What is happening?",
        options: ["The model is underfitting", "The test set is too large", "Scaling made the model perfect", "The model is overfitting by copying training rows"],
        answer: 3,
        why: "With k = 1 each training row is its own nearest neighbour, so training accuracy is meaningless.",
      },
      {
        q: "Why compare classifiers with log loss as well as accuracy?",
        options: ["Log loss is easier to explain to managers", "Log loss checks the quality of the probabilities, not just the labels", "Accuracy cannot be computed with cross-validation", "Log loss ignores wrong predictions"],
        answer: 1,
        why: "Two models can have equal accuracy while one gives far better probability scores.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Train a DecisionTreeClassifier with max_depth 3 on the iris dataset and print the predicted probabilities for the first five test rows.",
        hint: "load_iris(return_X_y=True); predict_proba returns one column per class.",
        solution: "from sklearn.datasets import load_iris\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.tree import DecisionTreeClassifier\nX, y = load_iris(return_X_y=True)\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)\ntree = DecisionTreeClassifier(max_depth=3, random_state=0).fit(X_tr, y_tr)\nprint(tree.predict_proba(X_te[:5]).round(2))",
      },
      {
        level: "medium",
        task: "On the breast cancer data, compare k-NN with and without StandardScaler for k in 1, 5, 15 and 50 using 5-fold cross-validated accuracy.",
        hint: "Build two pipelines per k: KNeighborsClassifier alone and make_pipeline(StandardScaler(), KNeighborsClassifier(...)).",
        solution: "from sklearn.model_selection import cross_val_score\nfrom sklearn.neighbors import KNeighborsClassifier\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfor k in [1, 5, 15, 50]:\n    raw = cross_val_score(KNeighborsClassifier(k), X_tr, y_tr, cv=5).mean()\n    sc = cross_val_score(make_pipeline(StandardScaler(), KNeighborsClassifier(k)), X_tr, y_tr, cv=5).mean()\n    print(k, round(raw, 3), round(sc, 3))\n# Expect the scaled version to be clearly better.",
      },
      {
        level: "hard",
        task: "Use TunedThresholdClassifierCV to choose a threshold for logistic regression that maximises balanced accuracy, then compare test recall and precision with the default 0.5 model.",
        hint: "TunedThresholdClassifierCV(estimator, scoring=\"balanced_accuracy\", cv=5); the chosen value is in best_threshold_. Needs scikit-learn 1.5 or later.",
        solution: "from sklearn.model_selection import TunedThresholdClassifierCV\nfrom sklearn.metrics import precision_score, recall_score\nbase = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(X_tr, y_tr)\ntuned = TunedThresholdClassifierCV(base, scoring=\"balanced_accuracy\", cv=5).fit(X_tr, y_tr)\nprint(\"threshold\", round(tuned.best_threshold_, 3))\nfor name, m in [(\"default\", base), (\"tuned\", tuned)]:\n    p = m.predict(X_te)\n    print(name, recall_score(y_te, p), precision_score(y_te, p))",
      },
    ],
    faq: [
      { q: "Is logistic regression a regression or a classification model?", a: "It is used for classification. The name comes from the fact that it fits a linear model to the log-odds of the class, then turns that into a probability." },
      { q: "How do I choose k for k-nearest neighbours?", a: "Try several values with cross-validation on scaled data. Odd values avoid ties in binary problems, and values from about 5 to 50 are a common starting range." },
      { q: "Are predict_proba scores real probabilities?", a: "Not always. Some models are over- or under-confident. Check with a calibration curve and calibrate if you need the scores to match real frequencies." },
      { q: "Why not always use 0.5 as the threshold?", a: "Because mistakes rarely cost the same. The best threshold balances the cost of false alarms against the cost of missed cases." },
    ],
  },

  "ml-regression-classification/ml-trees-ensembles": {
    plain: [
      "A decision tree is a flowchart of questions learned from data. It is easy to draw and explain. Its weakness is that a small change in the training rows can produce a very different tree. That jumpiness is called high variance, and it makes single trees less reliable on new data.",
      "A random forest fixes this by growing hundreds of trees, each on a slightly different random sample of the rows, and each looking at a random handful of features at every split. The forest averages their answers. Individual trees make different mistakes, and averaging cancels much of that noise.",
      "Gradient boosting takes another route. It builds small trees one at a time. Each new tree looks at what the current team still gets wrong and tries to fix part of it. After a few hundred rounds the team is very accurate. Boosted trees often win on spreadsheet-style data.",
      "There is a price. Forests and boosted models are much harder to explain than one tree, use more memory and take longer to train. Feature importance numbers help, but they can mislead. Choose the simplest model that does the job well enough for its users.",
    ],
    deepDive: [
      {
        heading: "Bias and variance in plain terms",
        body: "Imagine training the same kind of model on many different samples of data from the same source. Bias is how far the average prediction is from the truth: a straight line fitted to a curve is wrong in the same way every time. Variance is how much the predictions change from sample to sample: a deep tree fits each sample's quirks, so it changes a lot.\n\nTest error comes from bias, variance and noise that no model can remove. Simple models tend to have high bias and low variance; flexible models the reverse. A shallow tree underfits; a fully grown tree overfits. Ensembles attack one side each: forests average flexible trees to cut variance, and boosting stacks simple trees to cut bias.",
        visual: {
          type: "layers",
          title: "Where test error comes from",
          layers: [
            { label: "Test error", detail: "What you measure on new data" },
            { label: "Bias", detail: "Model too simple; wrong in the same way each time" },
            { label: "Variance", detail: "Model too sensitive to its training sample" },
            { label: "Irreducible noise", detail: "Randomness no model can predict" },
          ],
        },
      },
      {
        heading: "Inside a random forest",
        body: "Each tree in a random forest is trained on a bootstrap sample: rows drawn with replacement, so some appear twice and roughly a third are left out. At every split the tree considers only a random subset of features. In scikit-learn, RandomForestClassifier defaults to the square root of the number of features, and RandomForestRegressor defaults to all features, so the regressor relies mainly on row sampling.\n\nThese two sources of randomness make the trees different from each other, which is what makes averaging work. Trees are usually grown deep and are trained independently, so n_jobs=-1 uses all CPU cores. The rows a tree did not see can score it for free: set oob_score=True to get an out-of-bag estimate without a separate validation set.",
        bullets: ["n_estimators: number of trees (default 100)", "max_features: features tried per split", "min_samples_leaf: smooths very deep trees", "oob_score=True: free validation estimate"],
      },
      {
        heading: "Gradient boosting with HistGradientBoosting",
        body: "Boosting starts with a constant prediction, then repeatedly fits a small tree to the gradient of the loss, which for squared error is simply the residuals, and adds a scaled-down version of that tree. The learning rate sets the scale. Smaller rates need more trees but usually generalise better.\n\nHistGradientBoostingClassifier and HistGradientBoostingRegressor first bucket each feature into at most 255 bins, which makes training much faster than the older GradientBoosting classes on large data. They accept missing values without imputation and can treat categorical features natively. Early stopping holds back part of the training data and stops adding trees when the validation score stops improving; by default it switches on automatically when there are more than 10,000 rows. Key settings are learning_rate, max_iter, max_leaf_nodes and l2_regularization.",
        bullets: ["Start with learning_rate 0.1 and early stopping", "max_iter caps the number of trees", "Missing values handled without imputation", "Much faster than GradientBoostingClassifier on big data"],
      },
      {
        heading: "Feature importance without fooling yourself",
        body: "Tree models expose feature_importances_, the total impurity decrease each feature caused across all splits. It is computed on training data and it favours features with many distinct values, such as IDs or continuous noise, so a random column can look important.\n\nPermutation importance is more trustworthy. You take a fitted model and a held-out set, shuffle one feature's column, and measure how much the score drops. A big drop means the model relies on that feature for good predictions on new data. Two warnings apply. If two features are strongly correlated, shuffling one barely hurts because the other carries the same information, so both can look unimportant. And importance describes the model, not the real world: it does not tell you that changing a feature would change the outcome.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Tuning knobs by model",
        root: "Tree-based models",
        children: [
          { label: "DecisionTree", children: ["max_depth", "min_samples_leaf", "ccp_alpha"] },
          { label: "RandomForest", children: ["n_estimators", "max_features", "min_samples_leaf", "n_jobs"] },
          { label: "HistGradientBoosting", children: ["learning_rate", "max_iter", "max_leaf_nodes", "l2_regularization", "early_stopping"] },
        ],
      },
    ],
    examples: [
      {
        title: "Watching a tree overfit and pruning it back",
        explanation: "Step 1: train trees with max_depth from 1 to 15 on a training set. Step 2: record training and validation accuracy for each. Step 3: plot both. Expect training accuracy to climb to 100 percent while validation accuracy peaks around depth 3 to 6 and then flattens or falls. That gap is variance. Step 4: pick the depth at the validation peak, or use cost_complexity_pruning_path to get candidate ccp_alpha values and choose one by cross-validation.",
        code: {
          lang: "python",
          code: "from sklearn.model_selection import validation_curve\nfrom sklearn.tree import DecisionTreeClassifier\n\ndepths = list(range(1, 16))\ntrain_s, val_s = validation_curve(\n    DecisionTreeClassifier(random_state=0), X_tr, y_tr,\n    param_name=\"max_depth\", param_range=depths, cv=5)\nfor d, t, v in zip(depths, train_s.mean(1), val_s.mean(1)):\n    print(f\"depth {d:2d} train {t:.3f} val {v:.3f}\")",
        },
      },
      {
        title: "Comparing accuracy, training time and importance",
        explanation: "You must recommend a model for a churn table with 50,000 rows. Step 1: time fit for a pruned tree, a random forest and HistGradientBoosting. Step 2: compute ROC-AUC on a validation set. Step 3: run permutation_importance on the validation set for the best model. Step 4: write a short table: score, fit time, prediction time and how easy each is to explain. A typical outcome is boosting slightly ahead on score, the forest close behind and the tree far easier to explain. Your recommendation should name the trade-off, not just the top score.",
        code: {
          lang: "python",
          code: "import time\nfrom sklearn.inspection import permutation_importance\nfrom sklearn.metrics import roc_auc_score\n\nfor name, m in models.items():\n    t0 = time.perf_counter(); m.fit(X_fit, y_fit)\n    fit_s = time.perf_counter() - t0\n    auc = roc_auc_score(y_val, m.predict_proba(X_val)[:, 1])\n    print(f\"{name:9s} auc {auc:.3f} fit {fit_s:.2f}s\")\n\nr = permutation_importance(models[\"boosting\"], X_val, y_val,\n                           scoring=\"roc_auc\", n_repeats=10, random_state=0)\nprint(r.importances_mean.round(4))",
        },
      },
    ],
    cheatSheet: [
      "Single tree: readable, high variance; prune with max_depth or ccp_alpha",
      "Random forest: bootstrap rows plus random features per split, then average",
      "RandomForestClassifier max_features default is sqrt; the regressor default is all features",
      "HistGradientBoosting: binned features, native missing values, fast on large data",
      "Boosting: smaller learning_rate needs more trees; use early stopping",
      "Prefer permutation_importance on held-out data over feature_importances_",
      "Correlated features share importance, so both can look weak",
    ],
    quiz: [
      {
        q: "What is the main way a random forest improves on a single deep tree?",
        options: ["It reduces bias by using shallower trees", "It reduces variance by averaging many different trees", "It removes the need for any training data", "It makes the model easier to explain"],
        answer: 1,
        why: "Averaging trees trained on different samples and features cancels much of their individual error.",
      },
      {
        q: "In gradient boosting, what does each new tree try to predict?",
        options: ["The original target from scratch", "A random subset of labels", "The remaining errors (gradients) of the current ensemble", "The feature importances"],
        answer: 2,
        why: "Each tree fits the gradient of the loss, which for squared error is the residual.",
      },
      {
        q: "Why can impurity-based feature_importances_ mislead?",
        options: ["They favour features with many unique values and are computed on training data", "They are always negative", "They only work for regression", "They require scaled features"],
        answer: 0,
        why: "High-cardinality features get more chances to split, so even random columns can look important.",
      },
      {
        q: "Two features carry nearly the same information. What does permutation importance tend to show?",
        options: ["Both look very important", "Only the first column looks important", "The model crashes", "Both can look less important than they really are"],
        answer: 3,
        why: "Shuffling one barely hurts because the model can still use the other, so each gets a small drop.",
      },
      {
        q: "Which change usually makes a boosted model less likely to overfit?",
        options: ["Larger learning rate", "Removing early stopping", "Smaller learning rate with early stopping", "Growing each tree to full depth"],
        answer: 2,
        why: "Small steps and stopping when validation stops improving limit how closely the model fits noise.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Train a RandomForestClassifier with oob_score=True on the breast cancer data and print the out-of-bag score next to the test accuracy.",
        hint: "After fit, the out-of-bag accuracy is in oob_score_.",
        solution: "from sklearn.ensemble import RandomForestClassifier\nrf = RandomForestClassifier(n_estimators=300, oob_score=True, n_jobs=-1, random_state=0)\nrf.fit(X_tr, y_tr)\nprint(\"oob\", round(rf.oob_score_, 3), \"test\", round(rf.score(X_te, y_te), 3))\n# The two numbers should be close.",
      },
      {
        level: "medium",
        task: "Add a column of random numbers to the data, train a random forest, and compare its impurity importance with its permutation importance on the test set.",
        hint: "np.column_stack adds the column; permutation_importance is in sklearn.inspection.",
        solution: "import numpy as np\nfrom sklearn.inspection import permutation_importance\nrng = np.random.default_rng(0)\nX_tr2 = np.column_stack([X_tr, rng.normal(size=len(X_tr))])\nX_te2 = np.column_stack([X_te, rng.normal(size=len(X_te))])\nrf = RandomForestClassifier(n_estimators=300, random_state=0).fit(X_tr2, y_tr)\nprint(\"impurity\", rf.feature_importances_[-1].round(4))\nr = permutation_importance(rf, X_te2, y_te, n_repeats=10, random_state=0)\nprint(\"permutation\", r.importances_mean[-1].round(4))\n# Expect impurity > 0 and permutation close to 0 for the noise column.",
      },
      {
        level: "hard",
        task: "Compare a pruned tree, a random forest and HistGradientBoostingClassifier with 5-fold cross-validated ROC-AUC, and record mean, standard deviation and total fit time for each. Write two sentences recommending one.",
        hint: "cross_validate returns test_score and fit_time arrays.",
        solution: "from sklearn.model_selection import cross_validate\nfor name, m in models.items():\n    r = cross_validate(m, X, y, cv=5, scoring=\"roc_auc\")\n    print(f\"{name:9s} {r['test_score'].mean():.3f} +/- {r['test_score'].std():.3f} \"\n          f\"fit {r['fit_time'].sum():.2f}s\")\n# Example write-up: boosting and the forest score within noise of each other;\n# the forest needs less tuning, so we pick it. The pruned tree is kept as an\n# explainable fallback because it is only a few points behind.",
      },
    ],
    faq: [
      { q: "Random forest or gradient boosting: which should I try first?", a: "A random forest works well with almost no tuning, so it is a good first ensemble. Gradient boosting often scores a bit higher but needs learning rate and early stopping set sensibly." },
      { q: "Do I need to scale features for tree models?", a: "No. Trees split on thresholds of one feature at a time, so scaling does not change the splits." },
      { q: "What about XGBoost, LightGBM and CatBoost?", a: "They are separate gradient boosting libraries with similar ideas and extra features. HistGradientBoosting in scikit-learn was inspired by LightGBM and is a good starting point without extra installs." },
      { q: "How many trees should a random forest have?", a: "More trees rarely hurt accuracy, only time and memory. A few hundred is usually enough; check that the score has stopped changing as you add more." },
    ],
  },
};

export default extra;
