import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "agent-assisted-tooling/assistant-mcp-context": {
    plain: [
      "An assistant on its own only knows what is in its training and in the files you show it. Often you want it to look something up: a page in your docs, a row in a test database, a ticket. The Model Context Protocol, or MCP, is a common way to plug such sources into an assistant.",
      "There are three roles. The host is the app you use, like your editor. Inside it, a client holds a connection to one server. The server is a small program that offers things the assistant can use: tools to run, resources to read and ready-made prompts.",
      "Because a server can act for the assistant, you must decide whether to trust it. A local server runs code on your computer. A remote server receives whatever the assistant sends it. Start with a server you wrote yourself or one from a source you can check.",
      "Then keep its power small. Give it a read-only credential, turn on only the tools you need, and keep a log of the calls it made. If something goes wrong, the log tells you what happened.",
    ],
    deepDive: [
      {
        heading: "Hosts, clients and servers",
        body: "In the MCP design, the host is the application that contains the assistant. For each server it connects to, the host creates a client. That client holds a dedicated connection to that single server. So three servers means three clients inside one host.\n\nA server can offer three kinds of thing. Tools are actions the model decides to call, such as search_docs. Resources are data the host can read, such as a file. Prompts are templates you choose to run. Servers talk to clients using a standard message format, over a local process connection (stdio) or over HTTP for remote servers.",
        bullets: ["Host contains the assistant", "One client per server", "Tools, resources and prompts", "stdio for local, HTTP for remote"],
        visual: {
          type: "sequence",
          title: "A tool call through MCP",
          actors: ["Assistant", "MCP client", "MCP server"],
          messages: [
            { from: 0, to: 1, label: "Wants to look up a doc" },
            { from: 1, to: 2, label: "Asks which tools exist" },
            { from: 2, to: 1, label: "Lists search_docs (read-only)" },
            { from: 1, to: 2, label: "Calls search_docs with a query" },
            { from: 2, to: 1, label: "Returns matching text" },
            { from: 1, to: 0, label: "Passes the text in as data" },
          ],
        },
      },
      {
        heading: "Adding a server in your editor",
        body: "Editors that support MCP, VS Code among them, let you add servers through a settings command or a configuration file. In VS Code a workspace file named .vscode/mcp.json holds a servers section. Each entry gives a name, how to start it and any settings. Check the current VS Code documentation for the exact format, because it changes between releases.\n\nWhen you add a server, the editor shows the tools it offers. Read that list. Many tools ask for your approval before first use. Prefer a server limited to one job, such as reading a docs folder. Never put real tokens in a file you commit; use the input or environment features your editor offers.",
        bullets: ["Workspace file or user settings", "Read the tool list before enabling", "Approve tools one at a time", "Keep tokens out of committed files"],
      },
      {
        heading: "Scope credentials and capabilities",
        body: "A server can only do what its credentials allow. If you give a database server an admin account, a mistake can drop tables. If you give it a user that can only run SELECT on a test database, the worst case is a wasted query.\n\nApply the same idea to capabilities. If a server offers both read and write tools, turn off the write tools. Limit its folder or repository scope. Use tokens that expire. The MCP security best practices guide warns about risks such as tokens passed to the wrong service and servers that run more than the user expects.",
        visual: {
          type: "compare",
          title: "Wide and narrow server setups",
          columns: [
            { title: "Too wide", points: ["Admin database account", "All tools enabled", "Long-lived token in the repo", "No log kept"] },
            { title: "Narrow", points: ["SELECT-only test user", "Only read tools enabled", "Short-lived token from the environment", "Tool calls logged"] },
          ],
        },
      },
      {
        heading: "Trust and audit",
        body: "Decide who you trust before you connect. Prefer servers from the maintainer of the product you are using or from your own team. Look at the source if it is open. Check how it is updated, because a local server that updates itself can change what it does without you noticing.\n\nKeep an audit trail: which tool was called, with what input, at what time and by which session. Your editor's output panel may show it, and your server can write its own log. When you review the log, look for calls you did not expect and for data going to places you did not choose.",
        bullets: ["Prefer known maintainers", "Read the source if you can", "Watch for silent updates", "Log tool, input, time and session"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What a small docs server might expose",
        root: "docs-reader server",
        children: [
          { label: "Tools", children: ["search_docs (read)", "get_page (read)"] },
          { label: "Resources", children: ["docs://index", "docs://changelog"] },
          { label: "Left off", children: ["write_page", "delete_page"] },
        ],
      },
    ],
    examples: [
      {
        title: "A read-only docs lab",
        explanation: "Prerequisite: an editor with MCP support and a folder of fake Markdown docs. Step 1: write or obtain a small server that exposes only search_docs and get_page for that folder. Step 2: add it to the workspace config. Step 3: ask the assistant a question that the docs answer. Evidence: the tool call appears in the log with your query. Rollback: remove the entry from the config and delete the server file. No paid service is needed.",
        code: { lang: "json", code: "{\n  \"servers\": {\n    \"docs-reader\": {\n      \"type\": \"stdio\",\n      \"command\": \"node\",\n      \"args\": [\"./tools/docs-reader.js\"],\n      \"env\": { \"DOCS_DIR\": \"./fake-docs\" }\n    }\n  }\n}" },
      },
      {
        title: "Giving a database server a read-only user",
        explanation: "You want an assistant to answer questions about a local test database. Step 1: create a Postgres role that can only SELECT. Step 2: point the server at that role, not at your admin login. Step 3: ask a read question and confirm it works. Step 4: ask it to delete a row and confirm the database refuses. Cleanup: drop the role and the test database afterwards.",
        code: { lang: "sql", code: "CREATE ROLE mcp_reader LOGIN PASSWORD '<password>';\nGRANT CONNECT ON DATABASE app_dev TO mcp_reader;\nGRANT USAGE ON SCHEMA public TO mcp_reader;\nGRANT SELECT ON ALL TABLES IN SCHEMA public TO mcp_reader;\n-- cleanup\nDROP OWNED BY mcp_reader;\nDROP ROLE mcp_reader;" },
      },
    ],
    cheatSheet: [
      "Host runs the assistant, a client connects to one server.",
      "Servers offer tools, resources and prompts.",
      "Local servers run code on your machine, so trust them first.",
      "Give servers read-only credentials and disable write tools.",
      "Keep tokens out of committed config files.",
      "Log every tool call: tool, input, time, session.",
    ],
    quiz: [
      {
        q: "Which part of MCP holds a connection to a single server?",
        options: ["The host", "The resource", "The client", "The prompt"],
        answer: 2,
        why: "The host creates one client per server, and each client keeps its own connection.",
      },
      {
        q: "Why use a SELECT-only database user for an MCP server?",
        options: ["Even if the assistant is fooled, it cannot change or delete data", "It makes queries faster", "It removes the need for a log", "It allows write tools"],
        answer: 0,
        why: "Limited credentials cap the damage a mistake or a hijacked step can do.",
      },
      {
        q: "What should you do before enabling a new server?",
        options: ["Give it your admin token", "Enable all tools to see what happens", "Delete the log first", "Read its tool list and turn off what you do not need"],
        answer: 3,
        why: "You decide which capabilities the assistant gets, so review them before use.",
      },
      {
        q: "What is an audit trail for tool calls used for?",
        options: ["Speeding up the server", "Showing what was called, with what input and when, so you can find surprises", "Encrypting tokens", "Choosing a model"],
        answer: 1,
        why: "A log lets you review and investigate what the assistant did through the server.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Draw the host, client and server for a setup with two servers. How many clients are there?",
        hint: "One client per server.",
        solution: "Host: your editor with the assistant.\nClient A connects to server A (docs).\nClient B connects to server B (database).\nThere are two clients.",
      },
      {
        level: "medium",
        task: "Write a trust checklist of five questions to answer before you add any MCP server.",
        hint: "Think source, code, credentials, tools, updates.",
        solution: "1. Who maintains it and can I check?\n2. Can I read the source?\n3. What credentials does it need, and can they be read-only?\n4. Which tools does it expose, and can I turn some off?\n5. How does it update, and will I notice changes?",
      },
      {
        level: "hard",
        task: "Run the read-only docs lab with a folder of fake docs. Capture the tool call log, then add a write tool, confirm you disabled it, and remove everything.",
        hint: "Use fake content only. Cleanup: remove the config entry and server file.",
        solution: "1. Create ./fake-docs with three Markdown files.\n2. Add the docs-reader entry to .vscode/mcp.json.\n3. Ask a question the docs answer and note the logged call.\n4. Check the tool list shows only read tools.\n5. Remove the entry and delete the server file and fake-docs.",
      },
    ],
    faq: [
      { q: "Is MCP only for one company's assistant?", a: "No. It is an open protocol, and several editors and assistants support it. Check your tool's documentation for the version and features it supports." },
      { q: "Do I need to pay for an MCP server?", a: "Not for a local lab. You can write a tiny server yourself or use a free local one. Some hosted services have their own pricing." },
      { q: "Is a read-only server completely safe?", a: "No. It can still return sensitive data or text that tries to steer the assistant. Limit what it can read and treat its output as untrusted." },
    ],
  },

  "agent-assisted-tooling/coding-agent-handoffs": {
    plain: [
      "Handing work to an agent is like giving a task to a new teammate. If you say 'make the app better', you will get surprises. If you say exactly what to change, what to leave alone and how you will check it, you will get something you can review.",
      "So write a short plan before you start. It has a goal, a list of files that are allowed to change, a list of things that are out of scope and the checks that must pass. This takes five minutes and saves hours of cleanup.",
      "Next, protect your own work. Create a new branch, or a separate worktree, which is a second folder tied to the same repository. The agent works there. Your main folder stays clean, and you can throw the whole thing away if it goes badly.",
      "Finally, set checkpoints. After each small step, read the diff and run the checks. If a check fails and you do not know why, stop. If you already merged the change, git revert makes a new commit that cancels it.",
    ],
    deepDive: [
      {
        heading: "What a good task plan contains",
        body: "A plan has five parts. The goal says what should be true when you are done. The scope lists the files or folders the agent may change. The out-of-scope list names what it must not touch, such as database migrations or CI config. The checks are the commands that prove success, for example npm test and npm run lint. The checkpoints say when you will review.\n\nWrite the goal as something you can test. 'Prices show two decimals' is testable. 'Make prices nicer' is not. If the agent is cloud based, such as GitHub's cloud agent, the same plan goes into the issue or task description.",
        bullets: ["Goal you can test", "Files in scope", "Out of scope list", "Check commands", "Review checkpoints"],
        visual: {
          type: "compare",
          title: "Vague and scoped task",
          columns: [
            { title: "Vague", points: ["Improve the shop code", "No file limits", "No checks named", "Review only at the end"] },
            { title: "Scoped", points: ["Format prices with two decimals", "Only src/format.ts and its test", "npm test and npm run lint must pass", "Review after each commit"] },
          ],
        },
      },
      {
        heading: "Isolate with a branch or worktree",
        body: "A branch keeps the agent's commits apart from main. A worktree goes one step further: git worktree add creates a second working folder with its own branch, so you can keep editing in your main folder while the agent works in the other. Both share one repository, so there is no second clone to keep in sync.\n\nWhen you are done, merge the branch or throw it away. Remove a finished worktree with git worktree remove. Nothing the agent did can leak into your main folder unless you merge it.",
        bullets: ["Branch: separate commits", "Worktree: separate folder too", "Discard by deleting the branch", "git worktree remove for cleanup"],
      },
      {
        heading: "Stop when validation fails",
        body: "Validation means tests, linting and type checks. If they fail, the first question is why. An agent that sees a failing test may change the test to make it pass, or add workarounds on top of a bad change. That hides the cause.\n\nA simple rule helps: one failure, one look. Read the failure yourself. If the cause is clear and small, let the agent fix it. If it is unclear, stop the run, keep the branch for evidence and decide whether to revise the plan or start again. Never merge on red.",
      },
      {
        heading: "Roll back with git revert",
        body: "If a bad change is only on your branch, you can delete the branch. If it was merged or pushed, use git revert. It creates a new commit that does the opposite of an earlier one, so history stays honest and other people's copies stay valid. git reset would rewrite history, which causes trouble on shared branches.\n\nFor a merge commit you must tell git which side to keep with the -m option, usually git revert -m 1 the merge SHA. After a revert, run the checks again to confirm you are back to a good state.",
        bullets: ["Unmerged: delete the branch", "Merged: git revert SHA", "Merge commit: git revert -m 1 SHA", "Run checks after the revert"],
        visual: {
          type: "sequence",
          title: "Revert after a failed release",
          actors: ["You", "Git", "Checks"],
          messages: [
            { from: 0, to: 1, label: "git revert SHA" },
            { from: 1, to: 0, label: "New commit that cancels the change" },
            { from: 0, to: 2, label: "Run npm test and npm run lint" },
            { from: 2, to: 0, label: "All green again" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The review checkpoint loop",
        steps: [
          { label: "Small step", detail: "Agent makes one change" },
          { label: "Diff", detail: "You read exactly what changed" },
          { label: "Checks", detail: "Tests, lint and types run" },
          { label: "Decide", detail: "Continue, adjust the plan or stop" },
        ],
      },
    ],
    examples: [
      {
        title: "A scoped plan and a worktree",
        explanation: "Task: format prices in a demo shop. Step 1: write the plan with scope src/format.ts and src/format.test.ts only. Step 2: create a worktree on a new branch. Step 3: hand the plan to the agent. Step 4: after each commit, read the diff and run the checks. Evidence: only the two files changed, the tests pass. Cleanup: merge or remove the worktree and delete the branch.",
        code: { lang: "bash", code: "git worktree add ../shop-agent -b agent/format-price\ncd ../shop-agent\n# agent works here; review each commit\ngit diff --stat main...HEAD\nnpm test && npm run lint\n# cleanup when done\ncd ../shop && git worktree remove ../shop-agent\ngit branch -D agent/format-price" },
      },
      {
        title: "Stopping on a failure and reverting",
        explanation: "The agent's change passes locally but a later check fails, and you already merged it to a practice branch. Step 1: stop the agent and read the failing output. Step 2: find the commit that caused it with git log. Step 3: revert it. Step 4: rerun the checks. Step 5: write a note in the plan about why it failed before you try again.",
        code: { lang: "bash", code: "git log --oneline -5\ngit revert <commit-sha>\nnpm test\ngit log --oneline -3   # the revert is a new commit" },
      },
    ],
    cheatSheet: [
      "A task plan: goal, files in scope, out of scope, checks, checkpoints.",
      "Write goals you can test, not goals like 'make it nicer'.",
      "git worktree add ../dir -b branch gives the agent its own folder.",
      "Review the diff after every small step.",
      "Never merge on red; stop when a failure cause is unclear.",
      "Shared history: git revert SHA. Merge commit: git revert -m 1 SHA.",
      "Clean up with git worktree remove and git branch -D.",
    ],
    quiz: [
      {
        q: "Which is the best goal for an agent task?",
        options: ["Improve the code", "Format prices with two decimals and keep all tests passing", "Clean up everything", "Make it faster somehow"],
        answer: 1,
        why: "A testable goal tells you and the agent when the task is done.",
      },
      {
        q: "What does git worktree add give you beyond a branch?",
        options: ["A faster computer", "Automatic merges", "A second remote", "A separate working folder sharing the same repository"],
        answer: 3,
        why: "You can work in two folders at once without cloning again.",
      },
      {
        q: "Tests fail and the cause is unclear. What should you do?",
        options: ["Stop, read the failure and decide before continuing", "Ask the agent to delete the failing test", "Merge and fix later", "Rerun until it passes"],
        answer: 0,
        why: "Piling changes on a failure hides the cause. Stop and understand it first.",
      },
      {
        q: "Why prefer git revert over git reset on a shared branch?",
        options: ["It deletes the commit completely", "It is faster", "It adds a new commit and does not rewrite shared history", "It needs no checks afterwards"],
        answer: 2,
        why: "Revert keeps history intact, so other people's copies stay valid.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Rewrite 'tidy the app' as a scoped task with a goal, one file in scope and one check.",
        hint: "Pick something you can test.",
        solution: "Goal: the Header component shows the user name in bold.\nIn scope: src/Header.tsx and src/Header.test.tsx.\nCheck: npm test passes.",
      },
      {
        level: "medium",
        task: "Create a worktree on a new branch, make a one-line change, then remove the worktree and branch cleanly.",
        hint: "Use git worktree remove and git branch -D.",
        solution: "git worktree add ../practice -b practice/try\ncd ../practice\necho '// note' >> README.md\ngit commit -am 'Try a change'\ncd -\ngit worktree remove ../practice\ngit branch -D practice/try",
      },
      {
        level: "hard",
        task: "In a throwaway repo, let an agent make a change with a deliberate failing check. Stop, record the failure, revert the commit and show the checks pass again.",
        hint: "Use a demo repo with a one-line test. Cleanup: delete the repo.",
        solution: "1. Make a demo repo with one passing test.\n2. Plan: change the output format, check = npm test.\n3. Agent commits a change that breaks the test.\n4. Stop. Save the failing output.\n5. git revert <sha>, run npm test: green.\n6. Note what to change in the plan. Delete the repo.",
      },
    ],
    faq: [
      { q: "Do I need a worktree, or is a branch enough?", a: "A branch is enough for most tasks. A worktree helps when you want to keep working in your main folder while the agent runs." },
      { q: "What if the agent changes files outside my scope?", a: "Review the diff, discard those changes and tighten the plan. Out-of-scope edits are a sign the plan was too loose." },
      { q: "Is git revert the same as git reset?", a: "No. Revert adds a new commit that undoes an old one. Reset moves the branch pointer and can rewrite history, which is risky on shared branches." },
    ],
  },

  "agent-assisted-tooling/prompt-pack-for-teams": {
    plain: [
      "If every person on a team writes their own prompts, results differ and good ideas stay hidden. A prompt pack fixes that. It is a small set of prompt files that the whole team keeps together in the repository and uses for the jobs they do most.",
      "Start with six jobs: plan a change, implement it, debug a problem, review a diff, design tests and update docs. Each job gets one file. Keep each file short and written in plain words.",
      "Every file should say what a good answer looks like. For example, 'a numbered plan with five steps or fewer', or 'a table with file, line, risk and fix'. Without that, nobody can tell if the prompt worked.",
      "Prompts change, so add a version note with a date and a reason. Review changes in a pull request like code. Every few months, remove prompts that nobody uses. A small pack people trust beats a big pile they ignore.",
    ],
    deepDive: [
      {
        heading: "Choose the core templates",
        body: "Do not write twenty prompts on day one. Look at the work the team repeats every week and start there. Six templates cover most of it. Plan turns a request into steps. Implement makes one scoped change. Debug finds a cause from evidence such as an error and a log. Review checks a diff for risks. Tests designs cases and edge cases. Docs updates readmes and comments.\n\nEach template should do one job. If a prompt tries to plan, code and review at once, split it. Small prompts are easier to test and to improve.",
        bullets: ["Plan", "Implement", "Debug", "Review", "Tests and docs"],
      },
      {
        heading: "Store prompts as files",
        body: "Prompt files in the repository get all the benefits of code: history, review, owners and branches. VS Code supports reusable prompt files with the extension .prompt.md, commonly kept in .github/prompts, which you can run from chat. Check the current VS Code docs for exact locations and front matter fields.\n\nName files after the job, such as review-diff.prompt.md. Put a short description at the top. Keep any project rules the assistant should always follow in your tool's instructions file, and keep task templates in prompt files, so the two do not mix.",
        visual: {
          type: "layers",
          title: "Where each kind of text lives",
          layers: [
            { label: "Instructions file", detail: "Always-on rules for the whole repo" },
            { label: "Prompt files", detail: "Reusable task templates run on demand" },
            { label: "Task input", detail: "The specific ticket, diff or error" },
            { label: "Expected output", detail: "What a good answer looks like" },
          ],
        },
      },
      {
        heading: "Expected output and version notes",
        body: "Expected output is the test for a prompt. Write it in the file in one or two lines: the format, the length and what to say when there is nothing to report. Then you can run the prompt on a sample task and compare the answer to the description.\n\nVersion notes record change. A line such as 'v1.2, 2026-12-02: added a line column to the findings table' is enough. When a result changes after an edit, you can see why. Put the note in the file, and describe larger changes in the pull request.",
        bullets: ["State format and length", "Say what to do when nothing is found", "Version and date in the file", "Explain big changes in the pull request"],
      },
      {
        heading: "Review and retire",
        body: "A prompt pack decays if nobody tends it. Treat changes like code: open a pull request, ask a teammate to run the prompt on a sample, and merge when the result matches the expected output. Name an owner for each file.\n\nOnce a quarter, check which prompts people actually use. Merge duplicates, update ones that no longer match your stack and delete the rest. Deleting is healthy. Git keeps the history if you ever need it back.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Changing a shared prompt",
        actors: ["Author", "Repository", "Reviewer"],
        messages: [
          { from: 0, to: 1, label: "Pull request: update review prompt" },
          { from: 1, to: 2, label: "Requests a review" },
          { from: 2, to: 1, label: "Runs it on a sample diff" },
          { from: 2, to: 0, label: "Comments: output matches the spec" },
          { from: 0, to: 1, label: "Adds a version note and merges" },
        ],
      },
    ],
    examples: [
      {
        title: "A review prompt with expected output",
        explanation: "You want every reviewer to use the same checklist. Step 1: create review-diff.prompt.md. Step 2: list what to check. Step 3: say exactly how to report. Step 4: add the version line. Step 5: test it on a small sample diff and confirm the format. Evidence: the answer is a table or the words 'no findings'. Rollback: revert the file in git.",
        code: { lang: "markdown", code: "---\ndescription: Review a diff for risks\n---\nReview the diff in this branch.\nCheck: missing tests, error handling, unsafe input,\nand changes outside the task scope.\n\nExpected output: a table with file, line, risk, fix.\nWrite 'no findings' if the table would be empty.\nVersion: 1.0 (2026-12-02) first release." },
      },
      {
        title: "Retiring a stale prompt",
        explanation: "Your team has two debug prompts that overlap. Step 1: ask who uses each. Step 2: pick the better one and merge useful lines from the other. Step 3: update the version note on the keeper. Step 4: delete the duplicate in a pull request that says why. Step 5: tell the team. Git history keeps the old file if someone needs it.",
        code: { lang: "bash", code: "git rm .github/prompts/debug-old.prompt.md\ngit commit -m \"Remove duplicate debug prompt\"\n# recover later if needed\ngit log --diff-filter=D -- .github/prompts/debug-old.prompt.md" },
      },
    ],
    cheatSheet: [
      "Start with six prompts: plan, implement, debug, review, tests, docs.",
      "One job per prompt file.",
      "Keep prompts in the repo, for example .github/prompts/*.prompt.md.",
      "Every prompt states its expected output.",
      "Add a version line with date and reason.",
      "Review prompt changes in a pull request; retire unused ones.",
    ],
    quiz: [
      {
        q: "Why store prompts in the repository?",
        options: ["They get history, review and shared ownership", "It makes the model smarter", "It hides them from the team", "It is required by git"],
        answer: 0,
        why: "Files in the repo can be versioned, reviewed and improved by the team like code.",
      },
      {
        q: "What does the expected output section do?",
        options: ["Speeds up the model", "Replaces the version note", "Tells you what a good answer looks like so you can judge a result", "Hides errors"],
        answer: 2,
        why: "It is the pass or fail test for a prompt.",
      },
      {
        q: "How many jobs should one prompt file do?",
        options: ["As many as possible", "One", "All six core jobs", "It does not matter"],
        answer: 1,
        why: "Small single-purpose prompts are easier to test and improve.",
      },
      {
        q: "What should you do with prompts nobody uses?",
        options: ["Keep them forever", "Rename them", "Copy them to private notes", "Retire them; git keeps the history"],
        answer: 3,
        why: "A small trusted pack is better than a big pile no one reads.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List six prompt files for a team and write one line for what each does.",
        hint: "Plan, implement, debug, review, tests, docs.",
        solution: "plan.prompt.md: turns a request into steps.\nimplement.prompt.md: makes one scoped change.\ndebug.prompt.md: finds a cause from evidence.\nreview-diff.prompt.md: checks a diff for risks.\ntests.prompt.md: designs test cases.\ndocs.prompt.md: updates documentation.",
      },
      {
        level: "medium",
        task: "Write a test-design prompt with a task, input, expected output and version note.",
        hint: "Say what format the cases should be in.",
        solution: "Design tests for the function pasted below.\nList normal, edge and error cases.\nExpected output: a table with case name, input and expected result.\nWrite 'no gaps found' if existing tests cover everything.\nVersion: 1.0 (2026-12-02) first release.",
      },
      {
        level: "hard",
        task: "Create a small prompt pack of three prompts in a throwaway repo. Run each on a sample, compare to the expected output, then update one prompt, bump its version and retire another.",
        hint: "Use fake code. Cleanup: delete the repo.",
        solution: "1. Make a repo with .github/prompts/.\n2. Add plan, review-diff and docs prompts.\n3. Run each on a sample; note any mismatch with the expected output.\n4. Edit review-diff, bump the version line.\n5. git rm the prompt nobody needs.\n6. Commit with a message that says why.\n7. Delete the repo.",
      },
    ],
    faq: [
      { q: "Is a prompt file the same as an instructions file?", a: "No. An instructions file holds rules that always apply. A prompt file is a template you run for one task." },
      { q: "Will the same prompt give the same answer every time?", a: "Not exactly, because models vary. Expected output helps you judge whether an answer is good enough, even when the words differ." },
      { q: "How big should a prompt pack be?", a: "Small. Six to ten well-kept prompts beat dozens that nobody trusts." },
    ],
  },
};

export default extra;
