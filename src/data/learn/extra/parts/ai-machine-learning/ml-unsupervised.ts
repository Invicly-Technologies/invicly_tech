import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ml-unsupervised/ml-clustering": {
    plain: [
      "Most machine learning you have seen so far learns from labels: each row comes with the right answer. Clustering has no answers. You hand it a table and ask which rows look alike. The result is a group number for each row, such as cluster 0, 1 or 2. The algorithm does not know what the groups mean; that part is your job.",
      "K-means is the simplest method. You pick how many groups you want, called k. It drops k centre points into the data, assigns each row to its nearest centre, moves each centre to the middle of its rows, and repeats until nothing changes. It is fast and easy to explain, but it likes round groups of similar size.",
      "DBSCAN works differently. It looks for crowded areas. If a point has enough neighbours within a small radius, it is part of a dense region, and connected dense regions become clusters. Points in empty space are labelled noise. You do not choose the number of groups, but you do choose the radius, called eps.",
      "Both methods measure distance, so units matter. If one column is income in pounds and another is age in years, income differences of thousands will drown out age differences of tens. Scaling every column to a similar range fixes this. Without scaling, you are mostly clustering on your biggest column.",
      "Finally, a clustering result is a suggestion, not a fact. Scores like the silhouette tell you whether groups are tidy and separate. They cannot tell you whether the groups are stable, useful or real. You check that by refitting on different samples and by asking someone who knows the domain.",
    ],
    deepDive: [
      {
        heading: "Choosing k without fooling yourself",
        body: "K-means needs k before it starts. The usual tools are the elbow plot and the silhouette score. The elbow plot shows inertia, the total squared distance from points to their centres, for k from 2 to about 10. Inertia always falls as k grows, because more centres means shorter distances, so you look for the bend where adding a cluster stops helping much. The silhouette score compares, for each point, the average distance to its own cluster with the average distance to the nearest other cluster. Values near 1 mean tight, separate groups; near 0 means overlapping groups.\n\nThe two often disagree, and real data rarely has a sharp elbow. Treat them as a shortlist. Then pick the k whose groups you can describe and act on. In scikit-learn 1.4 and later, KMeans defaults to n_init=\"auto\"; setting n_init=10 explicitly runs ten random starts and keeps the best, which reduces bad local solutions.",
        bullets: ["Plot inertia and silhouette for k = 2 to 10", "Fix random_state while comparing k values", "Prefer a k you can explain over a slightly higher score"],
      },
      {
        heading: "Tuning DBSCAN with a k-distance plot",
        body: "DBSCAN has two settings. min_samples is how many points, including the point itself, must sit within eps for it to be a core point; the default is 5, and a common rule of thumb is about twice the number of features. eps is the radius, in scaled units, with a default of 0.5 that is rarely right for your data.\n\nTo choose eps, compute each point's distance to its min_samples-th nearest neighbour with NearestNeighbors, sort these distances and plot them. Most points have small distances; noise points have large ones. The curve bends upward at a knee, and that distance is a good first eps. Too small and almost everything becomes noise; too large and everything merges into one cluster. Always report the share of points labelled -1, because a result with 40 percent noise means something very different from one with 2 percent.",
        visual: {
          type: "flow",
          title: "How DBSCAN labels a point",
          steps: [
            { label: "Count neighbours", detail: "Points within eps, including itself" },
            { label: "Core point", detail: "At least min_samples neighbours" },
            { label: "Border point", detail: "Fewer neighbours but within eps of a core point" },
            { label: "Noise", detail: "Neither core nor border: label -1" },
            { label: "Join clusters", detail: "Core points within eps of each other share a cluster" },
          ],
        },
      },
      {
        heading: "Testing cluster stability",
        body: "A real structure should survive small changes. A practical test: draw several bootstrap samples or random 80 percent subsets, refit the clustering on each, and compare the labels on the rows they share using the adjusted Rand index (ARI). ARI is 1 for identical groupings and about 0 for random agreement, and it does not care that cluster 2 in one run is called cluster 0 in another.\n\nAlso refit k-means with different random seeds and DBSCAN with eps nudged up and down by 10 to 20 percent. If ARI stays above about 0.8, the groups are fairly stable. If it swings between 0.3 and 0.9, the clusters depend on luck or on a fragile setting, and you should not build decisions on them. Report stability next to any cluster profile you share.",
        bullets: ["Use adjusted_rand_score from sklearn.metrics", "Compare labels only on rows present in both fits", "Check seeds, subsets and nearby parameter values"],
      },
      {
        heading: "What cluster scores do not tell you",
        body: "Silhouette, Davies-Bouldin and Calinski-Harabasz scores all measure geometry: how compact and separated the groups are in the features you chose. They inherit every choice you made. Drop a column, change the scaling or add a log transform and the scores change, even though the customers did not.\n\nThey also favour certain shapes. Silhouette rewards round, convex groups, so it can score a good DBSCAN result on long curved clusters lower than a poor k-means split. And none of them can see usefulness. A perfectly separated cluster of test accounts or of rows with missing values scores well and is useless. The honest workflow is to profile each cluster with simple summaries, look at example rows, check stability, and ask whether a team would treat these groups differently.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The k-means loop",
        steps: [
          { label: "Place k centres", detail: "k-means++ picks spread-out starting points" },
          { label: "Assign", detail: "Each point joins its nearest centre" },
          { label: "Update", detail: "Move each centre to the mean of its points" },
          { label: "Check", detail: "Stop when assignments no longer change" },
        ],
      },
    ],
    examples: [
      {
        title: "Scaling changes the answer",
        explanation: "You have 500 synthetic customers with annual spend (0 to 20,000) and visits per month (0 to 30). Step 1: run k-means with k=3 on the raw columns. The groups split almost entirely on spend because its numbers are a thousand times larger. Step 2: scale both columns with StandardScaler and refit. Now visits matter too and a group of frequent, low-spend visitors appears. Step 3: compare the two labelings with the adjusted Rand index; a low value shows how much scaling changed the result. Lesson: decide what similar means before you cluster.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.cluster import KMeans\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.metrics import adjusted_rand_score\n\nrng = np.random.default_rng(1)\nX = np.c_[rng.gamma(2, 3000, 500), rng.poisson(8, 500)]\nraw = KMeans(3, n_init=10, random_state=0).fit_predict(X)\nXs = StandardScaler().fit_transform(X)\nscaled = KMeans(3, n_init=10, random_state=0).fit_predict(Xs)\nprint(\"ARI raw vs scaled:\", round(adjusted_rand_score(raw, scaled), 2))",
        },
      },
      {
        title: "DBSCAN on two moons",
        explanation: "make_moons creates two curved, interlocking half circles. Step 1: fit k-means with k=2; it cuts straight across both moons because it only draws straight borders between centres. Step 2: scale the data, then fit DBSCAN with eps=0.3 and min_samples=5. It follows each curve and recovers both moons. Step 3: count labels equal to -1 to see how many points were called noise. Step 4: try eps=0.1 and eps=1.0 to see too much noise and a single merged cluster.",
        code: {
          lang: "python",
          code: "from sklearn.datasets import make_moons\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.cluster import DBSCAN\nimport numpy as np\n\nX, _ = make_moons(n_samples=400, noise=0.06, random_state=0)\nXs = StandardScaler().fit_transform(X)\nfor eps in [0.1, 0.3, 1.0]:\n    labels = DBSCAN(eps=eps, min_samples=5).fit_predict(Xs)\n    n = len(set(labels) - {-1})\n    print(eps, \"clusters:\", n, \"noise:\", np.mean(labels == -1).round(2))",
        },
      },
    ],
    cheatSheet: [
      "Scale first: StandardScaler before KMeans or DBSCAN",
      "KMeans(n_clusters=k, n_init=10, random_state=0); inertia_ always falls as k rises",
      "silhouette_score ranges -1 to 1; higher means tighter, more separate groups",
      "DBSCAN defaults: eps=0.5, min_samples=5; label -1 means noise",
      "Pick eps from the knee of a sorted k-nearest-neighbour distance plot",
      "adjusted_rand_score compares two clusterings and ignores label names",
      "Report noise share, stability and a profile of each cluster",
    ],
    quiz: [
      {
        q: "Why does inertia alone make a poor way to choose k?",
        options: ["It can only be computed for k = 2", "It always decreases as k increases", "It ignores the centroids", "It needs labelled data"],
        answer: 1,
        why: "More centres always shorten distances, so the lowest inertia is simply the largest k.",
      },
      {
        q: "DBSCAN labels 45 percent of your points as -1. What is the most likely fix to try first?",
        options: ["Lower min_samples to 1", "Remove the scaler", "Increase eps a little", "Switch to a supervised model"],
        answer: 2,
        why: "A radius that is too small leaves most points without enough neighbours, so they become noise.",
      },
      {
        q: "Which data shape suits DBSCAN better than k-means?",
        options: ["Long curved groups of similar density", "Round blobs of equal size", "A single dense blob", "Groups whose densities differ a lot"],
        answer: 0,
        why: "DBSCAN follows dense regions of any shape, while k-means draws straight borders between centres.",
      },
      {
        q: "Refitting k-means on five random subsets gives pairwise ARI values from 0.35 to 0.9. What should you conclude?",
        options: ["The clusters are very stable", "The silhouette score must be wrong", "k-means cannot run on subsets", "The grouping is fragile and should not drive decisions yet"],
        answer: 3,
        why: "Large swings in agreement mean the groups depend on which rows were sampled.",
      },
      {
        q: "A cluster has a high silhouette score and contains only rows with a missing postcode. What does this show?",
        options: ["A good score does not mean a useful cluster", "Silhouette handles missing data well", "The cluster is a valuable segment", "k is too small"],
        answer: 0,
        why: "Geometric separation can come from data quirks that have no business meaning.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Generate 300 points with make_blobs(centers=3), scale them and fit k-means for k from 2 to 6. Print inertia and silhouette for each k.",
        hint: "Loop over k, fit KMeans, then call silhouette_score on the scaled data and the labels.",
        solution: "from sklearn.datasets import make_blobs\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.cluster import KMeans\nfrom sklearn.metrics import silhouette_score\nX, _ = make_blobs(300, centers=3, random_state=2)\nXs = StandardScaler().fit_transform(X)\nfor k in range(2, 7):\n    km = KMeans(k, n_init=10, random_state=0).fit(Xs)\n    print(k, round(km.inertia_), round(silhouette_score(Xs, km.labels_), 3))\n# Expect the silhouette to peak at k=3.",
      },
      {
        level: "medium",
        task: "Draw a k-distance plot for scaled make_moons data with min_samples=5 and use the knee to choose eps for DBSCAN.",
        hint: "NearestNeighbors(n_neighbors=5).kneighbors returns distances; take the last column and sort it.",
        solution: "import numpy as np, matplotlib.pyplot as plt\nfrom sklearn.neighbors import NearestNeighbors\nfrom sklearn.datasets import make_moons\nfrom sklearn.preprocessing import StandardScaler\nX, _ = make_moons(400, noise=0.06, random_state=0)\nXs = StandardScaler().fit_transform(X)\nd, _ = NearestNeighbors(n_neighbors=5).fit(Xs).kneighbors(Xs)\nplt.plot(np.sort(d[:, -1])); plt.ylabel(\"5th neighbour distance\"); plt.show()\n# Read eps at the knee (around 0.2 to 0.3 here), then fit DBSCAN(eps, 5).",
      },
      {
        level: "hard",
        task: "Measure k-means stability: fit k=4 on ten random 80 percent subsets of a scaled dataset and report the mean pairwise ARI on shared rows.",
        hint: "Keep the row indexes of each subset; for each pair, find their intersection and compare labels there.",
        solution: "import numpy as np, itertools\nfrom sklearn.cluster import KMeans\nfrom sklearn.metrics import adjusted_rand_score\nrng = np.random.default_rng(0); n = len(Xs); fits = []\nfor s in range(10):\n    idx = rng.choice(n, int(0.8 * n), replace=False)\n    lab = KMeans(4, n_init=10, random_state=s).fit_predict(Xs[idx])\n    fits.append(dict(zip(idx, lab)))\naris = [adjusted_rand_score([a[i] for i in set(a) & set(b)], [b[i] for i in set(a) & set(b)])\n        for a, b in itertools.combinations(fits, 2)]\nprint(\"mean ARI\", round(np.mean(aris), 2))  # above about 0.8 suggests stable groups",
      },
    ],
    faq: [
      { q: "Do I need labels to evaluate clustering?", a: "No, but labels help if you have some. Without them you rely on internal scores, stability checks and domain review; with a few known labels you can also measure agreement with the adjusted Rand index." },
      { q: "Can k-means handle categorical columns?", a: "Not directly, because the mean of categories is meaningless. One-hot encoding works for a few categories, or use a method designed for mixed data, such as k-prototypes from a separate library." },
      { q: "Should I use HDBSCAN instead of DBSCAN?", a: "HDBSCAN, available in scikit-learn since version 1.3, handles clusters of different densities better and removes the need to pick eps. Learn DBSCAN first, because HDBSCAN builds on the same ideas." },
    ],
  },

  "ml-unsupervised/ml-dimensionality-reduction": {
    plain: [
      "Many datasets have dozens or hundreds of columns. That makes them hard to look at and can slow models down. Dimensionality reduction creates a small number of new columns that summarise the old ones. You trade a little detail for a lot of simplicity.",
      "PCA, short for principal component analysis, is the classic method. It finds the direction in which your data spreads out most and calls it the first component. The second component is the next most spread-out direction at a right angle to the first, and so on. Each component is a weighted mix of the original columns.",
      "PCA tells you how much of the total spread each component keeps, called the explained variance ratio. If the first five components keep 90 percent, you might drop the rest. But spread is not the same as usefulness. A tiny direction might be exactly the one that separates fraud from normal payments.",
      "For pictures, people often use t-SNE or UMAP. They squash the data onto a flat 2D map so that rows that were close stay close. The maps can be beautiful, but the size of the blobs and the gaps between them do not mean much. Use them to get ideas, then check those ideas properly.",
    ],
    deepDive: [
      {
        heading: "What PCA actually computes",
        body: "PCA centres each column at zero, then finds orthogonal directions, called principal components, ordered by how much variance the data has along them. Under the hood scikit-learn uses a singular value decomposition. Each component is a vector of loadings, stored in components_, one weight per original feature. Projecting a row onto the components gives its new coordinates.\n\nScaling matters. PCA on raw data treats a column in grams as far more important than one in kilograms, because its variance is larger. Standardise first unless all columns share units and you truly want bigger spreads to count more. You can pass n_components as an integer, or as a float between 0 and 1, such as 0.9, to keep enough components to reach that share of variance.",
        bullets: ["components_: loadings, shape (n_components, n_features)", "explained_variance_ratio_: share per component", "n_components=0.9 keeps 90 percent of variance", "inverse_transform maps back to approximate original values"],
      },
      {
        heading: "Reading explained variance",
        body: "Plot the cumulative sum of explained_variance_ratio_. A steep early rise means a few directions capture most of the spread, which often happens when features are strongly correlated, such as height in centimetres and height in inches. A slow, steady rise means the information is spread across many directions and PCA will not compress much.\n\nLook at the loadings of the first few components to name them. If PC1 has large positive weights on every spending column, it is roughly overall spend. Be careful: signs can flip between runs or library versions, so a negative loading is not meaningful on its own, only relative to the others. Never claim that a component is a real-world cause; it is a summary of correlation in your sample.",
        visual: {
          type: "layers",
          title: "What each PCA output tells you",
          layers: [
            { label: "Cumulative variance curve", detail: "How many components you need" },
            { label: "explained_variance_ratio_", detail: "Spread kept by each component" },
            { label: "components_ (loadings)", detail: "Which features build each component" },
            { label: "Transformed data", detail: "Each row's coordinates on the new axes" },
          ],
        },
      },
      {
        heading: "Testing whether reduced features help",
        body: "The real question is whether PCA improves the task you care about. Build two pipelines, one with StandardScaler and your model, one with StandardScaler, PCA and the same model, and compare them with the same cross-validation folds. Putting PCA inside the pipeline matters: each fold then fits its own components on training rows only, so no test information leaks in.\n\nTry several n_components values, or tune it with GridSearchCV. You will often see that PCA makes a linear model faster with similar accuracy, helps a little when features are very correlated, and hurts tree models, which handle many columns well and lose interpretability on rotated axes. Keep PCA only if it wins on your metric or on speed by a margin that matters.",
      },
      {
        heading: "Reading t-SNE and UMAP plots honestly",
        body: "t-SNE turns distances into neighbour probabilities and arranges points in 2D so that close neighbours stay close. It is random, so different seeds give different pictures. Its main setting, perplexity, defaults to 30 and roughly sets how many neighbours each point considers; different values can split or merge blobs.\n\nThree rules keep you honest. First, blob sizes mean little, because t-SNE expands dense regions and shrinks sparse ones. Second, distances between blobs mean little; two far-apart blobs are not necessarily more different than two nearby ones. Third, random noise can form apparent clusters at low perplexity. UMAP, from the separate umap-learn package, is faster and keeps more global layout, but the same caution applies. Run several perplexities and seeds; trust only patterns that persist and that you can confirm with another method.",
        bullets: ["Plot several perplexities, for example 5, 30 and 50", "Fix random_state to make a plot reproducible", "Colour points by a known label to check what the map shows"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Choosing a reduction method",
        root: "Why reduce dimensions?",
        children: [
          { label: "Speed up or simplify a model", children: ["PCA in a Pipeline", "Check score with and without"] },
          { label: "Draw a 2D picture", children: ["PCA first, as an honest baseline", "t-SNE or UMAP for local structure"] },
          { label: "Remove correlated columns", children: ["PCA", "Or simply drop duplicates by hand"] },
          { label: "Need to explain features", children: ["Prefer feature selection", "Components mix many columns"] },
        ],
      },
    ],
    examples: [
      {
        title: "How many components for the digits dataset?",
        explanation: "load_digits has 64 pixel columns. Step 1: scale and fit PCA with all components. Step 2: compute the cumulative explained variance and find how many components reach 90 percent; for standardised digits it is roughly 30. Step 3: compare cross-validated accuracy for a logistic regression with all 64 columns and with that many components. Expect similar accuracy with half the columns. Step 4: try 10 components; accuracy usually drops, even though those 10 components still keep a large share of the variance.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.datasets import load_digits\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.decomposition import PCA\n\nX, y = load_digits(return_X_y=True)\nXs = StandardScaler().fit_transform(X)\ncum = np.cumsum(PCA().fit(Xs).explained_variance_ratio_)\nprint(\"components for 90%:\", int(np.argmax(cum >= 0.9)) + 1)\nprint(\"variance kept by 10:\", cum[9].round(2))",
        },
      },
      {
        title: "The low-variance signal trap",
        explanation: "Build a synthetic dataset where two columns have large variance but are pure noise, and a third column has small variance and decides the label. Step 1: without scaling, PCA with one component keeps mostly the noisy columns. Step 2: a classifier on that single component scores near 50 percent. Step 3: the same classifier on the raw columns scores near 100 percent. Lesson: high explained variance can throw away the very direction the target depends on.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.decomposition import PCA\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import cross_val_score\nfrom sklearn.pipeline import make_pipeline\n\nrng = np.random.default_rng(0)\nsignal = rng.normal(0, 0.1, 1000); y = (signal > 0).astype(int)\nX = np.c_[rng.normal(0, 10, 1000), rng.normal(0, 10, 1000), signal]\nwith_pca = make_pipeline(PCA(1), LogisticRegression())\nprint(\"PCA(1):\", cross_val_score(with_pca, X, y).mean().round(2))\nprint(\"raw:\", cross_val_score(LogisticRegression(), X, y).mean().round(2))",
        },
      },
    ],
    cheatSheet: [
      "Scale, then PCA: make_pipeline(StandardScaler(), PCA(n_components=0.9), model)",
      "explained_variance_ratio_ is spread kept, not target signal kept",
      "components_ holds loadings; signs can flip, compare magnitudes",
      "Fit PCA inside the pipeline so cross-validation does not leak",
      "TSNE has fit_transform only; it cannot project new rows",
      "t-SNE perplexity defaults to 30; try several values and seeds",
      "Do not read t-SNE blob sizes or gaps as real distances",
    ],
    quiz: [
      {
        q: "What does explained_variance_ratio_[0] = 0.55 mean?",
        options: ["The model is 55 percent accurate", "The first component keeps 55 percent of the total variance", "55 percent of features were dropped", "The first component explains 55 percent of the target"],
        answer: 1,
        why: "The ratio describes spread in the features, not accuracy or target signal.",
      },
      {
        q: "Why should PCA be placed inside a scikit-learn Pipeline during cross-validation?",
        options: ["So each fold fits components on its training rows only", "PCA runs faster in a pipeline", "Pipelines scale data automatically", "PCA cannot run outside a pipeline"],
        answer: 0,
        why: "Fitting PCA on all rows first lets test rows influence the components, a form of leakage.",
      },
      {
        q: "Two blobs in a t-SNE plot are far apart. What can you safely conclude?",
        options: ["They are the most different groups in the data", "They must be separate classes", "Very little without checking another way", "PCA would show the same distance"],
        answer: 2,
        why: "t-SNE does not preserve global distances, so gaps between blobs are not reliable.",
      },
      {
        q: "You skip scaling and PCA's first component is almost entirely one column measured in millimetres. Why?",
        options: ["That column is the most important for the target", "PCA prefers integer columns", "Millimetres are a special case", "That column has the largest variance because of its units"],
        answer: 3,
        why: "Without standardising, the column with the biggest numeric spread dominates the first component.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Fit PCA on the scaled wine dataset (load_wine) and print the explained variance ratio of the first three components and their total.",
        hint: "Use PCA(n_components=3) after StandardScaler, then sum explained_variance_ratio_.",
        solution: "from sklearn.datasets import load_wine\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.decomposition import PCA\nX, y = load_wine(return_X_y=True)\npca = PCA(n_components=3).fit(StandardScaler().fit_transform(X))\nprint(pca.explained_variance_ratio_.round(3))\nprint(\"total:\", pca.explained_variance_ratio_.sum().round(3))\n# Roughly 0.36, 0.19, 0.11; about two thirds in total.",
      },
      {
        level: "medium",
        task: "Use GridSearchCV to choose n_components for a pipeline of StandardScaler, PCA and LogisticRegression on load_digits. Report the best value and its score.",
        hint: "Name the PCA step and use the parameter name pca__n_components.",
        solution: "from sklearn.datasets import load_digits\nfrom sklearn.pipeline import Pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.decomposition import PCA\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import GridSearchCV\nX, y = load_digits(return_X_y=True)\npipe = Pipeline([(\"sc\", StandardScaler()), (\"pca\", PCA()), (\"lr\", LogisticRegression(max_iter=2000))])\ngs = GridSearchCV(pipe, {\"pca__n_components\": [10, 20, 30, 40, 64]}, cv=5).fit(X, y)\nprint(gs.best_params_, round(gs.best_score_, 3))",
      },
      {
        level: "hard",
        task: "Show that t-SNE can invent structure: run TSNE on 500 rows of pure Gaussian noise with 10 features at perplexity 2 and 30, and describe what you see.",
        hint: "Use rng.normal for the data and plot both embeddings side by side with fixed random_state.",
        solution: "import numpy as np, matplotlib.pyplot as plt\nfrom sklearn.manifold import TSNE\nX = np.random.default_rng(0).normal(size=(500, 10))\nfig, ax = plt.subplots(1, 2, figsize=(8, 4))\nfor a, p in zip(ax, [2, 30]):\n    Z = TSNE(perplexity=p, random_state=0).fit_transform(X)\n    a.scatter(Z[:, 0], Z[:, 1], s=4); a.set_title(f\"perplexity {p}\")\nplt.show()\n# Low perplexity often shows small clumps that look like clusters,\n# although the data has no groups at all.",
      },
    ],
    faq: [
      { q: "Is PCA a feature selection method?", a: "No. Feature selection keeps some original columns; PCA builds new columns that mix all the originals. If you need to explain which original features matter, use feature selection instead." },
      { q: "Should I use t-SNE or UMAP?", a: "Both are fine for exploration. UMAP is usually faster and keeps more of the overall layout, but it is a separate package (umap-learn). Neither should be used as proof of how many groups exist." },
      { q: "How many components should I keep?", a: "Start with the number that reaches 80 to 95 percent cumulative variance, then let downstream model performance make the final choice." },
    ],
  },

  "ml-unsupervised/ml-anomaly-scoring": {
    plain: [
      "An anomaly is a data point that does not fit the usual pattern: a payment ten times bigger than normal, a server suddenly using all its memory, a sensor reading of minus 400 degrees. Anomaly detection tries to find these automatically, usually without a list of past examples to learn from.",
      "Most detectors work in two steps. First they give every row a score for how unusual it looks. Then a threshold turns the score into a yes or no: alert, or no alert. The scoring method gets the attention, but the threshold decides how many alerts people receive.",
      "The simplest score is the z-score: how many standard deviations a value is from the average. A common rule is to alert above 3. It is easy to explain and works for one roughly bell-shaped number. For many columns at once, an isolation forest is a good next step. It builds random trees and notices which points are easy to cut off from the rest.",
      "Every threshold makes two kinds of mistake. It can miss a real problem, or it can raise a false alarm. When false alarms pile up, people stop looking, and then the detector is worthless. So before you ship, estimate how many false alerts per day each threshold will produce.",
    ],
    deepDive: [
      {
        heading: "Start with synthetic anomalies",
        body: "Real anomalies are rare and usually unlabelled, so you cannot measure a detector on them at first. Synthetic data fixes this. Generate a large normal population, for example two correlated Gaussian features, then inject a known number of anomalies of different kinds: point anomalies far from everything, contextual ones that are normal in value but wrong for their group, and subtle ones just outside the normal range.\n\nKeep a column that says which rows you injected. Now you can compute recall, the share of injected anomalies caught, and the false alert rate, the share of normal rows flagged, for any method and threshold. Be honest about the limits: your detector will look excellent on obvious anomalies you invented. Include hard cases, and later validate on a small, reviewed sample of real data.",
        bullets: ["Point anomalies: far from all normal data", "Contextual anomalies: normal value, wrong context", "Subtle anomalies: just outside normal ranges", "Always keep the ground-truth flag for evaluation"],
      },
      {
        heading: "Statistical thresholds and their weak spots",
        body: "A z-score is (value - mean) / standard deviation. With truly normal data, about 0.27 percent of values fall beyond 3 standard deviations, so even a perfect process will raise that many false alerts. Real data often has heavier tails, so the true rate is usually higher.\n\nThe bigger problem is masking: large outliers inflate the mean and standard deviation, which makes other outliers look normal. A robust z-score fixes this by using the median and the median absolute deviation (MAD): 0.6745 x (value - median) / MAD, with a common cut-off of 3.5. For skewed data, such as payment amounts, transform first with a log, or use percentile thresholds such as the 99.9th percentile of a clean reference period. Statistical rules are per feature, so they miss rows that are only odd in combination, like a small payment from a new country at 3am.",
        visual: {
          type: "compare",
          title: "Three statistical thresholds",
          columns: [
            { title: "Classic z-score", points: ["Mean and standard deviation", "Cut-off about 3", "Distorted by outliers"] },
            { title: "Robust z-score", points: ["Median and MAD", "Cut-off about 3.5", "Resists masking"] },
            { title: "Percentile", points: ["Fixed quantile of clean history", "No shape assumption", "Needs a clean reference period"] },
          ],
        },
      },
      {
        heading: "How an isolation forest scores points",
        body: "An isolation forest builds many random trees. Each tree picks a random feature and a random split value, again and again, until every point in its sample sits alone. Normal points sit in crowded areas and need many splits to isolate; anomalies sit apart and are cut off in a few. The average path length across trees becomes the score.\n\nIn scikit-learn, IsolationForest defaults to n_estimators=100, max_samples=\"auto\" (256 rows per tree, or fewer for small data) and contamination=\"auto\". score_samples returns a value where lower means more abnormal; decision_function shifts this by an offset so that negative values are outliers; predict returns -1 for outliers and 1 for inliers. Setting contamination=0.01 simply places the threshold so that about 1 percent of the training rows are flagged. It does not discover the true rate. Scale is less critical than for distance methods, but drop ID columns and encode categories sensibly.",
      },
      {
        heading: "False alerts and feedback loops",
        body: "Convert rates into daily counts before choosing a threshold. A detector with 95 percent recall and a 1 percent false alert rate sounds good, but on 100,000 normal events a day it sends 1,000 false alerts. If real anomalies are 10 a day, more than 99 percent of alerts are false. Pick the threshold from the alert budget your reviewers can handle, then check what recall that gives.\n\nPlan for feedback from the start. Each alert should be marked true, false or unsure, with a short reason. Those labels let you measure precision over time, tune the threshold and eventually train a supervised model. Watch for bias in the loop: you only get labels for flagged rows, so missed anomalies stay invisible. Review a small random sample of unflagged rows too, and retrain on clean reference data so confirmed anomalies do not become the new normal.",
        visual: {
          type: "cycle",
          title: "The alert feedback loop",
          steps: [
            { label: "Detector flags rows", detail: "Within the daily alert budget" },
            { label: "Reviewer labels alerts", detail: "True, false or unsure, with a reason" },
            { label: "Sample unflagged rows", detail: "Find what the detector missed" },
            { label: "Measure precision and recall", detail: "Track them week by week" },
            { label: "Tune or retrain", detail: "Adjust threshold or features" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "One suspicious payment through the system",
        actors: ["Payment service", "Detector", "Review queue", "Analyst"],
        messages: [
          { from: 0, to: 1, label: "Send payment features" },
          { from: 1, to: 1, label: "Score below threshold: flag" },
          { from: 1, to: 2, label: "Create alert with score and reasons" },
          { from: 2, to: 3, label: "Assign for review" },
          { from: 3, to: 2, label: "Mark as false alert: known customer" },
          { from: 2, to: 1, label: "Feed label into weekly tuning" },
        ],
      },
    ],
    examples: [
      {
        title: "Masking breaks the classic z-score",
        explanation: "Simulate 1,000 response times around 200 ms with a spread of 20 ms, then add 30 extreme values near 2,000 ms. Step 1: compute classic z-scores. The outliers stretch the standard deviation from about 20 to over 300, so most of them score under 6 and moderate anomalies near 300 ms score under 1. Step 2: compute robust z-scores with the median and MAD. The median stays near 200 and the MAD stays small, so every injected value stands out clearly. Step 3: compare both at their usual cut-offs. Both still catch the extreme values, but only the robust score would also flag a moderate anomaly such as 300 ms.",
        code: {
          lang: "python",
          code: "import numpy as np\nrng = np.random.default_rng(0)\nx = np.r_[rng.normal(200, 20, 1000), rng.normal(2000, 50, 30)]\ny = np.r_[np.zeros(1000), np.ones(30)]\nz = (x - x.mean()) / x.std()\nmed = np.median(x); mad = np.median(np.abs(x - med))\nrz = 0.6745 * (x - med) / mad\nfor name, flag in [(\"z>3\", np.abs(z) > 3), (\"robust>3.5\", np.abs(rz) > 3.5)]:\n    print(name, \"recall\", flag[y == 1].mean().round(2),\n          \"false rate\", flag[y == 0].mean().round(3))",
        },
      },
      {
        title: "Choosing a threshold from an alert budget",
        explanation: "A team can review 20 alerts a day and the system sees about 50,000 events a day. Step 1: the budget allows a flag rate of 20 / 50,000 = 0.04 percent. Step 2: on a clean week of history, find the isolation forest score at the 0.04th percentile; that is the threshold. Step 3: on synthetic injected anomalies, measure what recall this threshold gives. Step 4: if recall is too low, improve features rather than lowering the threshold, because a lower threshold breaks the budget.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.ensemble import IsolationForest\n\nrng = np.random.default_rng(0)\nclean = rng.normal(size=(50000, 3))\niso = IsolationForest(random_state=0).fit(clean)\nbudget_rate = 20 / 50000\nthreshold = np.quantile(iso.score_samples(clean), budget_rate)\ntest = np.vstack([rng.normal(size=(5000, 3)), rng.normal(5, 1, size=(20, 3))])\nflag = iso.score_samples(test) < threshold\nprint(\"alerts:\", flag.sum(), \"caught:\", flag[-20:].sum(), \"of 20\")",
        },
      },
    ],
    cheatSheet: [
      "z = (x - mean) / std; normal data has about 0.27 percent beyond 3",
      "Robust z = 0.6745 x (x - median) / MAD; flag above about 3.5",
      "IsolationForest: predict gives -1 for outliers; lower score_samples = more abnormal",
      "contamination sets the flagged share; it does not measure the true anomaly rate",
      "Daily false alerts = false alert rate x normal events per day",
      "Set the threshold from the review budget, then measure recall",
      "Log every alert outcome and sample unflagged rows too",
    ],
    quiz: [
      {
        q: "Why can large outliers hide other anomalies when you use a classic z-score?",
        options: ["They lower the mean to zero", "They inflate the standard deviation, shrinking other z-scores", "They make the data categorical", "z-scores ignore large values"],
        answer: 1,
        why: "This is masking: extreme values stretch the spread so moderate anomalies look normal.",
      },
      {
        q: "In scikit-learn, what does IsolationForest.predict return for a row it considers an outlier?",
        options: ["0", "1", "-1", "The anomaly probability"],
        answer: 2,
        why: "predict returns -1 for outliers and 1 for inliers.",
      },
      {
        q: "You set contamination=0.05. What does that do?",
        options: ["Places the threshold so about 5 percent of training rows are flagged", "Proves 5 percent of the data is anomalous", "Removes 5 percent of rows before training", "Uses 5 percent of rows per tree"],
        answer: 0,
        why: "Contamination is an assumption that fixes the threshold, not a measurement.",
      },
      {
        q: "A detector flags 0.2 percent of 300,000 normal events daily and catches 15 real incidents. Roughly what share of alerts is false?",
        options: ["About 20 percent", "About 50 percent", "About 80 percent", "About 98 percent"],
        answer: 3,
        why: "600 false alerts against 15 true ones means about 600 / 615, or 98 percent, are false.",
      },
      {
        q: "Why should reviewers also look at a random sample of unflagged rows?",
        options: ["To make the queue longer", "To find anomalies the detector misses, which otherwise stay invisible", "Because unflagged rows are always anomalies", "To lower the contamination value"],
        answer: 1,
        why: "Feedback only on flagged rows hides false negatives and biases future tuning.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Generate 1,000 normal values (mean 50, std 5) and 10 injected values near 90. Flag values with an absolute z-score above 3 and print recall and the false alert rate.",
        hint: "Keep a 0/1 label array so you can split the flags into normal and injected rows.",
        solution: "import numpy as np\nrng = np.random.default_rng(1)\nx = np.r_[rng.normal(50, 5, 1000), rng.normal(90, 2, 10)]\ny = np.r_[np.zeros(1000), np.ones(10)]\nflag = np.abs((x - x.mean()) / x.std()) > 3\nprint(\"recall\", flag[y == 1].mean())\nprint(\"false alert rate\", flag[y == 0].mean().round(4))",
      },
      {
        level: "medium",
        task: "On 2D synthetic data with 2 percent injected anomalies, compare an isolation forest at contamination 0.01, 0.02 and 0.05. Report recall and false alert rate for each.",
        hint: "Fit a new IsolationForest per setting and compare predict(X) == -1 with the true labels.",
        solution: "import numpy as np\nfrom sklearn.ensemble import IsolationForest\nrng = np.random.default_rng(0)\nX = np.vstack([rng.normal(size=(2000, 2)), rng.uniform(-6, 6, size=(40, 2))])\ny = np.r_[np.zeros(2000), np.ones(40)]\nfor c in [0.01, 0.02, 0.05]:\n    f = IsolationForest(contamination=c, random_state=0).fit(X).predict(X) == -1\n    print(c, \"recall\", f[y == 1].mean().round(2), \"false\", f[y == 0].mean().round(3))\n# Higher contamination raises recall and false alerts together.",
      },
      {
        level: "hard",
        task: "Design an alert policy for a login service with 400,000 normal logins a day, 5 real attacks a day and two reviewers who can each handle 25 alerts. State the threshold rule, expected precision at 80 percent recall, and the feedback process.",
        hint: "Work out the allowed flag rate first, then count true and false alerts per day.",
        solution: "Budget: 2 x 25 = 50 alerts a day -> flag rate 50 / 400,000 = 0.0125 percent.\nThreshold: score at the 0.0125th percentile of a clean reference week.\nAt 80 percent recall: 4 true alerts, about 46 false -> precision about 8 percent.\nIf that is too low, add features (device, location change) rather than more alerts.\nFeedback: label each alert true/false/unsure with a reason in the queue.\nAlso review 20 random unflagged logins a week to estimate misses.\nRetune weekly; refit on clean data excluding confirmed attacks.",
      },
    ],
    faq: [
      { q: "What is the difference between outlier detection and novelty detection?", a: "Outlier detection assumes the training data itself contains some anomalies. Novelty detection trains on clean data only and asks whether new rows look different. scikit-learn supports both, for example LocalOutlierFactor with novelty=True." },
      { q: "Does an isolation forest need scaled features?", a: "It is much less sensitive to scale than distance-based methods because it splits one feature at a time, but you should still remove IDs and encode categories carefully." },
      { q: "When should I switch to a supervised model?", a: "Once you have enough reviewed alerts, including confirmed true and false ones, a classifier trained on those labels usually beats an unsupervised score. Keep the unsupervised detector to catch new kinds of anomaly." },
    ],
  },
};

export default extra;
