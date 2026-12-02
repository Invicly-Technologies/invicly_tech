import type { LearningPath } from "../types";

const L = (label: string, url: string) => ({ label, url });
const OAI = "https://developers.openai.com/api/docs/guides";
const GH = "https://docs.github.com/en/copilot";
const VSC = "https://code.visualstudio.com/docs";
const NX = "https://nextjs.org/docs/app";
const GIT = "https://git-scm.com/docs";

const path: LearningPath = {
  slug: "prompt-engineering-vibe-coding",
  title: "Prompt Engineering and Vibe Coding",
  tagline: "Write reliable prompts and ship small features with an AI coding assistant.",
  description:
    "Learn to write prompts that give repeatable results, then use an AI coding assistant to build a small task and notes feature in one Next.js and TypeScript practice repository. Vibe coding here means prototyping and iterating on code through conversation with an AI, then adding review and verification before anything goes towards production. You turn a fuzzy idea into a specification, work in small reviewed changes, check the assistant's assumptions, test through real entry points and ship with evidence and a rollback plan. Modules 1–3 are beginner, modules 4–8 are intermediate, and modules 9–10 cover advanced production readiness. No experience is needed for the prompt basics; module 3 introduces Git and the command line before the coding labs, and Git, GitHub & GitHub Actions and Frontend with React and Next.js fill in more depth. GitHub Copilot is taught concretely, with portable templates for other assistants; its free tier is enough for the labs, and model API calls can be replaced by saved fixture responses.",
  level: "Beginner → Intermediate",
  category: "Data & AI",
  icon: "code",
  outcomes: [
    "Write explicit prompts with a goal, context, constraints and answer format, and evaluate the responses",
    "Turn a feature idea into a specification with acceptance criteria and reusable prompt templates",
    "Measure prompt changes against versioned fixtures, rubrics and a baseline",
    "Guide a coding assistant through small, scoped changes inside clear permission and data boundaries",
    "Verify generated code with tests, browser checks, type checks and diff review",
    "Ship a feature with an evidence-based pull request, a release checklist and a tested rollback",
  ],
  tools: ["GitHub Copilot", "Git", "Next.js", "TypeScript", "Vitest", "Playwright", "Chrome DevTools", "Prompt fixtures"],
  modules: [
    {
      key: "prompt-first-steps",
      title: "Tasks, context and output",
      summary: "Beginner. How to state a task clearly, use examples and boundaries, and ask a model to show its assumptions and uncertainty. No prior experience needed.",
      links: [L("OpenAI: prompt engineering", `${OAI}/prompt-engineering`), L("Claude: prompting best practices", "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices")],
      topics: [
        { key: "prompt-task-context-format", title: "Write a prompt with a goal, context, constraints and format", hours: 2, goal: "Rewrite a vague prompt into one with a goal, audience, context, constraints and answer format, and show the difference on the same fixture.", subtopics: ["State the goal and the audience", "Give only the context that matters", "Set constraints and a length limit", "Specify the answer format", "Compare vague and specific versions on one fixture"], links: [L("OpenAI: prompt engineering", `${OAI}/prompt-engineering`), L("GitHub Copilot: prompt engineering", `${GH}/concepts/prompting-and-context/prompt-engineering`)] },
        { key: "prompt-examples-and-boundaries", title: "Few-shot examples, input boundaries and acceptance criteria", hours: 2.5, goal: "Choose between zero-shot and few-shot prompts, fence off input with clear delimiters and test the examples for contradictions and gaps.", subtopics: ["Compare zero-shot and few-shot prompts", "Pick examples that cover the edge cases", "Delimit input with tags or fences", "Write acceptance criteria for the answer", "Find contradictions and gaps in examples"], links: [L("Claude: use examples effectively", "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#use-examples-effectively"), L("OpenAI: prompt engineering", `${OAI}/prompt-engineering`)] },
        { key: "prompting-ambiguity-and-uncertainty", title: "Ask a model for assumptions, evidence and uncertainty", hours: 2, goal: "Prompt a model to list its assumptions, ask for clarification when the task is unclear and back its answer with evidence that can be checked independently.", subtopics: ["Ask for stated assumptions", "Let the model ask clarifying questions", "Request evidence and sources", "Ask for a short decision rationale", "Check claims independently"], links: [L("OpenAI: reasoning best practices", `${OAI}/reasoning-best-practices`), L("Claude: prompt engineering overview", "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview")] },
      ],
    },
    {
      key: "prompt-repeatability",
      title: "Structured and reusable prompts",
      summary: "Beginner. Structured output you can validate, prompt templates with versions, and choosing what goes into the context window.",
      links: [L("OpenAI: structured outputs", `${OAI}/structured-outputs`)],
      topics: [
        { key: "prompt-structured-output", title: "Request and validate structured output from a model", hours: 3, goal: "Request output that matches a JSON schema, validate it in code and handle missing values and refusals without crashing.", subtopics: ["Describe the shape with a JSON schema", "Validate results with Zod", "Handle missing values and refusals", "Tell UI formatting from API guarantees", "Retry or fall back on invalid output"], links: [L("OpenAI: structured outputs", `${OAI}/structured-outputs`), L("JSON Schema: understanding JSON Schema", "https://json-schema.org/understanding-json-schema/about"), L("Zod documentation", "https://zod.dev/")] },
        { key: "prompt-templating", title: "Reusable prompt templates with variables and versions", hours: 2.5, goal: "Build a versioned prompt template with named variables and representative inputs that keeps trusted instructions apart from reference material.", subtopics: ["Name variables and their types", "Keep representative test inputs", "Assign an owner and version notes", "Separate instructions from reference text", "Review template changes like code"], links: [L("OpenAI: text generation and prompts", `${OAI}/text`), L("Claude: structure prompts with XML tags", "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#structure-prompts-with-xml-tags")] },
        { key: "prompt-context-budget", title: "Curate context and compare quality, latency and cost", hours: 2.5, goal: "Choose which files and examples go into a prompt and compare quality, latency and token cost across prompt revisions.", subtopics: ["Pick files and examples on purpose", "Order long context for recall", "Count tokens per revision", "Use caching for stable prefixes", "Compare quality, latency and cost"], links: [L("OpenAI: latency optimization", `${OAI}/latency-optimization`), L("OpenAI: prompt caching", `${OAI}/prompt-caching`)] },
      ],
    },
    {
      key: "vibe-coding-orientation",
      title: "From idea to a small prototype",
      summary: "Beginner. The vibe coding workflow, giving a coding assistant the right repository context, and the Git loop for small changes. Introduces Git and the command line.",
      links: [L("Invicly: Git, GitHub & GitHub Actions", "/learn/paths/github-actions/"), L("Invicly: Frontend with React and Next.js", "/learn/paths/frontend-react-nextjs/"), L("Next.js installation", `${NX}/getting-started/installation`)],
      topics: [
        { key: "vibe-coding-workflow", title: "Vibe coding workflow: from feature idea to checklist", hours: 2, goal: "Turn a feature idea into a user story, acceptance criteria and a short implementation checklist with prototype and review checkpoints.", subtopics: ["Write a user story", "Add testable acceptance criteria", "Break work into a short checklist", "Mark prototype and review checkpoints", "Decide when a prototype is done"], links: [L("Atlassian: user stories", "https://www.atlassian.com/agile/project-management/user-stories"), L("Martin Fowler: Given When Then", "https://martinfowler.com/bliki/GivenWhenThen.html")] },
        { key: "coding-assistant-repo-context", title: "Give a coding assistant the right repository context", hours: 2.5, goal: "Point a coding assistant at the relevant files, types, examples and conventions and add scoped repository instructions it supports.", subtopics: ["Attach the files that matter", "Share data types and examples", "State project conventions", "Add repository custom instructions", "Check what context the assistant used"], links: [L("Copilot: add repository custom instructions", `${GH}/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions`), L("VS Code: manage chat context", `${VSC}/chat/copilot-chat-context`)] },
        { key: "git-small-change-loop", title: "The Git loop for small AI-assisted changes", hours: 3, goal: "Read the working tree, create a branch, review the assistant's plan, make one bounded edit and inspect the diff before committing.", subtopics: ["Learn the basic terminal commands", "Read git status and the log", "Create a branch with git switch", "Review the plan before any edit", "Inspect git diff before committing"], links: [L("Git: git status", `${GIT}/git-status`), L("Git: git switch", `${GIT}/git-switch`), L("Git: git diff", `${GIT}/git-diff`)] },
      ],
    },
    {
      key: "prompt-evaluation",
      title: "Measure improvement",
      summary: "Intermediate. Versioned evaluation fixtures, choosing between graders, and comparing prompt candidates against a baseline.",
      links: [L("OpenAI: evaluation best practices", `${OAI}/evaluation-best-practices`)],
      topics: [
        { key: "prompt-eval-fixtures", title: "Build versioned evaluation fixtures for prompts", hours: 3, goal: "Build a versioned fixture set of normal, edge and high-cost failure cases, each with the expected behaviour written down.", subtopics: ["Collect normal cases", "Add edge cases and empty input", "Include costly failure cases", "Write the expected behaviour per case", "Version fixtures with the prompt"], links: [L("Claude: define success and build tests", "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests"), L("OpenAI: evaluation best practices", `${OAI}/evaluation-best-practices`)] },
        { key: "prompt-rubrics-and-graders", title: "Deterministic checks, human review and model graders", hours: 3, goal: "Pick deterministic checks, human review or a rubric-based model grader for each criterion and calibrate graders against reviewed examples.", subtopics: ["Use exact and schema checks first", "Write a scoring rubric", "Run a model grader on the rubric", "Calibrate against human-reviewed examples", "Record grader uncertainty"], links: [L("OpenAI: evals", `${OAI}/evals`), L("Claude: define success and build tests", "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests")] },
        { key: "prompt-regression-workflow", title: "Compare prompt candidates against a baseline", hours: 3, goal: "Run a candidate prompt against the baseline on accuracy, format validity, latency and cost and decide with a pass threshold.", subtopics: ["Freeze a baseline prompt and model", "Score accuracy and format validity", "Track latency and cost", "Set pass thresholds", "Note reproducibility limits"], links: [L("OpenAI: evals", `${OAI}/evals`), L("OpenAI: evaluation best practices", `${OAI}/evaluation-best-practices`)] },
      ],
    },
    {
      key: "coding-assistant-specs",
      title: "Use focused prompts for real engineering tasks",
      summary: "Intermediate. Implementing from a spec, debugging with evidence, and refactoring and reviewing generated code.",
      links: [L("Copilot cookbook", `${GH}/tutorials/copilot-cookbook`)],
      topics: [
        { key: "prompt-implementation-from-spec", title: "Prompt a coding assistant to implement from a spec", hours: 3, goal: "Use a reusable brief to get a minimal change limited to named files, following project conventions and meeting observable acceptance tests.", subtopics: ["Write a reusable implementation brief", "Limit the files in scope", "Restate project conventions", "Name observable acceptance tests", "Reject changes outside the scope"], links: [L("Copilot: prompt engineering", `${GH}/concepts/prompting-and-context/prompt-engineering`), L("Copilot: chat in your IDE", `${GH}/how-tos/copilot-in-your-ide/chat-with-copilot/chat-in-ide`)] },
        { key: "prompt-debug-with-evidence", title: "Debug with a coding assistant using real evidence", hours: 3, goal: "Give the assistant reproduction steps, logs and expected versus actual behaviour, get ranked hypotheses and verify the fix with the smallest diagnostic.", subtopics: ["Write reproduction steps", "Share logs and the error output", "State expected and actual behaviour", "Ask for ranked hypotheses", "Add one diagnostic and verify the fix"], links: [L("Copilot cookbook: debug errors", `${GH}/tutorials/copilot-cookbook/debug-errors`), L("Git: git bisect", `${GIT}/git-bisect`)] },
        { key: "prompt-refactor-and-review", title: "Refactor and review AI-generated code safely", hours: 3, goal: "Define behaviour invariants before a refactor and review the generated code for correctness, complexity, accessibility and unintended changes.", subtopics: ["Write behaviour invariants", "Fix the test scope first", "Keep public interfaces compatible", "Review for complexity and accessibility", "Spot unintended changes in the diff"], links: [L("Copilot cookbook: refactor code", `${GH}/tutorials/copilot-cookbook/refactor-code`), L("Copilot: use code review", `${GH}/how-tos/use-copilot-agents/use-code-review`)] },
      ],
    },
    {
      key: "coding-assistant-testing",
      title: "Verify code through normal entry points",
      summary: "Intermediate. A test strategy for generated code, checking UI in a real browser, and running the repository's checks before review.",
      links: [L("Next.js: testing", `${NX}/guides/testing`)],
      topics: [
        { key: "assistant-test-strategy", title: "Plan tests for AI-generated features", hours: 3, goal: "Map each requirement to unit, integration or end-to-end checks, including invalid input, empty states, authorisation and regression cases.", subtopics: ["Map requirements to test levels", "Cover invalid input and empty states", "Test authorisation boundaries", "Add a regression test per bug", "Set up Vitest in Next.js"], links: [L("Next.js: testing", `${NX}/guides/testing`), L("Next.js: set up Vitest", `${NX}/guides/testing/vitest`), L("Copilot cookbook: testing code", `${GH}/tutorials/copilot-cookbook/testing-code`)] },
        { key: "assistant-ui-verification", title: "Verify UI changes in a real browser", hours: 3, goal: "Exercise browser flows, keyboard access, mobile layout, loading and error states and capture evidence tied to each acceptance criterion.", subtopics: ["Drive the flow with Playwright", "Check keyboard access and focus", "Test mobile viewports", "Cover loading and error states", "Save screenshots as evidence"], links: [L("Playwright: getting started", "https://playwright.dev/docs/intro"), L("Playwright: accessibility testing", "https://playwright.dev/docs/accessibility-testing"), L("Playwright: emulation", "https://playwright.dev/docs/emulation")] },
        { key: "assistant-ci-review", title: "Run repository checks and review the pull request", hours: 2.5, goal: "Run lint, type checks, tests and the build, inspect package and lockfile changes and write a compact pull request review.", subtopics: ["Run lint and the type check", "Run tests and the build", "Inspect new packages", "Read lockfile changes", "Write a compact review"], links: [L("npm: package-lock.json", "https://docs.npmjs.com/cli/v10/configuring-npm/package-lock-json/"), L("GitHub: dependency review", "https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review"), L("GitHub: pull request reviews", "https://docs.github.com/en/pull-requests/reference/pull-request-reviews")] },
      ],
    },
    {
      key: "coding-assistant-permissions",
      title: "Manage workspace and data access",
      summary: "Intermediate. Permission boundaries for chat, edit and agent modes, handling untrusted content, and keeping data and secrets private.",
      links: [L("Invicly: Cyber Security Fundamentals", "/learn/paths/cyber-security-fundamentals/"), L("VS Code: agent security", `${VSC}/agents/run/security`)],
      topics: [
        { key: "coding-agent-permission-boundaries", title: "Permission boundaries for coding assistants and agents", hours: 2.5, goal: "Compare chat, edit and agent modes and limit repository, network and tool access so consequential actions need approval.", subtopics: ["Compare chat, edit and agent modes", "Limit files and repositories in scope", "Restrict network and terminal access", "Require approval for risky actions", "Review the action log"], links: [L("VS Code: agents overview", `${VSC}/agents/overview`), L("VS Code: agent security", `${VSC}/agents/run/security`)] },
        { key: "prompt-untrusted-content", title: "Keep untrusted content out of assistant instructions", hours: 2.5, goal: "Treat tool output, web pages, tickets and documents as data and test that the assistant stays in scope when given a benign instruction conflict.", subtopics: ["Name sources of untrusted content", "Mark data apart from instructions", "Plant a benign conflicting instruction", "Check the assistant stays in scope", "Limit what a hijacked step can do"], links: [L("OWASP: LLM01 prompt injection", "https://genai.owasp.org/llmrisk/llm01-prompt-injection/"), L("Copilot: risks and mitigations", `${GH}/concepts/security-governance-and-network-settings/risks-and-mitigations`)] },
        { key: "coding-assistant-privacy", title: "Privacy, secrets and provenance with coding assistants", hours: 2.5, goal: "Use synthetic data and secret placeholders, configure provider data settings and review dependencies and generated migrations before they land.", subtopics: ["Use synthetic data and placeholders", "Exclude sensitive files from context", "Check provider data settings", "Verify dependency provenance", "Review generated migrations"], links: [L("Copilot: exclude content", `${GH}/how-tos/configure-content-exclusion/exclude-content-from-copilot`), L("GitHub: secret scanning", "https://docs.github.com/en/code-security/concepts/secret-security/secret-scanning"), L("npm: provenance statements", "https://docs.npmjs.com/generating-provenance-statements/")] },
      ],
    },
    {
      key: "agent-assisted-tooling",
      title: "Use external context responsibly",
      summary: "Intermediate. Connecting a read-only MCP context source, planned handoffs to an agent, and a shared prompt pack for a team.",
      links: [L("Model Context Protocol", "https://modelcontextprotocol.io/docs/2026-07-28/getting-started/intro"), L("Invicly: Generative and Agentic AI with RAG", "/learn/paths/generative-agentic-ai-rag/")],
      topics: [
        { key: "assistant-mcp-context", title: "Connect a read-only MCP server to a coding assistant", hours: 3, goal: "Connect a small read-only MCP context source in an optional lab and explain its trust, credentials, capability scope and audit trail.", subtopics: ["Explain MCP hosts, clients and servers", "Add a read-only server in VS Code", "Scope credentials and capabilities", "Decide which servers to trust", "Keep an audit trail of tool calls"], links: [L("MCP: architecture", "https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture"), L("VS Code: add MCP servers", `${VSC}/agent-customization/mcp-servers`), L("MCP: security best practices", "https://modelcontextprotocol.io/docs/2025-11-25/tutorials/security/security_best_practices")] },
        { key: "coding-agent-handoffs", title: "Hand off a scoped task to a coding agent", hours: 3, goal: "Write a scoped plan with review checkpoints for an agent task and stop or roll back the change when validation fails.", subtopics: ["Write a scoped task plan", "Set review checkpoints", "Isolate work on a branch or worktree", "Stop when validation fails", "Roll back with git revert"], links: [L("Copilot: cloud agent", `${GH}/how-tos/use-copilot-agents/cloud-agent`), L("Git: git worktree", `${GIT}/git-worktree`), L("Git: git revert", `${GIT}/git-revert`)] },
        { key: "prompt-pack-for-teams", title: "Maintain a shared prompt pack for a team", hours: 2.5, goal: "Maintain versioned prompt files for planning, implementation, debugging, code review, test design and documentation, each with expected output.", subtopics: ["Pick the core task templates", "Store prompts as files in the repo", "Write expected output per template", "Add version notes", "Review and retire old prompts"], links: [L("VS Code: prompt files", `${VSC}/agent-customization/prompt-files`), L("Copilot: prompt files library", `${GH}/tutorials/customization-library/prompt-files`)] },
      ],
    },
    {
      key: "assisted-release-engineering",
      title: "Production readiness",
      summary: "Advanced. Release checks and rollback for AI-assisted changes, and finding subtle risks in generated code.",
      links: [L("Next.js: production checklist", `${NX}/guides/production-checklist`)],
      topics: [
        { key: "assisted-release-rollback", title: "Release and roll back an AI-assisted change", hours: 3.5, goal: "Review configuration, migrations, release checks and monitoring and simulate a failed release and its rollback in a local or preview environment.", subtopics: ["Check environment configuration", "Plan expand-and-contract migrations", "Run the release checklist", "Watch for errors after release", "Simulate a failure and roll back"], links: [L("Next.js: environment variables", `${NX}/guides/environment-variables`), L("Prisma: expand and contract pattern", "https://www.prisma.io/dataguide/types/relational/expand-and-contract-pattern"), L("Google SRE: canarying releases", "https://sre.google/workbook/canarying-releases/")] },
        { key: "assistant-change-risk-review", title: "Find subtle risks in AI-generated changes", hours: 3.5, goal: "Use repository evidence to find idempotency, concurrency, backward-compatibility and operational problems in generated code.", subtopics: ["Check idempotency of writes", "Question concurrency assumptions", "Test backward compatibility", "Review logging and error handling", "Back each finding with evidence"], links: [L("MDN: idempotent PUT", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PUT"), L("PostgreSQL: transaction isolation", "https://www.postgresql.org/docs/current/transaction-iso.html")] },
      ],
    },
    {
      key: "vibe-coding-capstone",
      title: "Ship a small feature with evidence",
      summary: "Advanced. Spec, build and release a small task or notes feature with a prompt pack, acceptance matrix, decision log and a demonstrated rollback.",
      links: [L("GitHub: creating a pull request", "https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request")],
      topics: [
        { key: "vibe-capstone-spec", title: "Vibe coding capstone: feature brief and test plan", hours: 4, goal: "Write a feature brief with constraints, first prompt versions, expected behaviour, an acceptance matrix and a baseline test plan before any code.", subtopics: ["Write the feature brief and constraints", "Draft the first prompt versions", "Build the acceptance matrix", "Write a baseline test plan", "Start the decision log"], links: [L("Copilot: prompt engineering", `${GH}/concepts/prompting-and-context/prompt-engineering`), L("Next.js: testing", `${NX}/guides/testing`)] },
        { key: "vibe-capstone-implementation", title: "Vibe coding capstone: build the feature and fix a bug", hours: 8, goal: "Build the feature in small reviewed changes, record prompt iterations including one failure that changed the next prompt, fix one real bug and review the diff.", subtopics: ["Build in small reviewed commits", "Record before-and-after prompts", "Log a failure that changed a prompt", "Fix one real bug with a test", "Write diff review notes"], links: [L("Copilot: chat in your IDE", `${GH}/how-tos/copilot-in-your-ide/chat-with-copilot/chat-in-ide`), L("Git: git diff", `${GIT}/git-diff`)] },
        { key: "vibe-capstone-release", title: "Vibe coding capstone: release with evidence and rollback", hours: 5, goal: "Run tests and accessibility checks, open a pull request with evidence, validate a local or preview release and demonstrate a rollback.", subtopics: ["Run tests and accessibility checks", "Attach test output to the pull request", "Validate a preview or local release", "Demonstrate the rollback", "Finish the release checklist"], links: [L("Playwright: accessibility testing", "https://playwright.dev/docs/accessibility-testing"), L("Git: git revert", `${GIT}/git-revert`), L("GitHub: creating a pull request", "https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request")] },
      ],
    },
  ],
};

export default path;
