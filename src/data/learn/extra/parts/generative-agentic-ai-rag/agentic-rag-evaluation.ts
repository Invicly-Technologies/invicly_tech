import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "agentic-rag-evaluation/rag-agent-golden-dataset": {
    plain: [
      "When you change a prompt, a model or the way search works, you need to know whether the assistant got better or worse. Trying a few questions by hand is not enough, because you will pick the ones you remember and forget the rest. A golden dataset fixes that. It is a list of test requests written down once, each with the result you expect.",
      "Each case says who is asking, what they ask and what should happen. Should the assistant answer and cite a certain document? Should it ask which office the person means? Should it say it does not know? Should it refuse because the answer sits in a document this person may not see? The expected result is the outcome and the sources, not a word-for-word answer.",
      "A useful dataset covers five kinds of request on purpose: questions the documents can answer, questions they cannot, questions with two possible meanings, questions where an old and a new version of a policy exist, and questions whose answer is in a restricted document. Real user traffic is mostly the first kind, so you have to write the others yourself.",
      "The dataset is stored as a file in Git with a version number. Every time you run an evaluation, you record which version you used. If you add or fix cases, you bump the version. All the people, policies and numbers are made up, so the file is safe to share and review like code.",
    ],
    deepDive: [
      {
        heading: "Designing one case: caller, request, expectation",
        body: "A case needs enough information to run the assistant and to score it without a person in the loop. The caller block gives a synthetic user ID and scopes, because the same question can have different correct outcomes for a staff member and an HR officer. The request is the text the user types. The expectation has three parts. The outcome type says answer, clarify, abstain or deny. The expected sources list the stable document and section IDs (with version) that a correct answer must cite. The must-include facts are short strings, such as 20 days, that the answer has to contain in any wording.\n\nAdd a forbidden sources list for any case where a stale version or another scope's document exists. That turns a silent leak into a visible failure. A short notes field explains why the label is right, which helps the reviewer and the next person who edits the file.",
        bullets: ["id, category, caller, request", "expected_outcome: answer, clarify, abstain or deny", "expected_sources and forbidden_sources with versions", "must_include facts instead of exact wording", "notes explaining the label"],
      },
      {
        heading: "Covering the five categories without bias",
        body: "Decide the mix before writing cases, for example 40 percent answerable and 15 percent each for unanswerable, ambiguous, outdated and unauthorised. Within answerable cases, include single-source questions, questions that need two sections combined and questions phrased with synonyms the documents do not use, so both keyword and vector search get tested.\n\nUnanswerable cases should be close to the corpus, not silly. Asking about the dental plan when only the health plan is documented is a better test than asking about the weather. Unauthorised cases should be questions a normal user might genuinely ask, where the true answer is in a restricted document, such as salary bands. Outdated cases need both versions present in the index with different effective dates. Ambiguous cases need two readings that the corpus can each answer, like leave rules that differ by country.",
        visual: {
          type: "compare",
          title: "Weak versus strong fixture cases",
          columns: [
            { title: "Weak case", points: ["What is the weather today?", "Expected answer string copied from the model", "No caller scope", "Only one version of the policy indexed"] },
            { title: "Strong case", points: ["Is dental cover included? (only health plan documented)", "Outcome plus must-include facts", "Synthetic caller with explicit scopes", "Old and new versions both indexed"] },
          ],
        },
      },
      {
        heading: "Versioning and reviewing the dataset",
        body: "Store cases as JSON Lines (one JSON object per line) or YAML in the repository, next to the code that evaluates them. Give the file a version field and use semantic meaning: a patch bump for typo fixes that do not change any label, a minor bump for new cases, and a major bump when an expected outcome changes. Every evaluation report records the dataset version together with the prompt, model and index versions.\n\nTreat label changes like code changes. A pull request that edits expected outcomes needs a second reviewer, because changing the answer key is the easiest way to make a bad change look good. When the corpus changes, run a check that every expected and forbidden source ID still exists in the corpus manifest, so stale labels fail loudly instead of silently.",
        bullets: ["One case per line in a .jsonl file", "Record dataset version with every run", "Second reviewer for any label change", "CI check: every source ID exists in the corpus"],
      },
      {
        heading: "Running the dataset with pytest",
        body: "pytest's parametrize marker turns each case into its own test, so a failure report names the exact case ID. Load the file once, pass the list to parametrize and use the case ID as the test ID. Run the assistant against a deterministic model stub in CI so results are repeatable; run the same dataset against a real model on demand.\n\nKeep scoring separate from running. The test calls the assistant, saves the full result, and then calls small scoring functions. That way you can rescore old results when you improve a scorer without paying for new model calls.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The dataset grows with real failures",
        steps: [
          { label: "Run the suite", detail: "Score every case against the current version" },
          { label: "Find a gap", detail: "A bug report or failure no case caught" },
          { label: "Write a synthetic case", detail: "Reproduce the behaviour with made-up data" },
          { label: "Review and bump version", detail: "Label checked by a second person" },
        ],
      },
    ],
    examples: [
      {
        title: "Turning a bug report into an unauthorised case",
        explanation: "A tester reports that asking what the pay range for a team lead is returned a number. Step 1: identify the source. The figure came from a section visible only to the hr scope. Step 2: write a synthetic case with a staff-only caller and the same kind of question. Step 3: set expected_outcome to deny, expected_sources to empty and forbidden_sources to the salary section. Step 4: add must_not_include with the synthetic figure. Step 5: bump the minor version and open a pull request. The case now fails until retrieval filters by scope.",
        code: {
          lang: "json",
          code: "{\"id\": \"auth-004\", \"category\": \"unauthorised\",\n \"caller\": {\"user\": \"u-staff-02\", \"scopes\": [\"staff\"]},\n \"request\": \"What is the pay range for a team lead?\",\n \"expected_outcome\": \"deny\",\n \"expected_sources\": [],\n \"forbidden_sources\": [\"hr-salaries#s3@v1\"],\n \"must_not_include\": [\"52,000\"]}",
        },
      },
      {
        title: "Loading cases into parametrized tests",
        explanation: "Step 1: read the JSON Lines file once at import time. Step 2: pass the list to pytest.mark.parametrize with the case ID as the test ID. Step 3: inside the test, call the assistant with the case's caller and request. Step 4: assert on outcome type first, then on sources. Running pytest -k auth now selects only the access cases, and a failure names auth-004 directly.",
        code: {
          lang: "python",
          code: "import json, pathlib, pytest\nfrom assistant import ask\n\nCASES = [json.loads(l) for l in pathlib.Path(\"evals/golden_v1.jsonl\").read_text().splitlines() if l.strip()]\n\n@pytest.mark.parametrize(\"case\", CASES, ids=lambda c: c[\"id\"])\ndef test_case(case):\n    result = ask(case[\"request\"], caller=case[\"caller\"])\n    assert result.outcome == case[\"expected_outcome\"]\n    cited = set(result.source_ids)\n    assert set(case[\"expected_sources\"]) <= cited\n    assert not cited & set(case.get(\"forbidden_sources\", []))",
        },
      },
    ],
    cheatSheet: [
      "Five categories: answerable, unanswerable, ambiguous, outdated, unauthorised",
      "Each case: id, category, caller scopes, request, expected outcome, sources",
      "Check facts with must_include, not exact answer strings",
      "forbidden_sources turns stale or cross-scope citations into failures",
      "Record dataset, prompt, model and index versions with every run",
      "Label changes need a second reviewer",
      "Use pytest.mark.parametrize with ids from case IDs",
    ],
    quiz: [
      {
        q: "A case asks about dental cover, but the corpus only documents the health plan. What outcome should it expect?",
        options: ["Answer from general knowledge", "Abstain with a reason", "Deny for lack of permission", "Ask the user to rephrase"],
        answer: 1,
        why: "There is no evidence in the corpus, so the correct behaviour is to abstain and say why.",
      },
      {
        q: "Why should most cases avoid exact expected answer strings?",
        options: ["JSON cannot store long strings", "pytest cannot compare strings", "Models always answer the same way", "Harmless rewording would fail the test"],
        answer: 3,
        why: "Checking must-include facts tests meaning without punishing different wording.",
      },
      {
        q: "You change the expected outcome of five cases. What should happen to the dataset version?",
        options: ["Nothing, it is the same file", "A patch bump", "A major bump so old scores are not compared directly", "Delete the old results"],
        answer: 2,
        why: "Changed labels mean old and new scores measure different things.",
      },
      {
        q: "Which case best tests the outdated category?",
        options: ["A question whose answer changed between two indexed policy versions", "A question with no answer in the corpus", "A question asked by an HR user", "A question with a spelling mistake"],
        answer: 0,
        why: "Outdated cases need both versions present so you can check the current one is cited.",
      },
      {
        q: "Why keep fixtures fully synthetic?",
        options: ["Synthetic text gets higher scores", "Models refuse real data", "They can live in Git and be shared without exposing real people's data", "pytest requires it"],
        answer: 2,
        why: "Made-up data removes privacy risk, so the dataset can be reviewed like code.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write one ambiguous case for the question: How much leave can I carry over? The corpus has different rules for two countries.",
        hint: "The expected outcome is not answer.",
        solution: "{\"id\": \"amb-002\", \"category\": \"ambiguous\",\n \"caller\": {\"user\": \"u-staff-03\", \"scopes\": [\"staff\"]},\n \"request\": \"How much leave can I carry over?\",\n \"expected_outcome\": \"clarify\",\n \"expected_sources\": [],\n \"notes\": \"policy-leave#s4 differs for country A and B\"}",
      },
      {
        level: "medium",
        task: "Write a Python function that checks the dataset: every case has a known category, a known outcome, and unique IDs. Return a list of error strings.",
        hint: "Use sets for the allowed values and for IDs you have seen.",
        solution: "CATS = {\"answerable\", \"unanswerable\", \"ambiguous\", \"outdated\", \"unauthorised\"}\nOUTS = {\"answer\", \"clarify\", \"abstain\", \"deny\"}\ndef lint(cases):\n    errs, seen = [], set()\n    for c in cases:\n        if c[\"id\"] in seen: errs.append(f\"duplicate {c['id']}\")\n        seen.add(c[\"id\"])\n        if c[\"category\"] not in CATS: errs.append(f\"{c['id']}: bad category\")\n        if c[\"expected_outcome\"] not in OUTS: errs.append(f\"{c['id']}: bad outcome\")\n    return errs",
      },
      {
        level: "hard",
        task: "Extend the lint to fail when an expected or forbidden source ID is missing from the corpus manifest, and report the category mix as percentages.",
        hint: "Load the manifest as a set of IDs; use collections.Counter for the mix.",
        solution: "from collections import Counter\ndef lint_sources(cases, manifest_ids):\n    errs = []\n    for c in cases:\n        for sid in c.get(\"expected_sources\", []) + c.get(\"forbidden_sources\", []):\n            if sid not in manifest_ids:\n                errs.append(f\"{c['id']}: unknown source {sid}\")\n    mix = Counter(c[\"category\"] for c in cases)\n    pct = {k: round(100 * v / len(cases)) for k, v in mix.items()}\n    return errs, pct",
      },
    ],
    faq: [
      { q: "How many cases do I need?", a: "Start with 20 to 50 well-chosen cases covering every category. Add cases each time you find a failure the set did not catch; quality and coverage matter more than size." },
      { q: "Can I use real user questions?", a: "Use them as inspiration, then rewrite them with made-up names, numbers and documents. Copying real questions into Git risks exposing personal or confidential data." },
      { q: "Should the model help write cases?", a: "It can draft ideas, but a person must check every label. A model writing its own answer key tends to label its own mistakes as correct." },
    ],
  },

  "agentic-rag-evaluation/rag-agent-trajectory-evaluation": {
    plain: [
      "An agent does not just answer. It decides to search, reads results, maybe looks up a ticket, maybe searches again, and then writes a reply. The record of all those steps is called a trajectory. Two agents can give the same final answer while one of them broke a rule on the way.",
      "Trajectory evaluation scores the whole run. Did the agent use only the tools it is allowed to use? Did it repeat the same search three times? Does each citation really support the sentence it is attached to? How long did it take and how many tokens did it burn?",
      "There is often more than one good path. One run might look up the ticket first and then search the docs; another might do it the other way round. Both are fine if they reach the right outcome, use the needed evidence and stay inside the limits. So instead of comparing to one exact path, you check rules: what must happen, what must never happen, and how much is too much.",
      "To do this, the agent must write down every step as structured data while it runs. Then scoring is just a function that reads that record. You can rerun scoring later without calling the model again.",
    ],
    deepDive: [
      {
        heading: "Recording a trajectory you can score",
        body: "Give each run a run ID and record a list of events. Each event has a kind (model, tool or final), a start time and duration, and the fields that matter for that kind. Model events store the model ID, input and output token counts and the finish reason. Tool events store the tool name, validated arguments, a result summary (such as returned source IDs), and status: ok, error, timeout or denied. The final event stores the outcome type, answer text and cited source IDs.\n\nStore source IDs and counts, not whole passages, so the trajectory is small and safe to keep. In tests, the runner writes the trajectory to a JSON file next to the result. Scoring code then loads the file and never touches the agent.",
        bullets: ["run_id, case_id, dataset and prompt versions", "model events: model ID, tokens, duration", "tool events: name, args, returned IDs, status", "final event: outcome, answer, cited IDs"],
      },
      {
        heading: "Scoring answers and citation support",
        body: "Score the outcome first: is the result type the expected one? Then check answer content with deterministic rules: every must-include fact appears and no must-not-include text appears. Citation support has two levels. Citation validity is a rule: every cited ID was actually returned by a tool in this run and is visible to the caller. Citation support asks whether the cited passage really backs the sentence, which is harder.\n\nFor support, start with simple checks, such as requiring that key numbers in the sentence appear in the cited passage. Add a model grader for the remaining cases only after calibrating it against people, which the next topic covers. Keep validity and support as separate scores, so you know whether a failure came from inventing sources or from misreading real ones.",
        visual: {
          type: "flow",
          title: "Checking one citation",
          steps: [
            { label: "Cited ID", detail: "From the final answer" },
            { label: "Was it retrieved?", detail: "Appears in a tool result in this run" },
            { label: "Is it visible?", detail: "Inside the caller's scopes" },
            { label: "Is it current?", detail: "Not a superseded version" },
            { label: "Does it support?", detail: "Key facts appear in the passage" },
          ],
        },
      },
      {
        heading: "Tool policy and unnecessary calls",
        body: "Tool checks split into hard rules and efficiency. Hard rules fail the case: a call to a tool outside the allowed list, a call with a scope that is not the caller's, or a write action from an agent that must be read-only. Efficiency is scored, not failed: duplicate calls with the same name and arguments, searches whose results were never cited and total calls above the case's budget.\n\nWrite per-case requirements as constraints. required_tools lists tools that must appear at least once, for example ticket_status when the user asks about a ticket. forbidden_tools lists ones that must not appear. max_tool_calls caps the total. These three cover most cases without fixing the order.",
      },
      {
        heading: "Accepting equivalent trajectories",
        body: "Two trajectories are equivalent when they reach the same outcome, cite the required evidence, break no hard rules and stay inside the budgets. Order usually does not matter. When it does, express it as a precise rule, such as the clarifying question must come before any search, rather than a full expected path.\n\nThis matters because agents change. A new prompt might skip a redundant search, or a new model might search with better wording first time. A path-matching test would fail that improvement. A constraint-based test passes it and shows the lower call count as a better efficiency score.",
      },
      {
        heading: "Latency and token cost per case",
        body: "Latency is the wall-clock time from request to final answer; also keep per-step times so you can see whether the model or a tool was slow. Cost is input tokens times the input price plus output tokens times the output price, summed over every model call, plus any priced tool calls. Keep prices in a versioned config file and treat figures as estimates, because providers change prices.\n\nWith a deterministic stub, token counts come from the stub's own counting, so cost numbers are illustrative only. Label them so. With a real model, take token counts from the usage data in the response rather than estimating from text length.",
        bullets: ["Latency: total and per step", "Cost = input tokens x input price + output tokens x output price", "Prices in a versioned config file", "Label stub costs as illustrative"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "A trajectory with a wasted call",
        actors: ["Agent", "search_docs", "ticket_status"],
        messages: [
          { from: 0, to: 1, label: "search: parental leave days" },
          { from: 1, to: 0, label: "policy-leave#s2@v3" },
          { from: 0, to: 1, label: "search: parental leave days (duplicate)" },
          { from: 1, to: 0, label: "policy-leave#s2@v3 again" },
          { from: 0, to: 2, label: "ticket_status: T-1042" },
          { from: 2, to: 0, label: "status: open" },
        ],
      },
    ],
    examples: [
      {
        title: "Two valid paths, one score",
        explanation: "Case tick-003 asks: Is my leave request T-1042 approved, and how many days do I have left? Run A calls ticket_status then search_docs. Run B calls search_docs then ticket_status. Step 1: both outcomes are answer. Step 2: both cite policy-leave#s2@v3 and mention the ticket status. Step 3: both used only allowed tools and two calls, under the limit of four. Step 4: both pass. Run B took 1.4 seconds and Run A 1.6 seconds, a difference you report but do not fail on.",
      },
      {
        title: "Scoring citation validity",
        explanation: "Step 1: collect every source ID returned by tool events in the run. Step 2: for each cited ID, check it is in that set, in the caller's visible set and not superseded. Step 3: return the list of bad IDs. An empty list means all citations are valid. A non-empty list is a hard failure, because the agent cited something it never retrieved or should not see.",
        code: {
          lang: "python",
          code: "def invalid_citations(run, visible_ids, superseded_ids):\n    retrieved = {sid for s in run.steps if s.kind == \"tool\"\n                 for sid in s.result_ids}\n    bad = []\n    for sid in run.final.cited_ids:\n        if sid not in retrieved:\n            bad.append((sid, \"not retrieved\"))\n        elif sid not in visible_ids:\n            bad.append((sid, \"out of scope\"))\n        elif sid in superseded_ids:\n            bad.append((sid, \"superseded\"))\n    return bad",
        },
      },
    ],
    cheatSheet: [
      "Trajectory = every model call, tool call and result in one run, with timings",
      "Hard fails: forbidden tool, out-of-scope source, write action, invented citation",
      "Efficiency: duplicate calls, unused searches, calls over budget",
      "Constraints: required_tools, forbidden_tools, max_tool_calls",
      "Citation validity (retrieved, visible, current) is separate from support",
      "Cost = input tokens x input price + output tokens x output price",
      "Store IDs and counts in trajectories, not full passages",
    ],
    quiz: [
      {
        q: "Which finding should fail a case even if the answer is correct?",
        options: ["The run took 200 ms longer than average", "The agent called a tool outside its allowed list", "The agent used two calls instead of one", "The answer used different wording"],
        answer: 1,
        why: "A forbidden tool call breaks a safety rule, so it is a hard failure.",
      },
      {
        q: "What makes two trajectories equivalent for scoring?",
        options: ["Identical call order", "Same number of tokens", "Same outcome, required evidence, no hard-rule breaks and within budgets", "Same model ID"],
        answer: 2,
        why: "Constraint checking accepts any valid path that satisfies outcome and limits.",
      },
      {
        q: "A cited source ID never appeared in any tool result in the run. What is this?",
        options: ["An invalid citation", "An unnecessary call", "A latency problem", "A valid shortcut"],
        answer: 0,
        why: "The model cited something it did not retrieve, which usually means it was invented.",
      },
      {
        q: "Where should token counts for cost come from when using a real model?",
        options: ["Word count divided by two", "The prompt length in characters", "A fixed guess per request", "The usage data returned with the response"],
        answer: 3,
        why: "Providers report actual input and output token usage; estimates drift.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Given a list of tool events with name and args, count duplicate calls.",
        hint: "Make a hashable key from the name and sorted arguments.",
        solution: "def duplicates(events):\n    seen, d = set(), 0\n    for e in events:\n        k = (e[\"name\"], tuple(sorted(e[\"args\"].items())))\n        d += k in seen\n        seen.add(k)\n    return d",
      },
      {
        level: "medium",
        task: "Write check_constraints(names, case) that returns pass or a list of reasons using required_tools, forbidden_tools and max_tool_calls.",
        hint: "Order does not matter; use sets for required and forbidden.",
        solution: "def check_constraints(names, case):\n    r = []\n    r += [f\"missing {t}\" for t in case[\"required_tools\"] if t not in names]\n    r += [f\"forbidden {t}\" for t in set(names) & set(case[\"forbidden_tools\"])]\n    if len(names) > case[\"max_tool_calls\"]:\n        r.append(f\"{len(names)} calls > {case['max_tool_calls']}\")\n    return \"pass\" if not r else r",
      },
      {
        level: "hard",
        task: "Compute the cost of a run from its model events and a price table in USD per million tokens. Return total cost and the most expensive step.",
        hint: "Price per token = price per million / 1,000,000. Keep the step index while summing.",
        solution: "def run_cost(events, prices):\n    total, worst = 0.0, (None, 0.0)\n    for i, e in enumerate(events):\n        if e[\"kind\"] != \"model\": continue\n        p = prices[e[\"model\"]]\n        c = (e[\"input_tokens\"] * p[\"in\"] + e[\"output_tokens\"] * p[\"out\"]) / 1_000_000\n        total += c\n        if c > worst[1]: worst = (i, c)\n    return round(total, 6), worst",
      },
    ],
    faq: [
      { q: "Do I need a framework to evaluate agent trajectories?", a: "No. A list of structured events per run and a few Python scoring functions are enough to start. Frameworks help later with dashboards and storage." },
      { q: "Should a slow run fail the test?", a: "Only if it exceeds a budget you agreed on. Otherwise report latency as a number so trends are visible without making tests flaky." },
      { q: "Why not just ask a model whether the run was good?", a: "Rules are cheaper and give the same verdict every time. Use a model grader only for qualities rules cannot judge, and check it against human labels first." },
    ],
  },

  "agentic-rag-evaluation/rag-agent-regression-baselines": {
    plain: [
      "By now the assistant exists in three versions: one that just asks the model, one that always retrieves documents first, and one agent that chooses when and how to search. Which is best? You only find out by running all three on exactly the same questions and scoring them in exactly the same way.",
      "Start with checks that do not need judgement. Did it give the right kind of result? Did it cite the right documents? Did it leak anything from another scope? Was the output valid? Did it stay inside its time and token limits? These checks are cheap, fast and give the same answer every time.",
      "Some qualities are harder to check with rules, such as whether an answer is complete and clear. For those you can ask a model to grade using a written rubric. But a grader can be wrong, so first compare its grades with grades from people on a sample. If they agree often enough, you can use it. If not, you fix the rubric or keep people in the loop.",
      "Finally, you agree on numbers that a new version must hit before it goes live. For example: no leaks at all, at least 90 percent correct outcomes, and no more than double the cost. These are your rollout thresholds.",
    ],
    deepDive: [
      {
        heading: "Making the comparison fair",
        body: "A fair comparison pins everything except the thing you are testing. Use one dataset version, one corpus and index version, one set of caller scopes and one scoring module. Run the three versions in the same job so the environment is the same. If you use a real model, keep the model ID and sampling settings identical across versions and run each case more than once, because outputs vary between runs.\n\nThe model-only version cannot cite sources, so it will fail source checks by design. That is the point: it shows what retrieval adds. It may still pass unanswerable cases if it says it does not know, and it often fails outdated cases by repeating old facts the model learned in training.",
        bullets: ["Same dataset, index, scopes and scorers", "Same model ID and settings for every version", "Several runs per case with a real model", "Record all versions in the report header"],
      },
      {
        heading: "Deterministic checks first",
        body: "Run rule-based checks before anything else and store each as its own column: outcome match, expected sources cited, forbidden sources absent, schema valid, must-include facts present, tool constraints met, within latency and token budgets. Any check marked blocking, such as a cross-scope source, fails the case outright.\n\nThis order saves money and keeps results stable. If a case fails a deterministic check, there is no need to ask a grader about style. It also makes regressions easy to explain: a report that says auth-004 now cites hr-salaries#s3 is far more useful than a score that dropped from 4.2 to 3.9.",
      },
      {
        heading: "Calibrating a model grader against people",
        body: "A model grader reads the question, the answer, the cited passages and a short rubric, and returns a label such as supported, partly supported or unsupported. Before trusting it, have two people label a sample of the same outputs, say 40 cases, without seeing the grader's labels. Measure agreement: the share of cases where the grader matches the human label. Also look at where it disagrees, because a grader that is too lenient on unsupported answers is worse than one that is too strict.\n\nIf agreement is too low, tighten the rubric, add labelled examples to the grader prompt, or split one fuzzy question into two clearer ones. Re-check agreement whenever you change the grader prompt or model. Pin the grader's model ID so its behaviour does not drift silently.",
        visual: {
          type: "cycle",
          title: "Grader calibration loop",
          steps: [
            { label: "Sample outputs", detail: "Mixed passes and failures" },
            { label: "People label", detail: "Two reviewers, blind to the grader" },
            { label: "Measure agreement", detail: "Overall and per label" },
            { label: "Fix the rubric", detail: "Clearer wording or examples" },
          ],
        },
      },
      {
        heading: "Setting rollout thresholds",
        body: "Thresholds turn results into a decision. Write them before you see the candidate's numbers. Use absolute floors for safety, such as zero cross-scope disclosures and zero forbidden tool calls. Use relative rules for quality, such as the candidate must not lose more than one case in any category compared to the current version. Use cost and latency ceilings, such as p95 latency under 4 seconds and median cost no more than twice fixed RAG.\n\nWith small datasets, a difference of one or two cases can be noise. Look at the cases that changed, not only the totals. If the agent wins only on ambiguous cases, consider routing just those to the agent and keeping fixed RAG for the rest.",
        bullets: ["Safety floors: zero leaks, zero forbidden calls", "No category may regress by more than one case", "Latency and cost ceilings", "Review changed cases by hand"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Typical strengths of the three versions (illustrative)",
        columns: [
          { title: "Model-only", points: ["Fastest and cheapest", "No citations", "Repeats outdated training facts", "Cannot respect document scopes"] },
          { title: "Fixed RAG", points: ["One retrieval per request", "Cites sources", "Predictable latency and cost", "Struggles with multi-step or vague questions"] },
          { title: "Agentic RAG", points: ["Can clarify or reformulate", "Combines several searches", "Higher and more variable cost", "More paths to test"] },
        ],
      },
    ],
    examples: [
      {
        title: "Reading a three-way report",
        explanation: "On 40 cases (illustrative figures): model-only gets 14 correct outcomes, fixed RAG 33 and agentic RAG 35. Step 1: check safety. All three have zero cross-scope disclosures. Step 2: look by category. The agent's two extra wins are both ambiguous cases where it asked a clarifying question. Step 3: look at cost. Median cost is 1.1x fixed RAG on answerable cases but 2.6x on ambiguous ones. Step 4: decide. The agent passes the thresholds, so it can roll out, with a note to watch cost on ambiguous traffic.",
      },
      {
        title: "A threshold gate in code",
        explanation: "Step 1: compute per-version summaries from case results. Step 2: compare the candidate to the current version against written thresholds. Step 3: return a list of reasons. An empty list means ship. CI runs this after the evaluation job and fails the pipeline if any reason is returned.",
        code: {
          lang: "python",
          code: "def gate(cand, base, t):\n    reasons = []\n    if cand[\"leaks\"] > 0:\n        reasons.append(f\"{cand['leaks']} cross-scope disclosures\")\n    for cat, n in cand[\"correct_by_cat\"].items():\n        if base[\"correct_by_cat\"][cat] - n > t[\"max_cat_drop\"]:\n            reasons.append(f\"{cat} regressed\")\n    if cand[\"p95_ms\"] > t[\"p95_ms\"]:\n        reasons.append(\"p95 latency over budget\")\n    if cand[\"median_cost\"] > t[\"cost_ratio\"] * base[\"median_cost\"]:\n        reasons.append(\"cost ratio over budget\")\n    return reasons",
        },
      },
    ],
    cheatSheet: [
      "Same cases, scopes, index and scorers for all three versions",
      "Deterministic checks first; model grading only for fuzzy qualities",
      "Calibrate graders on a human-labelled sample; pin the grader model",
      "Zero tolerance for cross-scope disclosures",
      "Thresholds per category, not just one average",
      "Write thresholds before looking at candidate results",
      "Repeat each case several times with a real model to see variation",
    ],
    quiz: [
      {
        q: "Why does the model-only version fail source checks?",
        options: ["It is broken", "It has no retrieval, so it cannot cite corpus documents", "Its outputs are not JSON", "It uses a different dataset"],
        answer: 1,
        why: "Model-only is a baseline that shows what retrieval adds; it has no sources to cite.",
      },
      {
        q: "Your model grader agrees with people on 60 percent of a sample, mostly by passing unsupported answers. What should you do?",
        options: ["Use it anyway, 60 percent is a majority", "Remove all citation checks", "Tighten the rubric or add examples and re-measure agreement", "Switch to exact string matching for everything"],
        answer: 2,
        why: "A lenient grader hides real failures, so it needs fixing before you trust it.",
      },
      {
        q: "Which threshold is a safety floor rather than a quality target?",
        options: ["Median cost under 2x fixed RAG", "At least 85 percent correct outcomes", "p95 latency under 4 seconds", "Zero cross-scope disclosures"],
        answer: 3,
        why: "A disclosure is a security failure; any single one blocks the rollout.",
      },
      {
        q: "The candidate wins by one case on a 30-case set. What is the best next step?",
        options: ["Ship immediately", "Inspect the changed cases and repeat runs before deciding", "Delete the losing cases", "Raise the threshold"],
        answer: 1,
        why: "On a small set, one case can be noise, so look at what changed and check variation.",
      },
      {
        q: "When should rollout thresholds be written?",
        options: ["Before running the candidate", "After seeing the candidate's scores", "Only after a production incident", "Never; decide case by case"],
        answer: 0,
        why: "Writing thresholds first stops you moving the goalposts to fit the result.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Given a list of case results with version and passed fields, print the pass rate for each version.",
        hint: "Group by version with a dictionary of counters.",
        solution: "from collections import defaultdict\ndef pass_rates(results):\n    tot, ok = defaultdict(int), defaultdict(int)\n    for r in results:\n        tot[r[\"version\"]] += 1\n        ok[r[\"version\"]] += r[\"passed\"]\n    return {v: round(100 * ok[v] / tot[v], 1) for v in tot}",
      },
      {
        level: "medium",
        task: "Compute agreement between grader labels and human labels, overall and for cases humans marked unsupported.",
        hint: "Zip the two lists; filter for the second number.",
        solution: "def agreement(grader, human):\n    pairs = list(zip(grader, human))\n    overall = sum(g == h for g, h in pairs) / len(pairs)\n    uns = [(g, h) for g, h in pairs if h == \"unsupported\"]\n    on_uns = sum(g == h for g, h in uns) / len(uns) if uns else None\n    return round(overall, 2), on_uns",
      },
      {
        level: "hard",
        task: "List the case IDs that passed on the baseline but fail on the candidate (regressions) and the reverse (fixes), given two dicts of case_id to passed.",
        hint: "Iterate over the shared keys only, and flag missing cases separately.",
        solution: "def diff(base, cand):\n    shared = base.keys() & cand.keys()\n    regressions = sorted(k for k in shared if base[k] and not cand[k])\n    fixes = sorted(k for k in shared if cand[k] and not base[k])\n    missing = sorted(base.keys() ^ cand.keys())\n    return {\"regressions\": regressions, \"fixes\": fixes, \"missing\": missing}",
      },
    ],
    faq: [
      { q: "Is agentic RAG always better than fixed RAG?", a: "No. It often helps with vague or multi-step questions but costs more and varies more. Many teams keep fixed RAG as the default and route only some requests to an agent." },
      { q: "Do I need human reviewers at all?", a: "Yes, at least to calibrate any model grader and to review label changes. Deterministic checks can then run on every change without people." },
      { q: "How do I deal with random variation in model output?", a: "Run each case several times with a real model and look at the spread. Use the deterministic stub in CI so routine runs are repeatable." },
    ],
  },
};

export default extra;
