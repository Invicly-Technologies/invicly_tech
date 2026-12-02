import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "coding-assistant-testing/assistant-test-strategy": {
    summary:
      "Generated code needs a test plan, because it can look right and still fail on odd input. Map each requirement to a unit, integration or end-to-end test, then add cases for invalid input, empty states and who is allowed to do what. Every bug you fix gets one regression test.",
    analogy:
      "It is like checking a new door: you try the key, a wrong key, a locked state and a stranger, not just the one happy walk-through.",
    visuals: [
      {
        type: "layers",
        title: "Test levels, fast and cheap at the bottom",
        layers: [
          { label: "End-to-end", detail: "A real browser walks a full user flow; few, slow, high value" },
          { label: "Integration", detail: "Several parts together, such as a route handler with its validation" },
          { label: "Unit", detail: "One function or component alone; many, fast, precise" },
        ],
      },
    ],
    keyPoints: [
      "Write a table of requirements and the level that proves each one.",
      "Cover invalid input, empty states and error paths, not only the happy path.",
      "Test authorisation: a signed-out or wrong-role user must be refused.",
      "Add one regression test for each bug, written so it fails before the fix.",
      "Vitest with React Testing Library covers unit and component tests in Next.js. Async Server Components are better tested end to end.",
    ],
    terms: [
      { term: "Unit test", meaning: "Checks one small piece of code in isolation." },
      { term: "Integration test", meaning: "Checks that several parts work together." },
      { term: "End-to-end test", meaning: "Drives the whole app like a user, usually in a browser." },
      { term: "Regression test", meaning: "A test added after a bug so it cannot return unnoticed." },
      { term: "Vitest", meaning: "A fast test runner that works well with TypeScript and Vite-based setups." },
    ],
    example: {
      lang: "ts",
      caption: "A Vitest unit test with a bad-input case.",
      code:
        "import { describe, it, expect } from \"vitest\";\n" +
        "import { parseQuantity } from \"./parseQuantity\";\n" +
        "\n" +
        "describe(\"parseQuantity\", () => {\n" +
        "  it(\"parses a valid number\", () => {\n" +
        "    expect(parseQuantity(\"3\")).toBe(3);\n" +
        "  });\n" +
        "  it(\"rejects text and empty input\", () => {\n" +
        "    expect(parseQuantity(\"abc\")).toBeNull();\n" +
        "    expect(parseQuantity(\"\")).toBeNull();\n" +
        "  });\n" +
        "});",
    },
    pitfalls: [
      "Asking the assistant to write tests from its own code, so the tests copy its mistakes.",
      "Testing only the happy path, because that is what the assistant demoed.",
      "Skipping the authorisation test because the UI hides the button.",
    ],
    check: [
      { q: "How do you choose a test level?", a: "Use the cheapest level that can prove the requirement: unit for logic, integration for parts working together, end to end for user flows." },
      { q: "What is a regression test?", a: "A test written for a fixed bug, ideally one that fails without the fix." },
      { q: "Why test authorisation on the server side?", a: "Hiding a button is not protection. The server must refuse the request itself." },
    ],
  },
  "coding-assistant-testing/assistant-ui-verification": {
    summary:
      "For UI changes, running the page in a real browser is the honest check. Use Playwright to drive the flow, check keyboard access, try phone-sized screens, force loading and error states, and save screenshots. Each piece of evidence should point back to one acceptance criterion.",
    analogy:
      "It is like test-driving a car on a real road instead of reading the spec sheet: you only learn how it behaves by using it.",
    visuals: [
      {
        type: "flow",
        title: "UI verification pass",
        steps: [
          { label: "Start app", detail: "Run the dev server or a production build locally" },
          { label: "Drive the flow", detail: "Playwright clicks, types and asserts visible results" },
          { label: "Keyboard", detail: "Tab through, check focus order and Enter or Space actions" },
          { label: "Viewports", detail: "Repeat at phone and desktop sizes" },
          { label: "Edge states", detail: "Slow response and failed request" },
          { label: "Evidence", detail: "Save screenshots named after each criterion" },
        ],
      },
    ],
    keyPoints: [
      "Locate elements by role and label, as a user would, not by fragile CSS classes.",
      "Check that every control works with the keyboard and that focus is visible.",
      "Test a narrow viewport such as 390 by 844 and a landscape phone, not just desktop.",
      "Cover loading and error states by delaying or failing network requests in the test.",
      "Save screenshots and name them after the acceptance criterion they show.",
    ],
    terms: [
      { term: "Playwright", meaning: "A tool that controls real browsers for testing." },
      { term: "Locator", meaning: "How a test finds an element, such as by role or label." },
      { term: "Viewport", meaning: "The visible size of the browser window, used to test mobile layouts." },
      { term: "Focus", meaning: "The element that receives keyboard input right now." },
      { term: "Evidence", meaning: "Screenshots or logs that show a criterion was met." },
    ],
    example: {
      lang: "ts",
      caption: "A Playwright test with keyboard use and a phone viewport.",
      code:
        "import { test, expect } from \"@playwright/test\";\n" +
        "\n" +
        "test.use({ viewport: { width: 390, height: 844 } });\n" +
        "\n" +
        "test(\"subscribe form works by keyboard\", async ({ page }) => {\n" +
        "  await page.goto(\"http://localhost:3000/\");\n" +
        "  await page.getByLabel(\"Email\").fill(\"ada@example.com\");\n" +
        "  await page.keyboard.press(\"Tab\");\n" +
        "  await page.keyboard.press(\"Enter\");\n" +
        "  await expect(page.getByText(\"Thanks\")).toBeVisible();\n" +
        "  await page.screenshot({ path: \"evidence/ac1-subscribe-mobile.png\" });\n" +
        "});",
    },
    pitfalls: [
      "Trusting that the assistant's description of the page matches what renders.",
      "Testing only at desktop width and finding horizontal scroll on phones later.",
      "Screenshots with no label, so nobody knows which criterion they prove.",
    ],
    check: [
      { q: "Why prefer role and label locators?", a: "They match how users find things, and they survive style changes that break class-based selectors." },
      { q: "How can a test cover an error state?", a: "Intercept the request and make it fail or respond slowly, then assert that the page shows the error or loading message." },
      { q: "What should a screenshot be named after?", a: "The acceptance criterion it demonstrates, so review can match evidence to requirement." },
    ],
  },
  "coding-assistant-testing/assistant-ci-review": {
    summary:
      "Before a pull request is reviewed, run the same checks the project runs: lint, type check, tests and the build. Then look at what the change added, especially new packages and lockfile edits. Finish with a short review that says what you checked and what you did not.",
    analogy:
      "It is like a pre-flight checklist: each item is quick, and skipping one is how small problems reach the air.",
    visuals: [
      {
        type: "flow",
        title: "Pre-review gate",
        steps: [
          { label: "Lint", detail: "Style and common mistakes" },
          { label: "Type check", detail: "tsc finds type errors without running code" },
          { label: "Tests", detail: "Unit, integration and end-to-end suites" },
          { label: "Build", detail: "Proves the app compiles for production" },
          { label: "Diff audit", detail: "Package and lockfile changes, unexpected files" },
        ],
      },
    ],
    keyPoints: [
      "Run lint, type check, tests and build from a clean install, using the project's own scripts.",
      "Check package.json for new dependencies. Ask whether each one is needed, maintained and trusted.",
      "Read the lockfile diff for surprises: many new packages, changed registries or unrelated version jumps.",
      "A compact review lists what changed, what you ran, what passed, and risks that remain.",
    ],
    terms: [
      { term: "Lockfile", meaning: "A file such as package-lock.json that pins the exact versions installed." },
      { term: "Dependency review", meaning: "A check of packages a change adds, including known vulnerabilities and licences." },
      { term: "Type check", meaning: "A compiler pass that finds type errors, often tsc with no output files." },
      { term: "Build", meaning: "The step that compiles the app the way production will run it." },
      { term: "Provenance", meaning: "Where a package came from and who publishes it." },
    ],
    example: {
      lang: "bash",
      caption: "Local gate commands and diff checks. Script names depend on your package.json.",
      code:
        "npm ci\n" +
        "npm run lint\n" +
        "npx tsc --noEmit\n" +
        "npm test\n" +
        "npm run build\n" +
        "git diff --stat main...HEAD\n" +
        "git diff main...HEAD -- package.json\n" +
        "git diff main...HEAD -- package-lock.json | head -80",
    },
    pitfalls: [
      "Reading only the source files and skipping package.json and the lockfile.",
      "Running tests with a stale install, so a missing dependency goes unnoticed.",
      "Writing \"LGTM\" with no note of what was actually run.",
    ],
    check: [
      { q: "Why read the lockfile diff?", a: "It shows exactly which packages and versions were added or changed, including ones the assistant added without saying so." },
      { q: "Why run the build as well as the tests?", a: "A build can fail on type, import or configuration errors that tests do not touch." },
      { q: "What belongs in a compact review?", a: "What changed, which checks ran and their results, new dependencies, and remaining risks." },
    ],
  },
};

export default explainers;
