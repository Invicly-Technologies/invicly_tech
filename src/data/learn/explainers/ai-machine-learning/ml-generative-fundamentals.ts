import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ml-generative-fundamentals/ml-generation-mechanics": {
    summary:
      "A language model writes text one token at a time: it scores every possible next token, a decoding rule picks one, and the choice is appended and fed back in. Settings such as temperature, top-k and top-p change how that pick is made, trading predictability for variety. Because the model only predicts likely text, it can produce fluent claims that nothing supports.",
    analogy: "It is like a very well-read friend finishing your sentence: usually sensible, sometimes confidently wrong, and with no notes to check against.",
    visuals: [
      {
        type: "cycle",
        title: "Autoregressive generation",
        steps: [
          { label: "Context", detail: "Prompt plus tokens generated so far" },
          { label: "Forward pass", detail: "Model outputs a score (logit) per vocabulary token" },
          { label: "Shape the distribution", detail: "Apply temperature, then top-k or top-p filtering" },
          { label: "Pick a token", detail: "Greedy takes the best; sampling draws at random" },
          { label: "Append", detail: "Stop at an end token or max_new_tokens" },
        ],
      },
      {
        type: "compare",
        title: "Decoding strategies",
        columns: [
          { title: "Greedy", points: ["Always the most likely token", "Same output every time", "Can loop or repeat itself"] },
          { title: "Top-k sampling", points: ["Sample from the k best tokens", "Fixed shortlist size", "k=1 equals greedy"] },
          { title: "Top-p (nucleus)", points: ["Smallest set whose probability sums to p", "Shortlist size adapts", "p around 0.9 is common"] },
        ],
      },
    ],
    keyPoints: [
      "The model outputs a probability for every token; decoding decides which one to use.",
      "Temperature divides the logits: below 1 sharpens choices, above 1 flattens them.",
      "The context window caps prompt plus output tokens; anything beyond it is invisible to the model.",
      "Fluent output is not evidence: models predict plausible text, not checked facts.",
      "Ground answers in supplied sources and evaluate them when accuracy matters.",
    ],
    terms: [
      { term: "Autoregressive", meaning: "Each new output depends on the outputs generated before it." },
      { term: "Temperature", meaning: "A divisor applied to logits that controls how random sampling is." },
      { term: "Top-k", meaning: "Keep only the k most likely tokens before sampling." },
      { term: "Top-p", meaning: "Keep the smallest group of tokens whose probabilities add up to at least p." },
      { term: "Context window", meaning: "The maximum number of tokens a model can attend to at once." },
      { term: "Unsupported claim", meaning: "Confident output that no source or training fact backs up, often called a hallucination." },
    ],
    example: {
      lang: "python",
      code: "import torch\n\nlogits = torch.tensor([2.0, 1.0, 0.5, -1.0])\nfor t in [0.5, 1.0, 2.0]:\n    probs = torch.softmax(logits / t, dim=-1)\n    print(t, probs.round(decimals=2).tolist())",
      caption: "Lower temperature piles probability on the top token; higher temperature spreads it out.",
    },
    pitfalls: [
      "Using high temperature for tasks with one right answer, such as extraction or classification.",
      "Expecting temperature 0 or greedy decoding to make answers correct; it only makes them repeatable.",
      "Pasting long documents past the context window and assuming the model saw all of them.",
    ],
    check: [
      { q: "What happens to sampling as temperature approaches 0?", a: "It approaches greedy decoding, always picking the most likely token." },
      { q: "Why can a model state a false fact confidently?", a: "It is trained to produce likely text, and likely-sounding text can be wrong; nothing in decoding checks facts." },
    ],
  },

  "ml-generative-fundamentals/ml-adaptation-decisions": {
    summary:
      "There are four main ways to make a foundation model fit your task: better prompting, retrieval of your own documents, full fine-tuning, and parameter-efficient fine-tuning such as LoRA. They differ in cost, in the data you need and are allowed to use, and in how you prove they work. Start with the cheapest option, write the evaluation first, and move up only when the numbers say so.",
    visuals: [
      {
        type: "flow",
        title: "A sensible order to try adaptation methods",
        steps: [
          { label: "Write the evaluation", detail: "Test cases, metric and pass bar" },
          { label: "Prompt", detail: "Instructions and a few examples" },
          { label: "Add retrieval", detail: "When answers depend on your own or changing facts" },
          { label: "LoRA fine-tune", detail: "When format, style or a narrow skill still fails" },
          { label: "Full fine-tune", detail: "Rarely; needs lots of data and compute" },
        ],
      },
      {
        type: "compare",
        title: "Prompting, retrieval and fine-tuning compared",
        columns: [
          { title: "Prompting", points: ["No training", "Fast to change", "Limited by context window", "Cost per request grows with prompt length"] },
          { title: "Retrieval (RAG)", points: ["Adds fresh or private facts", "Answers can cite sources", "Needs an index and search quality checks"] },
          { title: "Fine-tuning (full or LoRA)", points: ["Changes behaviour and style", "Needs labelled examples and rights to use them", "Facts go stale; retraining needed to update"] },
        ],
      },
    ],
    keyPoints: [
      "Retrieval is for knowledge; fine-tuning is mostly for behaviour, format and narrow skills.",
      "LoRA trains small low-rank matrices beside frozen weights, often well under 1 percent of parameters.",
      "Check the licence of the base model and your right to use every training example.",
      "Decide the evaluation set and pass bar before you pick a method.",
      "A small local LoRA demo on a model like GPT-2 runs on a CPU in minutes.",
    ],
    terms: [
      { term: "Foundation model", meaning: "A large model pretrained on broad data and adapted to many tasks." },
      { term: "Few-shot prompting", meaning: "Putting a handful of worked examples in the prompt." },
      { term: "Retrieval-augmented generation", meaning: "Searching your documents and adding the relevant passages to the prompt." },
      { term: "Full fine-tuning", meaning: "Updating every weight of the model on your data." },
      { term: "LoRA", meaning: "Low-rank adaptation: training two small matrices per chosen layer while the base stays frozen." },
      { term: "Adapter", meaning: "The small set of trained weights that LoRA saves and loads on top of the base model." },
    ],
    example: {
      lang: "python",
      code: "from transformers import AutoModelForCausalLM\nfrom peft import LoraConfig, get_peft_model\n\nbase = AutoModelForCausalLM.from_pretrained(\"gpt2\")\nconfig = LoraConfig(r=8, lora_alpha=16, lora_dropout=0.05,\n                    target_modules=[\"c_attn\"], task_type=\"CAUSAL_LM\")\nmodel = get_peft_model(base, config)\nmodel.print_trainable_parameters()  # well under 1% trainable",
      caption: "c_attn is GPT-2's combined query, key and value projection; other models name their layers differently.",
    },
    pitfalls: [
      "Fine-tuning to teach facts that change, instead of retrieving them at question time.",
      "Training on customer data or scraped text without checking consent, contracts and licences.",
      "Comparing methods on a handful of hand-picked examples instead of a fixed evaluation set.",
    ],
    check: [
      { q: "Product prices change weekly and answers must cite them. Retrieval or fine-tuning?", a: "Retrieval: it reads current data at question time and can show the source." },
      { q: "Why does LoRA need far less memory to train than full fine-tuning?", a: "Only the small adapter matrices need gradients and optimiser state; the base weights stay frozen." },
    ],
  },

  "ml-generative-fundamentals/ml-ai-responsibility": {
    summary:
      "A model that scores well can still leak personal data, treat groups of people unequally, fail silently on unusual inputs or break a licence. Responsible machine learning means checking those risks on purpose, writing them down in a model card, and designing human review and safe fallbacks for when the model is wrong. It is part of the engineering work, not an afterthought.",
    visuals: [
      {
        type: "tree",
        title: "Risk areas to review before release",
        root: "Model release review",
        children: [
          { label: "Privacy", children: ["Personal data minimised", "Lawful basis and retention", "No secrets in logs or outputs"] },
          { label: "Fairness", children: ["Metrics per group", "Gaps against a set threshold"] },
          { label: "Reliability", children: ["Slices and edge cases", "Calibration and abstention"] },
          { label: "Licensing", children: ["Dataset terms", "Base model licence", "Attribution duties"] },
          { label: "Oversight", children: ["Human review path", "Fallback and rollback"] },
        ],
      },
    ],
    keyPoints: [
      "Collect and keep only the personal data the model truly needs.",
      "Measure metrics per group with a tool such as Fairlearn's MetricFrame and set an acceptable gap.",
      "Open data and open weights still come with licence terms; read them.",
      "A model card states intended use, data, metrics by slice, limitations and contacts.",
      "Route low-confidence or high-impact cases to a person and keep a non-ML fallback.",
    ],
    terms: [
      { term: "Personal data", meaning: "Any information that relates to an identifiable person." },
      { term: "Sensitive feature", meaning: "An attribute such as age group or sex used to check fairness, not necessarily as a model input." },
      { term: "Demographic parity", meaning: "Groups receive positive predictions at similar rates." },
      { term: "Equalised odds", meaning: "Groups have similar true positive and false positive rates." },
      { term: "Model card", meaning: "A short document describing a model's purpose, data, performance and limits." },
      { term: "Human in the loop", meaning: "A person reviews or approves some model outputs before they take effect." },
    ],
    example: {
      lang: "python",
      code: "from fairlearn.metrics import MetricFrame\nfrom sklearn.metrics import recall_score, precision_score\n\nmf = MetricFrame(\n    metrics={\"recall\": recall_score, \"precision\": precision_score},\n    y_true=y_test, y_pred=y_pred,\n    sensitive_features=test_df[\"age_band\"],\n)\nprint(mf.by_group)\nprint(mf.difference())  # largest gap between groups per metric",
      caption: "Use synthetic or properly governed data; the age band is used for measurement, not as a model input.",
    },
    pitfalls: [
      "Dropping a sensitive column and assuming the model is now fair; other features can act as proxies.",
      "Writing the model card after launch, so limitations never shape the design.",
      "Having no plan for what happens when the model is unavailable or unsure.",
    ],
    check: [
      { q: "Why might removing the gender column not remove gender bias?", a: "Other features, such as job title or shopping history, can correlate with it and act as proxies." },
      { q: "Name three sections every model card should have.", a: "Intended use and out-of-scope use, training and evaluation data, and performance by slice with known limitations." },
      { q: "What is a safe fallback?", a: "A defined behaviour when the model fails or is unsure, such as a simple rule, a default answer or a human queue." },
    ],
  },
};

export default explainers;
