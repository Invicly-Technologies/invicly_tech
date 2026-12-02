import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "genai-foundations/genai-process-fit": {
    summary:
      "A generative model is one tool among several for automating a workflow step, not the default answer. Rules suit steps with fixed logic, a trained classifier suits steps that pick from a known list, and a generative model suits steps that must read or write free-form language. Because generative output can vary from run to run, you also decide where a person checks it before it reaches a customer or a system of record.",
    analogy:
      "Picking an automation method is like staffing a front desk: a printed sign answers fixed questions, a sorting tray routes known forms, and only open-ended conversations need a trained person.",
    visuals: [
      {
        type: "flow",
        title: "Choosing a method for one workflow step",
        steps: [
          { label: "Describe the step", detail: "Input, output, who uses the result" },
          { label: "Fixed logic?", detail: "If yes, write rules" },
          { label: "Known label set with data?", detail: "If yes, train or use a classifier" },
          { label: "Free-form language?", detail: "Then consider a generative model" },
          { label: "Cost of a wrong answer", detail: "High cost means human review" },
        ],
      },
      {
        type: "compare",
        title: "Rules, classifiers and generative models",
        columns: [
          { title: "Rules", points: ["Same input, same output", "Cheap and fast", "Easy to audit", "Break on unexpected wording"] },
          { title: "Classifier", points: ["Picks from a fixed label list", "Needs labelled examples", "Returns a score you can threshold", "Cannot write new text"] },
          { title: "Generative model", points: ["Reads and writes free text", "Works with few or no examples", "Output can vary between runs", "Needs validation and review"] },
        ],
      },
    ],
    keyPoints: [
      "Map the workflow first: inputs, outputs, owners and what happens downstream of each step.",
      "Use the simplest method that meets the need; rules and classifiers are easier to test and audit.",
      "Generation fits summarising, drafting and extracting from messy text, where fixed logic fails.",
      "Steps that change money, access or records need deterministic checks or human approval.",
      "Place review where an error is costly and hard to undo, not on every step.",
    ],
    terms: [
      { term: "Generative model", meaning: "A model that produces new text, images or audio from an input prompt." },
      { term: "Classifier", meaning: "A model that assigns one label from a fixed set, often with a confidence score." },
      { term: "Deterministic", meaning: "Always gives the same output for the same input." },
      { term: "Nondeterministic", meaning: "Can give different outputs for the same input across runs." },
      { term: "Human in the loop", meaning: "A person reviews or approves output before it takes effect." },
    ],
    pitfalls: [
      "Using a model for a step a ten-line rule would handle more cheaply and reliably.",
      "Letting generated text update a system of record with no validation or approval.",
      "Adding review to every step, so reviewers rubber-stamp and miss the risky ones.",
    ],
    check: [
      { q: "A step must decide whether an invoice total is over 1,000. Which method fits?", a: "A rule. The logic is fixed and must give the same answer every time." },
      { q: "Why does nondeterministic output change where you put human review?", a: "The same input can produce different answers, so you cannot test every case in advance; review catches costly variation before it takes effect." },
      { q: "When is a classifier a better choice than a generative model?", a: "When the output is one label from a known list and you have labelled examples to train or test it." },
    ],
  },

  "genai-foundations/genai-text-and-multimodal": {
    summary:
      "Models do not read characters or pixels directly. Text, images, audio and documents are turned into tokens, and the model predicts the next token one step at a time until it stops. The context window caps how many tokens fit in one request, and sampling settings such as temperature control how much the output varies between runs.",
    analogy:
      "The context window is a desk of fixed size: everything the model should consider, including its own reply, has to fit on the desk at once.",
    visuals: [
      {
        type: "flow",
        title: "One inference request, step by step",
        steps: [
          { label: "Input", detail: "Text, image, audio or document" },
          { label: "Tokenise", detail: "Input becomes a sequence of token IDs" },
          { label: "Fit the window", detail: "Prompt plus reply must fit the limit" },
          { label: "Predict and sample", detail: "Pick the next token, repeat" },
          { label: "Stop", detail: "End token, length limit or stop sequence" },
        ],
      },
      {
        type: "tree",
        title: "Input types and typical generation tasks",
        root: "Inputs",
        children: [
          { label: "Text", children: ["Summarise a ticket", "Draft a reply", "Extract fields"] },
          { label: "Image", children: ["Describe a screenshot", "Read text in a photo"] },
          { label: "Audio", children: ["Transcribe a call", "Summarise a voicemail"] },
          { label: "Document", children: ["Answer from a PDF", "Pull a table into JSON"] },
        ],
      },
    ],
    keyPoints: [
      "A token is a chunk of text, often part of a word; in English one token is roughly four characters.",
      "Input tokens and output tokens both count against the context window and usually both cost money.",
      "Temperature near 0 makes output more repeatable; higher values make it more varied.",
      "Latency grows with output length because tokens are generated one after another.",
      "Even at low temperature, run-to-run variation can remain, so measure it instead of assuming it is zero.",
    ],
    terms: [
      { term: "Token", meaning: "The unit a model reads and writes, usually a piece of a word." },
      { term: "Context window", meaning: "The maximum number of tokens, input plus output, in one request." },
      { term: "Inference", meaning: "Running a trained model to produce output for a new input." },
      { term: "Temperature", meaning: "A sampling setting that controls how random the next-token choice is." },
      { term: "Top-p", meaning: "A sampling setting that limits choices to the most likely tokens whose probabilities add up to p." },
      { term: "Time to first token", meaning: "How long until the first piece of the reply arrives." },
    ],
    example: {
      lang: "python",
      code: "import time\n\ndef rough_tokens(text: str) -> int:\n    # Rule of thumb for English; use the provider's tokenizer for real counts.\n    return max(1, len(text) // 4)\n\nprompt = \"Customer cannot reset password after the update.\"\nprint(\"approx tokens:\", rough_tokens(prompt))\n\nstart = time.perf_counter()\n# reply = model.generate(prompt)  # any model call\nelapsed_ms = (time.perf_counter() - start) * 1000\nprint(f\"latency: {elapsed_ms:.1f} ms\")",
      caption: "Estimate tokens and time a call. Replace the estimate with the provider's tokenizer before trusting cost numbers.",
    },
    pitfalls: [
      "Filling the window with input and leaving no room for the reply, so output is cut off.",
      "Assuming temperature 0 guarantees identical output on every run and every model version.",
      "Estimating cost from characters instead of the token usage the API returns.",
    ],
    check: [
      { q: "Why does a long reply take longer than a short one?", a: "The model generates output one token at a time, so more output tokens mean more steps." },
      { q: "What happens if the prompt uses almost the whole context window?", a: "There is little room left for output, so the reply may be cut short or the request rejected." },
      { q: "Which setting would you lower to make triage labels more repeatable?", a: "Temperature, ideally to 0 or close to it, if the model supports it." },
    ],
  },

  "genai-foundations/genai-model-first-call": {
    summary:
      "Your application should call models through one small typed interface, not scatter provider SDK calls through the code. Behind that interface you can plug in a deterministic fake for tests, a hosted model or a local model. Every call records which model answered, how many tokens it used and what you assume it cost, so later comparisons are fair.",
    analogy:
      "The interface is like a wall socket: the kettle does not care whether the power comes from the grid or a generator, as long as the plug fits.",
    visuals: [
      {
        type: "layers",
        title: "Where the model interface sits",
        layers: [
          { label: "Application code", detail: "Triage, RAG, agent loop" },
          { label: "ChatModel protocol", detail: "generate(prompt) -> ModelResult" },
          { label: "Adapters", detail: "FakeModel, HostedModel, LocalModel" },
          { label: "Providers", detail: "In-process stub, hosted API, local server" },
        ],
      },
      {
        type: "compare",
        title: "Fake, hosted and local models",
        columns: [
          { title: "Deterministic fake", points: ["Free and offline", "Same output every run", "Ideal for unit tests", "Proves wiring, not quality"] },
          { title: "Hosted model", points: ["Strong quality, no hardware", "Paid per token", "Needs an API key and network", "Data leaves your machine"] },
          { title: "Local model", points: ["Runs on your hardware", "No per-token fee", "Needs RAM or a GPU for speed", "Usually smaller and weaker"] },
        ],
      },
    ],
    keyPoints: [
      "Define a Protocol with one method and a typed result; the rest of the code depends only on that.",
      "The fake model returns canned answers keyed by input, so tests are fast, free and repeatable.",
      "Record the exact model ID and version string the provider returns, not just a friendly name.",
      "Store input and output token counts per call; cost is an assumption you write down with a date.",
      "Hosted and local models are optional for this path; every lab runs on the fake.",
    ],
    terms: [
      { term: "Protocol", meaning: "A Python typing feature that describes the methods an object must have, without inheritance." },
      { term: "Adapter", meaning: "A small class that translates your interface into one provider's API." },
      { term: "Fake model", meaning: "A test double that returns fixed, predictable output." },
      { term: "Usage", meaning: "Token counts the provider reports for a call." },
      { term: "Model ID", meaning: "The exact identifier of the model that produced a response." },
    ],
    example: {
      lang: "python",
      code: "from dataclasses import dataclass\nfrom typing import Protocol\n@dataclass(frozen=True)\nclass ModelResult:\n    text: str\n    model_id: str\n    input_tokens: int\n    output_tokens: int\nclass ChatModel(Protocol):\n    def generate(self, prompt: str) -> ModelResult: ...\nclass FakeModel:\n    def generate(self, prompt: str) -> ModelResult:\n        return ModelResult(\"category: login\", \"fake-v1\", len(prompt) // 4, 3)",
      caption: "A typed interface and a deterministic fake. Hosted and local adapters return the same ModelResult.",
    },
    pitfalls: [
      "Calling a provider SDK directly from business logic, so tests need a network and a key.",
      "Logging only the reply text and losing which model and settings produced it.",
      "Hard-coding a price and forgetting that it was an assumption from a specific date.",
    ],
    check: [
      { q: "Why start with a deterministic fake instead of a real model?", a: "It makes tests fast, free and repeatable, and it proves the wiring before model quality enters the picture." },
      { q: "What should every call record besides the reply text?", a: "The model ID, input and output token counts, latency and the cost assumption used." },
    ],
  },
};

export default explainers;
