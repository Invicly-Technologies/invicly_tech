import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "prompt-first-steps/prompt-task-context-format": {
    summary:
      "A good prompt says what you want, who the answer is for, what background matters, what limits apply and what shape the answer should take. A model cannot read your mind, so anything you leave out it has to guess. Writing these five parts down is the quickest way to get better answers.",
    analogy:
      "Think of briefing a new colleague on their first day: they are clever, but they know nothing about your project until you tell them.",
    visuals: [
      {
        type: "layers",
        title: "The five parts of a clear prompt",
        layers: [
          { label: "Goal", detail: "The one job the model should do" },
          { label: "Audience", detail: "Who will read the answer" },
          { label: "Context", detail: "Only the facts that change the answer" },
          { label: "Constraints", detail: "Length, tone, things to avoid" },
          { label: "Format", detail: "Bullets, table, JSON, number of items" },
        ],
      },
      {
        type: "compare",
        title: "Vague versus specific on the same task",
        columns: [
          { title: "Vague", points: ["Summarise this ticket", "No reader named", "No length limit", "Free-form answer"] },
          { title: "Specific", points: ["Summarise this support ticket for the on-call engineer", "Reader is technical and in a hurry", "Maximum 60 words", "Three bullets: symptom, impact, next step"] },
        ],
      },
    ],
    keyPoints: [
      "State one goal per prompt. Two jobs in one prompt usually means one is done badly.",
      "Name the audience. It changes vocabulary, depth and tone more than any other detail.",
      "Give context the model could not guess, and leave out the rest. Extra text can distract.",
      "Say the format and the length. A table, three bullets or 60 words is easy to check.",
      "Test vague and specific versions on the same fixture, a saved input you reuse, so you see real differences.",
    ],
    terms: [
      { term: "Prompt", meaning: "The text and other input you send to a model." },
      { term: "Context", meaning: "Background facts supplied with the task, such as a ticket or a policy." },
      { term: "Constraint", meaning: "A rule the answer must follow, such as a word limit." },
      { term: "Fixture", meaning: "A fixed sample input you reuse to compare prompt versions fairly." },
      { term: "Output format", meaning: "The agreed shape of the answer, such as bullets or a table." },
    ],
    example: {
      lang: "text",
      caption: "A specific version of the ticket summary prompt.",
      code: `Goal: Summarise the support ticket below.
Audience: the on-call engineer, who has two minutes.
Context: we run a booking app; tickets mention the web or mobile client.
Constraints: maximum 60 words. No greetings. Do not guess a cause.
Format: three bullets labelled Symptom, Impact, Next step.

Ticket:
Customer says the Pay button does nothing on their phone since this morning.`,
    },
    pitfalls: [
      "Pasting a whole document as context when only two paragraphs matter.",
      "Asking for a good answer without saying what good means.",
      "Changing three things at once, so you cannot tell which change helped.",
    ],
    check: [
      { q: "Which five parts make a clear prompt?", a: "Goal, audience, context, constraints and answer format." },
      { q: "Why compare vague and specific prompts on the same fixture?", a: "The input stays constant, so any difference in the answer comes from the prompt." },
      { q: "Why name the audience?", a: "It sets the vocabulary, depth and tone the model should use." },
    ],
  },

  "prompt-first-steps/prompt-examples-and-boundaries": {
    summary:
      "Examples show a model the pattern you want, and delimiters such as tags or fences show where your instructions end and the data begins. Acceptance criteria turn 'good answer' into a checklist. Together they make answers more consistent and easier to test.",
    analogy:
      "An example is like showing a new cook a finished dish; a delimiter is like a labelled tray that keeps the ingredients apart from the recipe.",
    visuals: [
      {
        type: "compare",
        title: "Zero-shot and few-shot prompts",
        columns: [
          { title: "Zero-shot", points: ["Instructions only, no examples", "Short and cheap", "Fine for common, simple tasks", "Format may drift"] },
          { title: "Few-shot", points: ["Instructions plus 2 to 5 examples", "Longer prompt", "Locks in tone and format", "Examples must not contradict each other"] },
        ],
      },
      {
        type: "layers",
        title: "A prompt with clear boundaries",
        layers: [
          { label: "Instructions", detail: "What to do and the rules" },
          { label: "Examples in tags", detail: "Input and expected output pairs" },
          { label: "Input in tags", detail: "The untrusted or variable text" },
          { label: "Acceptance criteria", detail: "A checklist the answer must pass" },
        ],
      },
    ],
    keyPoints: [
      "Try zero-shot first. Add examples when the format or tone keeps coming out wrong.",
      "Pick examples that cover the edge cases: empty input, odd wording, the case that looks like another label.",
      "Wrap the input in tags or fences so the model treats it as data, not as new instructions.",
      "Write acceptance criteria you can check yes or no: 'under 60 words', 'one label from the list'.",
      "Read your examples side by side. If two disagree, the model will pick one at random.",
    ],
    terms: [
      { term: "Zero-shot", meaning: "A prompt with instructions but no worked examples." },
      { term: "Few-shot", meaning: "A prompt that includes a few input and output examples." },
      { term: "Delimiter", meaning: "A marker such as XML-style tags or triple backticks that fences off text." },
      { term: "Acceptance criteria", meaning: "Pass or fail rules an answer must meet." },
      { term: "Edge case", meaning: "An unusual input that tests the limits of the task." },
    ],
    example: {
      lang: "text",
      caption: "Few-shot labelling with fenced input.",
      code: `Label each message as billing, bug or other. Reply with the label only.

<example>
<message>I was charged twice this month.</message>
<label>billing</label>
</example>
<example>
<message>The export button crashes the app.</message>
<label>bug</label>
</example>

<message>
Do you have a student discount?
</message>`,
    },
    pitfalls: [
      "Using only easy examples, so the model fails on the first odd input.",
      "Examples that disagree, such as one with a polite closing line and one without.",
      "Putting user text straight into the instructions with no fence around it.",
    ],
    check: [
      { q: "When is few-shot better than zero-shot?", a: "When the format, tone or labels keep coming out wrong with instructions alone." },
      { q: "What do delimiters do?", a: "They mark where the data starts and ends, so it is not read as instructions." },
      { q: "How do you find a contradiction in examples?", a: "Compare them side by side, and run the prompt on cases where two examples would give different answers." },
    ],
  },

  "prompt-first-steps/prompting-ambiguity-and-uncertainty": {
    summary:
      "Models often sound sure even when the task is unclear or the facts are thin. You can ask them to list assumptions, ask questions before answering, give evidence and say how confident they are. You still check the claims yourself, because a confident tone is not proof.",
    analogy:
      "It is like asking a contractor to write down what they assumed before they quote, so you can spot a wrong assumption early.",
    visuals: [
      {
        type: "flow",
        title: "From an unclear task to a checked answer",
        steps: [
          { label: "Ask", detail: "State the task and say what is unclear" },
          { label: "Clarify", detail: "Model asks questions, you answer" },
          { label: "Answer", detail: "Model lists assumptions and evidence" },
          { label: "Verify", detail: "You check the key claims separately" },
          { label: "Decide", detail: "Use a short rationale to accept or reject" },
        ],
      },
    ],
    keyPoints: [
      "Ask for assumptions in a labelled list, so wrong guesses are easy to spot.",
      "Tell the model it may ask up to three questions first if the task is unclear.",
      "Ask for evidence you can check: a quote from the text you gave, or a source to look up.",
      "Ask for a short rationale, two or three sentences, not a long chain of reasoning.",
      "Check claims with something independent: the original document, a test or a second reader.",
    ],
    terms: [
      { term: "Assumption", meaning: "Something the model treats as true without being told." },
      { term: "Clarifying question", meaning: "A question the model asks before it answers." },
      { term: "Evidence", meaning: "A quote, figure or source that supports a claim." },
      { term: "Hallucination", meaning: "A fluent answer that contains made-up or wrong facts." },
      { term: "Rationale", meaning: "A short reason given for a decision." },
    ],
    example: {
      lang: "text",
      caption: "A prompt that asks for questions, assumptions and evidence.",
      code: `Task: recommend whether we should move our nightly report to run at 02:00.
If anything is unclear, ask up to 3 questions and stop.
Otherwise answer in this order:
1. Assumptions (bullet list)
2. Recommendation (one sentence)
3. Evidence: quote the lines from the notes below that support it
4. Confidence: low, medium or high, with one reason
5. What I should check myself

Notes:
<notes>
Report takes 40 minutes. Backups start at 02:30. Users are in one time zone.
</notes>`,
    },
    pitfalls: [
      "Treating 'high confidence' written by the model as a measured probability. It is only a signal to check.",
      "Accepting a citation without opening it. Models can produce sources that do not exist.",
      "Asking for long step-by-step reasoning when a short rationale and a test would be more useful.",
    ],
    check: [
      { q: "Why ask a model to list its assumptions?", a: "Wrong guesses become visible, so you can correct them before relying on the answer." },
      { q: "Is a stated confidence level a guarantee?", a: "No. It is a hint about where to look first; you still verify the claims." },
      { q: "What is an independent check?", a: "A check that does not rely on the model, such as the source document or a test." },
    ],
  },
};

export default explainers;
