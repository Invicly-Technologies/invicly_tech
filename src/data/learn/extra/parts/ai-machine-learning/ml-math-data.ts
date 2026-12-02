import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ml-math-data/ml-linear-algebra": {
    plain: [
      "Linear algebra sounds scary, but in machine learning it mostly means working with lists and tables of numbers. A vector is a list, like the size, bedrooms and age of one house. A matrix is a table, like many houses stacked as rows. Your dataset is already a matrix.",
      "A linear model gives each feature a weight. To predict one house's price, you multiply each feature by its weight and add the results, then add a fixed starting amount called the bias. Multiplying matching entries and adding them up is called a dot product.",
      "NumPy, the main Python library for numbers, can do this for every row at once. You write X @ w and get one prediction per row. This is fast because NumPy runs the loop in optimised compiled code instead of slow Python.",
      "The most useful habit is checking shapes. A shape like (100, 3) means 100 rows and 3 columns. Before multiplying, ask whether the sizes line up. Most beginner bugs in NumPy are shape mistakes that run without errors but give nonsense.",
    ],
    deepDive: [
      {
        heading: "Shapes: the grammar of NumPy",
        body: "Every array has a shape. A feature matrix X with 1,000 rows and 5 features has shape (1000, 5). One row, X[0], has shape (5,). One column, X[:, 0], has shape (1000,). A weight vector for 5 features has shape (5,).\n\nMatrix multiplication A @ B needs the last size of A to equal the first size of B. (1000, 5) @ (5,) works and returns (1000,). (1000, 5) @ (1000,) raises a ValueError, which is good: NumPy caught the mistake. Multiplying two matrices, (1000, 5) @ (5, 3), gives (1000, 3), for example three outputs per row. Print shapes often, and add assert X.shape[1] == w.shape[0] in code you reuse.",
        bullets: [
          "(n, d) @ (d,) gives (n,)",
          "(n, d) @ (d, k) gives (n, k)",
          "X.T flips (n, d) into (d, n)",
          "reshape(-1, 1) turns (n,) into (n, 1)",
        ],
      },
      {
        heading: "Dot products, norms and distance",
        body: "The dot product of a and b is the sum of a[i] times b[i]. It is large when two vectors point the same way, zero when they are at right angles, and negative when they point in opposite directions. Dividing it by both lengths gives cosine similarity, used later for recommenders and text embeddings.\n\nA norm is a vector's length. The L2 norm is the square root of the sum of squares, np.linalg.norm(v). The L1 norm is the sum of absolute values, np.linalg.norm(v, ord=1). The distance between two rows is the norm of their difference. Models such as k-nearest neighbours rely on that distance, which is why a feature measured in thousands will swamp one measured in units unless you scale first.",
        visual: {
          type: "compare",
          title: "Two ways to measure a vector",
          columns: [
            { title: "L2 norm", points: ["Square root of sum of squares", "Straight-line length", "np.linalg.norm(v)", "Used by ridge regularisation"] },
            { title: "L1 norm", points: ["Sum of absolute values", "City-block length", "np.linalg.norm(v, ord=1)", "Used by lasso regularisation"] },
          ],
        },
      },
      {
        heading: "Broadcasting without surprises",
        body: "Broadcasting lets NumPy combine arrays of different shapes. It compares shapes from the right. Two sizes are compatible when they are equal or one of them is 1; the size-1 dimension is stretched. So X (1000, 5) minus X.mean(axis=0) (5,) subtracts each column's mean from every row, which is exactly how standardisation works.\n\nThe danger is shapes (n,) and (n, 1). Subtracting them gives (n, n), every value minus every other value, with no error. This often appears when y comes from a DataFrame column as (n, 1) and predictions are (n,). A mean squared error computed on that (n, n) array is a meaningless number. Flatten with ravel() or check shapes before arithmetic.",
      },
      {
        heading: "Predictions as matrix-vector products",
        body: "A linear regression prediction for row i is X[i] @ w + b. For all rows, it is X @ w + b, where b is broadcast. A logistic regression uses the same score and then squeezes it into a probability with the sigmoid function, 1 / (1 + e to the minus score). A neural network layer is X @ W + b with W a matrix, followed by a simple non-linear function, stacked several times.\n\nSo the same few operations power most models in this path. When scikit-learn fits a LinearRegression, the learned weights are in coef_ and the bias in intercept_, and you can reproduce predict yourself with X @ model.coef_ + model.intercept_. Doing that once is a good way to make the maths concrete.",
        visual: {
          type: "layers",
          title: "The same operation, growing in size",
          layers: [
            { label: "Neural layer", detail: "X @ W + b, then a non-linear function." },
            { label: "Logistic regression", detail: "sigmoid(X @ w + b) gives probabilities." },
            { label: "Linear regression", detail: "X @ w + b gives numbers." },
            { label: "Dot product", detail: "One row times one weight vector." },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Common NumPy operations by job",
        root: "NumPy for ML",
        children: [
          { label: "Create", children: ["np.array(list)", "np.zeros((n, d))", "rng.normal(size=(n, d))"] },
          { label: "Inspect", children: ["a.shape", "a.ndim", "a.dtype"] },
          { label: "Combine", children: ["a @ b", "a * b (element-wise)", "np.dot(a, b)"] },
          { label: "Summarise", children: ["a.mean(axis=0)", "a.sum(axis=1)", "np.linalg.norm(a)"] },
          { label: "Reshape", children: ["a.reshape(-1, 1)", "a.ravel()", "a.T"] },
        ],
      },
    ],
    examples: [
      {
        title: "Reproducing scikit-learn's predictions by hand",
        explanation: "Step 1: fit a LinearRegression on synthetic data with known weights. Step 2: read coef_ and intercept_. Step 3: compute X @ coef_ + intercept_ yourself. Step 4: compare with model.predict(X). Expected evidence: the learned weights are close to [2, -1, 0.5], the bias close to 4, and np.allclose prints True.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.linear_model import LinearRegression\n\nrng = np.random.default_rng(0)\nX = rng.normal(size=(200, 3))\ny = X @ np.array([2.0, -1.0, 0.5]) + 4 + rng.normal(scale=0.1, size=200)\n\nm = LinearRegression().fit(X, y)\nprint(m.coef_.round(2), round(m.intercept_, 2))\nmanual = X @ m.coef_ + m.intercept_\nprint(np.allclose(manual, m.predict(X)))   # True",
        },
      },
      {
        title: "Catching the (n,) versus (n, 1) bug",
        explanation: "Step 1: create y_true with shape (4, 1), as you get from df[[\"price\"]].to_numpy(). Step 2: create predictions with shape (4,). Step 3: subtract them and look at the shape: (4, 4). Step 4: fix it with ravel() and recompute. The wrong mean squared error is silently different from the right one.",
        code: {
          lang: "python",
          code: "import numpy as np\n\ny_true = np.array([[3.0], [5.0], [7.0], [9.0]])   # (4, 1)\ny_pred = np.array([2.5, 5.0, 7.5, 9.0])            # (4,)\n\nwrong = ((y_true - y_pred) ** 2).mean()\nprint((y_true - y_pred).shape, round(wrong, 3))    # (4, 4) and a nonsense value\n\nright = ((y_true.ravel() - y_pred) ** 2).mean()\nprint(round(right, 3))                             # 0.125",
        },
      },
    ],
    cheatSheet: [
      "Rows are examples, columns are features: X.shape == (n_rows, n_features)",
      "(n, d) @ (d,) gives (n,); inner sizes must match",
      "a @ b is matrix multiplication; a * b is element by element",
      "np.linalg.norm(v) is the L2 length; ord=1 gives the L1 length",
      "axis=0 goes down columns (per feature); axis=1 goes across rows (per example)",
      "Shapes (n,) and (n, 1) broadcast to (n, n): flatten with ravel() first",
      "Linear prediction: X @ model.coef_ + model.intercept_",
    ],
    quiz: [
      {
        q: "X has shape (200, 4). Which weight shape lets you compute X @ w?",
        options: ["(200,)", "(4,)", "(4, 200)", "(1, 200)"],
        answer: 1,
        why: "The inner sizes must match, so w needs 4 entries, one per feature.",
      },
      {
        q: "What is the L2 norm of the vector [3, 4]?",
        options: ["7", "12", "5", "25"],
        answer: 2,
        why: "The square root of 3 squared plus 4 squared is the square root of 25, which is 5.",
      },
      {
        q: "What does X.mean(axis=0) return for a (1000, 5) array?",
        options: ["The mean of each of the 5 columns", "The mean of each of the 1000 rows", "One overall mean", "An error"],
        answer: 0,
        why: "axis=0 collapses the rows, leaving one mean per feature column.",
      },
      {
        q: "Which operation does element-wise multiplication in NumPy?",
        options: ["a @ b", "np.dot(a, b)", "np.linalg.norm(a)", "a * b"],
        answer: 3,
        why: "The * operator multiplies matching entries; @ and np.dot perform matrix products.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Compute the dot product of [2, 0, 1] and [4, 5, 3] by hand and with NumPy.",
        hint: "Multiply matching entries, then add.",
        solution: "By hand: 2x4 + 0x5 + 1x3 = 11\n\nimport numpy as np\nprint(np.array([2, 0, 1]) @ np.array([4, 5, 3]))   # 11",
      },
      {
        level: "medium",
        task: "Standardise a (100, 3) random matrix column by column using broadcasting, and check each column now has mean about 0 and standard deviation about 1.",
        hint: "Subtract X.mean(axis=0) and divide by X.std(axis=0).",
        solution: "import numpy as np\n\nrng = np.random.default_rng(1)\nX = rng.normal(loc=[10, 200, -5], scale=[2, 50, 1], size=(100, 3))\nZ = (X - X.mean(axis=0)) / X.std(axis=0)\nprint(Z.mean(axis=0).round(6))   # about [0, 0, 0]\nprint(Z.std(axis=0).round(6))    # [1, 1, 1]",
      },
      {
        level: "hard",
        task: "Write a function that returns the index of the training row closest (L2 distance) to a query vector, using broadcasting and no Python loop.",
        hint: "X - q broadcasts q across all rows; take the norm along axis=1.",
        solution: "import numpy as np\n\ndef nearest(X: np.ndarray, q: np.ndarray) -> int:\n    assert X.shape[1] == q.shape[0], \"feature count mismatch\"\n    dists = np.linalg.norm(X - q, axis=1)   # shape (n,)\n    return int(np.argmin(dists))\n\nX = np.array([[0.0, 0], [3, 4], [1, 1]])\nprint(nearest(X, np.array([2.5, 3.5])))     # 1",
      },
    ],
    faq: [
      { q: "How much linear algebra do I need for machine learning?", a: "To use classical models well you need vectors, matrices, dot products, norms and shapes. Deeper topics such as eigenvectors help with PCA and research, but you can learn them when you need them." },
      { q: "What is the difference between @ and * in NumPy?", a: "The @ operator does matrix multiplication, combining rows with columns. The * operator multiplies entries in matching positions, after broadcasting." },
      { q: "Why does NumPy not raise an error when my shapes are wrong?", a: "Broadcasting is a feature: shapes like (n,) and (n, 1) are compatible, so NumPy produces an (n, n) result. Check shapes with print or assert before doing arithmetic." },
    ],
  },

  "ml-math-data/ml-stats-probability": {
    plain: [
      "Every dataset is a sample: a limited set of observations from a bigger world. If you measured a different week of customers, you would get slightly different numbers. Statistics is the toolkit for saying how much those numbers would wobble, and so how far to trust them.",
      "The mean is the average. The variance and standard deviation describe how spread out the values are. The standard error describes something different: how much the mean itself would change if you took another sample. It shrinks as the sample grows.",
      "Conditional probability asks: given that one thing happened, how likely is another? A medical test can be very accurate and still be wrong most of the time it says positive, if the illness is rare. Working through the numbers once makes this clear.",
      "Correlation shows two things moving together, but it cannot tell you why. Finally, the bootstrap is a simple computer trick for uncertainty: resample your own data many times, recompute the result, and see how much it varies.",
    ],
    deepDive: [
      {
        heading: "Distributions and samples by simulation",
        body: "A distribution is the pattern of values a process produces. The normal distribution is the familiar bell curve, set by a mean and a standard deviation. The binomial counts successes in a fixed number of yes/no trials, such as clicks out of 100 views. The Poisson counts events in a time window, such as support tickets per hour.\n\nSimulation builds intuition fast. Create a generator with rng = np.random.default_rng(0), then draw rng.normal(50, 10, size=30). Draw it again and the mean changes a little. Repeat 1,000 times and plot the means: they form their own narrower bell curve. That spread of sample means is exactly what the standard error measures.",
        bullets: [
          "rng.normal(mean, sd, size)",
          "rng.binomial(n, p, size)",
          "rng.poisson(lam, size)",
          "scipy.stats has the same distributions with pdf, cdf and ppf",
        ],
      },
      {
        heading: "Variance, standard deviation and standard error",
        body: "Variance is the average squared distance from the mean. For a sample you divide by n minus 1 instead of n, because the sample mean sits closer to its own data than the true mean does. In NumPy that is np.var(x, ddof=1); pandas Series.var() already uses ddof=1, and NumPy defaults to ddof=0, so the two disagree unless you set it.\n\nThe standard deviation is the square root of the variance, in the original units. The standard error of the mean is the standard deviation divided by the square root of n. With a standard deviation of 10 and n = 25, the standard error is 2; with n = 100 it is 1. Four times the data halves the uncertainty, which is why extra data has diminishing returns.",
      },
      {
        heading: "Conditional probability with a worked test",
        body: "P(A | B) means the probability of A given that B is true. Take a disease that affects 1 percent of people and a test that catches 99 percent of cases but also flags 5 percent of healthy people. In 10,000 people, 100 are ill and 99 test positive. Of the 9,900 healthy people, 495 test positive. So 594 positives in total, and only 99 of them are ill: P(ill | positive) is about 17 percent.\n\nThis is Bayes' rule in action, and it matters for ML. A fraud model that is right on most transactions can still produce mostly false alarms when fraud is rare. That is why later modules care about precision, not only accuracy.",
        visual: {
          type: "tree",
          title: "10,000 people through the test",
          root: "10,000 people",
          children: [
            { label: "100 ill (1 percent)", children: ["99 test positive", "1 tests negative"] },
            { label: "9,900 healthy", children: ["495 test positive (5 percent)", "9,405 test negative"] },
          ],
        },
      },
      {
        heading: "Correlation, association and causation",
        body: "Pearson correlation, np.corrcoef(x, y), measures how close two variables are to a straight-line relationship, from -1 to 1. It misses curved relationships: y = x squared on values from -3 to 3 has a correlation near 0 even though y depends completely on x. Spearman correlation uses ranks and catches any steadily rising or falling pattern.\n\nAssociation is not causation. A confounder can drive both variables, such as hot weather raising ice cream sales and swimming accidents. Selection can create patterns too: if you only study customers who complained, odd links appear. A model can use correlated features to predict well, but you need an experiment, such as an A/B test, to claim that changing a feature changes the outcome.",
      },
      {
        heading: "Bootstrapping a confidence interval",
        body: "The bootstrap estimates uncertainty for any statistic without a formula. Resample your n values with replacement, compute the statistic, and repeat a few thousand times. The 2.5th and 97.5th percentiles of those results form a 95 percent percentile interval.\n\nIt works for medians, ratios and model accuracy, where formulas are awkward. SciPy offers scipy.stats.bootstrap, which takes the data as a sequence of samples, for example bootstrap((x,), np.median), and uses the BCa method by default. Limits: the bootstrap cannot invent information missing from a small or biased sample, and for time series or grouped data you must resample whole blocks or groups, not single rows.",
        bullets: [
          "Resample with replacement, same size as the data",
          "Use 2,000 to 10,000 resamples",
          "Percentiles 2.5 and 97.5 give a 95 percent interval",
          "Resample whole groups when rows are not independent",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Three measures of spread that get confused",
        columns: [
          { title: "Standard deviation", points: ["Spread of individual values", "Same units as the data", "Does not shrink with more data"] },
          { title: "Standard error", points: ["Spread of the sample mean", "SD divided by square root of n", "Shrinks as n grows"] },
          { title: "Confidence interval", points: ["A range for the true value", "Often mean plus or minus 1.96 SE", "Bootstrap works for any statistic"] },
        ],
      },
    ],
    examples: [
      {
        title: "Is the new checkout's conversion rate really higher?",
        explanation: "Old checkout: 120 purchases from 2,000 visits (6.0 percent). New checkout: 150 from 2,000 (7.5 percent). Step 1: build 0/1 arrays for each version. Step 2: bootstrap the difference in rates 10,000 times. Step 3: read the 95 percent interval. Expected evidence: an interval of roughly 0 to 3 percentage points. If it barely includes or excludes zero, the evidence is weak, and you should collect more data before declaring a winner. The data here is synthetic.",
        code: {
          lang: "python",
          code: "import numpy as np\n\nrng = np.random.default_rng(7)\nold = np.r_[np.ones(120), np.zeros(1880)]\nnew = np.r_[np.ones(150), np.zeros(1850)]\ndiffs = [rng.choice(new, new.size).mean() - rng.choice(old, old.size).mean()\n         for _ in range(10_000)]\nlo, hi = np.percentile(diffs, [2.5, 97.5])\nprint(f\"difference {new.mean() - old.mean():.3f}, 95% CI [{lo:.3f}, {hi:.3f}]\")",
        },
      },
      {
        title: "Correlation that misses a strong relationship",
        explanation: "Step 1: create x from -3 to 3 and y = x squared. Step 2: compute Pearson correlation: close to 0. Step 3: plot it and see a perfect U shape. Step 4: compute Pearson on |x| and y: close to 1. Lesson: a correlation near zero does not mean no relationship, so always plot before concluding.",
        code: {
          lang: "python",
          code: "import numpy as np\n\nx = np.linspace(-3, 3, 61)\ny = x ** 2\nprint(round(np.corrcoef(x, y)[0, 1], 3))           # about 0.0\nprint(round(np.corrcoef(np.abs(x), y)[0, 1], 3))   # about 0.97",
        },
      },
    ],
    cheatSheet: [
      "rng = np.random.default_rng(seed) for repeatable random draws",
      "Sample variance: np.var(x, ddof=1); pandas .var() uses ddof=1 already",
      "Standard error of the mean = SD / sqrt(n); 4x the data halves it",
      "P(A | B) = P(A and B) / P(B); rare events make positives mostly false",
      "np.corrcoef(x, y)[0, 1] is Pearson; it only measures straight-line links",
      "Bootstrap: resample with replacement, recompute, take 2.5 and 97.5 percentiles",
    ],
    quiz: [
      {
        q: "A sample has standard deviation 12 and 36 observations. What is the standard error of the mean?",
        options: ["12", "2", "0.33", "6"],
        answer: 1,
        why: "12 divided by the square root of 36, which is 6, gives 2.",
      },
      {
        q: "A disease affects 1 in 1,000 people. A test has a 2 percent false positive rate. Most positives are likely to be:",
        options: ["True cases", "Impossible to say", "False positives", "Exactly half true"],
        answer: 2,
        why: "About 20 healthy people per 1,000 test positive against at most 1 true case.",
      },
      {
        q: "What does np.var(x) compute by default?",
        options: ["The population variance, dividing by n", "The sample variance, dividing by n minus 1", "The standard deviation", "The standard error"],
        answer: 0,
        why: "NumPy defaults to ddof=0; set ddof=1 for the sample variance.",
      },
      {
        q: "Cities with more firefighters report more fire damage. What is the best explanation?",
        options: ["Firefighters cause damage", "The data must be wrong", "Correlation is always causal", "City size or fire size is a confounder driving both"],
        answer: 3,
        why: "Bigger cities and bigger fires bring both more firefighters and more damage.",
      },
      {
        q: "When bootstrapping data with many rows per customer, what should you resample?",
        options: ["Single rows", "Whole customers with all their rows", "Only the first row of each customer", "Nothing; the bootstrap does not apply"],
        answer: 1,
        why: "Rows from one customer are not independent, so resample at the customer level.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Draw 50 values from a normal distribution with mean 100 and SD 15 using seed 3. Print the mean, sample SD and standard error.",
        hint: "Use rng.normal and std(ddof=1).",
        solution: "import numpy as np\n\nrng = np.random.default_rng(3)\nx = rng.normal(100, 15, size=50)\nsd = x.std(ddof=1)\nprint(round(x.mean(), 2), round(sd, 2), round(sd / np.sqrt(x.size), 2))\n# expect a mean near 100 and an SE near 15 / 7.07, about 2.1",
      },
      {
        level: "medium",
        task: "Simulate the medical test from the deep dive for 100,000 people and estimate P(ill | positive). Compare with the exact 17 percent.",
        hint: "Draw illness with probability 0.01, then a positive result with probability 0.99 if ill and 0.05 if healthy.",
        solution: "import numpy as np\n\nrng = np.random.default_rng(0)\nill = rng.random(100_000) < 0.01\np_pos = np.where(ill, 0.99, 0.05)\npositive = rng.random(100_000) < p_pos\nprint(round(ill[positive].mean(), 3))   # about 0.167",
      },
      {
        level: "hard",
        task: "A model got 172 of 200 test rows right. Bootstrap a 95 percent interval for its accuracy, and confirm it with scipy.stats.bootstrap.",
        hint: "Represent results as a 0/1 array of correct predictions.",
        solution: "import numpy as np\nfrom scipy.stats import bootstrap\n\nrng = np.random.default_rng(0)\ncorrect = np.r_[np.ones(172), np.zeros(28)]\nboot = [rng.choice(correct, correct.size).mean() for _ in range(10_000)]\nprint(np.percentile(boot, [2.5, 97.5]).round(3))   # about [0.81, 0.91]\nres = bootstrap((correct,), np.mean, random_state=0)\nprint(res.confidence_interval)",
      },
    ],
    faq: [
      { q: "Why divide by n minus 1 for sample variance?", a: "The sample mean is fitted to the same data, so deviations from it are slightly too small. Dividing by n minus 1 corrects that underestimate." },
      { q: "What is the difference between standard deviation and standard error?", a: "Standard deviation describes how spread out individual values are. Standard error describes how much an estimate, such as the mean, would change between samples." },
      { q: "Can machine learning models find causes?", a: "Standard predictive models find associations, not causes. To claim that changing something causes an effect you need a controlled experiment or dedicated causal inference methods." },
      { q: "How many bootstrap resamples should I use?", a: "A few thousand is usually enough for a stable 95 percent interval; 10,000 is a common safe choice for small datasets." },
    ],
  },

  "ml-math-data/ml-loss-gradient": {
    plain: [
      "A model starts with random or zero weights and makes poor predictions. Training means adjusting the weights until predictions get better. To do that, we need one number that says how bad the predictions are. That number is the loss. Lower is better.",
      "Imagine the loss as a landscape, with the weights as your position. Gradient descent looks at the slope where you stand and takes a small step downhill. It repeats this many times until the ground is nearly flat. The size of each step is the learning rate.",
      "If steps are too small, training takes forever. If they are too big, you leap over the valley and may climb higher with each step. Picking a sensible learning rate is one of the first practical skills in ML.",
      "A model can also fit its training data too well, memorising noise. Regularisation adds a small penalty for large weights so the model stays simpler. You check the effect by watching loss on a separate validation set, not just the training data.",
    ],
    deepDive: [
      {
        heading: "Loss functions turn errors into one number",
        body: "For regression, mean squared error (MSE) averages the squared differences between predictions and true values. Squaring makes all errors positive and punishes big errors much more than small ones. Mean absolute error (MAE) averages the absolute differences and is less sensitive to outliers. For classification, log loss (cross-entropy) punishes confident wrong probabilities heavily: predicting 0.99 for the wrong class costs far more than predicting 0.6.\n\nThe loss you train on does not have to be the metric you report. Models often minimise log loss because it is smooth and has clean gradients, while the business reads recall or cost per decision. Choose the training loss for good optimisation, then judge the model with the success measure agreed earlier.",
        bullets: [
          "MSE: mean of (prediction minus truth) squared",
          "MAE: mean of absolute errors, robust to outliers",
          "Log loss: for predicted probabilities",
        ],
      },
      {
        heading: "Deriving and following the gradient",
        body: "The gradient is the derivative of the loss with respect to each weight. For one weight with loss (w - 3) squared, the derivative is 2(w - 3). At w = 0 it is -6: the loss falls as w rises, so the update w = w - lr x gradient moves w up towards 3.\n\nFor linear regression with MSE, the gradient for all weights at once is (2 / n) X.T @ (X @ w - y). Each step costs one pass over the data. Stochastic gradient descent (SGD) estimates the gradient from a small random batch instead, which is noisier but much cheaper per step and is how neural networks train. scikit-learn's SGDRegressor and SGDClassifier implement this for linear models.",
        visual: {
          type: "flow",
          title: "Three steps on loss (w - 3) squared with lr = 0.1",
          steps: [
            { label: "w = 0.0", detail: "Gradient -6, loss 9.0" },
            { label: "w = 0.6", detail: "Gradient -4.8, loss 5.76" },
            { label: "w = 1.08", detail: "Gradient -3.84, loss 3.69" },
            { label: "w = 1.464", detail: "Each step closes 20 percent of the gap to 3" },
          ],
        },
      },
      {
        heading: "Choosing a learning rate",
        body: "On the loss (w - 3) squared, each update multiplies the distance to 3 by (1 - 2 x lr). With lr = 0.1 the distance shrinks by 20 percent per step. With lr = 0.5 you land on 3 in one step. With lr = 1.0 you bounce between two points forever, and with lr above 1.0 the distance grows each step and training diverges.\n\nReal losses have many weights and curved valleys, so there is no exact formula. A practical method is to try values spaced by factors of 10, such as 0.001, 0.01 and 0.1, plot the training loss for each, and pick the largest that falls smoothly. Scaling the features first makes one learning rate suit all weights.",
      },
      {
        heading: "L1 and L2 regularisation",
        body: "Regularisation adds a penalty to the loss. L2 (ridge) adds lambda times the sum of squared weights; its gradient pulls every weight towards zero in proportion to its size, so weights shrink but rarely reach zero. L1 (lasso) adds lambda times the sum of absolute weights; its constant pull can push small weights to exactly zero, which removes features. Elastic net mixes both.\n\nLambda sets the strength. In scikit-learn it is called alpha in Ridge, Lasso and SGD models, where larger alpha means a stronger penalty. LogisticRegression and SVMs use C instead, which is the inverse: smaller C means stronger regularisation. Too little penalty overfits; too much underfits, flattening the model so both training and validation loss stay high.",
        bullets: [
          "L2: shrinks all weights smoothly",
          "L1: sets some weights to exactly zero",
          "alpha up means stronger penalty; C down means stronger penalty",
        ],
      },
      {
        heading: "Reading train and validation curves",
        body: "Plot loss against training steps, or against model complexity, for both the training set and a held-out validation set. Three patterns matter. Both curves high and flat: underfitting, so the model is too simple or the learning rate is too low. Training loss falling while validation loss turns upwards: overfitting, so add regularisation, use more data or stop earlier. Both curves low and close: a healthy fit.\n\nRegularisation changes the picture predictably. As the penalty grows, training loss rises a little, and validation loss first falls and then rises. The best penalty sits at the bottom of the validation curve. Choose it on validation data, never on the final test set.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Reading a pair of loss curves",
        columns: [
          { title: "Underfitting", points: ["Training loss high", "Validation loss high", "Curves close together", "Fix: richer model or less penalty"] },
          { title: "Good fit", points: ["Training loss low", "Validation loss low", "Small, stable gap", "Keep this setting"] },
          { title: "Overfitting", points: ["Training loss very low", "Validation loss rising", "Gap keeps widening", "Fix: more penalty, data or early stop"] },
        ],
      },
    ],
    examples: [
      {
        title: "Watching a learning rate diverge",
        explanation: "Step 1: run gradient descent on (w - 3) squared for 6 steps with three learning rates. Step 2: print w after each run. Expected evidence: lr = 0.1 moves steadily towards 3, lr = 0.5 lands on 3 at the first step, and lr = 1.1 swings further away each step. This makes the learning-rate rule visible before you meet it in noisy real training.",
        code: {
          lang: "python",
          code: "def run(lr, steps=6, w=0.0):\n    path = []\n    for _ in range(steps):\n        w = w - lr * 2 * (w - 3)\n        path.append(round(w, 2))\n    return path\n\nfor lr in (0.1, 0.5, 1.1):\n    print(lr, run(lr))\n# 1.1 gives values that swing around 3 with growing size",
        },
      },
      {
        title: "Regularisation on a train and validation curve",
        explanation: "Step 1: create a small noisy regression problem with many polynomial features, so overfitting is easy. Step 2: fit Ridge for alpha values from 0.0001 to 100. Step 3: record training and validation MSE. Expected evidence: training error rises steadily with alpha, while validation error dips and then rises. Plot both with matplotlib and pick the alpha at the validation minimum. The data is synthetic.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.linear_model import Ridge\nfrom sklearn.metrics import mean_squared_error as mse\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import PolynomialFeatures, StandardScaler\nrng = np.random.default_rng(0)\nx = rng.uniform(-3, 3, (60, 1)); y = np.sin(x).ravel() + rng.normal(0, 0.3, 60)\nxa, xb, ya, yb = train_test_split(x, y, test_size=0.4, random_state=0)\nfor a in [1e-4, 1e-2, 1, 100]:\n    m = make_pipeline(PolynomialFeatures(12), StandardScaler(), Ridge(alpha=a)).fit(xa, ya)\n    print(a, round(mse(ya, m.predict(xa)), 3), round(mse(yb, m.predict(xb)), 3))",
        },
      },
    ],
    cheatSheet: [
      "Update rule: w = w - learning_rate x gradient",
      "MSE punishes big errors; MAE is robust to outliers; log loss is for probabilities",
      "Try learning rates 10x apart (0.001, 0.01, 0.1) and keep the largest that falls smoothly",
      "Loss rising or nan during training usually means the learning rate is too high",
      "L2 shrinks weights; L1 zeroes some; Ridge and Lasso use alpha, LogisticRegression uses C",
      "Train loss down, validation loss up: overfitting",
      "Tune the penalty on validation data, never on the test set",
    ],
    quiz: [
      {
        q: "On loss (w - 3) squared, what is the gradient at w = 5?",
        options: ["2", "-4", "10", "4"],
        answer: 3,
        why: "The derivative is 2(w - 3) = 2 x 2 = 4.",
      },
      {
        q: "Training loss climbs and becomes nan after a few steps. What is the most likely cause?",
        options: ["The learning rate is too high", "Too much data", "Regularisation is too strong", "The validation set is too small"],
        answer: 0,
        why: "Overly large steps overshoot the minimum and make the loss grow without bound.",
      },
      {
        q: "Which penalty is most likely to remove features by setting their weights to zero?",
        options: ["L2", "No penalty", "L1", "Dropout"],
        answer: 2,
        why: "The L1 penalty's constant pull can drive weights exactly to zero.",
      },
      {
        q: "In scikit-learn's LogisticRegression, how do you make regularisation stronger?",
        options: ["Increase C", "Decrease C", "Increase max_iter", "Set fit_intercept=False"],
        answer: 1,
        why: "C is the inverse of regularisation strength, so a smaller C means a stronger penalty.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "By hand, do two gradient descent steps on loss (w + 2) squared starting at w = 0 with learning rate 0.25.",
        hint: "The gradient is 2(w + 2).",
        solution: "Step 1: gradient = 2(0 + 2) = 4; w = 0 - 0.25 x 4 = -1\nStep 2: gradient = 2(-1 + 2) = 2; w = -1 - 0.25 x 2 = -1.5\nThe minimum is at w = -2; each step halves the gap.",
      },
      {
        level: "medium",
        task: "Implement gradient descent for linear regression with MSE in NumPy on synthetic data with true weights [2, -3], and check the result against np.linalg.lstsq.",
        hint: "Gradient is (2 / n) X.T @ (X @ w - y).",
        solution: "import numpy as np\n\nrng = np.random.default_rng(0)\nX = rng.normal(size=(500, 2))\ny = X @ np.array([2.0, -3.0]) + rng.normal(0, 0.1, 500)\nw = np.zeros(2)\nfor _ in range(500):\n    w -= 0.05 * (2 / len(y)) * X.T @ (X @ w - y)\nprint(w.round(3))\nprint(np.linalg.lstsq(X, y, rcond=None)[0].round(3))   # nearly equal",
      },
      {
        level: "hard",
        task: "Add an L2 penalty lam x sum(w squared) to your gradient descent from the medium exercise. Show how the learned weights and validation MSE change for lam in 0, 0.1 and 1.",
        hint: "The penalty adds 2 x lam x w to the gradient.",
        solution: "# reuse X, y from the medium exercise; split it\nXa, Xb, ya, yb = X[:400], X[400:], y[:400], y[400:]\nfor lam in (0.0, 0.1, 1.0):\n    w = np.zeros(2)\n    for _ in range(500):\n        g = (2 / len(ya)) * Xa.T @ (Xa @ w - ya) + 2 * lam * w\n        w -= 0.05 * g\n    val = np.mean((Xb @ w - yb) ** 2)\n    print(lam, w.round(3), round(val, 4))\n# weights shrink as lam grows; with clean data, val MSE rises",
      },
    ],
    faq: [
      { q: "What is the difference between a loss function and a metric?", a: "The loss is what the training algorithm minimises, chosen so it is smooth and easy to optimise. A metric is what you report and decide with, such as recall or MAE; they can differ." },
      { q: "What learning rate should I start with?", a: "There is no universal value. Try a few spaced by factors of ten, plot the training loss, and choose the largest one where the loss falls smoothly." },
      { q: "Does scikit-learn use gradient descent for every model?", a: "No. LinearRegression uses a direct least-squares solver, and LogisticRegression uses solvers such as lbfgs by default. SGDRegressor and SGDClassifier use stochastic gradient descent explicitly." },
    ],
  },

  "ml-math-data/ml-data-preprocessing": {
    plain: [
      "Most models only understand numbers, with no gaps. Real data has empty cells, text categories like \"basic\" or \"premium\", and columns on very different scales, such as age in years and income in thousands. Preprocessing turns that raw table into clean numbers the model can use.",
      "Missing values are usually filled in, which is called imputation. A common choice is the median of the column. Text categories become numbers, often with one-hot encoding: one 0/1 column per category. Scaling puts numeric columns on similar ranges so no column dominates just because its numbers are bigger.",
      "Every one of these steps learns something from data: the median, the list of categories, the mean and spread. That learning must use the training data only. If the test data helps decide the median, the test is no longer a fair stand-in for the future.",
      "scikit-learn makes this safe with a Pipeline. You describe the steps once, call fit on the training data, and the same fitted steps are applied to any new data. The same pipeline object can later be saved and used in production.",
    ],
    deepDive: [
      {
        heading: "Missing values: impute, flag or drop",
        body: "First ask why values are missing. Missing completely at random, such as a sensor glitch, is easy to fill. Missing for a reason, such as income left blank by high earners, carries information, so keep it as a feature. SimpleImputer(strategy=\"median\") fills numeric gaps robustly; strategy=\"most_frequent\" or strategy=\"constant\" suits categories. Setting add_indicator=True adds a 0/1 column marking which values were filled, so the model can learn from missingness itself.\n\nDropping rows is fine when very few are affected and they are random. Dropping columns makes sense when most values are missing. Some models, such as HistGradientBoostingClassifier, handle missing values natively, so imputation becomes optional.",
        bullets: [
          "Median for skewed numeric columns",
          "Most frequent or a constant like \"unknown\" for categories",
          "add_indicator=True keeps the missingness signal",
          "Check df.isna().mean() before deciding",
        ],
      },
      {
        heading: "Encoding categories",
        body: "One-hot encoding creates a 0/1 column per category, which suits unordered categories such as region or plan. Use OneHotEncoder(handle_unknown=\"ignore\") so a category first seen in production becomes all zeros instead of an error. For categories with many rare values, min_frequency groups the rare ones, and handle_unknown=\"infrequent_if_exist\" sends unseen values to that group.\n\nOrdinalEncoder maps categories to integers. Use it for truly ordered values such as small, medium and large, by passing the order explicitly, or with tree models, which cope with arbitrary integer codes. Avoid integer codes for unordered categories in linear models: they imply that category 3 is three times category 1. For very high-cardinality columns such as postcodes, TargetEncoder is an option, and it uses internal cross-fitting to limit leakage.",
      },
      {
        heading: "Scaling and outliers",
        body: "StandardScaler subtracts the training mean and divides by the training standard deviation. MinMaxScaler maps the training range to 0 to 1, so one extreme value squashes everything else. RobustScaler uses the median and interquartile range, which ignore extremes. Scale for k-nearest neighbours, SVMs, regularised linear models and neural networks; trees and tree ensembles do not need it.\n\nTreat outliers as a decision, not a reflex. First check whether a value is an error, such as an age of 250, and fix or remove it at the data source. Real but extreme values, such as a few very large orders, can be clipped at a high training percentile, log-transformed, or left alone with robust scaling. Write down which you chose and why, because fraud and failures often live in the tail.",
        visual: {
          type: "compare",
          title: "Choosing a scaler",
          columns: [
            { title: "StandardScaler", points: ["Mean 0, SD 1", "Good default", "Sensitive to extreme values"] },
            { title: "MinMaxScaler", points: ["Range 0 to 1", "Keeps zeros in sparse data", "One outlier squashes the rest"] },
            { title: "RobustScaler", points: ["Median and IQR", "Ignores extremes when scaling", "Outliers stay large, not removed"] },
          ],
        },
      },
      {
        heading: "Fit on training data only",
        body: "Split first, then fit. Calling pipeline.fit(X_train, y_train) makes each transformer learn its statistics from training rows and passes the transformed data to the model. Calling pipeline.predict(X_test) only transforms the test rows with those learned values.\n\nThe pipeline also protects cross-validation. When you pass the whole pipeline to cross_val_score or GridSearchCV, the transformers are refitted inside each fold, so the held-out fold never influences the imputer or scaler. Preprocessing the full dataset first and then cross-validating leaks a little information into every fold. The leak is often small with scaling but can be large with feature selection or target encoding.",
        visual: {
          type: "sequence",
          title: "Who learns from which rows",
          actors: ["Training rows", "Pipeline", "Test rows"],
          messages: [
            { from: 0, to: 1, label: "fit: learn medians, categories, means" },
            { from: 0, to: 1, label: "fit: train the model on transformed rows" },
            { from: 2, to: 1, label: "predict: send raw test rows" },
            { from: 1, to: 2, label: "transform with training statistics only" },
            { from: 1, to: 2, label: "return predictions" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Preprocessing workflow before any model",
        steps: [
          { label: "Profile", detail: "Types, missing share, category counts, ranges." },
          { label: "Fix errors at source", detail: "Impossible values, wrong units." },
          { label: "Split", detail: "Train and test before fitting anything." },
          { label: "Build ColumnTransformer", detail: "One branch per column type." },
          { label: "Fit pipeline on train", detail: "Then score on test once." },
        ],
      },
    ],
    examples: [
      {
        title: "A complete mixed-type pipeline on synthetic customer data",
        explanation: "Step 1: build a small synthetic DataFrame with missing ages, a plan category and a skewed spend column. Step 2: split before fitting. Step 3: define numeric and categorical branches. Step 4: fit on training rows and score on test rows. Expected evidence: no errors despite NaN values, and get_feature_names_out() listing scaled numeric columns plus one column per plan.",
        code: {
          lang: "python",
          code: "import numpy as np, pandas as pd\nfrom sklearn.compose import ColumnTransformer; from sklearn.impute import SimpleImputer\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import train_test_split; from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import OneHotEncoder, RobustScaler\nrng = np.random.default_rng(0); n = 400\ndf = pd.DataFrame({\"age\": rng.normal(40, 12, n), \"spend\": rng.lognormal(3, 1, n),\n                   \"plan\": rng.choice([\"basic\", \"plus\", \"pro\"], n)})\ndf.loc[rng.choice(n, 40, replace=False), \"age\"] = np.nan\ny = (df[\"plan\"] == \"pro\") | (df[\"spend\"] > 40)\npre = ColumnTransformer([(\"num\", make_pipeline(SimpleImputer(strategy=\"median\", add_indicator=True), RobustScaler()), [\"age\", \"spend\"]),\n                         (\"cat\", OneHotEncoder(handle_unknown=\"ignore\"), [\"plan\"])])\nXa, Xb, ya, yb = train_test_split(df, y, random_state=0)\nm = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(Xa, ya)\nprint(round(m.score(Xb, yb), 3), pre.get_feature_names_out())",
        },
      },
      {
        title: "Showing the leak from scaling before splitting",
        explanation: "Step 1: on a dataset where the test rows come from a shifted range, scale everything first, then split. Step 2: do it correctly with a pipeline. Step 3: compare the scaler's learned mean. In the leaky version, the mean includes test rows, so the test set has quietly shaped the training inputs. With plain scaling the score difference is often small, but the habit matters: the same mistake with feature selection or target encoding can inflate scores a lot.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.preprocessing import StandardScaler\n\nrng = np.random.default_rng(0)\ntrain = rng.normal(0, 1, (80, 1))\ntest = rng.normal(3, 1, (20, 1))          # future data drifted upwards\n\nleaky = StandardScaler().fit(np.vstack([train, test]))\nsafe = StandardScaler().fit(train)\nprint(\"leaky mean:\", leaky.mean_.round(2))  # pulled towards the test data\nprint(\"safe mean:\", safe.mean_.round(2))    # training data only",
        },
      },
    ],
    cheatSheet: [
      "Split first; fit every transformer on X_train only",
      "SimpleImputer(strategy=\"median\", add_indicator=True) for numeric gaps",
      "OneHotEncoder(handle_unknown=\"ignore\") for unordered categories",
      "Scale for k-NN, SVM, linear and neural models; trees do not need it",
      "RobustScaler uses median and IQR; outliers stay large but do not distort the scale",
      "ColumnTransformer drops unlisted columns by default (remainder=\"drop\")",
      "Pass the whole pipeline to cross_val_score so each fold refits preprocessing",
    ],
    quiz: [
      {
        q: "Where should the imputer learn the median from?",
        options: ["The whole dataset", "The test set", "The training set only", "A fixed value of zero"],
        answer: 2,
        why: "Learning from training rows only keeps the test set a fair stand-in for future data.",
      },
      {
        q: "A category appears in production that was never seen in training. Which setting prevents an error?",
        options: ["OneHotEncoder(handle_unknown=\"ignore\")", "StandardScaler(with_mean=False)", "SimpleImputer(strategy=\"mean\")", "remainder=\"passthrough\""],
        answer: 0,
        why: "With handle_unknown=\"ignore\", unseen categories become all zeros instead of raising an error.",
      },
      {
        q: "Which model gains least from feature scaling?",
        options: ["k-nearest neighbours", "Logistic regression with L2 penalty", "Support vector machine", "Random forest"],
        answer: 3,
        why: "Tree splits depend on the order of values, not their scale.",
      },
      {
        q: "Why use add_indicator=True when imputing?",
        options: ["It speeds up training", "It lets the model learn that a value was missing, which can carry information", "It removes outliers", "It scales the features"],
        answer: 1,
        why: "The indicator column keeps the missingness signal that imputation would otherwise hide.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Given a DataFrame df, print the share of missing values per column and the number of distinct values in each text column.",
        hint: "Use isna().mean() and nunique() on object columns.",
        solution: "print(df.isna().mean().round(3).sort_values(ascending=False))\nprint(df.select_dtypes(include=\"object\").nunique())",
      },
      {
        level: "medium",
        task: "Build a ColumnTransformer that median-imputes and standard-scales age and income, and one-hot encodes city with unknown categories ignored. Fit it on training data and print the output feature names.",
        hint: "Use make_pipeline for the numeric branch and get_feature_names_out().",
        solution: "from sklearn.compose import ColumnTransformer\nfrom sklearn.impute import SimpleImputer\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import OneHotEncoder, StandardScaler\n\npre = ColumnTransformer([\n    (\"num\", make_pipeline(SimpleImputer(strategy=\"median\"), StandardScaler()), [\"age\", \"income\"]),\n    (\"cat\", OneHotEncoder(handle_unknown=\"ignore\"), [\"city\"]),\n])\npre.fit(X_train)\nprint(pre.get_feature_names_out())",
      },
      {
        level: "hard",
        task: "Use GridSearchCV on a full preprocessing plus LogisticRegression pipeline to choose between median and mean imputation and C in 0.1, 1 and 10, with 5-fold cross-validation on training data only.",
        hint: "Parameter names follow step__substep__param; check pipe.get_params().keys().",
        solution: "from sklearn.model_selection import GridSearchCV\nfrom sklearn.pipeline import Pipeline\n# pre = ColumnTransformer from the medium exercise\npipe = Pipeline([(\"pre\", pre), (\"clf\", LogisticRegression(max_iter=1000))])\ngrid = {\"pre__num__simpleimputer__strategy\": [\"median\", \"mean\"],\n        \"clf__C\": [0.1, 1, 10]}\nsearch = GridSearchCV(pipe, grid, cv=5).fit(X_train, y_train)\nprint(search.best_params_, round(search.best_score_, 3))\nprint(\"test:\", round(search.score(X_test, y_test), 3))   # once, at the end",
      },
    ],
    faq: [
      { q: "Should I scale data before or after splitting?", a: "After. Split first, then fit the scaler on the training data and apply it to the test data, ideally inside a Pipeline so it happens automatically." },
      { q: "Is it OK to drop rows with missing values?", a: "Only when very few rows are affected and the gaps are random. Otherwise you lose data and can bias the sample, so imputing with an indicator column is usually safer." },
      { q: "What is the difference between OneHotEncoder and OrdinalEncoder?", a: "OneHotEncoder makes one 0/1 column per category and suits unordered values. OrdinalEncoder maps categories to integers, which suits ordered values or tree models." },
      { q: "Do I need to remove outliers?", a: "Not automatically. Fix values that are errors, and decide case by case for real extremes: clip, transform, use robust scaling, or keep them if they are the cases you care about." },
    ],
  },
};

export default extra;
