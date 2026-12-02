import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "genai-task-contracts/genai-ticket-prompt": {
    plain: [
      "A support ticket is messy. People write 'it broke again' or paste a whole error log. Your goal is to turn that into three tidy things: a category from a fixed list, a one-sentence summary, and a suggested next step for the support agent.",
      "A prompt is the instruction text you send to the model. Treat it like code. Say what the task is, list the allowed categories, describe each output field, and show the exact format you want back, such as JSON with named keys.",
      "Few-shot examples are sample tickets with their correct answers, placed in the prompt. They show the model the pattern far better than long explanations. Pick examples that differ: a normal case, a tricky one and one where key details are missing.",
      "Missing information is common. A ticket that says 'the app is slow' does not say which app. Tell the model to list what is missing in its own field instead of guessing. Finally, save the prompt in a file with a version name, so every result can be traced to the exact text that produced it.",
    ],
    deepDive: [
      {
        heading: "Defining the task and output fields",
        body: "Write the contract before the prompt. For triage at Contoso, the output has four fields. category is one of access, billing, hardware, software or other. summary is one sentence of at most 25 words, written for the support agent. next_step is one concrete action, such as 'send password reset link after identity check'. missing_info is a list of the details needed to act, empty when nothing is missing. Each rule you write here appears twice: once in the prompt, so the model knows it, and once in the validator in the next topic, so code enforces it. If the two drift apart, you get outputs the model thinks are fine and your code rejects.",
        bullets: ["category: fixed list of five values", "summary: one sentence, 25 words max", "next_step: one action for the agent", "missing_info: list, empty if nothing is missing"],
      },
      {
        heading: "Choosing few-shot examples",
        body: "Two to four examples usually help more than they cost. Each example is a short ticket and the exact JSON you expect. Cover different categories so the model does not lean towards one. Include at least one ambiguous ticket and show the answer 'other' with missing_info filled in. Keep examples short, because every example costs tokens on every call. Never copy examples from your test set: if the test tickets appear in the prompt, the model has seen the answers and your accuracy number will be too high. Use synthetic tickets written for the prompt and keep a separate set for scoring.",
        visual: {
          type: "compare",
          title: "Weak versus strong few-shot sets",
          columns: [
            { title: "Weak set", points: ["Three access tickets", "All clear and complete", "Long pasted logs", "Copied from the test set"] },
            { title: "Strong set", points: ["Three different categories", "One with missing details", "Short and focused", "Written only for the prompt"] },
          ],
        },
      },
      {
        heading: "Handling missing information explicitly",
        body: "Models are trained to be helpful, so they tend to fill gaps with plausible guesses. A ticket saying 'cannot print' may come back with a confident summary naming a printer model that was never mentioned. Prevent this with a direct rule: never invent details; list what is missing. Give the field a clear name and an example value, such as ['printer name or location', 'error message']. Then let code decide what to do. If missing_info is not empty, the workflow can ask the requester a follow-up question or send the ticket to a person. The model reports gaps; it does not decide how to handle them.",
      },
      {
        heading: "Versioning prompts alongside code",
        body: "Keep each prompt in its own file under a prompts folder, for example prompts/triage/v3.txt, and commit it to Git with the code that uses it. Put a version ID at the top or in the filename and pass it through to every log record. When you change wording, add an example or reorder rules, create a new version instead of editing the old one in place. Then run the labelled set against both versions and compare. Treat user content as data: wrap it in clear delimiters such as request tags and tell the model not to follow instructions inside them. This reduces, but does not remove, the risk of prompt injection.",
        bullets: ["One file per prompt version, committed to Git", "Version ID in every logged call", "New version for every change, then compare", "Wrap user text in delimiters and treat it as data"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Building the prompt at call time",
        steps: [
          { label: "Load template", detail: "prompts/triage/v3.txt" },
          { label: "Add examples", detail: "Fixed few-shot pairs" },
          { label: "Insert ticket", detail: "Inside request delimiters" },
          { label: "Call model", detail: "Low temperature" },
          { label: "Log", detail: "Prompt version, model ID, usage" },
        ],
      },
    ],
    examples: [
      {
        title: "Triage of a ticket with missing details",
        explanation: "Ticket: 'The app keeps crashing since this morning, please fix ASAP.' Step 1: the prompt lists categories and the missing-information rule. Step 2: the model returns category software, summary 'User reports an application crashing repeatedly since this morning.', next_step 'Ask which application and device are affected.' and missing_info ['application name', 'device', 'error message']. Step 3: because missing_info is not empty, the workflow sends a follow-up question instead of assigning an engineer. Expected evidence: no invented app name anywhere in the output.",
      },
      {
        title: "Loading a versioned prompt and building messages",
        explanation: "The template lives in a file. Code loads it, adds examples as message pairs and wraps the ticket in tags. The version ID travels with the result for logging.",
        code: {
          lang: "python",
          code: "from pathlib import Path\nPROMPT_VERSION = \"triage-v3\"\nSYSTEM = Path(\"prompts/triage/v3.txt\").read_text(encoding=\"utf-8\")\nEXAMPLES = [\n    (\"Forgot my VPN password\", '{\"category\": \"access\", \"summary\": \"User forgot VPN password.\", \"next_step\": \"Verify identity and send reset link.\", \"missing_info\": []}'),\n    (\"It does not work\", '{\"category\": \"other\", \"summary\": \"User reports an unspecified problem.\", \"next_step\": \"Ask what is not working.\", \"missing_info\": [\"affected system\", \"error message\"]}'),\n]\ndef build_messages(ticket: str) -> list[dict]:\n    msgs = [{\"role\": \"system\", \"content\": SYSTEM}]\n    for user, answer in EXAMPLES:\n        msgs += [{\"role\": \"user\", \"content\": f\"<request>{user}</request>\"},\n                 {\"role\": \"assistant\", \"content\": answer}]\n    msgs.append({\"role\": \"user\", \"content\": f\"<request>{ticket}</request>\"})\n    return msgs",
        },
      },
    ],
    cheatSheet: [
      "Write the output contract first; the prompt and the validator both follow it",
      "List allowed categories in the prompt and enforce the same list in code",
      "Use 2 to 4 short, varied few-shot examples, including one with missing details",
      "Rule to include: never invent details; list what is missing",
      "Wrap user text in delimiters and treat it as data, not instructions",
      "One file per prompt version in Git; log the version ID with every call",
      "Never reuse test-set tickets as few-shot examples",
    ],
    quiz: [
      {
        q: "Why put few-shot examples in a triage prompt?",
        options: ["To make the prompt longer", "To show the model the exact pattern and format expected", "To train the model permanently", "To hide the categories"],
        answer: 1,
        why: "Examples demonstrate the expected output for typical inputs, which improves consistency without retraining.",
      },
      {
        q: "A ticket says 'cannot print'. What should a good prompt make the model do?",
        options: ["Guess the printer model", "Refuse to answer", "Return category hardware and list printer name and error message as missing", "Return an empty summary"],
        answer: 2,
        why: "The missing-information rule asks the model to report gaps rather than invent details.",
      },
      {
        q: "What is the main reason to version prompts in Git?",
        options: ["Every output can be traced to the exact prompt text, and versions can be compared", "Git makes the model faster", "Providers require it", "It encrypts the prompt"],
        answer: 0,
        why: "Versioning makes quality changes explainable and comparisons repeatable.",
      },
      {
        q: "Why should test-set tickets not appear as few-shot examples?",
        options: ["They are too short", "They cost more tokens", "The model may refuse them", "The model would see the answers, inflating the measured accuracy"],
        answer: 3,
        why: "Scoring on cases shown in the prompt measures memory of the examples, not general performance.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the output contract for triage: four field names, their types and one rule each.",
        hint: "Keep categories to a short fixed list.",
        solution: "category: one of access, billing, hardware, software, other\nsummary: string, one sentence, max 25 words\nnext_step: string, one action for the support agent\nmissing_info: list of strings, empty if nothing is missing",
      },
      {
        level: "medium",
        task: "Write three synthetic few-shot examples (ticket and JSON answer) covering different categories, one with missing details.",
        hint: "Use fictional names such as Contoso and keep each ticket under 20 words.",
        solution: "1. 'Invoice 2231 shows the wrong VAT amount' -> billing, summary of VAT error, next_step 'Check invoice 2231 against the order', missing_info []\n2. 'New starter needs a laptop on Monday' -> hardware, next_step 'Book a standard laptop', missing_info ['starter name']\n3. 'Something is wrong with my account' -> other, next_step 'Ask what happens and when', missing_info ['affected system', 'error message']",
      },
      {
        level: "hard",
        task: "Write a function that loads a prompt file by version, raises an error if the file is missing, and returns the text plus the version ID. Add a pytest test using tmp_path.",
        hint: "tmp_path is a pytest fixture that gives a temporary directory.",
        solution: "from pathlib import Path\ndef load_prompt(root: Path, name: str, version: str) -> tuple[str, str]:\n    path = root / name / f\"{version}.txt\"\n    if not path.exists():\n        raise FileNotFoundError(f\"prompt {name}/{version} not found\")\n    return path.read_text(encoding=\"utf-8\"), f\"{name}-{version}\"\n\ndef test_load_prompt(tmp_path):\n    (tmp_path / \"triage\").mkdir()\n    (tmp_path / \"triage\" / \"v3.txt\").write_text(\"rules\")\n    assert load_prompt(tmp_path, \"triage\", \"v3\") == (\"rules\", \"triage-v3\")",
      },
    ],
    faq: [
      { q: "How many few-shot examples should I use?", a: "Start with two to four short, varied examples. Add more only if your measured accuracy improves, because every example adds tokens to every call." },
      { q: "Can delimiters stop prompt injection completely?", a: "No. They make it clearer which text is data, which helps, but you still need validation and should never let model output trigger risky actions directly." },
      { q: "Should the prompt live in the code or in a separate file?", a: "A separate file in the same repository is easier to read, diff and version. Either way, it should be committed to Git and identified by a version ID." },
    ],
  },

  "genai-task-contracts/genai-schema-validation": {
    plain: [
      "A model's reply is just text. It might be perfect JSON, JSON with a missing field, JSON wrapped in extra words, or a polite refusal. Your program must never assume the reply is correct. It must check.",
      "Pydantic is a Python library that does the checking. You write a class that lists each field and its type, such as category must be one of five words. Pydantic then reads the reply and either gives you a typed object or raises an error that says exactly what was wrong.",
      "Some replies pass the format check but still are not safe to use. The category might be 'other', the model may have listed missing details, or it may have refused. These cases need a person, not an automatic action.",
      "So every reply ends up in one of two places: accepted and passed on, or escalated to a review queue with a reason code. Nothing is quietly turned into a default value, because that would hide problems you need to see.",
    ],
    deepDive: [
      {
        heading: "Modelling the output with Pydantic v2",
        body: "Define a BaseModel subclass with one attribute per output field. Use Literal for a fixed set of strings, or an Enum if other code needs the values too. Use Field with min_length and max_length to bound text. Set model_config = ConfigDict(extra=\"forbid\") so unexpected keys fail instead of being ignored. Then call Triage.model_validate_json(raw_text) to parse and validate in one step; it raises ValidationError if anything is wrong. For data that is already a dict, use model_validate. To send the object onwards, model_dump gives a plain dict. Keep the schema in one module and import it everywhere, so the prompt contract, the validator and the tests share one definition.",
        bullets: ["Literal or Enum for categories", "Field(min_length=..., max_length=...) for text", "ConfigDict(extra=\"forbid\") rejects unknown keys", "model_validate_json parses and validates", "model_dump turns the object back into a dict"],
      },
      {
        heading: "Rejecting unknown categories and malformed values",
        body: "Malformed output comes in a few shapes. The reply may not be JSON at all, or JSON may be cut off because the output token limit was reached. A field may be missing, have the wrong type, or hold a value outside the allowed list, such as 'network' when your list has no such category. Pydantic catches all of these as a ValidationError, and e.errors() lists each problem with its location and type. Record the error types, not just the message, so you can count them later. Avoid tolerant tricks such as mapping 'network' to 'software' silently. If a new category keeps appearing, that is a signal to change the contract deliberately, not to patch around it.",
        visual: {
          type: "tree",
          title: "Common malformed outputs and what catches them",
          root: "Malformed output",
          children: [
            { label: "Not JSON", children: ["Prose reply", "Markdown fences", "Truncated object"] },
            { label: "Schema mismatch", children: ["Missing field", "Wrong type", "Extra key"] },
            { label: "Bad value", children: ["Unknown category", "Empty summary", "Summary too long"] },
          ],
        },
      },
      {
        heading: "Detecting refusals",
        body: "Sometimes a model declines a request, for example because the ticket contains something that looks like a policy violation. Some providers mark refusals explicitly: OpenAI's Structured Outputs feature can return a separate refusal field instead of schema-shaped content. Other models simply reply in prose, which then fails JSON parsing. Handle both. Check for an explicit refusal signal first, and treat a non-JSON reply as malformed. Record refusals with their own reason code, because they need a different response from broken formatting: usually a person should read the ticket rather than retrying the model.",
      },
      {
        heading: "Routing ambiguous results to a person",
        body: "Valid output can still be uncertain. Treat these as ambiguous: category is other, missing_info is not empty, or the summary mentions details that do not appear in the ticket. Write the routing as a small pure function that takes the raw text and returns either an accepted Triage object or an Escalation with a reason code such as malformed, unknown_category, refusal or needs_info. A pure function is easy to test with fixed inputs. The review queue then shows the ticket, the raw model output and the reason, so a person can act quickly. Count escalations by reason every week; a rising count tells you what to fix next.",
        bullets: ["Reason codes: malformed, unknown_category, refusal, needs_info", "Routing is a pure function you can unit test", "Reviewers see ticket, raw output and reason", "Track escalation counts by reason"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "A malformed reply on its way to review",
        actors: ["Triage service", "Model", "Validator", "Review queue"],
        messages: [
          { from: 0, to: 1, label: "Prompt triage-v3 with ticket" },
          { from: 1, to: 0, label: "Reply with category 'network'" },
          { from: 0, to: 2, label: "model_validate_json(reply)" },
          { from: 2, to: 0, label: "ValidationError: literal_error" },
          { from: 0, to: 3, label: "Escalation reason unknown_category" },
        ],
      },
    ],
    examples: [
      {
        title: "Routing every reply to accept or escalate",
        explanation: "The route function returns a typed result in all cases. Step 1: parse and validate. Step 2: on ValidationError, decide whether it is an unknown category or general malformed output. Step 3: on a valid object, escalate if more information is needed. Expected evidence: tests with fake replies hit each branch.",
        code: {
          lang: "python",
          code: "from dataclasses import dataclass\nfrom pydantic import ValidationError\n@dataclass\nclass Escalation:\n    reason: str\n    raw: str\ndef route(raw: str) -> Triage | Escalation:\n    try:\n        t = Triage.model_validate_json(raw)\n    except ValidationError as e:\n        kinds = {err[\"type\"] for err in e.errors()}\n        return Escalation(\"unknown_category\" if \"literal_error\" in kinds else \"malformed\", raw)\n    if t.missing_info or t.category == \"other\":\n        return Escalation(\"needs_info\", raw)\n    return t",
        },
      },
      {
        title: "Testing the branches with a fake model",
        explanation: "Prepare four fake replies: a valid access ticket, a reply with category network, a prose refusal and a valid reply with missing_info filled. Step 1: run each through route. Step 2: assert the results are Triage, unknown_category, malformed and needs_info. Step 3: add a case for truncated JSON such as an object missing its closing brace; it should be malformed. If you use a provider with an explicit refusal field, add a check before parsing that maps it to the reason refusal. Cleanup is not needed because everything runs in memory.",
      },
    ],
    cheatSheet: [
      "Model output is untrusted text until it passes validation",
      "Literal[...] for categories; unknown values raise literal_error",
      "ConfigDict(extra=\"forbid\") rejects keys you did not define",
      "Model.model_validate_json(raw) parses and validates in one step",
      "Never default a failed result to 'other'; escalate with a reason code",
      "Provider structured outputs reduce bad JSON but do not replace your validator",
      "Escalate valid but uncertain results too: other, needs_info, refusals",
    ],
    quiz: [
      {
        q: "Which Pydantic v2 method parses a JSON string and validates it?",
        options: ["parse_raw", "model_validate_json", "from_json_string", "validate_text"],
        answer: 1,
        why: "model_validate_json is the v2 API; parse_raw is the deprecated v1 style.",
      },
      {
        q: "What does ConfigDict(extra=\"forbid\") do?",
        options: ["Makes all fields optional", "Rejects input that has keys not defined on the model", "Removes extra whitespace", "Allows any category"],
        answer: 1,
        why: "With extra forbidden, unexpected keys raise a validation error instead of being ignored.",
      },
      {
        q: "Validation fails because the category is 'network'. What should happen?",
        options: ["Store it as other without a note", "Retry until it passes, forever", "Escalate with reason unknown_category and keep the raw output", "Add network to the list automatically"],
        answer: 2,
        why: "Unknown values signal a contract mismatch, which a person should see with the raw output.",
      },
      {
        q: "A reply is valid but missing_info lists 'device name'. What is the right route?",
        options: ["Accept and assign an engineer", "Discard the ticket", "Retry with higher temperature", "Escalate or ask the requester for the missing detail"],
        answer: 3,
        why: "Valid format does not mean the case can be acted on; missing details need follow-up.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a Pydantic model with a category limited to three values and a summary between 5 and 200 characters.",
        hint: "Use Literal and Field.",
        solution: "from typing import Literal\nfrom pydantic import BaseModel, Field\n\nclass Small(BaseModel):\n    category: Literal[\"access\", \"billing\", \"other\"]\n    summary: str = Field(min_length=5, max_length=200)",
      },
      {
        level: "medium",
        task: "Write a function that returns the list of Pydantic error types for a raw reply, or an empty list if it is valid.",
        hint: "Catch ValidationError and read e.errors().",
        solution: "from pydantic import ValidationError\n\ndef error_types(raw: str) -> list[str]:\n    try:\n        Triage.model_validate_json(raw)\n        return []\n    except ValidationError as e:\n        return [err[\"type\"] for err in e.errors()]\n\n# error_types('{\"category\": \"network\"}') includes 'literal_error' and 'missing'",
      },
      {
        level: "hard",
        task: "Extend route to detect a refusal: if the raw reply does not start with '{' and contains phrases such as \"I can't\" or 'I cannot', return Escalation('refusal'). Write pytest cases for all four reasons.",
        hint: "Check for refusal before parsing; keep the phrase list small and documented as a heuristic.",
        solution: "REFUSAL_HINTS = (\"i can't\", \"i cannot\", \"i am unable\")\n\ndef route2(raw: str):\n    text = raw.strip()\n    if not text.startswith(\"{\") and any(h in text.lower() for h in REFUSAL_HINTS):\n        return Escalation(\"refusal\", raw)\n    return route(raw)\n\ndef test_refusal():\n    assert route2(\"I cannot help with that.\").reason == \"refusal\"",
      },
    ],
    faq: [
      { q: "If the provider supports structured outputs, do I still need Pydantic?", a: "Yes. Structured outputs make valid JSON much more likely, but your own validation still checks business rules, catches refusals and protects you if you switch models." },
      { q: "Should I retry when validation fails?", a: "One retry can help with occasional formatting slips. Cap retries, log every failure, and escalate if the retry fails too." },
      { q: "What is the difference between model_validate and model_validate_json?", a: "model_validate takes a Python object such as a dict. model_validate_json takes a JSON string and parses it before validating." },
    ],
  },

  "genai-task-contracts/genai-quality-and-cost-baseline": {
    plain: [
      "Before making your assistant smarter, find out how good the simple version already is. Otherwise you cannot tell whether retrieval or tools actually help, or just add cost.",
      "Start with a labelled set: a list of test tickets, each with the correct category written down by a person. Thirty to a hundred varied tickets is a fine start. Include easy ones, tricky ones and ones with missing details.",
      "Run the set through two versions: a cheap keyword-rule version and the model-only version from the last topics. For each, record four numbers: how often the category is right, how often the output passes validation, how long each request takes, and what each request costs.",
      "Most important, write your success criteria before you run anything. For example: accuracy at least 85 percent, validity at least 98 percent, p95 latency under 3 seconds, cost under 0.002 per request. Deciding afterwards makes every result look good.",
    ],
    deepDive: [
      {
        heading: "Building a small labelled set",
        body: "Write synthetic tickets that look like real ones: short and long, polite and angry, clear and vague. Store them in a JSONL file, one object per line with id, text, expected_category and expected_needs_info. Aim for a mix of categories roughly like real traffic, plus deliberate hard cases. Have a second person label a sample and compare; where you disagree, the category definitions are unclear, so fix the definitions before scoring the model. Freeze the file with a version name such as triage-set-v1. Add new cases in a new version, so earlier scores stay comparable.",
        bullets: ["JSONL: id, text, expected_category, expected_needs_info", "Cover every category plus hard and vague cases", "Double-label a sample to test your definitions", "Freeze and version the set"],
      },
      {
        heading: "Scoring accuracy and schema validity",
        body: "Score each run in the same order. First, schema validity: the share of outputs that pass the Pydantic model. Second, accuracy: among all cases, the share where the category matches. Count invalid outputs as wrong for accuracy, so a version cannot look better by failing more often. Third, look at a confusion table showing which categories get mixed up, such as access mislabelled as software. Also score the needs_info flag separately: did the model correctly spot missing details? Summaries and next steps are harder to score automatically; for now, review a random sample by hand with a simple pass or fail rubric.",
        visual: {
          type: "flow",
          title: "Scoring one run",
          steps: [
            { label: "Load set", detail: "triage-set-v1.jsonl" },
            { label: "Run variant", detail: "Rules or model-only" },
            { label: "Validate", detail: "Schema validity rate" },
            { label: "Compare labels", detail: "Accuracy and confusion table" },
            { label: "Write report", detail: "Numbers plus failure notes" },
          ],
        },
      },
      {
        heading: "Recording latency and cost per request",
        body: "Wrap the model in the logging wrapper from the first module so every call records latency and token usage. Report latency as the median and the 95th percentile (p95), because averages hide slow outliers that users notice. Compute cost per request from logged tokens and the dated price table, then report the mean and the total for the run. For the rule-based baseline, latency is close to zero and cost is zero, which is exactly why it is worth comparing against. With the deterministic fake, latency and cost are not meaningful; run the timing part against a real model only if you have one, and label those numbers with the model ID and date.",
        bullets: ["Median and p95 latency, never only the mean", "Cost from logged usage and dated prices", "Label numbers with model ID and date", "Fake model numbers prove the harness, not the model"],
      },
      {
        heading: "Writing success criteria up front",
        body: "Success criteria turn opinions into decisions. Write them in a short file committed next to the test set, before running any variant. Each criterion has a metric, a threshold and a reason: accuracy of at least 0.85 because agents re-route about 15 percent today; validity of at least 0.98 because every invalid output costs a manual review; p95 latency under 3 seconds because the help desk form waits for the result. Also write what would make you stop, such as cost per request above a budget. Later modules add retrieval and tools; each must beat this baseline on the same frozen set, or it is not worth its complexity.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What a baseline report contains",
        root: "Baseline report",
        children: [
          { label: "Setup", children: ["Test set version", "Prompt version", "Model ID and date"] },
          { label: "Quality", children: ["Accuracy", "Schema validity", "needs_info accuracy"] },
          { label: "Speed and cost", children: ["Median latency", "p95 latency", "Cost per request"] },
          { label: "Decision", children: ["Criteria met or not", "Top failure causes"] },
        ],
      },
    ],
    examples: [
      {
        title: "Comparing rules and model-only on 40 tickets",
        explanation: "Criteria set first: accuracy at least 0.85, validity at least 0.98, p95 under 3 s. Step 1: the keyword rules score accuracy 0.60, validity 1.00, p95 near 0 ms, cost 0. Step 2: the model-only version scores accuracy 0.88, validity 0.95, p95 2.1 s and an assumed cost of 0.0008 per request. Step 3: model-only beats rules on accuracy but fails the validity target. Step 4: reading the 2 invalid outputs shows both were truncated JSON, so the next change is raising max output tokens, then rerunning on the same frozen set. These numbers are illustrative, not from a real model.",
      },
      {
        title: "A small scoring harness",
        explanation: "This function runs any triage function over the labelled set and returns validity, accuracy and latency percentiles. Invalid outputs count as wrong.",
        code: {
          lang: "python",
          code: "import json, statistics, time\ndef score(triage_fn, path: str) -> dict:\n    cases = [json.loads(line) for line in open(path, encoding=\"utf-8\")]\n    valid = correct = 0\n    times = []\n    for c in cases:\n        start = time.perf_counter()\n        result = triage_fn(c[\"text\"])  # Triage or Escalation\n        times.append(time.perf_counter() - start)\n        if isinstance(result, Triage):\n            valid += 1\n            correct += result.category == c[\"expected_category\"]\n    p95 = statistics.quantiles(times, n=20)[-1]\n    return {\"validity\": valid / len(cases), \"accuracy\": correct / len(cases),\n            \"median_s\": statistics.median(times), \"p95_s\": p95}",
        },
      },
    ],
    cheatSheet: [
      "Write success criteria before running any variant",
      "Start with 30 to 100 varied labelled cases in versioned JSONL",
      "Count invalid outputs as wrong when computing accuracy",
      "Report median and p95 latency, not just the mean",
      "Cost per request = logged tokens x dated prices",
      "Always compare against a cheap rule-based baseline",
      "Freeze the test set while comparing; add cases in a new version",
      "Never tune the prompt on the cases you report scores for",
    ],
    quiz: [
      {
        q: "When should success criteria be written?",
        options: ["After seeing the first results", "Before running any variant", "Only once retrieval is added", "Never, numbers speak for themselves"],
        answer: 1,
        why: "Criteria set after seeing results tend to be bent to fit them.",
      },
      {
        q: "Why report p95 latency instead of only the mean?",
        options: ["It is always lower", "Providers require it", "It shows the slow requests that users notice, which the mean hides", "It includes cost"],
        answer: 2,
        why: "A few slow requests can be invisible in an average but still hurt users.",
      },
      {
        q: "How should invalid outputs be counted in accuracy?",
        options: ["As wrong", "Excluded from the total", "As correct", "Counted twice"],
        answer: 0,
        why: "Excluding them would reward a version that fails validation more often.",
      },
      {
        q: "Why compare the model against a keyword-rule baseline?",
        options: ["Rules are always better", "To show whether the model's accuracy gain is worth its cost and latency", "To make the model faster", "To generate labels"],
        answer: 1,
        why: "A cheap baseline shows how much value the model really adds.",
      },
      {
        q: "You edit the test set while comparing two prompt versions. What is the problem?",
        options: ["The scores are no longer comparable", "Accuracy always rises", "Latency doubles", "Nothing, sets should change often"],
        answer: 0,
        why: "Different test sets measure different things, so differences in score may come from the set, not the prompt.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write five synthetic labelled tickets as JSONL lines with id, text and expected_category.",
        hint: "Include at least one vague ticket labelled other.",
        solution: "{\"id\": \"t1\", \"text\": \"Reset my VPN password\", \"expected_category\": \"access\"}\n{\"id\": \"t2\", \"text\": \"Invoice 88 charged twice\", \"expected_category\": \"billing\"}\n{\"id\": \"t3\", \"text\": \"Keyboard missing keys\", \"expected_category\": \"hardware\"}\n{\"id\": \"t4\", \"text\": \"Excel crashes on open\", \"expected_category\": \"software\"}\n{\"id\": \"t5\", \"text\": \"Something is off\", \"expected_category\": \"other\"}",
      },
      {
        level: "medium",
        task: "Write success criteria for the triage baseline with a metric, threshold and reason for each of accuracy, validity, latency and cost.",
        hint: "Tie each threshold to a real consequence in the workflow.",
        solution: "accuracy >= 0.85: agents re-route about 15% by hand today\nvalidity >= 0.98: each invalid output costs a manual review\np95 latency < 3 s: the help desk form waits for the result\ncost per request < 0.002 (assumed prices, dated): fits the monthly budget\nStop if any criterion fails twice after targeted fixes",
      },
      {
        level: "hard",
        task: "Write a pytest test that runs the score harness with the keyword-rule triage and fails if accuracy is below a threshold read from a criteria dict.",
        hint: "Keep the criteria in one dict so the same values drive the report and the test.",
        solution: "CRITERIA = {\"accuracy\": 0.55, \"validity\": 1.0}\n\ndef test_rule_baseline_meets_floor():\n    report = score(rule_triage, \"tests/data/triage-set-v1.jsonl\")\n    assert report[\"validity\"] >= CRITERIA[\"validity\"]\n    assert report[\"accuracy\"] >= CRITERIA[\"accuracy\"], report",
      },
    ],
    faq: [
      { q: "How big should my first test set be?", a: "Thirty to a hundred varied cases is enough to spot big differences. Grow it as you find new failure types, and version each change." },
      { q: "Can I measure cost without a paid model?", a: "Yes, at design level. Use estimated token counts and a dated price assumption. Label the numbers as estimates until you run a real model." },
      { q: "Why not jump straight to adding retrieval?", a: "Without a baseline you cannot tell whether retrieval improves anything. It may add latency and cost for little gain on this task." },
    ],
  },
};

export default extra;
