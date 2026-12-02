import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "vibe-coding-orientation/vibe-coding-workflow": {
    plain: [
      "Vibe coding is a relaxed way to build software: you say what you want in everyday language and an AI assistant writes most of the code. It feels fast. The risk is that fast code can head in the wrong direction without anyone noticing.",
      "The fix is to plan for a few minutes first. Write one sentence about who needs the feature and why. That sentence is called a user story. It keeps you and the assistant pointed at the same goal.",
      "Next, write acceptance criteria. These are checks that a person can try and answer yes or no. For example: when I pick Beginner, only Beginner courses appear. If you cannot test a sentence, rewrite it.",
      "Then split the work into a short checklist. Put a pause after the first working version, called the prototype, and another after review. At each pause you run the app and compare it with your criteria. When all of them pass, the prototype is done.",
    ],
    deepDive: [
      {
        heading: "Writing a user story that helps",
        body: "A user story follows one pattern: as a [type of person], I want [action], so that [benefit]. The benefit part matters most, because it lets you and the assistant judge choices. If the benefit is that visitors find the right course quickly, a filter beats a long scroll. Keep the story small. If you cannot say it in one sentence, it is probably two features. Split it and build one at a time.",
        bullets: ["Name a real kind of person", "One action per story", "State the benefit in plain words", "Split stories that use the word and"],
      },
      {
        heading: "Acceptance criteria you can test",
        body: "Given-When-Then is a simple format. Given describes the start state, When describes the action, Then describes the visible result. Each line should be something you can try in a browser or terminal in under a minute. Include at least one empty or error case, such as a filter with no matches. These criteria also double as the instructions you paste to the assistant, so it knows what finished means.",
        bullets: ["Given the starting state", "When the user acts", "Then the result you can see", "Add an empty or error case"],
        visual: {
          type: "sequence",
          title: "One criterion, read as a message flow",
          actors: ["Visitor", "Page"],
          messages: [
            { from: 0, to: 1, label: "Opens the course list" },
            { from: 0, to: 1, label: "Chooses Beginner" },
            { from: 1, to: 0, label: "Shows only Beginner courses" },
            { from: 0, to: 1, label: "Chooses a level with no courses" },
            { from: 1, to: 0, label: "Shows No courses found" },
          ],
        },
      },
      {
        heading: "Checklist and checkpoints",
        body: "A good checklist has five to eight steps, each small enough to read in one go. Put a prototype checkpoint where the main path works end to end, even if it looks rough. Put a review checkpoint before you merge. At a checkpoint you do three things: run the app, tick off each acceptance criterion, and read the diff. If a criterion fails, fix that one thing before moving on. Declare the prototype done only when every criterion passes.",
        bullets: ["Five to eight small steps", "Prototype checkpoint after the main path works", "Review checkpoint before merging", "Done means all criteria pass"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Prompting with and without a plan",
        columns: [
          { title: "Without a plan", points: ["Build me a course filter", "Assistant guesses the details", "Large, hard-to-review change", "Unclear when you are done"] },
          { title: "With a plan", points: ["Story, criteria and checklist", "Assistant works step by step", "Small changes you can review", "Done means criteria pass"] },
        ],
      },
    ],
    examples: [
      {
        title: "Turning an idea into a plan",
        explanation:
          "Idea: let people save a course for later. Step 1, write the story. Step 2, write two criteria, one for the normal path and one for a repeat click. Step 3, break it into steps. You then give the assistant only step 1 first, run the app, and check before asking for step 2.",
        code: {
          lang: "text",
          code: "Story: As a learner, I want to save a course, so that I can find it later.\n\nCriteria:\n- Given a course page, when I click Save, then the button shows Saved.\n- Given a saved course, when I click Saved, then it is removed.\n\nChecklist:\n1. Add a saved list to local storage.\n2. Add the Save button.  [prototype checkpoint]\n3. Add a Saved page.\n4. Check both criteria.  [review checkpoint]",
        },
      },
      {
        title: "Spotting a weak criterion",
        explanation:
          "The criterion the page should load quickly cannot be tested, because quickly means different things to different people. Rewrite it with a number you can measure. Now anyone can time it and say pass or fail.",
        code: {
          lang: "text",
          code: "Weak:   The page should load quickly.\nStrong: Given a normal connection, when I open the list,\n        then the first course appears within 2 seconds.",
        },
      },
    ],
    cheatSheet: [
      "User story: as a [person], I want [action], so that [benefit].",
      "Acceptance criteria must be testable: pass or fail, no opinions.",
      "Given-When-Then: start state, action, visible result.",
      "Checklist of five to eight small steps.",
      "Add a prototype checkpoint and a review checkpoint.",
      "Include an empty or error case in the criteria.",
      "Done means every acceptance criterion passes.",
    ],
    quiz: [
      {
        q: "Which part of a user story gives the reason for the feature?",
        options: ["The benefit after so that", "The person at the start", "The action after I want", "The title"],
        answer: 0,
        why: "The so that part states the benefit, which helps you judge design choices.",
      },
      {
        q: "Which is a testable acceptance criterion?",
        options: ["The filter feels modern", "The filter is easy to use", "When I choose Beginner, only Beginner courses show", "The code is clean"],
        answer: 2,
        why: "You can try it and answer yes or no; the others are opinions.",
      },
      {
        q: "What should happen at a review checkpoint?",
        options: ["Ask the assistant to continue", "Run the app, tick off the criteria and read the diff", "Delete the checklist", "Merge without checking"],
        answer: 1,
        why: "A checkpoint is a planned pause to verify the work against the criteria.",
      },
      {
        q: "A story says as a user I want to search and sort and export. What is best?",
        options: ["Build all three in one prompt", "Skip the story", "Remove the benefit", "Split it into three small stories"],
        answer: 3,
        why: "One story should cover one action, so each can be built and reviewed alone.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a user story for a button that copies a code sample to the clipboard.",
        hint: "Use the pattern: as a [person], I want [action], so that [benefit].",
        solution: "As a reader, I want to copy a code sample with one click, so that I can paste it into my editor without selecting text by hand.",
      },
      {
        level: "medium",
        task: "Write two Given-When-Then criteria for that copy button, including one failure case.",
        hint: "Think about what the user sees on success and when clipboard access is blocked.",
        solution: "- Given a code sample, when I click Copy, then the button text changes to Copied for 2 seconds.\n- Given the browser blocks clipboard access, when I click Copy, then I see the message Could not copy. Select the text instead.",
      },
      {
        level: "hard",
        task: "Turn the story and criteria into a checklist of five steps with a prototype checkpoint and a review checkpoint, and state when you would call it done.",
        hint: "Order steps so the main path works before you handle errors.",
        solution: "1. Add a Copy button under each code block.\n2. Wire it to the clipboard.   [prototype checkpoint]\n3. Show Copied for 2 seconds.\n4. Add the failure message.\n5. Test both criteria in two browsers.  [review checkpoint]\nDone when both criteria pass and the diff only touches the code block component.",
      },
    ],
    faq: [
      { q: "Is vibe coding safe for real projects?", a: "It can be, if you plan, work in small steps and review every change. Skipping review is what makes it risky." },
      { q: "How long should a plan take?", a: "Usually ten to fifteen minutes for a small feature. That time is repaid by fewer wrong turns." },
      { q: "Do I need to write the criteria myself?", a: "You can ask the assistant to draft them, but you must read and fix them. You decide what done means." },
    ],
  },
  "vibe-coding-orientation/coding-assistant-repo-context": {
    plain: [
      "An AI coding assistant is not magic. It can only use what is in front of it: your message, the files you attach and any saved instructions. If a key file is missing, it fills the gap with a guess.",
      "So choose context on purpose. Attach the two or three files the change touches. Add the type definitions that describe your data, and one real example of that data. Leave out everything else.",
      "Tell it your habits in plain words. For example: we use TypeScript, styles are Tailwind classes, tests live next to the code. If you repeat the same rules in every prompt, save them once in a repository instructions file.",
      "At the end, check the work. Ask the assistant which files and instructions it used. If it ignored a rule, the rule may be unclear or in the wrong place. Fix that and ask again.",
    ],
    deepDive: [
      {
        heading: "Choosing files and examples",
        body: "More context is not better. Models read everything you give them, and unrelated files can distract them and raise the cost. A good starting set is the file you will change, the file that defines its data types, one similar file that shows your style, and one test. If the assistant needs more, it will usually ask, or you can add it in the next message. Always use fake or synthetic data in examples, never real customer records or secrets.",
        bullets: ["The file to change", "Its type definitions", "One similar file as a style guide", "One test or sample input", "Synthetic data only"],
      },
      {
        heading: "Repository instructions",
        body: "Many tools let you store rules in a file that is read on every request. GitHub Copilot reads .github/copilot-instructions.md, and some tools also support path-specific files that apply to certain folders. Other assistants use their own file names, so check your tool's documentation. Keep the file short and concrete: the language and framework, how to run tests, naming rules, and things to avoid. Review it like code, because a wrong rule affects every answer.",
        bullets: ["Short and specific", "Commands to run tests and lint", "Naming and folder rules", "List what not to do", "Review changes like code"],
        visual: {
          type: "flow",
          title: "How saved instructions reach a request",
          steps: [
            { label: "Instructions file", detail: "Stored in the repo" },
            { label: "You send a prompt", detail: "Plus attached files" },
            { label: "Tool combines them", detail: "Rules and your request" },
            { label: "Model answers", detail: "Following both" },
          ],
        },
      },
      {
        heading: "Checking what was used",
        body: "Do not assume the assistant saw a file. Many tools show a list of references or attached files under the answer. If yours does, read it. If not, ask: which files and instructions did you use for this answer? If the list is wrong, attach the missing file explicitly. This habit catches the most common cause of off-target code: the assistant never saw the file that mattered.",
        bullets: ["Read the references list", "Ask for files and rules used", "Attach missing files by name"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Too little, just right, too much",
        columns: [
          { title: "Too little", points: ["Only the task sentence", "Assistant guesses types", "Style does not match"] },
          { title: "Just right", points: ["Two or three key files", "Types and one example", "Short rules"] },
          { title: "Too much", points: ["Whole repository", "Key details buried", "Slower and costlier"] },
        ],
      },
    ],
    examples: [
      {
        title: "A focused prompt",
        explanation:
          "You want a small change to a card component. The prompt names the file, shows the data shape and states the rules. The assistant has what it needs and no more, and it is told which file it may edit.",
        code: {
          lang: "text",
          code: "Add a Learn more link to CourseCard.\nFiles: src/components/CourseCard.tsx, src/types/course.ts\nExample: { slug: \"git-basics\", level: \"Beginner\" }\nRules: TypeScript, Tailwind classes, no new packages.\nLink: /courses/SLUG. Edit only CourseCard.tsx.",
        },
      },
      {
        title: "A starter instructions file",
        explanation:
          "This sample file stores rules once. The file name depends on your tool, so check its documentation. Replace the commands with your own.",
        code: {
          lang: "text",
          code: "# Project rules\n- Language: TypeScript. Framework: Next.js App Router.\n- Styles: Tailwind classes only.\n- Run npm run lint and npm test before finishing.\n- Test files sit next to the source file.\n- Never add a dependency without asking.\n- Use fake data in examples.",
        },
      },
    ],
    cheatSheet: [
      "Attach only the files the change touches.",
      "Share type definitions and one example of the data.",
      "State conventions: language, styles, test tool.",
      "Save repeated rules in a repository instructions file.",
      "Copilot reads .github/copilot-instructions.md; other tools differ.",
      "Ask: which files and rules did you use?",
      "Use synthetic data, never real secrets.",
    ],
    quiz: [
      {
        q: "What is the main risk of attaching the whole repository?",
        options: ["It is not allowed", "Key details get buried and cost rises", "The assistant stops working", "Git history is lost"],
        answer: 1,
        why: "Extra files add noise, which can distract the model and raise cost.",
      },
      {
        q: "Where do repeated project rules belong?",
        options: ["In every prompt", "In the commit message", "In a repository instructions file", "In a code comment only"],
        answer: 2,
        why: "A saved instructions file is read on each request, so you do not repeat yourself.",
      },
      {
        q: "An answer ignores your test setup. What is the first thing to do?",
        options: ["Ask which files and rules were used", "Switch tools", "Delete the repo", "Accept it"],
        answer: 0,
        why: "It may never have seen the file or rule, so check before blaming the model.",
      },
      {
        q: "Which data is safe to paste as an example?",
        options: ["A real customer email list", "A production API key", "A copy of your password file", "Fake records such as a user at example.com"],
        answer: 3,
        why: "Synthetic data shows the shape without exposing anything private.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the four items you would attach to ask for a change to a Button component.",
        hint: "File to change, its types, a similar file and a test.",
        solution: "1. Button.tsx (file to change)\n2. The props type for Button\n3. Link.tsx (a similar component for style)\n4. Button.test.tsx (the existing test)",
      },
      {
        level: "medium",
        task: "Write a five-line instructions file for a Python API project that uses pytest and FastAPI.",
        hint: "Include language, framework, how to run tests and one thing to avoid.",
        solution: "- Language: Python 3. Framework: FastAPI.\n- Run tests with pytest before finishing.\n- Use type hints on every function.\n- Keep routes in app/routes/.\n- Never add a dependency without asking.",
      },
      {
        level: "hard",
        task: "The assistant produced code using a library you do not use. Describe how you find the cause and fix it so it does not repeat.",
        hint: "Check context used, then add a rule.",
        solution: "1. Ask: which files and instructions did you use?\n2. Look at the answer for the file that showed the dependency list (package.json). It was probably missing.\n3. Attach package.json and re-ask.\n4. Add a rule to the instructions file: Use only the libraries in package.json.\n5. Re-run the same prompt and confirm the library is no longer used.",
      },
    ],
    faq: [
      { q: "What is a context window?", a: "It is the amount of text a model can read at once. Your prompt, attached files and instructions must all fit inside it." },
      { q: "Do all assistants read the same instructions file?", a: "No. File names and features differ by tool, so check the documentation of the one you use." },
      { q: "Should I put API keys in the instructions file?", a: "Never. Use placeholders such as YOUR_API_KEY, and keep real secrets in environment variables outside the repository." },
    ],
  },
  "vibe-coding-orientation/git-small-change-loop": {
    plain: [
      "Git is a tool that remembers every version of your project. If an AI assistant breaks something, Git lets you go back. That safety is why Git matters more, not less, when an assistant writes code.",
      "You use Git from the terminal, a text window where you type commands. A few basics are enough: pwd shows where you are, ls lists files and cd moves into a folder. Then git status tells you what has changed.",
      "Before you ask for a change, create a branch with git switch -c and a short name. A branch is a safe copy of the line of work, so your main branch stays clean.",
      "Ask the assistant for its plan first and read it. Allow one small edit. Then run git diff and read every changed line. Commit only when the diff matches what you asked for.",
    ],
    deepDive: [
      {
        heading: "Basic terminal commands",
        body: "The terminal accepts short commands. pwd prints the folder you are in. ls lists its files. cd folder-name moves into a folder, and cd .. goes up one level. Nothing here changes your files, so they are safe to practise. Commands run in the current folder, which is why pwd is the first thing to check when something behaves oddly. On Windows you can use PowerShell, where ls and cd work the same way and pwd also works.",
        bullets: ["pwd: where am I", "ls: what is here", "cd name: go into a folder", "cd ..: go up one level"],
      },
      {
        heading: "Reading the state of the repo",
        body: "git status shows which files you changed, which are ready to commit and which are new. git log --oneline shows recent commits, one line each, so you can see the history and the last commit message. Run both before you start. A clean status means you are safe to begin. If it shows unexpected changes, find out why before adding more, because the assistant's edits will mix with them and be hard to separate.",
        bullets: ["git status: current changes", "git log --oneline: recent history", "Start from a clean status", "Explain unexpected changes first"],
        visual: {
          type: "sequence",
          title: "A safe round trip with the assistant",
          actors: ["You", "Terminal", "Assistant"],
          messages: [
            { from: 0, to: 1, label: "git status, git switch -c new-branch" },
            { from: 0, to: 2, label: "Ask for a plan, no edits yet" },
            { from: 2, to: 0, label: "Plan and files it will change" },
            { from: 0, to: 2, label: "Approve one edit" },
            { from: 0, to: 1, label: "git diff" },
            { from: 0, to: 1, label: "git commit if the diff is right" },
          ],
        },
      },
      {
        heading: "Reviewing the diff and undoing",
        body: "git diff prints lines removed with a minus and lines added with a plus. Read all of it. Look for files you did not expect, deleted code, and changes in settings or dependency files. If one file is wrong, git restore path discards its unsaved edits. If the whole branch went wrong, go back with git switch main and delete the branch later. Because the work was on a branch, main was never at risk. Commit often, with a message that says what changed.",
        bullets: ["Minus lines are removed, plus lines are added", "Look for surprise files", "git restore path discards unsaved edits to a file", "git switch main leaves the branch behind"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Where your change lives",
        root: "Repository",
        children: [
          { label: "main branch", children: ["Stable, reviewed code"] },
          { label: "your branch", children: ["Assistant edits happen here", "Safe to discard"] },
          { label: "working tree", children: ["Files on disk right now", "Shown by git status"] },
        ],
      },
    ],
    examples: [
      {
        title: "A first small change, with rollback",
        explanation:
          "Prerequisites: Git installed and a project folder that is already a repository. Steps: check status, make a branch, let the assistant make one edit, then read the diff. You should see status say working tree clean at the start, and a diff limited to one file at the end. To roll back, restore the file or switch back to main.",
        code: {
          lang: "bash",
          code: "git status                     # expect: nothing to commit\ngit switch -c fix-button-label\n# ask for a plan, approve one edit\ngit diff                       # expect: one file, a few lines\ngit commit -am \"Fix button label\"\n# rollback instead of commit:\n# git restore src/Button.tsx\n# git switch main",
        },
      },
      {
        title: "Catching a surprise in the diff",
        explanation:
          "You asked for a text change in one file. The diff shows a second file, package-lock.json, with hundreds of changed lines. That means the assistant installed something. You did not ask for that, so you restore the lockfile and the dependency file and ask again with a rule to add no packages.",
        code: {
          lang: "bash",
          code: "git diff --stat\n#  src/Button.tsx     |   2 +-\n#  package-lock.json  | 412 ++++++\ngit restore package-lock.json package.json",
        },
      },
    ],
    cheatSheet: [
      "pwd shows the folder; ls lists files; cd moves.",
      "git status shows changed files.",
      "git log --oneline lists recent commits.",
      "git switch -c name creates and enters a branch.",
      "git diff shows the exact line changes.",
      "git restore path discards unsaved edits to a file.",
      "Read the plan before allowing any edit.",
    ],
    quiz: [
      {
        q: "Which command creates a new branch and moves to it?",
        options: ["git diff name", "git status -c name", "git log name", "git switch -c name"],
        answer: 3,
        why: "git switch -c creates a branch and switches to it in one step.",
      },
      {
        q: "What does a line starting with a plus mean in git diff?",
        options: ["A line was added", "A line was removed", "A file was renamed", "A line is a comment"],
        answer: 0,
        why: "Plus marks added lines and minus marks removed lines.",
      },
      {
        q: "Why review the assistant's plan before it edits?",
        options: ["Plans are required by Git", "It is cheaper to correct a wrong plan than wrong code", "It speeds up the build", "It deletes old branches"],
        answer: 1,
        why: "Catching a bad approach early avoids reviewing and undoing large edits.",
      },
      {
        q: "git status shows five unexpected changed files before you start. What next?",
        options: ["Start anyway", "Commit them all", "Find out why, then start from a clean state", "Delete the repo"],
        answer: 2,
        why: "Unknown changes would mix with the assistant's edits and make the diff hard to trust.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "In a practice repository, run the commands that show your folder, its files and the repo state.",
        hint: "Three commands.",
        solution: "pwd\nls\ngit status",
      },
      {
        level: "medium",
        task: "Create a branch called practice-edit, change one line of a README by hand, and view the change.",
        hint: "Switch, edit, then diff.",
        solution: "git switch -c practice-edit\n# edit README.md in your editor\ngit diff\n# cleanup:\ngit restore README.md\ngit switch main\ngit branch -d practice-edit",
      },
      {
        level: "hard",
        task: "You asked an assistant for a one-file change, but git diff --stat shows four files. Write the steps you take.",
        hint: "Find out which files are wrong and undo only those.",
        solution: "1. git diff --stat to see the four files.\n2. Read git diff for each; keep the file you asked for.\n3. git restore the other three files.\n4. Re-run git diff and confirm one file remains.\n5. Re-prompt with: change only <file>, no new files or packages.\n6. Commit only after the diff is clean.",
      },
    ],
    faq: [
      { q: "Do I need to learn the terminal for vibe coding?", a: "A few commands are enough: pwd, ls, cd and the Git commands here. Many editors also have buttons for Git, but the terminal shows exactly what happens." },
      { q: "What if I run git restore by mistake?", a: "Unsaved edits to that file are gone and cannot be recovered by Git. Commit often so less work is at risk." },
      { q: "Why a branch instead of main?", a: "A branch keeps main stable. If the change goes wrong, you drop the branch and nothing is lost." },
    ],
  },
};

export default extra;
