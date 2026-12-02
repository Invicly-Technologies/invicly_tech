import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "vibe-coding-orientation/vibe-coding-workflow": {
    summary:
      "Vibe coding means describing what you want in plain words and letting an AI assistant write much of the code. It works best when you first turn a loose idea into a user story, acceptance criteria and a short checklist. That plan tells you what to ask for and when to stop.",
    analogy:
      "It is like briefing a builder before work starts: you describe the room, agree how you will check it is finished, and walk through it after each stage.",
    visuals: [
      {
        type: "flow",
        title: "From idea to done prototype",
        steps: [
          { label: "Idea", detail: "One sentence about a need" },
          { label: "User story", detail: "Who, what, why" },
          { label: "Acceptance criteria", detail: "Checks anyone can run" },
          { label: "Checklist", detail: "Small ordered steps" },
          { label: "Prototype", detail: "First working version" },
          { label: "Review", detail: "Compare with the criteria" },
        ],
      },
    ],
    keyPoints: [
      "A user story has three parts: who wants it, what they want and why.",
      "Acceptance criteria must be testable: a person can say yes or no after trying them.",
      "Keep the checklist short. Five to eight steps, each small enough to review in one sitting.",
      "Mark a prototype checkpoint and a review checkpoint, so you stop and look before going on.",
      "A prototype is done when every acceptance criterion passes, not when the code looks finished.",
    ],
    terms: [
      { term: "User story", meaning: "One sentence: as a [person], I want [action], so that [benefit]." },
      { term: "Acceptance criteria", meaning: "Specific checks that show the feature works." },
      { term: "Given-When-Then", meaning: "A format for a check: given a start state, when something happens, then this result." },
      { term: "Prototype", meaning: "A rough working version built to learn, not to ship." },
      { term: "Checkpoint", meaning: "A planned pause to run the app and review the changes." },
    ],
    example: {
      lang: "text",
      code: "Story: As a visitor, I want to filter the course list by level,\nso that I only see courses I can follow.\n\nAcceptance criteria:\n- Given the list page, when I choose Beginner, then only Beginner courses show.\n- Given no matches, when I filter, then I see the text No courses found.\n\nChecklist:\n1. Add a level field to the course data.\n2. Add a filter control.   [prototype checkpoint]\n3. Show the empty message.\n4. Check each criterion by hand. [review checkpoint]",
      caption: "A small plan you can paste into an assistant prompt.",
    },
    pitfalls: [
      "Writing vague criteria such as it should feel fast, which nobody can check.",
      "Asking the assistant to build the whole feature in one prompt, then trying to review a huge change.",
      "Calling the prototype done because it runs, without testing the empty and error cases.",
    ],
    check: [
      { q: "What are the three parts of a user story?", a: "Who wants something, what they want and why they want it." },
      { q: "What makes an acceptance criterion good?", a: "It is specific enough that someone can test it and answer pass or fail." },
      { q: "When is a prototype done?", a: "When every acceptance criterion passes and the review checkpoint is complete." },
    ],
  },
  "vibe-coding-orientation/coding-assistant-repo-context": {
    summary:
      "A coding assistant only knows what you show it. If it sees the wrong files it guesses, and guesses look like real code. Giving it the relevant files, data types, examples and project rules gets answers that fit your codebase.",
    analogy:
      "A new teammate writes better code on day one if you hand them the right files and the team rules, not the whole repository.",
    visuals: [
      {
        type: "layers",
        title: "What to put in front of the assistant",
        layers: [
          { label: "Task and acceptance criteria", detail: "What to change and how to check it" },
          { label: "Relevant files", detail: "The few files the change touches" },
          { label: "Types and sample data", detail: "Shapes of inputs and outputs" },
          { label: "Conventions", detail: "Naming, style, tools in use" },
          { label: "Repository instructions", detail: "Saved rules read on every request" },
        ],
      },
    ],
    keyPoints: [
      "Attach the files that matter and leave out the rest. Extra files add noise and cost.",
      "Share type definitions and one or two real examples of the data.",
      "State conventions in plain words: the framework, the test tool, how files are named.",
      "Many assistants read a repository instructions file. GitHub Copilot uses .github/copilot-instructions.md. Check your tool's docs for its file name.",
      "Ask the assistant which files and instructions it used, and fix gaps if it missed one.",
    ],
    terms: [
      { term: "Context", meaning: "Everything the assistant can see for one request: your prompt, files and instructions." },
      { term: "Repository instructions", meaning: "A file in the repo with rules the assistant reads automatically." },
      { term: "Convention", meaning: "A team habit such as naming style or where tests live." },
      { term: "Scope", meaning: "The limit of what the assistant may change." },
      { term: "Context window", meaning: "The maximum amount of text a model can read at once." },
    ],
    example: {
      lang: "text",
      code: "Task: add a Learn more link to the CourseCard component.\n\nFiles: src/components/CourseCard.tsx, src/types/course.ts\nSample data: { slug: \"git-basics\", level: \"Beginner\" }\nRules: TypeScript, Tailwind classes only, no new packages.\nLink format: /courses/<slug>\nChange only CourseCard.tsx.",
      caption: "A prompt that names files, data and rules.",
    },
    pitfalls: [
      "Pasting the entire repository, which hides the important files in noise.",
      "Leaving conventions unwritten, then fixing the same style mistakes in every answer.",
      "Putting secrets or real customer data in repository instructions or attached files.",
    ],
    check: [
      { q: "Why not attach every file?", a: "Extra files add noise and cost, and the important details can get lost." },
      { q: "What is a repository instructions file for?", a: "It stores project rules the assistant reads on each request, so you do not repeat them." },
      { q: "How can you check what context was used?", a: "Ask the assistant to list the files and instructions it used, or look at the references your tool shows." },
    ],
  },
  "vibe-coding-orientation/git-small-change-loop": {
    summary:
      "Git records every change, so you can undo mistakes. For AI-assisted work, a safe loop is: look at the state of the repo, make a branch, read the assistant's plan, allow one small edit, then read the diff before you commit.",
    analogy:
      "A branch is a photocopy of your notes: scribble on the copy, check it, and only then merge it into the original.",
    visuals: [
      {
        type: "cycle",
        title: "The small-change loop",
        steps: [
          { label: "Read state", detail: "git status and git log --oneline" },
          { label: "Branch", detail: "git switch -c my-change" },
          { label: "Plan", detail: "Read the assistant's plan first" },
          { label: "One edit", detail: "Allow one bounded change" },
          { label: "Diff", detail: "git diff, then commit if good" },
        ],
      },
    ],
    keyPoints: [
      "git status shows what changed. Run it before you start and after each edit.",
      "git log --oneline lists recent commits in short form.",
      "git switch -c name creates a branch and moves onto it, so main stays untouched.",
      "Review the assistant's plan before it edits any file. A wrong plan is cheaper to fix than wrong code.",
      "git diff shows exact line changes. Read it before every commit.",
    ],
    terms: [
      { term: "Working tree", meaning: "The files on disk as they are right now." },
      { term: "Branch", meaning: "A separate line of commits where you can try changes safely." },
      { term: "Diff", meaning: "A listing of lines added and removed." },
      { term: "Commit", meaning: "A saved snapshot of your changes with a message." },
      { term: "Terminal", meaning: "A text window where you type commands such as cd and ls." },
    ],
    example: {
      lang: "bash",
      code: "pwd                      # where am I?\nls                       # what is here?\ngit status               # clean? any changes?\ngit log --oneline -5     # last five commits\ngit switch -c add-level-filter\n# ask the assistant for a plan, then one edit\ngit diff                 # read every changed line\ngit restore src/App.tsx  # undo a file if the edit is wrong",
      caption: "Needs Git installed and a folder that is a Git repository. git restore discards unsaved edits to that file, so use it only when you want them gone.",
    },
    pitfalls: [
      "Letting the assistant edit many files at once, which makes the diff too big to review.",
      "Committing without reading the diff, so stray changes slip in.",
      "Working directly on main, which leaves no easy way back.",
    ],
    check: [
      { q: "Why create a branch first?", a: "It keeps main safe, so you can throw the branch away if the change goes wrong." },
      { q: "Which command shows exactly which lines changed?", a: "git diff." },
      { q: "Why read the plan before any edit?", a: "A wrong plan is cheap to fix, while wrong code needs review and cleanup." },
    ],
  },
};

export default explainers;
