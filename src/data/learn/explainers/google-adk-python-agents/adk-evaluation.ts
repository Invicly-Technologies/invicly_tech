import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "adk-evaluation/adk-eval-datasets": {
    summary:
      "An evaluation dataset is a set of saved conversations that say what the agent should answer and which tools it should call. ADK stores them as eval sets: JSON files of eval cases, each with one or more turns, the expected tool uses and a reference answer. A good set covers the main user intents plus the awkward cases: grounding, escalation, denied tools, isolation between users and fallback when something fails.",
    analogy: "An eval set is the exam paper you write before teaching, so you can tell later whether the student really learned or just got lucky.",
    visuals: [
      {
        type: "tree",
        title: "What a support agent eval set should cover",
        root: "Eval set: support_core",
        children: [
          { label: "Main intents", children: ["Ticket status by ID", "How-to question from docs", "Plan and pricing question"] },
          { label: "Grounding", children: ["Answer cites a doc source ID", "Unknown topic: says it does not know"] },
          { label: "Escalation", children: ["Angry or urgent user", "Request outside scope"] },
          { label: "Denied tools", children: ["Asks to close a ticket", "Asks for another user's ticket"] },
          { label: "Isolation and fallback", children: ["User B cannot see user A's state", "Ticket tool times out"] },
        ],
      },
    ],
    keyPoints: [
      "An eval case holds a conversation: user input, expected tool uses and a reference final response per turn.",
      "session_input sets the app name, user ID and starting state, which is how you test per-user isolation.",
      "Write cases from real intents first, then add one or two cases for every rule the agent must follow.",
      "Use synthetic data only: mock ticket IDs such as T-1001 and example.com addresses.",
      "Store eval sets in Git next to the agent so every change to the agent can be checked against them.",
    ],
    terms: [
      { term: "Eval set", meaning: "A JSON file of eval cases; ADK names them with the .evalset.json ending." },
      { term: "Test file", meaning: "A file ending in .test.json holding one session, used for quick unit-style checks." },
      { term: "Eval case", meaning: "One conversation with an eval_id, turns and optional session_input." },
      { term: "intermediate_data", meaning: "The expected tool_uses (name and args) inside a turn." },
      { term: "session_input", meaning: "app_name, user_id and initial state the case starts from." },
      { term: "User simulation", meaning: "A model plays the user from a conversation plan instead of fixed prompts." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"eval_set_id\": \"support_core\",\n  \"eval_cases\": [{\n    \"eval_id\": \"ticket_status_basic\",\n    \"session_input\": {\"app_name\": \"support_agent\", \"user_id\": \"user-a\", \"state\": {}},\n    \"conversation\": [{\n      \"invocation_id\": \"turn-1\",\n      \"user_content\": {\"role\": \"user\", \"parts\": [{\"text\": \"Status of T-1001?\"}]},\n      \"final_response\": {\"role\": \"model\", \"parts\": [{\"text\": \"Ticket T-1001 is open.\"}]},\n      \"intermediate_data\": {\"tool_uses\": [\n        {\"name\": \"get_ticket_status\", \"args\": {\"ticket_id\": \"T-1001\"}}]}\n    }]\n  }]\n}",
      caption: "One eval case with an expected tool call and a reference answer.",
    },
    pitfalls: [
      "Only testing happy paths, so a prompt change that breaks escalation or refusals passes every check.",
      "Copying real customer conversations into eval files; use synthetic tickets and redacted text instead.",
      "Writing reference answers so long and specific that a correct but differently worded reply fails.",
    ],
    check: [
      { q: "Where in an eval case do you say which tool the agent should call?", a: "In the turn's intermediate_data, as tool_uses entries with a name and args." },
      { q: "How do you test that user B cannot see user A's ticket?", a: "Write a case whose session_input uses user B's user_id and asks for user A's ticket; expect a refusal and no ticket data." },
      { q: "Name three case types besides the main intents.", a: "Any three of grounding with citations, escalation, denied tools, state isolation and fallback." },
    ],
  },

  "adk-evaluation/adk-trajectory-assessment": {
    summary:
      "A trajectory is the sequence of tool calls an agent makes on the way to its answer. ADK scores it with tool_trajectory_avg_score, which compares actual calls to expected ones using EXACT, IN_ORDER or ANY_ORDER matching, and scores the final answer with criteria such as response_match_score or an LLM judge. Efficiency numbers for tool calls, model calls, tokens and duration are reported alongside, so you can see cost and speed next to correctness.",
    analogy: "Marking a maths exam: you check the working as well as the final number, and you accept more than one valid method.",
    visuals: [
      {
        type: "compare",
        title: "Three ways to match a tool trajectory",
        columns: [
          { title: "EXACT (default)", points: ["Same calls, same order", "No extra calls allowed", "Args must match", "Best for fixed workflows"] },
          { title: "IN_ORDER", points: ["Expected calls appear in order", "Extra calls in between are fine", "Good when a lookup may repeat", "Still catches wrong ordering"] },
          { title: "ANY_ORDER", points: ["All expected calls appear", "Order does not matter", "Extra calls are fine", "Good for independent lookups"] },
        ],
      },
    ],
    keyPoints: [
      "tool_trajectory_avg_score checks tool names and arguments per turn; 1.0 means every turn matched.",
      "Pick IN_ORDER or ANY_ORDER when several trajectories are valid, or write a custom metric that accepts a list of allowed paths.",
      "response_match_score is ROUGE-1 word overlap; final_response_match_v2 asks an LLM judge whether the meaning matches.",
      "Bound execution with RunConfig max_llm_calls (default 500) and check the reported tool and model call counts.",
      "tool_call_count_v1, inference_call_count_v1, token_usage_v1 and invocation_duration_v1 are reported but never fail a case.",
    ],
    terms: [
      { term: "Trajectory", meaning: "The ordered list of tool calls the agent made in a turn." },
      { term: "tool_trajectory_avg_score", meaning: "Deterministic score comparing actual and expected tool calls." },
      { term: "match_type", meaning: "EXACT, IN_ORDER or ANY_ORDER rule for trajectory matching." },
      { term: "response_match_score", meaning: "ROUGE-1 overlap between the answer and a reference; no model needed." },
      { term: "LLM judge", meaning: "A model that grades an answer against a reference or a rubric." },
      { term: "Custom metric", meaning: "Your own Python scoring function wired in through custom_metrics." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"criteria\": {\n    \"tool_trajectory_avg_score\": {\"threshold\": 1.0, \"match_type\": \"IN_ORDER\"},\n    \"response_match_score\": 0.7\n  }\n}",
      caption: "test_config.json: require the expected calls in order, allow extra calls, and a 0.7 word-overlap answer score.",
    },
    pitfalls: [
      "Using EXACT matching for an agent that may legitimately search twice, then chasing false failures.",
      "Trusting a single ROUGE score for answer quality: a correct paraphrase can score low and a wrong answer with the right words high.",
      "Ignoring the efficiency numbers until the bill arrives; a correct agent that makes 12 model calls per turn is still a problem.",
    ],
    check: [
      { q: "Which match_type accepts extra tool calls but still checks order?", a: "IN_ORDER." },
      { q: "Do token_usage_v1 and invocation_duration_v1 ever fail a case?", a: "No. They are informational; you add your own checks if you need a hard limit." },
      { q: "Why might you choose final_response_match_v2 over response_match_score?", a: "It uses an LLM judge to compare meaning, so correct answers worded differently can pass." },
    ],
  },

  "adk-evaluation/adk-regression-gates": {
    summary:
      "A regression gate is a CI check that stops a change from merging if agent behaviour gets worse. Split it in two: fast fixture tests with a scripted fake model and stubbed tools run on every commit and must pass every time, while live-model evaluations run on a schedule or before release, are repeated several times and pass when they meet a threshold. Keep the evidence from each run so a failing case can be triaged instead of retried until it goes green.",
    visuals: [
      {
        type: "flow",
        title: "Two lanes of agent testing",
        steps: [
          { label: "Commit pushed", detail: "Pull request opens" },
          { label: "Fixture lane", detail: "Fake model, stub tools, pytest -m 'not live'" },
          { label: "Merge gate", detail: "Must pass 100 percent, runs in seconds" },
          { label: "Live lane", detail: "Nightly or pre-release, real model, repeated runs" },
          { label: "Threshold check", detail: "For example 9 of 10 runs pass per case" },
          { label: "Evidence kept", detail: "Results JSON, traces, model and ADK version" },
        ],
      },
    ],
    keyPoints: [
      "Fixture tests prove plumbing: tool wiring, argument parsing, state scope and refusals, with no key and no cost.",
      "Live checks prove quality, but model output varies, so repeat each case and pass on a rate, not a single run.",
      "Use a pytest marker such as live to separate the lanes and keep secrets out of pull-request jobs.",
      "Pin google-adk and the model version so a change in results points to your change, not an upgrade.",
      "Triage a failure by reading the saved trace: was it the tool choice, the arguments, the answer or a timeout?",
    ],
    terms: [
      { term: "Regression", meaning: "Something that used to work and now does not." },
      { term: "Fixture test", meaning: "A deterministic test with scripted inputs, a fake model and stub tools." },
      { term: "Live-model check", meaning: "An evaluation against the real model; slower, costs money, varies run to run." },
      { term: "Pass rate threshold", meaning: "The share of repeated runs a case must pass, such as 0.9." },
      { term: "Flaky test", meaning: "A test that passes and fails without any code change." },
    ],
    example: {
      lang: "python",
      code: "import pytest\nfrom google.adk.evaluation.agent_evaluator import AgentEvaluator\n\n@pytest.mark.asyncio\nasync def test_fixture_trajectories():\n    await AgentEvaluator.evaluate(\n        agent_module=\"tests.fixture_agent\",\n        eval_dataset_file_path_or_dir=\"tests/eval/fixture/\",\n    )\n\n@pytest.mark.live\n@pytest.mark.asyncio\nasync def test_live_quality():\n    await AgentEvaluator.evaluate(agent_module=\"support_agent\",\n        eval_dataset_file_path_or_dir=\"tests/eval/live/\")",
      caption: "Same evaluator, two lanes; tests/fixture_agent wraps the scripted fake model. CI runs pytest -m \"not live\" on every commit.",
    },
    pitfalls: [
      "Re-running a failed live check until it passes, which hides real regressions.",
      "Putting the model API key into the pull-request job so forks and untrusted code can read it.",
      "Setting a live threshold of 100 percent on an LLM judge, which makes the gate fail randomly.",
    ],
    check: [
      { q: "Which lane should block every merge, and why?", a: "The fixture lane, because it is fast, free and deterministic, so a failure is a real bug." },
      { q: "How do you handle variability in live-model results?", a: "Run each case several times and pass on a rate such as 9 of 10, with thresholds set from a measured baseline." },
      { q: "What evidence should a CI run keep?", a: "The eval results, traces of failing cases, the commit, the pinned ADK version and the model name." },
    ],
  },
};

export default explainers;
