import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "coding-assistant-testing/assistant-test-strategy": {
    plain: [
      "Code from an assistant often works for the example it was shown and breaks on the next one. Tests are how you find out. A test strategy decides which tests to write and where, so you spend effort on the risks that matter.",
      "Start from the requirements. For each one, ask: what is the cheapest test that would prove it? A rule about rounding is a unit test. A route that validates input and saves data is an integration test. A user signing in and buying something is an end-to-end test.",
      "Then add the cases people forget. What if the input is empty, too long or the wrong type? What does the page show when there is no data yet? What happens when a signed-out user, or a user with the wrong role, calls the action?",
      "Every time you fix a bug, add a regression test first and watch it fail, then fix the code and watch it pass. In a Next.js project, Vitest is a good runner for unit and component tests.",
    ],
    deepDive: [
      {
        heading: "Map requirements to levels",
        body: "Write a small table: requirement on the left, test level on the right. Unit tests are fast and precise, so use them for logic. Integration tests check that parts agree with each other, such as a handler and its validation. End-to-end tests are slow, so keep them for the few flows that must never break.\n\nThe table also shows gaps. A requirement with no row has no proof. A row with three levels may be over-tested.",
        visual: {
          type: "compare",
          title: "Which level proves what",
          columns: [
            { title: "Unit", points: ["Pure functions and rules", "Runs in milliseconds", "Pinpoints the failing line", "Many of them"] },
            { title: "Integration", points: ["Handler plus validation", "Component plus hook", "Catches wiring mistakes", "Some of them"] },
            { title: "End-to-end", points: ["Real browser, real flow", "Slow and broader", "Proves the user outcome", "A handful"] },
          ],
        },
      },
      {
        heading: "Invalid input and empty states",
        body: "Assistants tend to cover the happy path they demonstrated. Ask yourself for each input: empty, missing, too long, wrong type, special characters, and the biggest allowed value. Add a test for the ones that can happen.\n\nEmpty states are the screens with no data: a new account, an empty search result, a failed fetch. They are real screens that real users see first, so give each one a test that checks the message or call to action.",
        bullets: ["Empty and missing values", "Too long and too large", "Wrong type or format", "No results yet", "Request fails"],
      },
      {
        heading: "Authorisation boundaries",
        body: "Authorisation decides who may do what. Test it on the server side, where the rule lives. Hiding a button in the page is not protection, because anyone can call the route directly.\n\nWrite at least three cases for each protected action: no user, a user without permission, and a user with permission. Also check that a user cannot reach another user's data by changing an id in the request.",
        visual: {
          type: "sequence",
          title: "Testing a protected route",
          actors: ["Test", "Route handler", "Auth check"],
          messages: [
            { from: 0, to: 1, label: "Request with no session" },
            { from: 1, to: 2, label: "Who is this?" },
            { from: 2, to: 1, label: "Nobody" },
            { from: 1, to: 0, label: "401, no data returned" },
            { from: 0, to: 1, label: "Request as a different user's id" },
            { from: 1, to: 0, label: "403 or 404, other user data hidden" },
          ],
        },
      },
      {
        heading: "Regression tests and Vitest in Next.js",
        body: "A regression test is a test for a bug you already hit. Write it so it fails on the broken code. Then fix the bug and see it pass. The test stays forever as a guard.\n\nTo set up Vitest in Next.js, the official guide installs vitest, @vitejs/plugin-react, jsdom, @testing-library/react, @testing-library/dom and vite-tsconfig-paths as dev dependencies, adds a vitest.config file and a test script. Vitest does not support async Server Components, so cover those with end-to-end tests.",
        bullets: ["Fail first, then fix", "One regression test per bug", "Install Vitest as dev dependencies", "Async Server Components need end-to-end tests"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Test cases for one feature: add to cart",
        root: "Add to cart",
        children: [
          { label: "Happy path", children: ["Item appears in cart", "Total updates"] },
          { label: "Invalid input", children: ["Quantity 0", "Quantity abc", "Quantity 10000"] },
          { label: "Empty states", children: ["Empty cart message"] },
          { label: "Authorisation", children: ["Signed out is refused", "Other user's cart hidden"] },
          { label: "Regression", children: ["Duplicate click adds once"] },
        ],
      },
    ],
    examples: [
      {
        title: "A requirements table and its tests",
        explanation: "Requirement: quantity must be a whole number from 1 to 99. Step 1: pick the unit level, since it is a pure rule. Step 2: write a happy case and three bad cases. Step 3: run the tests against the assistant's code. Step 4: if \"0\" passes validation, you have found a bug, so keep that test as a regression guard. Step 5: record the table in the pull request so the reviewer sees the coverage.",
        code: {
          lang: "ts",
          code:
            "import { describe, it, expect } from \"vitest\";\n" +
            "import { parseQuantity } from \"./parseQuantity\";\n" +
            "\n" +
            "describe(\"parseQuantity\", () => {\n" +
            "  it(\"accepts 1 to 99\", () => {\n" +
            "    expect(parseQuantity(\"1\")).toBe(1);\n" +
            "    expect(parseQuantity(\"99\")).toBe(99);\n" +
            "  });\n" +
            "  it.each([\"0\", \"100\", \"abc\", \"\", \"2.5\"])(\"rejects %s\", (v) => {\n" +
            "    expect(parseQuantity(v)).toBeNull();\n" +
            "  });\n" +
            "});",
        },
      },
      {
        title: "Setting up Vitest in a practice repo",
        explanation: "Prerequisites: a Next.js project and Node installed. Step 1: install the dev dependencies. Step 2: create vitest.config.mts with the React plugin, the tsconfig paths plugin and the jsdom environment. Step 3: add a test script to package.json. Step 4: write one tiny test and run it. Evidence: the runner prints one passing test. Rollback: npm uninstall the packages and delete the config file.",
        code: {
          lang: "bash",
          code:
            "npm install -D vitest @vitejs/plugin-react jsdom \\\n" +
            "  @testing-library/react @testing-library/dom vite-tsconfig-paths\n" +
            "# add to package.json scripts: \"test\": \"vitest\"\n" +
            "# vitest.config.mts: plugins [tsconfigPaths(), react()],\n" +
            "#   test: { environment: \"jsdom\" }\n" +
            "npm test -- --run",
        },
      },
    ],
    cheatSheet: [
      "Table each requirement against the cheapest level that proves it.",
      "Unit for logic, integration for wiring, end-to-end for the few critical flows.",
      "Test invalid input: empty, missing, too long, wrong type, boundary values.",
      "Test empty states: no data yet, no results, failed fetch.",
      "Test authorisation on the server: no user, wrong user, right user.",
      "One regression test per bug, written to fail before the fix.",
      "Vitest does not run async Server Components. Use end-to-end tests for them.",
    ],
    quiz: [
      {
        q: "Which level is the best fit for testing a price rounding rule?",
        options: ["End-to-end", "Manual only", "Unit", "None"],
        answer: 2,
        why: "A pure rule can be checked quickly and precisely at the unit level.",
      },
      {
        q: "Why is hiding a delete button not an authorisation test?",
        options: ["Buttons cannot be hidden", "Anyone can call the route directly, so the server must refuse", "Tests cannot see buttons", "Users never click buttons"],
        answer: 1,
        why: "Authorisation must be enforced where the action happens, on the server.",
      },
      {
        q: "What makes a good regression test?",
        options: ["It fails on the broken code and passes after the fix", "It is very long", "It tests every feature", "It passes both before and after"],
        answer: 0,
        why: "Failing first proves the test really detects the bug.",
      },
      {
        q: "Which is an empty state?",
        options: ["A function with no arguments", "An empty git commit", "A search that returns no results", "A blank test file"],
        answer: 2,
        why: "An empty state is what the user sees when there is no data yet or nothing matches.",
      },
      {
        q: "How should async Server Components in Next.js be tested?",
        options: ["With Vitest unit tests", "With end-to-end tests", "They need no tests", "With snapshot files only"],
        answer: 1,
        why: "The Next.js docs note that Vitest does not support async Server Components, so end-to-end tests cover them.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List five invalid inputs to test for a field that accepts an age from 0 to 120.",
        hint: "Think of boundaries, text, empty and decimals.",
        solution:
          "-1 (below range)\n" +
          "121 (above range)\n" +
          "\"abc\" (wrong type)\n" +
          "\"\" (empty)\n" +
          "30.5 (not a whole number)\n" +
          "Valid boundaries 0 and 120 should pass.",
      },
      {
        level: "medium",
        task: "Make a requirements table for a notes feature: create, list, delete. Choose a level for each and add one authorisation case.",
        hint: "Delete needs a not-the-owner case.",
        solution:
          "Create a note: integration (handler plus validation)\n" +
          "Reject empty title: unit (validator)\n" +
          "List my notes: integration\n" +
          "Empty list message: component test\n" +
          "Delete my note: integration\n" +
          "Delete another user's note is refused: integration (auth)\n" +
          "Sign in and create a note: end-to-end",
      },
      {
        level: "hard",
        task: "Write a regression test for this bug: submitting the form twice quickly creates two notes. Describe how you prove it fails first.",
        hint: "Use a fake save function and call submit twice.",
        solution:
          "it(\"saves once on double submit\", async () => {\n" +
          "  const save = vi.fn().mockResolvedValue({});\n" +
          "  const submit = makeSubmit(save);\n" +
          "  await Promise.all([submit(\"Hi\"), submit(\"Hi\")]);\n" +
          "  expect(save).toHaveBeenCalledTimes(1);\n" +
          "});\n" +
          "// Run on the broken code: expect 2 calls, test fails.\n" +
          "// Fix with an in-flight guard, rerun: test passes.",
      },
    ],
    faq: [
      { q: "Should the assistant write the tests?", a: "It can draft them, but you decide the cases from the requirements. Tests written only from its own code tend to repeat its mistakes." },
      { q: "How many tests are enough?", a: "Enough that every requirement and every risky case has a check. More tests that repeat the same proof add cost without safety." },
      { q: "What is the difference between Vitest and Playwright?", a: "Vitest runs fast unit and component tests in Node. Playwright drives a real browser for end-to-end flows. Most projects use both." },
    ],
  },
  "coding-assistant-testing/assistant-ui-verification": {
    plain: [
      "A page can pass every unit test and still be broken on a phone. Only a real browser shows what users see. Playwright is a free tool that controls real browsers from test code, so you can click, type and look at the result.",
      "Drive the actual flow: open the page, fill the form, press the button and check the visible result. Find elements the way a person would, by their role and label, such as the button named Submit. This also tells you if labels are missing.",
      "Then check what tests often skip. Can you do everything with only the keyboard? Is the focus ring visible? Does the layout work at 390 pixels wide, and in landscape? What does the page show while data loads, and when the request fails?",
      "Save screenshots as evidence and name each after the acceptance criterion it proves. In review, nobody has to take your word that it works.",
    ],
    deepDive: [
      {
        heading: "Driving the flow with Playwright",
        body: "Prerequisites: Node and a Next.js app that runs locally. Install Playwright with the init command, which also offers to download browsers. Browser downloads are large, so allow a few minutes. Start the app and write a test that follows the user flow.\n\nUse getByRole and getByLabel locators. Playwright waits for elements automatically, so you rarely need fixed sleeps. Playwright can start your dev server for you through the webServer option in its config.",
        bullets: ["npm init playwright@latest to set up", "getByRole and getByLabel for locators", "expect(...).toBeVisible() waits and retries", "webServer option starts the app"],
      },
      {
        heading: "Keyboard access and focus",
        body: "Many people do not use a mouse. Everything interactive must work with Tab, Shift+Tab, Enter and Space. Focus must be visible and move in a sensible order. Dialogs should hold focus while open and return it when closed.\n\nIn a test, press Tab and assert which element has focus. For broader checks, Playwright documents using the axe-core engine through @axe-core/playwright. It finds many accessibility problems automatically, but not all, so keep the manual keyboard pass as well.",
        visual: {
          type: "flow",
          title: "Keyboard pass through a form",
          steps: [
            { label: "Tab to Email", detail: "Focus ring visible" },
            { label: "Type value", detail: "Label read by screen readers" },
            { label: "Tab to Submit", detail: "Order matches visual order" },
            { label: "Press Enter", detail: "Form submits without a mouse" },
            { label: "Result message", detail: "Announced or visible, focus not lost" },
          ],
        },
      },
      {
        heading: "Mobile viewports and emulation",
        body: "Most visits to many sites come from phones. Playwright can set a viewport size or use a built-in device profile such as iPhone 13, which also sets touch and a user agent. Test at least 390 by 844 and a landscape size like 844 by 390, plus a desktop size.\n\nLook for horizontal scroll, text that is cut off, tap targets smaller than about 44 pixels, and menus that do not scroll when tall. A screenshot shows these problems far faster than reading CSS.",
        visual: {
          type: "compare",
          title: "Viewports to check",
          columns: [
            { title: "Phone portrait", points: ["390 by 844", "No horizontal scroll", "Tap targets large enough", "Menu scrolls if tall"] },
            { title: "Phone landscape", points: ["844 by 390", "Header does not fill the screen", "Dialogs reachable", "Content not clipped"] },
            { title: "Desktop", points: ["1280 wide or more", "Line length readable", "Focus ring visible", "Hover not required"] },
          ],
        },
      },
      {
        heading: "Loading, error states and evidence",
        body: "Real users have slow and failing connections. Playwright can intercept a request with page.route, then delay it or return an error. You can then assert that a loading message appears and that a clear error shows, with a way to retry.\n\nSave a screenshot for each criterion, for example evidence/ac3-error-mobile.png. Playwright also supports visual comparison with toHaveScreenshot, which stores a baseline image and fails when pixels change. Keep evidence files out of the main source unless your team wants them committed.",
        bullets: ["page.route to delay or fail a request", "Assert the loading text and the error text", "Name screenshots after criteria", "toHaveScreenshot for visual baselines"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Evidence map for one feature",
        root: "Subscribe form",
        children: [
          { label: "AC1 Works", children: ["ac1-desktop.png", "ac1-mobile.png"] },
          { label: "AC2 Keyboard", children: ["ac2-focus.png"] },
          { label: "AC3 Error state", children: ["ac3-error-mobile.png"] },
          { label: "AC4 Loading", children: ["ac4-loading.png"] },
        ],
      },
    ],
    examples: [
      {
        title: "A full check of an error state",
        explanation: "Criterion: when saving fails, the form shows a clear message and keeps the typed text. Step 1: open the page. Step 2: use page.route to make the save request return a 500. Step 3: fill and submit. Step 4: assert the error message is visible and the field still holds its value. Step 5: save a screenshot named after the criterion. Cleanup: the route override ends with the test.",
        code: {
          lang: "ts",
          code:
            "import { test, expect } from \"@playwright/test\";\n" +
            "\n" +
            "test(\"AC3 shows error and keeps text\", async ({ page }) => {\n" +
            "  await page.route(\"**/api/subscribe\", (r) => r.fulfill({ status: 500 }));\n" +
            "  await page.goto(\"http://localhost:3000/\");\n" +
            "  await page.getByLabel(\"Email\").fill(\"ada@example.com\");\n" +
            "  await page.getByRole(\"button\", { name: \"Subscribe\" }).click();\n" +
            "  await expect(page.getByRole(\"alert\")).toBeVisible();\n" +
            "  await expect(page.getByLabel(\"Email\")).toHaveValue(\"ada@example.com\");\n" +
            "  await page.screenshot({ path: \"evidence/ac3-error.png\" });\n" +
            "});",
        },
      },
      {
        title: "Testing a phone layout",
        explanation: "Criterion: at 390 pixels wide the page has no horizontal scroll. Step 1: set the viewport. Step 2: open the page. Step 3: compare the document width with the window width in the browser. Step 4: assert they are equal. Step 5: take a screenshot as evidence. If it fails, the screenshot shows which element overflows, which is the starting point for the fix.",
        code: {
          lang: "ts",
          code:
            "import { test, expect } from \"@playwright/test\";\n" +
            "\n" +
            "test.use({ viewport: { width: 390, height: 844 } });\n" +
            "\n" +
            "test(\"AC5 no horizontal scroll on phone\", async ({ page }) => {\n" +
            "  await page.goto(\"http://localhost:3000/\");\n" +
            "  const overflow = await page.evaluate(\n" +
            "    () => document.documentElement.scrollWidth > window.innerWidth\n" +
            "  );\n" +
            "  expect(overflow).toBe(false);\n" +
            "  await page.screenshot({ path: \"evidence/ac5-mobile.png\", fullPage: true });\n" +
            "});",
        },
      },
    ],
    cheatSheet: [
      "npm init playwright@latest sets up Playwright and the config file.",
      "Prefer getByRole and getByLabel over CSS selectors.",
      "Check Tab order, visible focus and Enter or Space on every control.",
      "Test 390 by 844, landscape 844 by 390, and a desktop width.",
      "Use page.route to delay or fail a request and check the message.",
      "Name screenshots after the acceptance criterion they prove.",
      "Automated accessibility checks find some issues, not all. Keep a manual pass.",
    ],
    quiz: [
      {
        q: "Why prefer getByRole and getByLabel locators?",
        options: ["They are shorter", "They match how users find elements and show missing labels", "They run faster in Node", "CSS selectors are banned"],
        answer: 1,
        why: "They follow the accessibility tree, so a missing label or wrong role makes the test fail too.",
      },
      {
        q: "How can a test check a failed save?",
        options: ["Turn off the network card", "Delete the database", "Wait until the server crashes", "Intercept the request with page.route and return an error"],
        answer: 3,
        why: "Route interception makes the failure predictable and repeatable.",
      },
      {
        q: "What does a passing automated accessibility scan prove?",
        options: ["That the page has no accessibility issues of any kind", "Only that the rules it checks did not fail, so manual checks are still needed", "That keyboard order is right", "That colours are good"],
        answer: 1,
        why: "Automated tools detect only part of the possible problems.",
      },
      {
        q: "Which viewport pair is a sensible phone check?",
        options: ["390 by 844 and 844 by 390", "1920 by 1080 only", "100 by 100", "The largest monitor you own"],
        answer: 0,
        why: "Portrait and landscape phone sizes catch most layout issues on small screens.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the keyboard checks for a login form with email, password and Sign in button.",
        hint: "Tab order, visible focus, Enter to submit.",
        solution:
          "1. Tab reaches Email, Password, Sign in in that order.\n" +
          "2. Focus ring is visible on each.\n" +
          "3. Enter in Password submits the form.\n" +
          "4. Error message is visible after a bad login.\n" +
          "5. Focus is not lost after the error appears.",
      },
      {
        level: "medium",
        task: "Write a Playwright test that checks a loading message appears while a slow request is pending.",
        hint: "Delay the route, then check the text before it resolves.",
        solution:
          "test(\"AC4 shows loading\", async ({ page }) => {\n" +
          "  await page.route(\"**/api/items\", async (r) => {\n" +
          "    await new Promise((x) => setTimeout(x, 1500));\n" +
          "    await r.fulfill({ json: [] });\n" +
          "  });\n" +
          "  await page.goto(\"http://localhost:3000/items\");\n" +
          "  await expect(page.getByText(\"Loading\")).toBeVisible();\n" +
          "});",
      },
      {
        level: "hard",
        task: "Design an evidence pack for a feature with four acceptance criteria, and say how a reviewer uses it.",
        hint: "Map each criterion to a test and to screenshots at two viewports.",
        solution:
          "evidence/ac1-works-desktop.png, ac1-works-mobile.png\n" +
          "evidence/ac2-keyboard-focus.png\n" +
          "evidence/ac3-error-mobile.png\n" +
          "evidence/ac4-loading-mobile.png\n" +
          "tests/ui.spec.ts: one test per criterion, name starts with AC number\n" +
          "PR table: criterion, test name, screenshot, pass or fail\n" +
          "Reviewer opens the table, spot-checks two screenshots, reruns npx playwright test.",
      },
    ],
    faq: [
      { q: "Do I need paid tools for browser testing?", a: "No. Playwright is free and open source. Browsers it downloads are free too, though the download is large." },
      { q: "Can the assistant just tell me the UI works?", a: "It cannot see your running page unless you give it screenshots or test output. Check in a real browser and keep the evidence." },
      { q: "Should every UI change get a Playwright test?", a: "Not every one. Cover the flows that must not break and the criteria of the current change, then take screenshots for the rest." },
      { q: "Is Playwright needed if I use Vitest?", a: "They solve different problems. Vitest checks logic and components quickly. Playwright checks the page in a real browser." },
    ],
  },
  "coding-assistant-testing/assistant-ci-review": {
    plain: [
      "Before anyone reviews a pull request, you should have already run the checks the project uses. Those are usually lint, a type check, the tests and a production build. Each one catches a different kind of problem, so passing one does not excuse skipping another.",
      "Run them from a clean install so a missing dependency cannot hide. Use the scripts in package.json rather than your own variants. If a check fails, fix it or say clearly in the pull request that it fails and why.",
      "Then read what the change added to the project. A new package is code you did not write and will now trust. Ask whether it is needed, still maintained and from the publisher you expect. Look at the lockfile diff for surprises.",
      "Finish with a short review: what changed, what you ran and its result, what you did not check, and any risks. A few honest lines beat a quick approval.",
    ],
    deepDive: [
      {
        heading: "The four local checks",
        body: "Lint finds style problems and common mistakes. A type check, often npx tsc --noEmit, finds type errors without producing output. Tests prove behaviour. The build proves the app compiles the way production will, and in Next.js it also catches some route and import errors.\n\nUse npm ci for a clean, exact install from the lockfile. It fails if package.json and the lockfile disagree, which is useful information. Script names differ per project, so read the scripts section of package.json.",
        bullets: ["npm ci: exact install from the lockfile", "Lint: style and common mistakes", "tsc --noEmit: type errors", "Tests, then the build"],
        visual: {
          type: "flow",
          title: "Order of checks, cheapest first",
          steps: [
            { label: "npm ci", detail: "Clean install" },
            { label: "Lint", detail: "Seconds" },
            { label: "Type check", detail: "Seconds to a minute" },
            { label: "Tests", detail: "Minutes" },
            { label: "Build", detail: "Minutes, closest to production" },
          ],
        },
      },
      {
        heading: "Inspecting new packages",
        body: "Diff package.json against the main branch. Every added line under dependencies is new code that runs in your app. Under devDependencies it runs on your machine and in CI.\n\nFor each new package, ask: is this needed, or does the platform already do it? Is it maintained? Does the name match the real project, since look-alike names are a known attack? What licence does it use? GitHub dependency review shows added packages, known vulnerabilities and licences in a pull request.",
        visual: {
          type: "compare",
          title: "Questions for a new dependency",
          columns: [
            { title: "Need", points: ["Does the platform already do this?", "Used in more than one place?", "Small enough to write ourselves?"] },
            { title: "Trust", points: ["Name matches the real project", "Recent releases and maintainers", "Known vulnerabilities checked"] },
            { title: "Fit", points: ["Licence allowed", "Size acceptable", "Works with our versions"] },
          ],
        },
      },
      {
        heading: "Reading lockfile changes",
        body: "package-lock.json records the exact version and source of every package, including indirect ones. A small package.json change can add dozens of lockfile lines, which is normal. Look for changes that do not match the story: many unrelated version bumps, packages that appear with no parent, or a different registry in the resolved field.\n\nUse git diff on the lockfile and scan the resolved URLs. If the lockfile changed but package.json did not, ask why. The assistant may have run an install or an update you did not request.",
        bullets: ["Resolved URLs should point to the expected registry", "Lockfile change without package.json change needs an explanation", "Unrelated version bumps are suspicious", "Commit the lockfile with the change that needs it"],
      },
      {
        heading: "A compact pull request review",
        body: "Write the review so someone else can trust it quickly. Say what the change does in one line. List the checks you ran with their results. List new packages and your decision. Note risks and what you did not test. End with approve, request changes or comment.\n\nGitHub pull request reviews let you comment on lines, then submit as approve, comment or request changes. Keep comments specific and actionable, and tie each to a line or a criterion.",
        visual: {
          type: "layers",
          title: "Shape of a compact review",
          layers: [
            { label: "Summary", detail: "One line on what changed" },
            { label: "Checks run", detail: "Lint, types, tests, build with results" },
            { label: "Packages and lockfile", detail: "Added packages and verdict" },
            { label: "Risks", detail: "What is untested or uncertain" },
            { label: "Decision", detail: "Approve, comment or request changes" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "From local checks to merge",
        actors: ["Author", "CI", "Reviewer"],
        messages: [
          { from: 0, to: 0, label: "Run lint, types, tests, build locally" },
          { from: 0, to: 1, label: "Push branch and open pull request" },
          { from: 1, to: 0, label: "Report check results" },
          { from: 0, to: 2, label: "Request review with notes" },
          { from: 2, to: 0, label: "Comments or approval" },
          { from: 0, to: 1, label: "Fix, push, checks run again" },
        ],
      },
    ],
    examples: [
      {
        title: "Auditing a change that added a package",
        explanation: "An assistant built a date picker and the diff shows a new package. Step 1: run npm ci and the four checks; all pass. Step 2: diff package.json and see one new dependency. Step 3: check the package name against its official repository and recent releases. Step 4: look at the lockfile diff for extra packages and resolved URLs. Step 5: ask whether the browser input type=date would do the job. Decide and write it in the review.",
        code: {
          lang: "bash",
          code:
            "npm ci && npm run lint && npx tsc --noEmit && npm test && npm run build\n" +
            "git diff --stat main...HEAD\n" +
            "git diff main...HEAD -- package.json\n" +
            "git diff main...HEAD -- package-lock.json | grep resolved | head -20\n" +
            "npm ls --depth=0",
        },
      },
      {
        title: "A compact review you can paste",
        explanation: "This review is short but tells the author and the next reader what was verified. Step 1: summary. Step 2: results of each check. Step 3: package decision. Step 4: gaps. Step 5: decision. Replace the details with your own results. It avoids vague phrases like looks good and states what remains unknown.",
        code: {
          lang: "text",
          code:
            "Summary: adds a character counter to NoteForm (2 files).\n" +
            "Checks: lint pass, tsc pass, tests 14/14, build pass.\n" +
            "Packages: none added. Lockfile unchanged.\n" +
            "Not checked: Safari, screen reader.\n" +
            "Risk: counter counts UTF-16 units, so some emoji count as 2.\n" +
            "Decision: approve with one comment on line 31.",
        },
      },
    ],
    cheatSheet: [
      "Run npm ci, then lint, npx tsc --noEmit, tests and the build.",
      "Use the project's own scripts. Check package.json for the names.",
      "git diff main...HEAD -- package.json shows added dependencies.",
      "Check each new package: needed, maintained, correct name, licence.",
      "Lockfile change without a package.json change needs an explanation.",
      "Resolved URLs in the lockfile should point at the expected registry.",
      "A review lists changes, checks run, packages, risks and a decision.",
    ],
    quiz: [
      {
        q: "Why run npm ci rather than npm install before checks?",
        options: ["It is faster only", "It installs the exact lockfile versions and fails if they disagree with package.json", "It updates all packages", "It deletes the lockfile"],
        answer: 1,
        why: "npm ci gives a clean, repeatable install that matches the lockfile.",
      },
      {
        q: "What does a production build catch that tests may not?",
        options: ["Spelling mistakes in comments", "Slow typing", "Wrong Git branch names", "Compile, import and route configuration errors"],
        answer: 3,
        why: "A build compiles the whole app the way production runs it.",
      },
      {
        q: "The lockfile changed but package.json did not. What should you do?",
        options: ["Ask why, since an install or update may have run without request", "Ignore it", "Delete the lockfile", "Approve at once"],
        answer: 0,
        why: "Unexplained dependency changes are a reason to look closer.",
      },
      {
        q: "Which review comment is most useful?",
        options: ["Looks good to me", "Please rewrite", "Checks pass; date-fns is new and the input type date would do, so please justify it", "Not sure"],
        answer: 2,
        why: "It states what was checked and gives a specific, actionable question.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the command sequence for the four local checks in a project with scripts named lint, test and build.",
        hint: "Start with a clean install and add the type check yourself.",
        solution:
          "npm ci\n" +
          "npm run lint\n" +
          "npx tsc --noEmit\n" +
          "npm test\n" +
          "npm run build",
      },
      {
        level: "medium",
        task: "A diff adds one dependency named left-padd. Describe three checks before accepting it.",
        hint: "Compare the name with a popular package and look at its release history.",
        solution:
          "1. Name check: it may be a typo-squat of a known package such as left-pad.\n" +
          "2. Need check: String.prototype.padStart already does this.\n" +
          "3. Trust check: publisher, recent releases, licence, vulnerability list.\n" +
          "Decision: reject and use padStart.",
      },
      {
        level: "hard",
        task: "Write a compact review for a pull request where tests fail in one file and the lockfile has 40 new lines but package.json is unchanged.",
        hint: "State the failing check, the lockfile question, and your decision.",
        solution:
          "Summary: adds search filter (3 files).\n" +
          "Checks: lint pass, tsc pass, tests 1 failing (search.test.ts), build not run.\n" +
          "Lockfile: 40 new lines with no package.json change. Please explain.\n" +
          "Not checked: build, browser behaviour.\n" +
          "Decision: request changes. Fix the test, revert or explain the lockfile.",
      },
    ],
    faq: [
      { q: "Do I need CI if I run checks locally?", a: "Yes. CI runs the same checks on a clean machine for everyone, so results do not depend on your setup." },
      { q: "Is a lockfile change always bad?", a: "No. Adding a package changes it, and it should be committed. The concern is a change you cannot explain." },
      { q: "How long should a review be?", a: "Short enough to read in a minute, with the checks you ran and any real risks. Length is not the goal." },
    ],
  },
};

export default extra;
