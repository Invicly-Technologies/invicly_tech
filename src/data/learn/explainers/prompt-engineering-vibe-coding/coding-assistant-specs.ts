import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "coding-assistant-specs/prompt-implementation-from-spec": {
    summary:
      "A coding assistant does its best work when you hand it a small, clear brief instead of a wish. The brief names the goal, the files it may touch, the conventions to follow and the checks that prove the result. You then reject anything outside that scope.",
    analogy:
      "It is like briefing a contractor: you say which room to paint, which colour, and that the furniture stays where it is, then you check the room before paying.",
    visuals: [
      {
        type: "layers",
        title: "Parts of a reusable implementation brief",
        layers: [
          { label: "Goal", detail: "One sentence: what should be true when this is done" },
          { label: "Scope", detail: "Files the assistant may edit, and files it must not touch" },
          { label: "Conventions", detail: "Naming, styling, error handling and test style to copy" },
          { label: "Acceptance tests", detail: "Observable results you can check without reading code" },
          { label: "Output rules", detail: "Minimal diff, no new packages, explain assumptions" },
        ],
      },
    ],
    keyPoints: [
      "Keep one brief template and fill it in for every task, so results are comparable.",
      "Name the exact files in scope. Anything else in the diff is a reason to reject it.",
      "Restate conventions in the brief, even if the repository already has them. The assistant may not have read them.",
      "Write acceptance tests as things you can see or run: a page shows text, a command exits with 0.",
    ],
    terms: [
      { term: "Brief", meaning: "A short, structured request that states goal, scope, conventions and checks." },
      { term: "Scope", meaning: "The list of files and behaviour the assistant is allowed to change." },
      { term: "Acceptance test", meaning: "A check you can observe that says the work is done." },
      { term: "Minimal change", meaning: "The smallest diff that meets the goal, with no extra cleanup." },
      { term: "Convention", meaning: "A habit the project already follows, such as naming or error handling." },
    ],
    example: {
      lang: "text",
      caption: "A reusable brief, filled in for a small feature.",
      code:
        "Goal: show a character counter under the notes field.\n" +
        "Files you may edit: src/components/NoteForm.tsx, src/components/NoteForm.test.tsx\n" +
        "Do not touch: any other file, package.json, lockfiles.\n" +
        "Conventions: TypeScript strict, named exports, Tailwind classes only.\n" +
        "Acceptance:\n" +
        "1. Typing 10 characters shows \"10 / 200\".\n" +
        "2. At 200 characters the counter text turns to the error colour.\n" +
        "3. npm run lint and npm test pass.\n" +
        "Output: minimal diff, no new dependencies. List assumptions first.",
    },
    pitfalls: [
      "Asking for a feature in one vague sentence and accepting whatever files change.",
      "Writing acceptance tests that only the assistant can judge, such as \"looks good\".",
      "Letting a small task grow into a refactor because the assistant offered one.",
    ],
    check: [
      { q: "Why name the files in scope?", a: "It limits the diff, makes review quick and gives you a clear rule for rejecting extra changes." },
      { q: "What makes an acceptance test good?", a: "You can observe it without reading code, for example a visible text or a command result." },
      { q: "What do you do with a change outside the scope?", a: "Reject it, restate the scope, and ask again. Do not merge it with a note to fix later." },
    ],
  },
  "coding-assistant-specs/prompt-debug-with-evidence": {
    summary:
      "Debugging with an assistant works when you give it facts, not feelings. Share the steps to reproduce the bug, the exact error output, and what you expected versus what happened. Ask for ranked guesses, test the top one with a tiny diagnostic, and only then change code.",
    analogy:
      "It is like describing a car noise to a mechanic: when it happens, how it sounds and what you already tried is far more useful than \"the car is broken\".",
    visuals: [
      {
        type: "flow",
        title: "Evidence-first debugging loop",
        steps: [
          { label: "Reproduce", detail: "Write numbered steps that trigger the bug every time" },
          { label: "Collect", detail: "Copy the error, logs and versions, with secrets removed" },
          { label: "Hypothesise", detail: "Ask for ranked causes and what would confirm each" },
          { label: "Diagnose", detail: "Add one log or test that separates the top two causes" },
          { label: "Fix and verify", detail: "Apply the smallest fix and rerun the reproduction" },
        ],
      },
    ],
    keyPoints: [
      "A bug you cannot reproduce cannot be verified as fixed. Write the steps first.",
      "Paste the real error text and the relevant log lines. Remove tokens, passwords and personal data.",
      "State expected and actual behaviour in one sentence each.",
      "Ask for hypotheses ranked by likelihood, each with a way to test it.",
      "Add the smallest diagnostic, then confirm the fix by rerunning the same steps.",
    ],
    terms: [
      { term: "Reproduction steps", meaning: "A numbered list that makes the bug appear on demand." },
      { term: "Hypothesis", meaning: "A guess about the cause that you can test." },
      { term: "Diagnostic", meaning: "A tiny addition, such as one log line, that shows what is really happening." },
      { term: "Stack trace", meaning: "The list of calls that led to an error, newest call first or last depending on the language." },
      { term: "git bisect", meaning: "A Git command that finds the commit that introduced a bug by binary search." },
    ],
    pitfalls: [
      "Pasting only \"it does not work\" and letting the assistant guess.",
      "Accepting a fix before rerunning the original reproduction steps.",
      "Sharing logs that contain tokens or customer data.",
    ],
    check: [
      { q: "Why ask for ranked hypotheses instead of a fix?", a: "A ranked list shows the reasoning and gives you a cheap test for each cause before any code changes." },
      { q: "What is a good diagnostic?", a: "The smallest change, such as one log line or one test, that tells two causes apart." },
      { q: "How do you know the bug is fixed?", a: "The same reproduction steps now give the expected result, and a regression test covers it." },
    ],
  },
  "coding-assistant-specs/prompt-refactor-and-review": {
    summary:
      "A refactor changes the shape of code without changing what it does. Before you ask an assistant to refactor, write down the behaviour that must stay the same and get tests around it. Afterwards, read the diff for correctness, extra complexity, accessibility and changes you did not ask for.",
    analogy:
      "It is like rearranging a kitchen: the meals you can cook must be the same afterwards, and you check every drawer to see nothing went missing.",
    visuals: [
      {
        type: "sequence",
        title: "Safe refactor with an assistant",
        actors: ["You", "Assistant", "Test suite"],
        messages: [
          { from: 0, to: 2, label: "Run tests on the current code (green baseline)" },
          { from: 0, to: 1, label: "Send invariants, test scope and API to keep" },
          { from: 1, to: 0, label: "Return a small refactor diff" },
          { from: 0, to: 2, label: "Rerun the same tests, unchanged" },
          { from: 2, to: 0, label: "Report pass or fail" },
          { from: 0, to: 1, label: "Ask for fixes or accept after reading the diff" },
        ],
      },
      {
        type: "compare",
        title: "What to check in generated code",
        columns: [
          { title: "Correct", points: ["Edge cases still handled", "Errors still surface", "Types still tight"] },
          { title: "Simple", points: ["No new abstraction for one use", "No extra dependency", "Fewer lines, not more"] },
          { title: "Inclusive and clean", points: ["Labels and focus kept", "No unrelated renames", "No deleted comments or tests"] },
        ],
      },
    ],
    keyPoints: [
      "Write invariants first: the behaviours, outputs and error cases that must not change.",
      "Fix the test scope before refactoring, and do not let the assistant edit the tests it is judged by.",
      "Keep public interfaces compatible: exported names, props, URLs and response shapes.",
      "Review for complexity and accessibility, not only whether it runs.",
      "Scan the whole diff for unintended changes such as renamed files or removed checks.",
    ],
    terms: [
      { term: "Refactor", meaning: "Changing code structure without changing its behaviour." },
      { term: "Invariant", meaning: "A behaviour that must stay true before and after the change." },
      { term: "Public interface", meaning: "What other code or users rely on, such as exported functions or props." },
      { term: "Unintended change", meaning: "A diff line that does something you did not ask for." },
      { term: "Accessibility", meaning: "Whether people using keyboards or screen readers can still use the result." },
    ],
    pitfalls: [
      "Letting the assistant rewrite the tests during the refactor, so green means nothing.",
      "Merging a large diff after skimming only the first file.",
      "Accepting a tidy-looking abstraction that adds complexity for one caller.",
    ],
    check: [
      { q: "What is an invariant?", a: "A behaviour that must be the same before and after the refactor, such as a function returning the same output for the same input." },
      { q: "Why fix the test scope first?", a: "Tests that stay unchanged are your proof that behaviour did not change." },
      { q: "Name two review checks beyond \"it runs\".", a: "Complexity added and accessibility kept, such as labels and keyboard focus, plus unintended changes in the diff." },
    ],
  },
};

export default explainers;
