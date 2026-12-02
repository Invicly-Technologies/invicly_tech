import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "agent-assisted-tooling/assistant-mcp-context": {
    summary:
      "The Model Context Protocol (MCP) is an open standard that lets an assistant talk to outside tools and data through small programs called servers. A server can expose tools, resources and prompts. Connect only servers you trust, give them read-only credentials, and keep a record of what they were asked to do.",
    analogy: "An MCP server is like a library desk: you may ask for one book at a time, and the desk keeps a log, but you would not hand it the keys to the whole building.",
    visuals: [
      {
        type: "layers",
        title: "The MCP pieces",
        layers: [
          { label: "Host", detail: "The app you use, such as your editor with its assistant" },
          { label: "Client", detail: "Part of the host that keeps one connection to one server" },
          { label: "Server", detail: "A program that exposes tools, resources and prompts" },
          { label: "Data or service", detail: "A database, docs folder or API behind the server" },
        ],
      },
      {
        type: "flow",
        title: "Safe connection checklist",
        steps: [
          { label: "Pick", detail: "Choose a server from a source you trust" },
          { label: "Read", detail: "List its tools and what each one can do" },
          { label: "Scope", detail: "Give it a read-only credential" },
          { label: "Test", detail: "Try one harmless read on fake data" },
          { label: "Audit", detail: "Review the tool call log" },
        ],
      },
    ],
    keyPoints: [
      "A host runs one client per server. The server offers tools the model can call, resources it can read and prompts you can pick.",
      "A server may run locally, started by your editor, or remotely over HTTP. A local server runs code on your machine, so trust matters.",
      "Give the server the smallest credential: a read-only database user, a token limited to one repository.",
      "Read the tool list before you enable a server. Disable any tool that writes, deletes or sends.",
      "Tool calls should be visible. Keep the log so you can say who asked what, and when.",
    ],
    terms: [
      { term: "MCP", meaning: "Model Context Protocol, an open standard for connecting assistants to tools and data." },
      { term: "Host", meaning: "The application, such as an editor, that runs the assistant and the clients." },
      { term: "MCP server", meaning: "A program that exposes tools, resources or prompts over MCP." },
      { term: "Tool", meaning: "An action the model can ask the server to run." },
      { term: "Read-only", meaning: "Access that can look at data but cannot change it." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"servers\": {\n    \"docs-reader\": {\n      \"type\": \"stdio\",\n      \"command\": \"node\",\n      \"args\": [\"./tools/docs-reader.js\"],\n      \"env\": { \"DOCS_DIR\": \"./docs\" }\n    }\n  }\n}",
      caption: "A VS Code style .vscode/mcp.json for a local server you wrote or reviewed. The names are placeholders.",
    },
    pitfalls: [
      "Installing a server from a random post and running it with your own full-access credentials.",
      "Enabling every tool a server offers when you only need one read tool.",
      "Pasting a real token into the config file and committing it.",
    ],
    check: [
      { q: "Name the three MCP roles.", a: "Host, client and server." },
      { q: "Why does a local MCP server need trust?", a: "It runs code on your machine and can use whatever access you give it." },
      { q: "How do you limit what a server can do?", a: "Use a read-only credential, enable only the tools you need, and review the call log." },
    ],
  },

  "agent-assisted-tooling/coding-agent-handoffs": {
    summary:
      "Handing a task to a coding agent works best when you write a small, clear plan first. Say what to change, what not to touch and how you will check it. Keep the work on its own branch or worktree, review at set points, and stop and roll back if validation fails.",
    analogy: "It is like asking a colleague to paint one room: you name the room, the colour and the checkpoint, and you can easily paint over it if it looks wrong.",
    visuals: [
      {
        type: "flow",
        title: "A safe handoff",
        steps: [
          { label: "Plan", detail: "Goal, files in scope, out of scope, checks" },
          { label: "Isolate", detail: "Create a branch or worktree" },
          { label: "Run", detail: "Agent works in small steps" },
          { label: "Review", detail: "You read the diff at each checkpoint" },
          { label: "Merge or revert", detail: "Pass the checks or undo the change" },
        ],
      },
    ],
    keyPoints: [
      "A task plan names the goal, the files in scope, what is out of scope and the checks that prove it works.",
      "Break big tasks into small steps with a review checkpoint after each one.",
      "Work on a branch, or in a separate worktree, so your main work stays untouched.",
      "If tests, linting or a type check fail and the cause is unclear, stop. Do not let the agent pile more changes on a broken base.",
      "Use git revert to undo a commit that is already shared. It adds a new commit and keeps history intact.",
    ],
    terms: [
      { term: "Scope", meaning: "What the task may change and what it must leave alone." },
      { term: "Checkpoint", meaning: "A planned point where you review before the work continues." },
      { term: "Worktree", meaning: "A second working folder linked to the same repository on its own branch." },
      { term: "Validation", meaning: "Tests, lint and type checks that show the change works." },
      { term: "git revert", meaning: "A command that makes a new commit undoing an earlier one." },
    ],
    example: {
      lang: "bash",
      code: "git worktree add ../shop-agent -b agent/format-price\n# agent works in ../shop-agent; you review the diff\ngit -C ../shop-agent diff --stat\n# if validation fails and you merged it:\ngit revert <commit-sha>\n# cleanup\ngit worktree remove ../shop-agent",
      caption: "Isolate the work, review, then undo or clean up.",
    },
    pitfalls: [
      "A vague task such as 'improve the app' with no scope and no check.",
      "Letting an agent keep going after a failed test, which hides the original cause.",
      "Using git reset on shared history instead of git revert.",
    ],
    check: [
      { q: "What belongs in a task plan?", a: "Goal, files in scope, out of scope and the checks that prove success." },
      { q: "Why use a branch or worktree?", a: "It isolates the agent's changes so you can review or discard them without touching your main work." },
      { q: "How do you undo a commit that others may have pulled?", a: "Use git revert, which adds a new commit that cancels the old one." },
    ],
  },

  "agent-assisted-tooling/prompt-pack-for-teams": {
    summary:
      "A prompt pack is a small set of reusable prompt files kept in the repository, such as plan, implement, debug, review, test and document. Each file says what it expects as output and carries a version note. The team reviews changes to prompts like code and retires the ones nobody uses.",
    analogy: "It works like a shared recipe box: each card has the steps, the finished dish described, and a date for the last change.",
    visuals: [
      {
        type: "tree",
        title: "A starter prompt pack",
        root: "prompts/",
        children: [
          { label: "plan.prompt.md", children: ["Turns a request into steps"] },
          { label: "implement.prompt.md", children: ["Makes one scoped change"] },
          { label: "debug.prompt.md", children: ["Finds a cause from evidence"] },
          { label: "review.prompt.md", children: ["Checks a diff for risks"] },
          { label: "tests.prompt.md", children: ["Designs test cases"] },
          { label: "docs.prompt.md", children: ["Updates documentation"] },
        ],
      },
      {
        type: "cycle",
        title: "Prompt lifecycle",
        steps: [
          { label: "Draft", detail: "Write the template and expected output" },
          { label: "Review", detail: "A teammate checks it in a pull request" },
          { label: "Use", detail: "The team runs it on real tasks" },
          { label: "Improve", detail: "Update and add a version note" },
          { label: "Retire", detail: "Remove prompts nobody uses" },
        ],
      },
    ],
    keyPoints: [
      "Start with the tasks the team repeats most: plan, implement, debug, review, test and document.",
      "Store prompts as files in the repository so they have history, review and owners. In VS Code these are prompt files, for example .github/prompts/name.prompt.md.",
      "Every prompt states its expected output, such as 'a numbered plan of five steps or fewer'.",
      "Add a version note and date so people know what changed and why.",
      "Review the pack on a schedule and delete prompts that are stale or duplicate.",
    ],
    terms: [
      { term: "Prompt file", meaning: "A file in the repo holding a reusable prompt that the assistant can run." },
      { term: "Template", meaning: "A prompt with blanks to fill in for each task." },
      { term: "Expected output", meaning: "A description of what a good answer looks like." },
      { term: "Version note", meaning: "A short line saying what changed and when." },
      { term: "Retire", meaning: "Remove a prompt that is no longer useful." },
    ],
    example: {
      lang: "markdown",
      code: "---\ndescription: Review a diff for risks\n---\nReview the changes in this branch.\nList problems as: file, line, risk, suggested fix.\nSay 'no findings' if there are none.\n\nExpected output: a table of findings, or 'no findings'.\nVersion: 1.2 (2026-12-02) added the line column.",
      caption: "A short review prompt with expected output and a version note.",
    },
    pitfalls: [
      "Copying prompts into private notes so every person has a different version.",
      "Prompts with no expected output, so nobody can tell if a result is good.",
      "Never deleting old prompts, which leaves a pile no one trusts.",
    ],
    check: [
      { q: "Why keep prompts in the repository?", a: "They get history, review and shared ownership, like code." },
      { q: "What should every template state?", a: "The task, the input it needs and the expected output." },
      { q: "When should you retire a prompt?", a: "When it is unused, duplicated or no longer matches how the team works." },
    ],
  },
};

export default explainers;
