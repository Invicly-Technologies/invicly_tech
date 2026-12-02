import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-unsupervised/ml-clustering": {
    summary:
      "Clustering groups rows that look alike when you have no labels to learn from. K-means finds a fixed number of round groups around centre points, while DBSCAN finds dense regions of any shape and marks lonely points as noise. Both depend heavily on feature scaling, and neither proves that the groups mean anything in the real world.",
    analogy: "K-means is like placing k ice-cream vans so every house is close to one van; DBSCAN is like drawing a line around every crowded street and ignoring the houses in between.",
    visuals: [
      {
        type: "flow",
        title: "A careful clustering workflow",
        steps: [
          { label: "Pick features", detail: "Only columns that should define similarity" },
          { label: "Scale", detail: "StandardScaler so no unit dominates distance" },
          { label: "Fit", detail: "KMeans with a range of k, or DBSCAN with a range of eps" },
          { label: "Check stability", detail: "Refit on resamples and different seeds" },
          { label: "Profile clusters", detail: "Describe each group and ask a domain expert" },
        ],
      },
      {
        type: "compare",
        title: "K-means versus DBSCAN",
        columns: [
          { title: "K-means", points: ["You choose k up front", "Assumes roughly round, similar-sized groups", "Every point joins a cluster", "Fast on large data"] },
          { title: "DBSCAN", points: ["You choose eps and min_samples", "Finds groups of any shape", "Sparse points are labelled -1 (noise)", "Struggles when densities differ a lot"] },
        ],
      },
    ],
    keyPoints: [
      "Distance-based methods treat a 1,000-unit column as far more important than a 0-to-1 column, so scale first.",
      "Choose k with the elbow plot, silhouette scores and, most of all, whether the groups are useful.",
      "Tune DBSCAN's eps with a k-distance plot rather than by trial and error.",
      "A cluster that disappears when you resample the data or change the seed is not a real finding.",
      "A high silhouette score says groups are compact and separated, not that they are correct or useful.",
    ],
    terms: [
      { term: "Centroid", meaning: "The mean point of a k-means cluster." },
      { term: "Inertia", meaning: "Sum of squared distances from points to their centroid; always falls as k grows." },
      { term: "eps", meaning: "DBSCAN's neighbourhood radius in scaled feature units." },
      { term: "min_samples", meaning: "Points needed inside eps for a point to count as a dense core point." },
      { term: "Silhouette score", meaning: "Average of how close each point is to its own cluster versus the next one, from -1 to 1." },
      { term: "Adjusted Rand index", meaning: "Agreement between two labelings, corrected for chance; used to compare repeated clusterings." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.datasets import make_blobs\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.cluster import KMeans\nfrom sklearn.metrics import silhouette_score\n\nX, _ = make_blobs(n_samples=600, centers=4, random_state=0)\nXs = StandardScaler().fit_transform(X)\nfor k in range(2, 8):\n    km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(Xs)\n    print(k, round(km.inertia_, 1), round(silhouette_score(Xs, km.labels_), 3))",
      caption: "Inertia always drops as k grows; look for the bend and the silhouette peak together.",
    },
    pitfalls: [
      "Clustering raw columns where one feature, such as annual income, swamps all the others.",
      "Including an ID or date column, so the clusters just rediscover row order.",
      "Presenting cluster names like loyal shoppers as facts before anyone has checked them.",
    ],
    check: [
      { q: "Why must you scale features before k-means?", a: "K-means uses Euclidean distance, so columns with large numeric ranges would dominate the grouping." },
      { q: "What does DBSCAN do with points that are not in any dense region?", a: "It labels them -1, meaning noise, instead of forcing them into a cluster." },
      { q: "Your silhouette score is 0.71. Does that prove the clusters are meaningful customer segments?", a: "No. It only measures geometric separation; usefulness needs profiling, stability checks and domain review." },
    ],
  },

  "ml-unsupervised/ml-dimensionality-reduction": {
    summary:
      "Dimensionality reduction squeezes many columns into a few new ones. PCA builds straight-line combinations of the features that keep as much variance as possible, and t-SNE or UMAP draw 2D maps that keep near neighbours close. Kept variance is not the same as kept usefulness, so always test reduced features on the real task.",
    analogy: "PCA is like photographing a 3D sculpture from the angle that shows the most detail; you lose depth, and the most detailed angle is not always the one that shows the face.",
    visuals: [
      {
        type: "flow",
        title: "From many columns to a few components",
        steps: [
          { label: "Scale", detail: "Standardise so each feature has variance 1" },
          { label: "Fit PCA on training data", detail: "Find directions of largest variance" },
          { label: "Read explained variance", detail: "explained_variance_ratio_ per component" },
          { label: "Pick components", detail: "Enough to reach a target, such as 90 percent" },
          { label: "Test downstream", detail: "Compare model scores with and without PCA" },
        ],
      },
      {
        type: "compare",
        title: "PCA versus t-SNE",
        columns: [
          { title: "PCA", points: ["Linear and deterministic", "Has transform for new rows", "Axes have a meaning: weighted features", "Distances are roughly preserved"] },
          { title: "t-SNE", points: ["Non-linear and random", "No transform for new rows in scikit-learn", "Axes have no meaning", "Cluster sizes and gaps can mislead"] },
        ],
      },
    ],
    keyPoints: [
      "PCA without scaling mostly rediscovers whichever column has the biggest units.",
      "The explained variance ratio says how much spread a component keeps, not how much signal for your target it keeps.",
      "Fit PCA inside a Pipeline so cross-validation does not leak test data into the components.",
      "Use t-SNE and UMAP plots for exploring, never as evidence of how many groups exist.",
    ],
    terms: [
      { term: "Principal component", meaning: "A new axis: a weighted sum of the original features." },
      { term: "Explained variance ratio", meaning: "Share of total variance a component keeps." },
      { term: "Loadings", meaning: "The weights that show how much each original feature contributes to a component." },
      { term: "t-SNE", meaning: "A non-linear method that draws a 2D map keeping close neighbours close." },
      { term: "Perplexity", meaning: "t-SNE setting, roughly the number of neighbours each point attends to; default 30." },
    ],
    example: {
      lang: "python",
      code: "from sklearn.datasets import load_digits\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.decomposition import PCA\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import cross_val_score\n\nX, y = load_digits(return_X_y=True)\nfor n in [None, 10, 20, 40]:\n    steps = [StandardScaler()] + ([PCA(n_components=n)] if n else [])\n    pipe = make_pipeline(*steps, LogisticRegression(max_iter=2000))\n    print(n, cross_val_score(pipe, X, y, cv=5).mean().round(3))",
      caption: "PCA sits inside the pipeline, so each fold fits its own components.",
    },
    pitfalls: [
      "Fitting PCA on the whole dataset before the train-test split, which leaks information.",
      "Reading cluster size or the distance between blobs in a t-SNE plot as real.",
      "Keeping 95 percent of variance and assuming the model will be just as accurate.",
    ],
    check: [
      { q: "PC1 explains 60 percent of variance. Does it hold 60 percent of the information about the target?", a: "Not necessarily. Variance is about spread in the features; the target signal can sit in a low-variance direction." },
      { q: "Why can you not use scikit-learn's TSNE to project new rows at prediction time?", a: "It only has fit_transform; it builds a fresh embedding for the data it is given and has no transform method." },
    ],
  },

  "ml-unsupervised/ml-anomaly-scoring": {
    summary:
      "Anomaly detection gives each row a score for how unusual it looks, then a threshold turns scores into alerts. Simple statistical rules such as z-scores work well for one well-behaved number, while an isolation forest can score rows across many features. Every threshold trades missed incidents against false alerts, and the alert volume decides whether anyone keeps watching.",
    analogy: "An anomaly detector is a smoke alarm: set it too sensitive and people pull the battery out; set it too dull and it misses the fire.",
    visuals: [
      {
        type: "flow",
        title: "From raw data to alerts",
        steps: [
          { label: "Score", detail: "z-score or isolation forest score per row" },
          { label: "Threshold", detail: "Turn scores into alert or no alert" },
          { label: "Estimate false alerts", detail: "On clean or labelled validation data" },
          { label: "Route to people", detail: "Alert volume they can actually review" },
          { label: "Collect feedback", detail: "Record true or false for each alert" },
        ],
      },
      {
        type: "compare",
        title: "Z-score threshold versus isolation forest",
        columns: [
          { title: "Z-score threshold", points: ["One feature at a time", "Assumes a roughly normal shape", "Easy to explain: 3 standard deviations", "Outliers inflate the mean and std"] },
          { title: "Isolation forest", points: ["Many features together", "No distribution assumption", "Score is harder to explain", "Needs a contamination or threshold choice"] },
        ],
      },
    ],
    keyPoints: [
      "Build synthetic anomalies first so you know the right answer and can measure recall and false alerts.",
      "A robust z-score using the median and MAD resists the outliers you are trying to find.",
      "IsolationForest isolates odd points in fewer random splits; predict returns -1 for outliers.",
      "Estimate the false alert rate per day, not just per row: 0.3 percent of a million rows is 3,000 alerts.",
      "Alerts that people dismiss without recording why teach you nothing; design the feedback loop up front.",
    ],
    terms: [
      { term: "Z-score", meaning: "How many standard deviations a value sits from the mean." },
      { term: "MAD", meaning: "Median absolute deviation, a spread measure that ignores extreme values." },
      { term: "Isolation forest", meaning: "An ensemble of random trees; points isolated in few splits look anomalous." },
      { term: "Contamination", meaning: "IsolationForest setting for the expected share of outliers; it sets the threshold." },
      { term: "False alert rate", meaning: "Share of normal rows that the detector flags." },
    ],
    example: {
      lang: "python",
      code: "import numpy as np\nfrom sklearn.ensemble import IsolationForest\n\nrng = np.random.default_rng(0)\nnormal = rng.normal(0, 1, size=(2000, 2))\nodd = rng.uniform(-6, 6, size=(40, 2))\nX = np.vstack([normal, odd]); y = np.r_[np.zeros(2000), np.ones(40)]\n\niso = IsolationForest(n_estimators=200, contamination=0.02, random_state=0).fit(X)\nflag = iso.predict(X) == -1\nprint(\"recall\", flag[y == 1].mean().round(2))\nprint(\"false alert rate\", flag[y == 0].mean().round(3))",
      caption: "Synthetic data with known anomalies lets you measure both recall and false alerts.",
    },
    pitfalls: [
      "Leaving contamination at a guess and treating the flagged share as the true anomaly rate.",
      "Computing the mean and standard deviation on data full of the anomalies you want to catch.",
      "Shipping a detector with no owner, review queue or way to mark alerts as false.",
    ],
    check: [
      { q: "Why does an isolation forest score an outlier as unusual?", a: "Random splits separate an isolated point from the rest in fewer steps, so its average path length is short." },
      { q: "A detector has a 0.5 percent false alert rate and scores 200,000 normal events a day. How many false alerts is that?", a: "About 1,000 a day, which is probably far more than a team can review." },
    ],
  },
};

export default explainers;
