import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "prompt-first-steps/prompt-task-context-format": {
    plain: [
      "A prompt is the message you send to an AI model. The model reads it and writes the most likely useful reply. It only knows what is in the prompt, plus what it learned in training. So if your message is short and vague, the model has to guess your goal, your reader and your preferred style.",
      "You can remove most of the guessing with five parts. The goal is the single job to do. The audience is who will read the result. The context is the background facts that matter. The constraints are the limits, such as a word count or things to avoid. The format is the shape of the answer, such as three bullets.",
      "You do not need all five every time. A quick question to a chat window can be short. But when you will reuse the prompt, or when a wrong answer would cost time, writing the five parts takes two minutes and saves many retries.",
      "The best way to see the value is to test it. Pick one fixed input, called a fixture. Run a vague prompt and a specific prompt on it. Put the two answers next to each other and ask which one you could use without editing.",
    ],
    deepDive: [
      {
        heading: "Goal and audience decide the answer",
        body: "The goal is a verb and an object: summarise this ticket, rewrite this paragraph, list the risks in this plan. If you cannot say it in one sentence, split the task. The audience then tunes the answer. The same ticket summary for an on-call engineer, a customer and a manager would use different words and details.\n\nName the reader's situation, not just their job title. 'An engineer with two minutes who must decide whether to wake someone' tells the model what to keep and what to drop. This one sentence often improves an answer more than a long list of style rules.",
        bullets: ["Goal: one verb and one object", "Audience: who reads it and what they must decide", "Split two jobs into two prompts", "State the reader's time or skill level"],
      },
      {
        heading: "Context: give less, but give the right facts",
        body: "Context is the information the model cannot guess: your product, the policy, the text to work on, earlier decisions. Models read all of it, and unrelated text can pull the answer off course. So pick the facts that change the answer.\n\nA useful test is to imagine a smart stranger doing the task. What would they need to ask you? Put those answers in. Things the model already knows, such as what an email is, can stay out. If the context is long, mark it clearly with tags, so the model can tell it apart from your instructions.",
        visual: {
          type: "flow",
          title: "Choosing context for a prompt",
          steps: [
            { label: "Imagine a stranger", detail: "Smart, but new to your project" },
            { label: "List their questions", detail: "What would they ask you first?" },
            { label: "Answer in the prompt", detail: "Only those facts" },
            { label: "Cut the rest", detail: "Remove text that does not change the answer" },
          ],
        },
      },
      {
        heading: "Constraints and format make answers checkable",
        body: "A constraint is a rule you can test. 'Short' is hard to test. 'At most 60 words' is easy. 'Professional' is fuzzy; 'no slang, no exclamation marks' is clear. State both what to do and what to avoid, but prefer the positive form when you can: 'write in plain sentences' works better than a long list of bans.\n\nFormat is the shape of the answer. If a person reads it, bullets or short headings help. If a program reads it, ask for a strict structure such as JSON, which later topics cover. Giving a small skeleton of the answer is often the clearest way to set the format.",
        bullets: ["Use numbers: words, items, sentences", "Name forbidden things explicitly", "Show a skeleton of the answer", "Match the format to who or what reads it"],
      },
      {
        heading: "Comparing prompts fairly",
        body: "To learn what works, change one thing at a time and keep the input fixed. Save the fixture, the prompt version and the answer. Read both answers against the same simple question: could I use this as it is?\n\nModels are not perfectly repeatable. The same prompt can give slightly different answers on different runs. For a first comparison, run each version two or three times. If a version only wins once, that is weak evidence. Later modules show how to measure this properly with evaluation fixtures.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Briefing a model step by step",
        actors: ["You", "Model"],
        messages: [
          { from: 0, to: 1, label: "Vague prompt on the fixture" },
          { from: 1, to: 0, label: "Generic answer" },
          { from: 0, to: 1, label: "Add audience, limit and format" },
          { from: 1, to: 0, label: "Focused, usable answer" },
        ],
      },
    ],
    examples: [
      {
        title: "Rewriting a vague prompt",
        explanation:
          "Start: 'Write something about our new feature.' Step 1: set the goal, announce the feature in one release note. Step 2: name the audience, existing customers who are not technical. Step 3: add context, the feature is CSV export of invoices. Step 4: add constraints, 80 words, no jargon, no exclamation marks. Step 5: set the format, a title line and two sentences. Run both prompts on the same feature notes and compare.",
        code: {
          lang: "text",
          code: `Goal: write one release note for the feature below.
Audience: existing customers, not technical.
Context: Fabrikam Billing now exports invoices as CSV.
Constraints: at most 80 words. No jargon. No exclamation marks.
Format: a title line, then two sentences.`,
        },
      },
      {
        title: "Same fixture, two versions",
        explanation:
          "You have one fixture: a pasted customer email asking for a refund. Version A says 'Reply to this email.' Version B names the audience (an upset customer), sets the tone (calm, direct), asks for 3 short paragraphs and tells the model not to promise a refund it cannot approve. Save both answers in a file named after the prompt version. Score each against a three-line checklist: tone, length, no false promise.",
      },
    ],
    cheatSheet: [
      "Five parts: goal, audience, context, constraints, format",
      "One prompt, one goal. Split tasks that have two jobs",
      "Make rules testable: numbers beat adjectives",
      "Give facts the model cannot guess, and cut the rest",
      "Compare versions on the same saved input",
      "Change one thing at a time between versions",
      "Run each version two or three times before you decide",
    ],
    quiz: [
      {
        q: "Which prompt part tells the model who will read the answer?",
        options: ["Constraints", "Audience", "Format", "Context"],
        answer: 1,
        why: "The audience names the reader, which sets vocabulary, depth and tone.",
      },
      {
        q: "Which constraint is easiest to check?",
        options: ["Keep it short", "Sound professional", "At most 60 words", "Make it nice"],
        answer: 2,
        why: "A word count is a number, so you can test it in seconds.",
      },
      {
        q: "Why use the same fixture for a vague and a specific prompt?",
        options: ["It lowers the cost", "It means differences come from the prompt, not the input", "It makes the model learn", "It removes the need for context"],
        answer: 1,
        why: "With the input held constant, a better answer must come from the prompt change.",
      },
      {
        q: "A prompt asks for a summary and a rewrite and a translation. What is the best fix?",
        options: ["Add more adjectives", "Make it longer", "Split it into separate prompts", "Remove the audience"],
        answer: 2,
        why: "One goal per prompt keeps each job clear and easier to check.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Take the prompt 'Explain Git.' and rewrite it with a goal, audience, a word limit and a format.",
        hint: "Pick a specific reader, such as a designer who has never used a terminal.",
        solution:
          "Goal: explain what Git is.\nAudience: a designer who has never used a terminal.\nConstraints: at most 100 words, no commands.\nFormat: two short paragraphs, then one real-life analogy.",
      },
      {
        level: "medium",
        task: "Save one fixture (a short customer email). Write a vague and a specific reply prompt, run both, and record the two answers with a three-item checklist.",
        hint: "Checklist items must be yes or no, such as 'under 100 words'.",
        solution:
          "fixture.txt: the customer email\nprompt-a.txt: Reply to this email.\nprompt-b.txt: audience, tone, 3 paragraphs, no promises\nresults.md: answer A, answer B, checklist ticks for each\nConclusion: B passed 3 of 3, A passed 1 of 3.",
      },
      {
        level: "hard",
        task: "Take a prompt that does three jobs and split it into three prompts. Explain what you gained.",
        hint: "Each new prompt gets its own goal, constraints and format.",
        solution:
          "Original: summarise, translate and suggest a reply.\nPrompt 1: summary, max 60 words.\nPrompt 2: translate the summary into Spanish, keep names.\nPrompt 3: draft a reply, 3 short paragraphs.\nGain: each output is checked alone, and a failure points to one prompt.",
      },
    ],
    faq: [
      { q: "How long should a prompt be?", a: "As long as it needs to be to remove guessing, and no longer. A short prompt is fine for a simple task. Long prompts need clear structure." },
      { q: "Do I need all five parts every time?", a: "No. Use them when the task matters, when you will reuse the prompt, or when a first try gives a poor answer." },
      { q: "Why does the same prompt give different answers?", a: "Models choose words with some randomness, so wording can change between runs. Clear constraints reduce the spread." },
    ],
  },

  "prompt-first-steps/prompt-examples-and-boundaries": {
    plain: [
      "Sometimes it is easier to show than to tell. A few-shot prompt includes a small number of examples: an input and the answer you want for it. The model follows the pattern. A zero-shot prompt has instructions only and no examples.",
      "Examples are powerful, so they need care. If your examples all look alike, the model learns that every input looks like that. If two examples disagree, for instance one ends with a thank-you line and one does not, the model may copy either.",
      "Your prompt usually also contains text you do not control, such as an email or a web page. Wrap it in delimiters, which are marks like XML-style tags or triple backticks. This shows the model where the data starts and stops. It also makes it harder for the data to be mistaken for your instructions.",
      "Finally, write acceptance criteria. These are yes or no rules for a good answer, such as 'one label from the list' or 'no more than 60 words'. They help you and the model know when the job is done.",
    ],
    deepDive: [
      {
        heading: "Zero-shot first, few-shot when needed",
        body: "Start with clear instructions and no examples. Modern models do well on common tasks like summarising or translating. If the answer has the wrong format, tone or label set, add examples.\n\nTwo to five examples is a common range. More examples cost tokens and can make the prompt rigid. Put examples in their own tags so the model can tell them apart from the real input. Use the same format in every example, and make the final input look exactly like the example inputs, with the answer left open.",
        bullets: ["Start zero-shot, add examples when output drifts", "Use two to five examples", "Wrap examples in their own tags", "Keep the layout identical across examples"],
      },
      {
        heading: "Choosing examples that cover the edges",
        body: "Pick examples to teach the hard parts, not the easy ones. For a label task with billing, bug and other, include a message that looks like billing but is a bug, one that is empty, and one that mixes two topics. Say in the prompt what to do with the mixed case.\n\nVary the examples on purpose: different lengths, different wording, different labels. If every example is a short polite message, the model may fail on a long angry one. Keep a note of why each example is there.",
        visual: {
          type: "tree",
          title: "Examples that cover a labelling task",
          root: "Example set",
          children: [
            { label: "Clear cases", children: ["Plain billing", "Plain bug"] },
            { label: "Look-alikes", children: ["Payment page crashes: bug, not billing"] },
            { label: "Odd inputs", children: ["Empty message", "Mixed topics", "Other language"] },
          ],
        },
      },
      {
        heading: "Delimiters keep data and instructions apart",
        body: "Tags such as a message tag with an opening and closing mark, or fenced blocks, mark exactly what the model should treat as data. Name the tags in your instructions: 'The text to label is inside the message tags.' Use clear, consistent names and nest them if the content has parts.\n\nDelimiters are not a security wall. A determined input can still try to give orders. They do make the structure clear and reduce accidents, and later modules cover untrusted content in more depth.",
      },
      {
        heading: "Acceptance criteria and testing the examples",
        body: "Acceptance criteria are a checklist of yes or no rules: the label is one of three; the reply is under 60 words; no personal data is repeated. Put them in the prompt and use the same list when you review answers.\n\nThen test your examples. Read them in pairs and ask: would these two ever give different answers for the same input? Look for gaps by writing three inputs that match none of your examples and see what the model does. Fix the examples or add a rule, then run again.",
        visual: {
          type: "flow",
          title: "Testing an example set",
          steps: [
            { label: "Write examples", detail: "Cover easy and hard cases" },
            { label: "Read in pairs", detail: "Look for contradictions" },
            { label: "Add unseen inputs", detail: "Find gaps" },
            { label: "Check criteria", detail: "Yes or no per rule" },
            { label: "Fix and rerun", detail: "One change at a time" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Where the same text can go",
        columns: [
          { title: "Mixed into instructions", points: ["Data looks like instructions", "Easy to misread", "Hard to reuse the prompt"] },
          { title: "Inside tags", points: ["Clear start and end", "Named in the instructions", "Template stays reusable"] },
        ],
      },
    ],
    examples: [
      {
        title: "Fixing a contradiction between examples",
        explanation:
          "A prompt labels messages as billing, bug or other. Example 1 labels 'The app charged me and crashed' as billing. Example 3 labels 'Checkout crashed when I paid' as bug. These two overlap. Step 1: spot the overlap by reading side by side. Step 2: decide the rule, for instance 'if the app crashes, label it bug, even if money is mentioned'. Step 3: write the rule in the instructions. Step 4: change example 1 to match, then rerun your test inputs.",
        code: {
          lang: "text",
          code: `Rules:
- If the app crashes or errors, label bug, even if money is mentioned.
- Questions about prices or invoices without an error are billing.
- Anything else is other.`,
        },
      },
      {
        title: "Acceptance criteria for a summary",
        explanation:
          "You ask for a summary of meeting notes. Write criteria first: at most 5 bullets, each under 20 words, every action item has an owner, no names that are not in the notes. After the model answers, tick each rule. If an item fails, add that rule to the prompt rather than only fixing this one answer, so the next run is better too.",
      },
    ],
    cheatSheet: [
      "Zero-shot: instructions only. Few-shot: instructions plus examples",
      "Start zero-shot. Add two to five examples if output drifts",
      "Cover look-alike and odd inputs, not only easy ones",
      "Wrap examples and input in tags and name them in the text",
      "Use the same layout in every example",
      "Write acceptance criteria as yes or no rules",
      "Read examples in pairs to find contradictions",
    ],
    quiz: [
      {
        q: "When should you add few-shot examples?",
        options: ["When format or labels keep coming out wrong", "Always, before testing", "Only for images", "Never, they reduce quality"],
        answer: 0,
        why: "Examples help most when instructions alone do not lock in the pattern you want.",
      },
      {
        q: "What is the main purpose of tags around the input text?",
        options: ["To make the prompt shorter", "To hide the data", "To speed up the model", "To mark where data starts and ends"],
        answer: 3,
        why: "Delimiters separate data from instructions and make the structure clear.",
      },
      {
        q: "Two examples give different labels for similar input. What is this called?",
        options: ["A fixture", "A delimiter", "A contradiction", "A constraint"],
        answer: 2,
        why: "Conflicting examples confuse the model, so you resolve them with a rule.",
      },
      {
        q: "Which is a good acceptance criterion?",
        options: ["The label is one of billing, bug or other", "The answer feels right", "The answer is impressive", "The model sounds happy"],
        answer: 0,
        why: "It is a yes or no check that anyone can apply the same way.",
      },
      {
        q: "Why include an empty input among your tests?",
        options: ["Models never see empty input", "It improves the examples", "It lowers the cost", "It exposes gaps in your instructions"],
        answer: 3,
        why: "Edge inputs show what the prompt does when it has no guidance.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a zero-shot prompt that labels a message as billing, bug or other. Then list two inputs that might confuse it.",
        hint: "Think of a message that mentions both a payment and an error.",
        solution:
          "Label the message in <message> tags as billing, bug or other. Reply with the label only.\nConfusing inputs:\n1. The app charged me and then crashed.\n2. (empty message)",
      },
      {
        level: "medium",
        task: "Turn your prompt into a few-shot prompt with three examples, using tags, and add one rule for the confusing case.",
        hint: "Include one look-alike example and state the rule in the instructions.",
        solution:
          "Rule: if the app crashes, label bug even if money is mentioned.\n<example><message>It charged me twice.</message><label>billing</label></example>\n<example><message>Pay button crashes.</message><label>bug</label></example>\n<example><message>Do you have a student price?</message><label>other</label></example>",
      },
      {
        level: "hard",
        task: "Create 8 test inputs for your few-shot prompt, including 3 that match no example. Run them, record results and fix one problem you find.",
        hint: "Keep a table: input, expected label, actual label, pass or fail.",
        solution:
          "Table columns: input | expected | actual | pass.\nUnseen inputs: a message in French, a thank-you note, a message with two issues.\nFound: the thank-you note was labelled bug.\nFix: add the rule 'thanks or praise is other' and rerun all 8.",
      },
    ],
    faq: [
      { q: "How many examples should I use?", a: "Two to five is common. Add one only when it teaches something the others do not." },
      { q: "Do delimiters stop prompt injection?", a: "No. They make structure clear and reduce mistakes, but they are not a complete defence against hostile text." },
      { q: "Can examples hurt?", a: "Yes. Models copy the pattern closely, so narrow or contradictory examples can limit or confuse the answers." },
    ],
  },

  "prompt-first-steps/prompting-ambiguity-and-uncertainty": {
    plain: [
      "A model is built to produce an answer, even when your request is unclear. It fills the gaps with guesses and often sounds sure. That can cause trouble: you do not see the guess, so you do not know to correct it.",
      "You can make the guesses visible. Ask the model to list its assumptions first. If the task could mean two different things, let it ask you a short question before it starts. This is like a colleague saying, 'Before I begin, do you mean the monthly or the weekly report?'",
      "You can also ask for evidence. If you gave the model a document, ask it to quote the lines that support each point. If you did not give a document, ask what you should look up to check. A model can state a source that does not exist, so open the source yourself.",
      "A short rationale and a stated confidence level are useful signals, but they are not proof. The final step is always an independent check, which means something other than the model: the original text, a test or a second person.",
    ],
    deepDive: [
      {
        heading: "Make assumptions visible",
        body: "Add a line such as: 'Before your answer, list any assumptions you made, as bullets.' Read the list quickly. A wrong assumption such as 'the report is for the US' is cheap to fix now and expensive to find later.\n\nYou can also give assumptions yourself: 'Assume all users are in one time zone.' Then the model does not need to guess. Short lists work best. If the list is long, the task is probably too open and should be narrowed.",
        bullets: ["Ask for assumptions before the answer", "Correct wrong ones and rerun", "State known assumptions yourself", "A long list means the task is too open"],
      },
      {
        heading: "Let the model ask questions",
        body: "Give permission explicitly: 'If the task is unclear, ask up to three questions and stop.' The limit prevents a long interview. Without permission, many models will just answer.\n\nGood clarifying questions are specific and change the result: which audience, which dataset, which deadline. If the model asks something you already answered, your prompt may have hidden that detail. When you answer, you can paste the questions and answers back into the prompt so the next run starts with them.",
        visual: {
          type: "sequence",
          title: "A short clarification exchange",
          actors: ["You", "Model"],
          messages: [
            { from: 0, to: 1, label: "Task plus: ask up to 3 questions if unclear" },
            { from: 1, to: 0, label: "Which time zone? Which audience?" },
            { from: 0, to: 1, label: "One time zone. Operations team." },
            { from: 1, to: 0, label: "Answer with assumptions listed" },
          ],
        },
      },
      {
        heading: "Evidence, rationale and confidence",
        body: "Ask the model to tie each claim to something you can check: a quoted line from the text you supplied, a figure from a table, a name of a document to look up. Quotes from your own text are the strongest, because you can search for them.\n\nA decision rationale of two or three sentences helps you judge the answer. Long reasoning is not required, and extra text can hide the point. A stated confidence of low, medium or high shows where to look first. It is a hint from the model, not a measured probability.",
      },
      {
        heading: "Independent checks",
        body: "An independent check does not depend on the model being right. Options include searching the source for the quoted line, running a test, comparing with a trusted number, or asking another person. Checking the same model's answer by asking the same model, 'Are you sure?', is weak.\n\nChoose the check by cost of being wrong. For a draft email, a quick read is enough. For a number that goes into a report, trace it to the source. Write down which claims you checked, so you know what is still unverified.",
        visual: {
          type: "compare",
          title: "Checks from weak to strong",
          columns: [
            { title: "Weak", points: ["Ask the same model if it is sure", "Trust a confident tone", "Accept a source name unseen"] },
            { title: "Stronger", points: ["Search the source for the quote", "Run a test or a calculation", "Have another person review", "Compare with a trusted number"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "What a careful answer contains",
        layers: [
          { label: "Questions asked first", detail: "Only if the task is unclear" },
          { label: "Assumptions", detail: "Listed so you can correct them" },
          { label: "Answer", detail: "Short and direct" },
          { label: "Evidence", detail: "Quotes or items to look up" },
          { label: "Confidence and next check", detail: "Where to verify" },
        ],
      },
    ],
    examples: [
      {
        title: "A scheduling recommendation with assumptions",
        explanation:
          "You ask whether to move a nightly job to 02:00. The prompt gives the notes, asks for assumptions, a recommendation, quoted evidence and confidence. The model answers: assumption, the job does not use the database during backups; recommendation, move it to 01:00 instead; evidence, a quote that backups start at 02:30 and the job takes 40 minutes. You notice the assumption about the database is wrong, correct it, and rerun. Without the list you would not have seen it.",
        code: {
          lang: "text",
          code: `Task: should the nightly report run at 02:00?
If unclear, ask up to 3 questions and stop.
Reply with: Assumptions, Recommendation, Evidence (quote the notes),
Confidence (low/medium/high and why), What I should check.`,
        },
      },
      {
        title: "Catching an invented source",
        explanation:
          "A model answers a question about a library setting and cites a documentation page. Step 1: open the page. Step 2: search for the claimed setting name. Step 3: it is not there, so the claim is unsupported. Step 4: go back to the prompt and ask the model to say 'not sure' when it cannot find support, and give it the real docs text as context. Step 5: rerun and quote-check again.",
      },
    ],
    cheatSheet: [
      "Ask for assumptions before the answer",
      "Allow at most three clarifying questions, then stop",
      "Prefer quotes from text you supplied as evidence",
      "A rationale of two or three sentences is enough",
      "Stated confidence is a hint, not a measurement",
      "Open sources yourself. Models can invent them",
      "Asking 'are you sure?' is not an independent check",
    ],
    quiz: [
      {
        q: "Why ask a model to list assumptions?",
        options: ["To make answers longer", "To avoid evidence", "To lower token cost", "To expose guesses you can correct"],
        answer: 3,
        why: "Visible assumptions let you fix wrong guesses early.",
      },
      {
        q: "Which is the strongest evidence for a claim about a document you supplied?",
        options: ["A quoted line you can search for", "A confident tone", "A long explanation", "A high confidence label"],
        answer: 0,
        why: "You can verify a quote directly against your own source.",
      },
      {
        q: "What does a stated confidence of high mean?",
        options: ["The answer is proven", "The model has checked a database", "It is a hint about where to check, not proof", "No review is needed"],
        answer: 2,
        why: "Models do not measure their own accuracy reliably, so confidence is only a signal.",
      },
      {
        q: "Which is an independent check?",
        options: ["Asking the model if it is sure", "Running a test or searching the source", "Rerunning the same prompt", "Asking for a longer answer"],
        answer: 1,
        why: "A check is independent only if it does not rely on the model being right.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add a line to any prompt that asks the model to list its assumptions first. Run it and note one assumption.",
        hint: "Ask for bullets under the heading Assumptions.",
        solution:
          "Before your answer, list your assumptions as bullets under 'Assumptions'.\nExample result: Assumption: the audience already knows what an API is.",
      },
      {
        level: "medium",
        task: "Write a prompt for an unclear task that lets the model ask up to two questions. Answer them and paste the answers into the prompt.",
        hint: "Include the words 'ask up to 2 questions and stop'.",
        solution:
          "Task: draft a status update.\nIf unclear, ask up to 2 questions and stop.\nModel asks: who reads it, what period?\nSecond run adds: Audience: finance team. Period: week 12.",
      },
      {
        level: "hard",
        task: "Give a model a short text (about 150 words). Ask for 3 claims with quotes. Verify each quote by search and mark it supported or not supported.",
        hint: "A quote that does not appear word for word is not supported.",
        solution:
          "Prompt: list 3 claims about the text. Quote the supporting line for each.\nCheck: search the text for each quote.\nTable: claim | quote | found? \nIf a quote is missing, add 'Use exact quotes only; write not found otherwise' and rerun.",
      },
    ],
    faq: [
      { q: "Does asking for step-by-step reasoning make answers correct?", a: "Not by itself. Reasoning can help on hard problems, but you still need an independent check, and a short rationale is often enough." },
      { q: "Why does the model sound confident when it is wrong?", a: "Models write fluent text whether or not the facts are right. Tone is not a measure of accuracy." },
      { q: "How many clarifying questions should I allow?", a: "Two or three. Enough to remove the main doubts without turning into an interview." },
    ],
  },
};

export default extra;
