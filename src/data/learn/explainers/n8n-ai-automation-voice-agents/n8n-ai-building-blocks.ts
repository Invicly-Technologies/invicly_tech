import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "n8n-ai-building-blocks/n8n-ai-classify-and-summarise": {
    summary:
      "The Text Classifier node sorts a message into categories you define, and the Information Extractor node pulls out fields such as a short summary. Both need a chat model connected to them. Start with plain rules, add the model only where rules fall short, and keep a stub so tests do not call a paid model.",
    analogy: "Rules are a sorting tray with clear labels. A model is a helper who reads messy notes and still puts them in the right tray, but you check their work against a few known examples.",
    visuals: [
      {
        type: "flow",
        title: "Route a booking request",
        steps: [
          { label: "Webhook", detail: "Synthetic request arrives" },
          { label: "Rules first", detail: "Keyword or field checks in a Switch" },
          { label: "Text Classifier", detail: "Only for what rules cannot place" },
          { label: "Information Extractor", detail: "Short summary" },
          { label: "Switch", detail: "Send to the right branch" },
        ],
      },
      {
        type: "compare",
        title: "Three ways to classify",
        columns: [
          { title: "Rules", points: ["Free and instant", "Same answer every time", "Breaks on new wording"] },
          { title: "Model node", points: ["Handles varied wording", "Costs money and time", "Answers can vary"] },
          { title: "Stub", points: ["Returns a fixed category", "Used in tests and demos", "Proves the routing works"] },
        ],
      },
    ],
    keyPoints: [
      "Write the routing rules before you add a model. Many requests need no model at all.",
      "The Text Classifier has one output per category. Set what happens when no category clearly matches.",
      "Ask the Information Extractor for named fields, such as summary and urgency, with a short description of each.",
      "Swap the model for a deterministic stub so tests run free and give the same answer every time.",
      "Measure accuracy on a small labelled set, for example 20 synthetic requests, and compare rules, model and stub.",
    ],
    terms: [
      { term: "Text Classifier", meaning: "An n8n AI node that assigns text to one of your categories using a chat model." },
      { term: "Information Extractor", meaning: "An n8n AI node that returns named fields from text." },
      { term: "Chat model", meaning: "The language model sub-node that the AI node calls." },
      { term: "Stub", meaning: "A fake step that returns a fixed answer in place of a real one." },
      { term: "Labelled set", meaning: "Example inputs with the correct answer written next to each." },
    ],
    pitfalls: [
      "Letting the model decide things a simple rule already answers, which adds cost and variation.",
      "Testing on three easy examples and calling it accurate. Include messy and unclear ones.",
      "Sending real customer text to a model during practice. Use synthetic requests only.",
    ],
    check: [
      { q: "Why try rules first?", a: "They are free, fast and predictable, and they may cover most cases." },
      { q: "What does a stub give you?", a: "A fixed answer so you can test the routing without a live model." },
      { q: "How do you compare approaches?", a: "Run the same labelled set through each and count correct answers." },
    ],
  },

  "n8n-ai-building-blocks/n8n-ai-output-validation": {
    summary:
      "A model can return text that looks right but has a missing field, a wrong value or a refusal. Define a JSON Schema, use the Structured Output Parser, then check allowed values and ranges in the workflow. Anything invalid, refused or unclear goes to a review branch instead of the booking path.",
    analogy: "Think of a customs desk. Every parcel the model hands over is opened and checked against the form before it passes into the country.",
    visuals: [
      {
        type: "flow",
        title: "Validate before you branch",
        steps: [
          { label: "Model call", detail: "With a structured output parser" },
          { label: "Schema check", detail: "Fields and types present" },
          { label: "Value check", detail: "Category in allowed list, score 0 to 1" },
          { label: "Confidence gate", detail: "Low or ambiguous goes to review" },
          { label: "Branch", detail: "Booking path or review path" },
        ],
      },
      {
        type: "tree",
        title: "Where each output goes",
        root: "Model output",
        children: [
          { label: "Valid and clear", children: ["Continue to booking path"] },
          { label: "Invalid fields", children: ["Wrong type", "Missing field", "Category not allowed"] },
          { label: "Refusal", children: ["Model declined to answer"] },
          { label: "Ambiguous", children: ["Two categories close", "Low confidence"] },
        ],
      },
    ],
    keyPoints: [
      "Write the JSON Schema first. It lists each field, its type, and which fields are required.",
      "Attach a Structured Output Parser so the model is told the format and its reply is parsed.",
      "Parsing is not enough. Check that the category is in your allowed list and numbers are in range.",
      "Send refusals, invalid output and unclear cases to a review branch, never to the booking action.",
      "Open the failed execution to see the exact model output and which check failed.",
    ],
    terms: [
      { term: "JSON Schema", meaning: "A standard way to describe the fields, types and limits of a JSON object." },
      { term: "Structured Output Parser", meaning: "An n8n sub-node that makes a model reply fit a schema." },
      { term: "Enum", meaning: "A fixed list of allowed values for a field." },
      { term: "Refusal", meaning: "A model reply that declines to answer instead of giving the data." },
      { term: "Review branch", meaning: "A path where a person looks at cases the workflow cannot decide." },
    ],
    pitfalls: [
      "Trusting that valid JSON means valid meaning. A well-formed answer can still hold a category you never allowed.",
      "Dropping failed items silently. They need a visible review queue or alert.",
      "Setting a confidence threshold once and never checking it against real mistakes.",
    ],
    check: [
      { q: "Why check values after the parser?", a: "The parser checks shape, not meaning. A category outside your list still needs to be caught." },
      { q: "Where do refusals go?", a: "To the review branch, not the booking path." },
      { q: "How do you find why a run failed?", a: "Open the execution and read the model output and the failing check." },
    ],
  },

  "n8n-ai-building-blocks/n8n-native-agent-workflow": {
    summary:
      "A direct model call does one thing: input in, answer out. An AI Agent node lets the model choose tools and loop until it is done. That costs more time and tokens, so use an agent only when the next step depends on a lookup, and then give it one read-only tool and firm limits.",
    analogy: "A direct call is asking a question across the desk. An agent is sending a clerk to the filing room: slower and dearer, worth it only when you do not know which file you need.",
    visuals: [
      {
        type: "sequence",
        title: "A narrow agent run with one tool",
        actors: ["Workflow", "AI Agent", "Chat model", "Lookup tool"],
        messages: [
          { from: 0, to: 1, label: "Request: is Friday 10:00 free?" },
          { from: 1, to: 2, label: "Prompt with tool description" },
          { from: 2, to: 1, label: "Decide: call the lookup tool" },
          { from: 1, to: 3, label: "Read-only availability query" },
          { from: 3, to: 1, label: "Free slots" },
          { from: 1, to: 2, label: "Prompt with tool result" },
          { from: 2, to: 1, label: "Final answer" },
          { from: 1, to: 0, label: "Answer, within iteration limit" },
        ],
      },
      {
        type: "compare",
        title: "Direct call or agent",
        columns: [
          { title: "Direct model call", points: ["One call, predictable cost", "Lowest latency", "No access to live data", "Best for classify and summarise"] },
          { title: "Narrow agent", points: ["Can look things up", "Several calls, more tokens", "Slower and less predictable", "Needs limits and a read-only tool"] },
        ],
      },
    ],
    keyPoints: [
      "Use an agent only when the model must fetch information it does not have. Otherwise call the model directly.",
      "Give the agent one tool that only reads. No write tool means a wrong guess cannot change anything.",
      "Cap the loop with Max Iterations in the agent options and set a workflow timeout in the settings.",
      "Describe the tool clearly in plain words, because the model reads that text to decide when to use it.",
      "Record latency from the execution timings and token use from the model output, then compare with a direct call.",
    ],
    terms: [
      { term: "AI Agent node", meaning: "An n8n node where a model picks tools and repeats steps until it can answer." },
      { term: "Tool", meaning: "A node the agent may call, such as a database lookup or an HTTP request." },
      { term: "Max Iterations", meaning: "An option that limits how many tool-and-think rounds the agent may use." },
      { term: "Read-only", meaning: "Able to look at data but not change it." },
      { term: "Token", meaning: "A small piece of text that a model reads or writes, and the unit it is billed in." },
    ],
    pitfalls: [
      "Giving the agent many tools at once. It picks the wrong one more often and costs more.",
      "Leaving iterations and timeout at defaults, so a confused agent keeps looping and spending.",
      "Comparing cost on one run. Run the same set of requests through both designs and average.",
    ],
    check: [
      { q: "When is an agent worth it?", a: "When the answer depends on a lookup the model cannot do alone." },
      { q: "Why make the tool read-only?", a: "A wrong or manipulated decision cannot change any data." },
      { q: "Which two limits do you set?", a: "Max iterations on the agent and a timeout on the workflow." },
    ],
  },
};

export default explainers;
