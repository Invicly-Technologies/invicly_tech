import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "applied-ai-automation/ai-automation-intake-triage": {
    summary:
      "Intake triage means a model reads each incoming service request, picks a category and says how sure it is. Confident cases go straight to the right queue. Uncertain ones go to a person. You then measure how often that works, so the numbers, not a feeling, tell you if it is good enough.",
    analogy: "It is like a mailroom clerk who sorts letters into trays but puts anything unclear on the supervisor's desk.",
    visuals: [
      {
        type: "flow",
        title: "Triage path for one request",
        steps: [
          { label: "Request arrives", detail: "Form or webhook, synthetic data only" },
          { label: "Text Classifier", detail: "Category plus a short reason" },
          { label: "Confidence check", detail: "Compare with your threshold" },
          { label: "Switch node", detail: "One output per category, plus fallback" },
          { label: "Queue or reviewer", detail: "Low confidence goes to a person" },
        ],
      },
    ],
    keyPoints: [
      "Build a small labelled set first (for example 40 synthetic requests with the right category written down).",
      "Route by category and by confidence. A fallback output catches anything that does not match.",
      "Uncertain cases going to a person is a feature, not a failure.",
      "Measure accuracy, the share sent to review, and minutes of review per case.",
    ],
    terms: [
      { term: "Labelled set", meaning: "Sample requests with the correct answer written next to each." },
      { term: "Confidence", meaning: "How sure the classifier is. A model's own score is a rough guide, so test it on your set." },
      { term: "Threshold", meaning: "The cut-off below which a case goes to a person." },
      { term: "Fallback output", meaning: "The Switch node branch used when no rule matches." },
      { term: "Review rate", meaning: "The share of cases a person has to look at." },
    ],
    pitfalls: [
      "Trusting the model's confidence without checking it against labelled cases.",
      "Testing on the same examples you used to write the prompt.",
      "Counting only accuracy and ignoring how long review takes.",
    ],
    check: [
      { q: "Why keep a labelled set?", a: "It lets you count right and wrong answers and compare changes fairly." },
      { q: "What should happen to a low-confidence request?", a: "It goes to a person through a review branch." },
      { q: "Which two numbers decide if triage saves time?", a: "The review rate and the minutes a review takes." },
    ],
  },
  "applied-ai-automation/ai-automation-document-processing": {
    summary:
      "Document processing turns messy text, such as an invoice, into named fields like supplier, date and total. n8n's Information Extractor node does the extraction. Your workflow then checks the result with plain arithmetic and sends only draft records to a review queue.",
    analogy: "The model fills in a form from a photocopy. A clerk adds up the lines before anyone signs.",
    visuals: [
      {
        type: "flow",
        title: "From invoice text to a reviewed draft",
        steps: [
          { label: "Synthetic invoice", detail: "Text from a made-up supplier" },
          { label: "Information Extractor", detail: "Fields defined by a schema" },
          { label: "Reconcile", detail: "Do the lines add up to the total?" },
          { label: "Flag gaps", detail: "Missing or mismatched fields" },
          { label: "Draft in review queue", detail: "A data table row, not a final record" },
        ],
      },
    ],
    keyPoints: [
      "Define the fields first: name, type and whether each is required.",
      "Never let the model do the sums. Add up line items in a Code or Edit Fields node and compare to the stated total.",
      "Record missing inputs as a clear reason, not an empty value.",
      "Write drafts to a review queue, for example an n8n data table, and let a person approve them.",
    ],
    terms: [
      { term: "Information Extractor", meaning: "An n8n AI node that pulls structured fields out of text." },
      { term: "Schema", meaning: "The list of fields and their types that you want back." },
      { term: "Reconciliation", meaning: "Checking that two sources of the same number agree." },
      { term: "Draft record", meaning: "A saved proposal that is not final until reviewed." },
      { term: "Data table", meaning: "n8n's built-in table for storing rows." },
    ],
    example: {
      lang: "javascript",
      caption: "Code node: compare line items with the stated total",
      code: "const inv = $input.first().json;\nconst sum = inv.lines.reduce((t, l) => t + l.qty * l.unitPrice, 0);\nconst ok = Math.abs(sum - inv.total) < 0.01;\nreturn [{ json: { ...inv, computed: sum, reconciled: ok } }];",
    },
    pitfalls: [
      "Letting a missing field default to zero, which hides a gap.",
      "Comparing money as floating-point numbers without a tolerance or whole cents.",
      "Writing straight to the accounting system instead of a draft queue.",
    ],
    check: [
      { q: "Who should add up the line items?", a: "Your workflow code, not the model." },
      { q: "What do you do when a required field is missing?", a: "Record the reason and send the draft to review." },
      { q: "Why queue drafts?", a: "A person can catch extraction errors before they become records." },
    ],
  },
  "applied-ai-automation/ai-automation-knowledge-digest": {
    summary:
      "A knowledge digest is a scheduled summary built only from documents you have approved. Every item in it carries a citation back to its source. The workflow skips items it already sent, shows a preview, and only posts to a destination someone approved.",
    analogy: "It is a weekly newsletter where an editor checks the sources and the mailing list before it goes out.",
    visuals: [
      {
        type: "flow",
        title: "Weekly digest run",
        steps: [
          { label: "Schedule Trigger", detail: "Weekly, with a set time zone" },
          { label: "Approved sources only", detail: "Filter by an approved flag" },
          { label: "Remove Duplicates", detail: "Skip items sent before" },
          { label: "Summarise with citations", detail: "Item text plus source link" },
          { label: "Preview and approve", detail: "Then send to the approved channel" },
        ],
      },
    ],
    keyPoints: [
      "The Schedule Trigger starts the run. Set the workflow time zone so it fires when you expect.",
      "Limit input to documents marked approved. Reject anything else before the model sees it.",
      "Every summary line needs a source reference. Drop lines without one.",
      "The Remove Duplicates node can skip items already processed in earlier executions.",
    ],
    terms: [
      { term: "Schedule Trigger", meaning: "A node that starts a workflow at set times, with intervals or a cron expression." },
      { term: "Citation", meaning: "A pointer to the exact source of a claim." },
      { term: "Deduplication", meaning: "Skipping items you have already handled." },
      { term: "Preview", meaning: "A draft digest someone reads before it is sent." },
      { term: "Destination approval", meaning: "A person confirming where the digest may be posted." },
    ],
    pitfalls: [
      "Summarising documents nobody approved, which leaks private material.",
      "Letting the model invent a source link. Add the link from your own data.",
      "Activating the schedule before the destination is approved.",
    ],
    check: [
      { q: "How do you stop the same item appearing twice?", a: "Use Remove Duplicates against previous executions." },
      { q: "Where should citation links come from?", a: "From your document data, not from the model's text." },
      { q: "Why preview first?", a: "Mistakes are cheaper to fix before sending." },
    ],
  },
  "applied-ai-automation/ai-automation-process-value": {
    summary:
      "Before you automate, measure. Time the manual process, estimate what each model run costs, count exceptions and reviews, then run a small controlled pilot. The result tells you which part to automate and which part to leave with people.",
    analogy: "It is like a taxi trial: you time a few real trips before deciding to buy a car.",
    visuals: [
      {
        type: "compare",
        title: "Manual baseline versus pilot",
        columns: [
          { title: "Manual baseline", points: ["Minutes per case, timed", "Error rate from a sample", "No model cost", "Staff time is the cost"] },
          { title: "Automated pilot", points: ["Model cost per run", "Review minutes on uncertain cases", "Exception rate counted", "Compare on the same cases"] },
        ],
      },
    ],
    keyPoints: [
      "Time the manual process on real, representative cases, not on the best day.",
      "Per-run cost is tokens in plus tokens out, multiplied by the provider's current price. Check the price page.",
      "Include reviews and exceptions in the saved-time sum. They are real work.",
      "n8n's insights view helps you see run counts and failures.",
    ],
    terms: [
      { term: "Baseline", meaning: "How the process performs today, before automation." },
      { term: "Exception", meaning: "A case the automation cannot finish on its own." },
      { term: "Pilot", meaning: "A small, time-boxed trial on a slice of real work." },
      { term: "Net time saved", meaning: "Manual time minus review time minus exception handling." },
    ],
    example: {
      lang: "text",
      caption: "Worked example with made-up numbers",
      code: "Manual: 6 min per request x 200 = 1200 min\nAutomated: 70% finish alone (0 min), 30% reviewed at 2 min\nReview time: 60 cases x 2 min = 120 min\nNet saved: 1200 - 120 = 1080 min (before model cost)",
    },
    pitfalls: [
      "Counting only the cases that worked and ignoring exceptions.",
      "Using last year's model price in the estimate.",
      "Automating everything because the average looks good, when one category is risky.",
    ],
    check: [
      { q: "Why measure a manual baseline?", a: "Without it you cannot say how much time was saved." },
      { q: "What belongs in the net saving?", a: "Review and exception time must be subtracted." },
      { q: "What does a pilot decide?", a: "Which cases to automate, review or leave manual." },
    ],
  },
};

export default explainers;
