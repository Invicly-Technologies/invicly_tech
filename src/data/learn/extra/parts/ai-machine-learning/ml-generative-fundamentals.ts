import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ml-generative-fundamentals/ml-generation-mechanics": {
    plain: [
      "A language model does one thing over and over: it looks at the text so far and guesses the next token. A token is a word or a piece of a word. After picking a token, it adds it to the text and guesses again, until it reaches a stop signal or a length limit.",
      "For each guess the model gives every token in its vocabulary a score. Those scores become probabilities. The rule that turns probabilities into an actual choice is called decoding, and it has a big effect on how the text reads.",
      "Temperature is the best-known setting. Low temperature makes the model stick to its safest choices, which suits factual or structured tasks. Higher temperature lets less likely tokens through, which gives more variety for brainstorming but also more mistakes.",
      "The model has no built-in fact checker. It learned patterns of language, not a database of truths, so it can write a confident sentence about a book that does not exist. Knowing why this happens helps you design around it.",
    ],
    deepDive: [
      {
        heading: "From logits to a chosen token",
        body: "At each step the model outputs a vector of logits, one raw score per vocabulary entry; GPT-2 has 50,257 of them. Softmax turns logits into probabilities that sum to 1. Greedy decoding takes the highest probability. Sampling draws a token at random in proportion to the probabilities, so likely tokens win most of the time but not always.\n\nGreedy decoding is repeatable and good for short, constrained answers, but on longer text it tends to fall into loops such as repeating the same sentence. Beam search keeps several candidate sequences and picks the best overall; it is common for translation and summarisation but less so for open-ended chat. In Hugging Face Transformers, generate() is greedy unless you pass do_sample=True or the model's saved generation config turns sampling on.",
        bullets: ["Greedy: do_sample=False", "Sampling: do_sample=True with temperature, top_k, top_p", "Beam search: num_beams greater than 1", "Always set max_new_tokens to cap output length"],
      },
      {
        heading: "Temperature, top-k and top-p together",
        body: "Temperature divides every logit before softmax. With temperature 0.5 the gaps between scores double, so the top token dominates. With 1.0 nothing changes. With 1.5 the distribution flattens and unlikely tokens get a real chance.\n\nTop-k keeps only the k highest tokens and renormalises; in Transformers the default top_k is 50 when sampling. Top-p, or nucleus sampling, sorts tokens by probability and keeps the smallest set whose total reaches p, such as 0.9. When the model is confident that set may be two tokens; when it is unsure it may be hundreds. These filters cut off the long tail of odd tokens that cause nonsense. Common starting points are temperature 0.7 with top_p 0.9 for creative text, and greedy or a low temperature for extraction and classification.",
        visual: {
          type: "flow",
          title: "Order of operations when sampling",
          steps: [
            { label: "Logits", detail: "One score per vocabulary token" },
            { label: "Temperature", detail: "Divide every logit by T" },
            { label: "Top-k and top-p", detail: "Drop tokens outside the shortlist" },
            { label: "Softmax", detail: "Renormalise what is left" },
            { label: "Draw", detail: "Random pick weighted by probability" },
          ],
        },
      },
      {
        heading: "Working within the context window",
        body: "The context window is the maximum number of tokens the model can attend to, counting both the prompt and the generated output. GPT-2 has 1,024; current hosted models range from tens of thousands to around a million or more. Text beyond the window is simply not seen. Libraries may truncate silently or raise an error.\n\nEven within the window, longer prompts cost more time and money, and models can make less use of details buried in the middle of very long inputs. Practical habits: measure prompts with the model's own tokeniser, reserve room for the answer, put the instruction and the most important material where it is easy to find, and retrieve only the relevant passages instead of pasting whole documents.",
      },
      {
        heading: "Why models produce unsupported claims",
        body: "A language model is trained to continue text in a way that looks like its training data. It stores patterns, not a list of checked facts with sources. When a question touches something rare, recent, private or ambiguous, the most fluent continuation may simply be invented, such as a plausible but fake citation, product number or quote.\n\nSeveral things make it worse: questions about events after the training data was collected, prompts that assume a false premise, high temperature, and asking for precise details such as numbers and names. Defences live outside the model. Supply the source text and ask the model to answer only from it, let it say I do not know, ask for quotes you can check, and test with questions whose answers you already have.",
        bullets: ["Ground answers in supplied documents", "Allow and reward abstaining", "Lower temperature for factual tasks", "Verify names, numbers and citations automatically or by hand"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Choosing decoding settings by task",
        root: "What is the output for?",
        children: [
          { label: "Extraction or classification", children: ["Greedy or temperature near 0", "Short max_new_tokens", "Validate against a schema"] },
          { label: "Factual question answering", children: ["Low temperature", "Supply sources in the prompt", "Allow I do not know"] },
          { label: "Creative writing or ideas", children: ["Temperature 0.7 to 1.0", "top_p around 0.9", "Generate several options"] },
          { label: "Code", children: ["Low temperature", "Run tests on the output"] },
        ],
      },
    ],
    examples: [
      {
        title: "Comparing decoding settings with GPT-2 on a CPU",
        explanation: "Prerequisites: pip install torch transformers. GPT-2 small has about 124 million parameters, a download of roughly 500 MB, and runs on a laptop CPU. Step 1: load the model and tokeniser. Step 2: generate 30 new tokens greedily, then with sampling at temperatures 0.7 and 1.5. Step 3: run the sampling lines twice. Expected evidence: greedy output is identical every run and may repeat itself; temperature 0.7 varies but stays on topic; 1.5 drifts into odd words. Cleanup: remove the model from the Hugging Face cache folder if you need the disk space.",
        code: {
          lang: "python",
          code: "from transformers import AutoTokenizer, AutoModelForCausalLM, set_seed\n\ntok = AutoTokenizer.from_pretrained(\"gpt2\")\nmodel = AutoModelForCausalLM.from_pretrained(\"gpt2\")\ninputs = tok(\"The best way to learn statistics is\", return_tensors=\"pt\")\nset_seed(0)\nfor kw in [dict(do_sample=False), dict(do_sample=True, temperature=0.7, top_p=0.9),\n           dict(do_sample=True, temperature=1.5)]:\n    out = model.generate(**inputs, max_new_tokens=30, pad_token_id=tok.eos_token_id, **kw)\n    print(kw, tok.decode(out[0], skip_special_tokens=True), sep=\"\\n\")",
        },
      },
      {
        title: "Catching an invented citation",
        explanation: "A support assistant was asked for the regulation that requires a 14-day refund window and answered with a confident but non-existent clause number. Step 1: the team collected 40 questions with known answers, including 10 where the honest answer is that no such rule exists. Step 2: they added the policy text to the prompt with an instruction to answer only from it and to reply not covered when it was silent. Step 3: they lowered temperature to 0.2. Step 4: an automatic check compared any quoted text with the policy. Invented references disappeared on the test set, and the remaining errors were logged for review.",
      },
    ],
    cheatSheet: [
      "Generation loop: score all tokens, shape the distribution, pick one, append, repeat",
      "Temperature below 1 sharpens, above 1 flattens; near 0 behaves like greedy",
      "top_k keeps k tokens; top_p keeps the smallest set reaching probability p",
      "Greedy is repeatable, not more truthful",
      "Context window = prompt tokens + output tokens",
      "Always set max_new_tokens; GPT-2 can see at most 1,024 tokens",
      "Reduce unsupported claims with sources, abstention and checks, not with settings alone",
    ],
    quiz: [
      {
        q: "Logits are [3.0, 1.0]. What happens to the top token's probability if temperature goes from 1.0 to 0.5?",
        options: ["It goes down", "It goes up", "It stays the same", "It becomes exactly 0.5"],
        answer: 1,
        why: "Dividing by 0.5 doubles the gap between logits, so softmax gives the top token more weight.",
      },
      {
        q: "With top_p=0.9, how many tokens are kept?",
        options: ["Always 90 percent of the vocabulary", "Always 9 tokens", "The 90 least likely tokens", "The smallest set whose probabilities add up to at least 0.9"],
        answer: 3,
        why: "Nucleus sampling adapts the shortlist size to how confident the model is.",
      },
      {
        q: "A prompt of 900 tokens is sent to GPT-2 with max_new_tokens=300. What is the problem?",
        options: ["Prompt plus output exceeds the 1,024-token context window", "GPT-2 cannot sample", "max_new_tokens must be below 100", "Nothing; the window only counts the prompt"],
        answer: 0,
        why: "The window covers both prompt and generated tokens, and 1,200 is more than 1,024.",
      },
      {
        q: "Which change most directly reduces invented facts in answers about your company policy?",
        options: ["Raising temperature", "Using beam search", "Supplying the policy text and allowing the model to say it is not covered", "Generating longer answers"],
        answer: 2,
        why: "Grounding in a source and permitting abstention removes the pressure to invent.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Given logits [2.0, 1.0, 0.1], print the softmax probabilities at temperatures 0.2, 1.0 and 3.0 and describe the trend.",
        hint: "Divide the logits by the temperature before calling softmax.",
        solution: "import torch\nlogits = torch.tensor([2.0, 1.0, 0.1])\nfor t in [0.2, 1.0, 3.0]:\n    print(t, torch.softmax(logits / t, -1).round(decimals=3).tolist())\n# low T: nearly all mass on token 0; high T: close to uniform",
      },
      {
        level: "medium",
        task: "Implement top-p filtering by hand: given a probability vector and p, keep the smallest set of tokens reaching p, renormalise, and sample one token.",
        hint: "Sort probabilities in descending order, take the cumulative sum, and keep tokens up to and including the one that crosses p.",
        solution: "def top_p_sample(probs, p=0.9):\n    sorted_p, idx = probs.sort(descending=True)\n    cum = sorted_p.cumsum(0)\n    keep = cum - sorted_p < p        # include the token that crosses p\n    kept = sorted_p * keep\n    kept = kept / kept.sum()\n    choice = torch.multinomial(kept, 1)\n    return idx[choice].item()\nprint(top_p_sample(torch.tensor([0.5, 0.3, 0.15, 0.05]), 0.75))",
      },
      {
        level: "hard",
        task: "Write a small factuality check: 10 questions with known answers (5 answerable from a short text you supply, 5 not). Run GPT-2 or any local model greedily with and without the text in the prompt and count answers that contain the expected string or the word unknown.",
        hint: "Keep the scoring simple and automatic; the point is the before-and-after comparison, not a perfect metric.",
        solution: "def ask(q, context=\"\"):\n    prompt = f\"{context}\\nQuestion: {q}\\nAnswer:\"\n    ids = tok(prompt, return_tensors=\"pt\")\n    out = model.generate(**ids, max_new_tokens=15, do_sample=False, pad_token_id=tok.eos_token_id)\n    return tok.decode(out[0][ids[\"input_ids\"].shape[1]:], skip_special_tokens=True).lower()\nscore = lambda ctx: sum(exp in ask(q, ctx) for q, exp in cases)\nprint(\"no context\", score(\"\"), \"with context\", score(policy_text))\n# expect small models to score low either way: note what fails",
      },
    ],
    faq: [
      { q: "What temperature should I use?", a: "For extraction, classification and code, use 0 or close to it. For creative writing or brainstorming, 0.7 to 1.0 is a common start. Test on your own examples, because the best value differs between models." },
      { q: "Does temperature 0 make a model accurate?", a: "No. It makes output more repeatable by always picking the most likely token, but the most likely token can still be wrong." },
      { q: "Why do I get different answers to the same prompt?", a: "Sampling draws tokens at random, so each run can differ. Hosted services may also vary slightly even at temperature 0 because of how they batch and compute requests." },
      { q: "Are hallucinations a bug that will be fixed?", a: "They follow from how language models work, so they are reduced rather than eliminated. Better models make fewer, but grounding, abstention and checks remain necessary." },
    ],
  },

  "ml-generative-fundamentals/ml-adaptation-decisions": {
    plain: [
      "A pretrained language model is general. Your task is specific: your product names, your tone, your form layout. Adapting the model means closing that gap. There are four main routes, and they cost very different amounts of money, time and data.",
      "Prompting means writing clearer instructions and adding a few examples. Retrieval means searching your own documents and putting the relevant parts into the prompt. Fine-tuning means training the model further on your own examples, either all of its weights or just a small add-on.",
      "A simple rule helps. If the model lacks knowledge, especially knowledge that changes, use retrieval. If it knows enough but behaves wrongly, such as the wrong format, tone or labels, try better prompts first and fine-tuning after that.",
      "Before choosing, write the test. Collect real examples with correct answers, pick a score and a pass mark, and only then compare methods. Also check that you are allowed to use the model and the data for this purpose.",
    ],
    deepDive: [
      {
        heading: "Prompting and retrieval first",
        body: "Prompting costs nothing to train and changes in minutes. Clear instructions, a stated output format and three to five representative examples solve many tasks. The limits are the context window and cost: every request pays for the whole prompt.\n\nRetrieval-augmented generation (RAG) adds a search step. Your documents are split into chunks, indexed by keywords, embeddings or both, and the best chunks for each question are added to the prompt. This is the right tool for facts that are private, large or change often, and it lets answers cite their source. Its quality depends on search quality, so you evaluate retrieval separately: did the right chunk come back? The companion AI Engineering and RAG paths cover building this in detail.",
      },
      {
        heading: "When fine-tuning pays off",
        body: "Fine-tuning changes the model's weights, so the behaviour is built in rather than requested each time. It pays off when you need a consistent output format or style that prompts cannot hold, a narrow classification or extraction task with hundreds to thousands of labelled examples, shorter prompts for lower cost and latency at high volume, or a smaller model that matches a bigger one on one job.\n\nIt is a poor fit for teaching facts that change, because updating means retraining, and the model may still blend learned facts with invented ones. Full fine-tuning updates every weight and needs a lot of memory, typically GPUs for anything beyond small models. Many hosted providers offer managed fine-tuning as a paid service; check which models allow it and who owns the result.",
        visual: {
          type: "tree",
          title: "Which problem are you solving?",
          root: "The model's answers are not good enough",
          children: [
            { label: "Missing or changing knowledge", children: ["Retrieval over your documents", "Cite sources"] },
            { label: "Wrong format or tone", children: ["Clearer prompt and examples", "Then LoRA if still unreliable"] },
            { label: "Narrow, high-volume task", children: ["LoRA or full fine-tune of a small model", "Compare cost per request"] },
            { label: "Unclear failure", children: ["Build the evaluation set first", "Read 50 failures by hand"] },
          ],
        },
      },
      {
        heading: "Parameter-efficient fine-tuning with LoRA",
        body: "LoRA freezes the original weights and, for chosen layers, adds two small matrices A and B whose product is added to the layer's output. The rank r, often 4 to 16, sets how small they are. For GPT-2 with r=8 on its attention projection, that is under 300,000 trainable parameters against about 124 million in the base, roughly 0.2 percent.\n\nBecause only the adapter needs gradients and optimiser state, training fits in far less memory, and the saved adapter is a few megabytes instead of a full model copy. You can keep several adapters for one base model and swap them. The Hugging Face PEFT library provides LoraConfig and get_peft_model. QLoRA goes further by loading the frozen base in 4-bit precision, which usually needs a GPU.",
        bullets: ["r: rank of the adapter; larger means more capacity", "lora_alpha: scaling factor, often 2 times r", "target_modules: which layers get adapters; names differ per model", "Save with save_pretrained; load the base, then the adapter"],
      },
      {
        heading: "Data rights and licences",
        body: "Two licences matter: the base model's and your data's. Open-weight models come with terms that may restrict commercial use, user numbers or certain uses, and some require attribution or passing the terms on. Read the model card and licence file before you build on one.\n\nTraining data needs the same care. Customer messages may be covered by contracts and privacy law that limit using them for training. Scraped web text and public datasets have their own licences, and some, such as Creative Commons NonCommercial, forbid commercial use. Record where each dataset came from, its licence and who approved its use. Remove personal data you do not need. If you cannot show you are allowed to use the data, use synthetic examples or a properly licensed public set instead.",
      },
      {
        heading: "Plan the evaluation before the method",
        body: "Write down the task, collect a fixed evaluation set of realistic inputs with expected outputs, and choose metrics: exact match or F1 for extraction, accuracy for classification, a rubric scored by people or a carefully checked model grader for open-ended answers. Set a pass bar and a budget for cost per request and latency.\n\nThen run the cheapest method first and record its score. Move to the next method only if the gap justifies the extra cost, and keep the evaluation set strictly separate from any fine-tuning data. Track failure categories, not just a total, so you can see whether a method fixes the problems you actually have. Rerun the same evaluation whenever the base model, prompt or adapter changes.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What LoRA adds to one layer",
        layers: [
          { label: "Layer output", detail: "Frozen result plus scaled adapter result" },
          { label: "Adapter B (r by d_out)", detail: "Trainable, starts at zero" },
          { label: "Adapter A (d_in by r)", detail: "Trainable, small random start" },
          { label: "Frozen pretrained weight W", detail: "Not updated during training" },
          { label: "Layer input x", detail: "Feeds both paths" },
        ],
      },
    ],
    examples: [
      {
        title: "A local LoRA demo on GPT-2",
        explanation: "Goal: teach GPT-2 to answer in a fixed one-line format such as Category: billing. Prerequisites: pip install torch transformers peft, and about 300 synthetic training lines you write yourself, so there are no data rights issues. Step 1: wrap GPT-2 with a LoRA config on c_attn. Step 2: train for a few epochs with a normal PyTorch loop or the Trainer class. Step 3: save the adapter. Expected evidence: print_trainable_parameters reports roughly 0.2 percent trainable, the adapter folder is only a few megabytes, and a held-out set of 50 prompts shows more outputs in the right format than the base model. Rollback: delete the adapter folder; the base model is untouched.",
        code: {
          lang: "python",
          code: "model = get_peft_model(base, LoraConfig(r=8, lora_alpha=16,\n    target_modules=[\"c_attn\"], task_type=\"CAUSAL_LM\"))\nmodel.print_trainable_parameters()\nopt = torch.optim.AdamW(model.parameters(), lr=2e-4)\nfor batch in train_dl:   # tokenised synthetic lines\n    loss = model(**batch, labels=batch[\"input_ids\"]).loss\n    loss.backward(); opt.step(); opt.zero_grad()\nmodel.save_pretrained(\"adapters/format-v1\")",
        },
      },
      {
        title: "Choosing a method for a support desk",
        explanation: "A company wants answers about its own help articles, which change weekly, in a friendly two-paragraph style. Step 1: they built 120 test questions with reference answers and a rubric for accuracy, citation and tone. Step 2: prompting alone scored well on tone but poorly on accuracy, because the model did not know the articles. Step 3: adding retrieval raised accuracy above the pass bar and every answer cited an article. Step 4: tone was already good enough, so they did not fine-tune. Cost stayed low and updating knowledge meant re-indexing, not retraining.",
      },
    ],
    cheatSheet: [
      "Knowledge problem: retrieval. Behaviour problem: prompt first, then fine-tune",
      "Write the evaluation set and pass bar before choosing a method",
      "LoRA: freeze the base, train small rank-r matrices; adapters are megabytes",
      "Typical LoRA start: r=8, lora_alpha=16, lora_dropout=0.05",
      "target_modules names depend on the model architecture",
      "Check base model licence, dataset licence and consent before training",
      "Never let evaluation examples leak into fine-tuning data",
    ],
    quiz: [
      {
        q: "Your assistant must answer from internal documents that change daily. Which method fits best?",
        options: ["Full fine-tuning every night", "Retrieval-augmented generation", "Higher temperature", "LoRA trained once"],
        answer: 1,
        why: "Retrieval reads current documents at question time and can cite them; fine-tuned facts go stale.",
      },
      {
        q: "Why is a LoRA adapter file so small?",
        options: ["It is compressed with zip", "It stores only the tokeniser", "It stores only the small low-rank matrices, not the frozen base weights", "It stores 4-bit weights of the whole model"],
        answer: 2,
        why: "The base model is unchanged, so only the adapter weights need saving.",
      },
      {
        q: "Prompting gets the facts right but the output format is inconsistent across thousands of daily requests. What is a reasonable next step?",
        options: ["Parameter-efficient fine-tuning on format examples", "Add more documents to retrieval", "Remove the examples from the prompt", "Switch to greedy decoding only"],
        answer: 0,
        why: "Format and behaviour problems that prompts cannot hold are what fine-tuning is good at.",
      },
      {
        q: "A dataset is licensed CC BY-NC. What does that mean for training a commercial model?",
        options: ["It is fine with attribution", "It only applies to images", "It requires sharing your model weights", "The non-commercial term rules out commercial use without other permission"],
        answer: 3,
        why: "NC means non-commercial, so commercial use needs separate permission.",
      },
      {
        q: "What should you do before comparing prompting, RAG and LoRA?",
        options: ["Pick the most powerful method", "Build a fixed evaluation set with a pass bar", "Fine-tune on the test set", "Raise the temperature"],
        answer: 1,
        why: "Without a fixed evaluation you cannot tell whether a costlier method actually helps.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "For each case, choose prompting, retrieval or fine-tuning and give one reason: (a) answers about this week's opening hours, (b) always reply in valid JSON with three fields, (c) classify 50,000 tickets a day into 12 labels cheaply.",
        hint: "Ask whether the problem is knowledge, format or volume and cost.",
        solution: "(a) Retrieval: facts change and must be current.\n(b) Prompting with a schema and examples first;\n    fine-tune only if it still breaks.\n(c) Fine-tune (LoRA or a small model): high volume makes\n    short prompts and a small model cheaper per request.",
      },
      {
        level: "medium",
        task: "Wrap GPT-2 with LoRA at r=4 and r=16 on c_attn and print the number of trainable parameters for each. Explain how the count scales with r.",
        hint: "Call get_peft_model on a freshly loaded base each time and use print_trainable_parameters.",
        solution: "for r in (4, 16):\n    base = AutoModelForCausalLM.from_pretrained(\"gpt2\")\n    m = get_peft_model(base, LoraConfig(r=r, lora_alpha=2 * r,\n        target_modules=[\"c_attn\"], task_type=\"CAUSAL_LM\"))\n    m.print_trainable_parameters()\n# trainable count grows linearly with r:\n# per layer r * (768 + 2304), times 12 layers",
      },
      {
        level: "hard",
        task: "Write a one-page adaptation decision record for a task of your choice: task, evaluation set and pass bar, data sources with licences, methods tried in order with scores, cost per 1,000 requests, and the decision with its rollback.",
        hint: "Use illustrative numbers if you have not run the methods, and label them as illustrative.",
        solution: "Task: tag support tickets with 1 of 12 labels\nEval: 400 held-out tickets, macro F1, pass bar 0.80\nData: internal tickets, approved by data owner, PII removed\nPrompting (few-shot): F1 0.71 (illustrative)\nLoRA on small open model: F1 0.84 (illustrative)\nCost: LoRA model about 5x cheaper per 1,000 requests\nDecision: ship LoRA adapter v1 behind a flag\nRollback: switch flag back to the prompting version",
      },
    ],
    faq: [
      { q: "Is RAG better than fine-tuning?", a: "They solve different problems. RAG supplies knowledge at question time; fine-tuning changes behaviour. Many systems use retrieval and, where needed, a lightly fine-tuned model together." },
      { q: "How much data do I need to fine-tune?", a: "For a narrow format or classification task, a few hundred to a few thousand good examples is a common range. Quality and coverage of real cases matter more than raw volume." },
      { q: "Can I fine-tune on a laptop?", a: "Small models such as GPT-2 with LoRA can train on a CPU for a demo. Larger models usually need a GPU, a paid cloud instance, or a provider's managed fine-tuning service." },
    ],
  },

  "ml-generative-fundamentals/ml-ai-responsibility": {
    plain: [
      "A model can be accurate on average and still cause harm. It might expose someone's personal details, work worse for one group of people, break when it sees unusual input, or be built on data you were not allowed to use. Responsible machine learning means looking for these problems on purpose.",
      "Privacy starts with collecting less. If a feature such as a full date of birth is not needed, do not keep it. Personal data has legal rules about why you hold it, how long you keep it and who can see it.",
      "Fairness means checking results for different groups separately. An overall accuracy of 90 percent can hide 95 percent for one group and 75 percent for another. You measure the gap and decide what gap is acceptable before launch.",
      "Finally, you write down what you found in a model card and plan for failure. Who reviews risky cases? What happens if the model is down or unsure? A simple fallback and a human path keep mistakes from turning into harm.",
    ],
    deepDive: [
      {
        heading: "Privacy and personal data",
        body: "Start with an inventory: which columns or text fields contain personal data, where they came from and on what basis you use them. Under laws such as the EU GDPR, principles like purpose limitation and data minimisation mean you use personal data only for stated purposes and only as much as needed. Apply retention limits to raw data, features, logs and training sets.\n\nModels can leak too. Large models can memorise rare strings such as email addresses from training data, and prediction logs often store full inputs. Remove or pseudonymise identifiers before training, keep secrets and personal data out of prompts and logs, restrict access to training sets, and test whether the model reproduces training records. For teaching and demos, use synthetic data or public datasets with clear terms.",
        bullets: ["Inventory personal and sensitive fields", "Minimise, pseudonymise and set retention", "Scrub logs and prompts", "Use synthetic data for demos"],
      },
      {
        heading: "Measuring fairness across groups",
        body: "Choose the groups that matter for the use case, such as age band, region or language, and compute your metrics per group. Fairlearn's MetricFrame takes y_true, y_pred, a dictionary of metrics and sensitive_features, then reports by_group values and the largest difference or ratio. Look at error types, not just accuracy: a loan model with a lower true positive rate for one group wrongly refuses more of its qualified applicants.\n\nFairness definitions can conflict. Demographic parity asks for similar positive rates; equalised odds asks for similar true and false positive rates; you usually cannot satisfy every definition at once when base rates differ. Pick the definition that matches the harm, set a threshold for an acceptable gap, and report uncertainty, because small groups give noisy numbers.",
        visual: {
          type: "compare",
          title: "Two common fairness criteria",
          columns: [
            { title: "Demographic parity", points: ["Similar rate of positive predictions per group", "Ignores true labels", "Fits allocation of opportunities", "Can conflict with accuracy when base rates differ"] },
            { title: "Equalised odds", points: ["Similar true positive and false positive rates", "Uses true labels", "Fits screening and risk tasks", "Needs reliable labels per group"] },
          ],
        },
      },
      {
        heading: "Reliability and licences",
        body: "Reliability means knowing where the model fails. Reuse the slice analysis from the evaluation module: rare categories, new regions, missing values, long or unusual text. Check calibration, so a score of 0.9 really means about 90 percent. Define when the model should abstain, for example when the top probability is below a threshold or the input is out of range.\n\nLicensing covers datasets, pretrained models and code. Record each item's source, licence, version and any restrictions, such as non-commercial or attribution requirements. A pretrained model's licence may apply to anything you build on it. Hugging Face model cards include a license field in their metadata, but read the full terms. If a licence is unclear, treat it as not permitted until someone with authority confirms it.",
      },
      {
        heading: "Writing a model card",
        body: "Model cards were proposed by Mitchell and colleagues in 2019 as short, standard documents that travel with a model. On Hugging Face a model card is the README.md in the model repository, with YAML metadata at the top for fields such as license, language and datasets.\n\nA useful card answers practical questions: what is the model for and what is it not for, what data trained and evaluated it, how well it performs overall and by slice, what its known limitations and risks are, how it should be monitored, and who to contact. Write it during development, not after launch, and update it with every new version. Keep the language plain so non-specialists such as support staff and reviewers can use it.",
        bullets: ["Intended and out-of-scope uses", "Training and evaluation data with licences", "Metrics overall and by slice", "Limitations, risks and mitigations", "Version, owner and contact"],
      },
      {
        heading: "Human review and safe fallbacks",
        body: "Design for the moment the model is wrong. Rank decisions by impact: low-impact suggestions can be automatic, while high-impact decisions about money, health, jobs or access should have a person review them or at least be able to appeal. Route uncertain predictions to a review queue, and give reviewers the input, the prediction and the reason it was flagged.\n\nEvery model also needs a fallback for when it is unavailable, slow or out of range: a simple rule, the previous model, a default safe answer or a human. The NIST AI Risk Management Framework organises this work into four functions, Govern, Map, Measure and Manage, and NIST has published a companion profile for generative AI. Use it as a checklist for who owns which risk.",
        visual: {
          type: "flow",
          title: "Routing a prediction safely",
          steps: [
            { label: "Validate input", detail: "Reject or flag out-of-range data" },
            { label: "Predict", detail: "Model returns a score" },
            { label: "Check confidence and impact", detail: "Compare with agreed thresholds" },
            { label: "Act or route", detail: "Automatic action, human queue or fallback rule" },
            { label: "Log and learn", detail: "Store outcome and reviewer decision" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The NIST AI RMF functions as a loop",
        steps: [
          { label: "Govern", detail: "Roles, policies and accountability" },
          { label: "Map", detail: "Context, users and possible harms" },
          { label: "Measure", detail: "Test risks with metrics and reviews" },
          { label: "Manage", detail: "Prioritise, mitigate and monitor" },
        ],
      },
    ],
    examples: [
      {
        title: "A fairness check on a synthetic loan model",
        explanation: "Prerequisites: pip install fairlearn scikit-learn pandas, and a synthetic dataset with an age_band column used only for measurement. Step 1: train a logistic regression without age_band as a feature. Step 2: compute recall and selection rate per age band with MetricFrame. Step 3: compare the largest gap with the threshold agreed before the check, say 5 percentage points. Expected evidence: a by_group table and difference values. If a gap exceeds the threshold, investigate proxy features, collect better data or adjust thresholds per policy, then rerun and record the result in the model card.",
        code: {
          lang: "python",
          code: "from fairlearn.metrics import MetricFrame, selection_rate\nfrom sklearn.metrics import recall_score\n\nmf = MetricFrame(\n    metrics={\"recall\": recall_score, \"selection_rate\": selection_rate},\n    y_true=y_test, y_pred=model.predict(X_test),\n    sensitive_features=meta_test[\"age_band\"],\n)\nprint(mf.by_group.round(3))\ngaps = mf.difference()\nprint(gaps[gaps > 0.05])  # metrics breaking the agreed threshold",
        },
      },
      {
        title: "Adding a fallback and review queue to a triage model",
        explanation: "A model sorts incoming insurance claims into fast-track and standard review. Step 1: the team agreed that fast-track applies only when the model's probability is above 0.9 and the claim is under a set amount. Step 2: anything else, plus any input with missing key fields, goes to standard human review, which is how claims were handled before the model. Step 3: if the model service fails, every claim goes to standard review automatically. Step 4: reviewers' decisions are logged and compared monthly with the model's. The model card records these rules and the owner.",
      },
    ],
    cheatSheet: [
      "Collect less: minimise personal data, pseudonymise IDs, set retention periods",
      "MetricFrame(metrics, y_true, y_pred, sensitive_features).by_group shows per-group results",
      "Dropping a sensitive column does not remove proxies for it",
      "Record source, licence, version and restrictions for every dataset and model",
      "Model card: intended use, data, metrics by slice, limitations, owner",
      "High-impact or low-confidence cases go to a human; always keep a fallback",
      "NIST AI RMF functions: Govern, Map, Measure, Manage",
    ],
    quiz: [
      {
        q: "Overall recall is 0.88, but 0.93 for one region and 0.71 for another. What should you report?",
        options: ["Only the overall 0.88", "Only the best region", "Per-group recall with the gap and its uncertainty", "Nothing until recall is 1.0"],
        answer: 2,
        why: "Averages hide group gaps; per-group results with uncertainty show where the model fails.",
      },
      {
        q: "Which fairness criterion compares true positive and false positive rates across groups?",
        options: ["Equalised odds", "Demographic parity", "Calibration", "Accuracy parity"],
        answer: 0,
        why: "Equalised odds asks that both error-related rates are similar between groups.",
      },
      {
        q: "Which belongs in a model card?",
        options: ["The full training dataset", "Database passwords", "Marketing claims", "Intended uses, evaluation by slice and known limitations"],
        answer: 3,
        why: "Model cards document purpose, performance and limits so others can use the model safely.",
      },
      {
        q: "The model service times out. What is the safest design?",
        options: ["Return the last prediction for any customer", "Fall back to a defined rule or human queue and log the event", "Retry forever", "Approve the request by default"],
        answer: 1,
        why: "A defined fallback keeps the process safe and visible when the model is unavailable.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the personal data fields in this synthetic customer table and say which you would drop, generalise or keep for a churn model: customer_id, full_name, email, date_of_birth, postcode, plan, monthly_spend, support_tickets.",
        hint: "Ask whether each field adds predictive value that cannot be obtained in a less identifying way.",
        solution: "Drop: full_name, email (no predictive value)\nPseudonymise: customer_id (keep a hashed key for joins)\nGeneralise: date_of_birth -> age band; postcode -> region\nKeep: plan, monthly_spend, support_tickets\nRecord retention period and purpose for each kept field",
      },
      {
        level: "medium",
        task: "Using synthetic data, train any classifier and use Fairlearn's MetricFrame to report accuracy and selection rate by a synthetic group column. Print the largest difference.",
        hint: "Generate the group column with numpy and keep it out of the features you train on.",
        solution: "import numpy as np\nfrom fairlearn.metrics import MetricFrame, selection_rate\nfrom sklearn.metrics import accuracy_score\nrng = np.random.default_rng(0)\ngroup = rng.choice([\"A\", \"B\"], size=len(y_test))\nmf = MetricFrame(metrics={\"acc\": accuracy_score, \"sel\": selection_rate},\n                 y_true=y_test, y_pred=clf.predict(X_test),\n                 sensitive_features=group)\nprint(mf.by_group, mf.difference(), sep=\"\\n\")",
      },
      {
        level: "hard",
        task: "Write a model card for a model you built earlier in this path, with sections for intended use, out-of-scope use, data and licences, metrics overall and by slice, limitations, human review and fallback, monitoring, and owner.",
        hint: "Keep it to one page. Use measured numbers where you have them and label anything else as illustrative.",
        solution: "Model: churn-classifier v1.2, owner: data team\nIntended use: rank accounts for retention outreach\nOut of scope: pricing, credit or employment decisions\nData: synthetic CRM extract, licence internal, 2025-2026\nMetrics: PR-AUC 0.61 overall; by region 0.55 to 0.66\nLimitations: weak on accounts under 3 months old\nReview: scores above 0.8 checked by account manager\nFallback: previous rule (no login for 30 days)\nMonitoring: monthly drift and slice metrics, retrain trigger",
      },
    ],
    faq: [
      { q: "What is a model card?", a: "A short document published with a model that explains what it is for, what data it used, how well it performs, including by group, and what its limitations are." },
      { q: "Can a model be fair if it never sees race or gender?", a: "Not automatically. Other features can act as proxies, so you still need to measure results by group, which may require holding those attributes separately for evaluation under proper governance." },
      { q: "Do I need a human in the loop for every model?", a: "No. Low-impact, easily reversed outputs can be automatic. High-impact decisions, or cases where the model is unsure, should have human review or a clear route to appeal." },
    ],
  },
};

export default extra;
