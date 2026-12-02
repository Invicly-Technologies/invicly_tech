import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "n8n-visual-foundations/n8n-local-lab-setup": {
    summary:
      "A lab is a safe copy of n8n that runs on your own computer. You pin one exact release, keep its data in a Docker volume, and load only made-up data. When you are done you can delete everything with one command.",
    analogy: "A lab is like a practice kitchen: same tools as the real one, fake ingredients, and you can wipe it clean afterwards.",
    visuals: [
      {
        type: "flow",
        title: "From nothing to a working lab",
        steps: [
          { label: "Pick a release", detail: "Choose one version tag and write it down" },
          { label: "Create a volume", detail: "Keeps workflows and credentials between restarts" },
          { label: "Start the container", detail: "Publish port 5678" },
          { label: "Create the owner", detail: "First sign-in in the editor" },
          { label: "Load synthetic data", detail: "Fake appointment requests only" },
          { label: "Tear down", detail: "Remove the container and the volume" },
        ],
      },
    ],
    keyPoints: [
      "Pin a version tag such as docker.n8n.io/n8nio/n8n:VERSION. Do not rely on latest, because a lab you cannot reproduce teaches little.",
      "Mount a volume at /home/node/.n8n so workflows, credentials and the encryption key survive a restart.",
      "The first visit to http://localhost:5678 asks you to create an owner account. This stays on your machine.",
      "Use synthetic data (example.com addresses, invented names) and placeholder credentials. Real customer data never goes in a lab.",
      "Teardown means removing the container and, if you want a clean slate, the volume too.",
    ],
    terms: [
      { term: "Image tag", meaning: "The label after the colon in a Docker image name that picks one exact release." },
      { term: "Volume", meaning: "Storage managed by Docker that outlives the container." },
      { term: "Owner account", meaning: "The first user you create in the editor; it has full control of the instance." },
      { term: "Encryption key", meaning: "The secret n8n uses to encrypt stored credentials. Lose it and saved credentials cannot be read." },
      { term: "Synthetic data", meaning: "Invented records that look real enough to test with but belong to nobody." },
    ],
    example: {
      lang: "bash",
      caption: "Start, use and remove a pinned lab. Replace VERSION with the release you chose.",
      code: "docker volume create n8n_lab_data\ndocker run -d --name n8n-lab -p 5678:5678 \\\n  -e GENERIC_TIMEZONE=Europe/London -e TZ=Europe/London \\\n  -v n8n_lab_data:/home/node/.n8n \\\n  docker.n8n.io/n8nio/n8n:VERSION\n# open http://localhost:5678 and create the owner account\n\n# teardown\ndocker stop n8n-lab && docker rm n8n-lab\ndocker volume rm n8n_lab_data",
    },
    pitfalls: [
      "Running without a volume: the next docker rm deletes every workflow you built.",
      "Using the latest tag and finding the editor looks different from the lesson next month.",
      "Pasting a real API key into a lab credential. Use a placeholder and a mock service.",
    ],
    check: [
      { q: "Why pin a release instead of using latest?", a: "So the lab behaves the same every time and node names and screens match the lesson." },
      { q: "What does the volume protect?", a: "Your workflows, credentials and encryption key when the container is stopped or recreated." },
      { q: "How do you reset the lab to a clean state?", a: "Stop and remove the container, then remove the volume and start again." },
    ],
  },

  "n8n-visual-foundations/n8n-items-and-expressions": {
    summary:
      "Data in n8n moves between nodes as a list of items. Each item is a small JSON object, and most nodes run once for every item. Expressions, written between double curly braces, let one node read values produced by an earlier node.",
    analogy: "Items are like index cards in a tray. Each node picks up the tray, works on every card, and hands on a new tray.",
    visuals: [
      {
        type: "layers",
        title: "What one item looks like",
        layers: [
          { label: "Item list", detail: "An array. The node output you see in the table or JSON view." },
          { label: "Item", detail: "One entry in that array. Nodes usually run once per item." },
          { label: "json", detail: "The main data of the item: the fields you map and test." },
          { label: "binary (optional)", detail: "Attached files such as images or PDFs." },
          { label: "Fields", detail: "Strings, numbers, booleans, nested objects and arrays inside json." },
        ],
      },
      {
        type: "flow",
        title: "Fixing a mapping mistake",
        steps: [
          { label: "Run the workflow", detail: "Execute and open the failing node" },
          { label: "Read the input panel", detail: "What actually arrived?" },
          { label: "Compare the field name", detail: "Spelling, case and nesting" },
          { label: "Correct the expression", detail: "Drag the field from the input panel" },
          { label: "Re-run the node", detail: "Check the output item count and values" },
        ],
      },
    ],
    keyPoints: [
      "Each node receives a list of items and, by default, runs once per item.",
      "Inside a node, {{ $json.email }} reads the email field of the current item.",
      "To reach an earlier node, name it: {{ $('Webhook').item.json.email }}.",
      "Dragging a field from the input panel into a parameter writes a correct expression for you and avoids typos.",
      "Execution data shows the input and output of every node, so a wrong or empty value can be traced to the node that produced it.",
    ],
    terms: [
      { term: "Item", meaning: "One record in n8n, shown as an object with a json part." },
      { term: "Expression", meaning: "A small piece of JavaScript between {{ and }} that n8n evaluates for each item." },
      { term: "$json", meaning: "Shortcut for the json data of the current item." },
      { term: "Per-item scope", meaning: "An expression sees one item at a time, so 3 input items give 3 evaluated results." },
      { term: "Execution data", meaning: "The saved input and output of each node from a run." },
    ],
    example: {
      lang: "json",
      caption: "Two items arriving at a node, and expressions that read them.",
      code: "[\n  { \"json\": { \"name\": \"Ada Test\", \"slot\": \"2026-03-02T09:00\" } },\n  { \"json\": { \"name\": \"Bo Sample\", \"slot\": \"\" } }\n]\n\n// In an Edit Fields node:\n// customer = {{ $json.name }}\n// first    = {{ $json.name.split(' ')[0] }}\n// origin   = {{ $('Manual Trigger').item.json.name }}",
    },
    pitfalls: [
      "Writing {{ $json.Name }} when the field is name. Field names are case sensitive.",
      "Expecting one result from a list: an expression runs once per item, not once for the whole list.",
      "Looking only at a node's output and not its input when hunting a mapping bug.",
    ],
    check: [
      { q: "If a node receives five items, how often does it normally run?", a: "Five times, once per item." },
      { q: "How do you read a field from a node earlier in the workflow?", a: "Use $('Node name').item.json.field inside an expression." },
      { q: "Where do you look to find why a value was empty?", a: "In the execution data: compare the input panel with the field name in your expression." },
    ],
  },

  "n8n-visual-foundations/n8n-first-deterministic-flow": {
    summary:
      "A deterministic flow gives the same result every time for the same input. You start with a manual trigger so you control each run, add a schedule trigger for later, filter out incomplete requests and call a local fixture with the HTTP Request node. Pinned data lets you repeat a test without waiting for new input.",
    visuals: [
      {
        type: "flow",
        title: "The first appointment request flow",
        steps: [
          { label: "Manual Trigger", detail: "Start by hand while building" },
          { label: "Sample requests", detail: "Edit Fields or Code node with synthetic items" },
          { label: "Filter", detail: "Keep only requests with name, email and slot" },
          { label: "HTTP Request", detail: "POST to a local fixture on your machine" },
          { label: "Check output", detail: "Count items and read the response status" },
        ],
      },
    ],
    keyPoints: [
      "A manual trigger is the safest way to start: nothing runs until you click Execute workflow.",
      "The Schedule Trigger needs an explicit time zone, set on the workflow or the instance, so 09:00 means the 09:00 you expect.",
      "The Filter node keeps items that pass its conditions. Items that fail are dropped from that output.",
      "HTTP Request calls any URL. Against a local fixture it makes a repeatable test with no real service involved.",
      "Pinning a node's output freezes that data so the same input feeds the rest of the workflow on every test run.",
    ],
    terms: [
      { term: "Deterministic", meaning: "Same input, same output, every time." },
      { term: "Trigger", meaning: "The node that starts a workflow: by hand, on a timer or from an event." },
      { term: "Filter", meaning: "A node that passes on only the items matching its conditions." },
      { term: "Fixture", meaning: "A small fake service or data file used so tests do not touch real systems." },
      { term: "Pinned data", meaning: "Output saved on a node that replaces a real run while you test." },
    ],
    example: {
      lang: "json",
      caption: "Filter conditions and an HTTP Request set-up, as settings you would enter in the editor.",
      code: "Filter (all conditions must match)\n  {{ $json.name }}  is not empty\n  {{ $json.email }} is not empty\n  {{ $json.slot }}  is not empty\n\nHTTP Request\n  Method: POST\n  URL:    http://host.docker.internal:8080/requests\n  Body:   JSON  { \"name\": \"{{ $json.name }}\", \"slot\": \"{{ $json.slot }}\" }",
    },
    pitfalls: [
      "Leaving a stale pin on a node and wondering why new test data is ignored.",
      "Using localhost in the URL from inside Docker: that points at the container itself, not your computer.",
      "Activating a schedule in a lab and forgetting it, so it keeps running every minute.",
    ],
    check: [
      { q: "Why start with a manual trigger?", a: "You decide when it runs, so each test is controlled and repeatable." },
      { q: "What happens to items that fail a Filter?", a: "They are not passed on from the Filter output." },
      { q: "What does pinning data do?", a: "It reuses saved output on a node so later nodes get the same input on each test." },
    ],
  },
};

export default explainers;
