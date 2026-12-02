import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ml-specialised-workloads/ml-time-series-forecasting": {
    plain: [
      "A time series is a list of measurements in time order: daily sales, hourly web visits, monthly electricity use. Forecasting means guessing the next values. The order matters. Unlike most tables, you cannot shuffle the rows, because yesterday really does help explain today.",
      "Most series have a few familiar parts. Trend is the slow drift up or down. Seasonality is a pattern that repeats on a fixed cycle, such as busy weekends or a December peak. What is left over is noise. Plotting the series is the first and most useful step, because your eyes spot these parts quickly.",
      "Before any clever model, make a dumb forecast. The naive forecast says tomorrow equals today. The seasonal naive forecast says next Monday equals last Monday. These baselines are free and often hard to beat. If your model cannot beat them, it is not ready.",
      "To use normal machine learning models, you turn the series into a table. Each row gets features such as the value one day ago (a lag), the value seven days ago, and the average of the last week. The big rule: a feature may only use information you would really have at the time you make the forecast.",
      "Finally, a single number hides uncertainty. A good forecast says something like: we expect 120 orders, and 80 percent of the time it will be between 100 and 140. You build that range from your past errors and then check that it is honest.",
    ],
    deepDive: [
      {
        heading: "Spotting trend and seasonality",
        body: "Start with a line plot of the whole series, then zoom into a few weeks. Weekly patterns show up as a repeating saw-tooth; yearly ones need at least two years of data to confirm. A seasonal plot, where you group values by day of week or month and draw a box plot for each group, makes the pattern obvious.\n\nstatsmodels can split a series into parts. STL, in statsmodels.tsa.seasonal, separates trend, seasonal and remainder components using local smoothing and copes well with changing seasonality. An autocorrelation plot (plot_acf in statsmodels.graphics.tsaplots) shows how strongly the series relates to itself at each lag; spikes at 7, 14 and 21 confirm weekly seasonality. Also look for breaks: a price change, a new store or a pandemic can shift the level, and old data from before the break may mislead the model.",
        bullets: ["Seasonal period m: 7 for daily data with weekly cycles, 12 for monthly data with yearly cycles", "STL(series, period=7).fit() returns trend, seasonal and resid", "ACF spikes at multiples of m suggest seasonality"],
      },
      {
        heading: "Lag and rolling features without leakage",
        body: "In pandas, shift(k) moves the series down k rows, so each row sees the value from k steps earlier. Rolling statistics need care: df[\"y\"].rolling(7).mean() includes the current row, which is the target. Write df[\"y\"].shift(1).rolling(7).mean() instead, so the window ends yesterday.\n\nThe horizon changes what is allowed. If you forecast 7 days ahead, the latest value you know is 7 days old, so the smallest valid lag is 7. Either build one model per horizon with lags of at least that horizon, or forecast one step at a time and feed predictions back in, which compounds errors. Calendar features such as day of week, month and known holidays are safe because they are known in advance. External features, such as weather, are only safe if you use forecasts of them, not the values that were later observed.",
        visual: {
          type: "layers",
          title: "Which features are allowed at forecast time",
          layers: [
            { label: "Calendar", detail: "Day of week, month, holidays: always known" },
            { label: "Lags at or beyond the horizon", detail: "lag_7 is fine for a 7-day forecast" },
            { label: "Shifted rolling stats", detail: "shift(h) first, then rolling" },
            { label: "External forecasts", detail: "Weather forecast, not observed weather" },
            { label: "Not allowed", detail: "Anything computed from the target period" },
          ],
        },
      },
      {
        heading: "Rolling-origin backtests",
        body: "A backtest replays history. Pick an origin date, train on everything before it, forecast the next horizon, record the errors, then move the origin forward and repeat. The average error over many origins is a far more honest estimate than one split, because it covers different seasons and events.\n\nscikit-learn's TimeSeriesSplit does this for tabular features. By default it uses an expanding window: each split trains on all earlier rows. Use max_train_size for a sliding window when old data is less relevant, test_size to fix the window length to your horizon, and gap to leave rows between train and test when the latest data arrives late. Run the seasonal naive baseline through exactly the same splits so the comparison is fair. Use metrics in business units, such as mean absolute error, and MASE, which divides your error by the seasonal naive error so that values below 1 mean you beat it.",
        visual: {
          type: "sequence",
          title: "Three origins of an expanding-window backtest",
          actors: ["History", "Model", "Scorer"],
          messages: [
            { from: 0, to: 1, label: "Origin 1: train on Jan to Jun" },
            { from: 1, to: 2, label: "Forecast first week of July" },
            { from: 0, to: 1, label: "Origin 2: train on Jan to early Jul" },
            { from: 1, to: 2, label: "Forecast second week of July" },
            { from: 0, to: 1, label: "Origin 3: train on Jan to mid Jul" },
            { from: 1, to: 2, label: "Forecast third week of July" },
            { from: 2, to: 2, label: "Average errors and compare with baseline" },
          ],
        },
      },
      {
        heading: "Forecast intervals you can trust",
        body: "A simple and honest way to build intervals is from backtest residuals, the actual minus the forecast, collected per horizon. For an 80 percent interval, take the 10th and 90th percentiles of those residuals and add them to each new point forecast. Because errors grow with the horizon, compute separate percentiles for one day ahead, two days ahead and so on.\n\nModel-based options also exist. Statistical models in statsmodels, such as ETS or SARIMAX, return intervals through get_forecast(...).conf_int(). Gradient boosting can produce quantiles directly with a quantile loss, such as HistGradientBoostingRegressor(loss=\"quantile\", quantile=0.9). Whatever the method, check coverage on later backtest windows: an 80 percent interval should contain about 80 percent of actual values. If coverage is much lower, the intervals are too narrow, often because the backtest period was calmer than reality.",
        bullets: ["Residual = actual - forecast", "80 percent interval: 10th and 90th residual percentiles", "Compute percentiles per horizon step", "Coverage = share of actuals inside the interval"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Forecasting baselines and models",
        root: "Forecast options",
        children: [
          { label: "Baselines", children: ["Naive: last value", "Seasonal naive: value one season ago", "Moving average"] },
          { label: "Statistical models", children: ["Exponential smoothing (ETS)", "SARIMAX in statsmodels"] },
          { label: "Machine learning on lag features", children: ["Linear regression", "Gradient boosting"] },
          { label: "Uncertainty", children: ["Residual percentiles", "Quantile loss", "Model-based intervals"] },
        ],
      },
    ],
    examples: [
      {
        title: "Beating seasonal naive in a rolling backtest",
        explanation: "Use a synthetic daily series with a trend, a weekend bump and noise. Step 1: build lag_7, lag_14, a shifted 7-day mean and day of week. Step 2: create TimeSeriesSplit(n_splits=5, test_size=7) so each fold forecasts one week. Step 3: in each fold, fit a gradient boosting model and also predict with lag_7, which is exactly the seasonal naive forecast. Step 4: compare mean absolute errors across folds. If the model's error is not clearly lower on most folds, keep the baseline.",
        code: {
          lang: "python",
          code: "from sklearn.model_selection import TimeSeriesSplit\nfrom sklearn.ensemble import HistGradientBoostingRegressor\nfrom sklearn.metrics import mean_absolute_error\n\n# df has y, lag_7, lag_14, roll_mean_7 (shifted by 7), dow; NaNs dropped\nX, y = df[[\"lag_7\", \"lag_14\", \"roll_mean_7\", \"dow\"]], df[\"y\"]\nfor i, (tr, te) in enumerate(TimeSeriesSplit(n_splits=5, test_size=7).split(X)):\n    m = HistGradientBoostingRegressor(random_state=0).fit(X.iloc[tr], y.iloc[tr])\n    mae_model = mean_absolute_error(y.iloc[te], m.predict(X.iloc[te]))\n    mae_naive = mean_absolute_error(y.iloc[te], X[\"lag_7\"].iloc[te])\n    print(i, round(mae_model, 2), round(mae_naive, 2))",
        },
      },
      {
        title: "Adding an 80 percent interval from residuals",
        explanation: "Step 1: during the backtest, store every residual (actual minus forecast) from all folds. Step 2: take the 10th and 90th percentiles of those residuals. Step 3: for the final forecast, refit on all data and add the two percentiles to each point forecast. Step 4: on a later hold-out month, count how often actuals fall inside; aim for close to 80 percent. Simplification: this pools all horizons; a stricter version computes percentiles per horizon step.",
        code: {
          lang: "python",
          code: "import numpy as np\n\n# residuals: list of actual - forecast collected in the backtest\nlo, hi = np.percentile(residuals, [10, 90])\npoint = final_model.predict(X_future)\nlower, upper = point + lo, point + hi\n\n# later, when actuals arrive\ncoverage = np.mean((actuals >= lower) & (actuals <= upper))\nprint(f\"coverage: {coverage:.0%} (target 80%)\")",
        },
      },
    ],
    cheatSheet: [
      "Seasonal naive: forecast = value one season ago (lag m); always report it",
      "Leak-free rolling mean: y.shift(h).rolling(w).mean() for horizon h",
      "Smallest valid lag equals the forecast horizon",
      "TimeSeriesSplit(n_splits, test_size, gap, max_train_size); never shuffle",
      "MASE below 1 means you beat the naive benchmark",
      "80 percent interval: add the 10th and 90th residual percentiles",
      "Check interval coverage on later data; low coverage means too narrow",
    ],
    quiz: [
      {
        q: "Which feature leaks the target when forecasting today's sales?",
        options: ["Sales 7 days ago", "y.rolling(7).mean() without a shift", "Day of week", "A known public holiday flag"],
        answer: 1,
        why: "An unshifted rolling mean includes today's value, which is the thing being predicted.",
      },
      {
        q: "You forecast 14 days ahead. Which lag can you safely use without feeding predictions back in?",
        options: ["lag_1", "lag_7", "lag_14", "lag_3"],
        answer: 2,
        why: "When forecasting 14 days ahead, the most recent known value is 14 days old.",
      },
      {
        q: "Your model's MASE is 1.15. What does that tell you?",
        options: ["It is 15 percent worse than the naive benchmark", "It is 15 percent better than the baseline", "Its intervals cover 115 percent", "The model is overfitting by 15 percent"],
        answer: 0,
        why: "MASE divides your error by the naive error, so values above 1 mean the baseline wins.",
      },
      {
        q: "What does TimeSeriesSplit do by default?",
        options: ["Shuffles rows and splits into folds", "Uses a fixed-size sliding window", "Holds out a random 20 percent", "Trains on all earlier rows and tests on the next block"],
        answer: 3,
        why: "By default the training set grows with each split while test blocks move forward in time.",
      },
      {
        q: "An 80 percent interval contains the actual value 95 percent of the time. What should you do?",
        options: ["Nothing; more coverage is always better", "Narrow the interval, since it is wider than needed", "Switch to random K-fold", "Drop the seasonal features"],
        answer: 1,
        why: "Over-coverage means the interval is too wide and less useful for planning.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a daily series for 120 days with a weekly pattern, then compute the mean absolute error of the naive and seasonal naive forecasts over the last 28 days.",
        hint: "Naive is y.shift(1); seasonal naive is y.shift(7).",
        solution: "import numpy as np, pandas as pd\nidx = pd.date_range(\"2026-01-01\", periods=120, freq=\"D\")\ny = pd.Series(50 + 10 * (idx.dayofweek >= 5) + np.random.default_rng(0).normal(0, 2, 120), idx)\ntest = y.index[-28:]\nfor name, f in [(\"naive\", y.shift(1)), (\"seasonal naive\", y.shift(7))]:\n    print(name, (y[test] - f[test]).abs().mean().round(2))\n# Seasonal naive should win clearly because of the weekend bump.",
      },
      {
        level: "medium",
        task: "Build lag_7, lag_14 and a leak-free 7-day rolling mean for a 7-day horizon, and assert that no feature uses data from the last 6 days before each row.",
        hint: "Shift by 7 before rolling; check one row by hand against the raw series.",
        solution: "df = y.to_frame(\"y\")\ndf[\"lag_7\"] = df[\"y\"].shift(7)\ndf[\"lag_14\"] = df[\"y\"].shift(14)\ndf[\"roll_7\"] = df[\"y\"].shift(7).rolling(7).mean()\ndf = df.dropna()\nt = df.index[10]\nexpected = y[t - pd.Timedelta(days=13): t - pd.Timedelta(days=7)].mean()\nassert abs(df.loc[t, \"roll_7\"] - expected) < 1e-9\nprint(\"roll_7 uses days t-13 to t-7 only\")",
      },
      {
        level: "hard",
        task: "Run a 6-fold rolling backtest with a 7-day test window, collect residuals per horizon step (day 1 to day 7), and print the 80 percent interval width for each step.",
        hint: "Within each test block, position i is horizon step i + 1; group residuals by that position.",
        solution: "import numpy as np\nfrom sklearn.model_selection import TimeSeriesSplit\nfrom sklearn.linear_model import LinearRegression\nfeats = [\"lag_7\", \"lag_14\", \"roll_7\"]\nres = {h: [] for h in range(1, 8)}\nfor tr, te in TimeSeriesSplit(n_splits=6, test_size=7).split(df):\n    m = LinearRegression().fit(df[feats].iloc[tr], df[\"y\"].iloc[tr])\n    r = df[\"y\"].iloc[te].values - m.predict(df[feats].iloc[te])\n    for i, v in enumerate(r): res[i + 1].append(v)\nfor h, r in res.items():\n    lo, hi = np.percentile(r, [10, 90]); print(h, round(hi - lo, 2))\n# Six residuals per step is very few; use more folds in practice.",
      },
    ],
    faq: [
      { q: "Should I use ARIMA or machine learning for forecasting?", a: "Try both against the same baseline and backtest. Statistical models such as ETS and SARIMAX work well on single series with clear seasonality; gradient boosting on lag features often wins when you forecast many related series with extra features." },
      { q: "How much history do I need?", a: "At least two full seasonal cycles to see seasonality reliably, for example two years for yearly patterns. More history helps only if the process has not changed." },
      { q: "Why not just use a random train-test split?", a: "Random splits let the model learn from the future, so the test score is too optimistic and will not match real forecasts." },
    ],
  },

  "ml-specialised-workloads/ml-recommenders": {
    plain: [
      "A recommender decides what to show each person: which products, films or articles go at the top of their list. It does not predict a single answer. It ranks many options, and only the first few really matter because that is what people see.",
      "The raw material is a log of who did what: user 17 bought item 403, user 22 watched item 9. Put that into a table with users as rows and items as columns and you get the user-item matrix. Almost every cell is empty, because each person touches only a tiny share of all items.",
      "Collaborative filtering fills the gaps using patterns across people. If people who bought a tent also tend to buy a sleeping bag, a new tent buyer gets the sleeping bag. Content-based filtering instead looks at the items themselves, such as genre, author or description, and suggests things similar to what you already liked.",
      "Both have a weak spot called cold start. A brand-new user has no history, so collaborative filtering knows nothing about them. A brand-new item has no buyers yet. Content features, popular items and a few onboarding questions help fill these gaps.",
      "To test a recommender, hide each user's most recent interactions, ask the model for a top 10 list, and count how many hidden items appear. Recall@k counts the hits. NDCG also cares where in the list they appear, rewarding hits near the top.",
    ],
    deepDive: [
      {
        heading: "Building the user-item matrix",
        body: "Start from an interaction log with user_id, item_id, timestamp and a signal. Explicit feedback, such as star ratings, says how much someone liked something. Implicit feedback, such as clicks, views or purchases, is far more common but only shows what someone did; a missing cell means unknown, not disliked.\n\nMap user and item IDs to consecutive integers, then build a sparse matrix with scipy.sparse.csr_matrix((values, (rows, cols))). With 100,000 users and 50,000 items, a dense matrix would hold 5 billion cells, while a sparse one stores only the few million real interactions. Decide how to weight signals: a purchase might count 3, an add-to-basket 2 and a view 1, or use a log of counts so heavy users do not dominate. Filter very rare users and items, which add noise, and keep a record of the filtering so evaluation stays honest.",
        bullets: ["Implicit: missing does not mean dislike", "Use csr_matrix for row-wise operations", "Weight or log-scale repeated interactions", "Build the matrix from training rows only"],
      },
      {
        heading: "Collaborative filtering: neighbours and factors",
        body: "Item-item collaborative filtering compares item columns. Two items are similar if the same users interacted with both; cosine similarity is the usual measure. A user's score for an item is the sum of its similarity to items they already have. It is simple, explainable (because you bought X) and stable, since item relationships change slowly.\n\nUser-user filtering does the same with rows, but there are usually many more users than items and their tastes shift, so it scales worse. Matrix factorisation learns a short vector for every user and every item so that their dot product approximates the matrix. TruncatedSVD in scikit-learn gives a quick version on a sparse matrix; dedicated libraries implement alternating least squares for implicit data. Factor models generalise better on sparse data but are harder to explain. Whichever you use, remove items the user already has before taking the top k.",
        visual: {
          type: "compare",
          title: "Three collaborative filtering styles",
          columns: [
            { title: "Item-item", points: ["Cosine similarity between item columns", "Easy to explain", "Stable over time", "Popular default"] },
            { title: "User-user", points: ["Similarity between user rows", "Many users makes it slow", "Tastes drift quickly", "Rarely used alone"] },
            { title: "Matrix factorisation", points: ["Short vectors per user and item", "Handles sparsity well", "Harder to explain", "TruncatedSVD or ALS"] },
          ],
        },
      },
      {
        heading: "Content-based similarity and cold start",
        body: "Content-based methods describe each item with features: title and description text turned into TF-IDF vectors with TfidfVectorizer, tags as one-hot columns, or embeddings from a text model. A user profile is the average vector of items they liked, and recommendations are the items closest to that profile by cosine similarity. A new item can be recommended the moment its description exists.\n\nCold start needs a plan for each case. New items: use content similarity, or reserve a few slots for fresh items so they can collect interactions. New users: show popular items, perhaps within a region or category, ask two or three onboarding questions, or use context such as the page they arrived on. A hybrid blends scores, for example 0.7 x collaborative + 0.3 x content, shifting weight towards collaborative as history grows.",
        bullets: ["New item: content features or fresh-item slots", "New user: popularity, onboarding, context", "Hybrid: blend scores by amount of history"],
      },
      {
        heading: "Measuring with recall@k and NDCG",
        body: "Split by time: for each user, hold out their most recent interactions as the test set and train on everything earlier. Random splits leak future behaviour. For each test user, rank all items they have not yet interacted with in training, take the top k, and compare with the held-out items.\n\nRecall@k is hits in the top k divided by the number of held-out items (some definitions divide by the smaller of k and that number). NDCG@k discounts each hit by its position: DCG adds relevance / log2(rank + 1), and dividing by the best possible DCG gives a value between 0 and 1. A hit at rank 1 counts fully; a hit at rank 3 counts half. scikit-learn's ndcg_score takes 2D arrays of true relevance and scores and has a k argument. Average per user, report the popularity baseline beside every model, and remember offline gains are a guide; an A/B test decides.",
        visual: {
          type: "flow",
          title: "Computing NDCG@3 for one user",
          steps: [
            { label: "Ranked list", detail: "Items A, B, C; only B is relevant" },
            { label: "DCG", detail: "1 / log2(2 + 1) = 0.63" },
            { label: "Ideal DCG", detail: "B at rank 1: 1 / log2(2) = 1.0" },
            { label: "NDCG", detail: "0.63 / 1.0 = 0.63" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Serving a recommendation request",
        actors: ["App", "Recommender API", "Feature store", "Model"],
        messages: [
          { from: 0, to: 1, label: "Get top 10 for user 42" },
          { from: 1, to: 2, label: "Fetch user history" },
          { from: 2, to: 1, label: "Return 3 past purchases" },
          { from: 1, to: 3, label: "Score candidate items" },
          { from: 3, to: 1, label: "Return scores" },
          { from: 1, to: 0, label: "Top 10, owned items removed" },
        ],
      },
    ],
    examples: [
      {
        title: "Item-item recommender against a popularity baseline",
        explanation: "Use a synthetic log of 2,000 users and 300 items. Step 1: hold out each user's last purchase. Step 2: build a sparse user-item matrix from the remaining rows. Step 3: compute item-item cosine similarity and score each user's unseen items. Step 4: build the popularity baseline by ranking items by total purchases. Step 5: compute recall@10 for both. With real taste structure in the data, item-item should beat popularity; if it does not, check the split and the removal of owned items before tuning anything.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom scipy.sparse import csr_matrix\nfrom sklearn.metrics.pairwise import cosine_similarity\n\n# train: DataFrame of (user, item) ints; test_item: last item per user\nR = csr_matrix((np.ones(len(train)), (train.user, train.item)))\nsim = cosine_similarity(R.T, dense_output=False)\nsim.setdiag(0)\nscores = (R @ sim).toarray()\nscores[R.toarray() > 0] = -np.inf\ntop10 = np.argsort(-scores, axis=1)[:, :10]\nrecall = np.mean([test_item[u] in top10[u] for u in test_item.index])\nprint(\"item-item recall@10:\", round(recall, 3))",
        },
      },
      {
        title: "Recall@k and NDCG@k by hand and with scikit-learn",
        explanation: "One user has held-out items B and E. The model ranks A, B, C, D, E. Step 1: recall@3 is 1 / 2 = 0.5, because only B is in the top 3. Step 2: DCG@5 is 1 / log2(3) + 1 / log2(6) = 0.631 + 0.387 = 1.018. Step 3: the ideal list puts both relevant items first: 1 + 1 / log2(3) = 1.631. Step 4: NDCG@5 = 1.018 / 1.631 = 0.62. Step 5: confirm with ndcg_score, which expects 2D arrays: one row per user.",
        code: {
          lang: "python",
          code: "import numpy as np\nfrom sklearn.metrics import ndcg_score\n\n# items A..E; true relevance and model scores for one user\ny_true = np.array([[0, 1, 0, 0, 1]])\ny_score = np.array([[0.9, 0.8, 0.7, 0.6, 0.5]])\nprint(round(ndcg_score(y_true, y_score, k=5), 3))   # about 0.624\n\ntop3 = np.argsort(-y_score[0])[:3]\nrecall_at_3 = y_true[0, top3].sum() / y_true[0].sum()\nprint(recall_at_3)  # 0.5",
        },
      },
    ],
    cheatSheet: [
      "Store interactions as scipy.sparse.csr_matrix, built from training rows only",
      "Item-item CF: cosine_similarity(R.T), score = R @ sim, then drop owned items",
      "Split by time: hold out each user's latest interactions",
      "recall@k = relevant items in top k / relevant held-out items",
      "NDCG discount: 1 / log2(rank + 1); rank 1 counts 1, rank 3 counts 0.5",
      "sklearn ndcg_score(y_true, y_score, k=10) expects 2D arrays",
      "Cold start: content features for new items, popularity or onboarding for new users",
      "Always report a popularity baseline next to every model",
    ],
    quiz: [
      {
        q: "In implicit feedback data, what does an empty cell in the user-item matrix mean?",
        options: ["The user disliked the item", "The item is out of stock", "The rating is zero stars", "We do not know; the user has not interacted with it"],
        answer: 3,
        why: "Implicit data only records actions, so missing is unknown rather than negative.",
      },
      {
        q: "Which approach can recommend a product added to the catalogue five minutes ago?",
        options: ["Content-based similarity on its description", "Item-item collaborative filtering", "User-user collaborative filtering", "Matrix factorisation trained yesterday"],
        answer: 0,
        why: "Content methods need only item features, not interaction history.",
      },
      {
        q: "A user has 5 held-out items and 3 appear in the top 10. What is recall@10?",
        options: ["0.3", "0.5", "0.6", "3.0"],
        answer: 2,
        why: "3 hits divided by 5 relevant items equals 0.6.",
      },
      {
        q: "Why should you split recommender data by time rather than randomly?",
        options: ["Random splits are slower", "Random splits let the model learn from interactions after the ones it is tested on", "Time splits increase recall", "scikit-learn requires it"],
        answer: 1,
        why: "Using later behaviour to predict earlier behaviour leaks the future and inflates scores.",
      },
      {
        q: "Lists X and Y have the same recall@10, but X puts its hits at ranks 1 and 2 while Y puts them at 9 and 10. Which metric separates them?",
        options: ["NDCG@10", "Recall@10", "Catalogue size", "Number of users"],
        answer: 0,
        why: "NDCG discounts hits by position, so X scores higher.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For a user whose relevant items are {3, 7} and whose ranked list is [7, 1, 4, 3, 9], compute recall@3 and recall@5 by hand and in Python.",
        hint: "Count how many relevant items appear in the first k positions, then divide by 2.",
        solution: "ranked = [7, 1, 4, 3, 9]; relevant = {3, 7}\nfor k in (3, 5):\n    hits = len(set(ranked[:k]) & relevant)\n    print(k, hits / len(relevant))\n# recall@3 = 0.5 (only 7), recall@5 = 1.0 (7 and 3)",
      },
      {
        level: "medium",
        task: "Build a content-based recommender for six short item descriptions using TfidfVectorizer and cosine similarity, and print the two most similar items to item 0.",
        hint: "Vectorise the texts, compute cosine_similarity on the matrix, and ignore the item itself.",
        solution: "from sklearn.feature_extraction.text import TfidfVectorizer\nfrom sklearn.metrics.pairwise import cosine_similarity\nimport numpy as np\ndocs = [\"waterproof hiking tent\", \"lightweight camping tent\", \"down sleeping bag\",\n        \"trail running shoes\", \"hiking boots waterproof\", \"camping stove gas\"]\nV = TfidfVectorizer().fit_transform(docs)\nsim = cosine_similarity(V[0], V).ravel(); sim[0] = -1\nprint([docs[i] for i in np.argsort(-sim)[:2]])\n# Expect the other tent and the waterproof hiking boots.",
      },
      {
        level: "hard",
        task: "Design an evaluation for a shop with 50,000 users where 30 percent of test users are new. Compare item-item CF, popularity and a hybrid, and explain how you report results.",
        hint: "Report new and returning users separately and use a fallback for users with no history.",
        solution: "Split: hold out each user's last 7 days of purchases; train on earlier data.\nSegments: returning users (have training history) and new users (none).\nModels: popularity; item-item CF (falls back to popularity for new users);\n  hybrid = 0.7 x CF + 0.3 x content score of items they viewed this session.\nMetrics: recall@10 and NDCG@10 averaged per user, per segment, plus overall.\nAlso report catalogue coverage: share of items that appear in any top 10.\nShip the winner to an A/B test; offline results only shortlist candidates.",
      },
    ],
    faq: [
      { q: "Why not just predict star ratings and sort by them?", a: "Rating error measures the wrong thing for a ranked list, and most real data is implicit, with no ratings at all. Ranking metrics such as recall@k and NDCG match what users see." },
      { q: "Is popularity really a fair baseline?", a: "Yes, and it is often strong because popular items are popular for a reason. A personalised model that cannot beat it offline is not worth its extra complexity." },
      { q: "Do I need deep learning for recommendations?", a: "Not to start. Item-item similarity, matrix factorisation and good cold-start rules cover many real systems; deep models help mainly at very large scale or with rich content and context." },
      { q: "How do I avoid recommending the same few items to everyone?", a: "Measure catalogue coverage and diversity alongside accuracy, and add rules such as limiting items per category or reserving slots for less popular or new items." },
    ],
  },
};

export default extra;
