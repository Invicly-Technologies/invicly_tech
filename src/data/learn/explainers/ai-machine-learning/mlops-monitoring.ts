import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "mlops-monitoring/ml-monitor-impact-and-drift": {
    summary:
      "A model can keep running without errors while its predictions quietly get worse. ML monitoring watches six different things: the quality of incoming data, drift in the inputs, changes in the relationship between inputs and outcomes, accuracy once true labels arrive, service health and cost. Each one fails in a different way and needs its own signal and threshold.",
    analogy: "Monitoring only server uptime is like checking that a weather station has power without checking that its thermometer still reads correctly.",
    visuals: [
      {
        type: "layers",
        title: "Six things to monitor, from fastest to slowest signal",
        layers: [
          { label: "Service health", detail: "Latency, error rate, throughput: seconds" },
          { label: "Cost", detail: "Compute and storage per prediction: hours to days" },
          { label: "Data quality", detail: "Missing values, wrong types, out-of-range: per batch" },
          { label: "Input drift", detail: "Feature distributions move: days" },
          { label: "Concept change", detail: "Same inputs now lead to different outcomes" },
          { label: "Labelled performance", detail: "Accuracy once true outcomes arrive: weeks" },
        ],
      },
    ],
    keyPoints: [
      "Data quality checks catch broken pipelines before they reach the model.",
      "Input drift means the inputs changed; it does not prove the model got worse.",
      "Concept change means the link between inputs and outcomes changed, so the model is out of date.",
      "When labels arrive late, use drift and prediction distributions as early warnings and confirm with labelled metrics later.",
      "Every monitor needs a threshold, an owner and a written action, or it is just a chart.",
    ],
    terms: [
      { term: "Data drift", meaning: "A change in the distribution of input features compared with training data." },
      { term: "Concept drift", meaning: "A change in how inputs relate to the target, so the same input now has a different right answer." },
      { term: "Delayed labels", meaning: "True outcomes that only become known days or months after the prediction." },
      { term: "PSI", meaning: "Population stability index: a single number summarising how much a distribution shifted." },
      { term: "Reference window", meaning: "The data used as the normal baseline, often the training or validation set." },
      { term: "Prediction drift", meaning: "A change in the distribution of the model's own outputs." },
    ],
    example: {
      lang: "python",
      code: "import numpy as np\n\ndef psi(ref, cur, bins=10):\n    edges = np.quantile(ref, np.linspace(0, 1, bins + 1))\n    edges[0], edges[-1] = -np.inf, np.inf\n    r = np.histogram(ref, edges)[0] / len(ref)\n    c = np.histogram(cur, edges)[0] / len(cur)\n    r, c = np.clip(r, 1e-6, None), np.clip(c, 1e-6, None)\n    return float(np.sum((c - r) * np.log(c / r)))\n\n# rule of thumb: under 0.1 stable, 0.1 to 0.25 watch, over 0.25 investigate\nprint(psi(train[\"monthly_spend\"], last_week[\"monthly_spend\"]))",
      caption: "Population stability index for one numeric feature, using quantile bins from the reference data.",
    },
    pitfalls: [
      "Alerting on every drifted feature, so the team learns to ignore alerts.",
      "Assuming no drift means no problem; concept change can happen with identical inputs.",
      "Measuring accuracy on whatever labels arrived first, which are often a biased subset.",
    ],
    check: [
      { q: "Inputs look identical to training data, but accuracy fell. What kind of change is this?", a: "Concept change: the relationship between inputs and the target has shifted." },
      { q: "Labels arrive 60 days late. What can you monitor in the meantime?", a: "Data quality, input drift, prediction distribution drift and service health, as early warnings until labelled performance is available." },
    ],
  },

  "mlops-monitoring/ml-retraining-and-rollback": {
    summary:
      "Models age, so you need clear rules for when to retrain, how to test a new version safely and how to go back if it misbehaves. A model registry stores numbered versions and lets you point a named alias such as champion at the one in use. Promotion then means moving the alias after shadow or canary checks pass, and rollback means moving it back.",
    analogy: "The champion alias is like a signpost: you do not move the buildings, you just turn the sign to point at a different one.",
    visuals: [
      {
        type: "cycle",
        title: "Retrain, check, promote, watch",
        steps: [
          { label: "Trigger", detail: "Schedule, drift or performance drop" },
          { label: "Retrain", detail: "Fresh data, same tracked pipeline" },
          { label: "Offline gate", detail: "Beat champion and baseline on holdout" },
          { label: "Shadow or canary", detail: "Live traffic, guardrails watched" },
          { label: "Promote", detail: "Move the champion alias" },
          { label: "Monitor", detail: "Roll back if guardrails break" },
        ],
      },
    ],
    keyPoints: [
      "Retraining triggers can be time-based, drift-based or performance-based; most teams combine a schedule with alerts.",
      "A new version must beat the current champion on the same recent holdout, not just on its own validation data.",
      "MLflow registry aliases (for example champion and challenger) replace the older, deprecated stages.",
      "Feedback loops happen when the model's own decisions shape its future training labels.",
      "Rollback should be one tested step: point the alias at the previous version.",
    ],
    terms: [
      { term: "Model registry", meaning: "A store of named models with numbered versions, metadata and aliases." },
      { term: "Alias", meaning: "A movable name, such as champion, that points at one model version." },
      { term: "Champion and challenger", meaning: "The version in use and a candidate competing to replace it." },
      { term: "Shadow deployment", meaning: "The new model scores live inputs but its outputs are not used." },
      { term: "Feedback loop", meaning: "When predictions change what happens, and that outcome becomes new training data." },
      { term: "Rollback", meaning: "Returning to the last known good model version." },
    ],
    example: {
      lang: "python",
      code: "from mlflow import MlflowClient\n\nclient = MlflowClient()\nname = \"churn\"\nold = client.get_model_version_by_alias(name, \"champion\").version\n\n# promote version 7 after canary checks pass\nclient.set_registered_model_alias(name, \"previous\", old)\nclient.set_registered_model_alias(name, \"champion\", \"7\")\n\n# rollback: point champion back at the previous version\nclient.set_registered_model_alias(name, \"champion\", old)",
      caption: "Promotion and rollback by moving registry aliases.",
    },
    pitfalls: [
      "Retraining automatically and promoting without a gate, so a bad data week becomes the new production model.",
      "Overwriting the old model file instead of keeping versions, which makes rollback impossible.",
      "Training only on outcomes of cases the model approved, so it never learns from the cases it rejected.",
    ],
    check: [
      { q: "What does promoting a model with aliases actually change?", a: "Only which version the alias points to; code that loads models:/name@champion picks up the new version without changes." },
      { q: "Give an example of a feedback loop.", a: "A fraud model blocks transactions, so blocked cases never get a confirmed outcome, and the next training set lacks them." },
    ],
  },

  "mlops-monitoring/ml-lifecycle-governance": {
    summary:
      "Governance means someone can always answer: who approved this model, on what evidence, what data it uses, how long that data is kept, who owns it today and when it will be retired. It turns the artifacts you already make, such as tracked runs, model cards and monitoring dashboards, into a record that survives staff changes and audits. Frameworks such as the NIST AI Risk Management Framework give a shared structure.",
    analogy: "Governance is the logbook of an aircraft: every inspection, repair and owner is written down until the plane is retired.",
    visuals: [
      {
        type: "flow",
        title: "A model's governed lifecycle",
        steps: [
          { label: "Proposal", detail: "Purpose, owner, risk level" },
          { label: "Development", detail: "Tracked runs, data licences" },
          { label: "Approval", detail: "Evidence pack and sign-off" },
          { label: "Operation", detail: "Monitoring, incidents, reviews" },
          { label: "Retirement", detail: "Switch off, archive, delete data" },
        ],
      },
    ],
    keyPoints: [
      "Approval evidence should include the model card, evaluation by slice, fairness checks, a data licence record and a rollback plan.",
      "Retention rules say how long training data, prediction logs and artifacts are kept, and they must respect privacy law and consent.",
      "An audit trail links each prediction to a model version, and each version to its run, data and approver.",
      "Every production model needs a named business owner and a technical owner, reviewed when people change roles.",
      "Retirement is planned in advance: a replacement or fallback, a date, archived records and deleted data.",
    ],
    terms: [
      { term: "Model card", meaning: "A short document describing a model's purpose, data, performance, limits and owners." },
      { term: "Audit trail", meaning: "A tamper-resistant record of who did what to a model and when." },
      { term: "Retention policy", meaning: "Rules for how long each kind of data is kept and when it is deleted." },
      { term: "Model owner", meaning: "The named person accountable for a model's use and results." },
      { term: "NIST AI RMF", meaning: "A voluntary US framework for managing AI risk, organised as Govern, Map, Measure and Manage." },
    ],
    pitfalls: [
      "Treating approval as a one-time event and never reviewing the model again.",
      "Keeping prediction logs with personal data forever because nobody set a retention period.",
      "Owners listed as a team alias or a person who left, so nobody acts on alerts.",
    ],
    check: [
      { q: "Name four items in an approval evidence pack.", a: "For example: model card, evaluation results by slice, data source and licence record, fairness review and rollback plan." },
      { q: "Why plan retirement before launch?", a: "So there is a fallback, a decision rule for switching off, and a known process to archive records and delete data that is no longer allowed to be kept." },
    ],
  },
};

export default explainers;
