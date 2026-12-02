import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "assisted-release-engineering/assisted-release-rollback": {
    summary:
      "A release is the moment a change leaves your laptop and meets real users. AI-assisted changes can look tidy and still break configuration, data or monitoring, so you check those things on purpose and practise the rollback before you need it.",
    analogy:
      "Releasing is like a plane taking off: the pilot runs a checklist first, watches the gauges after, and knows where the runway is if the engine fails.",
    visuals: [
      {
        type: "flow",
        title: "A release with a way back",
        steps: [
          { label: "Check config", detail: "Every variable the change needs exists in the target environment." },
          { label: "Expand schema", detail: "Add new columns or tables without removing anything old." },
          { label: "Deploy", detail: "Ship the code to preview or a small share of traffic." },
          { label: "Watch", detail: "Errors, latency and logs for the new version." },
          { label: "Keep or roll back", detail: "Move on if healthy, go back to the last good version if not." },
        ],
      },
      {
        type: "cycle",
        title: "Expand and contract migration",
        steps: [
          { label: "Expand", detail: "Add the new column. Old code still works." },
          { label: "Dual write", detail: "New code writes to old and new." },
          { label: "Backfill", detail: "Copy old data into the new place." },
          { label: "Switch reads", detail: "Read from the new column." },
          { label: "Contract", detail: "Drop the old column in a later release." },
        ],
      },
    ],
    keyPoints: [
      "List every environment variable the change reads and confirm it is set in each environment. Variables prefixed NEXT_PUBLIC_ in Next.js are baked into the browser bundle at build time, so they must be right before you build.",
      "Never delete or rename a database column in the same release that stops using it. Expand first, contract in a later release, so the old code can still run during a rollback.",
      "Write the release checklist before you deploy, and tick items with evidence such as a command output or a link.",
      "Decide in advance what 'bad' looks like after release, for example an error rate above the normal level, and who rolls back.",
      "Rehearse the rollback in a local or preview environment. A rollback you have never run is a guess.",
    ],
    terms: [
      { term: "Expand and contract", meaning: "A migration style that adds the new shape first and removes the old shape only later." },
      { term: "Rollback", meaning: "Returning to the previous working version of the code or release." },
      { term: "Canary", meaning: "Sending a small share of real traffic to the new version first to see if it is healthy." },
      { term: "Environment variable", meaning: "A setting such as a URL or key that lives outside the code and differs per environment." },
      { term: "Backward compatible", meaning: "New code or data that the previous version can still work with." },
    ],
    example: {
      lang: "bash",
      caption: "A local release rehearsal with git. The branch name is a placeholder.",
      code: "git switch -c release-rehearsal\nnpm run build && npm test\nnpm start &\ncurl -s -o /dev/null -w \"%{http_code}\\n\" http://localhost:3000/api/health\n# simulate a failure: break the health route, commit it\ngit commit -am \"Break health route on purpose\"\ngit revert --no-edit HEAD\nnpm run build && npm start",
    },
    pitfalls: [
      "Trusting that a green build means the production variables exist. Builds often pass with missing runtime secrets.",
      "Dropping a column in the same release as the code change, which makes rollback impossible without restoring data.",
      "Skipping the watch step because the deploy 'worked'. Many failures only show under real traffic.",
    ],
    check: [
      { q: "Why expand before you contract?", a: "Because the old code version must keep working with the database if you roll back." },
      { q: "What does a rollback rehearsal prove?", a: "That the steps, commands and people actually work, before a real incident." },
      { q: "Why check environment variables per environment?", a: "Preview, staging and production often hold different values, and a missing one fails only at runtime." },
    ],
  },
  "assisted-release-engineering/assistant-change-risk-review": {
    summary:
      "AI-generated code often passes the happy path and hides problems that only appear when a request is repeated, two users collide, or an older client calls the new code. You find these by asking sharp questions and backing each finding with evidence from the repository.",
    analogy:
      "It is like proofreading a contract: the sentences read fine, so you hunt for the clauses that fail when something unusual happens.",
    visuals: [
      {
        type: "tree",
        title: "Four risk areas to review",
        root: "Generated change",
        children: [
          { label: "Idempotency", children: ["Retried POST creates duplicates?", "Is there a unique key?"] },
          { label: "Concurrency", children: ["Read then write races?", "Transaction or lock used?"] },
          { label: "Compatibility", children: ["Old clients still work?", "Response fields removed?"] },
          { label: "Operations", children: ["Errors logged with context?", "Secrets kept out of logs?"] },
        ],
      },
      {
        type: "sequence",
        title: "A lost update caused by a race",
        actors: ["User A", "User B", "Database"],
        messages: [
          { from: 0, to: 2, label: "Read stock = 1" },
          { from: 1, to: 2, label: "Read stock = 1" },
          { from: 0, to: 2, label: "Write stock = 0" },
          { from: 1, to: 2, label: "Write stock = 0 (oversold)" },
        ],
      },
    ],
    keyPoints: [
      "An idempotent write gives the same result when repeated. PUT is defined as idempotent in HTTP, and POST is not, so a retried POST needs a unique key or a check.",
      "Look for read-then-write code. Fix it with a single atomic statement, a unique constraint, or a transaction at the right isolation level.",
      "Test backward compatibility by running the old client or old test fixtures against the new code.",
      "Check that failures are logged with enough context, that errors are not swallowed, and that no secrets or personal data reach the logs.",
      "Every review finding needs evidence: a file and line, a failing test, a log line or a query result.",
    ],
    terms: [
      { term: "Idempotent", meaning: "Doing it once or many times leaves the same final state." },
      { term: "Race condition", meaning: "A bug that depends on the timing of two actions happening at the same time." },
      { term: "Isolation level", meaning: "A database setting that controls how much concurrent transactions can see of each other." },
      { term: "Unique constraint", meaning: "A database rule that rejects a second row with the same key." },
      { term: "Backward compatibility", meaning: "Older callers keep working after the change." },
    ],
    pitfalls: [
      "Writing findings such as 'this looks risky' with no evidence. Reproduce it or point to the line.",
      "Assuming a transaction alone prevents lost updates. The default isolation level may still allow them.",
      "Reviewing only the new files and missing a changed function signature that old callers use.",
    ],
    check: [
      { q: "Why is a retried POST risky?", a: "POST is not idempotent by default, so a retry can create a duplicate unless you add a key or check." },
      { q: "How can you remove a read-then-write race?", a: "Use one atomic update, a unique constraint or a transaction with suitable isolation." },
      { q: "What counts as evidence for a finding?", a: "A failing test, a file and line reference, a log line or a query result you can repeat." },
    ],
  },
};

export default explainers;
