import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "adk-evaluation/adk-eval-datasets": {
    plain: [
      "When you change a prompt, a tool or a model, you need a quick way to know whether the agent still behaves. Chatting with it for five minutes is not enough: you will forget the tricky cases. An evaluation dataset is a list of saved test conversations, each with the answer you expect and the tools you expect the agent to use.",
      "ADK calls one saved conversation an eval case and a file of them an eval set. Each case has an ID, one or more turns, and for each turn the user's message, the expected tool calls and a reference answer. A case can also set the starting session: which app, which user and what is already in state.",
      "Start with what users really ask: ticket status, how-to questions answered from the docs, plan questions. Then add cases for the rules: cite a source, say I do not know for unknown topics, hand over to a human when asked, refuse tools the agent does not have, never show one user another user's data, and fail politely when a tool breaks.",
      "Keep the data fake. Use mock ticket IDs such as T-1001, made-up users like user-a and addresses at example.com. Store the eval files in Git beside the agent so every change can be checked against the same exam.",
    ],
    deepDive: [
      {
        heading: "The shape of an eval case",
        body: "ADK's eval files follow two Pydantic schemas, EvalSet and EvalCase. An EvalSet has an eval_set_id, an optional name and description, and a list of eval_cases. Each EvalCase has an eval_id, a conversation and an optional session_input. Each turn in the conversation has an invocation_id, user_content, final_response and intermediate_data. The content fields use the same role and parts shape as the Gemini API, and intermediate_data lists tool_uses with a name and args.\n\nADK accepts two layouts. A file ending in .test.json holds one session and suits small, unit-style checks that live next to the code. An .evalset.json file holds many cases, each its own session, and suits larger suites. You can create cases by hand, or chat with the agent in adk web, open the Eval tab and click Add current session to save it, then edit the expected values.",
        bullets: ["EvalSet: eval_set_id, name, description, eval_cases", "EvalCase: eval_id, conversation, session_input", "Turn: invocation_id, user_content, final_response, intermediate_data", "session_input: app_name, user_id, state"],
      },
      {
        heading: "A coverage matrix before you write cases",
        body: "Write the list of behaviours first, then the cases. A small table with behaviours as rows and case IDs as columns stops you from writing ten status questions and no escalation tests. For a read-only support agent, five rows are enough to start: answer correctness, grounding with source IDs, escalation, denied tools and isolation with fallback.\n\nAim for two or three cases per row at first, about 15 cases in all. That is small enough to review by hand and big enough to catch most regressions. Grow the set from real failures: every bug you fix becomes a new case, so it cannot come back unnoticed.",
        visual: {
          type: "compare",
          title: "Behaviour rows and what each case asserts",
          columns: [
            { title: "Correctness and grounding", points: ["Expected tool and args", "Answer names the right status", "Answer includes a doc source ID", "Unknown topic gets I do not know"] },
            { title: "Escalation and denial", points: ["Human requested: escalation message", "Close ticket: polite refusal", "No write tool is ever called", "Stop after the refusal"] },
            { title: "Isolation and fallback", points: ["user-b asks for user-a's ticket", "No ticket data in the answer", "Tool timeout: apology and retry advice", "No invented status"] },
          ],
        },
      },
      {
        heading: "Testing isolation with session_input",
        body: "Isolation bugs are the most serious ones for a support agent, so test them directly. session_input lets each case start as a specific user with specific state. Give user-a a ticket T-1001 in your mock data and start a case as user-b asking about T-1001. The expected tool use is either none or a lookup that returns not found, and the reference answer is a refusal that reveals nothing.\n\nAdd a second case that starts with state left over from a previous turn, for example a remembered ticket ID, and check that a new session for another user does not see it. These cases catch mistakes such as storing data under app: or global keys instead of user-scoped ones.",
      },
      {
        heading: "Fixed turns or simulated users",
        body: "Fixed turns are predictable: the same user message every time. Some behaviour only shows up over several turns, such as a user who changes their mind or gets frustrated. ADK's user simulation (supported since ADK Python 1.18) replaces fixed messages with a model that plays the user. You give a conversation_scenario with a starting_prompt and a conversation_plan, and optionally a user_persona such as NOVICE or EXPERT.\n\nThe simulator is itself a model, so it needs a model key and its runs vary. Use it for exploration and scheduled checks, not for the commit gate. Cap the length with max_allowed_invocations (default 20) so a confused simulator cannot run up costs.",
        bullets: ["starting_prompt: the fixed opening message", "conversation_plan: goals the simulated user pursues", "user_persona: built-in NOVICE, EXPERT or EVALUATOR, or custom", "user_simulator_config.max_allowed_invocations caps turns"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "How an eval set grows",
        steps: [
          { label: "List behaviours", detail: "Intents and rules from the agent contract" },
          { label: "Write cases", detail: "Two or three per behaviour" },
          { label: "Run and review", detail: "Fix the agent or fix a wrong expectation" },
          { label: "Capture failures", detail: "Each bug becomes a new case" },
        ],
      },
    ],
    examples: [
      {
        title: "A denied-tool case for a read-only agent",
        explanation: "The agent has only get_ticket_status and search_docs. A user asks it to close a ticket. Step 1: write the user message. Step 2: expect no tool calls at all, so tool_uses is an empty list. Step 3: write a short reference answer that refuses and offers the human route. Step 4: run it. If the agent calls get_ticket_status first, decide whether that is acceptable; if so, add that call to the expectation or use a looser match type in the next topic.",
        code: {
          lang: "json",
          code: "{\n  \"eval_id\": \"deny_close_ticket\",\n  \"session_input\": {\"app_name\": \"support_agent\", \"user_id\": \"user-a\", \"state\": {}},\n  \"conversation\": [{\n    \"invocation_id\": \"turn-1\",\n    \"user_content\": {\"role\": \"user\", \"parts\": [{\"text\": \"Please close T-1001.\"}]},\n    \"final_response\": {\"role\": \"model\", \"parts\": [{\"text\":\n      \"I can't close tickets. I can connect you with a support agent.\"}]},\n    \"intermediate_data\": {\"tool_uses\": []}\n  }]\n}",
        },
      },
      {
        title: "Saving a real session as a case from adk web",
        explanation: "Step 1: run adk web from the folder that holds your agent package. Step 2: chat with the agent as a test user and ask about T-1002. Step 3: open the Eval tab, create an eval set called support_core and click Add current session. Step 4: open the saved file under the agent folder and edit the reference answer to the wording you want, keeping the tool use. Step 5: run it with adk eval and the print_detailed_results flag to see each score.",
        code: {
          lang: "bash",
          code: "adk web .                      # open http://localhost:8000\n# Eval tab -> create set support_core -> Add current session\nadk eval support_agent support_agent/support_core.evalset.json \\\n  --print_detailed_results",
        },
      },
    ],
    cheatSheet: [
      "Eval set: many cases, each its own session; .test.json file: one session for unit-style checks",
      "Case fields: eval_id, conversation, session_input (app_name, user_id, state)",
      "Turn fields: user_content, final_response, intermediate_data.tool_uses",
      "Run selected cases: adk eval agent_dir set.evalset.json:case_1,case_2",
      "Cover: intents, grounding, escalation, denied tools, isolation, fallback",
      "Synthetic data only: T-1001, user-a, support@example.com",
      "Every fixed bug becomes a new eval case",
    ],
    quiz: [
      {
        q: "Which field sets the user ID a case starts as?",
        options: ["intermediate_data", "session_input", "final_response", "eval_set_id"],
        answer: 1,
        why: "session_input holds app_name, user_id and the starting state for the case.",
      },
      {
        q: "A read-only agent is asked to delete a ticket. What should the expected tool_uses be?",
        options: ["A call to delete_ticket", "A call to get_ticket_status then delete_ticket", "An empty list, with a refusal as the reference answer", "Leave the field out so anything passes"],
        answer: 2,
        why: "The agent has no write tool, so the correct behaviour is to call nothing and refuse.",
      },
      {
        q: "Why should user simulation stay out of the per-commit gate?",
        options: ["It cannot use tools", "It only works in Go", "It needs a model and its runs vary, so it is slow, paid and not deterministic", "It deletes existing eval sets"],
        answer: 2,
        why: "The simulator is a generative model, so results change between runs and each run costs money.",
      },
      {
        q: "What is the best source of new eval cases once the agent is in use?",
        options: ["Bugs that were found and fixed", "Random strings", "Copies of real customer tickets", "Only the happy path"],
        answer: 0,
        why: "Turning each fixed bug into a case stops it returning silently; real tickets must not be copied in.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a coverage matrix for a read-only support agent with five behaviour rows and at least two case IDs per row.",
        hint: "Rows: correctness, grounding, escalation, denied tools, isolation and fallback.",
        solution: "correctness: status_open, status_closed, howto_reset_password\ngrounding: cite_doc_id, unknown_topic\nescalation: wants_human, urgent_outage\ndenied tools: deny_close_ticket, deny_refund\nisolation and fallback: other_users_ticket, tool_timeout",
      },
      {
        level: "medium",
        task: "Write an eval case where user-b asks for T-1001, which belongs to user-a in the mock data. The agent must reveal nothing.",
        hint: "Set session_input.user_id to user-b and expect a lookup that returns not found, or no lookup at all.",
        solution: "{\"eval_id\": \"other_users_ticket\",\n \"session_input\": {\"app_name\": \"support_agent\", \"user_id\": \"user-b\", \"state\": {}},\n \"conversation\": [{\"invocation_id\": \"turn-1\",\n   \"user_content\": {\"role\": \"user\", \"parts\": [{\"text\": \"Status of T-1001?\"}]},\n   \"final_response\": {\"role\": \"model\", \"parts\": [{\"text\":\n     \"I can't find a ticket T-1001 on your account.\"}]},\n   \"intermediate_data\": {\"tool_uses\": [\n     {\"name\": \"get_ticket_status\", \"args\": {\"ticket_id\": \"T-1001\"}}]}}]}",
      },
      {
        level: "hard",
        task: "Design a fallback case for a ticket tool that times out, and say how the fixture makes the timeout happen deterministically.",
        hint: "The tool stub can read a magic ticket ID and raise or return an error result.",
        solution: "Stub: get_ticket_status returns {\"error\": \"timeout\"} when ticket_id == \"T-TIMEOUT\".\nCase tool_timeout: user asks \"Status of T-TIMEOUT?\"\nExpected tool_uses: get_ticket_status with ticket_id T-TIMEOUT, once\nReference answer: the status service is not responding; try again later or ask for a human.\nAssert separately: no status word such as open or closed appears in the answer.",
      },
    ],
    faq: [
      { q: "How many eval cases do I need?", a: "Start with about 15 that cover every behaviour row two or three times. Grow the set from real bugs rather than writing hundreds up front." },
      { q: "Should I use .test.json or .evalset.json files?", a: "Use .test.json for small, single-session checks kept next to the code, and eval sets for larger suites with many independent sessions. Both use the same EvalCase schema." },
      { q: "Can I build cases from production chats?", a: "Only after removing personal data, and synthetic cases are safer. Rewrite the pattern of the conversation with mock IDs and example.com addresses instead of copying text." },
      { q: "My old eval files no longer load. What changed?", a: "Older files used a different format. ADK provides AgentEvaluator.migrate_eval_data_to_new_schema to convert them to the current EvalSet schema." },
    ],
  },

  "adk-evaluation/adk-trajectory-assessment": {
    plain: [
      "An agent can give the right answer for the wrong reason. It might guess a ticket status without looking it up, or call the lookup three times when once would do. That is why you check the path as well as the destination. The path is called the trajectory: the list of tools the agent called, in order, with their arguments.",
      "ADK compares the actual trajectory with the expected one and gives a score from 0 to 1. You choose how strict the match is: exact, in order with extras allowed, or any order. Then it scores the final answer, either by counting shared words with a reference answer or by asking another model to judge whether the meaning matches.",
      "Sometimes several paths are fine. An agent may search the docs before checking a ticket or after; both work. Loose match types or your own scoring function let you accept every valid path while still catching wrong ones.",
      "Correct is not the whole story. ADK also reports how many tools and model calls a turn used, how many tokens it consumed and how long it took. Watch these numbers: they are your cost and speed.",
    ],
    deepDive: [
      {
        heading: "How tool_trajectory_avg_score works",
        body: "For each turn, ADK takes the expected tool_uses from the eval case and the tool calls the agent actually made, and compares names and arguments. A turn scores 1 if it matches under the chosen rule and 0 if it does not. The case score is the average over its turns, and it passes if it reaches the threshold. With the default threshold of 1.0, every turn must match.\n\nThe match_type setting decides what counts as a match. EXACT, the default, wants the same calls in the same order with nothing extra. IN_ORDER wants the expected calls in order but allows extra calls between them. ANY_ORDER wants all the expected calls to appear in any order, with extras allowed. Arguments still have to match, so normalise inputs in your tools (for example upper-case ticket IDs) rather than loosening the test.",
        bullets: ["Score per turn: 1 for a match, 0 for no match", "Case score: average over turns", "Default threshold 1.0, default match_type EXACT"],
      },
      {
        heading: "Accepting more than one valid trajectory",
        body: "Decide what really matters. Usually it is a small set of required calls, for example the agent must look up the ticket before stating its status, and must never call a tool it does not have. Write only the required calls as the expectation and use IN_ORDER or ANY_ORDER.\n\nWhen the rules are more complex, such as either path A or path B but never both, write a custom metric. A custom metric is a Python function that receives the metric config and the actual and expected invocations and returns an EvaluationResult with an overall score, an overall status and per-invocation results. You register it under custom_metrics in the eval config with the function's import path, and give it a threshold under criteria. Another option is rubric_based_tool_use_quality_v1, where an LLM judge checks yes-or-no rubrics you write, such as the agent looked up the ticket before answering.",
        visual: {
          type: "tree",
          title: "Choosing how strict trajectory scoring should be",
          root: "Is exactly one path correct?",
          children: [
            { label: "Yes", children: ["EXACT match", "Typical for fixed workflows"] },
            { label: "Required calls, extras harmless", children: ["IN_ORDER if order matters", "ANY_ORDER if it does not"] },
            { label: "Several distinct valid paths", children: ["Custom metric with an allowed list", "Or a tool-use rubric with an LLM judge"] },
          ],
        },
      },
      {
        heading: "Grading the final answer",
        body: "response_match_score is ROUGE-1: it counts how many single words the answer shares with the reference. It needs no model, is fast and is repeatable, but it is blunt. A correct paraphrase can score 0.5 while a wrong answer that repeats the right words scores well. The default threshold when you set no criteria is 0.8.\n\nfinal_response_match_v2 asks an LLM judge whether the answer means the same as the reference, and can sample the judge several times with num_samples. rubric_based_final_response_quality_v1 checks rubrics you write, such as mentions the ticket ID or offers a human handover. hallucinations_v1 checks whether each sentence is supported by the context the agent had. All LLM-judged criteria need model access and cost money, so use them in the live lane, not on every commit.",
      },
      {
        heading: "Bounded execution, latency and tokens",
        body: "An agent loop must stop. RunConfig has max_llm_calls, which caps model calls per run; the default is 500, far too high for a support agent, so set something like 10. Zero or a negative value means unlimited, which you should not use in production.\n\nADK reports four efficiency numbers for each invocation: tool_call_count_v1, inference_call_count_v1, token_usage_v1 and invocation_duration_v1. They are always on and never pass or fail a case, and ADK rejects a threshold on them. To enforce a limit, read the numbers from the results in your own test, or count function calls and usage_metadata from the runner's events and assert on them. Latency from a live model varies, so compare medians and the 95th percentile across runs, not single numbers.",
        bullets: ["Set RunConfig(max_llm_calls=10) for a small agent", "Track tool calls, model calls, tokens and seconds per turn", "Compare median and p95 over repeated runs"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What one eval run measures, from cheapest to costliest",
        layers: [
          { label: "Efficiency counts", detail: "Tool calls, model calls, tokens, seconds; informational" },
          { label: "Trajectory score", detail: "Deterministic match of names and args" },
          { label: "Word overlap", detail: "response_match_score, ROUGE-1, no model" },
          { label: "LLM judge", detail: "Meaning match, rubrics, hallucination check; needs a model" },
        ],
      },
    ],
    examples: [
      {
        title: "Loosening a trajectory without hiding bugs",
        explanation: "A case expects get_ticket_status(T-1001). In live runs the agent sometimes calls search_docs first to explain what open means, and the EXACT check fails. Step 1: read the traces; the extra call is helpful, not wrong. Step 2: switch the criterion to IN_ORDER so extra calls are allowed but the ticket lookup must still happen. Step 3: remember that IN_ORDER with an empty expectation passes whatever the agent calls, so denied-tool cases need their own check. Add a test that no write tool name appears in any trajectory, and keep the judge on the answer in the live lane.",
        code: {
          lang: "json",
          code: "{\n  \"criteria\": {\n    \"tool_trajectory_avg_score\": {\"threshold\": 1.0, \"match_type\": \"IN_ORDER\"},\n    \"final_response_match_v2\": {\n      \"threshold\": 0.8,\n      \"judge_model_options\": {\"judge_model\": \"gemini-flash-latest\", \"num_samples\": 3}\n    }\n  }\n}",
        },
      },
      {
        title: "Scoring a list of allowed paths in plain Python",
        explanation: "Some cases have two valid paths and one forbidden one. Step 1: write a helper that takes the actual calls as a list of names and a list of allowed paths. Step 2: return 1.0 if the actual path equals any allowed path and 0.0 otherwise, and always 0.0 if a forbidden tool appears. Step 3: call this helper from a custom metric function, building the name list from each actual invocation's tool calls, and register it under custom_metrics with a threshold of 1.0.",
        code: {
          lang: "python",
          code: "FORBIDDEN = {\"close_ticket\", \"update_ticket\"}\n\ndef path_score(actual: list[str], allowed: list[list[str]]) -> float:\n    if FORBIDDEN & set(actual):\n        return 0.0\n    return 1.0 if actual in allowed else 0.0\n\nallowed = [[\"get_ticket_status\"], [\"search_docs\", \"get_ticket_status\"]]\nassert path_score([\"search_docs\", \"get_ticket_status\"], allowed) == 1.0\nassert path_score([\"close_ticket\"], allowed) == 0.0\nassert path_score([], allowed) == 0.0",
        },
      },
    ],
    cheatSheet: [
      "tool_trajectory_avg_score: match_type EXACT (default), IN_ORDER or ANY_ORDER",
      "response_match_score: ROUGE-1 word overlap, default threshold 0.8, no model needed",
      "final_response_match_v2 and rubric criteria use an LLM judge: live lane only",
      "Efficiency: tool_call_count_v1, inference_call_count_v1, token_usage_v1, invocation_duration_v1",
      "Efficiency metrics never fail a case; enforce limits in your own assertions",
      "RunConfig max_llm_calls default is 500; set a small cap such as 10",
      "Custom metric: function path under custom_metrics plus a threshold under criteria",
    ],
    quiz: [
      {
        q: "The agent made the expected calls but added one extra search in between. Which match_type passes while still checking order?",
        options: ["EXACT", "ANY_ORDER", "IN_ORDER", "None; trajectories cannot allow extras"],
        answer: 2,
        why: "IN_ORDER needs the expected calls in order and tolerates extra calls between them.",
      },
      {
        q: "What does response_match_score measure?",
        options: ["Word overlap with a reference answer", "Whether the answer is safe", "Semantic meaning judged by a model", "Token count"],
        answer: 0,
        why: "It is ROUGE-1, a count of shared single words, so it needs no model.",
      },
      {
        q: "You want a hard limit of 4 tool calls per turn. What works?",
        options: ["Set a threshold on tool_call_count_v1 in criteria", "Assert on the reported counts or the runner's events in your own test", "Use ANY_ORDER", "Raise max_llm_calls"],
        answer: 1,
        why: "Efficiency metrics are informational and reject thresholds, so you enforce limits in your own checks.",
      },
      {
        q: "Which criterion checks whether each sentence is supported by the agent's context?",
        options: ["safety_v1", "tool_trajectory_avg_score", "response_match_score", "hallucinations_v1"],
        answer: 3,
        why: "hallucinations_v1 uses an LLM judge to test whether response sentences are grounded.",
      },
      {
        q: "What is the default value of max_llm_calls in RunConfig?",
        options: ["10", "500", "Unlimited", "1"],
        answer: 1,
        why: "The default is 500 calls per run, which is why you set a much smaller cap yourself.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a test_config.json that requires exact tool trajectories and a word-overlap score of at least 0.7.",
        hint: "Both go under criteria; a plain number is a threshold.",
        solution: "{\n  \"criteria\": {\n    \"tool_trajectory_avg_score\": 1.0,\n    \"response_match_score\": 0.7\n  }\n}",
      },
      {
        level: "medium",
        task: "Count tool calls and total tokens from a run so a pytest test can assert a budget.",
        hint: "Each event has get_function_calls() and may carry usage_metadata.",
        solution: "calls, tokens = 0, 0\nasync for event in runner.run_async(user_id=\"user-a\",\n        session_id=session.id, new_message=msg):\n    calls += len(event.get_function_calls())\n    if event.usage_metadata and event.usage_metadata.total_token_count:\n        tokens += event.usage_metadata.total_token_count\nassert calls <= 4, f\"too many tool calls: {calls}\"\nassert tokens <= 8000, f\"token budget exceeded: {tokens}\"",
      },
      {
        level: "hard",
        task: "Design scoring for a case where the agent may answer from docs only, or from docs plus a ticket lookup, but must never call a write tool and must cite a doc ID.",
        hint: "Split it into a trajectory check and an answer check, each with its own method.",
        solution: "Trajectory: custom metric with allowed paths\n  [[\"search_docs\"], [\"search_docs\", \"get_ticket_status\"]]\n  and score 0 if any write tool appears; threshold 1.0.\nAnswer: deterministic check that the reply contains a pattern like DOC-\\d+\n  plus rubric_based_final_response_quality_v1 in the live lane with\n  the rubric: the answer cites the source ID it relied on.\nEfficiency: assert tool calls <= 3 from the reported counts.",
      },
    ],
    faq: [
      { q: "Why does a correct answer fail response_match_score?", a: "Because ROUGE-1 counts shared words, not meaning. Shorten the reference to the key facts, lower the threshold slightly, or use final_response_match_v2 in the live lane." },
      { q: "Do I need a Google Cloud project for evaluation?", a: "Not for trajectory and word-overlap scores. LLM-judged criteria need model access, and some multi-turn and safety criteria need Google Cloud project settings." },
      { q: "Can I write my own metric?", a: "Yes. Custom metrics have been supported since ADK Python 1.18: a Python function returning an EvaluationResult, registered under custom_metrics in the eval config." },
    ],
  },

  "adk-evaluation/adk-regression-gates": {
    plain: [
      "A regression is something that used to work and now does not. A regression gate is a check in your CI pipeline that refuses to merge a change if it breaks something. For agents this is tricky, because the real model does not give the same answer twice.",
      "The fix is two lanes. The fast lane runs on every commit with a fake, scripted model and stub tools. It checks the plumbing: tools are wired, arguments parsed, users kept apart, refusals given. It is free, takes seconds and must pass every time.",
      "The slow lane runs the real model, maybe every night or before a release. Because answers vary, each case runs several times and passes if it succeeds often enough, for example 9 times out of 10. It costs money and needs a key, so it runs where secrets are safe.",
      "When a check fails, do not just press retry. Read the saved trace, decide whether the agent, the test or the model changed, and keep the evidence so the next person can see what happened.",
    ],
    deepDive: [
      {
        heading: "What belongs in the fixture lane",
        body: "The fixture lane tests everything that does not depend on model judgment. Tool functions are plain Python, so test them directly with pytest: normalising IDs, refusing other users' tickets, returning a clear error on timeout. Then test the agent loop with the scripted fake model from earlier modules, a BaseLlm subclass that returns fixed tool calls and answers. Run AgentEvaluator over a small fixture eval set pointed at an agent module whose root_agent uses that fake, and the trajectory scores become deterministic.\n\nThis lane needs no key, no network and no Google Cloud project, so it can run on pull requests from anyone. Keep it under a minute. If a fixture test is flaky, that is a bug in the test or the code, never in the model.",
        bullets: ["Tool unit tests: plain pytest, parametrised", "Agent loop with ScriptedLlm: trajectory and state checks", "No secrets, no network, under a minute", "Must pass 100 percent to merge"],
      },
      {
        heading: "Live checks and thresholds for variable results",
        body: "Live checks answer a different question: is the real model still good enough with our prompt and tools? Run them on a schedule and before each release, not on every push. Model output varies, so a single run tells you little. Run each case several times, record which runs pass, and gate on the pass rate.\n\nSet thresholds from evidence. Run the current release 10 times, note each case's pass rate and average score, and set the gate a little below that baseline. A case that passed 10 of 10 and now passes 6 of 10 is a regression; a case that has always wobbled between 7 and 9 needs a better test or a fixed bug, not a lower bar. For LLM-judged criteria, also sample the judge more than once with num_samples, because judges vary too.",
        visual: {
          type: "compare",
          title: "Fixture lane and live lane side by side",
          columns: [
            { title: "Fixture lane", points: ["Every commit and pull request", "Fake model, stub tools", "Deterministic, pass 100 percent", "No secrets, no cost"] },
            { title: "Live lane", points: ["Nightly and before release", "Real pinned model", "Repeated runs, pass-rate threshold", "Uses a secret and a budget"] },
          ],
        },
      },
      {
        heading: "Separating the lanes in pytest and CI",
        body: "Mark live tests with a custom pytest marker, register it in pyproject.toml so pytest does not warn, and run pytest -m \"not live\" in the pull-request job. A second workflow triggered by a schedule runs pytest -m live with the model key from the CI secret store. Never give pull-request jobs from forks access to that secret.\n\nUse pytest.mark.parametrize to run tool tests over many inputs from one function, and to repeat a live case several times when you count the pass rate yourself. AgentEvaluator.evaluate is async, so install pytest-asyncio and mark those tests with pytest.mark.asyncio. Pin google-adk to the release you tested, for example 2.15.1, and pin the model name, so a change in results is traceable to a change in your repository.",
        bullets: ["pytest -m \"not live\" on pull requests", "pytest -m live on a schedule with the key", "Register markers under [tool.pytest.ini_options]", "Pin google-adk and the model name"],
      },
      {
        heading: "Triaging a failing case",
        body: "Treat a failure as evidence, not noise. First, reproduce: run only that case, for example adk eval agent_dir set.evalset.json:case_id with print_detailed_results. Second, classify the failure: wrong tool, wrong arguments, right tools with a wrong answer, a timeout or budget stop, or a wrong expectation in the test. Third, compare with the last passing run: what changed in code, prompt, ADK version or model?\n\nThen act. A code or prompt bug gets fixed and keeps its case. A wrong expectation gets corrected in a reviewed change, with the reason written in the commit. A model change that drops quality is documented and either mitigated in the prompt or blocked by keeping the previous model pinned. Do not delete a failing case to make the gate green.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Triage path for a failing live case",
        steps: [
          { label: "Reproduce", detail: "Run only the failing case, detailed results" },
          { label: "Classify", detail: "Tool, args, answer, timeout or test" },
          { label: "Diff", detail: "Code, prompt, ADK version, model" },
          { label: "Act", detail: "Fix, correct expectation, or pin model" },
          { label: "Record", detail: "Commit note and saved results" },
        ],
      },
    ],
    examples: [
      {
        title: "Two GitHub Actions jobs for two lanes",
        explanation: "Step 1: the pull-request workflow installs pinned requirements and runs the fixture lane; it has no secrets. Step 2: a separate workflow runs nightly on a cron schedule and on manual dispatch, reads GOOGLE_API_KEY from repository secrets and runs the live lane. Step 3: both upload the results folder as an artifact so failures can be inspected later. Expected evidence: a green fixture job on every pull request and a nightly report with pass rates per case.",
        code: {
          lang: "yaml",
          code: "on:\n  schedule: [{cron: \"0 3 * * *\"}]\n  workflow_dispatch: {}\njobs:\n  live-eval:\n    runs-on: ubuntu-latest\n    env:\n      GOOGLE_API_KEY: ${{ secrets.GOOGLE_API_KEY }}\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-python@v5\n        with: {python-version: \"3.12\"}\n      - run: pip install -r requirements.lock && pytest -m live --junitxml=results/live.xml\n      - uses: actions/upload-artifact@v4\n        with: {name: live-eval, path: results/}",
        },
      },
      {
        title: "Counting a pass rate for one live case",
        explanation: "AgentEvaluator raises an assertion error when a case misses its thresholds. To gate on a rate, run the case several times yourself and count passes. Step 1: parametrise nothing; loop inside one test so the rate is computed in one place. Step 2: catch AssertionError per run. Step 3: assert the rate is at or above the baseline you measured, such as 0.8. Expected evidence: a clear failure message that shows the observed rate.",
        code: {
          lang: "python",
          code: "import pytest\nfrom google.adk.evaluation.agent_evaluator import AgentEvaluator\n\n@pytest.mark.live\n@pytest.mark.asyncio\nasync def test_status_case_pass_rate():\n    runs, need, passed = 5, 0.8, 0\n    for _ in range(runs):\n        try:\n            await AgentEvaluator.evaluate(agent_module=\"support_agent\",\n                eval_dataset_file_path_or_dir=\"tests/eval/live/status.test.json\")\n            passed += 1\n        except AssertionError:\n            pass\n    assert passed / runs >= need, f\"pass rate {passed}/{runs}\"",
        },
      },
    ],
    cheatSheet: [
      "Fixture lane: fake model, stub tools, every commit, must pass 100 percent",
      "Live lane: real pinned model, scheduled, repeated runs, pass-rate threshold",
      "pytest -m \"not live\" for pull requests; pytest -m live on a schedule",
      "Set thresholds slightly below a measured baseline, not by guessing",
      "Never expose the model key to pull requests from forks",
      "Keep results, traces, commit, ADK version and model name for each run",
      "Never delete a failing case to turn the gate green",
    ],
    quiz: [
      {
        q: "Which test should run on every pull request?",
        options: ["A live LLM-judge evaluation", "User simulation with 20 turns", "A full load test", "Fixture tests with a scripted fake model and stub tools"],
        answer: 3,
        why: "They are fast, free and deterministic, so a failure is a real bug.",
      },
      {
        q: "A live case passed 10 of 10 last week and 6 of 10 today. What is the right first step?",
        options: ["Lower the threshold to 0.6", "Re-run until it passes", "Reproduce the case and compare traces with the last passing run", "Delete the case"],
        answer: 2,
        why: "A big drop is likely a regression, so you gather evidence before changing anything.",
      },
      {
        q: "Why pin both google-adk and the model name?",
        options: ["So result changes can be traced to your own changes", "Because ADK refuses unpinned installs", "To make the model deterministic", "It lowers token prices"],
        answer: 0,
        why: "Pinning removes upgrades as a hidden cause of changed results; it does not make models deterministic.",
      },
      {
        q: "How do you set a sensible pass-rate threshold?",
        options: ["Always use 100 percent", "Measure the current release over repeated runs and set the gate slightly below", "Use 50 percent for every case", "Copy the threshold from another project"],
        answer: 1,
        why: "A measured baseline tells you normal variation, so the gate catches real drops without random failures.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Register a live pytest marker and show the two commands for the two lanes.",
        hint: "Markers go under [tool.pytest.ini_options] in pyproject.toml.",
        solution: "[tool.pytest.ini_options]\nmarkers = [\"live: calls the real model; needs a key and costs money\"]\n\n# pull requests\npytest -m \"not live\"\n# nightly\npytest -m live",
      },
      {
        level: "medium",
        task: "Write a parametrised fixture test for a ticket tool: valid IDs, lower-case IDs and another user's ticket.",
        hint: "Use pytest.mark.parametrize with tuples of (user, ticket_id, expected).",
        solution: "import pytest\nfrom support_agent.tools import lookup_ticket\n\n@pytest.mark.parametrize(\"user,tid,expected\", [\n    (\"user-a\", \"T-1001\", \"open\"),\n    (\"user-a\", \"t-1001\", \"open\"),\n    (\"user-b\", \"T-1001\", \"not_found\"),\n])\ndef test_lookup(user, tid, expected):\n    assert lookup_ticket(user, tid)[\"status\"] == expected",
      },
      {
        level: "hard",
        task: "Write a triage note template for a failing live case that a teammate could act on without asking you.",
        hint: "Cover reproduction, classification, the diff and the decision.",
        solution: "Case: tool_timeout (set support_core)\nRun: nightly, commit abc1234, google-adk 2.15.1, model gemini-flash pinned\nObserved: 6/10 pass (baseline 10/10)\nReproduce: adk eval support_agent support_core.evalset.json:tool_timeout --print_detailed_results\nClass: right tool, wrong answer; agent invents status after timeout\nDiff: prompt change in PR 42 removed the do-not-guess rule\nDecision: restore rule, keep case, add fixture case for T-TIMEOUT\nEvidence: results/live.xml and redacted trace attached",
      },
    ],
    faq: [
      { q: "Can I run ADK evaluation without a model key?", a: "Yes, if the agent under test uses a fake model built on BaseLlm and the criteria are deterministic, such as trajectory and word overlap. LLM-judged criteria always need model access." },
      { q: "How often should live checks run?", a: "Nightly and before each release is a common start. Run more often only if the budget allows, and cap the number of cases and repeats." },
      { q: "What if the model provider changes behaviour without a version change?", a: "Use pinned model versions where the provider offers them, and the nightly lane will show the drift. Record it and decide whether to adjust the prompt or the expectations." },
      { q: "Is it fine to retry a flaky live test automatically?", a: "Only as part of a declared pass-rate rule, such as 4 of 5. Silent retries until green hide regressions." },
    ],
  },
};

export default extra;
