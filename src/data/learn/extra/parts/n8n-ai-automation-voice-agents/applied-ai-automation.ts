import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "applied-ai-automation/ai-automation-intake-triage": {
    plain: [
      "Imagine a shared inbox for a small repair business. Every day requests arrive: a leaking tap, a billing question, a complaint. Someone has to read each one and send it to the right person. Triage is that sorting step, and a model can do much of it.",
      "In n8n the Text Classifier node reads a message and picks one of the categories you define. You write each category with a short description, so the model knows what it means. You can also add a catch-all category for anything that fits nowhere.",
      "A model can be wrong, so you do not send everything automatically. You decide a rule: if the answer is clear, route it. If it is unclear, send it to a person. The Switch node then sends each request down the right path, and its fallback output catches whatever is left.",
      "To know if this works you need numbers. Build a small set of made-up requests where you already know the right category. Run them through the workflow and count how many were right, how many went to a person, and how long a person took. That is your evidence.",
    ],
    deepDive: [
      {
        heading: "Build the labelled set before the workflow",
        body: "Write 40 to 60 synthetic requests, never real customer messages. Give each one a correct category and include hard cases: two topics in one message, very short text, a request in the wrong place. Keep about a quarter of them aside as a test set you never use while tuning the prompt. Without that split you will fool yourself, because you will keep adjusting category descriptions until the same examples pass.",
        bullets: ["Synthetic text only, with example.com addresses", "Include ambiguous and off-topic cases", "Hold back a test set", "Store the set in a data table or a CSV"],
      },
      {
        heading: "Route by category and confidence",
        body: "The Text Classifier gives you the category, not a trusted probability. If you need a confidence signal, ask the model to return a short reason and a rating such as high, medium or low, then check that rating against your labelled set. A rating is only useful if low really does mean more mistakes. Send low ratings, the catch-all category and invalid output to a review queue. Everything else goes to the Switch node, which has one output per category and a fallback output.",
        visual: {
          type: "tree",
          title: "Where each request ends up",
          root: "Classified request",
          children: [
            { label: "Clear category", children: ["Billing queue", "Repairs queue", "Complaints queue"] },
            { label: "Unclear or low rating", children: ["Human review queue"] },
            { label: "Invalid output", children: ["Error branch and alert"] },
          ],
        },
      },
      {
        heading: "Measure what matters",
        body: "Four numbers are enough. Accuracy is the share of automatic routes that were right. Review rate is the share sent to a person. Review time is the average minutes for one review. Wrong-route rate is how often an automatic route was wrong, because that one hurts customers. A system that reviews 40 percent of cases but is nearly never wrong may beat one that reviews 5 percent and is wrong 10 percent of the time. Pick the threshold with the cost of each mistake in mind.",
        bullets: ["Accuracy of automatic routes", "Review rate", "Minutes per review", "Wrong-route rate"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Threshold trade-off",
        columns: [
          { title: "Strict threshold", points: ["More cases go to people", "Few wrong automatic routes", "Higher review time", "Safe while learning"] },
          { title: "Loose threshold", points: ["Fewer reviews", "More wrong routes", "Lower review time", "Needs strong test results"] },
        ],
      },
    ],
    examples: [
      {
        title: "Scoring the test set",
        explanation: "After running 50 labelled requests you export the results. A short Code node counts correct routes and reviews so you can compare two prompt versions on the same data.",
        code: {
          lang: "javascript",
          code: "const rows = $input.all().map(i => i.json);\nconst auto = rows.filter(r => r.route !== 'review');\nconst right = auto.filter(r => r.route === r.expected);\nreturn [{ json: {\n  total: rows.length,\n  reviewRate: 1 - auto.length / rows.length,\n  autoAccuracy: right.length / auto.length,\n} }];",
        },
      },
      {
        title: "A tricky request",
        explanation: "The message says: My invoice is wrong and the tap you fixed is leaking again. It has two topics. The classifier picks Billing with a low rating. The rule sends low ratings to review, a person splits it into two tickets, and you add this case to the labelled set so the next prompt change is tested against it.",
      },
    ],
    cheatSheet: [
      "Text Classifier: one category per label with a clear description",
      "Add a catch-all category for requests that fit nowhere",
      "Switch node: one output per category, plus a fallback",
      "Never tune on the same cases you test on",
      "Track accuracy, review rate, review minutes, wrong-route rate",
    ],
    quiz: [
      { q: "What is the main reason to build a labelled set?", options: ["To train the model from scratch", "To measure right and wrong routes fairly", "To avoid using the Switch node", "To make the workflow run faster"], answer: 1, why: "A labelled set gives you known answers to count against." },
      { q: "What should happen to a low-rated request?", options: ["Route it to the most common category", "Delete it", "Send it to a person for review", "Retry until the rating improves"], answer: 2, why: "Uncertain cases are exactly what a human review queue is for." },
      { q: "Which node catches requests that match no rule?", options: ["Switch fallback output", "Schedule Trigger", "Wait node", "Remove Duplicates"], answer: 0, why: "The Switch node can send unmatched items to a fallback output." },
      { q: "Which number shows how often automatic routing hurt customers?", options: ["Review rate", "Minutes per review", "Total requests", "Wrong-route rate"], answer: 3, why: "Wrong-route rate counts automatic routes that went to the wrong place." },
    ],
    practice: [
      { level: "easy", task: "Write 10 synthetic requests with a correct category for each. Use three categories.", hint: "Make two of them deliberately unclear.", solution: "Example rows:\nMy tap drips | repairs\nWhy was I charged twice? | billing\nStaff were rude | complaints\nHelp | unclear\nInclude at least two unclear rows so the review path is tested." },
      { level: "medium", task: "Build a workflow with a Text Classifier and a Switch node that sends each category to its own Set node.", hint: "Add a catch-all category and use the Switch fallback for it.", solution: "1. Manual Trigger with your 10 items.\n2. Text Classifier with three categories plus Other.\n3. Switch on the category field with four outputs.\n4. Each output goes to a Set node writing queue = name.\nRun it and check each item landed in the right queue." },
      { level: "hard", task: "Compute accuracy and review rate for two prompt versions on the same 40 cases and pick one.", hint: "Hold back 10 cases as a test set.", solution: "Run version A and B on the 30 tuning cases, adjust, then run both once on the 10 held-back cases.\nFor each, record reviewRate and autoAccuracy using the Code node.\nPick the version with fewer wrong automatic routes unless its review rate makes review too slow.\nWrite down the numbers and the choice." },
    ],
    faq: [
      { q: "Can I use rules instead of a model?", a: "Yes. If keywords are enough, a Switch node alone is cheaper and predictable. Use a model when wording varies a lot." },
      { q: "How many test cases are enough?", a: "Start with 40 to 60. More is better, but even a small honest set beats none." },
      { q: "Is the model's confidence a real probability?", a: "Not reliably. Treat it as a rough signal and check it on your own test set." },
    ],
  },
  "applied-ai-automation/ai-automation-document-processing": {
    plain: [
      "Many businesses receive invoices as PDFs or emails. Someone reads each one and types supplier, date and total into a system. That is slow and error-prone. A model can read the text and fill in those fields for you.",
      "In n8n, the Information Extractor node does this. You tell it the fields you want, such as invoice number, date, line items and total. You can describe them with attributes, a JSON example or a JSON schema. It returns the values as structured data.",
      "Do not trust the answer straight away. The model can misread a digit or skip a line. So your workflow checks the result: add up the line items yourself and compare with the stated total. If they differ, or a field is missing, mark the record as needing attention.",
      "The result goes into a review queue as a draft, for example a row in an n8n data table with a status. A person looks at the drafts and approves them. Nothing reaches your real accounting system until then.",
    ],
    deepDive: [
      {
        heading: "Define the fields before you extract",
        body: "Write down each field with a type, a short description and whether it is required. Supplier name is text and required. Invoice date is a date. Line items are a list with description, quantity and unit price. Total is a number. Clear descriptions help the model, and a schema gives your workflow a shape to check. Use synthetic invoices from made-up companies such as Fabrikam and Contoso so no real data is involved.",
        bullets: ["Name, type and required flag per field", "Dates in one format, such as 2026-03-05", "Money as numbers, not text with symbols", "Currency as a separate field"],
      },
      {
        heading: "Reconcile and record what is missing",
        body: "Reconciliation means checking two sources of the same number agree. Multiply quantity by unit price for each line, add them up, add tax if the invoice shows it, and compare with the total. Use a small tolerance, or work in whole cents, because decimals can differ by tiny amounts. If a required field is empty, write a reason such as missing invoice date. Do not fill in a guess. The reason helps the reviewer and later shows which fields fail most often.",
        visual: {
          type: "flow",
          title: "Decision after extraction",
          steps: [
            { label: "Fields present?", detail: "Required ones all filled" },
            { label: "Totals agree?", detail: "Lines plus tax equal total" },
            { label: "Both yes", detail: "Draft, status ready_for_review" },
            { label: "Any no", detail: "Draft, status needs_attention with reasons" },
          ],
        },
      },
      {
        heading: "Queue drafts, never final records",
        body: "Write each result to a data table or a database table with a status. The reviewer sees the extracted values next to the source text and can fix them. Only approved rows move on. This pattern is the same one you will use in the approvals module: a proposal first, an action later. Keep the original text and the model output so you can see afterwards where errors came from.",
        bullets: ["Status: ready_for_review or needs_attention", "Store source text, extracted fields and reasons", "Reviewer edits create the final version"],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What each layer is responsible for",
        layers: [
          { label: "Model", detail: "Reads text, proposes field values" },
          { label: "Workflow checks", detail: "Types, required fields, arithmetic" },
          { label: "Review queue", detail: "A person confirms or edits" },
          { label: "Downstream system", detail: "Receives only approved records" },
        ],
      },
    ],
    examples: [
      {
        title: "A synthetic invoice that does not add up",
        explanation: "Fabrikam Ltd sends an invoice with two lines: 2 x 10.00 and 1 x 15.00. The stated total is 40.00, but the lines add up to 35.00. The check flags the mismatch, the draft gets needs_attention with reason total mismatch, and the reviewer finds a third line the model missed.",
      },
      {
        title: "Checking with integer cents",
        explanation: "Convert money to whole cents before comparing, so rounding never causes a false alarm.",
        code: {
          lang: "javascript",
          code: "const d = $input.first().json;\nconst cents = n => Math.round(n * 100);\nconst sum = d.lines.reduce((t, l) => t + l.qty * cents(l.unitPrice), 0);\nconst reasons = [];\nif (!d.invoiceNumber) reasons.push('missing invoice number');\nif (sum !== cents(d.total)) reasons.push('total mismatch');\nreturn [{ json: { ...d, status: reasons.length ? 'needs_attention' : 'ready_for_review', reasons } }];",
        },
      },
    ],
    cheatSheet: [
      "Information Extractor: define fields by attributes, JSON example or JSON schema",
      "Always compute totals yourself, never trust the model's maths",
      "Missing field: record a reason, do not guess a value",
      "Compare money in whole cents",
      "Drafts go to a review queue first, such as an n8n data table",
    ],
    quiz: [
      { q: "Where should line items be added up?", options: ["In the workflow's own code", "Inside the model prompt only", "In the reviewer's head", "At the accounting system"], answer: 0, why: "Code is exact and repeatable, models can slip on arithmetic." },
      { q: "What should happen if the invoice date is missing?", options: ["Use today's date", "Leave it as zero", "Record a reason and flag the draft", "Delete the invoice"], answer: 2, why: "A recorded reason helps the reviewer and avoids a hidden guess." },
      { q: "Why keep the source text with the draft?", options: ["To save storage", "To let the model retrain", "To make the table wider", "So a reviewer can compare it with the extracted fields"], answer: 3, why: "The reviewer needs the original to verify the extraction." },
      { q: "Which is the safest destination for model output?", options: ["The live accounting system", "A draft queue with a status", "An email to the supplier", "The public website"], answer: 1, why: "Drafts let a person approve before anything final is written." },
    ],
    practice: [
      { level: "easy", task: "List the fields for a simple invoice with a type and required flag each.", hint: "Think supplier, number, date, lines, total.", solution: "supplier: text, required\ninvoiceNumber: text, required\ninvoiceDate: date (YYYY-MM-DD), required\nlines: list of {description, qty, unitPrice}, required\ntotal: number, required\ncurrency: text, optional" },
      { level: "medium", task: "Write a Code node that flags a record when the line items do not match the total.", hint: "Use whole cents.", solution: "const d = $input.first().json;\nconst c = n => Math.round(n * 100);\nconst sum = d.lines.reduce((t, l) => t + l.qty * c(l.unitPrice), 0);\nreturn [{ json: { ...d, reconciled: sum === c(d.total) } }];" },
      { level: "hard", task: "Build the workflow: Manual Trigger with 5 synthetic invoices, Information Extractor, Code check, then a data table insert with status and reasons. Include one broken invoice.", hint: "Use an If node on reconciled to set the status.", solution: "1. Manual Trigger with 5 items of invoice text.\n2. Information Extractor with the schema.\n3. Code node with the cents check and reasons list.\n4. Edit Fields sets status from reasons.length.\n5. Data table node inserts the row.\nEvidence: 4 rows ready_for_review, 1 needs_attention with reasons.\nCleanup: delete the test rows." },
    ],
    faq: [
      { q: "Can n8n read PDFs?", a: "n8n can extract text from PDF files with the Extract from File node. Scanned PDFs without a text layer need an OCR step first." },
      { q: "What if the model returns a wrong number?", a: "Your checks and the review queue are there for this. Treat every extraction as a proposal." },
      { q: "Can I use real invoices to learn?", a: "Use synthetic ones while you build. Real documents carry privacy and contract duties." },
    ],
  },
  "applied-ai-automation/ai-automation-knowledge-digest": {
    plain: [
      "A digest is a short summary sent on a schedule, such as every Monday morning. It might list new policy updates or support articles. A model can write the summary, but you must control what it reads and where the result goes.",
      "Start with the source. Only use documents that someone has marked as approved. Anything else, like drafts or private notes, must not reach the model. This keeps secrets out and keeps the digest trustworthy.",
      "Every item in the digest should say where it came from. A citation is a title and a link to the original. Add the link from your own document data. Do not ask the model to invent it, because models sometimes produce links that do not exist.",
      "Before sending, check two things. First, skip items you already sent last week. Second, show a preview to a person and confirm the destination, such as which channel or mailing list. Only then publish.",
    ],
    deepDive: [
      {
        heading: "Schedule and time zones",
        body: "The Schedule Trigger node starts a workflow on an interval or a cron expression. Set the workflow time zone in its settings, or a Monday 08:00 run may fire at the wrong local time. A schedule only runs when the workflow is active, so test with Execute workflow first. During build, keep it inactive and run it by hand. Activate only after the destination has been approved. Remember that a missed run, for example while n8n was down, is not automatically replayed.",
        bullets: ["Set the workflow time zone", "Test manually before activating", "Activate last", "Plan for missed runs"],
      },
      {
        heading: "Duplicate suppression",
        body: "If the same document stays in the source folder, next week's digest would repeat it. The Remove Duplicates node can compare items across executions: its option to remove items processed in previous executions remembers a value, such as a document id, and drops items it has seen. You can also store a last-sent date on each document in a data table and filter on it. Choose one method and keep the id stable. If the id changes when a document is edited, you may want it to count as new, so decide that on purpose.",
        visual: {
          type: "sequence",
          title: "How a digest run stays clean",
          actors: ["Schedule", "Workflow", "Reviewer"],
          messages: [
            { from: 0, to: 1, label: "Start Monday 08:00" },
            { from: 1, to: 1, label: "Keep approved items not sent before" },
            { from: 1, to: 1, label: "Summarise, attach source links" },
            { from: 1, to: 2, label: "Send preview" },
            { from: 2, to: 1, label: "Approve destination" },
            { from: 1, to: 1, label: "Publish and remember item ids" },
          ],
        },
      },
      {
        heading: "Citations you can trust",
        body: "Give the model each document as a numbered block with its title and id. Ask it to refer to the number in each bullet. Then, in code, replace each number with the real title and link from your data. If a bullet has no valid number, drop it. This way the model never writes a URL, and every line can be traced. Also tell the model to use only the text given, and to say so when nothing new was found rather than padding the digest.",
        bullets: ["Number each source block", "Replace numbers with real links in code", "Drop bullets without a valid source", "An empty week is a valid digest"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Two ways to remember what was sent",
        columns: [
          { title: "Remove Duplicates node", points: ["Built in, little setup", "Remembers values across runs", "Clear history option for tests", "Less visible than a table"] },
          { title: "Sent-date column in a table", points: ["Easy to inspect and edit", "Can resend one item on purpose", "Needs an update step", "Works across workflows"] },
        ],
      },
    ],
    examples: [
      {
        title: "Replacing source numbers with links",
        explanation: "The model writes bullets like: Leave policy changed [2]. A Code node swaps [2] for the title and URL from the original list, and drops any bullet whose number does not exist.",
        code: {
          lang: "javascript",
          code: "const docs = $('Approved docs').all().map(i => i.json);\nconst lines = $input.first().json.bullets;\nconst out = [];\nfor (const b of lines) {\n  const m = b.match(/\\[(\\d+)\\]/);\n  const d = m && docs[Number(m[1]) - 1];\n  if (d) out.push(b.replace(m[0], '(' + d.title + ': ' + d.url + ')'));\n}\nreturn [{ json: { digest: out.join('\\n') } }];",
        },
      },
      {
        title: "A quiet week",
        explanation: "Only two documents are approved and one was already sent. The digest has one item. The workflow shows the preview, the reviewer sees one cited line, and confirms the destination. Nothing is padded to look bigger.",
      },
    ],
    cheatSheet: [
      "Schedule Trigger: intervals or cron, with the workflow time zone set",
      "Inactive workflows do not run on schedule",
      "Remove Duplicates can drop items seen in previous executions",
      "Models cite by number, code adds real links",
      "Preview and approve the destination before activating",
    ],
    quiz: [
      { q: "Why add citation links in code?", options: ["It is faster than a model", "The model may invent URLs", "Links do not fit in prompts", "Citations are optional"], answer: 1, why: "Code uses real data, so links cannot be made up." },
      { q: "What does the Schedule Trigger need to run?", options: ["Only a cron expression", "A manual click each week", "An active workflow", "A webhook"], answer: 2, why: "Scheduled triggers only fire while the workflow is active." },
      { q: "Which sources should the digest read?", options: ["Everything in the shared drive", "Only documents marked approved", "Only the newest file", "Whatever the model finds online"], answer: 1, why: "Approved sources keep private or draft material out." },
      { q: "What do you do on a week with nothing new?", options: ["Repeat last week's items", "Ask the model to invent updates", "Cancel the workflow", "Send a short digest saying nothing is new, or skip sending"], answer: 3, why: "An honest empty digest is better than padding." },
    ],
    practice: [
      { level: "easy", task: "Write the cron expression for 08:00 every Monday, and say where the time zone is set.", hint: "Five fields: minute hour day month weekday.", solution: "0 8 * * 1\nThe time zone is in the workflow settings (the Timezone field)." },
      { level: "medium", task: "Build a workflow that reads a data table of documents, keeps rows where approved is true, and drops ids already seen using Remove Duplicates.", hint: "Use the option about previous executions.", solution: "1. Manual Trigger.\n2. Data table node: get rows.\n3. If node: approved is true.\n4. Remove Duplicates: items processed in previous executions, value = {{ $json.id }}.\nRun twice. The second run returns nothing.\nCleanup: clear the deduplication history." },
      { level: "hard", task: "Add summarising with numbered sources, replace numbers with links, preview by email to yourself, and a Wait step before the final post.", hint: "Use a Send and Wait for Response operation if your email node has one, or a Wait node with a webhook.", solution: "1. Build numbered blocks from approved docs.\n2. Basic LLM Chain or stub returns bullets with [n].\n3. Code node swaps [n] for links, drops bad ones.\n4. Send preview and wait for approval.\n5. On approve, post to the approved channel (use a test channel).\nEvidence: the posted digest has links for every line.\nRollback: delete the test post." },
    ],
    faq: [
      { q: "Can I use cron instead of intervals?", a: "Yes. The Schedule Trigger accepts a cron expression for exact times." },
      { q: "Will n8n catch up after downtime?", a: "Do not assume so. Plan for a missed run, for example by running the workflow manually." },
      { q: "Why not let the model search the web?", a: "Then you lose control of sources. This recipe is about approved documents only." },
    ],
  },
  "applied-ai-automation/ai-automation-process-value": {
    plain: [
      "Before building, ask a plain question: is this worth automating? The answer comes from numbers. How long does the work take people today, how much will each model run cost, and how often will a person still need to step in?",
      "Start with the manual baseline. Time ten to twenty real cases from start to finish. Include the boring parts, like finding the file or asking a question. Use the average and note the spread, because some cases take much longer.",
      "Next, estimate the model cost for one run. Models charge by tokens, which are small pieces of text. Count the tokens you send and receive, multiply by the current price from the provider's pricing page, and add a margin. For small tasks this is often a fraction of a cent, but check rather than assume.",
      "Finally, run a pilot. Run the automation on a small slice of real or realistic cases while people still do the rest. Count exceptions and reviews. Then choose a scope: automate the easy, common cases and leave risky ones with people.",
    ],
    deepDive: [
      {
        heading: "The net time saved formula",
        body: "Time saved is not manual minutes times the number of cases. People still review uncertain cases, fix exceptions and maintain the workflow. Net saving equals manual time for all cases, minus review time, minus exception time, minus upkeep. If a case type has a high exception rate, automating it may save nothing or cost time. Put the numbers in a small table for each case type, so scope decisions are about categories, not feelings.",
        bullets: ["Manual minutes x cases", "Minus review minutes", "Minus exception minutes", "Minus upkeep and monitoring"],
      },
      {
        heading: "Cost per run",
        body: "A run may call the model once or several times, for example classify, then extract, then summarise. Add up the tokens of each call. Prices differ for input and output tokens and change over time, so read the provider's pricing page on the day and record the date with your estimate. Include retries, because a failed run you repeat costs twice. Also count what n8n itself costs to host. Often review time dwarfs model cost, which is why measuring review minutes matters more than shaving tokens.",
        visual: {
          type: "layers",
          title: "Where the cost of one automated case comes from",
          layers: [
            { label: "Model calls", detail: "Tokens in and out, retries included" },
            { label: "Review", detail: "Minutes of a person on uncertain cases" },
            { label: "Exceptions", detail: "Cases that fail and are done by hand" },
            { label: "Hosting and upkeep", detail: "n8n, monitoring, prompt updates" },
          ],
        },
      },
      {
        heading: "Design the pilot",
        body: "Pick a fixed period, such as two weeks, and a fixed scope, such as one category. Run the automation in shadow mode first if you can: it makes proposals while people still do the work, and you compare the two. Record per case the time, whether it needed review, and whether it was right. At the end decide with a rule agreed in advance: for example, automate the category if net saving is above 30 percent and wrong-route rate is below 2 percent. Deciding the rule first stops you bending the result.",
        bullets: ["Fixed period and scope", "Shadow mode where possible", "Record per-case data", "Agree the decision rule first"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The pilot loop",
        steps: [
          { label: "Measure", detail: "Baseline and pilot numbers" },
          { label: "Decide scope", detail: "Automate, review or keep manual" },
          { label: "Run", detail: "A small controlled period" },
          { label: "Review results", detail: "Compare with the rule" },
        ],
      },
    ],
    examples: [
      {
        title: "Two case types, two decisions",
        explanation: "A pilot of 100 requests shows password resets take 4 minutes by hand and 5 percent need review at 2 minutes, a clear gain. Refund requests take 10 minutes by hand but 40 percent need review at 6 minutes, and wrong routes happened twice. You automate resets, keep refunds manual, and run a second pilot later with better examples.",
      },
      {
        title: "Quick cost estimate",
        explanation: "Use placeholders for prices and replace them with the current values.",
        code: {
          lang: "text",
          code: "tokensIn = 800, tokensOut = 150 per run\npriceIn = <input price per 1M tokens>\npriceOut = <output price per 1M tokens>\ncost = tokensIn/1e6*priceIn + tokensOut/1e6*priceOut\nmonthly = cost * runsPerMonth * 1.2   (20% margin for retries)\nRecord the price date next to the estimate.",
        },
      },
    ],
    cheatSheet: [
      "Time real cases by hand first: that is the baseline",
      "Net saving = manual time - review - exceptions - upkeep",
      "Model price changes, so record the date of your estimate",
      "Agree the scope decision rule before the pilot starts",
      "Automate common easy cases, keep risky ones manual",
    ],
    quiz: [
      { q: "What is a baseline?", options: ["A model setting", "The cost of hosting", "A cron expression", "How the process performs today by hand"], answer: 3, why: "The baseline is the starting point you compare the pilot against." },
      { q: "Which belongs in net time saved?", options: ["Only manual minutes", "Review and exception time subtracted", "Only token cost", "Model release dates"], answer: 1, why: "Review and exceptions are real work that reduces the saving." },
      { q: "Why decide the success rule before the pilot?", options: ["To avoid bending the result", "To make the pilot shorter", "To lower model cost", "To skip measurement"], answer: 0, why: "A rule agreed in advance stops you reading the numbers to suit a hope." },
      { q: "A category has a 40 percent exception rate. What is a sensible choice?", options: ["Automate it fully", "Hide the exceptions", "Keep it manual or improve it before automating", "Raise the model temperature"], answer: 2, why: "High exceptions often cancel out the saving." },
    ],
    practice: [
      { level: "easy", task: "Time five manual cases and compute the average minutes.", hint: "Use a stopwatch and include the search for the file.", solution: "Times: 4, 6, 5, 9, 4 minutes.\nSum = 28. Average = 28 / 5 = 5.6 minutes.\nNote the spread: 4 to 9." },
      { level: "medium", task: "Given 200 cases, 6 minutes manual, 30 percent reviewed at 2 minutes, compute the net saving ignoring upkeep.", hint: "Reviewed cases still cost review minutes.", solution: "Manual total = 200 x 6 = 1200 min.\nReviews = 60 x 2 = 120 min.\nNet saving = 1200 - 120 = 1080 min.\nThat is 90 percent of manual time, before model cost and exceptions." },
      { level: "hard", task: "Write a one-page pilot plan with scope, period, data to record per case and the decision rule.", hint: "Use two case types.", solution: "Scope: password resets and refunds, 100 cases each.\nPeriod: two weeks, shadow mode.\nRecord: minutes by hand, reviewed yes/no, correct yes/no.\nRule: automate a type if net saving > 30% and wrong rate < 2%.\nOtherwise keep it manual and retest after changes.\nOwner and date of review: <name>, <date>." },
    ],
    faq: [
      { q: "How big should a pilot be?", a: "Big enough to see the common cases and some exceptions. Around 100 cases per type is a reasonable start." },
      { q: "Does model cost usually decide it?", a: "Often not. Review and exception time are usually larger than token cost for small tasks." },
      { q: "Where can I see how many runs happened?", a: "n8n's insights view shows run counts and failures over time." },
    ],
  },
};

export default extra;
