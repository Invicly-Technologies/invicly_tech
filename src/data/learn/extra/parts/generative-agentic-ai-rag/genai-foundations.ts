import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "genai-foundations/genai-process-fit": {
    plain: [
      "A business workflow is a chain of steps. A support request arrives, someone reads it, picks a team, writes a reply and closes the ticket. Before you add AI, write that chain down. For each step note what comes in, what goes out, who uses the result and what goes wrong if the result is wrong.",
      "Some steps follow fixed logic. If the order total is over 500, ask for approval. A rule handles that perfectly, every time, for almost no cost. Other steps choose from a short list, such as which of five teams should handle a ticket. A classifier, a model trained to pick a label, fits there if you have examples.",
      "A generative model earns its place when the step needs to read or write free-form language. Summarising a long, messy email or drafting a polite reply are good examples. Rules cannot do this well, and a classifier cannot write anything new.",
      "Generative models are nondeterministic. The same request can get a slightly different answer each time. That is fine for a draft a person will edit. It is not fine for a refund amount. So for each generated output, decide whether a person checks it, a program validates it, or both, before anything irreversible happens.",
    ],
    deepDive: [
      {
        heading: "Mapping the workflow before choosing a tool",
        body: "Start with a plain table, one row per step. Columns: input, output, owner, volume per day, how often the input is unusual, and the cost of an error. For our fictional internal knowledge assistant at Contoso, the steps might be: receive request, identify topic, find the right policy, draft an answer, send it, log it. Only some of these involve language understanding. Identifying topic is a labelling job. Finding the policy is a search job, which later modules handle with retrieval. Drafting the answer is a generation job. Sending and logging are plain code. Writing the table forces you to see that AI is a small part of the system, and that the boring parts still need to be reliable.",
        bullets: ["One row per step, with input, output and owner", "Note volume and how varied the input is", "Write the cost of a wrong output in plain words", "Mark which steps need language understanding"],
      },
      {
        heading: "Rules, classifiers and generation: the trade-offs",
        body: "Rules are deterministic, cheap and auditable, but brittle when wording changes. A classifier handles varied wording and gives a score you can threshold, but it needs labelled data and can only return labels it was trained on. A generative model handles open-ended input and output with a few examples in the prompt, but it costs more per call, is slower, and can produce plausible but wrong text. A useful habit is to try the simplest option first and only move up when you can show it fails on real examples. Mixed designs are common: rules catch the obvious cases, a model handles the rest, and a validator checks the model's output against the allowed values.",
        visual: {
          type: "layers",
          title: "A mixed design for ticket routing",
          layers: [
            { label: "Rules", detail: "Exact matches such as 'invoice number' go straight to billing" },
            { label: "Generative model", detail: "Reads the rest and proposes a category" },
            { label: "Validator", detail: "Rejects categories outside the allowed list" },
            { label: "Human review", detail: "Handles rejected or low-confidence results" },
          ],
        },
      },
      {
        heading: "Where variation is harmful",
        body: "Variation is harmless when a person will read and edit the output, such as a draft reply or a meeting summary. It is harmful when the output feeds another system directly: a category that triggers an automatic refund, a field written into a customer record, or a decision about account access. It is also harmful when consistency matters for fairness, such as two customers with the same problem getting different answers. For harmful cases, constrain the output to a fixed set of values, validate it in code, keep the decision itself in deterministic logic, and log every generated value so you can audit it later.",
        bullets: ["Harmless: drafts, brainstorms, summaries a person reads", "Harmful: money, access, records, legal wording", "Constrain output to allowed values", "Keep the final decision in code you can test"],
      },
      {
        heading: "Placing human review points",
        body: "Review is expensive, so place it where it matters. Good review points sit just before an action that is costly or hard to undo, such as sending an external email or changing a record. A second good place is wherever validation fails: unknown category, missing field, or the model refused. Avoid reviewing everything; reviewers who approve hundreds of correct items a day stop reading carefully. Track how often reviewers change the model's output. If they almost never change it for a step, you may be able to sample instead of reviewing every item. If they change it often, the step is not ready for automation.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Steps in a support workflow and their best method",
        root: "Support request workflow",
        children: [
          { label: "Receive and log", children: ["Plain code"] },
          { label: "Detect language", children: ["Library or classifier"] },
          { label: "Route to a team", children: ["Rules first", "Model for the rest"] },
          { label: "Draft a reply", children: ["Generative model", "Person reviews before sending"] },
          { label: "Issue a refund", children: ["Deterministic rules", "Human approval over a limit"] },
        ],
      },
    ],
    examples: [
      {
        title: "Deciding on password reset requests",
        explanation: "Contoso's help desk gets 300 password reset requests a day. Step 1: map the step. Input is an email; output is a reset link or a reply. Step 2: check for fixed logic. Most requests contain phrases like 'reset my password', so a keyword rule catches about 80 percent. Step 3: the remaining 20 percent are vague, such as 'cannot get in since Monday'. A generative model can read these and suggest 'password reset' or 'other'. Step 4: the reset itself changes account access, so it stays in code that checks the user's identity. The model never sends the link; it only proposes a category.",
      },
      {
        title: "A routing rule with a model fallback",
        explanation: "This sketch shows the mixed design. A rule handles obvious cases for free. Only unmatched text goes to the model, and its answer must be one of the allowed teams or the request goes to a person.",
        code: {
          lang: "python",
          code: "TEAMS = {\"billing\", \"access\", \"hardware\"}\n\ndef route(text: str, model) -> str:\n    lowered = text.lower()\n    if \"invoice\" in lowered or \"refund\" in lowered:\n        return \"billing\"\n    if \"password\" in lowered:\n        return \"access\"\n    guess = model.generate(f\"Pick one of {sorted(TEAMS)}: {text}\").text.strip()\n    return guess if guess in TEAMS else \"human_review\"",
        },
      },
    ],
    cheatSheet: [
      "Map each step: input, output, owner, volume, cost of an error",
      "Fixed logic: rules. Known labels with data: classifier. Free text: generative model",
      "Try the simplest method first and move up only when it fails on real examples",
      "Never let generated text change money, access or records without validation",
      "Put human review before costly, hard-to-undo actions and on validation failures",
      "Track how often reviewers change model output to judge if a step is ready",
    ],
    quiz: [
      {
        q: "Which step is the best fit for a generative model?",
        options: ["Checking whether a date is in the past", "Summarising a long customer email in two sentences", "Adding tax to an order total", "Sorting tickets by creation time"],
        answer: 1,
        why: "Summarising free-form text needs language understanding and new output, which rules cannot provide.",
      },
      {
        q: "What does nondeterministic output mean?",
        options: ["The model never gives the same answer twice", "The model refuses unclear input", "The model only works offline", "The model can give different answers for the same input"],
        answer: 3,
        why: "Nondeterministic means repeat runs may differ, not that they always differ.",
      },
      {
        q: "Where is human review most valuable?",
        options: ["On every step, to be safe", "Only on steps that use rules", "Before costly or hard-to-undo actions and where validation fails", "After the ticket is closed"],
        answer: 2,
        why: "Review effort is limited, so it should sit where errors are expensive or the system already knows it is unsure.",
      },
      {
        q: "A step picks one of six teams and you have 5,000 labelled tickets. What is a strong first option?",
        options: ["A classifier trained or tested on the labelled tickets", "A generative model with no validation", "A person reading every ticket", "A random assignment"],
        answer: 0,
        why: "A fixed label set with plenty of examples is the classic case for a classifier.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List four steps of a help desk workflow and label each as rules, classifier, generative model or plain code.",
        hint: "Ask whether the step needs to read or write free-form language.",
        solution: "Receive email: plain code\nDetect 'password' requests: rules\nRoute remaining tickets to a team: classifier or model with validation\nDraft a reply: generative model with human review",
      },
      {
        level: "medium",
        task: "For a step that drafts refund replies, write where variation is harmful and how you would contain it.",
        hint: "Separate the text of the reply from the refund decision itself.",
        solution: "Harmful: refund amount, eligibility, promises in the text.\nContain: decide eligibility and amount in code from order data.\nModel only drafts wording around those fixed values.\nValidator checks the draft contains the exact amount and no other figures.\nA person approves drafts over 100 before sending.",
      },
      {
        level: "hard",
        task: "Write a Python function that routes text with rules first, then a model, and returns 'human_review' for anything outside the allowed set. Add a test with a fake model that returns an invalid team.",
        hint: "The fake model can be any object with a generate method returning an object with a text attribute.",
        solution: "from types import SimpleNamespace\nTEAMS = {\"billing\", \"access\"}\ndef route(text, model):\n    if \"invoice\" in text.lower():\n        return \"billing\"\n    guess = model.generate(text).text.strip()\n    return guess if guess in TEAMS else \"human_review\"\nclass BadFake:\n    def generate(self, p): return SimpleNamespace(text=\"marketing\")\ndef test_invalid_team_goes_to_review():\n    assert route(\"help me\", BadFake()) == \"human_review\"",
      },
    ],
    faq: [
      { q: "Should every workflow step use AI now that models are good?", a: "No. Rules and plain code are cheaper, faster and easier to test. Use a generative model only where a step really needs to understand or write free-form language." },
      { q: "What is the difference between a classifier and a generative model?", a: "A classifier picks one label from a fixed list. A generative model writes new output, which can include a label, but it can also produce values outside your list." },
      { q: "Can I remove human review once the model is accurate?", a: "Sometimes, for low-risk steps, after you measure how rarely reviewers change the output. Keep review for actions that are costly or hard to undo." },
    ],
  },

  "genai-foundations/genai-text-and-multimodal": {
    plain: [
      "A language model reads and writes tokens. A token is a small chunk of text, often part of a word. 'Password' might be one token, while an unusual product name might split into three. In English, one token is about four characters on average, but the exact split depends on the model's tokenizer.",
      "Other inputs are turned into tokens too. An image is split into patches and encoded, audio is encoded into short slices, and a PDF may be converted to text plus page images. Each of these uses up tokens, and images and long documents can use a lot.",
      "Every model has a context window, the most tokens it can handle in one request. Your instructions, the user's message, any documents and the model's reply all share that space. If you fill it with input, there is no room left for the answer.",
      "The model writes its reply one token at a time. At each step it scores every possible next token and then samples one. Temperature controls how adventurous that choice is. Low temperature picks the likeliest tokens and gives repeatable output. High temperature gives more variety, which helps brainstorming but hurts consistent labels.",
    ],
    deepDive: [
      {
        heading: "How tokens are counted and billed",
        body: "Providers bill and limit by tokens, not characters or words. Input tokens are everything you send: system instructions, examples, the user message and attached content. Output tokens are what the model writes. Many providers charge more per output token than per input token. The response from most APIs includes a usage object with the exact counts, and that is the number to log. Before a call, you can estimate with the provider's tokenizer library or the rough rule of four characters per token for English. Other languages, code and unusual names often use more tokens per character, so test with your real data before setting budgets.",
        bullets: ["Log the usage counts the API returns, not your estimate", "Output tokens are often priced higher than input tokens", "Non-English text and code usually need more tokens", "Images and PDFs can cost many tokens each"],
      },
      {
        heading: "Fitting a context window",
        body: "Think of the window as a budget. Suppose a model allows 128,000 tokens. Reserve space for the reply first, for example 1,000 tokens. Then add fixed instructions and examples, maybe 800 tokens. What remains is for the user message and any documents. Large windows are tempting, but filling them has costs: every token costs money, longer prompts increase latency, and models can pay less attention to details buried in the middle of a very long input. Later modules use retrieval to pick only the most relevant passages, which keeps prompts small and focused.",
        visual: {
          type: "layers",
          title: "A context window budget, top to bottom",
          layers: [
            { label: "System instructions", detail: "Task rules, output format" },
            { label: "Few-shot examples", detail: "Two or three worked cases" },
            { label: "Retrieved evidence", detail: "Added in later modules" },
            { label: "User message", detail: "The ticket or question" },
            { label: "Reserved for reply", detail: "Set with a max output tokens limit" },
          ],
        },
      },
      {
        heading: "Sampling settings",
        body: "After scoring candidate tokens, the model samples one. Temperature reshapes those scores: values near 0 make the top choice dominate, higher values flatten the distribution. Top-p, also called nucleus sampling, keeps only the smallest set of tokens whose probabilities add up to p, such as 0.9, and samples from those. A maximum output tokens setting caps reply length, and stop sequences end output when a given string appears. Usually you change temperature or top-p, not both. Some newer reasoning models fix or ignore these settings, so check the model's documentation. For classification and extraction, start with low temperature.",
        bullets: ["Temperature low: repeatable labels and extraction", "Temperature higher: varied drafts and ideas", "Top-p trims unlikely tokens", "Max output tokens caps length and cost", "Stop sequences end output at a marker"],
      },
      {
        heading: "Latency and run-to-run variation",
        body: "Latency has two parts you can measure. Time to first token is how long until output starts; it grows with prompt length and server load. Generation time grows with the number of output tokens. Streaming shows tokens as they arrive, which improves how fast it feels but not the total time. Variation is the other thing to measure. Send the same prompt ten times and count how many distinct answers you get. Even at temperature 0, hosted models can differ slightly between runs because of how requests are batched on shared hardware, and model updates can change answers overnight. Record both numbers so you can compare models fairly.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Low versus high temperature for the same prompt",
        columns: [
          { title: "Temperature 0 to 0.2", points: ["Picks the likeliest token almost always", "Very similar output across runs", "Good for labels and extraction", "Can sound repetitive"] },
          { title: "Temperature 0.8 to 1.2", points: ["Samples from more candidates", "Different wording each run", "Good for drafts and ideas", "More risk of drifting off task"] },
        ],
      },
    ],
    examples: [
      {
        title: "Budgeting a ticket summary request",
        explanation: "You want a 100-word summary of a support thread. Step 1: estimate the thread. It is 6,000 characters, so roughly 1,500 tokens. Step 2: add instructions of 200 tokens and two examples of 300 tokens each, giving about 2,300 input tokens. Step 3: 100 words is roughly 130 to 150 output tokens; set max output tokens to 200 for safety. Step 4: confirm the total of about 2,500 tokens is well inside the window. Step 5: after the call, log the real usage counts and compare them to your estimate.",
      },
      {
        title: "Measuring variation with a repeat test",
        explanation: "Send one prompt several times and count distinct outputs. With the deterministic fake this prints 1. Point it at a real model at different temperatures to see the effect.",
        code: {
          lang: "python",
          code: "import time\nfrom collections import Counter\n\ndef repeat_test(model, prompt: str, runs: int = 10) -> None:\n    outputs, times = [], []\n    for _ in range(runs):\n        start = time.perf_counter()\n        outputs.append(model.generate(prompt).text)\n        times.append(time.perf_counter() - start)\n    counts = Counter(outputs)\n    print(\"distinct outputs:\", len(counts))\n    print(\"most common:\", counts.most_common(1))\n    print(f\"median latency: {sorted(times)[runs // 2] * 1000:.1f} ms\")",
        },
      },
    ],
    cheatSheet: [
      "English rule of thumb: about 4 characters per token; use the real tokenizer for budgets",
      "Context window = input tokens + output tokens in one request",
      "Reserve reply space first with a max output tokens limit",
      "Low temperature for labels and extraction; higher for drafts",
      "Change temperature or top-p, not both at once",
      "Latency = time to first token + time to generate the output tokens",
      "Measure variation: same prompt, several runs, count distinct outputs",
    ],
    quiz: [
      {
        q: "What counts against a model's context window?",
        options: ["Only the user's message", "Only the model's reply", "Instructions, input content and the reply together", "Only attached images"],
        answer: 2,
        why: "Everything sent and everything generated in a request shares the same window.",
      },
      {
        q: "You need the same category label each time for the same ticket. Which setting helps most?",
        options: ["Raise temperature to 1.5", "Remove the max output tokens limit", "Add more images", "Lower temperature towards 0"],
        answer: 3,
        why: "Low temperature makes the model favour its most likely token, which improves repeatability.",
      },
      {
        q: "Why does a 2,000-token reply take longer than a 50-token reply?",
        options: ["Tokens are produced one after another", "Long replies are sent by email", "The prompt is re-read for each word", "Long replies always use a slower model"],
        answer: 0,
        why: "Generation is sequential, so more output tokens mean more generation steps.",
      },
      {
        q: "Which number should you log for cost tracking?",
        options: ["Character count of the prompt", "Word count of the reply", "Token usage reported by the API response", "Number of sentences"],
        answer: 2,
        why: "Providers bill by tokens, and the usage they return is the exact count.",
      },
      {
        q: "Is output at temperature 0 always identical across runs on a hosted model?",
        options: ["Yes, always", "No, small differences can still occur", "Only for images", "Only if streaming is off"],
        answer: 1,
        why: "Shared hardware, batching and model updates can still cause small differences, so measure it.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Estimate the tokens in a 2,400-character English ticket and decide a max output tokens value for a 60-word summary.",
        hint: "Use about four characters per token, and roughly 1.3 tokens per English word for output.",
        solution: "Input: 2400 / 4 = about 600 tokens.\nOutput: 60 words x 1.3 = about 80 tokens.\nSet max output tokens to around 120 to leave headroom.",
      },
      {
        level: "medium",
        task: "Write a function that checks whether a prompt fits a window, given an estimated prompt size, a reserved reply size and the window limit.",
        hint: "Return False when prompt plus reserved reply exceeds the limit.",
        solution: "def fits(prompt: str, reply_tokens: int, window: int) -> bool:\n    prompt_tokens = max(1, len(prompt) // 4)\n    return prompt_tokens + reply_tokens <= window\n\nassert fits(\"short\", 100, 8000)\nassert not fits(\"x\" * 40000, 1000, 8000)",
      },
      {
        level: "hard",
        task: "Extend the repeat test to run at two temperatures with a model whose generate method accepts temperature. Report distinct outputs for each and explain what you expect.",
        hint: "Make a small fake that returns different strings only when temperature is above 0.5, so you can test the harness offline.",
        solution: "import random\nclass TempFake:\n    def generate(self, prompt, temperature=0.0):\n        if temperature > 0.5:\n            return random.choice([\"login\", \"access\", \"account\"])\n        return \"login\"\n\nfor t in (0.0, 1.0):\n    outs = {TempFake().generate(\"x\", temperature=t) for _ in range(10)}\n    print(t, len(outs))\n# Expect 1 at 0.0 and more than 1 at 1.0.",
      },
    ],
    faq: [
      { q: "Is a token the same as a word?", a: "No. A token is often part of a word, and punctuation and spaces can be tokens too. Short common words are often a single token." },
      { q: "Should I always use the model with the largest context window?", a: "Not by default. Bigger prompts cost more and run slower, and models can miss details in very long inputs. Send only what the task needs." },
      { q: "Why does this path keep the labs text-based if models accept images and audio?", a: "Text keeps the labs cheap, fast and easy to check. The same ideas of tokens, windows and sampling apply to other input types." },
    ],
  },

  "genai-foundations/genai-model-first-call": {
    plain: [
      "Your first model call should not be a quick script that pastes an API key into the code. Instead, write a small interface that says what any model must do: take a prompt and return a result. The rest of your program only knows about that interface.",
      "The first thing you plug in is a fake model. It does not use AI at all. It returns fixed answers, the same every time. That sounds silly, but it lets you build and test the whole program offline, for free, with results you can predict.",
      "Later you can plug in a hosted model, run by a provider over the internet, or a local model running on your own computer. Both are optional for this path. Because they follow the same interface, swapping them takes one line, and your tests keep running on the fake.",
      "Every call should record which model answered, how many tokens went in and out, how long it took and what you assume it costs. Without these records you cannot compare models or explain a surprising bill.",
    ],
    deepDive: [
      {
        heading: "Designing the interface with typing.Protocol",
        body: "A Protocol from Python's typing module describes the shape an object must have. Any class with a matching generate method satisfies it, with no base class needed. Keep the interface narrow: one method that takes the prompt and a few settings, and returns a frozen dataclass or Pydantic model with the text, the model ID, input tokens, output tokens and latency. Narrow interfaces are easy to fake and easy to adapt. Resist adding every provider feature; when you need streaming or tool calls later, add a second method rather than widening the first. A type checker such as mypy or pyright will tell you if an adapter's method signature drifts from the Protocol.",
        bullets: ["One method, a few typed parameters", "Return a frozen result object, not a raw dict", "Include model ID and usage in the result", "Let the type checker verify adapters"],
      },
      {
        heading: "A deterministic fake that is actually useful",
        body: "A good fake is more than return 'ok'. Give it a dictionary that maps known prompts, or a keyword in the prompt, to canned replies, and a default reply for everything else. Make it count tokens with the same rough rule every time, so usage numbers are stable. Give it a model ID such as fake-v1 so logs show clearly that no real model ran. You can also make variants: one that returns malformed JSON, one that returns a refusal, one that sleeps to simulate latency. These variants let you test error handling in later modules without paying for or waiting on a real model.",
        visual: {
          type: "tree",
          title: "Fake model variants for testing",
          root: "FakeModel",
          children: [
            { label: "Happy path", children: ["Canned replies by keyword"] },
            { label: "Malformed", children: ["Broken JSON", "Missing fields"] },
            { label: "Refusal", children: ["Returns a polite decline"] },
            { label: "Slow", children: ["Sleeps to test deadlines"] },
          ],
        },
      },
      {
        heading: "Hosted versus local models at design level",
        body: "A hosted model runs on a provider's servers. You send HTTPS requests with an API key, pay per token, and get strong quality without owning hardware. Your data leaves your machine, so check the provider's data handling terms before sending anything real. A local model runs on your machine through a server such as Ollama, which listens on localhost port 11434 by default. There is no per-token fee and data stays local, but you need enough memory, ideally a GPU, and local models are usually smaller and less capable. For this path both are optional. If you try one, keep the API key in an environment variable, never in code, and keep the fake as the default for tests.",
        bullets: ["Hosted: paid per token, needs a key and network", "Local: free per call, needs RAM or GPU", "Keys go in environment variables, never in Git", "Tests always use the fake"],
      },
      {
        heading: "Logging identity, usage and cost assumptions",
        body: "Log one structured record per call. Include a request ID, the adapter name, the model ID the provider returned, any sampling settings, input and output tokens, latency in milliseconds and an estimated cost. Store prices in a small config table with the date you copied them, because prices change. Compute cost as input tokens times the input price plus output tokens times the output price. Do not log full prompts if they may contain personal data; log a hash or a truncated preview instead. These records become the baseline you compare against in the next module and after adding retrieval.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "One call through the interface",
        actors: ["Triage code", "ChatModel adapter", "Provider", "Call log"],
        messages: [
          { from: 0, to: 1, label: "generate(prompt, temperature=0)" },
          { from: 1, to: 2, label: "Provider-specific request" },
          { from: 2, to: 1, label: "Text, model ID, usage" },
          { from: 1, to: 3, label: "Record ID, tokens, latency, cost" },
          { from: 1, to: 0, label: "ModelResult" },
        ],
      },
    ],
    examples: [
      {
        title: "A keyword fake with stable usage numbers",
        explanation: "This fake returns canned replies based on keywords and computes usage the same way every time. Tests can assert exact values. Step 1: create it. Step 2: call it with a password ticket. Step 3: check that model_id is fake-v1 and the text is the expected label. Expected evidence: the same result on every run, with no network access.",
        code: {
          lang: "python",
          code: "from dataclasses import dataclass\n\n@dataclass(frozen=True)\nclass ModelResult:\n    text: str\n    model_id: str\n    input_tokens: int\n    output_tokens: int\n\nclass FakeModel:\n    replies = {\"password\": \"access\", \"invoice\": \"billing\"}\n\n    def generate(self, prompt: str, temperature: float = 0.0) -> ModelResult:\n        text = next((v for k, v in self.replies.items() if k in prompt.lower()), \"other\")\n        return ModelResult(text, \"fake-v1\", max(1, len(prompt) // 4), 1)",
        },
      },
      {
        title: "An optional local adapter for Ollama",
        explanation: "Prerequisites: Ollama installed and a model pulled, for example with ollama pull followed by a model name. Step 1: the adapter posts to the local chat endpoint with streaming off. Step 2: it maps Ollama's prompt_eval_count and eval_count fields to the same ModelResult. Expected evidence: a reply and non-zero token counts. Cleanup: stop the Ollama server and remove the model with ollama rm if you no longer need it.",
        code: {
          lang: "python",
          code: "import httpx\n\nclass OllamaModel:\n    def __init__(self, model: str, base: str = \"http://localhost:11434\"):\n        self.model, self.base = model, base\n\n    def generate(self, prompt: str, temperature: float = 0.0) -> ModelResult:\n        body = {\"model\": self.model, \"stream\": False,\n                \"messages\": [{\"role\": \"user\", \"content\": prompt}],\n                \"options\": {\"temperature\": temperature}}\n        data = httpx.post(f\"{self.base}/api/chat\", json=body, timeout=60).json()\n        return ModelResult(data[\"message\"][\"content\"], data[\"model\"],\n                           data.get(\"prompt_eval_count\", 0), data.get(\"eval_count\", 0))",
        },
      },
    ],
    cheatSheet: [
      "Depend on a ChatModel Protocol, never on a provider SDK, in business code",
      "Default to the deterministic fake in tests: offline, free, repeatable",
      "Return a typed result with text, model ID, input tokens and output tokens",
      "Cost = input tokens x input price + output tokens x output price",
      "Keep prices in config with the date you copied them",
      "Ollama listens on http://localhost:11434 by default",
      "API keys live in environment variables, never in code or Git",
    ],
    quiz: [
      {
        q: "Why use a typing.Protocol for the model interface?",
        options: ["It makes the model run faster", "Any class with a matching method fits, so adapters and fakes are easy to swap", "It encrypts API keys", "It is required by every provider"],
        answer: 1,
        why: "A Protocol describes the required shape without forcing inheritance, which keeps adapters and fakes interchangeable.",
      },
      {
        q: "What does a deterministic fake prove?",
        options: ["That the real model is accurate", "That costs will be low", "That the prompt is good", "That your code is wired correctly and handles results as designed"],
        answer: 3,
        why: "A fake tests the plumbing and error handling, not model quality.",
      },
      {
        q: "Which field is most important to record for comparing models later?",
        options: ["The exact model ID returned by the provider", "The colour of the terminal", "The operating system version", "The number of lines in the prompt file"],
        answer: 0,
        why: "Without the exact model ID you cannot tell which model produced a result or detect silent version changes.",
      },
      {
        q: "What is a main trade-off of a local model compared with a hosted one?",
        options: ["It always gives better answers", "It needs your own hardware and is usually smaller, but has no per-token fee", "It cannot be called from Python", "It sends data to the provider"],
        answer: 1,
        why: "Local models avoid per-token fees and keep data local, at the cost of hardware needs and usually lower capability.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a ModelResult dataclass and a FakeModel that always returns 'other' with model ID fake-v1.",
        hint: "Use @dataclass(frozen=True) so results cannot be changed after creation.",
        solution: "from dataclasses import dataclass\n@dataclass(frozen=True)\nclass ModelResult:\n    text: str\n    model_id: str\n    input_tokens: int\n    output_tokens: int\n\nclass FakeModel:\n    def generate(self, prompt: str) -> ModelResult:\n        return ModelResult(\"other\", \"fake-v1\", len(prompt) // 4, 1)",
      },
      {
        level: "medium",
        task: "Write a cost function that takes a ModelResult and a price table keyed by model ID, with prices per million tokens, and returns the cost.",
        hint: "Divide by 1,000,000 because prices are per million tokens. Return 0 for the fake.",
        solution: "PRICES = {\"fake-v1\": (0.0, 0.0), \"example-model\": (0.50, 1.50)}  # assumed, per 1M tokens\n\ndef cost(r) -> float:\n    inp, out = PRICES.get(r.model_id, (0.0, 0.0))\n    return (r.input_tokens * inp + r.output_tokens * out) / 1_000_000",
      },
      {
        level: "hard",
        task: "Write a LoggedModel wrapper that satisfies the same Protocol, times each call, and appends a dict with model ID, tokens, latency and cost to a list.",
        hint: "Wrap any inner model; use time.perf_counter around inner.generate.",
        solution: "import time\nclass LoggedModel:\n    def __init__(self, inner, log: list):\n        self.inner, self.log = inner, log\n    def generate(self, prompt: str):\n        start = time.perf_counter()\n        r = self.inner.generate(prompt)\n        ms = (time.perf_counter() - start) * 1000\n        self.log.append({\"model\": r.model_id, \"in\": r.input_tokens,\n                         \"out\": r.output_tokens, \"ms\": round(ms, 1), \"cost\": cost(r)})\n        return r",
      },
    ],
    faq: [
      { q: "Do I need a paid API key for this path?", a: "No. Every lab runs on the deterministic fake. A hosted model is optional and usually paid per token; a local model through Ollama is a free alternative if your computer has enough memory." },
      { q: "Why not just use the provider's SDK directly?", a: "Calling it directly ties your code and tests to one provider and a network connection. A small interface lets you test offline and switch providers with one change." },
      { q: "Where should I keep my API key?", a: "In an environment variable or a local secrets file that Git ignores. Never put it in code, commits or logs." },
    ],
  },
};

export default extra;
