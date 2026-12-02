import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "assisted-release-engineering/assisted-release-rollback": {
    plain: [
      "Releasing means putting your change in front of real users. Until then it only runs on your machine, where everything is set up the way you like. A release can fail for boring reasons: a setting is missing, a database does not match the code, or nobody is watching.",
      "AI tools write code quickly, which makes it tempting to release quickly too. The code may look clean, yet the tool cannot see your production settings or your live data. That is your job, and a short checklist does it well.",
      "A good release has a plan for going back. If the new version misbehaves, you want to return to the last good one in minutes. The safest way is to change the database in two steps, so old and new code both work in between.",
      "You do not need a big company setup to practise. A local build, a preview deployment and git revert are enough to rehearse a failed release. Do the rehearsal once, write down what you learned, and the real thing feels calm.",
    ],
    deepDive: [
      {
        heading: "Check environment configuration",
        body: "Configuration is anything that changes between environments: URLs, keys, feature flags. In Next.js, variables are read from files such as .env.local and from the host. Only variables whose names start with NEXT_PUBLIC_ are sent to the browser, and they are fixed into the bundle when you build. Server-only variables are read at runtime. Keep a list of every variable the change reads and compare it against each target environment. Never commit real secrets. Use placeholders in a file such as .env.example.",
        bullets: [
          "List variables from the diff, not from memory.",
          "Compare preview and production values by name, not by secret value.",
          "Rebuild after changing a NEXT_PUBLIC_ value.",
          "Fail fast at startup if a required variable is missing.",
        ],
      },
      {
        heading: "Plan expand-and-contract migrations",
        body: "Rolling code back is easy. Rolling data back is not. Expand and contract keeps both versions working. First you expand: add a nullable column or a new table. Then new code writes to both places and you backfill old rows. Then you switch reads. Only in a later release, after you are sure you will not roll back, do you contract and drop the old column. Each step is its own release. An AI assistant often proposes one big migration, so ask it to split the change into these steps.",
        visual: {
          type: "compare",
          title: "One-step change versus expand and contract",
          columns: [
            { title: "One big migration", points: ["Renames a column in place", "Old code breaks at once", "Rollback needs a data restore", "Short, risky window"] },
            { title: "Expand and contract", points: ["Adds new before removing old", "Old and new code both work", "Rollback is a code revert", "Several small releases"] },
          ],
        },
      },
      {
        heading: "Run the checklist and watch",
        body: "A release checklist is a short list you tick with evidence. Typical items: tests pass, build passes, variables present, migration applied to a copy first, rollback command written, owner named. After deploy, watch for a fixed time. Look at the error rate, response time and logs of the new version. A canary release sends a small share of traffic to the new version first, which limits the damage if something is wrong. Decide the stop rule beforehand, for example roll back if errors double.",
        bullets: [
          "Name who watches and for how long.",
          "Compare against the old version, not against zero.",
          "Write the stop rule before you deploy.",
        ],
      },
      {
        heading: "Simulate a failure and roll back",
        body: "Prerequisites: a git repository, Node installed and a local build. Steps: create a branch, add a deliberate bug such as a health route that returns 500, commit it, run the app and confirm the failure with curl. Expected evidence: the status code is 500. Then run git revert on that commit, rebuild and confirm the code is 200 again. Cleanup: delete the branch and stop the server. On a host with preview deployments, the same idea works by redeploying the previous commit. Always revert with a new commit rather than rewriting shared history.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Rollback after a failed canary",
        actors: ["Engineer", "Host", "Monitoring"],
        messages: [
          { from: 0, to: 1, label: "Deploy new version to 5% of traffic" },
          { from: 2, to: 0, label: "Error rate rises above the stop rule" },
          { from: 0, to: 1, label: "Route all traffic to the previous version" },
          { from: 2, to: 0, label: "Error rate returns to normal" },
          { from: 0, to: 0, label: "Record the cause in the decision log" },
        ],
      },
    ],
    examples: [
      {
        title: "Catch a missing variable before release",
        explanation:
          "A generated change calls a payment provider and reads PAYMENTS_API_URL. The preview has it, production does not. A small startup check turns a vague runtime failure into a clear message during the release checklist.",
        code: {
          lang: "ts",
          code: "const required = [\"DATABASE_URL\", \"PAYMENTS_API_URL\"];\nconst missing = required.filter((name) => !process.env[name]);\nif (missing.length > 0) {\n  throw new Error(\"Missing environment variables: \" + missing.join(\", \"));\n}",
        },
      },
      {
        title: "Split a rename into safe releases",
        explanation:
          "The assistant proposes renaming users.name to users.full_name in one migration. You ask for expand and contract instead. Release one adds full_name and writes both. Release two backfills and reads full_name. Release three drops name.",
        code: {
          lang: "sql",
          code: "-- release 1: expand\nALTER TABLE users ADD COLUMN full_name text;\n-- release 2: backfill\nUPDATE users SET full_name = name WHERE full_name IS NULL;\n-- release 3: contract (later, after a safe period)\nALTER TABLE users DROP COLUMN name;",
        },
      },
    ],
    cheatSheet: [
      "Only NEXT_PUBLIC_ variables reach the browser, and they are fixed at build time.",
      "Expand, backfill, switch reads, contract: one release each.",
      "Never drop a column in the release that stops using it.",
      "Write the stop rule before deploying, not after.",
      "Roll back with git revert, which adds a new commit.",
      "A canary sends a small share of traffic to the new version first.",
      "Keep .env.example with placeholders and never commit real secrets.",
    ],
    quiz: [
      {
        q: "Which Next.js variables are available in browser code?",
        options: ["Every variable in .env.local", "Variables whose names start with NEXT_PUBLIC_", "Only variables set at runtime", "Variables ending in _KEY"],
        answer: 1,
        why: "Next.js only exposes variables with the NEXT_PUBLIC_ prefix to the browser, inlined at build time.",
      },
      {
        q: "Why is dropping an old column in the same release risky?",
        options: ["It makes the build slower", "Old code cannot run again if you roll back", "SQL does not allow it", "It deletes the new column too"],
        answer: 1,
        why: "A rollback returns old code, which still expects the dropped column.",
      },
      {
        q: "What is a canary release?",
        options: ["Sending a small share of traffic to the new version first", "A test run only in CI", "A release on Fridays only", "A copy of the database"],
        answer: 0,
        why: "A canary limits damage by exposing few users while you watch the results.",
      },
      {
        q: "Which command undoes a shared commit without rewriting history?",
        options: ["git reset --hard", "git push --force", "git revert", "git rebase -i"],
        answer: 2,
        why: "git revert adds a new commit that reverses an earlier one, so shared history stays intact.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List every environment variable used by a small project and mark which ones are missing in a second environment.",
        hint: "Search the code for process.env.",
        solution: "grep -rhoE \"process\\.env\\.[A-Z_]+\" src | sort -u\nCompare the list with the names in your preview settings.\nWrite each missing name into the checklist.",
      },
      {
        level: "medium",
        task: "Turn a one-step column rename into three expand-and-contract releases and write the SQL for each.",
        hint: "Add, backfill, then drop, in separate releases.",
        solution: "Release 1: ALTER TABLE t ADD COLUMN new_name text;\nRelease 2: UPDATE t SET new_name = old_name WHERE new_name IS NULL;\nSwitch the code to read new_name.\nRelease 3: ALTER TABLE t DROP COLUMN old_name;\nBetween releases, confirm both versions pass tests.",
      },
      {
        level: "hard",
        task: "Rehearse a failed release locally and record evidence: status code before, during and after the rollback.",
        hint: "Break a health route on a branch, then revert.",
        solution: "git switch -c rehearsal\nMake /api/health return 500, commit, run, curl: expect 500.\ngit revert --no-edit HEAD, run, curl: expect 200.\nSave the three outputs in the release checklist.\nCleanup: git switch -, git branch -D rehearsal.",
      },
    ],
    faq: [
      { q: "Do I need a staging server to practise releases?", a: "No. A local production build and a preview deployment are enough to rehearse the steps and the rollback." },
      { q: "Is rolling back always the right move?", a: "Not always. If the data has changed in a way old code cannot read, a fix-forward may be safer. Expand and contract keeps rollback possible." },
      { q: "Why not just trust the AI-written migration?", a: "The assistant cannot see your live data or traffic. Review it, run it on a copy and split it into safe steps." },
    ],
  },
  "assisted-release-engineering/assistant-change-risk-review": {
    plain: [
      "Generated code often works when you try it once. The trouble starts later, when a user double-clicks, two people act at the same moment, or an older app talks to the new server. These are subtle risks because a quick test does not show them.",
      "You can find them by asking a few plain questions of any change. What happens if this runs twice? What happens if two of these run together? Can old callers still use it? Will I know if it fails? Each question has a clear way to check.",
      "Checking means evidence, not feelings. Write a small test, read the exact lines, or run a query. A review note that says 'file X line 40 updates stock without a lock; test Y shows it oversells' is useful. 'Looks risky' is not.",
      "You can ask the assistant to help, but treat its answer as a lead to verify. It can suggest where to look. You decide what is true by running the code.",
    ],
    deepDive: [
      {
        heading: "Idempotency of writes",
        body: "An operation is idempotent if repeating it leaves the same final state. In HTTP, PUT and DELETE are defined as idempotent, and POST is not. Networks retry requests, and users click twice, so a non-idempotent write can create duplicates or charge twice. Common fixes: a client-sent idempotency key stored with a unique constraint, an upsert such as INSERT with ON CONFLICT in PostgreSQL, or a check for an existing record before creating. Ask the assistant: what happens when this endpoint is called twice with the same body?",
        bullets: [
          "Look for INSERT without a unique key.",
          "Look for counters changed by +1 on retry.",
          "Test by sending the same request twice.",
        ],
      },
      {
        heading: "Concurrency assumptions",
        body: "A race happens when code reads a value, decides, then writes, while another request does the same between those steps. The result is a lost update. Fix it by moving the decision into the database: one UPDATE with a condition, a unique constraint, a row lock such as SELECT ... FOR UPDATE, or a stricter transaction isolation level. PostgreSQL's default, Read Committed, does not stop every race, so do not assume a transaction alone is enough. Test with two parallel requests and count the results.",
        visual: {
          type: "flow",
          title: "From suspicion to evidence on a race",
          steps: [
            { label: "Spot read then write" },
            { label: "Write a parallel test" },
            { label: "Observe wrong count" },
            { label: "Make it atomic" },
            { label: "Rerun test and attach output" },
          ],
        },
      },
      {
        heading: "Backward compatibility",
        body: "Old mobile apps, cached pages and other services keep calling your API after you release. Removing a field, renaming a parameter or tightening validation can break them. Keep fields you remove for a deprecation period, add new fields as optional, and run old test fixtures or recorded requests against the new code. Contract tests are a good fit. Ask: who calls this today, and which version of them?",
        bullets: [
          "Adding an optional field is usually safe.",
          "Removing or renaming a field is a breaking change.",
          "Run old fixtures against new code.",
        ],
      },
      {
        heading: "Logging, errors and evidence",
        body: "Operational problems hide in empty catch blocks, vague messages and logs that leak secrets. Check that errors are logged once with context such as request id and the failing input type, that failures return the right status code, and that tokens and personal data never reach logs. Then write every finding in the same shape: what, where, how you proved it, suggested fix. This keeps the review fair and lets the next person check it.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "A weak finding and a strong finding",
        columns: [
          { title: "Weak", points: ["This might be a race", "No file or line", "No test", "Cannot be checked"] },
          { title: "Strong", points: ["orders.ts line 40 reads then writes", "Two parallel requests oversell", "Test output attached", "Fix and rerun shown"] },
        ],
      },
    ],
    examples: [
      {
        title: "Make a retried order safe",
        explanation:
          "A generated endpoint inserts an order on every call. A mobile client retries after a timeout and the customer gets two orders. You add a unique key sent by the client and let the database reject the copy.",
        code: {
          lang: "sql",
          code: "ALTER TABLE orders ADD COLUMN idempotency_key text;\nCREATE UNIQUE INDEX orders_idem ON orders (idempotency_key);\n\nINSERT INTO orders (idempotency_key, total)\nVALUES ('key-123', 40)\nON CONFLICT (idempotency_key) DO NOTHING;",
        },
      },
      {
        title: "Fix a lost update on stock",
        explanation:
          "The code reads stock, checks it is above zero, then writes stock minus one. Two buyers both pass the check. You replace it with one conditional update and check how many rows changed.",
        code: {
          lang: "sql",
          code: "UPDATE products\nSET stock = stock - 1\nWHERE id = 7 AND stock > 0;\n-- affected rows = 1: sold\n-- affected rows = 0: sold out",
        },
      },
    ],
    cheatSheet: [
      "Ask: what happens if this runs twice, together, for an old client, or fails?",
      "PUT and DELETE are idempotent in HTTP. POST is not by default.",
      "Use a unique constraint plus ON CONFLICT for safe retries in PostgreSQL.",
      "Make check-and-change one atomic statement where you can.",
      "Removing or renaming a response field is a breaking change.",
      "Never log tokens, passwords or full personal data.",
      "Every finding: what, where, proof, fix.",
    ],
    quiz: [
      {
        q: "Which HTTP method is not idempotent by default?",
        options: ["PUT", "DELETE", "GET", "POST"],
        answer: 3,
        why: "POST usually creates something new each time, so repeating it can create duplicates.",
      },
      {
        q: "What is the best fix for a read-then-write race on stock?",
        options: ["A single conditional UPDATE", "A longer sleep", "Reading twice", "Logging more"],
        answer: 0,
        why: "Moving the check into one atomic statement removes the gap between read and write.",
      },
      {
        q: "Which change is usually backward compatible for API clients?",
        options: ["Renaming a field", "Removing an unused-looking field", "Adding a new optional field", "Making an optional field required"],
        answer: 2,
        why: "Old clients ignore fields they do not know, while the other changes break them.",
      },
      {
        q: "What makes a review finding useful?",
        options: ["A confident tone", "Evidence such as a failing test or a file and line", "A long list of worries", "The assistant's agreement"],
        answer: 1,
        why: "Evidence lets anyone repeat the check and confirm or reject the finding.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Send the same create request twice to a local endpoint and note how many rows exist afterwards.",
        hint: "Use curl twice, then count rows.",
        solution: "curl -X POST localhost:3000/api/orders -d '{\"total\":40}' (twice)\nSELECT count(*) FROM orders;\nIf the count is 2, the write is not idempotent.\nRecord the command and result as evidence.",
      },
      {
        level: "medium",
        task: "Write a parallel test that exposes a lost update on a counter, then fix it with one atomic statement.",
        hint: "Run 20 requests at once and compare the final value.",
        solution: "Before: read value, write value + 1. 20 parallel calls end below 20.\nFix: UPDATE counters SET value = value + 1 WHERE id = 1;\nRerun the 20 calls: final value is 20.\nAttach both outputs.",
      },
      {
        level: "hard",
        task: "Review a generated diff for compatibility and operations. Produce three findings, each with evidence.",
        hint: "Compare old fixtures, read the catch blocks, grep the logs.",
        solution: "Finding 1: field total renamed, old fixture fails (test output).\nFinding 2: catch block at api.ts:52 swallows the error (line ref).\nFinding 3: token logged at auth.ts:18 (grep output).\nFor each: suggested fix and a rerun result.",
      },
    ],
    faq: [
      { q: "Is a database transaction enough to stop race conditions?", a: "Not always. PostgreSQL defaults to Read Committed, which still allows some races. Use atomic statements, constraints, locks or a stricter isolation level." },
      { q: "Can I ask the AI to find these risks for me?", a: "Yes, as a source of leads. Always verify each one with a test or a line reference before you trust it." },
      { q: "How do I know who still calls my old API?", a: "Check access logs, client versions and contract tests, and keep deprecated fields for a stated period." },
    ],
  },
};

export default extra;
