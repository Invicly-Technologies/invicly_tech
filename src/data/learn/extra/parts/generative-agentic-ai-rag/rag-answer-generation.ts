import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "rag-answer-generation/rag-answer-citation-contract": {
    plain: [
      "When a knowledge assistant answers a question, people need to know where the answer came from. A citation is a pointer to the exact piece of a document that supports the answer. In this path every document section has a stable ID, such as kb-refunds#s2, so a citation is just that ID.",
      "The trouble is that a language model can write anything, including IDs that look right but do not exist. It can also mention a document it saw in training rather than one you gave it. So you never trust a citation just because the model produced it. Your code checks it.",
      "The check is simple. Before the model runs, your retrieval step already knows which sections it found for this user, after permission filtering. That list is the evidence set. After the model answers, every cited ID must be in that set. If even one is not, the answer is rejected.",
      "Sometimes the right move is not to answer. If the evidence does not cover the question, the assistant abstains and says why, for example no matching policy found. If a person must decide, such as approving a refund exception, it escalates. Both are normal, useful results, not errors.",
    ],
    deepDive: [
      {
        heading: "Designing the answer schema",
        body: "Start with the shape your API returns, not with the prompt. A good answer record has a status that can only be answered, abstained or escalated. It has the answer text, a list of source IDs and a reason field. Each status has rules. An answered result needs non-empty text and at least one source. An abstained or escalated result needs a reason chosen from a short fixed list, plus optional free text for the person reading it.\n\nUsing a fixed list of reason codes, such as no_evidence, conflicting_sources, out_of_scope and needs_approval, makes results countable. Later modules turn these counts into dashboards and evaluation scores. Free text alone cannot be counted reliably.\n\nAsk the model for this shape using structured output if your provider supports it, then validate it again with Pydantic anyway. Structured output reduces malformed JSON; it does not check that IDs are real or permitted.",
        bullets: ["status: answered, abstained or escalated", "text: required when answered", "source_ids: at least one when answered", "reason_code: required when not answered", "Validate in your code even with structured output"],
      },
      {
        heading: "Passing the evidence set safely",
        body: "The evidence set must come from your retrieval code, never from the model's own output. In Pydantic v2 you can pass it at validation time with model_validate(data, context={'visible_ids': ids}). A model validator then reads info.context and compares each cited ID with that set. The model has no way to change the context because it never touches it.\n\nBuild the evidence set after the permission filter. If retrieval found ten chunks but the caller may only see six, the set holds six IDs. The prompt should also contain only those six chunks, each labelled with its ID, so the model has nothing else to cite.\n\nKeep the set per request. Caching it across users or sessions is a common way to leak a hidden source ID into someone else's answer.",
        visual: {
          type: "sequence",
          title: "Who supplies which part of the check",
          actors: ["API handler", "Retriever", "Model", "Validator"],
          messages: [
            { from: 0, to: 1, label: "Search with caller scope" },
            { from: 1, to: 0, label: "Permitted chunks and their IDs" },
            { from: 0, to: 2, label: "Prompt with labelled chunks only" },
            { from: 2, to: 0, label: "JSON: status, text, source_ids" },
            { from: 0, to: 3, label: "Validate with context visible_ids" },
            { from: 3, to: 0, label: "Valid answer, or error to abstain" },
          ],
        },
      },
      {
        heading: "What to do when validation fails",
        body: "A failed check has three possible responses. You can retry once, telling the model which IDs were invalid; this often works for formatting slips. You can abstain with reason_code invalid_citation, which is safe and honest. Or you can escalate if the question matters enough that a person should look.\n\nDo not repair the answer by deleting the bad citation and keeping the text. The text may depend on the invented source, so removing the ID leaves an unsupported claim with a clean-looking citation list.\n\nLog every failure with the request ID, the invalid IDs and the evidence set size, but not the full document text. These logs show whether failures come from a weak prompt, a model change or a retrieval problem that leaves the model with too little to cite.",
        bullets: ["Retry at most once, with the invalid IDs named", "Otherwise abstain with invalid_citation", "Never strip bad IDs and keep the text", "Log IDs and counts, not content"],
      },
      {
        heading: "Abstain or escalate: drawing the line",
        body: "Abstaining means the system cannot answer from what it has. Typical causes are no relevant evidence, evidence below your score threshold, or a question outside the assistant's topic. The user gets a short honest message and, ideally, a pointer to where to ask.\n\nEscalating means a person should act. The question may be answerable, but the answer would grant something, such as an exception, or the sources conflict, or the user is asking about their own case. The escalation record carries the reason, the question and the source IDs already found, so the person does not start from zero.\n\nWrite these rules down as a small table and test each row. A test that sends a question with no matching document must get abstained with no_evidence. A test that asks for an exception must get escalated with needs_approval.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "The three outcomes of one request",
        columns: [
          { title: "Answered", points: ["Text plus one or more source IDs", "Every ID in the caller's evidence set", "Claims backed by those sources"] },
          { title: "Abstained", points: ["No text claims", "Reason such as no_evidence", "Optional pointer to a human channel"] },
          { title: "Escalated", points: ["A person must decide or act", "Reason such as needs_approval", "Carries question and sources found"] },
        ],
      },
    ],
    examples: [
      {
        title: "Catching an invented citation",
        explanation: "Prerequisites: the deterministic model stub from module 1 and the retriever from module 4. Step 1: a staff user asks how long refunds take. Retrieval returns kb-refunds#s2 and kb-faq#s4, both visible to staff. Step 2: the stub is scripted to answer and cite kb-refunds#s2 and kb-refunds#s9. Step 3: validation fails because kb-refunds#s9 is not in the evidence set. Expected evidence: a ValidationError naming the bad ID, and an API response with status abstained and reason_code invalid_citation. Cleanup: none; the stub keeps everything local.",
        code: {
          lang: "python",
          code: "from pydantic import ValidationError\n\nvisible = {'kb-refunds#s2', 'kb-faq#s4'}\nraw = {'status': 'answered', 'text': 'Refunds take 30 days.',\n       'source_ids': ['kb-refunds#s2', 'kb-refunds#s9']}\ntry:\n    answer = Answer.model_validate(raw, context={'visible_ids': visible})\nexcept ValidationError as e:\n    answer = Answer(status='abstained', reason='invalid_citation')\n    print(e.errors()[0]['msg'])\nprint(answer.status)  # abstained",
        },
      },
      {
        title: "A hidden document never reaches the answer",
        explanation: "Two scopes exist: staff and finance. The finance-only document fin-payroll#s1 mentions bonus dates. Step 1: a staff user asks about bonus dates. Step 2: retrieval with the staff scope returns nothing relevant, so the evidence set is empty. Step 3: even if a badly behaved model cites fin-payroll#s1, the validator rejects it because the ID is not in the staff evidence set. Step 4: the API returns abstained with no_evidence. Expected evidence: a test that asserts the response never contains fin-payroll#s1 for the staff scope, and does contain it for the finance scope.",
        code: {
          lang: "python",
          code: "def test_staff_cannot_cite_finance_doc(client_for):\n    r = client_for('staff').ask('When are bonuses paid?')\n    assert r['status'] == 'abstained'\n    assert 'fin-payroll#s1' not in r['source_ids']\n\ndef test_finance_can_cite_finance_doc(client_for):\n    r = client_for('finance').ask('When are bonuses paid?')\n    assert r['status'] == 'answered'\n    assert 'fin-payroll#s1' in r['source_ids']",
        },
      },
    ],
    cheatSheet: [
      "Statuses: answered, abstained, escalated; every non-answer needs a reason code",
      "Cite stable section IDs (kb-refunds#s2), never titles or URLs written by the model",
      "Evidence set = retrieved chunks after the permission filter, built per request",
      "Pydantic v2: model_validate(data, context={...}); read info.context in a validator",
      "Any unknown or hidden ID fails the answer; do not strip it and keep the text",
      "Structured output fixes JSON shape, not truth; always validate IDs in your code",
      "Abstain = cannot answer from evidence; escalate = a person must decide or act",
    ],
    quiz: [
      {
        q: "Where should the list of allowed citation IDs come from?",
        options: ["The model's own answer", "The retrieval step for this caller, after permission filtering", "All IDs in the documents table", "A list cached from the previous user"],
        answer: 1,
        why: "Only the permitted retrieval results for this request show what the model was given and what the caller may see.",
      },
      {
        q: "The model cites two IDs and one is not in the evidence set. What is the safest default?",
        options: ["Remove the bad ID and return the answer", "Return the answer with a warning", "Reject the answer, then retry once or abstain", "Look the ID up in the full corpus and accept it if it exists"],
        answer: 2,
        why: "The text may rely on the invalid source, so the whole answer is untrusted.",
      },
      {
        q: "A user asks for a refund exception that policy says a manager must approve. What status fits?",
        options: ["Escalated", "Answered", "Abstained", "Error"],
        answer: 0,
        why: "A person has to decide, which is what escalation means.",
      },
      {
        q: "Why use fixed reason codes as well as free text?",
        options: ["Models cannot write free text", "Reason codes are shorter to store", "Free text is not allowed in JSON", "Codes can be counted and tested reliably"],
        answer: 3,
        why: "Fixed codes let you count abstentions by cause and write exact test assertions.",
      },
      {
        q: "Your provider supports structured output with a JSON schema. What does it guarantee?",
        options: ["The cited IDs exist", "The answer is factually correct", "The output follows the schema's shape", "The caller may see every cited document"],
        answer: 2,
        why: "Structured output controls format; existence, permission and support still need your checks.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write three answer records as JSON: one answered, one abstained, one escalated, for questions about the synthetic refund policy.",
        hint: "Every record needs a status; non-answers need a reason code.",
        solution: "{\"status\": \"answered\", \"text\": \"Refunds are paid within 30 days.\", \"source_ids\": [\"kb-refunds#s2\"]}\n{\"status\": \"abstained\", \"source_ids\": [], \"reason\": \"no_evidence\"}\n{\"status\": \"escalated\", \"source_ids\": [\"kb-refunds#s3\"], \"reason\": \"needs_approval\"}",
      },
      {
        level: "medium",
        task: "Extend the Answer model so that abstained and escalated results must have a reason from a fixed set, and answered results must not have one.",
        hint: "Use a Literal type for the reason and add rules to the after validator.",
        solution: "from typing import Literal\nReason = Literal['no_evidence', 'invalid_citation', 'conflicting_sources', 'needs_approval', 'out_of_scope']\nclass Answer(BaseModel):\n    status: Literal['answered', 'abstained', 'escalated']\n    text: str = ''\n    source_ids: list[str] = []\n    reason: Reason | None = None\n    @model_validator(mode='after')\n    def rules(self):\n        if (self.status == 'answered') == (self.reason is not None):\n            raise ValueError('reason required exactly when not answered')\n        return self",
      },
      {
        level: "hard",
        task: "Write a pytest suite that runs ten fixture questions for both the staff and finance scopes and fails if any response cites an ID outside that scope's visible documents.",
        hint: "Load each scope's visible IDs straight from the documents table in a fixture, independent of the retriever.",
        solution: "import pytest\nSCOPES = ['staff', 'finance']\n\n@pytest.mark.parametrize('scope', SCOPES)\n@pytest.mark.parametrize('question', load_fixture_questions())\ndef test_no_cross_scope_citations(scope, question, client_for, visible_ids_for):\n    r = client_for(scope).ask(question)\n    leaked = set(r['source_ids']) - visible_ids_for(scope)\n    assert not leaked, f'{scope} saw {leaked}'",
      },
    ],
    faq: [
      { q: "Can I just ask the model to only cite real sources?", a: "You should ask, but you cannot rely on it. Models follow instructions most of the time, not every time, so the check must be in code." },
      { q: "Should citations point to whole documents or sections?", a: "Sections or chunks are better because a reader can find the exact supporting text. Keep the document ID inside the section ID so you can group them later." },
      { q: "Is abstaining a failure?", a: "No. Abstaining when the evidence is missing is the correct behaviour. A wrong confident answer is the real failure." },
      { q: "Do I need a hosted model to practise this?", a: "No. A deterministic stub that returns scripted JSON lets you test every path, including invented citations, for free and offline." },
    ],
  },

  "rag-answer-generation/rag-conflicting-source-handling": {
    plain: [
      "Company documents change. A refund policy might move from 14 days to 30 days, but the old FAQ page still says 14. A support agent might write a ticket note with a workaround that later stops being true. If your assistant retrieves all of these, it sees conflicting answers.",
      "A model left alone will often pick one at random, or mix them into a vague answer. That is risky. The fix is to decide, in code, which sources to trust before the model ever sees them, using information you stored when the documents were ingested.",
      "Three pieces of information do most of the work. The version tells you which copy of a document is newest. The effective date tells you when the content starts to apply. The source type, such as policy, FAQ or ticket note, tells you how authoritative it is.",
      "Sometimes two current, official sources really disagree. Then the assistant should not guess. It should say that the sources conflict, show both, and send the question to a person who can fix the documents. This also helps the content owners find mistakes.",
    ],
    deepDive: [
      {
        heading: "Metadata that makes freshness possible",
        body: "You cannot resolve conflicts later if you did not record the facts earlier. Each chunk in the corpus from module 3 should carry its document ID, version number, effective_from date, optional effective_to date, source type and owner. Store these as columns, not just inside text, so retrieval queries can filter on them.\n\nWith this metadata the simplest rules go straight into SQL. Filter out rows whose effective_from is after today or whose effective_to is before today. Join to a table of current versions, or filter on a superseded flag set at ingestion, so old versions are never candidates. The model then sees fewer contradictions to begin with.\n\nKeep old versions in the database for audit and for questions like what was the policy last March. Just exclude them from normal retrieval.",
        bullets: ["doc_id, version, effective_from, effective_to", "kind: policy, faq or ticket_note", "owner: who can fix the document", "superseded flag or a current-version table", "Filter in SQL before ranking"],
      },
      {
        heading: "Authority beats recency across source types",
        body: "Date alone is a poor tie-breaker. A ticket note written yesterday is newer than the official policy from last year, but it is not more trustworthy. So rank first by an authority order you agree with the content owners, then by date within the same type.\n\nA typical order is: signed policy, then product documentation, then FAQ, then internal ticket notes. Write this order in one place in your code, test it, and show it in the answer's provenance so readers know why one source won.\n\nWhen a lower-authority source contradicts a higher one, you have two jobs. Answer from the higher-authority source. Then record the contradiction, because the lower source is probably stale and someone should update it. A weekly report of these cases is cheap and very useful.",
        visual: {
          type: "layers",
          title: "Example authority order",
          layers: [
            { label: "Signed policy", detail: "Owned by legal or the policy team" },
            { label: "Product documentation", detail: "Owned by the product team" },
            { label: "FAQ", detail: "Summaries that can lag behind policy" },
            { label: "Ticket notes", detail: "Useful context, lowest authority" },
          ],
        },
      },
      {
        heading: "Detecting real contradictions",
        body: "After filtering, some conflicts remain. Two current policies from different teams might give different limits. You can detect many of these without a model if key facts are tagged at ingestion, for example a topic key refund_window_days with a value. Two current chunks with the same key and different values are a conflict.\n\nWhere facts are not tagged, you can ask the model to report conflicts as part of its structured output: a list of pairs of source IDs that disagree, each with a one-line description. Validate those IDs exactly as you validate citations.\n\nTreat model-reported conflicts as signals, not proof. Sample them for human review, and prefer tagged facts for the policies that matter most, such as money, safety and legal terms.",
      },
      {
        heading: "Writing an answer that flags uncertainty",
        body: "When a conflict is resolved by your rules, answer normally and add a short provenance note, for example based on the refund policy version 4, effective 1 March 2026. Readers can see what the answer rests on.\n\nWhen a conflict is unresolved, use a conflicts field in the response with the source IDs involved and set the status to escalated with reason conflicting_sources. The text can explain the disagreement in plain words, such as the policy says 30 days, the finance guide says 21 days, but it should not choose between them.\n\nMissing evidence is a related case. If the question asks about a product or region the corpus does not cover, say that clearly instead of answering from a nearby but different document. Test both cases with fixtures.",
        bullets: ["Resolved: answer plus provenance note", "Unresolved: escalate with conflicting_sources", "List the disagreeing source IDs", "Missing: abstain with no_evidence"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Kinds of disagreement and what to do",
        root: "Conflicting snippets",
        children: [
          { label: "Old version vs new version", children: ["Filter superseded in SQL", "Keep old ones for audit"] },
          { label: "Future-dated content", children: ["Skip until effective_from", "Mention upcoming change if useful"] },
          { label: "Lower vs higher authority", children: ["Answer from higher authority", "Report the stale source"] },
          { label: "Two current, equal authority", children: ["Do not choose", "Escalate with both IDs"] },
        ],
      },
    ],
    examples: [
      {
        title: "Old FAQ versus current policy",
        explanation: "Synthetic data: kb-refunds version 4 (policy, effective 2026-03-01) says 30 days. kb-faq version 2 (FAQ, effective 2025-06-01) says 14 days. Step 1: retrieval returns both. Step 2: the usable() filter keeps both, since both are current versions of different documents. Step 3: ranking puts the policy first because policy outranks FAQ. Step 4: a tagged fact check finds refund_window_days with values 30 and 14, so the answer cites the policy and adds a stale-source record for kb-faq. Expected evidence: answer says 30 days, cites kb-refunds#s2, and the stale report lists kb-faq#s4.",
        code: {
          lang: "python",
          code: "facts = [('kb-refunds#s2', 'policy', 30), ('kb-faq#s4', 'faq', 14)]\nAUTH = {'policy': 3, 'faq': 2, 'ticket_note': 1}\nranked = sorted(facts, key=lambda f: AUTH[f[1]], reverse=True)\nwinner, others = ranked[0], ranked[1:]\nstale = [sid for sid, _, v in others if v != winner[2]]\nprint(winner[0], stale)  # kb-refunds#s2 ['kb-faq#s4']",
        },
      },
      {
        title: "Two current policies disagree",
        explanation: "Synthetic data: kb-refunds#s2 (policy, effective 2026-03-01) says 30 days and fin-guide#s3 (policy, effective 2026-04-01, visible to the caller) says 21 days. Both are current and equally authoritative. Step 1: filtering keeps both. Step 2: the fact check finds a conflict at the same authority level. Step 3: the response is escalated with reason conflicting_sources and a conflicts list. Expected evidence: no number is presented as the answer; both source IDs appear; the escalation record names the policy owners. Rollback: none needed; the fix is a content change by the owners.",
        code: {
          lang: "json",
          code: "{\n  \"status\": \"escalated\",\n  \"reason\": \"conflicting_sources\",\n  \"text\": \"The refund policy says 30 days; the finance guide says 21 days.\",\n  \"source_ids\": [\"kb-refunds#s2\", \"fin-guide#s3\"],\n  \"conflicts\": [[\"kb-refunds#s2\", \"fin-guide#s3\"]]\n}",
        },
      },
    ],
    cheatSheet: [
      "Store version, effective_from, effective_to, kind and owner on every chunk",
      "Filter superseded and out-of-date rows in SQL, before ranking",
      "Rank by authority first, then by effective date within the same kind",
      "Tag key facts (refund_window_days = 30) so conflicts can be found without a model",
      "Unresolved conflict: status escalated, reason conflicting_sources, list both IDs",
      "Keep old versions for audit; exclude them from normal retrieval",
    ],
    quiz: [
      {
        q: "Which metadata lets you skip a policy that only starts next month?",
        options: ["Version number", "Owner", "effective_from date", "Chunk length"],
        answer: 2,
        why: "effective_from records when content starts to apply, so future-dated rows can be filtered out.",
      },
      {
        q: "A ticket note from yesterday contradicts the current signed policy. What should the answer use?",
        options: ["The policy, and report the note as conflicting", "The ticket note, because it is newer", "Both, averaged", "Neither; always abstain"],
        answer: 0,
        why: "Authority outranks recency across source types, and the contradiction should be reported.",
      },
      {
        q: "Why filter superseded versions in the query instead of telling the model to ignore them?",
        options: ["Models cannot read dates", "SQL is faster than any model", "The prompt would be too long", "A code rule is applied every time and can be tested"],
        answer: 3,
        why: "Deterministic filters behave the same on every request; prompt instructions do not.",
      },
      {
        q: "Two current policies of equal authority give different values. What is the right status?",
        options: ["Answered with the larger value", "Escalated with conflicting_sources", "Abstained with no_evidence", "Answered with the newer value"],
        answer: 1,
        why: "There is evidence, but it disagrees and a person must resolve it.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add effective_from, effective_to and kind columns to your chunks table and write a query that returns only chunks in effect today.",
        hint: "effective_to can be NULL, meaning no end date.",
        solution: "ALTER TABLE chunks\n  ADD COLUMN effective_from date NOT NULL DEFAULT current_date,\n  ADD COLUMN effective_to date,\n  ADD COLUMN kind text NOT NULL DEFAULT 'faq';\n\nSELECT id FROM chunks\nWHERE effective_from <= current_date\n  AND (effective_to IS NULL OR effective_to >= current_date);",
      },
      {
        level: "medium",
        task: "Write a function that takes ranked chunks with tagged facts and returns either a winner or a conflict list when equal-authority sources disagree.",
        hint: "Group by fact key, then compare values among chunks that share the highest authority.",
        solution: "def resolve(chunks, auth):\n    top = max(auth[c.kind] for c in chunks)\n    best = [c for c in chunks if auth[c.kind] == top]\n    values = {c.fact_value for c in best}\n    if len(values) > 1:\n        return None, [c.id for c in best]\n    return best[0], []",
      },
      {
        level: "hard",
        task: "Create four fixture cases (superseded version, future-dated policy, stale FAQ, equal-authority conflict) and a test that checks the status and cited IDs for each.",
        hint: "Seed a fresh test schema per run and use the stub model so results are deterministic.",
        solution: "CASES = [\n  ('superseded', 'answered', {'kb-refunds#s2'}),\n  ('future_dated', 'answered', {'kb-refunds#s2'}),\n  ('stale_faq', 'answered', {'kb-refunds#s2'}),\n  ('equal_conflict', 'escalated', {'kb-refunds#s2', 'fin-guide#s3'}),\n]\n@pytest.mark.parametrize('case,status,ids', CASES)\ndef test_conflicts(case, status, ids, seeded_client):\n    r = seeded_client(case).ask('How long do refunds take?')\n    assert r['status'] == status\n    assert set(r['source_ids']) == ids",
      },
    ],
    faq: [
      { q: "Should I delete old document versions?", a: "Usually not. Keep them for audit and historical questions, but exclude them from normal retrieval with a superseded flag or a current-version table." },
      { q: "Can the model decide which source is right?", a: "It can help spot disagreements, but the trust rules should live in your code. That keeps decisions consistent and testable." },
      { q: "What if a document has no effective date?", a: "Use the publish or ingest date as a fallback and record that it is a fallback. Ask the content owner to add a real date." },
    ],
  },

  "rag-answer-generation/rag-support-retrieval-evals": {
    plain: [
      "When the assistant gets a question wrong, you need to know why. Maybe the right document was never loaded. Maybe search did not find it. Maybe the permission filter removed it. Maybe the model had it and still wrote the wrong thing. Each cause needs a different fix.",
      "So instead of one score, you measure each stage on its own. For search, you check whether the expected documents came back near the top. For the answer, you check whether each cited source really says what the answer claims.",
      "To do this you need labels. For each test question, write down which source IDs should be found. Do this before you run the system, so the labels reflect the truth and not what the system happened to return.",
      "Then you look at each failure and name the stage that broke first. After a few dozen questions you see patterns, such as most failures being search problems. That tells you where to spend your time.",
    ],
    deepDive: [
      {
        heading: "Labelling a question set",
        body: "Start with 20 to 50 questions written from real support needs, using the synthetic corpus. For each, record the expected source IDs at section level, the expected outcome (answered, abstained or escalated) and the caller scope. Include unanswerable questions with no expected sources, and questions only the finance scope may answer.\n\nSome questions have several acceptable sources, for example the same fact in a policy and in product docs. Record them as a set of acceptable IDs, or as groups where any one member counts. Decide this rule before scoring.\n\nStore the set as a versioned JSON or YAML file in the repository. When documents change, update the labels in the same commit, so scores stay comparable over time.",
        bullets: ["question, scope, expected_ids, expected_outcome", "Include unanswerable and denied cases", "Allow groups of equivalent sources", "Version labels with the corpus"],
      },
      {
        heading: "Recall@k, MRR and nDCG",
        body: "Recall@k is the share of expected sources found in the top k results. With expected sources A and B, and only A in the top 5, recall@5 is 0.5. Choose k to match how many chunks you actually pass to the model; recall@20 is irrelevant if you only send 5.\n\nRecall ignores order. Mean reciprocal rank (MRR) adds it: for each question take 1 divided by the rank of the first expected source, then average. First place scores 1, third place 0.33, missing scores 0.\n\nnDCG (normalised discounted cumulative gain) gives credit for every relevant result, discounted by how far down it appears, and compares the result to the ideal order. It is useful when several sources matter and you rerank. For a small project, recall@k and MRR are usually enough.",
        visual: {
          type: "compare",
          title: "Three retrieval metrics",
          columns: [
            { title: "Recall@k", points: ["Found expected sources in top k?", "Ignores order inside k", "Match k to what you send the model"] },
            { title: "MRR", points: ["Rank of the first relevant hit", "1, 0.5, 0.33 ... or 0", "Good when one source is enough"] },
            { title: "nDCG@k", points: ["Credit for all relevant hits", "Discounted by position", "Useful after reranking"] },
          ],
        },
      },
      {
        heading: "Citation support is a separate score",
        body: "Retrieval metrics say whether the right sources were found. They do not say whether the answer used them correctly. Citation support asks, for each claim in the answer, whether the cited passage actually states it.\n\nStart with cheap deterministic checks: every cited ID is in the evidence set, and at least one cited ID is in the expected set. Then check support itself. For a small set, a person can mark each claim supported, partly supported or unsupported. For larger sets, a model grader can do it, but calibrate it first against a sample of human labels and report how often they agree.\n\nTrack two numbers: citation precision (share of citations that support their claim) and claim coverage (share of claims that have a supporting citation). An answer can have perfect precision and still leave half its claims uncited.",
        bullets: ["Deterministic first: IDs valid and expected", "Citation precision: citations that support claims", "Claim coverage: claims with support", "Calibrate any model grader against people"],
      },
      {
        heading: "Classifying failures by stage",
        body: "Walk each failed question through the pipeline in order and stop at the first broken stage. Ingestion: is the expected section in the index, at the current version, with sensible text? If not, it is an ingestion failure. Search: run retrieval without the permission filter. If the section is missing from the top k, search failed. Permission filter: run with the filter. If the section disappears for a caller who should see it, or a denied section appears, the filter failed. Generation: the evidence was there, but the answer was wrong, unsupported or cited the wrong ID.\n\nRecord the stage in a results file next to each question. A table of counts per stage after each change is the most useful single view of your pipeline.",
        visual: {
          type: "flow",
          title: "Diagnosis order for one failed question",
          steps: [
            { label: "Is it indexed?", detail: "No: ingestion failure" },
            { label: "In top k unfiltered?", detail: "No: search failure" },
            { label: "Still there filtered?", detail: "Wrong result: permission failure" },
            { label: "Answer correct and supported?", detail: "No: generation failure" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The evaluation loop",
        steps: [
          { label: "Label questions", detail: "Expected IDs and outcomes" },
          { label: "Run pipeline", detail: "Save ranked IDs and answers" },
          { label: "Score each stage", detail: "Recall, MRR, support" },
          { label: "Classify failures", detail: "Earliest broken stage" },
          { label: "Fix one stage", detail: "Then rerun the same set" },
        ],
      },
    ],
    examples: [
      {
        title: "Scoring a five-question run",
        explanation: "Prerequisites: a labels file and saved ranked IDs from one run, both local. Step 1: load both. Step 2: compute recall@5 and reciprocal rank for answerable questions. Step 3: skip unanswerable ones for recall and check their status instead. Expected evidence: a printed summary such as recall@5 = 0.80, MRR = 0.70, abstention correct 1 of 1. Keep the output file in the repository under evals/results with the commit hash in the name so you can compare runs.",
        code: {
          lang: "python",
          code: "import json, statistics\nlabels = json.load(open('evals/labels.json'))\nruns = json.load(open('evals/run.json'))\nrec, rr, abst = [], [], []\nfor q in labels:\n    got = runs[q['id']]\n    if not q['expected_ids']:\n        abst.append(got['status'] == 'abstained')\n        continue\n    exp = set(q['expected_ids'])\n    rec.append(recall_at_k(exp, got['ranked_ids'], 5))\n    rr.append(reciprocal_rank(exp, got['ranked_ids']))\nprint(f'recall@5={statistics.mean(rec):.2f} MRR={statistics.mean(rr):.2f}')\nprint(f'abstention correct {sum(abst)} of {len(abst)}')",
        },
      },
      {
        title: "Tracing one failure to its stage",
        explanation: "Question: what is the VAT rate on training courses? Expected source: kb-vat#s3. Step 1: SELECT the section by ID; it exists at the current version, so ingestion is fine. Step 2: run retrieval without the scope filter; kb-vat#s3 ranks 9th, outside the top 5. Search failed. Step 3: inspect why. The question says training courses while the document says workshops, so keyword search misses it and vector search ranks it low. Fix: add the synonym to the hybrid query or the chunk's metadata, then rerun the full set. Expected evidence: kb-vat#s3 in the top 5 and no drop in other questions.",
      },
    ],
    cheatSheet: [
      "Label expected source IDs and outcomes before running the system",
      "recall@k = expected found in top k / expected; set k to what you send the model",
      "Reciprocal rank = 1 / rank of first expected source; MRR is the mean",
      "Unanswerable questions: skip recall, score correct abstention",
      "Citation precision and claim coverage are separate from retrieval scores",
      "Diagnose in order: ingestion, search, permission filter, generation",
      "Save results per commit so runs are comparable",
    ],
    quiz: [
      {
        q: "Expected sources are A, B and C. The top 5 holds A and C. What is recall@5?",
        options: ["0.33", "0.67", "1.0", "0.4"],
        answer: 1,
        why: "Two of the three expected sources were found: 2 / 3 = 0.67.",
      },
      {
        q: "The first relevant result for a question is at rank 4. What is its reciprocal rank?",
        options: ["4", "0.4", "0.75", "0.25"],
        answer: 3,
        why: "Reciprocal rank is 1 divided by the rank: 1 / 4 = 0.25.",
      },
      {
        q: "The right section is in the top 3, but the answer states a number the section does not contain. Which stage failed?",
        options: ["Generation", "Search", "Ingestion", "Permission filter"],
        answer: 0,
        why: "Retrieval delivered the evidence; the model produced an unsupported claim.",
      },
      {
        q: "Why label expected sources before running the system?",
        options: ["It is faster", "Labels after the run tend to copy the system's own mistakes", "The metrics need labels in a fixed order", "Models cannot run without labels"],
        answer: 1,
        why: "Seeing the output first biases the labels toward what the system returned.",
      },
      {
        q: "An expected section is visible to finance users only. A finance user's query loses it, but an unfiltered query finds it at rank 2. Which stage failed?",
        options: ["Search", "Generation", "Permission filter", "Ingestion"],
        answer: 2,
        why: "The source is found without the filter and wrongly removed with it for an allowed caller.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write five labelled questions for the synthetic corpus, including one unanswerable and one finance-only question.",
        hint: "Each entry needs id, question, scope, expected_ids and expected_outcome.",
        solution: "[\n {\"id\": \"q1\", \"question\": \"How long do refunds take?\", \"scope\": \"staff\", \"expected_ids\": [\"kb-refunds#s2\"], \"expected_outcome\": \"answered\"},\n {\"id\": \"q2\", \"question\": \"What is the VAT rate on workshops?\", \"scope\": \"staff\", \"expected_ids\": [\"kb-vat#s3\"], \"expected_outcome\": \"answered\"},\n {\"id\": \"q3\", \"question\": \"Do we sell in Mars colonies?\", \"scope\": \"staff\", \"expected_ids\": [], \"expected_outcome\": \"abstained\"},\n {\"id\": \"q4\", \"question\": \"When are bonuses paid?\", \"scope\": \"finance\", \"expected_ids\": [\"fin-payroll#s1\"], \"expected_outcome\": \"answered\"},\n {\"id\": \"q5\", \"question\": \"Can I get a refund after 60 days?\", \"scope\": \"staff\", \"expected_ids\": [\"kb-refunds#s3\"], \"expected_outcome\": \"escalated\"}\n]",
      },
      {
        level: "medium",
        task: "Write a function that computes citation precision for one answer, given the cited IDs and a set of IDs a reviewer marked as supporting.",
        hint: "Handle an answer with no citations without dividing by zero.",
        solution: "def citation_precision(cited: list[str], supporting: set[str]) -> float | None:\n    if not cited:\n        return None  # report separately: answer had no citations\n    return sum(1 for c in cited if c in supporting) / len(cited)\n\nassert citation_precision(['a', 'b'], {'a'}) == 0.5",
      },
      {
        level: "hard",
        task: "Write a classify_failure function that takes the labels, index lookup, unfiltered results, filtered results and answer for one question and returns ingestion, search, permission, generation or ok.",
        hint: "Check the stages in pipeline order and return at the first failure.",
        solution: "def classify_failure(exp, in_index, unfiltered, filtered, answer, k=5):\n    if exp and not all(in_index(e) for e in exp):\n        return 'ingestion'\n    if exp and not exp & set(unfiltered[:k]):\n        return 'search'\n    if exp and not exp & set(filtered[:k]):\n        return 'permission'\n    if set(filtered) - answer['visible_ids']:\n        return 'permission'  # denied source leaked in\n    if not answer['correct'] or not answer['supported']:\n        return 'generation'\n    return 'ok'",
      },
    ],
    faq: [
      { q: "How many test questions do I need?", a: "Twenty to fifty well-chosen questions are enough to find patterns in a small project. Cover each request type, including unanswerable and denied cases, rather than chasing volume." },
      { q: "Is a model grader good enough to score answers?", a: "It can help at scale, but check it against human labels on a sample first and report the agreement rate. Use deterministic checks wherever they work." },
      { q: "Which k should I use for recall@k?", a: "Use the number of chunks you actually pass to the model. Recall at a larger k only tells you what reranking could recover." },
    ],
  },
};

export default extra;
