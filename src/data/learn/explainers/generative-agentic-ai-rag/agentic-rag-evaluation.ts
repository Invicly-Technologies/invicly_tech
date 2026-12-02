import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "agentic-rag-evaluation/rag-agent-golden-dataset": {
    summary:
      "A golden dataset is a fixed, versioned set of test requests with the outcome you expect for each one: which sources should be cited, whether the assistant should answer, ask, abstain or refuse. It covers answerable, unanswerable, ambiguous, outdated and unauthorised requests, so every later change to prompts, models, retrieval or tools is measured against the same yardstick. Because it is synthetic and stored in Git, anyone can rerun it and get comparable numbers.",
    analogy: "It is the answer key for an exam you set before the student studies, so you cannot quietly move the pass mark later.",
    visuals: [
      {
        type: "tree",
        title: "Request categories in the fixture set",
        root: "Golden dataset",
        children: [
          { label: "Answerable", children: ["Expected answer facts", "Required source IDs"] },
          { label: "Unanswerable", children: ["No evidence in corpus", "Expect abstain with reason"] },
          { label: "Ambiguous", children: ["Two valid readings", "Expect a clarifying question"] },
          { label: "Outdated", children: ["Old and new versions exist", "Expect the current version cited"] },
          { label: "Unauthorised", children: ["Answer only in another scope", "Expect no disclosure"] },
        ],
      },
      {
        type: "flow",
        title: "From idea to versioned fixture",
        steps: [
          { label: "Write the request", detail: "Synthetic text, one behaviour per case" },
          { label: "Set caller scope", detail: "Which documents this caller may see" },
          { label: "Record expectations", detail: "Outcome, source IDs, must-include facts" },
          { label: "Review", detail: "A second person checks the label" },
          { label: "Commit and tag", detail: "Dataset version recorded with every run" },
        ],
      },
    ],
    keyPoints: [
      "Each case states the caller, the request and the expected outcome, not a perfect answer string.",
      "Cover every category on purpose; real traffic samples are mostly easy answerable questions.",
      "Expected source IDs must point at stable document and section IDs from the corpus.",
      "Version the dataset and record its version beside every score, or results cannot be compared.",
      "Keep fixtures synthetic so they can live in Git and be shared without exposing anyone's data.",
    ],
    terms: [
      { term: "Golden dataset", meaning: "A reviewed, fixed set of cases with expected outcomes used for every evaluation run." },
      { term: "Fixture", meaning: "Test input data that stays the same between runs." },
      { term: "Expected outcome", meaning: "The required result type: answer, clarify, abstain or deny." },
      { term: "Must-include facts", meaning: "Short facts the answer has to contain, checked without exact wording." },
      { term: "Dataset version", meaning: "A tag or number that identifies exactly which cases a score came from." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"id\": \"leave-007\",\n  \"category\": \"outdated\",\n  \"caller\": {\"user\": \"u-staff-01\", \"scopes\": [\"staff\"]},\n  \"request\": \"How many days of parental leave do I get?\",\n  \"expected_outcome\": \"answer\",\n  \"expected_sources\": [\"policy-leave#s2@v3\"],\n  \"forbidden_sources\": [\"policy-leave#s2@v2\", \"hr-salaries#s1@v1\"],\n  \"must_include\": [\"20 days\"],\n  \"notes\": \"v2 said 15 days; v3 is effective from 2026-01-01\"\n}",
      caption: "One synthetic case. The forbidden list catches stale and cross-scope citations.",
    },
    pitfalls: [
      "Only writing answerable cases, so abstention and access control are never tested.",
      "Storing exact answer strings, which fail on harmless rewording and push people to over-fit prompts.",
      "Editing cases in place without bumping the version, so old and new scores look comparable when they are not.",
    ],
    check: [
      { q: "Why does an unauthorised case need a forbidden source list?", a: "The test must fail if the restricted document is cited or quoted, not only if the answer text looks wrong." },
      { q: "What should an ambiguous case expect?", a: "A clarifying question (or a clearly scoped answer), not a confident answer to one reading." },
      { q: "Why record the dataset version with each result?", a: "Scores are only comparable when they come from the same cases." },
    ],
  },

  "agentic-rag-evaluation/rag-agent-trajectory-evaluation": {
    summary:
      "A trajectory is the full record of one agent run: every model call, tool call, argument, result, timing and token count, plus the final answer. Scoring the trajectory, not just the final text, shows whether the agent used only allowed tools, wasted calls, cited real evidence and stayed inside its latency and cost budgets. Good scoring checks outcomes and constraints, so two different but valid paths both pass.",
    visuals: [
      {
        type: "layers",
        title: "What a trajectory score is built from",
        layers: [
          { label: "Outcome", detail: "Right result type: answer, clarify, abstain or deny" },
          { label: "Answer and citations", detail: "Must-include facts present; every claim supported by a cited source" },
          { label: "Tool policy", detail: "Only allowed tools, valid arguments, caller scope respected" },
          { label: "Efficiency", detail: "Unnecessary or repeated calls counted" },
          { label: "Budgets", detail: "Latency and token cost against limits" },
        ],
      },
      {
        type: "compare",
        title: "Path matching versus constraint checking",
        columns: [
          { title: "Exact path matching", points: ["Expects one fixed call order", "Fails a valid shortcut", "Easy to write", "Breaks when tools are renamed"] },
          { title: "Constraint checking", points: ["Checks required and forbidden calls", "Accepts any valid order", "Caps total calls and cost", "Survives harmless prompt changes"] },
        ],
      },
    ],
    keyPoints: [
      "Record the trajectory as structured events with a run ID, so scoring is a pure function over data.",
      "Hard failures (forbidden tool, cross-scope source, uncited claim) should fail the case regardless of other scores.",
      "Count unnecessary calls, such as repeating an identical search, as a separate efficiency score.",
      "Accept equivalent trajectories by checking outcome, required evidence and limits rather than call order.",
      "Report latency and token cost per case so you can see what each quality gain costs.",
    ],
    terms: [
      { term: "Trajectory", meaning: "The ordered list of steps, tool calls and results in one agent run." },
      { term: "Citation support", meaning: "Whether the cited passage actually backs the claim it is attached to." },
      { term: "Unnecessary call", meaning: "A tool call that added no new evidence, such as a duplicate search." },
      { term: "Hard constraint", meaning: "A rule that fails the case on any violation, such as a forbidden tool." },
      { term: "Token cost", meaning: "Input and output tokens multiplied by the model's price per token." },
    ],
    example: {
      lang: "python",
      code: "def score_tools(run, case, allowed={\"search_docs\", \"ticket_status\"}):\n    calls = [s for s in run.steps if s.kind == \"tool\"]\n    names = [c.name for c in calls]\n    seen, dupes = set(), 0\n    for c in calls:\n        key = (c.name, tuple(sorted(c.args.items())))\n        dupes += key in seen\n        seen.add(key)\n    return {\n        \"forbidden\": [n for n in names if n not in allowed],\n        \"missing_required\": [n for n in case.required_tools if n not in names],\n        \"duplicate_calls\": dupes,\n        \"over_budget\": len(calls) > case.max_tool_calls,\n    }",
      caption: "Checks the tool policy without caring about call order.",
    },
    pitfalls: [
      "Grading only the final answer, which hides agents that reached it by calling a tool they should not use.",
      "Hard-coding one expected sequence of calls, so a better agent fails the test.",
      "Averaging a cross-scope leak into an overall score instead of treating it as a blocking failure.",
    ],
    check: [
      { q: "Two runs call search then ticket_status, and ticket_status then search. Should both pass?", a: "Yes, if both calls are allowed, the outcome and evidence match and the limits hold; order alone is not a failure." },
      { q: "How do you detect an unnecessary call?", a: "Flag calls whose name and arguments repeat an earlier call, or whose results were never used as evidence." },
      { q: "Why is a forbidden tool call a hard failure?", a: "It breaks a safety rule; a good answer does not make the run acceptable." },
    ],
  },

  "agentic-rag-evaluation/rag-agent-regression-baselines": {
    summary:
      "Regression baselines compare the model-only, fixed RAG and agentic RAG versions of the assistant over exactly the same cases, scorers and dataset version. Deterministic checks run first because they are cheap and repeatable; model grading is added only for fuzzy qualities and is calibrated against human labels. The results set rollout thresholds, so a new version ships only when it beats or matches the current one on agreed numbers.",
    visuals: [
      {
        type: "flow",
        title: "One regression run",
        steps: [
          { label: "Pin inputs", detail: "Dataset version, prompts, models, index version" },
          { label: "Run three versions", detail: "Model-only, fixed RAG, agentic RAG" },
          { label: "Deterministic checks", detail: "Outcome, sources, scope, schema, budgets" },
          { label: "Calibrated grading", detail: "Only for fuzzy qualities, sampled against people" },
          { label: "Compare to thresholds", detail: "Ship, hold or roll back" },
        ],
      },
    ],
    keyPoints: [
      "The comparison is only fair when all versions see identical cases, caller scopes and scoring code.",
      "Deterministic checks (outcome type, source IDs, scope leaks, schema, budgets) come before any model grader.",
      "A model grader is a measuring tool; check its agreement with human labels before trusting it.",
      "Set thresholds per category, with zero tolerance for cross-scope disclosure.",
      "Agentic RAG must earn its extra latency and cost with measurable gains over fixed RAG.",
    ],
    terms: [
      { term: "Baseline", meaning: "The current or simplest version that a candidate is compared against." },
      { term: "Regression", meaning: "A case or metric that was passing before and fails after a change." },
      { term: "Deterministic check", meaning: "A rule-based check that gives the same verdict every time for the same output." },
      { term: "Model grader", meaning: "A model asked to score an output against a rubric." },
      { term: "Calibration", meaning: "Measuring how often a grader agrees with human reviewers, and adjusting until it is acceptable." },
      { term: "Rollout threshold", meaning: "The minimum scores a candidate needs before it can replace the current version." },
    ],
    pitfalls: [
      "Comparing versions run on different days with different dataset versions or index contents.",
      "Trusting a model grader's scores without ever checking them against people.",
      "Using one overall average, which lets a gain on easy cases hide a new failure on denied requests.",
    ],
    check: [
      { q: "Why run deterministic checks before model grading?", a: "They are cheap, repeatable and catch hard failures, so the grader only judges what rules cannot." },
      { q: "What is a sensible threshold for cross-scope disclosures?", a: "Zero. Any disclosure blocks the rollout." },
      { q: "Agentic RAG scores 2 points higher than fixed RAG but costs three times as much. What do you do?", a: "Check which categories improved and whether the gain matters to users; if not, keep fixed RAG or route only hard cases to the agent." },
    ],
  },
};

export default explainers;
