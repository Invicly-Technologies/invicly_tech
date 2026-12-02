import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "prompt-evaluation/prompt-eval-fixtures": {
    summary:
      "A fixture set is a saved list of test inputs, each with a written note about what a good answer looks like. You run every prompt version against the same set, so you can tell if a change really helped. Without fixtures you only have feelings.",
    analogy:
      "It is a school exam you keep for years: the same questions let you compare this year's class with last year's.",
    visuals: [
      {
        type: "tree",
        title: "What goes in a fixture set",
        root: "Fixture set v1",
        children: [
          { label: "Normal cases", children: ["Typical requests", "Common phrasings"] },
          { label: "Edge cases", children: ["Empty input", "Very long input", "Odd characters"] },
          { label: "High-cost failures", children: ["Wrong refund amount", "Leaked private text"] },
        ],
      },
    ],
    keyPoints: [
      "Start with real, typical inputs. Remove any private data first.",
      "Add edge cases on purpose: empty input, huge input, mixed languages, odd formatting.",
      "Include the failures that would hurt most, even if they are rare.",
      "Write the expected behaviour for each case before you run anything.",
      "Store fixtures in the repository and version them with the prompt.",
    ],
    terms: [
      { term: "Fixture", meaning: "One saved test case: an input plus what is expected." },
      { term: "Edge case", meaning: "An unusual input that often breaks things." },
      { term: "Expected behaviour", meaning: "A written description of an acceptable answer." },
      { term: "Golden answer", meaning: "A reviewed example answer used for comparison." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"id\": \"empty-ticket-01\",\n  \"kind\": \"edge\",\n  \"input\": \"\",\n  \"expected\": \"Asks for details. Does not invent a category.\",\n  \"promptVersion\": \"triage-v3\"\n}",
      caption: "One fixture with synthetic data.",
    },
    pitfalls: [
      "Testing only easy inputs, so a prompt looks perfect and fails in real use.",
      "Writing expectations after seeing the output, which bends the test to fit.",
      "Changing fixtures silently, so old and new scores can no longer be compared.",
    ],
    check: [
      { q: "Why keep fixtures fixed between prompt versions?", a: "So score changes come from the prompt, not from different tests." },
      { q: "Name three kinds of case to include.", a: "Normal cases, edge cases and high-cost failure cases." },
      { q: "When do you write the expected behaviour?", a: "Before running the prompt, so you cannot adjust it to the result." },
    ],
  },
  "prompt-evaluation/prompt-rubrics-and-graders": {
    summary:
      "A grader decides if an answer passes. Use the cheapest reliable kind for each criterion: exact or schema checks first, human review for judgement, and a model grader for large volumes with a clear rubric. Check the model grader against human-reviewed examples before trusting it.",
    analogy:
      "A spell checker, a teacher and a teaching assistant with a marking guide all grade essays, but each fits a different question.",
    visuals: [
      {
        type: "compare",
        title: "Three ways to grade",
        columns: [
          { title: "Deterministic check", points: ["Exact match, regex or schema", "Fast, free and repeatable", "Only for objective rules", "Run these first"] },
          { title: "Human review", points: ["Best for tone and nuance", "Slow and costly", "Reviewers can disagree", "Use for a sample and for calibration"] },
          { title: "Model grader", points: ["Scores against a written rubric", "Scales to many cases", "Can be wrong or biased", "Needs checking against humans"] },
        ],
      },
    ],
    keyPoints: [
      "Use exact, regex and schema checks for anything objective, such as valid JSON or a required field.",
      "A rubric lists each criterion with clear score levels and short examples.",
      "Give a model grader the rubric and ask for a reason, then a score.",
      "Calibrate: run the grader on examples humans already scored and compare.",
      "Record uncertainty, such as the agreement rate, so people know how far to trust the scores.",
    ],
    terms: [
      { term: "Rubric", meaning: "A written scoring guide with criteria and levels." },
      { term: "Deterministic check", meaning: "A rule that gives the same result every time." },
      { term: "Model grader", meaning: "An AI model that scores another answer using a rubric." },
      { term: "Calibration", meaning: "Comparing grader scores with human scores to measure trust." },
      { term: "Agreement rate", meaning: "The share of cases where two graders give the same verdict." },
    ],
    pitfalls: [
      "Using a model grader for things a simple schema check could do exactly.",
      "Trusting a model grader without ever comparing it to human judgement.",
      "Writing a rubric so loose that two reviewers score the same answer differently.",
    ],
    check: [
      { q: "Which checks should run first?", a: "Deterministic ones such as exact match and schema validation." },
      { q: "How do you calibrate a model grader?", a: "Score human-reviewed examples with it and compare the results to the human scores." },
      { q: "What should you record about a grader?", a: "Its agreement rate and known weak spots, so its uncertainty is visible." },
    ],
  },
  "prompt-evaluation/prompt-regression-workflow": {
    summary:
      "A regression workflow compares a new prompt, the candidate, with the current one, the baseline, on the same fixtures. You score accuracy, format validity, speed and cost, then decide with thresholds agreed in advance. This stops a change that fixes one thing from quietly breaking another.",
    analogy:
      "It is a before and after photo taken from the same spot with the same camera.",
    visuals: [
      {
        type: "flow",
        title: "Comparing a candidate to the baseline",
        steps: [
          { label: "Freeze baseline", detail: "Prompt text, model, settings" },
          { label: "Run fixtures", detail: "Baseline and candidate" },
          { label: "Score", detail: "Accuracy and format validity" },
          { label: "Measure", detail: "Latency and token cost" },
          { label: "Apply thresholds", detail: "Pass or fail" },
          { label: "Record", detail: "Save results and notes" },
        ],
      },
    ],
    keyPoints: [
      "Freeze the baseline: save its exact prompt text, model name and settings.",
      "Score both versions on the same fixtures with the same graders.",
      "Track latency and cost next to quality. A tiny gain at double the cost may not be worth it.",
      "Set pass thresholds first, for example no drop in accuracy and format validity at least 99 percent.",
      "Model outputs vary between runs and providers can change models, so repeat runs and note the date and model version.",
    ],
    terms: [
      { term: "Baseline", meaning: "The current prompt and model you compare against." },
      { term: "Candidate", meaning: "The new prompt you want to test." },
      { term: "Regression", meaning: "A case that used to pass and now fails." },
      { term: "Pass threshold", meaning: "The minimum scores a candidate needs to be accepted." },
      { term: "Format validity", meaning: "The share of outputs that match the required structure." },
    ],
    example: {
      lang: "text",
      code: "Baseline triage-v3 vs candidate triage-v4 (40 fixtures)\n                 v3     v4\nAccuracy         34/40  37/40\nValid JSON       40/40  39/40\nMedian latency   1.8s   2.1s\nCost per 40      $0.05  $0.06\nThreshold: accuracy up, valid JSON 40/40.\nResult: FAIL, one invalid JSON output.",
      caption: "Numbers are made up to show the layout.",
    },
    pitfalls: [
      "Changing the model and the prompt together, so you cannot tell which caused the result.",
      "Choosing thresholds after seeing scores, which lets any result pass.",
      "Running once and treating a single score as exact, when outputs can vary.",
    ],
    check: [
      { q: "What do you freeze for the baseline?", a: "The exact prompt text, the model and its settings." },
      { q: "Why set thresholds before running?", a: "So the decision is fair and cannot be bent to match the results." },
      { q: "Why mention reproducibility limits?", a: "Outputs can vary between runs and model versions can change, so scores are estimates." },
    ],
  },
};

export default explainers;
