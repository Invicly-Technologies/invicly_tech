import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "n8n-ai-building-blocks/n8n-ai-classify-and-summarise": {
    plain: [
      "Classifying means putting something in a box. For booking requests the boxes might be new booking, change, cancel, question and other. Summarising means shrinking a long message to one or two plain sentences. Both are jobs a language model does well, and n8n has nodes for them.",
      "The Text Classifier node takes a piece of text and sends the item out of the output that matches its category. You write each category name and a short description. The Information Extractor node returns named fields, such as a summary and an urgency, in a fixed shape. Each of these nodes needs a chat model node connected below it.",
      "Do not reach for a model first. If a request has a field called type, or the subject says cancel, a plain rule in a Switch node is free, instant and always gives the same answer. Add the model only for the messy rest.",
      "To test without cost, put a stub in place of the model: a node that returns a fixed category. Your routing can then be proved without a live model. Finally, make a small labelled set of synthetic requests and count how many each method gets right.",
    ],
    deepDive: [
      {
        heading: "Write routing rules first",
        body: "List what you already know. A structured form has a request type. A subject line may start with Cancel. A message from a known address may always be a change. Turn these into a Switch node with clear conditions and an explicit fallback output.\n\nThis gives you a baseline. If rules already place most requests correctly, a model only needs to handle the leftover cases, which cuts cost and variation. Write down the rule coverage as a number, for example 14 of 20 synthetic requests, so you can tell later whether the model really adds value.",
        bullets: ["Switch node for clear conditions", "Always add a fallback output", "Measure rule coverage on a labelled set", "Model handles only what rules leave"],
      },
      {
        heading: "The Text Classifier node",
        body: "Add the node, set the text to classify (an expression such as the message field) and add categories, each with a name and a description. The descriptions matter because the model reads them. Say what belongs and what does not.\n\nThe node connects to a chat model sub-node. In its options you can allow multiple categories, and choose what happens when nothing clearly matches: discard the item, or send it to an extra Other output. Use the Other output and connect it to review, so unclear requests are not lost.",
        bullets: ["Write specific category descriptions", "Keep categories few and distinct", "Send no-match items to a review branch", "Use a low temperature in the chat model for steadier answers"],
        visual: {
          type: "layers",
          title: "Parts of a classifier setup in n8n",
          layers: [
            { label: "Input text", detail: "The request message as an expression" },
            { label: "Text Classifier node", detail: "Categories and their descriptions" },
            { label: "Chat model sub-node", detail: "Model name, temperature, credential" },
            { label: "Category outputs", detail: "One output per category plus Other" },
          ],
        },
      },
      {
        heading: "Extract a short summary",
        body: "The Information Extractor returns fields you define. Give each a name, a type and a plain description, such as summary: one sentence, no names or phone numbers. You can describe the attributes in the node or give it a JSON example or schema.\n\nShort summaries help the person who reviews the request. They should be limited in length and avoid copying personal data that is not needed. Ask for fields that help routing too, such as urgency or preferred date, but check them afterwards, as the next topic explains.",
        bullets: ["Name each field and describe it", "Limit summary length in the description", "Avoid copying personal data into summaries", "Treat all output as untrusted until checked"],
      },
      {
        heading: "A deterministic stub and a comparison",
        body: "A stub is a node that returns a fixed answer in the same shape as the model node, for example a Code node that picks the category from a keyword or from a test field. Put it behind the same Switch. Then your tests, demos and CI-style checks need no model, cost nothing and never vary.\n\nTo compare, make 20 synthetic requests with the correct category written next to each. Run them through rules, the model node and the stub. Record correct counts and runtime. If the model beats rules by a small amount on cost-heavy volume, rules plus review may be the better design.",
        bullets: ["Same output shape as the model node", "Use it in tests and demos", "Run one labelled set through all three", "Record accuracy, time and cost together"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Example categories for booking requests",
        root: "Booking request",
        children: [
          { label: "new_booking", children: ["Wants a first appointment"] },
          { label: "change", children: ["Move or edit an existing booking"] },
          { label: "cancel", children: ["Cancel a booking"] },
          { label: "question", children: ["Needs an answer, no booking"] },
          { label: "other", children: ["Goes to a person"] },
        ],
      },
    ],
    examples: [
      {
        title: "A deterministic stub",
        explanation: "This Code node returns the same output shape as the classifier, based on keywords. Use it in tests so the Switch below it can be proved without a model.",
        code: {
          lang: "javascript",
          code: "return $input.all().map(item => {\n  const t = (item.json.message || \"\").toLowerCase();\n  let category = \"other\";\n  if (t.includes(\"cancel\")) category = \"cancel\";\n  else if (t.includes(\"move\") || t.includes(\"change\")) category = \"change\";\n  else if (t.includes(\"book\") || t.includes(\"appointment\")) category = \"new_booking\";\n  else if (t.includes(\"?\")) category = \"question\";\n  return { json: { ...item.json, category, source: \"stub\" } };\n});",
        },
      },
      {
        title: "A small labelled comparison",
        explanation: "Make 20 synthetic requests with an expected category. Run each method and fill a table like this. Numbers here are made up to show the layout.",
        code: {
          lang: "text",
          code: "method        correct  review  avg time\nrules only    14/20    6       5 ms\nstub          13/20    7       5 ms\nmodel node    18/20    2       1.2 s\nrules+model   19/20    1       0.5 s\nConclusion: rules first, model for the leftover.",
        },
      },
    ],
    cheatSheet: [
      "Rules first in a Switch; add a model only for what rules cannot place.",
      "Text Classifier: one output per category; set what happens on no clear match.",
      "Information Extractor returns named fields you describe or give as a schema.",
      "Both AI nodes need a chat model sub-node and a credential for it.",
      "Use only synthetic requests while practising.",
      "A stub returns the same output shape with no model call.",
      "Compare methods on one labelled set: accuracy, time, cost.",
    ],
    quiz: [
      {
        q: "Why write routing rules before adding a model?",
        options: ["Models cannot read text", "Rules are free and predictable, and may already cover most cases", "n8n requires rules before any AI node", "Rules are always more accurate than models"],
        answer: 1,
        why: "Rules give a baseline and reduce how much the model has to do.",
      },
      {
        q: "What does the Text Classifier node need connected to it?",
        options: ["A Webhook node", "A data table", "A Switch node", "A chat model sub-node"],
        answer: 3,
        why: "The node asks a connected chat model to choose the category.",
      },
      {
        q: "What is a deterministic stub for?",
        options: ["Running tests with no model and the same answer every time", "Making the model faster", "Encrypting credentials", "Storing the cursor"],
        answer: 0,
        why: "A stub returns fixed output in the real node's shape so routing can be tested cheaply.",
      },
      {
        q: "Where should requests with no clear category go?",
        options: ["Discarded silently", "To the booking path with a guess", "To a review branch via the Other output", "Back to the caller as an error"],
        answer: 2,
        why: "Unclear cases should be seen by a person instead of lost or guessed.",
      },
      {
        q: "How do you fairly compare rules, a model and a stub?",
        options: ["Try each on a different request", "Run the same labelled set through each and compare results", "Ask the model which is best", "Compare only their speed"],
        answer: 1,
        why: "Using one labelled set makes the counts comparable.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create five synthetic booking messages and write the correct category next to each in a table.",
        hint: "Include one unclear message such as 'Hello'.",
        solution: "1 'Can I book Friday 10:00?' -> new_booking\n2 'Please move my slot to Monday' -> change\n3 'Cancel my appointment' -> cancel\n4 'Do you open on Sundays?' -> question\n5 'Hello' -> other\nNo real names or emails are used.",
      },
      {
        level: "medium",
        task: "Build a Switch with rules and a fallback, then add the stub in front of it. Show all five messages reach the right branch.",
        hint: "The stub sets category; the Switch reads category.",
        solution: "Manual Trigger (five items) -> Code stub sets category\n-> Switch on {{ $json.category }}\n   new_booking / change / cancel / question / fallback\nEvidence: executions panel shows 1 item per branch.\nCleanup: none; no external calls.",
      },
      {
        level: "hard",
        task: "Replace the stub with a Text Classifier and a chat model in a lab. Add an Other output to review, run 20 labelled messages, and report accuracy against rules and the stub.",
        hint: "Use a free trial or a local model server for the chat model. Keep temperature low.",
        solution: "Webhook or Manual -> Text Classifier (5 categories + Other)\n   chat model sub-node: low temperature\n-> Switch / review branch\nRecord in a table: correct count, review count, run time.\nEvidence: counts for rules, stub and model.\nCleanup: delete the model credential, remove test data.\nNote: a paid provider key or local model is needed; design on paper if you have neither.",
      },
    ],
    faq: [
      { q: "Do I need a paid model to learn this?", a: "You need some chat model for the AI nodes. Use a free trial, a free tier or a local model server in a lab, and use a stub for everything that does not need a real model." },
      { q: "Which is better, Text Classifier or a plain prompt?", a: "The Text Classifier gives one output per category, which is handy for routing. A plain prompt with a parser gives more control over the output shape." },
      { q: "Can I send real customer messages to the model?", a: "Not while learning. Use synthetic text, and check your provider's data terms before using real data." },
      { q: "How many categories should I use?", a: "Keep them few and clearly different. Five or fewer is a good start." },
    ],
  },

  "n8n-ai-building-blocks/n8n-ai-output-validation": {
    plain: [
      "A model's reply is a suggestion, not a fact. It may leave out a field, use a category you never allowed, return a number outside the range, or politely refuse to answer. If your workflow trusts the reply blindly, a bad reply can send a booking to the wrong place.",
      "The fix is to describe the answer you want in a JSON Schema. A schema is a small description: these fields exist, this one is a string, this one must be one of these words, this one is a number between 0 and 1. In n8n a Structured Output Parser sub-node tells the model about the shape and checks the reply against it.",
      "Checking the shape is only the first step. A reply can have the right shape and still be wrong in meaning. So add checks of your own in the workflow: is the category on the allowed list, is the confidence at least your threshold, is the date in the future?",
      "Anything that fails goes to review, not to the booking path. That includes refusals, invalid fields and cases where the model is unsure. Review is cheap compared with a wrong booking. When a run fails, open the execution and read the exact reply to see why.",
    ],
    deepDive: [
      {
        heading: "Define the output with JSON Schema",
        body: "Write down the fields you need and no more: category, summary, confidence, and maybe needs_review. For each, give a type. For category use an enum, a fixed list of allowed words. For confidence give a minimum of 0 and a maximum of 1. Mark required fields. Set additional properties to false if you want extra fields rejected.\n\nA schema is also documentation. It tells the next person exactly what the workflow expects, and you can reuse the same schema in other tools, such as a Python service in the AI Engineering path.",
        bullets: ["Few fields, each with a type", "Enum for closed lists", "Minimum and maximum for numbers", "Required list for essential fields"],
        visual: {
          type: "layers",
          title: "Two kinds of check on a model reply",
          layers: [
            { label: "Shape", detail: "Valid JSON, required fields, right types (parser)" },
            { label: "Allowed values", detail: "Category in the list, number in range (your check)" },
            { label: "Meaning and policy", detail: "Not a refusal, not ambiguous, not unsafe (review)" },
          ],
        },
      },
      {
        heading: "Use the Structured Output Parser",
        body: "In nodes that support it, such as the Basic LLM Chain, the Information Extractor and the AI Agent, you can turn on the output parser and connect a Structured Output Parser sub-node. It accepts either an example JSON or a full JSON Schema. It adds format instructions to the prompt and parses the reply.\n\nIf the model's reply does not fit, the node fails. You can add an Auto-fixing Output Parser, which asks a model to repair the reply once, but that costs another call and still needs checking. Either way, set the node's error handling so a failure goes to review rather than stopping silently.",
        bullets: ["Give an example or a full JSON Schema", "Parsing failures are errors you can route", "Auto-fixing adds a call and may still fail", "Choose On Error: continue using error output"],
      },
      {
        heading: "Check allowed values and ranges",
        body: "After the model node, add an If or Code node that applies your own rules. Is category in the allowed list? Is confidence a number between 0 and 1 and at least 0.7? Is the requested start time in the future and inside opening hours?\n\nThese checks use code you control, so they behave the same every time. The threshold is a business choice. Start cautious, measure how many good answers go to review, and move the line only with evidence from a labelled set.",
        bullets: ["Same code, same answer every time", "Start with a cautious confidence line", "Check dates against real rules", "Record why each item failed"],
      },
      {
        heading: "Review for refusals and ambiguity",
        body: "Sometimes a model declines: it says it cannot help, or returns an empty category. Sometimes two categories are close, or the message mixes two requests. None of these should reach a write action.\n\nSend them to a review branch that records the original message, the model output and the reason. A person decides. Then look at the failed execution in n8n: the executions view shows the data that each node received and returned, so you can see whether the fault was the prompt, the schema or the input.",
        bullets: ["Review branch keeps message, output and reason", "Do not auto-retry refusals forever", "Look at the execution to find the cause", "Update the schema or prompt, then retest the set"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Good and bad outputs for the same request",
        columns: [
          { title: "Passes", points: ["category is cancel", "confidence 0.92", "summary is one sentence", "All required fields present"] },
          { title: "Goes to review", points: ["category is refund (not allowed)", "confidence 1.4 (out of range)", "Reply says 'I cannot help'", "Two close categories, low confidence"] },
        ],
      },
    ],
    examples: [
      {
        title: "A JSON Schema for a classification result",
        explanation: "Paste this into the Structured Output Parser (define using JSON Schema). Evidence: replies with another category or a missing summary fail the parser.",
        code: {
          lang: "json",
          code: "{\n  \"type\": \"object\",\n  \"properties\": {\n    \"category\": { \"type\": \"string\", \"enum\": [\"new_booking\", \"change\", \"cancel\", \"question\", \"other\"] },\n    \"summary\": { \"type\": \"string\", \"maxLength\": 200 },\n    \"confidence\": { \"type\": \"number\", \"minimum\": 0, \"maximum\": 1 }\n  },\n  \"required\": [\"category\", \"summary\", \"confidence\"],\n  \"additionalProperties\": false\n}",
        },
      },
      {
        title: "Gate before the branch",
        explanation: "This Code node adds a route field. Only items marked ok continue to the booking path; the rest go to review with a reason.",
        code: {
          lang: "javascript",
          code: "const allowed = [\"new_booking\", \"change\", \"cancel\", \"question\", \"other\"];\nreturn $input.all().map(({ json: j }) => {\n  let reason = null;\n  if (!j.output) reason = \"no output\";\n  else if (!allowed.includes(j.output.category)) reason = \"bad category\";\n  else if (typeof j.output.confidence !== \"number\") reason = \"bad confidence\";\n  else if (j.output.confidence < 0.7) reason = \"low confidence\";\n  return { json: { ...j, route: reason ? \"review\" : \"ok\", reason } };\n});",
        },
      },
    ],
    cheatSheet: [
      "Describe the reply with a JSON Schema: types, enum, min and max, required.",
      "Structured Output Parser makes the model follow the shape and parses the reply.",
      "A valid shape is not a valid meaning: check allowed values and ranges yourself.",
      "Auto-fixing Output Parser makes an extra model call to repair a bad reply.",
      "Refusals, invalid fields and ambiguity go to review, never to a write action.",
      "Set On Error to continue using the error output on AI nodes.",
      "Debug by opening the failed execution and reading each node's data.",
    ],
    quiz: [
      {
        q: "A reply is valid JSON with the right fields but the category is refund, which you never allowed. What catches it?",
        options: ["The Schedule Trigger", "A credential check", "The webhook authentication", "A value check against the allowed list, or an enum in the schema"],
        answer: 3,
        why: "Shape and meaning are different; an allowed-values check or enum rejects unknown categories.",
      },
      {
        q: "Where should a refusal from the model be sent?",
        options: ["The booking action", "A review branch", "The cursor table", "Back into the same model call forever"],
        answer: 1,
        why: "A refusal is not data; a person should look at it.",
      },
      {
        q: "What does the Structured Output Parser do?",
        options: ["Stores credentials", "Schedules the workflow", "Tells the model the shape and parses the reply against it", "Makes the model more accurate on every task"],
        answer: 2,
        why: "It adds format instructions and checks the reply against your example or schema.",
      },
      {
        q: "What is a sensible way to choose a confidence threshold?",
        options: ["Set it to 1 so nothing goes wrong", "Pick the same number as everyone else", "Leave it out", "Start cautious and adjust using results from a labelled set"],
        answer: 3,
        why: "Evidence from labelled examples shows how many good answers a threshold would send to review.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a JSON Schema for a reply with category (enum of three values) and confidence (0 to 1).",
        hint: "Use type object, properties, required.",
        solution: "{\n  \"type\": \"object\",\n  \"properties\": {\n    \"category\": { \"type\": \"string\", \"enum\": [\"new_booking\", \"cancel\", \"other\"] },\n    \"confidence\": { \"type\": \"number\", \"minimum\": 0, \"maximum\": 1 }\n  },\n  \"required\": [\"category\", \"confidence\"]\n}",
      },
      {
        level: "medium",
        task: "Test the gate with five hand-written replies: one good, one bad category, one missing output, one low confidence, one refusal text. Show the route each gets.",
        hint: "Use a Manual Trigger with a Code node that creates the five items.",
        solution: "Items: good(0.9) -> ok\nbad category 'refund' -> review: bad category\nno output -> review: no output\nconfidence 0.4 -> review: low confidence\nrefusal text in summary field with no category -> review: bad category\nEvidence: the route and reason columns in the output table.",
      },
      {
        level: "hard",
        task: "Connect a real model in a lab to the parser and the gate. Force failures (empty message, an off-topic message) and use the executions view to explain each.",
        hint: "Set On Error to continue using error output on the model node and send errors to review.",
        solution: "Webhook -> Basic LLM Chain (+ chat model, + Structured Output Parser)\n  On Error: continue using error output\n-> Code gate -> If route ok -> booking path (mock)\n   else -> review table row {message, output, reason}\nEvidence: for each forced failure, a row in the review table and a matching execution.\nCleanup: delete test rows and the model credential.\nNeeds a model key; use stubbed replies if you have none.",
      },
    ],
    faq: [
      { q: "Is JSON Schema hard to learn?", a: "The basics are easy: type, properties, enum, required, minimum and maximum. They cover most workflow needs." },
      { q: "Why not just trust the model?", a: "Models can leave out fields, invent values or refuse. A short check costs little and prevents wrong actions." },
      { q: "Should I retry an invalid reply?", a: "One retry or one auto-fix can help. After that, send it to review so cost and delay stay bounded." },
      { q: "Where do I see what the model returned?", a: "Open the execution in n8n and click the node. The panel shows the input and output items." },
    ],
  },

  "n8n-ai-building-blocks/n8n-native-agent-workflow": {
    plain: [
      "A direct model call is simple: you send a prompt, you get one answer. An agent is different. In n8n, the AI Agent node gives the model a set of tools. The model may decide to use a tool, read the result, and then decide again. It repeats until it has an answer or hits a limit.",
      "That loop is useful when the model needs facts it does not have, such as 'is Friday at 10:00 free?'. The agent can call a lookup tool, see the free slots and answer. A direct call would have to guess.",
      "But agents cost more. Each round is another model call, so there are more tokens and more waiting. They are also less predictable, because the model picks the steps. So keep the agent narrow. Give it one tool that only reads, so a mistake cannot change anything, and describe that tool clearly.",
      "Set limits. The agent has a maximum number of iterations, and the workflow has a timeout. Then run the same set of requests through a direct call and through the agent, and write down the time and token use of each. The numbers will show whether the agent earned its extra cost.",
    ],
    deepDive: [
      {
        heading: "When an agent is needed",
        body: "Ask one question: does the model need information that is not in the request? If you can fetch the data first with an ordinary node and put it in the prompt, do that. The workflow stays simple, cheap and easy to test.\n\nAn agent fits when the needed lookup depends on what the model reads, for example which date the customer meant. Even then, consider a fixed two-step design: classify, then look up with a normal node. Use an agent when the number of steps truly varies.",
        bullets: ["Fetch known data with normal nodes first", "Agents suit variable lookups", "Fixed steps are cheaper and easier to test", "Start with a direct call and add the agent only if it fails"],
        visual: {
          type: "tree",
          title: "Choosing a design",
          root: "Need a model answer",
          children: [
            { label: "All data is in the request", children: ["Direct model call"] },
            { label: "Data can be fetched first", children: ["Fetch node, then direct call"] },
            { label: "Which lookup depends on the model", children: ["Narrow agent, one read-only tool"] },
            { label: "Needs to change data", children: ["Agent proposes; person or code approves"] },
          ],
        },
      },
      {
        heading: "One read-only tool",
        body: "In n8n, tools are sub-nodes connected to the agent. A tool can be an HTTP Request tool, a database tool, a calculator, or a call to another n8n workflow. Pick one that only reads, such as a 'check availability' request to a mock calendar. Give it a short, plain name and description. The model reads that text to decide when to call it.\n\nUse a credential with read-only access too. Then even if the model is confused or a message tries to trick it, the worst outcome is a wrong answer, not a changed booking. Writes belong in a later, approved step.",
        bullets: ["One tool, a clear name, a clear description", "Read-only credential behind it", "No write tools in the agent", "Validate the final answer like any model output"],
      },
      {
        heading: "Limit iterations and time",
        body: "The AI Agent node has a Max Iterations option, which stops the loop after that many rounds. Lower it for a narrow job: if one lookup should be enough, three rounds is plenty. The workflow settings also have a timeout option so a stuck run ends.\n\nAlso keep the prompt short and the tool output small. A huge lookup result is sent back to the model and billed as tokens. Return only the fields the model needs, such as the next three free slots.",
        bullets: ["Set Max Iterations low", "Set a workflow timeout", "Return small tool results", "Handle the limit being reached as a review case"],
      },
      {
        heading: "Record latency and cost",
        body: "Run the same 10 synthetic requests through both designs. For each run note the duration from the executions view. For tokens, read the usage the model reports where your provider and the n8n log show it, or use your provider's usage page. Multiply by the price per token from the provider's current price list.\n\nPut the figures in a table: median time, tokens per run, cost per 1,000 runs, and how many answers were right. If the agent is only a little better but ten times the cost, keep the direct call or the fixed two-step design.",
        bullets: ["Same requests for both designs", "Note time, tokens and correctness", "Use the provider's current prices", "Decide by the table, not by feel"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The agent loop and where it stops",
        steps: [
          { label: "Think", detail: "Model reads the request and tool list" },
          { label: "Act", detail: "Call the read-only tool" },
          { label: "Observe", detail: "Read the tool result" },
          { label: "Stop or repeat", detail: "Answer, or stop at max iterations" },
        ],
      },
    ],
    examples: [
      {
        title: "Tool description the model can use",
        explanation: "This is the kind of name and description to give an HTTP Request tool. It says what the tool does, what to pass and what comes back. Clear text means fewer wrong calls.",
        code: {
          lang: "text",
          code: "Name: check_availability\nDescription: Look up free appointment slots for one date.\nInput: date in YYYY-MM-DD format.\nReturns: up to 5 free start times for that date, in\nthe business time zone. Read-only; it cannot book.\nURL: https://api.example.com/v1/slots?date={date}",
        },
      },
      {
        title: "Comparison table for the report",
        explanation: "Fill this in after running the same 10 synthetic requests through each design. The numbers are invented to show the layout.",
        code: {
          lang: "text",
          code: "design           median time  tokens/run  correct\ndirect call      0.9 s        450         6/10\nfetch + direct   1.4 s        520         9/10\nnarrow agent     4.8 s        2100        9/10\nPick: fetch + direct unless the lookup truly varies.",
        },
      },
    ],
    cheatSheet: [
      "Agent = model plus tools in a loop; direct call = one prompt, one answer.",
      "Fetch known data with normal nodes before reaching for an agent.",
      "Give the agent one read-only tool with a clear name and description.",
      "Set Max Iterations on the AI Agent node and a timeout in workflow settings.",
      "Return small tool results; every token is billed and slows the run.",
      "Measure time, tokens and correctness for both designs on the same requests.",
      "Writes belong after approval, outside the agent.",
    ],
    quiz: [
      {
        q: "Which request truly calls for an agent?",
        options: ["Summarise this message", "Pick one of five fixed categories", "Check whether the date the customer meant is free, where the lookup depends on reading the message", "Return today's date"],
        answer: 2,
        why: "An agent suits a lookup that depends on what the model reads; the others are single calls.",
      },
      {
        q: "Why give the agent a read-only tool?",
        options: ["Read-only tools are faster to build", "A wrong or manipulated decision cannot change data", "Agents cannot use write tools", "It removes the need for a prompt"],
        answer: 1,
        why: "Limiting power limits harm if the model is wrong or tricked.",
      },
      {
        q: "What does Max Iterations control?",
        options: ["How many requests the webhook accepts", "How long a credential lasts", "How many items are processed per hour", "How many tool-and-think rounds the agent may take"],
        answer: 3,
        why: "It stops the loop after a fixed number of rounds.",
      },
      {
        q: "Why compare cost with a direct call on the same requests?",
        options: ["To see whether the agent's extra time and tokens earn better answers", "To prove agents are always cheaper", "To avoid writing a prompt", "n8n requires it"],
        answer: 0,
        why: "Only the same inputs make the numbers comparable and show if the agent is worth it.",
      },
      {
        q: "What is a cheaper alternative when the lookup is always the same?",
        options: ["Give the agent ten tools", "Increase Max Iterations", "Fetch the data with a normal node, then make a direct call", "Skip validation"],
        answer: 2,
        why: "A fixed fetch then a single call is predictable, cheap and easy to test.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write the name and description for one read-only availability tool. Say what it cannot do.",
        hint: "Mention input format and that it cannot book.",
        solution: "Name: check_availability\nDescription: Returns up to 5 free slots for one date (YYYY-MM-DD).\nRead-only. It cannot create, change or cancel bookings.\nIf no date is given, ask the caller for one.",
      },
      {
        level: "medium",
        task: "Design (on paper) the same task as a fixed two-step workflow with no agent. List the nodes in order.",
        hint: "Extract the date first, then call the lookup, then build the reply.",
        solution: "Webhook\n-> Information Extractor: date, service\n-> Code: validate date\n-> HTTP Request: slots for date (read-only credential)\n-> Basic LLM Chain: write a reply from the slots\n-> Respond to Webhook.\nNo loop, so cost and time are predictable.",
      },
      {
        level: "hard",
        task: "In a lab, build the narrow agent with a mock availability API, set Max Iterations to 3 and a workflow timeout, run 10 requests and fill in the comparison table against a direct call.",
        hint: "Use a local mock server or a static JSON endpoint at example.com. Note times from the executions view.",
        solution: "Webhook -> AI Agent (chat model + HTTP Request tool, Max Iterations 3)\nSettings: Timeout Workflow on.\nSend the same 10 synthetic requests to both designs.\nRecord: median time, tokens (provider usage), correct count.\nEvidence: the filled table and screenshots of two executions.\nCleanup: delete the model key and test data.\nA model key is needed; if you have none, use the paper design.",
      },
    ],
    faq: [
      { q: "Is an agent always better than a prompt?", a: "No. For classifying or summarising, a direct call is faster, cheaper and easier to test. Use an agent when the lookup depends on the model's reading." },
      { q: "Can the agent remember earlier messages?", a: "n8n has memory sub-nodes for that. For this topic, keep the agent stateless so tests are simple." },
      { q: "How do I see what the agent did?", a: "Open the execution and the agent node. You can see the tool calls and results, and the Return Intermediate Steps option adds them to the output." },
      { q: "What if the agent hits the iteration limit?", a: "Treat it as an unfinished case. Send it to review with the request and the partial steps." },
    ],
  },
};

export default extra;
