import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "vibe-coding-capstone/vibe-capstone-spec": {
    summary:
      "The capstone has you ship a small notes feature with evidence. You start with no code at all: a feature brief, first prompt versions, an acceptance matrix, a baseline test plan and the first lines of a decision log.",
    analogy:
      "It is the blueprint and the inspection list written before the first brick, so you can tell later whether the house matches the plan.",
    visuals: [
      {
        type: "flow",
        title: "Capstone artefacts, in order",
        steps: [
          { label: "Feature brief", detail: "Goal, users, constraints, out of scope." },
          { label: "Prompt pack v1", detail: "Plan, implement, test and review prompts." },
          { label: "Acceptance matrix", detail: "Each behaviour tied to a check." },
          { label: "Baseline test plan", detail: "What to run before any change." },
          { label: "Decision log", detail: "Started now, filled as you go." },
        ],
      },
      {
        type: "compare",
        title: "Vague brief versus useful brief",
        columns: [
          { title: "Vague", points: ["Add notes to the app", "No limits given", "No definition of done", "Assistant guesses the rest"] },
          { title: "Useful", points: ["Signed-in user adds, edits and deletes text notes", "Max 2,000 characters, no HTML", "Each behaviour has a check", "Out of scope is written down"] },
        ],
      },
    ],
    keyPoints: [
      "Write the brief first: goal, user, constraints, non-goals and the stack you already use.",
      "Draft prompts as files in the repo with a role, context, task, constraints and expected output, so you can version them.",
      "An acceptance matrix lists every expected behaviour, the check that proves it and its status.",
      "Run the existing tests first to get a baseline. You cannot say you broke something if you never knew it passed.",
      "Start the decision log now: date, suggestion, accepted or revised, and why.",
    ],
    terms: [
      { term: "Feature brief", meaning: "A one-page description of what to build, for whom and within which limits." },
      { term: "Acceptance matrix", meaning: "A table of behaviours, the check for each and whether it passes." },
      { term: "Prompt pack", meaning: "A set of reusable, versioned prompt files for common tasks." },
      { term: "Baseline", meaning: "The test results before you change anything." },
      { term: "Decision log", meaning: "A dated record of assistant suggestions you accepted, revised or rejected." },
    ],
    example: {
      lang: "text",
      caption: "Two rows of an acceptance matrix.",
      code: "ID  Behaviour                         Check                    Status\nA1  Signed-in user can add a note     e2e: add-note.spec       todo\nA2  Empty note is rejected (400)      unit: validateNote       todo\nA3  Another user's note is not shown  api test: list-notes     todo",
    },
    pitfalls: [
      "Starting to code before the brief, then writing the brief to match what the assistant built.",
      "Writing acceptance rows that cannot be checked, such as 'works well'.",
      "Skipping the baseline run and later blaming the assistant for an older failing test.",
    ],
    check: [
      { q: "Why write the acceptance matrix before coding?", a: "So each behaviour has a defined check, and you judge the result against the plan, not against what got built." },
      { q: "What goes into the decision log?", a: "The suggestion, whether you accepted or revised it, and the reason." },
      { q: "Why record a test baseline?", a: "It shows which tests passed before your change, so new failures are clearly yours to investigate." },
    ],
  },
  "vibe-coding-capstone/vibe-capstone-implementation": {
    summary:
      "Now you build the feature in small reviewed steps. You keep every prompt that mattered, record one failure that made you write a better prompt, fix one real bug with a test and write notes on the diff.",
    analogy:
      "Think of a lab notebook: you do not only record what worked, you record what you tried, what went wrong and what you changed.",
    visuals: [
      {
        type: "cycle",
        title: "One small build loop",
        steps: [
          { label: "Prompt", detail: "Ask for one small change from the pack." },
          { label: "Review", detail: "Read the diff line by line." },
          { label: "Test", detail: "Run the checks tied to the matrix row." },
          { label: "Commit", detail: "One change, one message." },
          { label: "Log", detail: "Note the prompt and decision." },
        ],
      },
      {
        type: "sequence",
        title: "A failure that changed the next prompt",
        actors: ["You", "Assistant", "Tests"],
        messages: [
          { from: 0, to: 1, label: "Prompt v1: add note editing" },
          { from: 1, to: 0, label: "Diff that lets any user edit any note" },
          { from: 0, to: 2, label: "Run the ownership test" },
          { from: 2, to: 0, label: "Test fails" },
          { from: 0, to: 1, label: "Prompt v2: only the owner may edit, add test first" },
        ],
      },
    ],
    keyPoints: [
      "Keep each change small enough to review in a few minutes, and commit after each one.",
      "Store before-and-after versions of any prompt that you changed, with the reason.",
      "Log at least one real failure: what the assistant produced, how you saw it was wrong, and how the next prompt changed.",
      "Fix a real bug by writing a failing test first, then the fix, then rerunning the test.",
      "Write diff review notes that name the file, the concern and the evidence.",
    ],
    terms: [
      { term: "Small commit", meaning: "A change focused on one thing, easy to review and to revert." },
      { term: "Prompt iteration", meaning: "A new version of a prompt written after seeing the previous result." },
      { term: "Regression test", meaning: "A test that fails on the bug and passes after the fix." },
      { term: "Diff review", meaning: "Reading every changed line before accepting it." },
      { term: "Revert", meaning: "A new commit that undoes an earlier commit." },
    ],
    example: {
      lang: "text",
      caption: "A prompt change recorded in the log.",
      code: "Prompt v1: Add an edit endpoint for notes.\nResult: any signed-in user could edit any note.\nPrompt v2: Add PATCH /api/notes/:id. Only the note owner may edit.\n  Return 404 for other users. Write the failing test first.\nResult: test written, then passing. Accepted after review.",
    },
    pitfalls: [
      "Accepting a large generated change in one go, which makes review shallow.",
      "Only keeping the final prompt, so nobody can see what you learned.",
      "Fixing a bug without a test, so it can come back unseen.",
    ],
    check: [
      { q: "Why keep commits small?", a: "Small commits are easy to review, test and revert." },
      { q: "What must a recorded failure show?", a: "What went wrong, how you noticed, and how the next prompt changed." },
      { q: "How do you prove a bug fix?", a: "A test that failed before the fix and passes after it." },
    ],
  },
  "vibe-coding-capstone/vibe-capstone-release": {
    summary:
      "The last step is the release. You run tests and accessibility checks, open a pull request that carries the evidence, validate a preview or local release, demonstrate a rollback and tick the release checklist.",
    analogy:
      "It is the final inspection before handing over the keys, with proof attached and a spare key you have already tested.",
    visuals: [
      {
        type: "flow",
        title: "From finished code to a proven release",
        steps: [
          { label: "Run tests", detail: "Unit, integration and end-to-end." },
          { label: "Check accessibility", detail: "Automated scan plus keyboard check." },
          { label: "Open pull request", detail: "Attach outputs and the matrix." },
          { label: "Validate release", detail: "Local build or preview URL." },
          { label: "Demonstrate rollback", detail: "Revert and confirm the old behaviour." },
        ],
      },
      {
        type: "layers",
        title: "What the pull request holds",
        layers: [
          { label: "Summary", detail: "What changed and why, linked to the brief." },
          { label: "Acceptance matrix", detail: "Every row marked with its check result." },
          { label: "Test and accessibility output", detail: "Pasted or linked." },
          { label: "Decision log and diff notes", detail: "Accepted and revised suggestions." },
          { label: "Release and rollback checklist", detail: "Ticked with evidence." },
        ],
      },
    ],
    keyPoints: [
      "Run the full test suite and an accessibility check, for example Playwright with an axe scan, and add a quick keyboard-only pass because automation misses a lot.",
      "Put evidence in the pull request: test output, the filled acceptance matrix and screenshots where useful.",
      "Validate the release in a preview deployment or a local production build, not only in the dev server.",
      "Demonstrate the rollback with git revert and show the feature gone and the old behaviour back.",
      "Finish the checklist and add a closing note on what you would change next time.",
    ],
    terms: [
      { term: "Pull request", meaning: "A request to merge your branch, with a place to review and discuss the change." },
      { term: "Accessibility check", meaning: "Tests that look for problems such as missing labels or poor contrast." },
      { term: "Preview deployment", meaning: "A temporary running copy of the branch for testing before merge." },
      { term: "Release checklist", meaning: "A list of checks ticked with evidence before and after release." },
      { term: "Rollback demonstration", meaning: "Proof, by actually doing it, that you can return to the previous version." },
    ],
    pitfalls: [
      "Treating an automated accessibility scan as full proof. It finds only some problems, so test with the keyboard too.",
      "Pasting 'tests pass' without output. Evidence means the command and its result.",
      "Describing the rollback instead of running it.",
    ],
    check: [
      { q: "Why add a keyboard pass to the accessibility check?", a: "Automated scans catch only part of the issues, and keyboard use reveals focus and operability problems." },
      { q: "What proves the rollback works?", a: "Running git revert, rebuilding and showing the old behaviour back." },
      { q: "What belongs in the pull request?", a: "A summary, the acceptance matrix, test and accessibility output, the decision log and the checklist." },
    ],
  },
};

export default explainers;
