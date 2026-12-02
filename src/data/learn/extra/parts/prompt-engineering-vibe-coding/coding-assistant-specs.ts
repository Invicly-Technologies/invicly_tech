import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "coding-assistant-specs/prompt-implementation-from-spec": {
    plain: [
      "When you ask a coding assistant for a feature in one loose sentence, it fills the gaps with guesses. It may edit five files, add a package and rename things you liked. The fix is a brief: a short, fixed template you fill in before every task.",
      "A good brief has five parts. The goal says what should be true at the end. The scope lists the files the assistant may edit. The conventions remind it how your project is written. The acceptance tests say how you will check the result. The output rules ask for a small change and a list of assumptions.",
      "Acceptance tests must be things you can observe. \"Typing 10 characters shows 10 / 200\" works. \"The counter feels nice\" does not. You should be able to check each one without reading the code.",
      "When the answer comes back, compare it with the brief. Any file outside the scope, any new dependency, any change you did not ask for is a reason to reject the work and ask again with the scope restated.",
    ],
    deepDive: [
      {
        heading: "Why a template beats a clever prompt",
        body: "A template makes every task look the same. You stop forgetting the scope or the tests, and you can compare results between tasks and between assistants. It also lowers the effort of writing a brief, because most lines are reused.\n\nKeep the template in a file in your repository or in your notes. Fill in only what changes. If the assistant supports repository instruction files, put the stable parts, such as conventions, there and keep the per-task parts in the brief.",
        bullets: ["Same headings every time", "Stable parts live in the repository", "Per-task parts: goal, scope, acceptance", "Short enough to write in two minutes"],
      },
      {
        heading: "Scope is your review budget",
        body: "Every extra file in a diff costs review time and adds risk. Naming the files in scope keeps the diff small enough to read fully. It also gives you a simple rule: if a file is not on the list, the change is rejected.\n\nIf the task really needs another file, the assistant should say so and ask. You then decide and add the file to the scope. That keeps you in control of how far a change spreads.",
        visual: {
          type: "compare",
          title: "Open request versus scoped request",
          columns: [
            { title: "Open request", points: ["\"Add a counter to the form\"", "Assistant picks files", "Diff touches 6 files", "Review is slow and risky"] },
            { title: "Scoped request", points: ["Files named in the brief", "Out-of-scope edits refused", "Diff touches 2 files", "Review fits in minutes"] },
          ],
        },
      },
      {
        heading: "Restating conventions",
        body: "The assistant may have seen only part of your repository. Restate the rules that matter for this task in one or two lines: language settings, naming, styling approach, how errors are shown, and how tests are written.\n\nThis is also where you say what to avoid, such as new dependencies, default exports or inline styles. A convention you state once in the brief is cheaper than a style fix after the diff arrives.",
        bullets: ["Language and strictness", "Naming and file layout", "Styling approach", "Error handling pattern", "Test style"],
      },
      {
        heading: "Acceptance tests you can observe",
        body: "Write two to four checks. Each one should name an action and a visible or measurable result. Include at least one failure case, such as an empty field or a bad value, since assistants often cover only the happy path.\n\nIf you can turn a check into an automated test, ask for it in the brief. Otherwise you will run it by hand, and the brief tells you exactly what to try. Either way, the check is written before the code exists.",
        visual: {
          type: "flow",
          title: "From brief to accepted change",
          steps: [
            { label: "Write brief", detail: "Goal, scope, conventions, acceptance" },
            { label: "Assistant proposes", detail: "Plan and assumptions first" },
            { label: "Apply change", detail: "Small diff in named files" },
            { label: "Run checks", detail: "Each acceptance item, one by one" },
            { label: "Accept or reject", detail: "Reject anything out of scope" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Where each part of the brief comes from",
        root: "Implementation brief",
        children: [
          { label: "Per task", children: ["Goal", "Files in scope", "Acceptance tests"] },
          { label: "Per project", children: ["Conventions", "Do-not-touch list"] },
          { label: "Per assistant", children: ["Output rules", "Ask for assumptions first"] },
        ],
      },
    ],
    examples: [
      {
        title: "A brief for a small form feature",
        explanation: "You want a character counter on a notes field in a Next.js practice repository. Step 1: state the goal in one sentence. Step 2: list the component and its test file as the only files in scope. Step 3: restate that the project uses strict TypeScript and Tailwind. Step 4: write three checks you can see. Step 5: ask for a minimal diff with no new packages. The brief takes two minutes and prevents most surprises.",
        code: {
          lang: "text",
          code:
            "Goal: show a character counter under the notes field.\n" +
            "In scope: src/components/NoteForm.tsx, src/components/NoteForm.test.tsx\n" +
            "Out of scope: everything else, package.json, lockfiles\n" +
            "Conventions: strict TypeScript, named exports, Tailwind only\n" +
            "Acceptance:\n" +
            "1. 10 typed characters show \"10 / 200\"\n" +
            "2. At 200 characters the counter uses the error style\n" +
            "3. Pasting 300 characters keeps only 200\n" +
            "Output: minimal diff, no new dependencies, list assumptions first",
        },
      },
      {
        title: "Rejecting an out-of-scope change",
        explanation: "The assistant returns a counter, but it also renames a shared Button component and adds a package for string utilities. Step 1: run git diff --stat and see five files, not two. Step 2: reply that the scope was two files and no new packages. Step 3: ask it to redo the change inside the scope. Step 4: check the diff again before running the acceptance items. Rejecting early is cheaper than untangling a mixed change later.",
        code: {
          lang: "bash",
          code:
            "git diff --stat\n" +
            "git checkout -- src/components/Button.tsx package.json package-lock.json\n" +
            "git diff --stat",
        },
      },
    ],
    cheatSheet: [
      "Brief parts: goal, scope, conventions, acceptance tests, output rules.",
      "Name the files the assistant may edit. Anything else gets rejected.",
      "Write acceptance checks you can observe without reading code.",
      "Include one failure case in the acceptance list.",
      "Ask for a minimal diff and no new dependencies unless you approve.",
      "Ask for assumptions to be listed before code is written.",
      "Run git diff --stat first to see whether the scope was respected.",
    ],
    quiz: [
      {
        q: "Which acceptance test is best?",
        options: ["The form should feel responsive", "Typing 10 characters shows \"10 / 200\" under the field", "The code should be clean", "The assistant says it is done"],
        answer: 1,
        why: "It names an action and a visible result that you can check without reading code.",
      },
      {
        q: "The diff touches a file that was not in scope. What should you do?",
        options: ["Merge it and fix later", "Ask the assistant to explain it and keep it", "Delete the whole branch", "Reject that change and ask again with the scope restated"],
        answer: 3,
        why: "Out-of-scope edits add review cost and risk, so they are rejected rather than negotiated afterwards.",
      },
      {
        q: "Why restate conventions even when the repository has them?",
        options: ["The assistant may not have read them for this task", "Conventions change every hour", "It makes the prompt longer on purpose", "Assistants cannot follow conventions"],
        answer: 0,
        why: "A stated rule is cheaper than a style fix after the diff arrives.",
      },
      {
        q: "What belongs in the per-project part rather than the per-task part of a brief?",
        options: ["The goal", "The acceptance tests", "Naming and error handling conventions", "The files in scope"],
        answer: 2,
        why: "Conventions stay the same across tasks, so they can live in the repository or template.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a brief with all five parts for adding a \"Clear\" button to a search box.",
        hint: "Pick two files for scope and two checks you can see in the browser.",
        solution:
          "Goal: add a Clear button that empties the search box.\n" +
          "In scope: src/components/SearchBox.tsx, SearchBox.test.tsx\n" +
          "Conventions: strict TypeScript, Tailwind, named exports\n" +
          "Acceptance: 1. Clear empties the field. 2. Focus returns to the field.\n" +
          "Output: minimal diff, no new packages, assumptions first",
      },
      {
        level: "medium",
        task: "An assistant returned a diff touching 4 files. Your scope listed 1. Describe the review steps and your reply.",
        hint: "Use git diff --stat, decide what to revert, and restate scope.",
        solution:
          "1. Run git diff --stat and list files outside scope.\n" +
          "2. Revert them: git checkout -- <file>.\n" +
          "3. Reply: \"Scope is src/components/SearchBox.tsx only. Redo inside it.\"\n" +
          "4. Ask whether any other file is truly needed and why.\n" +
          "5. Rerun the acceptance checks on the new diff.",
      },
      {
        level: "hard",
        task: "Turn a reusable brief into a template file with placeholders, plus a short checklist for judging the returned diff.",
        hint: "Mark per-task fields with angle brackets and add a scope check, a dependency check and an acceptance check.",
        solution:
          "Template:\n" +
          "Goal: <one sentence>\n" +
          "In scope: <files>\n" +
          "Out of scope: everything else, package.json, lockfiles\n" +
          "Conventions: <rules>\n" +
          "Acceptance: <2-4 observable checks, one failure case>\n" +
          "Output: minimal diff, assumptions first\n" +
          "Judge: files match scope; no new packages; every check run and recorded.",
      },
    ],
    faq: [
      { q: "Is a long brief better than a short one?", a: "No. Use as many lines as the five parts need, usually under fifteen. Clear and short is better than long." },
      { q: "Do I need a brief for tiny changes?", a: "For a one-line fix you can be brief, but still name the file and the check. The habit matters more than the length." },
      { q: "What if the assistant ignores the scope?", a: "Revert the extra changes and restate the scope. If it keeps happening, shrink the task or switch to a mode that asks before editing files." },
    ],
  },
  "coding-assistant-specs/prompt-debug-with-evidence": {
    plain: [
      "A bug report to an assistant should look like a bug report to a colleague. Say what you did, what you saw and what you expected. If the assistant has to guess, it will guess, and a confident wrong guess can send you down a long detour.",
      "Start with reproduction steps: a numbered list that makes the bug appear every time. Add the exact error text and the few log lines around it. Remove secrets and personal data first. Then write one sentence for expected behaviour and one for actual behaviour.",
      "Next, ask for ranked hypotheses, not a fix. Each hypothesis should come with a way to test it. That turns debugging into a short experiment instead of a pile of changes.",
      "Pick the top hypothesis and add the smallest diagnostic that can prove or disprove it, such as one log line. Once you know the cause, apply the smallest fix and rerun your original steps. Add a test so the bug cannot quietly return.",
    ],
    deepDive: [
      {
        heading: "Reproduction first",
        body: "A fix you cannot check is only a hope. Reproduction steps give you a repeatable check before and after the change. Write them as numbered actions with the data you used, the environment, and the exact result.\n\nIf the bug is intermittent, say how often it happens and what you varied. If you cannot reproduce it, say so, and ask the assistant to help design logging that will catch it next time instead of guessing at a fix.",
        bullets: ["Numbered steps with sample data", "Environment: OS, Node version, browser", "Result you saw, word for word", "Frequency if it is intermittent"],
      },
      {
        heading: "What evidence to share and what to hide",
        body: "Share the full error message, the stack trace and the code near the failing line. Share the version of the framework and the command that triggered the failure. A short log excerpt helps more than a whole file.\n\nStrip anything private before you paste: access tokens, cookies, passwords, personal data and internal host names. Replace them with placeholders such as TOKEN_HERE or user@example.com. The assistant does not need real values to reason about the shape of the problem.",
        visual: {
          type: "compare",
          title: "Weak report versus strong report",
          columns: [
            { title: "Weak", points: ["\"The page is broken\"", "No error text", "No steps", "Assistant must guess"] },
            { title: "Strong", points: ["Numbered steps", "Exact error and log lines", "Expected versus actual", "Secrets replaced by placeholders"] },
          ],
        },
      },
      {
        heading: "Ranked hypotheses",
        body: "Ask: \"List the three most likely causes, most likely first. For each, say what evidence would confirm it and what the cheapest test is.\" The ranking exposes the assistant's reasoning, and you can disagree with it using facts you know.\n\nTreat the list as a plan for experiments. Test in order of likelihood and cost. If the first test clears the top suspect, you have learned something even before you change code.",
        visual: {
          type: "sequence",
          title: "A hypothesis round trip",
          actors: ["You", "Assistant", "App"],
          messages: [
            { from: 0, to: 1, label: "Steps, error, expected versus actual" },
            { from: 1, to: 0, label: "Three ranked causes with tests" },
            { from: 0, to: 2, label: "Add one log line for cause 1" },
            { from: 2, to: 0, label: "Log shows the value is undefined" },
            { from: 0, to: 1, label: "Share the log, ask for the smallest fix" },
          ],
        },
      },
      {
        heading: "Smallest diagnostic, then verify",
        body: "A diagnostic is a tiny probe: one log line, one assertion or one failing test. It should separate two causes, not rewrite the code. Remove it after you have your answer, or keep it as a test.\n\nAfter the fix, rerun the exact reproduction steps. Then add a regression test. For bugs that appeared between two known commits, git bisect can find the culprit by binary search. You mark a good and a bad commit and Git walks you to the first bad one.",
        bullets: ["One probe per question", "Remove or convert it to a test", "Rerun the original steps", "Use git bisect for regressions across commits"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The debugging loop",
        steps: [
          { label: "Observe", detail: "Reproduce and capture the evidence" },
          { label: "Hypothesise", detail: "Ranked causes with tests" },
          { label: "Probe", detail: "One diagnostic" },
          { label: "Conclude", detail: "Keep or drop the hypothesis" },
        ],
      },
    ],
    examples: [
      {
        title: "A report that finds a null price",
        explanation: "A cart page in the practice repo crashes with a TypeError. Step 1: write the steps (open /cart, add item 7, click Checkout). Step 2: paste the error and the three log lines around it. Step 3: ask for ranked hypotheses. The top one says the price is undefined for items with no discount. Step 4: add one log line printing the item. Step 5: the log confirms it, so you fix the default and add a test.",
        code: {
          lang: "text",
          code:
            "Steps: 1. Open /cart  2. Add item 7  3. Click Checkout\n" +
            "Expected: total shows 12.50\n" +
            "Actual: page crashes\n" +
            "Error: TypeError: Cannot read properties of undefined (reading 'toFixed')\n" +
            "  at formatPrice (src/lib/price.ts:8:20)\n" +
            "Env: Node 22, Next.js 15, Chrome\n" +
            "Ask: give 3 ranked causes, each with the cheapest test. Do not edit code yet.",
        },
      },
      {
        title: "Finding a regression with git bisect",
        explanation: "The cart worked last week and fails now, with many commits between. Step 1: start bisect. Step 2: mark the current commit bad and last week's commit good. Step 3: Git checks out a middle commit; you run the reproduction and mark it good or bad. Step 4: repeat until Git names the first bad commit. Step 5: show that commit to the assistant and ask why it breaks the cart. Finish with git bisect reset.",
        code: {
          lang: "bash",
          code:
            "git bisect start\n" +
            "git bisect bad\n" +
            "git bisect good <last-good-sha>\n" +
            "# run your reproduction, then mark the result:\n" +
            "git bisect good   # or: git bisect bad\n" +
            "git bisect reset",
        },
      },
    ],
    cheatSheet: [
      "Give numbered reproduction steps with sample data and the environment.",
      "Paste the exact error and nearby log lines. Replace secrets with placeholders.",
      "State expected behaviour and actual behaviour in one sentence each.",
      "Ask for ranked hypotheses, each with a cheap test. Do not ask for a fix yet.",
      "Add the smallest diagnostic that separates two causes.",
      "After the fix, rerun the original steps and add a regression test.",
      "git bisect start, bad, good SHA, then reset, finds the commit that broke it.",
    ],
    quiz: [
      {
        q: "What should you ask for before any code change?",
        options: ["A full rewrite", "A shorter error message", "A list of ranked hypotheses with a test for each", "A new dependency"],
        answer: 2,
        why: "Ranked, testable hypotheses turn debugging into small experiments instead of guesses.",
      },
      {
        q: "Which is the smallest useful diagnostic?",
        options: ["Rewriting the module", "One log line that shows the suspect value", "Turning off all validation", "Upgrading the framework"],
        answer: 1,
        why: "A single probe answers one question without changing behaviour.",
      },
      {
        q: "What must you do before pasting logs into a chat?",
        options: ["Remove secrets and personal data", "Translate them", "Shorten to one word", "Sort them alphabetically"],
        answer: 0,
        why: "Tokens, cookies and personal data should never leave your environment, and placeholders keep the structure.",
      },
      {
        q: "How do you confirm the fix worked?",
        options: ["The assistant says so", "The code looks cleaner", "The diff is small", "The original reproduction steps now give the expected result"],
        answer: 3,
        why: "The same steps that failed are the fairest test, and a regression test keeps the result.",
      },
      {
        q: "When is git bisect most useful?",
        options: ["The bug appeared sometime between a known good and a known bad commit", "You have never committed anything", "The build is slow", "You want shorter commit messages"],
        answer: 0,
        why: "Bisect does a binary search over history to find the first bad commit.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Rewrite \"login does not work\" as a report with steps, expected and actual behaviour.",
        hint: "Invent plausible synthetic details and use a placeholder email.",
        solution:
          "Steps: 1. Open /login  2. Enter ada@example.com and a valid test password  3. Click Sign in\n" +
          "Expected: redirect to /dashboard\n" +
          "Actual: stays on /login, no message\n" +
          "Console: POST /api/login 500\n" +
          "Env: Chrome, Next.js dev server",
      },
      {
        level: "medium",
        task: "Write the prompt that asks for ranked hypotheses, using the report above, without allowing code edits.",
        hint: "Ask for three causes, a test for each, and say not to change files.",
        solution:
          "Here is the bug report above. Do not edit any files.\n" +
          "Give three likely causes, most likely first.\n" +
          "For each, say what evidence would confirm it and the cheapest\n" +
          "way to test it. Then tell me which one to test first.",
      },
      {
        level: "hard",
        task: "Plan a bisect session for a regression, including how you will automate the check.",
        hint: "git bisect run takes a command that exits 0 for good and non-zero for bad.",
        solution:
          "git bisect start\n" +
          "git bisect bad HEAD\n" +
          "git bisect good <last-good-sha>\n" +
          "git bisect run npm test -- cart.test.ts\n" +
          "# Git prints the first bad commit\n" +
          "git bisect reset\n" +
          "# then show that commit to the assistant and ask why it breaks the cart",
      },
    ],
    faq: [
      { q: "Should I paste my whole log file?", a: "No. Paste the lines around the error and the command that triggered it. Too much text hides the useful part, and logs often hold private data." },
      { q: "What if I cannot reproduce the bug?", a: "Say so, and ask the assistant to suggest logging that will capture the next occurrence. Do not apply a fix you cannot verify." },
      { q: "Why not just ask the assistant to fix it?", a: "It may fix a symptom or the wrong cause. Evidence and a test confirm that the real cause is gone." },
      { q: "Can the assistant run git bisect for me?", a: "It can suggest the commands, but you should understand and approve each one, since checkout commands change your working tree." },
    ],
  },
  "coding-assistant-specs/prompt-refactor-and-review": {
    plain: [
      "Refactoring means changing how code is organised without changing what it does. Users should notice nothing. That makes it risky for an assistant, because a result that looks tidy can quietly change behaviour.",
      "So start with invariants: a short list of things that must stay true. For example, \"formatPrice returns 12.50 for 12.5\" or \"an empty cart still shows the empty message\". Make sure tests cover them, and run them before you begin to get a green baseline.",
      "Fix the test scope before you ask for the refactor, and do not let the assistant change those tests. If the tests stay the same and still pass, you have real evidence. Also say which public interfaces must stay compatible, such as exported function names, props and URLs.",
      "Then review the diff on your own. Is it correct? Is it simpler, or did it add layers for nothing? Are labels, focus and keyboard use still intact? Did anything change that you did not ask for?",
    ],
    deepDive: [
      {
        heading: "Writing behaviour invariants",
        body: "An invariant is a sentence that can be checked. Good invariants describe inputs and outputs, error cases and edge cases. They do not describe the inside of the code, because the inside is what you are changing.\n\nWrite five to ten. If some are not yet covered by tests, add those tests first against the old code. A refactor on untested code is a guess. A refactor behind passing tests is an experiment you can undo.",
        bullets: ["Inputs and outputs", "Error and empty cases", "Ordering and rounding rules", "Side effects such as saved data", "Each one is checkable"],
      },
      {
        heading: "Test scope and compatibility",
        body: "Decide which tests are the judge. Tell the assistant they are read-only for this task. If a test must change, that is a behaviour change, not a refactor, and it needs a separate decision.\n\nList the public interfaces that must stay stable. For a React component, that is its props. For a module, its exports. For an API, its routes and response shapes. Changing one of these breaks callers you may not have in front of you.",
        visual: {
          type: "layers",
          title: "What a refactor may and may not change",
          layers: [
            { label: "Public interface", detail: "Props, exports, routes: keep compatible" },
            { label: "Behaviour", detail: "Outputs and errors: must not change" },
            { label: "Tests", detail: "Read-only judge during the refactor" },
            { label: "Internal structure", detail: "Free to change: names, helpers, file layout" },
          ],
        },
      },
      {
        heading: "Reviewing for complexity and accessibility",
        body: "Generated code often adds abstractions: a helper used once, a config object, a wrapper component. Ask whether each one makes the next change easier. If not, ask for the plain version.\n\nCheck accessibility after any UI refactor. Buttons should stay buttons. Inputs need their labels. Focus should stay visible and move in a sensible order. Heading levels and alt text should not disappear. These details are easy for a tidy-up to drop, and tests rarely notice.",
        bullets: ["Does each new helper have two callers?", "Still real buttons and labels?", "Focus order unchanged?", "No removed comments or checks"],
      },
      {
        heading: "Reading the diff for surprises",
        body: "Use git diff --stat to see which files changed, then read each hunk. Look for renamed files, deleted tests, changed config, new packages, loosened types such as any, and removed error handling. These are the usual signs of an unintended change.\n\nIf the diff is too big to read, the task was too big. Revert and ask for one small step at a time. A refactor you cannot read is not safe to merge.",
        visual: {
          type: "tree",
          title: "Unintended changes to look for",
          root: "Diff review",
          children: [
            { label: "Files", children: ["Renamed or moved", "Deleted tests"] },
            { label: "Types", children: ["any added", "Optional chaining hiding errors"] },
            { label: "Config", children: ["Changed lint or tsconfig", "New packages"] },
            { label: "Behaviour", children: ["Removed error handling", "Changed defaults"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Refactor in small safe steps",
        steps: [
          { label: "Green baseline", detail: "Run tests on current code" },
          { label: "One small step", detail: "For example, extract one function" },
          { label: "Run tests", detail: "Same tests, unchanged" },
          { label: "Read the diff", detail: "Scope, complexity, accessibility" },
          { label: "Commit", detail: "One step per commit" },
        ],
      },
    ],
    examples: [
      {
        title: "Extracting a price formatter",
        explanation: "A component formats prices inline in three places. Step 1: list invariants (12.5 shows 12.50; 0 shows 0.00; negative values show a minus sign). Step 2: add tests for them on the old code and run them. Step 3: ask the assistant to extract one function named formatPrice in the same file, keeping the component props unchanged. Step 4: rerun the unchanged tests. Step 5: read the diff for extras.",
        code: {
          lang: "text",
          code:
            "Task: refactor PriceTag.tsx. Do not change behaviour.\n" +
            "Invariants: 12.5 -> \"12.50\"; 0 -> \"0.00\"; -3 -> \"-3.00\"\n" +
            "Tests: PriceTag.test.tsx is read-only.\n" +
            "Compatibility: keep the exported name and props.\n" +
            "Change: extract a formatPrice helper in the same file.\n" +
            "Output: minimal diff, no new packages.",
        },
      },
      {
        title: "Catching an unintended change",
        explanation: "The refactor passes the tests, but the diff shows the Email input lost its label and the form now uses a div instead of a button for Submit. Step 1: spot it in the diff. Step 2: tell the assistant exactly which lines to restore. Step 3: add a test that finds the field by its label and the button by its role. Step 4: rerun everything. The new test now guards what the old tests missed.",
        code: {
          lang: "ts",
          code:
            "import { render, screen } from \"@testing-library/react\";\n" +
            "import { Form } from \"./Form\";\n" +
            "\n" +
            "it(\"keeps the label and a real submit button\", () => {\n" +
            "  render(<Form />);\n" +
            "  expect(screen.getByLabelText(\"Email\")).toBeTruthy();\n" +
            "  expect(screen.getByRole(\"button\", { name: \"Submit\" })).toBeTruthy();\n" +
            "});",
        },
      },
    ],
    cheatSheet: [
      "Write 5 to 10 checkable invariants before you refactor.",
      "Get a green test run on the old code first.",
      "Treat the tests as read-only. A test change means behaviour changed.",
      "Keep exports, props, routes and response shapes compatible.",
      "Ask for one small step at a time and commit each one.",
      "Check labels, real buttons, focus order and headings after UI changes.",
      "Read git diff --stat, then every hunk, for renames, deleted tests and new packages.",
    ],
    quiz: [
      {
        q: "What is a behaviour invariant?",
        options: ["A variable that never changes", "A fact about behaviour that must stay true after the refactor", "A type of loop", "A naming rule"],
        answer: 1,
        why: "Invariants describe the outputs and effects users rely on, which a refactor must not change.",
      },
      {
        q: "Why should tests be read-only during a refactor?",
        options: ["Tests are slow to edit", "The assistant cannot read tests", "Assistants like to edit tests", "Unchanged passing tests are your proof that behaviour did not change"],
        answer: 3,
        why: "If the assistant edits the judge, a green run proves nothing.",
      },
      {
        q: "Which is a sign of added complexity?",
        options: ["A helper function with two callers", "A wrapper component with one caller and a config object", "A shorter function", "A clearer variable name"],
        answer: 1,
        why: "An abstraction with a single use adds layers without making change easier.",
      },
      {
        q: "A refactored form passes all tests but its inputs have no labels. What does this show?",
        options: ["Tests may not cover accessibility, so you must review it yourself", "The tests are perfect", "Labels are optional", "The refactor is finished"],
        answer: 0,
        why: "Tests only check what they were written to check. Accessibility needs its own test or review.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write five invariants for a function that formats a date as DD/MM/YYYY.",
        hint: "Include a one-digit day, a leap day and an invalid input.",
        solution:
          "1. 2026-03-05 becomes \"05/03/2026\"\n" +
          "2. 2024-02-29 becomes \"29/02/2024\"\n" +
          "3. 2026-12-31 becomes \"31/12/2026\"\n" +
          "4. Invalid input returns an empty string, not an exception\n" +
          "5. The input date is not changed",
      },
      {
        level: "medium",
        task: "Write a refactor prompt that protects tests and the public interface.",
        hint: "Include invariants, read-only tests, compatibility and a size limit.",
        solution:
          "Refactor src/lib/date.ts. Behaviour must not change.\n" +
          "Invariants: see list above.\n" +
          "Tests: date.test.ts is read-only.\n" +
          "Keep the exported name formatDate and its signature.\n" +
          "Change only date.ts. One small step. Minimal diff, no new packages.\n" +
          "Tell me what you changed in three bullet points.",
      },
      {
        level: "hard",
        task: "Review this diff summary and list what you would reject: 6 files changed, formatDate renamed to fmt, a test deleted, package date-fns added, tsconfig strict set to false.",
        hint: "Compare each item with the scope, interface and test rules.",
        solution:
          "Reject: rename to fmt (breaks the public interface).\n" +
          "Reject: deleted test (tests were read-only).\n" +
          "Reject: date-fns (no new packages allowed).\n" +
          "Reject: strict false (loosens checks, out of scope).\n" +
          "Reject: 6 files (scope was one file).\n" +
          "Ask for a redo inside date.ts only.",
      },
    ],
    faq: [
      { q: "Can I refactor code that has no tests?", a: "Add tests for the current behaviour first. Without them you cannot tell a safe change from a risky one." },
      { q: "How big should one refactor step be?", a: "Small enough to read the whole diff in a few minutes. One function or one component per step is a good size." },
      { q: "Does passing lint and tests mean the diff is safe?", a: "No. They catch many mistakes, but not unrelated changes, extra complexity or lost accessibility. You still read the diff." },
    ],
  },
};

export default extra;
