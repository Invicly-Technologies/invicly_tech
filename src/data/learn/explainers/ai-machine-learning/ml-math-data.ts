import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-math-data/ml-linear-algebra": {
    summary:
      "A feature table is a matrix: each row is one example and each column is one feature, so a row is a vector of numbers. A linear model's prediction is the dot product of that row with a weight vector, plus a bias, and NumPy computes it for every row at once with a matrix-vector product. Reading array shapes, such as (rows, features), is the skill that catches most bugs before they happen.",
    analogy:
      "A dot product is like a shopping bill: quantities times prices, added up into one total.",
    visuals: [
      {
        type: "flow",
        title: "From feature table to predictions",
        steps: [
          { label: "Feature matrix X", detail: "Shape (n, d): n rows, d features." },
          { label: "Weight vector w", detail: "Shape (d,): one weight per feature." },
          { label: "X @ w", detail: "Each row dotted with w gives shape (n,)." },
          { label: "Add bias b", detail: "A single number broadcast to every row." },
          { label: "Predictions", detail: "Shape (n,): one value per example." },
        ],
      },
    ],
    keyPoints: [
      "Rows are examples and columns are features; X.shape tells you (rows, features).",
      "Matrix multiplication needs the inner sizes to match: (n, d) @ (d,) gives (n,).",
      "A dot product multiplies matching entries and adds them; a norm measures a vector's length.",
      "Broadcasting stretches size-1 dimensions automatically, which is handy and also a source of silent bugs.",
      "A linear model's predictions are simply X @ w + b.",
    ],
    terms: [
      { term: "Vector", meaning: "An ordered list of numbers, such as one row of features." },
      { term: "Matrix", meaning: "A 2D grid of numbers; a feature table with rows and columns." },
      { term: "Dot product", meaning: "Sum of element-wise products of two equal-length vectors." },
      { term: "Norm", meaning: "The length of a vector; the L2 norm is the square root of the sum of squares." },
      { term: "Shape", meaning: "The size of each dimension of a NumPy array, such as (100, 3)." },
      { term: "Broadcasting", meaning: "NumPy's rule for combining arrays of different but compatible shapes." },
    ],
    example: {
      lang: "python",
      code: "import numpy as np\n\n# 3 houses x 2 features: size in m2, bedrooms\nX = np.array([[50.0, 1], [80.0, 2], [120.0, 3]])\nw = np.array([3000.0, 10000.0])   # price per m2, per bedroom\nb = 20000.0                        # base price\n\nprint(X.shape, w.shape)            # (3, 2) (2,)\npred = X @ w + b                   # shape (3,)\nprint(pred)                        # [180000. 280000. 410000.]\nprint(np.linalg.norm(w))           # length of the weight vector",
      caption: "Each prediction is one row dotted with the weights, plus the bias.",
    },
    pitfalls: [
      "Mixing shapes (n,) and (n, 1): subtracting them broadcasts to an (n, n) matrix without any error.",
      "Using * when you mean @: * multiplies element by element, @ does matrix multiplication.",
      "Forgetting which axis is which: axis=0 works down columns, axis=1 works across rows.",
    ],
    check: [
      { q: "X has shape (500, 8) and w has shape (8,). What is the shape of X @ w?", a: "(500,): one prediction per row." },
      { q: "What is the dot product of [1, 2, 3] and [4, 5, 6]?", a: "1x4 + 2x5 + 3x6 = 32." },
      { q: "What happens if you subtract an array of shape (5, 1) from one of shape (5,)?", a: "Broadcasting produces a (5, 5) array, which is almost always a bug." },
    ],
  },

  "ml-math-data/ml-stats-probability": {
    summary:
      "Statistics tells you how much to trust a number computed from a sample. You will simulate distributions, compute the mean, variance and standard error, work through conditional probability, and use the bootstrap to put a confidence interval around a result. You will also see why a strong correlation does not prove that one thing causes another.",
    analogy:
      "A sample is a spoonful of soup: it tells you about the pot, but a bigger or better-stirred spoonful tells you more.",
    visuals: [
      {
        type: "cycle",
        title: "The bootstrap loop",
        steps: [
          { label: "Start with your sample", detail: "n observed values." },
          { label: "Resample with replacement", detail: "Draw n values; some repeat, some are left out." },
          { label: "Compute the statistic", detail: "Mean, accuracy, or any other number." },
          { label: "Store it and repeat", detail: "Thousands of times." },
          { label: "Read the spread", detail: "2.5th and 97.5th percentiles give a 95 percent interval." },
        ],
      },
    ],
    keyPoints: [
      "A distribution describes how often each value occurs; a sample is a finite draw from it.",
      "Variance measures spread; the standard error measures how much a sample mean would vary between samples.",
      "Conditional probability, P(A given B), can be very different from P(B given A).",
      "Correlation measures how two variables move together; it does not prove cause and effect.",
      "The bootstrap estimates uncertainty for almost any statistic by resampling your data.",
    ],
    terms: [
      { term: "Distribution", meaning: "A description of how likely each possible value is." },
      { term: "Variance", meaning: "The average squared distance from the mean; its square root is the standard deviation." },
      { term: "Standard error", meaning: "The standard deviation divided by the square root of the sample size." },
      { term: "Conditional probability", meaning: "The probability of A once you know B happened, written P(A | B)." },
      { term: "Correlation", meaning: "A number from -1 to 1 showing how strongly two variables move together in a straight line." },
      { term: "Confidence interval", meaning: "A range that would capture the true value in a stated share of repeated samples." },
    ],
    example: {
      lang: "python",
      code: "import numpy as np\n\nrng = np.random.default_rng(0)\nsample = rng.normal(loc=50, scale=10, size=40)\n\nmean = sample.mean()\nsd = sample.std(ddof=1)               # sample standard deviation\nse = sd / np.sqrt(len(sample))        # standard error of the mean\n\nboot = [rng.choice(sample, size=len(sample), replace=True).mean() for _ in range(5000)]\nlo, hi = np.percentile(boot, [2.5, 97.5])\nprint(f\"mean {mean:.1f}, SE {se:.2f}, 95% bootstrap CI [{lo:.1f}, {hi:.1f}]\")",
      caption: "The bootstrap interval should be close to mean plus or minus about two standard errors.",
    },
    pitfalls: [
      "Using np.var or np.std with the default ddof=0 for a sample; pandas uses ddof=1, so results differ.",
      "Confusing P(positive test | disease) with P(disease | positive test).",
      "Reading a correlation as proof that changing one variable will change the other.",
    ],
    check: [
      { q: "Doubling the sample size changes the standard error by what factor?", a: "It divides it by the square root of 2, about 1.41." },
      { q: "Ice cream sales and drownings are correlated. Why is that not causation?", a: "Hot weather drives both; it is a confounding variable." },
      { q: "In a bootstrap, why resample with replacement?", a: "So each resample is a new, slightly different sample of the same size drawn from the data you have." },
    ],
  },

  "ml-math-data/ml-loss-gradient": {
    summary:
      "Training a model means finding the weights that make a loss function as small as possible. Gradient descent does this by repeatedly measuring the slope of the loss and taking a small step downhill, with the learning rate controlling the step size. Regularisation adds a penalty for large weights, which trades a little training accuracy for better results on new data.",
    analogy:
      "Gradient descent is walking down a foggy hill: you cannot see the bottom, so you feel which way the ground slopes and take a careful step.",
    visuals: [
      {
        type: "cycle",
        title: "One gradient descent loop",
        steps: [
          { label: "Predict", detail: "Use the current weights." },
          { label: "Measure loss", detail: "For example, mean squared error." },
          { label: "Compute gradient", detail: "Slope of the loss for each weight." },
          { label: "Step downhill", detail: "w = w - learning_rate x gradient." },
        ],
      },
      {
        type: "compare",
        title: "What the learning rate does",
        columns: [
          { title: "Too small", points: ["Tiny steps", "Loss falls very slowly", "Wastes compute", "May stop before converging"] },
          { title: "About right", points: ["Steady fall in loss", "Settles near the minimum", "Smooth training curve"] },
          { title: "Too large", points: ["Overshoots the minimum", "Loss bounces or grows", "Can produce inf or nan values"] },
        ],
      },
    ],
    keyPoints: [
      "A loss function turns prediction errors into one number to minimise.",
      "The gradient points uphill, so each update subtracts it, scaled by the learning rate.",
      "L2 regularisation shrinks all weights; L1 can push some exactly to zero.",
      "Plot training and validation loss together: a widening gap means overfitting.",
    ],
    terms: [
      { term: "Loss function", meaning: "A formula that scores how wrong the predictions are." },
      { term: "Gradient", meaning: "The slope of the loss with respect to each weight." },
      { term: "Learning rate", meaning: "The size of each gradient descent step." },
      { term: "Regularisation", meaning: "A penalty on large weights that discourages overfitting." },
      { term: "Overfitting", meaning: "Fitting noise in the training data so new data is predicted worse." },
    ],
    example: {
      lang: "python",
      code: "# Minimise loss(w) = (w - 3)^2; its gradient is 2 * (w - 3)\nw, lr = 0.0, 0.1\nfor step in range(25):\n    grad = 2 * (w - 3)\n    w = w - lr * grad\n    if step % 5 == 0:\n        print(step, round(w, 4), round((w - 3) ** 2, 6))\nprint(\"final w:\", round(w, 4))   # close to 3",
      caption: "Try lr=1.1: each step overshoots further and the loss grows instead of falling.",
    },
    pitfalls: [
      "Judging training only by training loss; it almost always keeps falling even while the model overfits.",
      "Using unscaled features with gradient descent, which makes some weights learn far faster than others.",
      "Mixing up scikit-learn's alpha (bigger means stronger penalty) with C in LogisticRegression (smaller means stronger).",
    ],
    check: [
      { q: "Why do we subtract the gradient rather than add it?", a: "The gradient points in the direction the loss increases, so subtracting it moves downhill." },
      { q: "Which penalty can set weights exactly to zero?", a: "L1 (lasso) regularisation." },
      { q: "Training loss keeps falling but validation loss starts rising. What is happening?", a: "The model is overfitting; stop earlier or add regularisation." },
    ],
  },

  "ml-math-data/ml-data-preprocessing": {
    summary:
      "Real data has gaps, text categories and columns on wildly different scales, and most models need clean numbers. scikit-learn's ColumnTransformer applies the right steps to each column type, such as imputing, encoding and scaling, and a Pipeline joins those steps to the model. Fitting the whole pipeline on the training split only keeps test data truly unseen.",
    analogy:
      "A pipeline is a recipe followed in the same order every time, so tonight's dish matches the one you tasted when you wrote it.",
    visuals: [
      {
        type: "tree",
        title: "A ColumnTransformer for mixed data",
        root: "ColumnTransformer",
        children: [
          { label: "Numeric columns", children: ["SimpleImputer(strategy=\"median\")", "StandardScaler()"] },
          { label: "Categorical columns", children: ["SimpleImputer(strategy=\"most_frequent\")", "OneHotEncoder(handle_unknown=\"ignore\")"] },
          { label: "Skewed amounts", children: ["Clip or log transform", "RobustScaler()"] },
          { label: "Everything else", children: ["remainder=\"drop\" by default"] },
        ],
      },
    ],
    keyPoints: [
      "Impute missing values with a statistic learned from the training data, and consider a missing-indicator column.",
      "One-hot encode unordered categories; set handle_unknown=\"ignore\" so new categories do not crash predictions.",
      "Scale numeric features for distance-based and gradient-based models; trees do not need it.",
      "Handle outliers on purpose: fix errors, clip extremes, or use robust scaling, and write down why.",
      "Fit the pipeline on training data only, then call predict on test data so no test statistics leak in.",
    ],
    terms: [
      { term: "Imputation", meaning: "Filling missing values, for example with the median of the column." },
      { term: "One-hot encoding", meaning: "Turning a category into one 0/1 column per possible value." },
      { term: "Standardisation", meaning: "Rescaling a column to mean 0 and standard deviation 1." },
      { term: "Pipeline", meaning: "A chain of preprocessing steps and a final estimator fitted as one object." },
      { term: "ColumnTransformer", meaning: "Applies different transformers to different groups of columns." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.compose import ColumnTransformer\nfrom sklearn.impute import SimpleImputer\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.pipeline import Pipeline, make_pipeline\nfrom sklearn.preprocessing import OneHotEncoder, StandardScaler\n\nnum = make_pipeline(SimpleImputer(strategy=\"median\"), StandardScaler())\ncat = make_pipeline(SimpleImputer(strategy=\"most_frequent\"), OneHotEncoder(handle_unknown=\"ignore\"))\npre = ColumnTransformer([(\"num\", num, [\"age\", \"income\"]), (\"cat\", cat, [\"plan\", \"region\"])])\nmodel = Pipeline([(\"pre\", pre), (\"clf\", LogisticRegression(max_iter=1000))])\n\nmodel.fit(X_train, y_train)          # learns medians, scales, categories from training only\nprint(model.score(X_test, y_test))   # test rows are only transformed, never fitted",
      caption: "X_train and X_test are pandas DataFrames with these four columns.",
    },
    pitfalls: [
      "Calling fit_transform on the whole dataset before splitting, which leaks test statistics into training.",
      "Dropping every row with a missing value, which can throw away much of the data and bias what is left.",
      "Deleting outliers automatically when some of them are the rare cases you most need to predict.",
    ],
    check: [
      { q: "Why fit the scaler on training data only?", a: "The test set stands in for future data; using its mean and spread leaks information the model would not have." },
      { q: "What does handle_unknown=\"ignore\" do in OneHotEncoder?", a: "A category not seen in training becomes all zeros instead of raising an error." },
      { q: "Does a random forest need feature scaling?", a: "No. Tree splits depend on value order, not scale, though scaling does no harm." },
    ],
  },
};

export default explainers;
