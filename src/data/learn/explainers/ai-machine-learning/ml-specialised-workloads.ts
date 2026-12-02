import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-specialised-workloads/ml-time-series-forecasting": {
    summary:
      "Forecasting predicts future values of a series, such as daily sales, from its own past and from known calendar facts. You turn the series into a table with lag and rolling features, compare against naive and seasonal naive baselines, and test with a rolling-origin backtest that only ever trains on the past. A useful forecast also says how uncertain it is, with an interval rather than a single number.",
    analogy: "Backtesting is like checking a weather forecaster by giving them only last year's data up to each morning and scoring what they said about the next day.",
    visuals: [
      {
        type: "flow",
        title: "A leak-free forecasting workflow",
        steps: [
          { label: "Plot the series", detail: "Look for trend, seasonality and breaks" },
          { label: "Set baselines", detail: "Naive and seasonal naive forecasts" },
          { label: "Build features", detail: "Lags and rolling stats from past values only" },
          { label: "Rolling backtest", detail: "Train on the past, test on the next window, repeat" },
          { label: "Add intervals", detail: "From backtest errors, then check coverage" },
        ],
      },
      {
        type: "compare",
        title: "Random split versus time split",
        columns: [
          { title: "Random K-fold", points: ["Mixes future rows into training", "Scores look too good", "Ignores the order of time", "Fine for independent rows only"] },
          { title: "Rolling-origin backtest", points: ["Training always ends before the test window", "Mimics real use", "Gives one score per origin", "TimeSeriesSplit in scikit-learn"] },
        ],
      },
    ],
    keyPoints: [
      "Seasonal naive, which repeats the value from one season ago, is the baseline your model must beat.",
      "Every feature must be computable at the moment of forecasting: shift before you roll.",
      "Never shuffle time series rows; use a rolling-origin backtest such as TimeSeriesSplit.",
      "Report a forecast interval and check how often real values fall inside it.",
    ],
    terms: [
      { term: "Seasonality", meaning: "A pattern that repeats over a fixed period, such as every 7 days." },
      { term: "Lag feature", meaning: "The value of the series a fixed number of steps earlier." },
      { term: "Seasonal naive", meaning: "Forecast equals the value one full season ago." },
      { term: "Horizon", meaning: "How many steps ahead you forecast." },
      { term: "Rolling-origin backtest", meaning: "Repeated train-then-forecast tests with the cut-off moving forward." },
      { term: "Prediction interval", meaning: "A range expected to contain the future value with a stated probability." },
    ],
    example: {
      lang: "python",
      code: "import numpy as np, pandas as pd\n\nidx = pd.date_range(\"2025-01-01\", periods=365, freq=\"D\")\nrng = np.random.default_rng(0)\nsales = 100 + 0.1 * np.arange(365) + 15 * (idx.dayofweek >= 5) + rng.normal(0, 5, 365)\ndf = pd.DataFrame({\"y\": sales}, index=idx)\ndf[\"lag_1\"] = df[\"y\"].shift(1)\ndf[\"lag_7\"] = df[\"y\"].shift(7)\ndf[\"roll_mean_7\"] = df[\"y\"].shift(1).rolling(7).mean()\ndf[\"dow\"] = df.index.dayofweek\ndf = df.dropna()",
      caption: "shift(1) before rolling keeps today's value out of today's features.",
    },
    pitfalls: [
      "Computing rolling(7).mean() without shift, so the feature includes the value you are predicting.",
      "Using lag_1 to forecast 7 days ahead, when that lag will not exist yet at forecast time.",
      "Reporting accuracy without a seasonal naive baseline, so nobody knows if the model adds value.",
    ],
    check: [
      { q: "What is the seasonal naive forecast for next Monday on daily data with weekly seasonality?", a: "The actual value from last Monday, seven days earlier." },
      { q: "Why is random K-fold cross-validation wrong for forecasting?", a: "It trains on rows from after the test rows, leaking future information and overstating accuracy." },
      { q: "Your 80 percent interval contained the actual value only 55 percent of the time in backtests. What does that mean?", a: "The intervals are too narrow; the model is overconfident and the intervals need widening." },
    ],
  },

  "ml-specialised-workloads/ml-recommenders": {
    summary:
      "A recommender ranks items, such as products or articles, for each user. Collaborative filtering uses what similar users or items did, while content-based methods use item descriptions, and real systems combine them to handle new users and new items. Because the output is a ranked list, you measure it with ranking metrics such as recall@k and NDCG on interactions held out by time.",
    analogy: "Collaborative filtering is a friend saying people who bought this also bought that; content-based filtering is a shop assistant saying this book is by the same author and in the same genre.",
    visuals: [
      {
        type: "tree",
        title: "Main recommender approaches",
        root: "Recommender",
        children: [
          { label: "Popularity baseline", children: ["Most bought items", "Works for everyone, personal to no one"] },
          { label: "Collaborative filtering", children: ["Item-item similarity", "User-user similarity", "Matrix factorisation"] },
          { label: "Content-based", children: ["Item text and tags", "TF-IDF or embeddings", "Works for brand-new items"] },
          { label: "Hybrid", children: ["Blend scores", "Fall back on cold start"] },
        ],
      },
      {
        type: "flow",
        title: "Building and testing a recommender",
        steps: [
          { label: "Log interactions", detail: "user, item, timestamp, signal" },
          { label: "Split by time", detail: "Hold out each user's latest interactions" },
          { label: "Build user-item matrix", detail: "Sparse, from training rows only" },
          { label: "Score and rank", detail: "Top k unseen items per user" },
          { label: "Measure", detail: "recall@k and NDCG@k against the held-out items" },
        ],
      },
    ],
    keyPoints: [
      "Always compare against a popularity baseline; it is surprisingly hard to beat.",
      "The user-item matrix is mostly empty, so store it as a sparse matrix.",
      "Cold start means no history: new users need popular or onboarding-based picks, new items need content features.",
      "Remove items the user already interacted with before ranking, unless repeats are the point.",
      "recall@k asks how many held-out items you found; NDCG@k also rewards putting them near the top.",
    ],
    terms: [
      { term: "User-item matrix", meaning: "Rows are users, columns are items, cells hold interactions." },
      { term: "Implicit feedback", meaning: "Signals such as clicks or purchases, rather than explicit star ratings." },
      { term: "Cosine similarity", meaning: "How closely two vectors point the same way, from -1 to 1." },
      { term: "Cold start", meaning: "Recommending for a user or item with little or no history." },
      { term: "recall@k", meaning: "Share of a user's relevant held-out items that appear in their top k." },
      { term: "NDCG@k", meaning: "Ranking score from 0 to 1 that gives more credit to hits near the top." },
    ],
    example: {
      lang: "python",
      code: "import numpy as np\nfrom sklearn.metrics.pairwise import cosine_similarity\n\n# rows = users, cols = items, 1 = purchased\nR = np.array([[1, 1, 0, 0, 1],\n              [1, 0, 1, 0, 0],\n              [0, 1, 0, 1, 1],\n              [1, 1, 0, 0, 0]])\nitem_sim = cosine_similarity(R.T)\nnp.fill_diagonal(item_sim, 0)\nscores = R @ item_sim           # sum of similarity to items each user has\nscores[R > 0] = -np.inf         # do not recommend what they already have\nprint(np.argsort(-scores, axis=1)[:, :2])  # top 2 items per user",
      caption: "Item-item collaborative filtering in a few lines.",
    },
    pitfalls: [
      "Splitting interactions randomly, so the model learns from purchases made after the ones it is tested on.",
      "Leaving already-purchased items in the ranking, which inflates offline scores and annoys users.",
      "Judging a recommender by rating error when the product shows a ranked list.",
    ],
    check: [
      { q: "Why can a content-based recommender help with a brand-new item?", a: "It only needs the item's description or tags, not any interaction history." },
      { q: "A user has 4 held-out items and your top 10 contains 2 of them. What is recall@10?", a: "2 / 4 = 0.5." },
      { q: "Two lists both contain one relevant item, at rank 1 and rank 9. Which has the higher NDCG?", a: "The list with the hit at rank 1, because NDCG discounts hits lower in the list." },
    ],
  },
};

export default explainers;
