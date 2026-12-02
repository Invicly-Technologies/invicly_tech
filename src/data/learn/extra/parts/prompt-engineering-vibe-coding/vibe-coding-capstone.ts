import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "vibe-coding-capstone/vibe-capstone-spec": {
    plain: [
      "A capstone is a project that pulls everything together. Here you build a small notes feature: a person can add, edit and delete short text notes. The feature is small on purpose, so you can focus on the way you work with an AI assistant, not on the feature.",
      "Before you write any code, you write down what you are building. This is the feature brief. It says who the feature is for, what it must do, what it must not do and what tools you already use. A clear brief is the best prompt you can give.",
      "Next you list the expected behaviours in a table, the acceptance matrix. Each row has one behaviour and one way to check it. When the feature is done, you tick the rows. If a row has no check, it is a wish, not a requirement.",
      "You also run your existing tests once, to know what passes today. And you start a decision log. Every time the assistant suggests something, you note whether you took it, changed it or said no, and why.",
    ],
    deepDive: [
      {
        heading: "The feature brief",
        body: "Keep the brief to one page. Include the goal in one sentence, the user, the stack, the constraints and the non-goals. For a notes feature the constraints might be: signed-in users only, plain text up to 2,000 characters, each user sees only their own notes, and the existing database and auth are reused. Non-goals matter just as much: no sharing, no rich text, no sync. The assistant will happily add extras, and the non-goals list lets you say no with a reason.",
        bullets: [
          "Goal in one sentence.",
          "Users and the main flow.",
          "Constraints: limits, security, accessibility.",
          "Non-goals: what you will not build.",
          "Existing stack and conventions to follow.",
        ],
      },
      {
        heading: "First prompt versions and the prompt pack",
        body: "Write prompts as files in your repository so they are versioned like code. With GitHub Copilot in VS Code, project-wide guidance can live in .github/copilot-instructions.md, and reusable task prompts can be prompt files, saved as .prompt.md files that you run from chat. Check the current GitHub and VS Code docs for exact locations, because these features change. The same templates work in any tool if you keep them plain: role, context, task, constraints, expected output. Name them plan, implement, debug, review and test.",
        visual: {
          type: "tree",
          title: "A small prompt pack",
          root: "prompts/",
          children: [
            { label: "plan.md", children: ["Read brief", "Output: ordered small steps"] },
            { label: "implement.md", children: ["One step only", "Output: diff plus tests"] },
            { label: "review.md", children: ["Check ownership, limits, accessibility"] },
            { label: "test.md", children: ["Write failing test first"] },
          ],
        },
      },
      {
        heading: "Acceptance matrix and baseline test plan",
        body: "Turn the brief into rows. Each row has an id, a behaviour, a check and a status. Mix check types: unit tests for validation, API tests for ownership, an end-to-end test for the main flow and a manual keyboard check for accessibility. The baseline test plan says which commands you run before coding and what you expect to see, for example the type check, the unit tests and the build. Save the output. After coding, the same commands tell you what changed.",
      },
      {
        heading: "The decision log",
        body: "The log is short and dated. Each entry has the suggestion, your decision and the reason. Decisions are accepted, revised or rejected. For example: the assistant suggested storing notes in local storage; revised to the database, because notes must be per user. This log is also useful evidence in the pull request, because it shows that a person made the choices, not the tool.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Traceability from brief to proof",
        layers: [
          { label: "Brief", detail: "Constraint: max 2,000 characters." },
          { label: "Acceptance row", detail: "A2: longer note is rejected." },
          { label: "Test", detail: "validateNote rejects 2,001 characters." },
          { label: "Prompt", detail: "Implement validation to pass the test." },
          { label: "Evidence", detail: "Test output in the pull request." },
        ],
      },
    ],
    examples: [
      {
        title: "A short feature brief",
        explanation:
          "This brief fits on a screen. It names limits and non-goals. Every line can later become a matrix row.",
        code: {
          lang: "text",
          code: "Feature: personal notes\nGoal: a signed-in user adds, edits and deletes text notes.\nStack: Next.js, TypeScript, existing Postgres and auth.\nConstraints: plain text, max 2,000 chars, own notes only.\nAccessible: labelled fields, keyboard operable.\nNon-goals: sharing, rich text, offline sync.",
        },
      },
      {
        title: "Before and after a prompt",
        explanation:
          "A first prompt was too open. The second names the files, the limits and the expected output. The second is easier to check.",
        code: {
          lang: "text",
          code: "v1: Add notes to my app.\n\nv2: Following the brief, add a Note model with id, ownerId,\n  body (max 2000 chars). Add POST /api/notes that rejects\n  empty or long bodies with 400. Do not touch auth.\n  Output a diff and a unit test for validation.",
        },
      },
    ],
    cheatSheet: [
      "Brief: goal, users, stack, constraints, non-goals.",
      "Every acceptance row needs a check you can run.",
      "Run the baseline tests before you change anything and save the output.",
      "Prompt template: role, context, task, constraints, expected output.",
      "Store prompts as files in the repo and version them.",
      "Decision log: date, suggestion, accepted or revised, reason.",
      "Check current Copilot docs for instruction and prompt file locations.",
    ],
    quiz: [
      {
        q: "What turns a wish into a requirement?",
        options: ["A longer description", "A check that can be run", "A deadline", "An assistant's approval"],
        answer: 1,
        why: "A requirement is only useful if you can test whether it is met.",
      },
      {
        q: "Why list non-goals?",
        options: ["To make the brief longer", "To fill the page", "To give a reason for saying no to extras", "To please reviewers"],
        answer: 2,
        why: "Assistants add extras, and non-goals show what is out of scope.",
      },
      {
        q: "What is the purpose of a baseline test run?",
        options: ["To know what passes before your change", "To speed up the build", "To replace the acceptance matrix", "To check prompts"],
        answer: 0,
        why: "It lets you tell new failures from old ones.",
      },
      {
        q: "Where should reusable prompts live?",
        options: ["In chat history only", "In your head", "In an email", "As versioned files in the repository"],
        answer: 3,
        why: "Files can be reviewed, versioned and reused by the whole team.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a five-line brief for a notes feature with one constraint and one non-goal.",
        hint: "Use the goal, stack, constraints, non-goals order.",
        solution: "Feature: personal notes\nGoal: add and delete text notes.\nConstraint: max 500 characters.\nNon-goal: sharing.\nStack: the existing app.",
      },
      {
        level: "medium",
        task: "Build an acceptance matrix with five rows, each with a different kind of check.",
        hint: "Mix unit, API, end-to-end and manual.",
        solution: "A1 add note | e2e\nA2 empty rejected | unit\nA3 others' notes hidden | API test\nA4 delete asks no data loss | integration\nA5 keyboard add and delete | manual\nStatus column: todo for all.",
      },
      {
        level: "hard",
        task: "Write four prompt files (plan, implement, test, review) with expected output, and run the baseline tests, saving the result.",
        hint: "Same five-part template for each prompt.",
        solution: "prompts/plan.md: Role, Context (brief), Task, Constraints, Output: numbered steps.\nprompts/implement.md: one step only, output diff and test.\nprompts/test.md: failing test first.\nprompts/review.md: list risks with file and line.\nnpm test > baseline.txt (keep it).",
      },
    ],
    faq: [
      { q: "Do I need GitHub Copilot to do this capstone?", a: "No. The templates are plain text and work with any assistant. Copilot in VS Code is used as one concrete example." },
      { q: "How long should the brief be?", a: "About one page. If it needs more, the feature is too big for a capstone." },
      { q: "What if I do not know the stack yet?", a: "Pick the stack you already use, and write it in the brief. The assistant should follow your conventions." },
    ],
  },
  "vibe-coding-capstone/vibe-capstone-implementation": {
    plain: [
      "This is where you build. The golden rule is small steps. You ask the assistant for one small change, read what it wrote, run the checks and make a commit. Then you do the next step. Small steps are easy to understand and easy to undo.",
      "While you work, you keep a record. When you improve a prompt, you save the old and the new version and say why. This is the most useful thing you will take away, because next time you will start from better prompts.",
      "You will also meet a failure. The assistant may write something that looks right and is wrong. Do not hide it. Write down what it did, how you found out and what you changed in your next prompt. That is the evidence that you are in charge.",
      "Finally, you fix one real bug. First write a test that fails because of the bug. Then fix it and watch the test pass. At the end, read the whole diff once more and write short review notes.",
    ],
    deepDive: [
      {
        heading: "Build in small reviewed commits",
        body: "Follow the plan step by step: model and validation, create endpoint, list endpoint, edit and delete, then the user interface. For each step, run the implement prompt, read the diff in your editor, run the relevant tests, and commit with a message that says what changed. Use git diff to check exactly what is staged. If the assistant touched files you did not expect, ask why, or discard those changes. One commit should mean one idea.",
        bullets: [
          "One step per prompt.",
          "Read the diff before staging.",
          "Run the matrix checks for that step.",
          "Commit with a clear message.",
        ],
      },
      {
        heading: "Record prompts and one failure",
        body: "Keep a prompt log with version, text, result and decision. Choose one failure that taught you something. Maybe the assistant allowed any user to edit any note, or it invented a library function. Write the symptom, the cause, and the exact change in your prompt, for example adding an ownership rule and a request for a failing test first. This single entry shows how prompts improve through evidence.",
        visual: {
          type: "compare",
          title: "Prompt log entry: before and after",
          columns: [
            { title: "Before", points: ["Add note editing", "No ownership rule", "No test requested", "Result: any user can edit"] },
            { title: "After", points: ["Only the owner may edit", "Return 404 to others", "Write the failing test first", "Result: test passes, accepted"] },
          ],
        },
      },
      {
        heading: "Fix one real bug with a test",
        body: "Pick a bug you actually hit, for example a note with only spaces is saved. Reproduce it, then write a test that fails. Ask the assistant for a minimal fix, or write it yourself. Run the test again and the full suite. The commit should hold the test and the fix together. A bug without a test tends to return.",
      },
      {
        heading: "Diff review notes",
        body: "Before you open a pull request, review the full diff against the base branch with git diff main...HEAD, or your own base name. Write notes in a fixed shape: file, concern, evidence, action. Typical checks: ownership on every route, input limits, error handling, logs without personal data, accessible labels, and no unrelated changes. Even if all is well, record that you checked these things.",
        visual: {
          type: "flow",
          title: "Diff review pass",
          steps: [
            { label: "Scope", detail: "Only expected files changed." },
            { label: "Security", detail: "Ownership and input limits." },
            { label: "Behaviour", detail: "Tests match matrix rows." },
            { label: "Operations", detail: "Errors and logs." },
            { label: "Notes", detail: "File, concern, evidence, action." },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Bug fix loop",
        steps: [
          { label: "Reproduce", detail: "Make the bug happen on purpose." },
          { label: "Write failing test", detail: "Capture it in code." },
          { label: "Fix", detail: "Smallest change that works." },
          { label: "Rerun suite", detail: "Check nothing else broke." },
        ],
      },
    ],
    examples: [
      {
        title: "A regression test for a spaces-only note",
        explanation:
          "A note of only spaces was saved. First you add this failing test, then you trim the body in validation until it passes.",
        code: {
          lang: "ts",
          code: "import { test, expect } from \"vitest\";\nimport { validateNote } from \"./validateNote\";\n\ntest(\"rejects a note with only spaces\", () => {\n  const result = validateNote({ body: \"   \" });\n  expect(result.ok).toBe(false);\n});",
        },
      },
      {
        title: "A diff review note",
        explanation:
          "Notes are short and checkable. This one found an unrelated change and one good practice.",
        code: {
          lang: "text",
          code: "File: src/app/api/notes/route.ts\nConcern: list query had no owner filter.\nEvidence: api test list-notes returned another user's note.\nAction: added where ownerId = session.user.id, test passes.\n\nFile: package.json\nConcern: unrelated dependency added.\nAction: removed, not needed.",
        },
      },
    ],
    cheatSheet: [
      "One prompt, one small step, one commit.",
      "Run git diff and read every changed line before committing.",
      "Keep before and after prompt versions with the reason.",
      "Log one real failure: symptom, cause, prompt change.",
      "Bug fix order: failing test, fix, full suite.",
      "Review full branch diff with git diff against your base branch.",
      "Review notes: file, concern, evidence, action.",
    ],
    quiz: [
      {
        q: "Why commit after each small step?",
        options: ["It looks tidy", "Each step is easy to review and to revert", "Git requires it", "It speeds up tests"],
        answer: 1,
        why: "Small commits make review simple and let you undo one idea at a time.",
      },
      {
        q: "What should a recorded failure include?",
        options: ["Only the final working code", "A joke about the assistant", "Symptom, cause and the prompt change it led to", "The assistant's apology"],
        answer: 2,
        why: "The point is to show how evidence changed your next prompt.",
      },
      {
        q: "What comes first when fixing a bug properly?",
        options: ["A test that fails because of the bug", "The fix", "A refactor", "A new prompt pack"],
        answer: 0,
        why: "A failing test proves the bug and later proves the fix.",
      },
      {
        q: "Which git command shows the unstaged changes before you commit?",
        options: ["git log", "git status only", "git revert", "git diff"],
        answer: 3,
        why: "git diff shows exactly which lines changed.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Make three small commits for model, validation and create endpoint, each with a clear message.",
        hint: "Stage only the files for each step.",
        solution: "git add src/models/note.ts && git commit -m \"Add note model\"\ngit add src/lib/validateNote.ts && git commit -m \"Validate note body\"\ngit add src/app/api/notes && git commit -m \"Add create note endpoint\"",
      },
      {
        level: "medium",
        task: "Write a prompt log entry for one prompt you improved, with before, after and reason.",
        hint: "Use version, text, result, decision.",
        solution: "v1: Add note editing. Result: any user could edit. Decision: rejected.\nv2: Owner only, 404 for others, failing test first.\nResult: passes the ownership test. Decision: accepted.\nReason: v1 had no ownership rule.",
      },
      {
        level: "hard",
        task: "Find one real bug, fix it with a regression test, and write diff review notes for the whole branch.",
        hint: "Reproduce, fail, fix, rerun, then git diff against base.",
        solution: "Bug: spaces-only note saved.\nTest added: expects validateNote to reject it (fails).\nFix: trim body before checking length (passes).\nRun the full suite.\nNotes: file, concern, evidence, action for each finding.",
      },
    ],
    faq: [
      { q: "What if the assistant writes a big change anyway?", a: "Ask it to split the work into steps, or revert and prompt for one step at a time." },
      { q: "Does the failure have to be dramatic?", a: "No. Any real mistake that changed your next prompt counts, as long as you can show the evidence." },
      { q: "Can I write the bug fix myself?", a: "Yes. What matters is the failing test, the fix and the result." },
    ],
  },
  "vibe-coding-capstone/vibe-capstone-release": {
    plain: [
      "You have built the feature. Now you prove it is ready. That means running every test, checking accessibility, and putting the results where a reviewer can see them. Proof is the product of this last step.",
      "Accessibility means people can use the feature with a keyboard, a screen reader and different eyesight. A scan tool finds some problems, such as a missing label. It cannot find all of them, so you also tab through the screen yourself.",
      "You then open a pull request, which is a request to merge your branch. You attach the test output, the filled acceptance matrix, your decision log and the diff notes. A reviewer should be able to trust the change without asking for more.",
      "Last, you rehearse a rollback. You release to a preview or run a local production build, then revert and show the old behaviour is back. Free options are enough: a local build and git revert. No paid service is required.",
    ],
    deepDive: [
      {
        heading: "Run tests and accessibility checks",
        body: "Run the type check, unit tests and end-to-end tests, and save the output. For accessibility, Playwright documents using the axe-core engine, through the @axe-core/playwright package, to scan pages in tests. Add a scan of the notes page, fail the test on serious violations and fix them. Then do a manual pass: tab through the page, check the focus is visible, labels are read, errors are announced and the page works at a narrow width. Automated tools catch only a part of the issues.",
        bullets: [
          "Save command output to a file.",
          "Scan the new pages with axe.",
          "Keyboard-only walkthrough.",
          "Check at phone width and zoomed in.",
        ],
      },
      {
        heading: "Pull request with evidence",
        body: "On GitHub, push your branch and open a pull request. Write a summary that links the brief, what changed and what you did not do. Paste or link test output, the acceptance matrix with each row ticked, accessibility results, the decision log and the diff notes. Use screenshots where they help. If someone reviews it, answer comments with evidence, not opinions.",
        visual: {
          type: "sequence",
          title: "Pull request review",
          actors: ["Author", "GitHub", "Reviewer"],
          messages: [
            { from: 0, to: 1, label: "Push branch and open pull request" },
            { from: 1, to: 2, label: "Notify reviewer with evidence" },
            { from: 2, to: 1, label: "Comment on a risk" },
            { from: 0, to: 1, label: "Reply with test output and fix" },
            { from: 2, to: 1, label: "Approve" },
          ],
        },
      },
      {
        heading: "Validate a preview or local release",
        body: "Run a production build locally with npm run build then npm start, or open the preview deployment your host created for the branch. Walk through the main flow: sign in, add a note, edit it, delete it. Check that the environment variables are set and the logs show no errors. Compare the behaviour with the matrix. A dev server hides some issues that appear only in a production build.",
      },
      {
        heading: "Demonstrate rollback and finish the checklist",
        body: "Prerequisite: your change is committed on a branch. Steps: merge into a test branch or main of a practice copy, run the build and confirm the feature works. Then git revert the merge or the commits, rebuild and confirm the feature is gone and the old pages work. Evidence: screenshots or curl output before and after. Cleanup: delete the practice branch. Then tick the release checklist: tests, accessibility, matrix, evidence, rollback shown, owner named. Add a closing note with lessons learned.",
        bullets: [
          "Revert with a new commit, never by rewriting shared history.",
          "Record the before and after evidence.",
          "Reopen the checklist and tick with links.",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Capstone evidence folder",
        root: "Evidence",
        children: [
          { label: "Planning", children: ["Feature brief", "Acceptance matrix", "Prompt pack"] },
          { label: "Build", children: ["Prompt log with one failure", "Decision log", "Diff review notes"] },
          { label: "Release", children: ["Test output", "Accessibility results", "Rollback proof", "Checklist"] },
        ],
      },
    ],
    examples: [
      {
        title: "An accessibility test with axe",
        explanation:
          "This Playwright test opens the notes page and fails if axe finds violations. It follows the pattern described in the Playwright docs. Check the current docs for the latest API.",
        code: {
          lang: "ts",
          code: "import { test, expect } from \"@playwright/test\";\nimport AxeBuilder from \"@axe-core/playwright\";\n\ntest(\"notes page has no detectable a11y violations\", async ({ page }) => {\n  await page.goto(\"http://localhost:3000/notes\");\n  const results = await new AxeBuilder({ page }).analyze();\n  expect(results.violations).toEqual([]);\n});",
        },
      },
      {
        title: "A rollback demonstration",
        explanation:
          "On a practice branch, you merge the feature, prove it works, revert, and prove it is gone. Each step produces evidence for the pull request.",
        code: {
          lang: "bash",
          code: "git switch -c release-rehearsal\ngit merge --no-ff feature/notes\nnpm run build && npm start   # notes page works: 200\ngit revert -m 1 HEAD --no-edit\nnpm run build && npm start   # notes page: 404\ngit log --oneline -3",
        },
      },
    ],
    cheatSheet: [
      "Run type check, unit, end-to-end and save the output.",
      "Axe scans find some accessibility issues. Always add a keyboard pass.",
      "Pull request: summary, matrix, test output, decision log, diff notes.",
      "Validate a production build or preview, not only the dev server.",
      "Rollback: git revert, rebuild, show the old behaviour.",
      "git revert -m 1 reverts a merge commit.",
      "Finish the checklist with links to evidence.",
    ],
    quiz: [
      {
        q: "Why not rely on an automated scan alone for accessibility?",
        options: ["Scans are always wrong", "Scans find only some issues", "Scans are slow", "Scans need a licence"],
        answer: 1,
        why: "Automated tools catch only part of the problems, so manual checks are needed.",
      },
      {
        q: "What does a good pull request carry?",
        options: ["Only the code", "A short title", "Evidence such as test output and the matrix", "A request for quick approval"],
        answer: 2,
        why: "Evidence lets a reviewer trust the change without extra questions.",
      },
      {
        q: "Why validate a production build instead of the dev server?",
        options: ["It shows issues that appear only in production builds", "It is faster to start", "It skips tests", "It hides warnings"],
        answer: 0,
        why: "Dev servers behave differently from production builds.",
      },
      {
        q: "Which command reverses a merge commit safely?",
        options: ["git reset --hard", "git push --force", "git clean -fd", "git revert -m 1 HEAD"],
        answer: 3,
        why: "git revert -m 1 adds a new commit that undoes the merge, keeping history intact.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Run your tests and build, and save both outputs to files named in the checklist.",
        hint: "Use output redirection.",
        solution: "npm test > evidence/tests.txt 2>&1\nnpm run build > evidence/build.txt 2>&1\nAdd both file names to the release checklist.",
      },
      {
        level: "medium",
        task: "Add an axe test for your notes page and do a keyboard-only walkthrough, writing three observations.",
        hint: "Tab through add, edit and delete.",
        solution: "Axe test: expect(results.violations).toEqual([]).\nObservations: focus ring visible on Add; Delete reachable by Tab;\nerror message read after an empty submit.\nFix anything that fails and rerun.",
      },
      {
        level: "hard",
        task: "Open a pull request with the full evidence set and demonstrate a rollback on a practice branch.",
        hint: "Use a practice copy, not your main branch.",
        solution: "PR body: summary, matrix, test and a11y output, decision log, diff notes.\nPractice branch: merge, build, confirm feature (200).\ngit revert -m 1 HEAD, rebuild, confirm gone (404).\nAttach both outputs.\nCleanup: delete the practice branch and tick the checklist.",
      },
    ],
    faq: [
      { q: "Do I need a paid hosting plan for a preview?", a: "No. A local production build with npm run build and npm start is enough. A hosting preview is a nice extra." },
      { q: "What if axe reports no violations?", a: "That is good, but it does not prove the page is accessible. Do the keyboard and zoom checks too." },
      { q: "Should I merge to main for the rollback demo?", a: "Use a practice branch or a copy so the real history stays clean." },
    ],
  },
};

export default extra;
