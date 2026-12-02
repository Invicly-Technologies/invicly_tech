import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "rag-answer-generation/rag-answer-citation-contract": {
    summary:
      "A grounded answer is a typed record, not free text: a status, the answer text, the source IDs it relies on and, when there is no answer, a reason. Your code checks every cited ID against the evidence that was actually retrieved for this caller, so a model cannot cite a document it never saw or one the caller is not allowed to see. When the check fails or the evidence is thin, the assistant abstains or escalates instead of guessing.",
    analogy: "A citation contract works like an expense claim: every line needs a receipt, and the finance team checks that each receipt is real and belongs to you before paying.",
    visuals: [
      {
        type: "flow",
        title: "From retrieved evidence to a checked answer",
        steps: [
          { label: "Retrieve for caller", detail: "Only chunks the caller's scope allows" },
          { label: "Number the evidence", detail: "Each chunk keeps its stable source ID" },
          { label: "Generate", detail: "Model returns status, text, source_ids, reason" },
          { label: "Validate schema", detail: "Reject malformed or missing fields" },
          { label: "Check citations", detail: "Every ID must be in this request's evidence set" },
          { label: "Return or abstain", detail: "Failed checks become abstain or escalate" },
        ],
      },
    ],
    keyPoints: [
      "The response has three outcomes: answered, abstained or escalated, each with required fields.",
      "Citations are stable source IDs such as kb-refunds#s2, never page titles or URLs the model typed.",
      "The allowed set of IDs comes from the retrieval step for this caller, passed in by your code.",
      "A citation to an unknown or hidden ID fails the whole answer; you do not silently drop it.",
      "Abstain when evidence is missing; escalate when a person must decide or the request is out of policy.",
    ],
    terms: [
      { term: "Grounded answer", meaning: "An answer whose claims come from supplied evidence, not the model's memory." },
      { term: "Source ID", meaning: "A stable identifier for a document section, such as kb-refunds#s2." },
      { term: "Evidence set", meaning: "The source IDs retrieved and permitted for this request and caller." },
      { term: "Abstain", meaning: "Decline to answer because the evidence does not support one." },
      { term: "Escalate", meaning: "Hand the request to a person, with a reason, instead of answering." },
    ],
    example: {
      lang: "python",
      caption: "Pydantic v2: the caller's visible IDs arrive through validation context, not from the model.",
      code: "from typing import Literal\nfrom pydantic import BaseModel, ValidationInfo, model_validator\nclass Answer(BaseModel):\n    status: Literal['answered', 'abstained', 'escalated']\n    text: str = ''\n    source_ids: list[str] = []\n    reason: str | None = None\n    @model_validator(mode='after')\n    def check_sources(self, info: ValidationInfo):\n        visible = (info.context or {}).get('visible_ids', set())\n        if self.status == 'answered' and not self.source_ids:\n            raise ValueError('an answer needs at least one source')\n        if bad := [s for s in self.source_ids if s not in visible]:\n            raise ValueError(f'unknown or hidden sources: {bad}')\n        return self",
    },
    pitfalls: [
      "Trusting that a source ID exists because it looks plausible; models invent IDs that match your naming pattern.",
      "Checking citations against the whole corpus instead of this caller's evidence set, which lets hidden documents through.",
      "Returning an empty answer with status answered when the model gave up; require a reason for every non-answer.",
    ],
    check: [
      { q: "Why check citations against the retrieved evidence set rather than the full document table?", a: "Because the full table includes documents the caller cannot see and documents the model was never shown, so a match there proves nothing." },
      { q: "What should happen when the model cites one valid ID and one unknown ID?", a: "Reject the answer and abstain or retry; a partly invented citation list means the answer cannot be trusted." },
      { q: "When do you escalate instead of abstaining?", a: "When a person needs to act or decide, for example a policy exception, rather than when the knowledge base simply lacks the answer." },
    ],
  },

  "rag-answer-generation/rag-conflicting-source-handling": {
    summary:
      "Real corpora contain old versions, drafts, forum notes and policies that disagree. Before generation, your code ranks evidence by authority, effective date and version, and removes anything superseded or not yet in effect. When two current, authoritative snippets still disagree, the answer says so and flags the conflict instead of quietly picking one.",
    analogy: "It is like checking a train timetable: you trust the current official timetable over an old printout or a friend's message, and if two official notices disagree you warn the traveller.",
    visuals: [
      {
        type: "flow",
        title: "Freshness and provenance rules before generation",
        steps: [
          { label: "Drop superseded", detail: "Keep only the latest version of each document" },
          { label: "Check effective date", detail: "Skip future-dated and expired content" },
          { label: "Rank by authority", detail: "Policy above FAQ above ticket notes" },
          { label: "Detect conflicts", detail: "Same topic key, different values" },
          { label: "Answer or flag", detail: "Resolved answer, or a conflict note and escalation" },
        ],
      },
    ],
    keyPoints: [
      "Freshness rules use metadata stored at ingestion: version, effective_from, effective_to and authority.",
      "Superseded versions should usually be filtered in the query, not left for the model to notice.",
      "Authority beats recency across source types: a new forum post does not override the current policy.",
      "An unresolved conflict is a valid outcome; the answer shows both sources and asks a person to confirm.",
    ],
    terms: [
      { term: "Provenance", meaning: "Where a snippet came from: document, version, owner and source URI." },
      { term: "Effective date", meaning: "The date from which a document's content applies." },
      { term: "Superseded", meaning: "Replaced by a newer version of the same document." },
      { term: "Authority rank", meaning: "A fixed order of trust between source types." },
      { term: "Conflict flag", meaning: "A field in the answer that records unresolved disagreement." },
    ],
    example: {
      lang: "python",
      caption: "Deterministic selection: current, in effect, most authoritative first.",
      code: "from datetime import date\n\nAUTHORITY = {'policy': 3, 'faq': 2, 'ticket_note': 1}\n\ndef usable(chunks, today: date):\n    latest = {}\n    for c in chunks:\n        if c.effective_from > today or (c.effective_to and c.effective_to < today):\n            continue\n        best = latest.get(c.doc_id)\n        if best is None or c.version > best.version:\n            latest[c.doc_id] = c\n    return sorted(latest.values(),\n                  key=lambda c: (AUTHORITY[c.kind], c.effective_from), reverse=True)",
    },
    pitfalls: [
      "Leaving old versions in the index and hoping the prompt will tell the model to prefer new ones.",
      "Sorting only by date, so a recent informal note outranks the official policy.",
      "Hiding a real contradiction by letting the model blend two values into one confident answer.",
    ],
    check: [
      { q: "A 2026 FAQ says refunds take 14 days; the current 2025 policy says 30 days. Which wins?", a: "The policy, because authority outranks recency across source types; the FAQ should also be reported as stale or conflicting." },
      { q: "Why filter superseded versions in code instead of in the prompt?", a: "Code applies the rule every time and is testable; a prompt instruction can be ignored or misread." },
      { q: "What should the answer contain when two current policies disagree?", a: "A conflict flag, both source IDs, a short note on what differs and an escalation or confirmation step." },
    ],
  },

  "rag-answer-generation/rag-support-retrieval-evals": {
    summary:
      "A RAG answer can fail at several stages, so one overall score hides the cause. Score retrieval with recall@k and rank metrics against labelled expected sources, score generation by whether each citation really supports its claim, and keep these scores separate. Then classify every failure by the stage that caused it: ingestion, search, permission filtering or generation.",
    visuals: [
      {
        type: "tree",
        title: "Where a wrong answer can come from",
        root: "Failed question",
        children: [
          { label: "Ingestion", children: ["Document never indexed", "Parse failed", "Wrong or stale version"] },
          { label: "Search", children: ["Indexed but not in top k", "Ranked below noise"] },
          { label: "Permission filter", children: ["Allowed source filtered out", "Denied source leaked in"] },
          { label: "Generation", children: ["Evidence ignored", "Claim not supported", "Wrong citation"] },
        ],
      },
    ],
    keyPoints: [
      "Label expected source IDs for each question before you look at system output.",
      "Recall@k asks how many expected sources appear in the top k; MRR rewards finding the first one early.",
      "Citation support is checked separately: a retrieved source is not proof that the cited text backs the claim.",
      "Unanswerable questions have no expected sources; score them on correct abstention instead.",
      "Diagnose in pipeline order so you fix the earliest broken stage first.",
    ],
    terms: [
      { term: "Recall@k", meaning: "Share of expected sources found in the top k results." },
      { term: "MRR", meaning: "Mean reciprocal rank: average of 1 divided by the rank of the first relevant result." },
      { term: "nDCG", meaning: "A rank metric that gives more credit to relevant results near the top." },
      { term: "Citation support", meaning: "Whether the cited passage actually states what the answer claims." },
      { term: "Failure stage", meaning: "The pipeline step that first went wrong for a question." },
    ],
    example: {
      lang: "python",
      code: "def recall_at_k(expected: set[str], ranked: list[str], k: int) -> float:\n    if not expected:\n        return float('nan')  # unanswerable: score abstention instead\n    return len(expected & set(ranked[:k])) / len(expected)\n\ndef reciprocal_rank(expected: set[str], ranked: list[str]) -> float:\n    for i, sid in enumerate(ranked, start=1):\n        if sid in expected:\n            return 1 / i\n    return 0.0\n\nassert recall_at_k({'kb-refunds#s2', 'kb-vat#s1'}, ['kb-refunds#s2', 'kb-faq#s4'], 2) == 0.5",
    },
    pitfalls: [
      "Labelling expected sources after reading the system's answers, which bakes its mistakes into the labels.",
      "Averaging recall over unanswerable questions as zero or one, which distorts the score.",
      "Blaming the prompt for a wrong answer when the right document was never indexed.",
    ],
    check: [
      { q: "Expected sources are A and B. The top 5 contains B only. What is recall@5?", a: "0.5, because one of the two expected sources was found." },
      { q: "The right chunk is retrieved but the answer cites a different one. Which stage failed?", a: "Generation: retrieval did its job and the model used or cited the evidence wrongly." },
      { q: "How do you tell an ingestion failure from a search failure?", a: "Look the expected source up directly in the index; if it is missing or stale, ingestion failed; if it is there but not in the top k, search failed." },
    ],
  },
};

export default explainers;
