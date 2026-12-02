import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-regression-classification/ml-regression-baseline": {
    summary:
      "Linear regression predicts a number as a weighted sum of the features plus an intercept, choosing the weights that make the squared errors as small as possible. Ridge and lasso add a penalty on the size of the weights, which trades a little bias for more stable predictions; lasso can also push weights to exactly zero. You compare them on held-out data with MAE and RMSE, and you read the residuals to see where each one goes wrong.",
    analogy: "The penalty is like a budget for how strongly the model may react to each feature: ridge spreads the budget thinly, lasso spends it on a few features and gives the rest nothing.",
    visuals: [
      {
        type: "compare",
        title: "Ordinary least squares, ridge and lasso",
        columns: [
          { title: "Ordinary least squares", points: ["Minimises squared error only", "No penalty on weights", "Unstable when features are correlated", "Easy baseline to explain"] },
          { title: "Ridge (L2)", points: ["Adds alpha times the sum of squared weights", "Shrinks all weights towards zero", "Keeps every feature", "Good with many correlated features"] },
          { title: "Lasso (L1)", points: ["Adds alpha times the sum of absolute weights", "Sets some weights exactly to zero", "Acts as feature selection", "Can pick one of two correlated features at random"] },
        ],
      },
      {
        type: "flow",
        title: "A fair regression comparison",
        steps: [
          { label: "Split", detail: "Hold out a test set before anything else" },
          { label: "Baseline", detail: "Predict the training mean or median" },
          { label: "Pipeline", detail: "StandardScaler then the linear model" },
          { label: "Tune alpha", detail: "Cross-validation on training data only" },
          { label: "Compare", detail: "MAE, RMSE and residual plots on the test set" },
        ],
      },
    ],
    keyPoints: [
      "Always compare against a naive baseline such as predicting the mean; a model that cannot beat it is not useful.",
      "Penalties depend on the scale of each feature, so scale features inside a pipeline before ridge or lasso.",
      "A coefficient means the change in the prediction for one unit of that feature with the others held fixed, in the units the model saw.",
      "MAE is the average size of an error; RMSE punishes large errors more, so RMSE much bigger than MAE signals a few big misses.",
      "Residual plots with curves or a funnel shape show the model is missing structure, not just noise.",
    ],
    terms: [
      { term: "Ordinary least squares", meaning: "Fitting weights that minimise the sum of squared prediction errors." },
      { term: "Regularisation", meaning: "A penalty on large weights that makes a model simpler and more stable." },
      { term: "Alpha", meaning: "The scikit-learn name for the penalty strength in Ridge and Lasso; larger means more shrinkage." },
      { term: "Residual", meaning: "The true value minus the predicted value for one row." },
      { term: "MAE", meaning: "Mean absolute error: the average size of the errors, in the target's units." },
      { term: "RMSE", meaning: "Root mean squared error: the square root of the average squared error, also in the target's units." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.datasets import fetch_california_housing\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LinearRegression, Ridge, Lasso\nfrom sklearn.metrics import mean_absolute_error, root_mean_squared_error\n\nX, y = fetch_california_housing(return_X_y=True)\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)\nfor m in [LinearRegression(), Ridge(alpha=1.0), Lasso(alpha=0.01)]:\n    pipe = make_pipeline(StandardScaler(), m).fit(X_tr, y_tr)\n    p = pipe.predict(X_te)\n    print(type(m).__name__, mean_absolute_error(y_te, p), root_mean_squared_error(y_te, p))",
      caption: "root_mean_squared_error exists from scikit-learn 1.4. The dataset downloads once and is cached.",
    },
    pitfalls: [
      "Comparing raw coefficients across features measured in different units and calling the biggest one the most important.",
      "Fitting the scaler on all the data before splitting, which leaks test information into training.",
      "Picking alpha by looking at test-set scores instead of cross-validation on the training set.",
    ],
    check: [
      { q: "Why must features be scaled before ridge or lasso?", a: "The penalty treats all weights the same, so a feature measured in small units needs a big weight and gets penalised more. Scaling puts every feature on a similar footing." },
      { q: "Your model has MAE 2.0 and RMSE 6.0. What does that suggest?", a: "Most errors are small but a few are very large, because RMSE squares errors before averaging. Look at the rows with the biggest residuals." },
      { q: "What is the difference in behaviour between ridge and lasso?", a: "Ridge shrinks all weights but keeps them non-zero; lasso can set some weights exactly to zero and drop those features." },
    ],
  },

  "ml-regression-classification/ml-classification-models": {
    summary:
      "A classifier predicts a category, and most scikit-learn classifiers can also give a probability for each class through predict_proba. Logistic regression draws a linear boundary and outputs probabilities, k-nearest neighbours votes among the closest training rows, and a decision tree asks a series of yes or no questions. By default predict uses a 0.5 cut-off for binary problems, but the right threshold depends on what a false alarm and a missed case cost.",
    analogy: "The probability is a weather forecast and the threshold is your rule for carrying an umbrella; the forecast stays the same, but the rule depends on how much you hate getting wet.",
    visuals: [
      {
        type: "compare",
        title: "Three classifiers on the same data",
        columns: [
          { title: "Logistic regression", points: ["Linear boundary in feature space", "Probabilities from a sigmoid", "Coefficients are readable", "Needs scaling for fair penalties"] },
          { title: "k-nearest neighbours", points: ["Stores the training data", "Votes among the k closest rows", "Distances need scaled features", "Slow to predict on large data"] },
          { title: "Decision tree", points: ["Series of threshold questions", "No scaling needed", "Easy to draw and explain", "Overfits if grown too deep"] },
        ],
      },
      {
        type: "flow",
        title: "From features to a decision",
        steps: [
          { label: "Features", detail: "One row describing a case" },
          { label: "Model", detail: "Fitted classifier" },
          { label: "Probability", detail: "predict_proba gives a score per class" },
          { label: "Threshold", detail: "Compare the positive-class score to a cut-off" },
          { label: "Action", detail: "Approve, review, alert or ignore" },
        ],
      },
    ],
    keyPoints: [
      "Fit all three models in pipelines so scaling is learned from training data only.",
      "k-NN and penalised logistic regression are sensitive to feature scale; trees are not.",
      "predict_proba gives scores between 0 and 1; whether they behave like true probabilities is a separate question called calibration.",
      "The 0.5 threshold is a default, not a rule; choose the threshold on validation data from the costs of each mistake.",
      "Report a baseline such as always predicting the most common class, especially when classes are imbalanced.",
    ],
    terms: [
      { term: "Logistic regression", meaning: "A linear model that turns a weighted sum into a probability with the sigmoid function." },
      { term: "k-nearest neighbours", meaning: "A model that predicts by majority vote of the k most similar training rows." },
      { term: "Decision tree", meaning: "A model that splits the data with simple if-then questions until it reaches a leaf." },
      { term: "predict_proba", meaning: "The scikit-learn method that returns a score for each class." },
      { term: "Decision threshold", meaning: "The score above which a row is labelled as the positive class." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.datasets import load_breast_cancer\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.neighbors import KNeighborsClassifier\nfrom sklearn.tree import DecisionTreeClassifier\n\nX, y = load_breast_cancer(return_X_y=True)\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, stratify=y, random_state=0)\nmodels = {\"logreg\": make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)),\n          \"knn\": make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=15)),\n          \"tree\": DecisionTreeClassifier(max_depth=4, random_state=0)}\nfor name, m in models.items():\n    print(name, m.fit(X_tr, y_tr).score(X_te, y_te), m.predict_proba(X_te[:1]))",
      caption: "score() reports accuracy for classifiers. The dataset ships with scikit-learn.",
    },
    pitfalls: [
      "Running k-NN on unscaled data, so one feature with large numbers decides every distance.",
      "Treating the 0.5 cut-off as fixed when missing a positive case costs far more than a false alarm.",
      "Tuning the threshold on the test set, which makes the final score look better than it will be in use.",
    ],
    check: [
      { q: "Which of the three models does not need feature scaling, and why?", a: "The decision tree, because each split compares one feature with a threshold, so the units of other features do not matter." },
      { q: "What does lowering the threshold from 0.5 to 0.2 usually do?", a: "More rows are labelled positive, so recall goes up and precision usually goes down." },
      { q: "What happens to k-NN as k grows very large?", a: "The prediction drifts towards the majority class for everyone, so the model underfits." },
    ],
  },

  "ml-regression-classification/ml-trees-ensembles": {
    summary:
      "A single decision tree is easy to read but changes a lot when the training data changes, which is high variance. A random forest averages many deep trees, each trained on a bootstrap sample with random feature choices, to cut variance. Gradient boosting builds shallow trees one after another, each fixing the errors of the ones before, which reduces bias and is often the strongest choice on tabular data.",
    analogy: "A forest is a panel of independent experts whose votes are averaged; boosting is one expert team where each new member studies the mistakes the team made so far.",
    visuals: [
      {
        type: "compare",
        title: "Tree, forest and boosting",
        columns: [
          { title: "Single tree", points: ["Low bias when deep, high variance", "Fast to train and predict", "Can be drawn and read", "Prune with max_depth or ccp_alpha"] },
          { title: "Random forest", points: ["Averages many deep trees", "Cuts variance, rarely overfits badly", "Trees train in parallel", "Works well with little tuning"] },
          { title: "Gradient boosting", points: ["Adds shallow trees in sequence", "Cuts bias step by step", "Needs learning rate and early stopping", "Often best accuracy on tables"] },
        ],
      },
      {
        type: "cycle",
        title: "How boosting adds one tree at a time",
        steps: [
          { label: "Predict", detail: "Current ensemble makes predictions" },
          { label: "Measure errors", detail: "Compute the gradient of the loss for each row" },
          { label: "Fit a small tree", detail: "New tree learns to predict those errors" },
          { label: "Add with a step size", detail: "Scale its output by the learning rate" },
        ],
      },
    ],
    keyPoints: [
      "Bias is error from a model that is too simple; variance is error from a model that is too sensitive to its training data.",
      "Random forests reduce variance by averaging; boosting reduces bias by adding trees that correct errors.",
      "HistGradientBoostingClassifier and HistGradientBoostingRegressor bin features into histograms, which makes them fast on large tables and lets them handle missing values natively.",
      "Impurity-based feature_importances_ favour features with many unique values; prefer permutation importance on held-out data.",
      "Forests and boosted models are harder to explain than one tree, so weigh accuracy against the need to justify each prediction.",
    ],
    terms: [
      { term: "Bagging", meaning: "Training each model on a random sample drawn with replacement and averaging the results." },
      { term: "Random forest", meaning: "Bagged decision trees that also consider a random subset of features at each split." },
      { term: "Gradient boosting", meaning: "Building trees in sequence so each one reduces the remaining loss of the ensemble." },
      { term: "Learning rate", meaning: "How much each new boosting tree is allowed to change the predictions." },
      { term: "Permutation importance", meaning: "How much a score drops when one feature's values are shuffled." },
      { term: "Pruning", meaning: "Limiting or cutting back a tree so it stops fitting noise." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.datasets import load_breast_cancer\nfrom sklearn.model_selection import cross_val_score\nfrom sklearn.tree import DecisionTreeClassifier\nfrom sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier\n\nX, y = load_breast_cancer(return_X_y=True)\nmodels = {\n    \"tree\": DecisionTreeClassifier(random_state=0),\n    \"forest\": RandomForestClassifier(n_estimators=300, n_jobs=-1, random_state=0),\n    \"boosting\": HistGradientBoostingClassifier(learning_rate=0.1, random_state=0),\n}\nfor name, m in models.items():\n    s = cross_val_score(m, X, y, cv=5, scoring=\"roc_auc\")\n    print(f\"{name:9s} {s.mean():.3f} +/- {s.std():.3f}\")",
      caption: "The spread across folds hints at variance: the single tree usually varies the most.",
    },
    pitfalls: [
      "Reading feature_importances_ as cause and effect, or trusting them when features are correlated.",
      "Turning up the number of boosting iterations without early stopping or a validation check, which overfits.",
      "Choosing the ensemble without checking whether a simpler, explainable model is nearly as good.",
    ],
    check: [
      { q: "Why does averaging many trees reduce variance?", a: "Each tree makes different mistakes because it saw different rows and features; averaging cancels much of that random error." },
      { q: "Why does boosting use shallow trees and a small learning rate?", a: "Each tree only needs to correct part of the error, and small steps make the ensemble less likely to fit noise." },
      { q: "When is a single pruned tree the better choice?", a: "When people must read and justify every decision and the ensemble is only slightly more accurate." },
    ],
  },
};

export default explainers;
