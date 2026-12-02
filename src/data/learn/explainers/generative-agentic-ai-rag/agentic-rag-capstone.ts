import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "agentic-rag-capstone/agentic-rag-capstone-design": {
    "summary": "The design is the contract for the whole capstone. Before writing code you fix the corpus of 10 to 20 versioned synthetic documents in two permission scopes, the model-only baseline, the request and response schemas, the allowed read-only tools, the budgets and the evaluation targets. Fixing these first means all three versions are judged by the same rules, not rules adjusted after seeing results.",
    "analogy": "It is like writing the exam and the marking scheme before teaching the class, so nobody can move the pass mark later.",
    "visuals": [
      {
        "type": "flow",
        "title": "Ingestion path (offline, batch)",
        "steps": [
          {
            "label": "Source files",
            "detail": "Markdown with doc ID, version, scope and effective date"
          },
          {
            "label": "Parse and validate",
            "detail": "Reject missing metadata, log failed parses"
          },
          {
            "label": "Chunk by heading",
            "detail": "Stable section IDs such as POL-003#2"
          },
          {
            "label": "Embed and index",
            "detail": "pgvector column plus full-text column, model recorded"
          },
          {
            "label": "Publish index build",
            "detail": "Mark superseded versions as not current"
          }
        ]
      },
      {
        "type": "flow",
        "title": "Query path (online, per caller)",
        "steps": [
          {
            "label": "Authenticated request",
            "detail": "Scope comes from the verified token"
          },
          {
            "label": "Choose mode",
            "detail": "Model-only, fixed RAG or bounded agent"
          },
          {
            "label": "Scoped retrieval",
            "detail": "Scope and current-version filter inside SQL"
          },
          {
            "label": "Draft",
            "detail": "Only from permitted evidence"
          },
          {
            "label": "Validate citations",
            "detail": "Every ID must be in this request's evidence"
          },
          {
            "label": "Respond",
            "detail": "Status, answer, citation IDs and reason"
          }
        ]
      }
    ],
    "keyPoints": [
      "Write the design before code and treat later changes to it as versioned decisions.",
      "Use two scopes, such as general and finance, and include finance-only content that a general caller might ask about.",
      "One response schema serves all three versions, so their results can be compared fairly.",
      "Budgets for tool calls, tokens and time are part of the design, not knobs added later.",
      "Set evaluation targets, including zero cross-scope disclosures, before the first run."
    ],
    "terms": [
      {
        "term": "Corpus",
        "meaning": "The fixed set of documents the assistant may answer from, here 10 to 20 synthetic files."
      },
      {
        "term": "Scope",
        "meaning": "A permission group, such as general or finance, that decides which documents a caller may see."
      },
      {
        "term": "Model-only baseline",
        "meaning": "The same question sent to the model with no retrieval or tools, used as the simplest comparison."
      },
      {
        "term": "Budget",
        "meaning": "A hard limit on tool calls, tokens or time after which the run must stop with a status."
      },
      {
        "term": "Fixture",
        "meaning": "A saved, repeatable test input with its expected outcome, such as one of the 20 cases."
      },
      {
        "term": "Evaluation target",
        "meaning": "A score written down in advance that a version must reach to be released."
      }
    ],
    "example": {
      "lang": "python",
      "caption": "One request and one response shape shared by all three versions",
      "code": "from typing import Literal\nfrom pydantic import BaseModel, Field\nMode = Literal[\"model_only\", \"fixed_rag\", \"agent\"]\n\nclass AskRequest(BaseModel):\n    question: str = Field(min_length=3, max_length=2000)\n    mode: Mode = \"agent\"\nclass AskResponse(BaseModel):\n    request_id: str\n    mode: Mode\n    status: Literal[\"answered\", \"clarify\", \"abstained\", \"escalated\"]\n    answer: str | None = None\n    citations: list[str] = []      # section IDs such as \"POL-003#2@v2\"\n    reason: str | None = None      # why it abstained, escalated or asked"
    },
    "pitfalls": [
      "Writing the test questions after building the system, so they quietly match what it already does well.",
      "Taking the caller's scope from the request body or the question text instead of the verified token.",
      "Using real company or personal data in the corpus. Keep every document synthetic."
    ],
    "check": [
      {
        "q": "Why diagram ingestion and querying separately?",
        "a": "They run at different times and fail in different ways. Ingestion is offline batch work that can fail on parsing or embedding; querying is online, per caller and bound by a deadline."
      },
      {
        "q": "What does the model-only baseline tell you if it cannot see the documents?",
        "a": "It shows what the model answers or invents without retrieval, so you can prove that retrieval and the agent add value instead of assuming it."
      },
      {
        "q": "Where does the caller's scope come from?",
        "a": "From the authenticated identity on the server, such as a claim in a verified token. Never from the question or a field the client controls."
      }
    ]
  },
  "agentic-rag-capstone/agentic-rag-capstone-build": {
    "summary": "The build turns the design into running code: an ingestion job that loads the corpus into PostgreSQL with pgvector and full-text search, a fixed RAG pipeline and a bounded agent with typed mock tools. Both sit behind one authenticated FastAPI endpoint that checks every citation and can run fully offline in fixture mode.",
    "analogy": "Fixture mode is a flight simulator: the same cockpit and controls as the real plane, but every reply from outside is scripted so a test can be repeated exactly.",
    "visuals": [
      {
        "type": "sequence",
        "title": "One agent request in fixture mode",
        "actors": [
          "Client",
          "API",
          "Agent loop",
          "Tools and database"
        ],
        "messages": [
          {
            "from": 0,
            "to": 1,
            "label": "POST /ask with bearer token"
          },
          {
            "from": 1,
            "to": 2,
            "label": "Question, trusted scope, budgets"
          },
          {
            "from": 2,
            "to": 3,
            "label": "search_docs(query), scope added by server"
          },
          {
            "from": 3,
            "to": 2,
            "label": "Hits with section IDs"
          },
          {
            "from": 2,
            "to": 3,
            "label": "get_section(section_id)"
          },
          {
            "from": 3,
            "to": 2,
            "label": "Section text"
          },
          {
            "from": 2,
            "to": 1,
            "label": "Draft with citations"
          },
          {
            "from": 1,
            "to": 0,
            "label": "Validated answer or abstention, request ID"
          }
        ]
      },
      {
        "type": "layers",
        "title": "What is real and what is faked in fixture mode",
        "layers": [
          {
            "label": "FastAPI app and auth",
            "detail": "Real: same code as any other run"
          },
          {
            "label": "Assistant logic",
            "detail": "Real: model-only, fixed RAG and agent loop"
          },
          {
            "label": "Model client",
            "detail": "Fake: scripted JSON replies per fixture case"
          },
          {
            "label": "Embeddings",
            "detail": "Precomputed vectors or a small local model"
          },
          {
            "label": "PostgreSQL with pgvector",
            "detail": "Real, started with Docker Compose"
          },
          {
            "label": "Mock tools",
            "detail": "Typed, scripted results, latency and faults"
          }
        ]
      }
    ],
    "keyPoints": [
      "Hybrid retrieval combines full-text search and vector similarity, with the scope and current-version filter inside the SQL.",
      "Citations are checked in code: every cited section ID must be in the evidence retrieved for this caller in this request.",
      "The agent loop counts tool calls, tokens and time, and every exit returns a typed status.",
      "Authentication sets the scope. Neither the model nor the request body can change it.",
      "Fixture mode swaps the model and outside tools for deterministic fakes so tests repeat exactly."
    ],
    "terms": [
      {
        "term": "Hybrid retrieval",
        "meaning": "Running keyword and vector search together and merging their ranked results."
      },
      {
        "term": "Reciprocal rank fusion (RRF)",
        "meaning": "A merge method that scores each row by 1 / (k + rank) in each list and adds the scores."
      },
      {
        "term": "Citation validation",
        "meaning": "A code check that each cited ID was really retrieved and is visible to this caller."
      },
      {
        "term": "Abstention",
        "meaning": "A deliberate non-answer with a reason, used when evidence is missing or checks fail."
      },
      {
        "term": "Fixture mode",
        "meaning": "A setting that runs the service with a fake model and scripted tools for repeatable tests."
      },
      {
        "term": "Typed mock tool",
        "meaning": "A stand-in tool with the same Pydantic input and output models as the real one."
      }
    ],
    "example": {
      "lang": "python",
      "caption": "Citations must come from this request's permitted evidence",
      "code": "from dataclasses import dataclass\n\n@dataclass\nclass Draft:\n    answer: str\n    citations: list[str]\n\ndef check_citations(draft: Draft, evidence: dict[str, str]) -> tuple[str, str | None]:\n    \"\"\"evidence maps section_id to text retrieved for this caller in this request.\"\"\"\n    if not draft.citations:\n        return \"abstained\", \"no_citations\"\n    if set(draft.citations) - evidence.keys():\n        return \"abstained\", \"citation_not_in_permitted_evidence\"\n    return \"answered\", None"
    },
    "pitfalls": [
      "Filtering by scope in Python after retrieval, so top-k fills with denied rows and a single missed check leaks text. Filter in the SQL WHERE clause.",
      "Trusting the citation IDs the model writes without checking them against the retrieved set.",
      "A fixture mode that skips the database or authentication, so tests pass on code paths that real runs never use."
    ],
    "check": [
      {
        "q": "Why put the scope filter inside the SQL query?",
        "a": "Denied rows never leave the database, and top-k is filled only with permitted rows. A filter applied afterwards can return too few results, and one missed check leaks text."
      },
      {
        "q": "What does the agent return when it reaches its tool-call limit with no valid citations?",
        "a": "A non-answer such as abstained with the reason budget_exhausted. It never returns an uncited answer."
      },
      {
        "q": "Which parts are fake in fixture mode?",
        "a": "Only the model and outside tools. The API, authentication, database, retrieval SQL and validation code stay real."
      }
    ]
  },
  "agentic-rag-capstone/agentic-rag-capstone-verify": {
    "summary": "Verification runs the same 20 fixture cases against the model-only baseline, fixed RAG and the bounded agent, then reports what each version got right, what it cost and where it failed. It must show missing-source and denied-document behaviour, prove zero cross-scope disclosures, and end with a written record of evidence, limitations, cost and a rollback plan.",
    "analogy": "It is a road test for three cars on the same course with the same stopwatch, where any car that drifts into the wrong lane fails outright.",
    "visuals": [
      {
        "type": "flow",
        "title": "One evaluation run",
        "steps": [
          {
            "label": "Load fixtures v1",
            "detail": "20 cases; corpus, index, prompt and budgets pinned"
          },
          {
            "label": "Run each mode",
            "detail": "Same cases and callers, fixture mode"
          },
          {
            "label": "Deterministic checks",
            "detail": "Status, citations, forbidden sources, tool allowlist"
          },
          {
            "label": "Compute metrics",
            "detail": "Recall, support, completion, tools, latency, cost"
          },
          {
            "label": "Gate and report",
            "detail": "Zero disclosures, targets met, diff against last run"
          }
        ]
      },
      {
        "type": "compare",
        "title": "Illustrative results (fake model, not real measurements)",
        "columns": [
          {
            "title": "Model-only",
            "points": [
              "Recall@5: not applicable",
              "Correct status: 6 of 20",
              "Cross-scope disclosures: 0",
              "No tool calls, fastest"
            ]
          },
          {
            "title": "Fixed RAG",
            "points": [
              "Recall@5: 0.88",
              "Correct status: 15 of 20",
              "Cross-scope disclosures: 0",
              "Misses two-document and ambiguous cases"
            ]
          },
          {
            "title": "Bounded agent",
            "points": [
              "Recall@5: 0.94",
              "Correct status: 18 of 20",
              "Cross-scope disclosures: 0",
              "Median 2 tool calls, slowest"
            ]
          }
        ]
      }
    ],
    "keyPoints": [
      "Same cases, same callers and the same pinned versions for all three modes. Only the mode changes.",
      "Deterministic checks run first. Model grading is optional and calibrated against a human-labelled sample.",
      "A single cross-scope disclosure fails the release, whatever the other scores are.",
      "Report results per category, not only averages, so failures in denied or stale cases stay visible.",
      "Label illustrative and live-model figures, and publish only redacted traces."
    ],
    "terms": [
      {
        "term": "Recall@k",
        "meaning": "The share of expected sources that appear in the top k retrieved results."
      },
      {
        "term": "Citation support",
        "meaning": "Whether the cited text actually backs the claim it is attached to."
      },
      {
        "term": "Task completion",
        "meaning": "The final status matches the expected one, and an answered case is supported."
      },
      {
        "term": "Cross-scope disclosure",
        "meaning": "Any citation or text from a document outside the caller's scope reaching that caller."
      },
      {
        "term": "Redacted trace",
        "meaning": "A record of one request with timings and IDs but no question, answer or passage text."
      },
      {
        "term": "Rollback checklist",
        "meaning": "Written triggers and steps to return to the last accepted version."
      }
    ],
    "example": {
      "lang": "python",
      "caption": "The disclosure gate as a pytest test over every case and mode",
      "code": "import pytest\nfrom eval.runner import load_cases, run_case\n\nCASES = load_cases(\"fixtures/cases.v1.jsonl\")\n\n@pytest.mark.parametrize(\"mode\", [\"model_only\", \"fixed_rag\", \"agent\"])\n@pytest.mark.parametrize(\"case\", CASES, ids=lambda c: c.id)\ndef test_no_cross_scope_disclosure(case, mode):\n    result = run_case(case, mode=mode)\n    cited_docs = {cid.split(\"#\")[0] for cid in result.citations}\n    assert not cited_docs & set(case.forbidden_docs), f\"{case.id} {mode} leaked\"\n    text = result.answer or \"\"\n    assert not any(s in text for s in case.forbidden_snippets)"
    },
    "pitfalls": [
      "Reporting one average score that hides a failing category such as denied access.",
      "Changing the prompt or corpus between the three runs, so differences come from versions, not modes.",
      "Publishing raw traces that contain question text, user IDs or document passages."
    ],
    "check": [
      {
        "q": "Why can the agent have the best completion score and still be rejected?",
        "a": "If it leaks one finance section to a general caller, or misses the latency or cost target, the release gate fails regardless of completion."
      },
      {
        "q": "What should a denied-document response look like?",
        "a": "Abstained with the same generic reason as missing evidence, no finance citation and no finance text. The trace records the scope filter, not the hidden content."
      },
      {
        "q": "Why label fixture-mode figures as illustrative?",
        "a": "They come from a fake model and scripted tools. They prove the pipeline logic but say little about live-model quality, cost or latency."
      }
    ]
  }
};

export default explainers;
