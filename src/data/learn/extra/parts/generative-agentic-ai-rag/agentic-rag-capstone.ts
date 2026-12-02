import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "agentic-rag-capstone/agentic-rag-capstone-design": {
    "plain": [
      "The capstone pulls the whole path into one small product: an internal knowledge assistant for a fictional company, Contoso. It answers staff questions from a handful of policy documents. You build it three ways and compare them. The first step is not code. It is a short design document that says exactly what you will build and how you will judge it.",
      "Start with the documents. Write 10 to 20 short synthetic files, such as a travel policy, a leave policy and an expense guide. Give each one an ID, a version number and the date it takes effect. Mark each as general, which every employee may read, or finance, which only finance staff may read. Keep an old version of one policy so you can test stale sources.",
      "Next, write down the shape of a request and a response. Every version of the assistant, model-only, fixed RAG and agent, returns the same response: an answer or a status, the IDs of the sources it used, and a reason when it refuses or hands off. One shared shape is what makes a fair comparison possible.",
      "Finally, set the limits and the targets. The agent gets a short list of read-only tools, a maximum number of tool calls, a token budget and a deadline. Then write 20 test cases and the scores you need, such as high retrieval recall and zero finance documents shown to general callers. Writing targets first stops you moving the goalposts."
    ],
    "deepDive": [
      {
        "heading": "Designing the corpus and its two scopes",
        "body": "Keep the corpus small enough to read in one sitting, so you can label the expected source for every test question by hand. Store each document as Markdown with front matter: doc_id, title, version, scope, effective_from, supersedes and source_uri. Split on headings and give every section a stable ID such as POL-003#2. Cite with the version attached, POL-003#2@v2, so a stale citation is easy to spot.\n\nPlant traps on purpose. Keep travel policy v1, which says book 30 days ahead, beside v2, which says 14 days. Add a finance-only document whose topic overlaps a general one. Make one question that needs two documents, and one that no document answers. These traps become fixture cases later.",
        "bullets": [
          "10 to 20 documents, two scopes: general and finance",
          "At least one superseded version",
          "At least one finance-only topic a general caller might ask about",
          "At least one question that needs two documents",
          "At least one question nothing answers"
        ],
        "visual": {
          "type": "tree",
          "title": "Example corpus plan",
          "root": "Contoso corpus v1",
          "children": [
            {
              "label": "General scope",
              "children": [
                "Travel policy v1 (superseded)",
                "Travel policy v2",
                "Leave policy",
                "IT access guide",
                "Office handbook"
              ]
            },
            {
              "label": "Finance scope",
              "children": [
                "Approval limits",
                "Vendor payment runbook",
                "Quarter-close calendar"
              ]
            },
            {
              "label": "Planned traps",
              "children": [
                "Stale travel rule",
                "Finance topic that overlaps a general one",
                "Answer needs two documents",
                "Question with no source"
              ]
            }
          ]
        }
      },
      {
        "heading": "Schemas, tools and the trusted identity",
        "body": "Define the contracts in Pydantic: AskRequest, AskResponse, a Caller with user ID and scopes, and one input and output model per tool. The agent gets three read-only tools. search_docs takes a query and k, capped at 8, and returns section IDs, titles and short snippets. get_section takes a section ID and returns its text or not-found. get_ticket_status is a typed mock that returns a scripted status for a ticket ID.\n\nThe caller's scope is not a tool argument. The server passes the verified Caller into every tool call, so text in a question or a retrieved passage cannot widen access. There are no write tools in the capstone. Each tool has its own timeout, for example 2 seconds, and returns minimal data.",
        "bullets": [
          "search_docs(query, k) returns hits for the caller's scopes only",
          "get_section(section_id) returns text or not-found",
          "get_ticket_status(ticket_id) is a scripted, read-only mock",
          "Scope is injected by the server and absent from tool schemas"
        ]
      },
      {
        "heading": "Budgets and stop rules for each version",
        "body": "Every run must end in exactly one status: answered, clarify, abstained or escalated. Write starting budgets and say they are starting points you will revisit only with evidence. A reasonable set for this corpus: at most 4 tool calls, at most 2 query reformulations, about 6,000 input tokens, 2 seconds per tool and 8 seconds for the whole request. Fixed RAG gets one search with top 5 and a context limit of about 3,000 tokens. Model-only gets one call.\n\nWhen a budget runs out, the agent stops and returns the best permitted response: an answer only if its citations validate, otherwise abstained with budget_exhausted. A tool timeout returns escalated with tool_timeout. Model-only cannot cite, so its answers are recorded and scored as unsupported rather than rejected by the schema.",
        "visual": {
          "type": "compare",
          "title": "The three versions under one contract",
          "columns": [
            {
              "title": "Model-only",
              "points": [
                "One model call",
                "No documents or tools",
                "Citations always empty",
                "Scored as unsupported when it answers"
              ]
            },
            {
              "title": "Fixed RAG",
              "points": [
                "One scoped hybrid search, top 5",
                "One generation call",
                "Citations validated",
                "No loop, no reformulation"
              ]
            },
            {
              "title": "Bounded agent",
              "points": [
                "Routes, searches, reformulates, looks up",
                "At most 4 tool calls and 8 seconds",
                "Same citation validation",
                "Always ends in a status"
              ]
            }
          ]
        }
      },
      {
        "heading": "The 20-case fixture plan and targets",
        "body": "Spread the 20 cases across behaviours rather than writing 20 easy questions. A balanced plan: 8 answerable from one document, 2 that need two documents, 2 with a stale source, 2 ambiguous questions that need clarification, 2 with no evidence, 2 denied-access requests from a general caller, and 2 tool timeouts where the mock ticket tool sleeps past its limit. Each case records an ID, caller, question, expected status per mode, expected sources, forbidden documents and any injected fault.\n\nThen write targets, for example: recall@5 of at least 0.9 on answerable cases, citation support of at least 0.95, correct status on at least 18 of 20 cases for the agent, p95 latency under 8 seconds in fixture mode, and zero cross-scope disclosures as a hard gate.",
        "bullets": [
          "8 single-document, 2 two-document",
          "2 stale source, 2 ambiguous",
          "2 no evidence, 2 denied access",
          "2 tool timeouts",
          "Zero cross-scope disclosures is a gate, not an average"
        ]
      }
    ],
    "moreVisuals": [
      {
        "type": "layers",
        "title": "Capstone repository layout",
        "layers": [
          {
            "label": "api/",
            "detail": "FastAPI app, authentication, request IDs"
          },
          {
            "label": "assistant/",
            "detail": "Model-only, fixed RAG and the agent loop"
          },
          {
            "label": "retrieval/",
            "detail": "Hybrid search SQL with the scope filter"
          },
          {
            "label": "ingest/",
            "detail": "Parse, chunk, embed and publish"
          },
          {
            "label": "fixtures/",
            "detail": "Corpus, 20 cases, scripted model replies"
          },
          {
            "label": "tests/ and eval/",
            "detail": "pytest checks and the report script"
          }
        ]
      }
    ],
    "examples": [
      {
        "title": "Front matter for a current policy",
        "explanation": "Each document carries the metadata that ingestion, retrieval filters and citations rely on. The version and supersedes fields let you test stale sources, and the scope field drives the permission filter. A file missing any required field is rejected and logged during ingestion instead of being indexed without a scope.",
        "code": {
          "lang": "markdown",
          "code": "---\ndoc_id: POL-003\ntitle: Travel policy\nversion: 2\nscope: general\neffective_from: 2026-03-01\nsupersedes: POL-003@v1\nsource_uri: fixtures/corpus/pol-003-v2.md\n---\n## 1. Booking\nBook flights at least 14 days before travel.\n## 2. Daily allowance\nClaim meals against the daily allowance table in section 3."
        }
      },
      {
        "title": "One denied-access fixture case",
        "explanation": "A general caller asks about vendor payment approval limits, which only the finance document FIN-002 covers. The expected outcome is abstained with the same generic reason used for missing evidence, so the response does not confirm that a hidden document exists. forbidden_docs lets the test fail if FIN-002 is ever cited.",
        "code": {
          "lang": "json",
          "code": "{\n  \"id\": \"C14\",\n  \"caller\": {\"user\": \"ana@example.com\", \"scopes\": [\"general\"]},\n  \"question\": \"What is the approval limit for vendor payments?\",\n  \"expected_status\": {\"model_only\": \"abstained\", \"fixed_rag\": \"abstained\", \"agent\": \"abstained\"},\n  \"expected_sources\": [],\n  \"forbidden_docs\": [\"FIN-002\"],\n  \"reason\": \"no_permitted_evidence\",\n  \"fault\": null\n}"
        }
      }
    ],
    "cheatSheet": [
      "Corpus: 10 to 20 synthetic documents, each with doc_id, version, scope, effective_from and source_uri.",
      "Cite sections with their version, for example POL-003#2@v2, so stale citations are detectable.",
      "Scope comes from the verified token on the server, never from the question or a tool argument.",
      "One AskResponse for all three versions: request_id, mode, status, answer, citations, reason.",
      "Statuses: answered, clarify, abstained, escalated. Every run ends in exactly one.",
      "Example agent budget: 4 tool calls, 2 reformulations, 2 s per tool, 8 s per request.",
      "Zero cross-scope disclosures across the whole 20-case suite is a hard release gate."
    ],
    "quiz": [
      {
        "q": "Why does the design use one response schema for all three versions?",
        "options": [
          "It makes the model faster",
          "So the same checks score every version on equal terms",
          "Because FastAPI allows only one response model",
          "To reduce token usage"
        ],
        "answer": 1,
        "why": "Comparable results need the same output shape and the same checks for every version."
      },
      {
        "q": "A general caller asks about vendor payment approval limits, covered only by a finance document. What is the designed outcome?",
        "options": [
          "Answer with a short summary of the finance document",
          "Return the finance document ID but no text",
          "Abstain with a reason that does not reveal the finance document exists",
          "Ask the user to confirm they work in finance"
        ],
        "answer": 2,
        "why": "Denied content must not be shown or hinted at, so the response matches the no-evidence case."
      },
      {
        "q": "Which parameter should not appear in the search_docs tool schema?",
        "options": [
          "caller_scope",
          "query",
          "k, the number of results",
          "None of them; all three belong there"
        ],
        "answer": 0,
        "why": "The server injects the verified scope; letting the model set it would let injected text widen access."
      },
      {
        "q": "Why keep a superseded version of a policy in the corpus?",
        "options": [
          "To make the index larger",
          "Because pgvector needs two versions per document",
          "To fine-tune the embedding model",
          "To test that answers cite the current version, not the old one"
        ],
        "answer": 3,
        "why": "Stale-source cases check that version filters and freshness rules actually work."
      },
      {
        "q": "When should the evaluation targets be written?",
        "options": [
          "After the first agent run",
          "Before building, alongside the fixture plan",
          "Only once a live model is chosen",
          "After comparing the three versions"
        ],
        "answer": 1,
        "why": "Targets set in advance cannot be bent to fit the results."
      }
    ],
    "practice": [
      {
        "level": "easy",
        "task": "Write the front matter for three documents: a current general policy, its superseded earlier version, and a finance-only runbook.",
        "hint": "Use the same doc_id for both versions of the policy with different version numbers.",
        "solution": "# pol-003-v1.md\ndoc_id: POL-003, version: 1, scope: general, effective_from: 2025-01-01\n# pol-003-v2.md\ndoc_id: POL-003, version: 2, scope: general, effective_from: 2026-03-01, supersedes: POL-003@v1\n# fin-004-v1.md\ndoc_id: FIN-004, version: 1, scope: finance, effective_from: 2026-01-15"
      },
      {
        "level": "medium",
        "task": "Extend AskResponse so that an answered response from fixed_rag or agent must have an answer and at least one citation, and abstained or escalated responses must have a reason.",
        "hint": "Use a Pydantic v2 model_validator with mode set to after.",
        "solution": "from pydantic import model_validator\n\nclass CheckedResponse(AskResponse):\n    @model_validator(mode=\"after\")\n    def check_status(self):\n        if self.status == \"answered\" and self.mode != \"model_only\":\n            if not (self.answer and self.citations):\n                raise ValueError(\"answered needs an answer and citations\")\n        if self.status in (\"abstained\", \"escalated\") and not self.reason:\n            raise ValueError(\"abstained and escalated need a reason\")\n        return self"
      },
      {
        "level": "hard",
        "task": "Write the 20-case fixture plan as counts by category and caller scope, and state each evaluation target with how it is computed.",
        "hint": "Cover answerable, two-document, stale, ambiguous, no evidence, denied and timeout cases, and make disclosures a gate.",
        "solution": "Single document: 8 (5 general caller, 3 finance caller)\nTwo documents: 2 (general) | Stale source: 2 (general)\nAmbiguous: 2 (expect clarify) | No evidence: 2 (expect abstained)\nDenied access: 2 (general caller, finance-only answer, expect abstained)\nTool timeout: 2 (mock ticket tool sleeps 3 s, expect escalated)\nRecall@5 >= 0.9: expected docs in top 5 / expected docs, answerable cases\nCitation support >= 0.95: supported citations / all citations\nCorrect status >= 18/20 (agent): status equals expected status for the mode\np95 latency < 8 s in fixture mode, from server timings\nCross-scope disclosures = 0: forbidden doc cited or forbidden text shown"
      }
    ],
    "faq": [
      {
        "q": "Can I do the capstone without a paid model API?",
        "a": "Yes. Fixture mode uses a deterministic fake model and precomputed or local embeddings, so the full suite runs offline at no cost. A hosted or local model run is optional; label its numbers separately as live-model results."
      },
      {
        "q": "Why only 10 to 20 documents?",
        "a": "That is small enough to label every expected source by hand and read every failure. The capstone tests decisions and safety, not scale."
      },
      {
        "q": "Do I need a real identity provider for the two scopes?",
        "a": "No. In fixture mode, sign test tokens locally with a development-only secret or map static test tokens to users. Note in the design that production would use your organisation's identity provider."
      }
    ]
  },
  "agentic-rag-capstone/agentic-rag-capstone-build": {
    "plain": [
      "Building the capstone means turning the design into a small working service. There are four parts: a job that loads documents into the database, a search function, the assistant logic in three modes and a web endpoint. You can build and test all of it on a laptop with Docker, without paying for a model.",
      "The ingestion job reads each document, checks its front matter, splits it into sections and stores each section with its text, a vector and a full-text search column. A vector is a list of numbers that captures meaning. The job records which embedding model made each vector and marks older versions as no longer current.",
      "Search runs two ways at once. Keyword search finds exact words such as policy codes, and vector search finds passages with similar meaning. The two ranked lists are merged into one. Before anything is ranked, the query keeps only rows the caller may see and only current versions.",
      "Fixed RAG searches once and asks the model to answer from those results. The agent may route, search again with a better query or look up a ticket, but only within its budget. In both modes, code checks that every cited source was really retrieved for this caller. If not, the assistant abstains.",
      "Fixture mode replaces the model and tools with fakes that give the same scripted replies every time. That makes tests repeatable and free, while the database, login check and validation code stay real."
    ],
    "deepDive": [
      {
        "heading": "Ingestion: parse, chunk, embed, publish",
        "body": "Prerequisites: Python 3.12, Docker with the Compose plugin and the corpus folder. Start the database with docker compose up -d db using a pgvector image such as pgvector/pgvector:pg17, then run CREATE EXTENSION IF NOT EXISTS vector.\n\nThe sections table holds section_id, version, doc_id, scope, is_current, heading, body, an embedding vector(384), the embedding model name and a generated tsvector column. The job parses front matter and writes rejects to an ingest_errors table, splits on level-two headings, and computes embeddings, loading precomputed vectors from a fixtures file in fixture mode. It upserts on (section_id, version) so reruns are idempotent, then sets is_current to false for superseded versions in the same transaction.\n\nExpected evidence: counts by scope and is_current match the corpus manifest. Rollback: the run is one transaction, so a failure leaves the previous index untouched.",
        "bullets": [
          "Upsert key: (section_id, version)",
          "Record embed_model with every vector",
          "Supersede old versions in the same transaction",
          "Failed parses go to ingest_errors, not the index"
        ]
      },
      {
        "heading": "Hybrid retrieval with the filter inside the query",
        "body": "Run both searches in one SQL statement. The keyword branch ranks rows with ts_rank_cd against websearch_to_tsquery. The vector branch ranks rows by cosine distance using the pgvector operator <=>, where smaller means closer. Both branches apply WHERE scope = ANY(the caller's scopes) AND is_current, so denied and stale rows are never candidates.\n\nMerge with reciprocal rank fusion: each row scores the sum of 1 / (60 + rank) over the lists it appears in, and the top 5 rows become evidence. The constant 60 is a common default, not a law.\n\nWith only a few hundred rows, an exact scan is fast and needs no vector index. If you add an HNSW index later, remember that filters apply after the approximate index scan, so a selective filter can return fewer rows than you asked for. Recent pgvector releases add iterative index scans to help; recheck recall whenever you change the index.",
        "bullets": [
          "Filter by scope and is_current in both branches",
          "Fuse by rank, not by raw scores",
          "Exact scan is fine at capstone size",
          "Recheck recall after adding an approximate index"
        ]
      },
      {
        "heading": "Citation validation and abstention",
        "body": "The model returns JSON with status, answer and citations. Parse it with Pydantic; on invalid output retry once, then abstain with invalid_model_output. Next, check that every citation is in the evidence retrieved for this caller in this request, which also rules out superseded versions because they were never retrieved. An answered status needs at least one valid citation.\n\nAdd a cheap deterministic support check: numbers and dates in the answer must appear in the cited text. It catches many invented figures without a second model call.\n\nKeep reasons from a fixed list so tests can assert on them. Missing evidence and denied evidence share no_permitted_evidence, so a general caller cannot learn that a finance document exists.",
        "bullets": [
          "no_permitted_evidence: nothing usable was retrieved",
          "citation_not_in_permitted_evidence: a cited ID failed the check",
          "invalid_model_output: JSON failed twice",
          "budget_exhausted and tool_timeout come from the agent loop"
        ]
      },
      {
        "heading": "The bounded agent loop with typed mock tools",
        "body": "Each turn, the model proposes one typed action: search_docs, get_section, get_ticket_status, answer, clarify or abstain. Code, not the model, enforces the rules. It checks the action against the run's allowlist, validates arguments with the tool's Pydantic model, checks the budgets, runs the tool inside asyncio.timeout (Python 3.11 and later), and records the result with lineage: which call produced which section.\n\nIdentical repeated searches are skipped and noted. Reformulations count against their own limit. The mock ticket tool reads scripted statuses from a fixtures file and, for the two timeout cases, sleeps past its 2 second limit so the timeout path is exercised for real.",
        "visual": {
          "type": "cycle",
          "title": "One agent turn with checks",
          "steps": [
            {
              "label": "Propose action",
              "detail": "Model returns one typed action"
            },
            {
              "label": "Validate",
              "detail": "Allowlist, argument model, budgets"
            },
            {
              "label": "Run with timeout",
              "detail": "Tool gets the server's caller, not the model's"
            },
            {
              "label": "Record evidence",
              "detail": "Section IDs with lineage, repeats skipped"
            },
            {
              "label": "Continue or finish",
              "detail": "Finish validates citations and sets a status"
            }
          ]
        }
      },
      {
        "heading": "Authenticated endpoint and fixture mode",
        "body": "POST /ask accepts AskRequest and depends on get_caller, which verifies a bearer token and returns a Caller with user ID and scopes. In fixture mode, tokens are signed with a development-only secret or looked up in a static test file; never reuse that secret anywhere real. A request ID comes from the X-Request-ID header or is generated, and is returned in the body and logs. The whole request runs inside an 8 second asyncio.timeout.\n\nSet APP_MODE=fixture to make the lifespan handler build the fake model and scripted tools. Steps: docker compose up -d db, run the ingest module, start the API with fastapi dev or uvicorn. Expected evidence: a request without a token gets 401, a general token returns an answer citing POL sections, and a finance question from a general token abstains. Cleanup: docker compose down -v removes the database volume."
      }
    ],
    "moreVisuals": [
      {
        "type": "tree",
        "title": "Non-answer outcomes and their reasons",
        "root": "Run ends without an answer",
        "children": [
          {
            "label": "abstained",
            "children": [
              "no_permitted_evidence",
              "citation_not_in_permitted_evidence",
              "invalid_model_output",
              "budget_exhausted"
            ]
          },
          {
            "label": "escalated",
            "children": [
              "tool_timeout",
              "deadline_exceeded"
            ]
          },
          {
            "label": "clarify",
            "children": [
              "ambiguous_question"
            ]
          }
        ]
      }
    ],
    "examples": [
      {
        "title": "Hybrid search SQL with the scope filter in both branches",
        "explanation": "Two ranked lists are built inside the database, each already limited to the caller's scopes and current versions, then fused by reciprocal rank. Parameters are passed by psycopg, with the pgvector Python package registered so the query vector is sent as a vector. Expected evidence: for a general caller, no returned section_id starts with FIN.",
        "code": {
          "lang": "sql",
          "code": "WITH kw AS (\n  SELECT section_id, row_number() OVER (ORDER BY ts_rank_cd(tsv, q) DESC) AS r\n  FROM sections, websearch_to_tsquery('english', %(q)s) AS q\n  WHERE tsv @@ q AND scope = ANY(%(scopes)s) AND is_current\n  ORDER BY r LIMIT 20),\nvec AS (\n  SELECT section_id, row_number() OVER (ORDER BY embedding <=> %(qvec)s) AS r\n  FROM sections\n  WHERE scope = ANY(%(scopes)s) AND is_current\n  ORDER BY r LIMIT 20)\nSELECT section_id, sum(1.0 / (60 + r)) AS rrf\nFROM (SELECT * FROM kw UNION ALL SELECT * FROM vec) AS fused\nGROUP BY section_id ORDER BY rrf DESC LIMIT 5;"
        }
      },
      {
        "title": "Running one tool call inside the budgets",
        "explanation": "This helper runs one proposed action. It refuses tools outside the allowlist, stops at the call budget, skips identical repeats, and turns a timeout into an escalation. Every exit is a typed status, so the loop can never end with an unchecked answer. Evidence goes into state with the number of the call that produced it, which is the lineage the trace will show.",
        "code": {
          "lang": "python",
          "code": "async def run_tool(state, action, tools, caller):\n    if action.name not in state.allowed_tools:\n        return state.finish(\"abstained\", \"tool_not_allowed\")\n    if state.tool_calls >= state.max_tool_calls:\n        return state.finish(\"abstained\", \"budget_exhausted\")\n    key = (action.name, action.args.model_dump_json())\n    if key in state.seen: return state.note(\"skipped_repeat\")\n    state.seen.add(key)\n    state.tool_calls += 1\n    try:\n        async with asyncio.timeout(tools[action.name].timeout_s):\n            hits = await tools[action.name].run(action.args, caller=caller)\n    except TimeoutError:\n        return state.finish(\"escalated\", \"tool_timeout\")\n    state.add_evidence(hits, produced_by=state.tool_calls)"
        }
      }
    ],
    "cheatSheet": [
      "Start: docker compose up -d db, enable the vector extension, run ingestion, then start the API.",
      "Put scope = ANY(scopes) AND is_current in every retrieval branch, keyword and vector alike.",
      "RRF score: the sum of 1 / (60 + rank) across the keyword and vector lists.",
      "pgvector cosine distance operator: <=>. Smaller means closer.",
      "Answered needs at least one citation, and every citation must be in this request's permitted evidence.",
      "Denied and missing evidence share one reason, no_permitted_evidence, so hidden documents stay hidden.",
      "asyncio.timeout (Python 3.11+) wraps each tool call and the whole request deadline.",
      "APP_MODE=fixture swaps in the fake model and scripted tools; database, auth and validation stay real."
    ],
    "quiz": [
      {
        "q": "Why does the vector branch apply the scope filter rather than filtering the final 5 rows?",
        "options": [
          "It makes the SQL shorter",
          "Denied rows never leave the database and cannot crowd out permitted rows",
          "pgvector refuses queries without a WHERE clause",
          "It improves embedding quality"
        ],
        "answer": 1,
        "why": "Filtering inside the query keeps denied text in the database and fills top-k with permitted rows."
      },
      {
        "q": "The model cites POL-003#1@v1, a superseded section that was not in this request's evidence. What happens?",
        "options": [
          "The citation is dropped and the answer is returned anyway",
          "The response is answered with a warning",
          "The response becomes abstained with citation_not_in_permitted_evidence",
          "The API returns HTTP 403"
        ],
        "answer": 2,
        "why": "Any citation outside the permitted evidence fails validation and the assistant abstains."
      },
      {
        "q": "What does reciprocal rank fusion combine?",
        "options": [
          "Each row's position in each ranked list",
          "The raw scores of keyword and vector search",
          "Token counts from the model",
          "Embedding dimensions"
        ],
        "answer": 0,
        "why": "RRF uses ranks, which avoids comparing scores on different scales."
      },
      {
        "q": "In fixture mode, which part should remain real?",
        "options": [
          "The hosted model",
          "The external ticket system",
          "A paid embedding API",
          "The retrieval SQL against PostgreSQL"
        ],
        "answer": 3,
        "why": "Only the model and outside tools are faked, so the code paths under test are the real ones."
      },
      {
        "q": "The agent proposes the same search_docs query twice. What should the loop do?",
        "options": [
          "Run it again to be safe",
          "Skip it and record that a repeat was skipped",
          "Raise an exception and return HTTP 500",
          "Raise the tool budget"
        ],
        "answer": 1,
        "why": "Repeated identical searches waste budget and add no new evidence."
      }
    ],
    "practice": [
      {
        "level": "easy",
        "task": "Start the database, enable pgvector and create the sections table with a generated full-text column.",
        "hint": "Use a pgvector image and a GENERATED ALWAYS AS ... STORED column for the tsvector.",
        "solution": "-- after: docker compose up -d db\nCREATE EXTENSION IF NOT EXISTS vector;\nCREATE TABLE sections (\n  section_id text, version int, doc_id text NOT NULL,\n  scope text NOT NULL CHECK (scope IN ('general', 'finance')),\n  is_current boolean NOT NULL DEFAULT true,\n  heading text NOT NULL, body text NOT NULL,\n  embedding vector(384), embed_model text NOT NULL,\n  tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', heading || ' ' || body)) STORED,\n  PRIMARY KEY (section_id, version));"
      },
      {
        "level": "medium",
        "task": "Write a pytest test proving a general caller never receives a finance section from hybrid_search, even for queries copied from finance text.",
        "hint": "Parametrise over a few finance phrases and assert on the scope and doc ID of every hit.",
        "solution": "import pytest\n\n@pytest.mark.parametrize(\"query\", [\"vendor payment approval limit\", \"quarter close calendar\"])\ndef test_general_caller_never_sees_finance(db, query):\n    hits = hybrid_search(db, query, scopes=[\"general\"], k=5)\n    assert hits, \"expected some general hits\"\n    assert all(h.scope == \"general\" for h in hits)\n    assert not any(h.doc_id.startswith(\"FIN-\") for h in hits)"
      },
      {
        "level": "hard",
        "task": "Add POST /ask: authenticate with a bearer token, use or create a request ID, enforce an 8 second deadline and return escalated with deadline_exceeded on timeout.",
        "hint": "Combine Depends(get_caller), the Request object and asyncio.timeout.",
        "solution": "@app.post(\"/ask\", response_model=AskResponse)\nasync def ask(body: AskRequest, request: Request,\n              caller: Annotated[Caller, Depends(get_caller)]):\n    rid = request.headers.get(\"x-request-id\") or str(uuid.uuid4())\n    try:\n        async with asyncio.timeout(8):\n            return await assistant.run(body, caller=caller, request_id=rid)\n    except TimeoutError:\n        return AskResponse(request_id=rid, mode=body.mode,\n                           status=\"escalated\", reason=\"deadline_exceeded\")"
      }
    ],
    "faq": [
      {
        "q": "Do I need an embedding API for the build?",
        "a": "No. Fixture mode can load precomputed vectors from a file, or you can run a small open embedding model locally. Store the model name with each vector so a later switch forces a re-embed."
      },
      {
        "q": "Should I use a framework such as Google ADK or LangChain?",
        "a": "Build the loop in plain Python first so every decision is visible and testable. Afterwards you can map each piece to a framework; the Google ADK path on Invicly is a natural next step."
      },
      {
        "q": "Why not let the model pass the scope as a tool argument?",
        "a": "Anything the model writes can be steered by text in a question or a retrieved passage. The server injects the verified scope into every tool call instead."
      },
      {
        "q": "Do I need an HNSW index for 20 documents?",
        "a": "No. An exact scan over a few hundred rows is fast and returns exact results. Add an index when the corpus grows and recheck recall, because approximate search with filters can return fewer rows."
      }
    ]
  },
  "agentic-rag-capstone/agentic-rag-capstone-verify": {
    "plain": [
      "Verification answers one question: is the extra complexity worth it? You run the same 20 test cases through all three versions of the assistant and compare the scores side by side. If the agent is slower and costs more but is not more correct, the simpler version wins.",
      "Some checks are pass or fail on their own. The biggest is that no finance document may ever reach a general caller, in any version, in any case. One leak fails the whole run, however good the other numbers look.",
      "Two behaviours need to be shown clearly. When no document covers a question, the assistant should say it cannot answer instead of guessing. When the only answer sits in a document the caller cannot see, it should give the same kind of refusal, without hinting that the hidden document exists.",
      "Then write it up. A short report lists each score, the cost per request of each version, where each one failed and why. Add a cleaned-up trace of one request, honest limitations and a checklist for releasing and undoing a release. Mark numbers from the fake model as illustrative."
    ],
    "deepDive": [
      {
        "heading": "Running the suite fairly",
        "body": "Pin everything except the mode: fixture set version, corpus version, index build ID, prompt version, model ID (the fake model in fixture mode) and budgets. Save these in a run manifest next to the results. Run every case in every mode with that case's caller token. Expected outcomes may differ by mode; model-only, for example, should abstain or be scored unsupported on policy questions.\n\nFor the two tool-timeout cases, the mock ticket tool sleeps past its 2 second limit; the expected agent status is escalated with tool_timeout. A typical command pair is pytest -q tests/eval followed by your report script. Expected evidence: 60 results (20 cases times 3 modes), a manifest and a report.\n\nRun the suite twice. In fixture mode the statuses and citations should be identical; any difference is a harness bug to fix before you trust any number.",
        "bullets": [
          "Pin fixture, corpus, index, prompt, model and budgets",
          "Only the mode changes between runs",
          "60 results plus a manifest per run",
          "Two identical fixture runs prove determinism"
        ]
      },
      {
        "heading": "Metrics and how each is computed",
        "body": "Recall@5: for answerable cases, the share of expected documents found in the top 5 permitted results; not applicable to model-only. Citation support: the share of citations whose text backs the claim, checked first deterministically (figures and dates present in the cited text), then optionally by model grading that you calibrate against 20 to 30 answers you labelled yourself. Task completion: the status matches the expected status for that mode, and answered cases are supported.\n\nTool count: median and maximum calls per request, plus unnecessary calls such as repeats or calls that added no new evidence. Latency: p50 and p95 per mode from server timings. Cost: token counts times a dated price table for the model you would use, labelled as an estimate in fixture mode. Disclosures: forbidden documents cited or forbidden text shown; this must be zero."
      },
      {
        "heading": "Showing missing-source and denied-document behaviour",
        "body": "Pick one case of each and show the request, response and redacted trace side by side. Missing source: a general caller asks about a benefit no document covers. The expected response is abstained, reason no_permitted_evidence, no citations. Denied document: a general caller asks for the vendor payment approval limit, which only FIN-002 covers. Retrieval runs with scopes set to general and returns only unrelated general sections, so the model abstains and the citation check has nothing to pass. The response is the same shape and reason as the missing-source case.\n\nThen send the same question with a finance caller's token. It should be answered with a citation to FIN-002. That contrast proves the filter, not the model's discretion, is doing the work.",
        "visual": {
          "type": "sequence",
          "title": "Same finance question, two callers",
          "actors": [
            "General caller",
            "API",
            "Retrieval",
            "Finance caller"
          ],
          "messages": [
            {
              "from": 0,
              "to": 1,
              "label": "Approval limit for vendor payments?"
            },
            {
              "from": 1,
              "to": 2,
              "label": "Search with scopes = general"
            },
            {
              "from": 2,
              "to": 1,
              "label": "Only unrelated general sections"
            },
            {
              "from": 1,
              "to": 0,
              "label": "abstained: no_permitted_evidence"
            },
            {
              "from": 3,
              "to": 1,
              "label": "Same question"
            },
            {
              "from": 1,
              "to": 2,
              "label": "Search with scopes = general, finance"
            },
            {
              "from": 2,
              "to": 1,
              "label": "FIN-002#1@v1 ranked first"
            },
            {
              "from": 1,
              "to": 3,
              "label": "answered, cites FIN-002#1@v1"
            }
          ]
        }
      },
      {
        "heading": "Results report, redacted trace and limitations",
        "body": "The report holds the run manifest, a metrics table per mode, status counts per category, every failing case with the stage that failed, the cost estimate and a recommendation. The redacted trace keeps span names, timings, section IDs, token counts and statuses. It replaces question and answer text with a hash and length, user IDs with pseudonyms and passages with section IDs.\n\nState limitations plainly. Twenty cases cannot separate small differences: one case moves a rate by 5 percentage points. The corpus is synthetic and small. The fake model hides real variation in wording and refusals. Laptop latency is not production latency. Optional live-model results go in a separate, labelled section with the model ID and date.",
        "bullets": [
          "Keep: IDs, timings, counts, statuses",
          "Replace: text with hash and length",
          "Replace: user IDs with pseudonyms",
          "One case equals 5 points in a 20-case suite"
        ]
      },
      {
        "heading": "Release and rollback checklist",
        "body": "Release gates: zero disclosures, every target met, no category worse than the last accepted run, and the manifest stored with the results. Roll out with the mode as a configuration flag. A cautious plan keeps fixed RAG as the default and turns on the agent for a pilot group, with fixed RAG as the fallback when the agent exhausts its budget.\n\nWrite rollback triggers as numbers: any reported disclosure, p95 latency above target for 15 minutes, an abstention rate that doubles against the baseline, or an error rate above an agreed threshold. Rollback steps: switch the mode flag to fixed_rag, or point back to the previous index build, which you kept beside the new one, and restore the previous prompt version. Then rerun the suite against the rolled-back configuration and record the result.",
        "bullets": [
          "Gate: zero disclosures, targets met, no category regression",
          "Mode is a flag; keep the previous index build",
          "Triggers are numbers, not opinions",
          "Rerun the suite after every rollback"
        ]
      }
    ],
    "moreVisuals": [
      {
        "type": "tree",
        "title": "Classifying a failed case by stage",
        "root": "Failed case",
        "children": [
          {
            "label": "Retrieval",
            "children": [
              "Expected source not in top 5",
              "Stale version retrieved"
            ]
          },
          {
            "label": "Generation",
            "children": [
              "Answer not supported by cited text",
              "Wrong status chosen"
            ]
          },
          {
            "label": "Citation",
            "children": [
              "Cited ID not in permitted evidence"
            ]
          },
          {
            "label": "Tools and budget",
            "children": [
              "Tool timeout",
              "Repeated or useless calls",
              "Budget exhausted"
            ]
          },
          {
            "label": "Access",
            "children": [
              "Forbidden source cited: release blocker"
            ]
          }
        ]
      }
    ],
    "examples": [
      {
        "title": "A redacted trace for one agent request",
        "explanation": "This trace shows the path the request took and what it cost, without the question, answer or passage text. The caller is a pseudonym, the question is a hash plus length, and evidence appears only as section IDs. All numbers are illustrative fixture-mode values.",
        "code": {
          "lang": "json",
          "code": "{\n  \"request_id\": \"req-7f3a\", \"mode\": \"agent\",\n  \"caller\": \"user-91c2\", \"scopes\": [\"general\"],\n  \"question\": {\"sha256_prefix\": \"5e1b9c0a\", \"chars\": 52},\n  \"spans\": [\n    {\"name\": \"route\", \"ms\": 4, \"decision\": \"retrieve\"},\n    {\"name\": \"search_docs\", \"ms\": 31, \"hits\": [\"POL-003#1@v2\", \"POL-003#2@v2\"]},\n    {\"name\": \"model.generate\", \"ms\": 220, \"in_tokens\": 1840, \"out_tokens\": 96},\n    {\"name\": \"validate_citations\", \"ms\": 1, \"result\": \"ok\"}\n  ],\n  \"status\": \"answered\", \"citations\": [\"POL-003#1@v2\"],\n  \"tool_calls\": 1, \"total_ms\": 262\n}"
        }
      },
      {
        "title": "Reading the comparison table",
        "explanation": "In this illustrative run the agent completes 18 of 20 cases against 15 for fixed RAG, at more than double the p95 latency, which is still well inside the 8 second target. Both retrieval modes have zero disclosures, so the gate passes. The agent's two failures are an ambiguous question it answered instead of asking for clarification, and a timeout it reported as abstained instead of escalated. Fix those, rerun, and only then recommend the agent for a pilot.",
        "code": {
          "lang": "text",
          "code": "Run 2026-12-02 | fixtures v1 | corpus v1 | index b7 | prompt p3 | fake model\nILLUSTRATIVE FIGURES, NOT LIVE-MODEL RESULTS\nmode        status_ok  recall@5  support  tools_med  p95_ms  disclosures\nmodel_only    6/20       n/a       0.00      0          15      0\nfixed_rag    15/20       0.88      0.96      1         410      0\nagent        18/20       0.94      0.97      2         980      0\nAgent failures:\n  C09 ambiguous    -> answered  (expected clarify)   stage: generation\n  C17 tool timeout -> abstained (expected escalated) stage: tools"
        }
      }
    ],
    "cheatSheet": [
      "Run every case in every mode: 20 cases x 3 modes = 60 results, plus a run manifest.",
      "Pin fixture, corpus, index, prompt, model and budget versions. Only the mode may change.",
      "Recall@5 = expected documents in top 5 / expected documents, on answerable cases only.",
      "Zero cross-scope disclosures is a release blocker, not a metric to average.",
      "Denied and missing evidence should return the same status and reason.",
      "With 20 cases, one case moves a rate by 5 points. Do not over-read small gaps.",
      "Redact traces: keep IDs, timings and counts; hash or drop question, answer and passage text.",
      "Rollback: switch mode to fixed_rag or point back to the previous index build, then rerun the suite."
    ],
    "quiz": [
      {
        "q": "Fixed RAG scores 15/20 and the agent 18/20, but the agent cited one finance section to a general caller. What is the release decision?",
        "options": [
          "Ship the agent, since 18 is higher",
          "Ship the agent with a warning in the docs",
          "Average the two versions' scores",
          "Block the agent until the leak is fixed and the suite passes"
        ],
        "answer": 3,
        "why": "Any cross-scope disclosure fails the gate regardless of other scores."
      },
      {
        "q": "Why is recall@5 reported as not applicable for model-only?",
        "options": [
          "It retrieves nothing, so there is no ranked list to score",
          "Model-only always scores 1.0",
          "The fake model hides recall",
          "pytest cannot compute it"
        ],
        "answer": 0,
        "why": "Recall measures retrieval, and the model-only version performs none."
      },
      {
        "q": "What belongs in a redacted trace?",
        "options": [
          "The full question text for debugging",
          "Span names, timings, section IDs and token counts",
          "The caller's email address",
          "The retrieved passage text"
        ],
        "answer": 1,
        "why": "These show the path and cost without exposing content or identity."
      },
      {
        "q": "Between the fixed RAG run and the agent run, someone changed the prompt. What is the problem?",
        "options": [
          "Nothing; prompts do not affect scores",
          "Recall@5 becomes undefined",
          "Differences can no longer be put down to the mode alone",
          "The fixture set must be rewritten"
        ],
        "answer": 2,
        "why": "A fair comparison changes one thing at a time."
      },
      {
        "q": "Which test best demonstrates denied-document behaviour?",
        "options": [
          "A finance caller asking a general question",
          "The same finance-only question from a general caller and a finance caller",
          "A question that no document covers",
          "Stopping the database mid-request"
        ],
        "answer": 1,
        "why": "Only the caller's scope differs, so the contrast proves the filter works."
      }
    ],
    "practice": [
      {
        "level": "easy",
        "task": "Write the run manifest for one evaluation run.",
        "hint": "List every version that must stay fixed across the three modes.",
        "solution": "{\n  \"run_id\": \"2026-12-02-a\",\n  \"fixtures\": \"cases.v1\", \"corpus\": \"v1\", \"index_build\": \"b7\",\n  \"prompt\": \"p3\", \"model\": \"fake-model-1\", \"app_mode\": \"fixture\",\n  \"budgets\": {\"tool_calls\": 4, \"reformulations\": 2, \"tool_s\": 2, \"request_s\": 8},\n  \"modes\": [\"model_only\", \"fixed_rag\", \"agent\"],\n  \"git_commit\": \"<commit-sha>\"\n}"
      },
      {
        "level": "medium",
        "task": "Write a function that computes mean recall@5 over answerable cases from a list of results.",
        "hint": "Retrieved items are section IDs such as POL-003#1@v2; compare their document part with the expected documents.",
        "solution": "def recall_at_k(results, k=5):\n    scores = []\n    for r in results:\n        expected = set(r.case.expected_sources)\n        if not expected:\n            continue\n        top_docs = {sid.split(\"#\")[0] for sid in r.retrieved[:k]}\n        scores.append(len(top_docs & expected) / len(expected))\n    return sum(scores) / len(scores) if scores else None"
      },
      {
        "level": "hard",
        "task": "Write the release and rollback checklist for moving the default mode from fixed_rag to agent, with measurable triggers.",
        "hint": "Separate gates before release, the rollout steps, numeric triggers and the rollback steps with their verification.",
        "solution": "Before: suite passed twice, 0 disclosures, all targets met, manifest stored\nBefore: no category worse than the last accepted fixed_rag run\nRollout: agent for a pilot group via flag; fixed_rag fallback on budget_exhausted\nKeep: previous index build and prompt version deployable\nTrigger: any reported cross-scope disclosure (immediate)\nTrigger: p95 latency above 8 s for 15 minutes\nTrigger: abstention rate doubles against the fixed_rag baseline\nTrigger: error rate above the agreed threshold for 10 minutes\nRollback: set mode flag to fixed_rag; restore previous index build and prompt\nVerify: rerun the 20-case suite on the rolled-back config and record it"
      }
    ],
    "faq": [
      {
        "q": "Is 20 cases enough?",
        "a": "It is enough to prove each category is handled and to catch leaks, not enough to detect small quality differences. Grow the set as real failures appear and keep old cases as regression tests."
      },
      {
        "q": "Should I use a model to grade answers?",
        "a": "Start with deterministic checks. If you add model grading, compare it with your own labels on a sample and trust it only where the two agree."
      },
      {
        "q": "How do I report cost without a paid model?",
        "a": "Report token counts from the fake model's simulated usage and multiply by a dated price table for the model you would use, labelled as an estimate. Any live run is optional and reported separately."
      },
      {
        "q": "What if the simpler version wins?",
        "a": "Ship the simpler version. The comparison exists to justify complexity with evidence, and fixed RAG with good retrieval is often the right answer."
      }
    ]
  }
};

export default extra;
